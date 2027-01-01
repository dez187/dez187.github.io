// Accesso e salvataggi online. Nessuna funzione lancia eccezioni: se il server è giù il gioco va avanti in locale.
import { SERVER_URL } from './config.js';

const BASE = SERVER_URL.replace(/\/+$/, '');
const CHIAVE = 'vdg-token', CHIAVE_LOGIN = 'vdg-login';
const INTERVALLO = 8000;              // al massimo un salvataggio ogni 8 s
const ATTESA_LOGIN = 15 * 60_000;     // tempo massimo per completare l'accesso
const MAX_BYTE = 32 * 1024;           // stesso limite del server
const NOMI = ['google', 'discord'];

const ERRORI = {
  annullato: 'Accesso annullato.',
  scaduto: 'L\'accesso ha richiesto troppo tempo. Riprova.',
  stato: 'Non è stato possibile verificare l\'accesso. Riprova.',
  provider: 'Il servizio di accesso non ha risposto correttamente. Riprova tra poco.',
  server: 'Il server dei salvataggi ha avuto un problema. Riprova tra poco.',
  sessione: 'Sessione scaduta: accedi di nuovo per salvare online.',
  rete: 'Server dei salvataggi non raggiungibile: per ora i progressi restano su questo dispositivo.',
};

// localStorage può essere bloccato dal browser
const memoria = {
  leggi(k) { try { return localStorage.getItem(k); } catch { return null; } },
  scrivi(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* pazienza */ } },
};

let token = null;
let caricato = false;   // vero dopo un carica() riuscito: prima non si salva, per non coprire progressi non letti
let attesa = null;      // prossimo salvataggio accorpato: { corpo, promessa, risolvi }
let inVolo = null;      // AbortController del salvataggio in corso
let timer = 0, ultimoInvio = -Infinity, ultimoCorpo = null;

export const cloudAttivo = () => BASE !== '';

function dimentica() {
  token = null; caricato = false; ultimoCorpo = null;
  memoria.scrivi(CHIAVE, null);
  annullaAttesa();
}

function annullaAttesa(esito = false) {
  clearTimeout(timer); timer = 0;
  attesa?.risolvi(esito); attesa = null;
}

// Ritorna { stato, dati }; stato 0 = server non raggiungibile. Un 401 chiude la sessione.
async function chiama(metodo, percorso, { corpo, keepalive = false, controllo = new AbortController() } = {}) {
  const usato = token;
  const scadenza = setTimeout(() => controllo.abort(), 12_000);
  try {
    const r = await fetch(BASE + percorso, {
      method: metodo, body: corpo, keepalive, signal: controllo.signal, cache: 'no-store', credentials: 'omit',
      headers: { ...(usato && { Authorization: `Bearer ${usato}` }), ...(corpo && { 'Content-Type': 'application/json' }) },
    });
    if (r.status === 401 && usato && usato === token) dimentica();
    return { stato: r.status, dati: await r.json().catch(() => null) };
  } catch { return { stato: 0, dati: null }; }
  finally { clearTimeout(scadenza); }
}

// Da chiamare una volta all'avvio del gioco.
export async function avvia() {
  let errore = null;
  token = memoria.leggi(CHIAVE);
  const f = new URLSearchParams(location.hash.slice(1));
  const nuovo = f.get('accesso'), codice = f.get('accesso-errore');
  if (nuovo || codice) {
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* pazienza */ }
    // Si accetta un token solo se l'accesso è partito da qui: un link altrui non può farti entrare in un altro account.
    const inizio = Number(memoria.leggi(CHIAVE_LOGIN));
    memoria.scrivi(CHIAVE_LOGIN, null);
    if (codice) errore = Object.hasOwn(ERRORI, codice) ? ERRORI[codice] : ERRORI.server;
    else if (Date.now() - inizio < ATTESA_LOGIN) memoria.scrivi(CHIAVE, token = nuovo);
    else errore = ERRORI.stato;
  }
  if (!cloudAttivo() || !token) return { utente: null, errore };
  const { stato, dati } = await chiama('GET', '/me');
  if (stato === 200 && dati) return { utente: { nome: dati.nome, provider: dati.provider }, errore };
  return { utente: null, errore: errore || (stato === 401 ? ERRORI.sessione : ERRORI.rete) };
}

// Elenco dei provider attivi sul server, es. ['google', 'discord']; [] se spento o irraggiungibile.
export async function provider() {
  if (!cloudAttivo()) return [];
  const { stato, dati } = await chiama('GET', '/providers');
  return stato === 200 && Array.isArray(dati?.providers) ? dati.providers.filter(p => NOMI.includes(p)) : [];
}

// Lascia la pagina per andare all'accesso: salvare prima in locale.
export function entra(nome) {
  if (!cloudAttivo() || !NOMI.includes(nome)) return false;
  memoria.scrivi(CHIAVE_LOGIN, String(Date.now()));
  const ritorno = location.origin + location.pathname.replace(/index\.html$/, '');
  location.assign(`${BASE}/login/${nome}?ritorno=${encodeURIComponent(ritorno)}`);
  return true;
}

export function esci() {
  if (attesa) invia(attesa.corpo, true);   // ultimo salvataggio in sospeso, poi si chiude
  dimentica();
}

// Salvataggio online, o null se non c'è (o se la lettura è fallita: in quel caso salva() resta bloccato).
export async function carica() {
  if (!cloudAttivo() || !token) return null;
  const usato = token;
  const { stato, dati } = await chiama('GET', '/save');
  if (stato !== 200 || !dati || usato !== token) return null;
  caricato = true;
  return dati.salvataggio ?? null;
}

// Falso = i progressi online non sono ancora stati letti: richiamare carica() prima di salvare.
export const caricamentoRiuscito = () => caricato;

function serializza(obj) {
  if (!cloudAttivo() || !token || !caricato || !obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  try {
    const corpo = JSON.stringify(obj);
    if (new TextEncoder().encode(corpo).length <= MAX_BYTE) return corpo;
    console.warn('Salvataggio online troppo grande');
  } catch (e) { console.warn('Salvataggio non valido', e); }
  return null;
}

async function invia(corpo, keepalive = false) {
  inVolo?.abort();   // un salvataggio più vecchio non deve arrivare dopo
  const controllo = inVolo = new AbortController();
  ultimoInvio = Date.now();
  const { stato } = await chiama('PUT', '/save', { corpo, keepalive, controllo });
  if (inVolo === controllo) inVolo = null;
  if (stato === 200 && token) ultimoCorpo = corpo;
  return stato === 200;
}

function pianifica() {
  if (!attesa || timer || inVolo) return;
  timer = setTimeout(async () => {
    timer = 0;
    const a = attesa; attesa = null;
    a.risolvi(await invia(a.corpo));
    pianifica();
  }, Math.max(0, ultimoInvio + INTERVALLO - Date.now()));
}

// Chiamabile quanto si vuole: parte solo l'ultima versione. La promessa dice se è arrivata al server.
export async function salva(obj) {
  const corpo = serializza(obj);
  if (!corpo) return false;
  if (!attesa) {
    let risolvi;
    const promessa = new Promise(r => { risolvi = r; });
    attesa = { promessa, risolvi };
  }
  attesa.corpo = corpo;
  const { promessa } = attesa;
  pianifica();
  return promessa;
}

// Per pagehide / visibilitychange: parte subito e sopravvive alla chiusura della pagina.
export async function salvaSubito(obj) {
  const corpo = serializza(obj);
  if (!corpo) return false;
  const a = attesa; attesa = null;
  annullaAttesa();
  const ok = (corpo === ultimoCorpo && !inVolo) || await invia(corpo, true);
  a?.risolvi(ok);
  pianifica();
  return ok;
}

// Cancella account e progressi online. Vero solo se il server ha confermato.
export async function eliminaAccount() {
  if (!cloudAttivo() || !token) return false;
  annullaAttesa();
  inVolo?.abort();
  const { stato } = await chiama('DELETE', '/account');
  if (stato === 200) dimentica();
  return stato === 200;
}
