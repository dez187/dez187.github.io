// Progressi: missioni, sblocchi, salvataggio locale e fusione con quello online.
import { COATS } from './cat.js';
import { vuoto, pulisciGiorno, controlla } from './giorni.js';

export const MISSIONI = [
  { id: 'scatola', t: 'Infilati in una scatola', d: 'Ce n\u2019è una in salotto. Il gioco accanto è costato di più, ma a te che importa.', s: 'scatole', n: 1 },
  { id: 'rompi', t: 'Butta giù qualcosa dal tavolo', d: 'Sali sul tavolo e dai una zampata. Guarda bene mentre cade.', s: 'rotti', n: 1 },
  { id: 'graffi', t: 'Fatti le unghie sul divano', d: 'Il tiragraffi c\u2019è. Appunto.', s: 'graffi', n: 1 },
  { id: 'pappa', t: 'Mangia i croccantini', d: 'La ciotola è in cucina, vicino alla finestra.', s: 'pasti', n: 1 },
  { id: 'coccole', t: 'Fatti accarezzare da un umano', d: 'La tua umana torna a casa fra poco. Oppure prova con chi passa in strada.', s: 'coccole', n: 1 },
  { id: 'fuori', t: 'Vai a trovare nonna Pina', d: 'Dallo studio, esci dalla finestra a est: c\u2019è un\u2019asse di legno fino al palazzo accanto.', s: 'pina', n: 1 },
  { id: 'filo', t: 'Attraversa un filo da un capo all\u2019altro', d: 'In camera, dalla finestra a ovest parte il cavo del telefono. Piano: se corri, traballi.', s: 'fili', n: 1 },
  { id: 'laser', t: 'Acchiappa il puntino rosso', d: 'Ogni tanto compare in casa tua e nella tana dei videogiochi.', s: 'laser', n: 1 },
  { id: 'foglia', t: 'Prendi una foglia al volo', d: 'Sotto gli alberi, meglio se tira vento. Zampata o salto.', s: 'foglie', n: 1 },
  { id: 'topo', t: 'Acchiappa un topolino', d: 'Cucina, vicoli, trasloco. Avvicinati acquattato, poi balza.', s: 'topi', n: 1 },
  { id: 'uccello', t: 'Arriva addosso a un uccellino', d: 'Tetti e parco. Scappano al primo rumore.', s: 'uccelli', n: 1 },
  { id: 'offerte', t: 'Fatti offrire da mangiare', d: 'Fornaia, barista, Pina e qualche passante: miagola o mettiti a pancia all\u2019aria davanti a loro.', s: 'offerte', n: 3 },
  { id: 'furto', t: 'Ruba un pesce e semina il pescivendolo', d: 'Prendilo dal banco della pescheria, poi corri o arrampicati dove non arriva.', s: 'fughe', n: 1 },
  { id: 'cane', t: 'Semina Otto, il cane', d: 'Gira per la strada. Corri, sali in alto o infilati in una scatola.', s: 'cani', n: 1 },
  { id: 'regalo', t: 'Porta un regalo alla tua umana', d: 'Prendi in bocca un oggetto piccolo e posalo ai suoi piedi quando è in casa.', s: 'regali', n: 1 },
  { id: 'robot', t: 'Cavalca l\u2019aspirapolvere', d: 'La base è in salotto, accanto al divano. Accendilo, salta su e resta in sella.', s: 'giri', n: 1 },
  { id: 'giornata', t: 'Completa una giornata', d: 'Soddisfa le tre richieste del giorno prima dell\u2019alba. Le trovi nel diario.', s: 'giornate', n: 1 },
  { id: 'incanto', t: 'Incantati davanti al tempo che fa', d: 'Pioggia, neve o foglie: resta fermo alla finestra o all\u2019aperto.', s: 'incanti', n: 1 },
  { id: 'amico', t: 'Fatti un amico', d: 'Strizza piano gli occhi a un gatto del quartiere e scopri che cosa vuole.', s: 'amici', n: 1 },
  { id: 'amicocane', t: 'Fai pace con Otto', d: 'Avvicinati quando dorme o si \u00e8 calmato: naso a naso, e portagli qualcosa in bocca.', s: 'amicocane', n: 1 },
  { id: 'tetto', t: 'Dormi su un tetto', d: 'Dal balcone di casa si sale saltando sui climatizzatori.', s: 'dormitetto', n: 1 },
  { id: 'case', t: 'Entra in tutti e cinque gli appartamenti', d: 'Tua, di Pina, del pittore, dei videogiochi e quello in trasloco.', s: 'appartamenti', n: 5 },
  { id: 'danni', t: 'Fai 1000 euro di danni', d: 'La porcellana di Pina rende bene.', s: 'euro', n: 1000 },
  { id: 'amicitutti', t: 'Diventa amico di tutti i gatti', d: 'Bartolo, Duchessa, Pixel, Tempera e Nuvola.', s: 'amici', n: 5 },
  { id: 'scatoletutte', t: 'Prova 15 scatole', d: 'Ogni scatola è diversa. Ogni scatola è perfetta.', s: 'scatole', n: 15 },
  { id: 'tesori', t: 'Trova i 14 tesori', d: 'Luccicano. Finiscono tutti sul mobiletto dello studio, a casa.', s: 'tesori', n: 14 }
];
const INSIEMI = ['apt', 'scatole', 'tesori', 'amici', 'missioni', 'coats'], BASE = ['rosso', 'grigio', 'nero'];
const nuovo = () => ({ v: 1, agg: 0, iniziato: false, nome: 'Micio', body: 'atleta', coat: 'rosso', stats: {}, apt: [], scatole: [], tesori: [], amici: [], missioni: [], coats: [...BASE], bisogni: { fame: 78, energia: 85, gioco: 50 }, giorno: vuoto(), opz: { q: 'auto', effetti: .9, musica: .45, ambiente: .7, sens: 1, inverti: false, mirino: true, fps: false, meteo: 'auto' } });
const KEY = 'vita-da-gatto';

// accetta solo ciò che ha la forma giusta: il file può arrivare da fuori
function pulisci(o) {
  const d = nuovo(); if (!o || typeof o !== 'object') return d;
  const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : null;
  d.agg = +o.agg || 0; d.iniziato = !!o.iniziato; d.nome = str(o.nome, 18) || d.nome; if (['strada', 'atleta', 'casa'].includes(o.body)) d.body = o.body;
  for (const k of INSIEMI) if (Array.isArray(o[k])) d[k] = [...new Set([...d[k], ...o[k].map(x => str(x, 40)).filter(Boolean)])].slice(0, 80);
  d.coats = d.coats.filter(c => COATS[c]); if (COATS[o.coat] && d.coats.includes(o.coat)) d.coat = o.coat;
  if (o.stats && typeof o.stats === 'object') for (const [k, v] of Object.entries(o.stats).slice(0, 120)) if (Number.isFinite(v)) d.stats[k.slice(0, 24)] = v;
  for (const k in d.bisogni) if (Number.isFinite(o.bisogni?.[k])) d.bisogni[k] = Math.min(100, Math.max(0, o.bisogni[k]));
  d.giorno = pulisciGiorno(o.giorno);
  for (const k in d.opz) if (typeof o.opz?.[k] === typeof d.opz[k]) d.opz[k] = o.opz[k];
  return d;
}

export const dati = {
  s: nuovo(), suSblocco: () => {}, suMissione: () => {}, suRichiesta: () => {},
  leggi() { try { this.s = pulisci(JSON.parse(localStorage.getItem(KEY))); } catch { this.s = nuovo(); } this.conta(); return this.s; },
  scrivi() { this.s.agg = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* memoria piena o navigazione privata */ } },
  // unisce due salvataggi senza perdere nulla
  fondi(altro) {
    const a = this.s, b = pulisci(altro), r = b.agg > a.agg ? { ...b } : { ...a };
    for (const k of INSIEMI) r[k] = [...new Set([...a[k], ...b[k]])];
    r.stats = { ...a.stats }; for (const k in b.stats) r.stats[k] = Math.max(r.stats[k] || 0, b.stats[k]);
    r.iniziato = a.iniziato || b.iniziato; r.opz = a.opz; r.giorno = a.giorno.n >= b.giorno.n ? a.giorno : b.giorno; this.s = r; this.conta(); this.scrivi();
  },
  azzera() { const o = this.s.opz; this.s = nuovo(); this.s.opz = o; this.scrivi(); },
  esporta() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.s)))); },
  importa(t) { try { const o = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (o?.v !== 1) return false; this.fondi(o); return true; } catch { return false; } },
  conta() { const s = this.s; s.stats.appartamenti = s.apt.length; s.stats.scatole = s.scatole.length; s.stats.tesori = s.tesori.length; s.stats.amici = s.amici.length; s.stats.pina = s.apt.includes('pina') ? 1 : 0; },
  piu(k, n = 1) { this.s.stats[k] = (this.s.stats[k] || 0) + n; this.verifica(); return this.s.stats[k]; },
  metti(k, id) { if (this.s[k].includes(id)) return false; this.s[k].push(id); this.conta(); this.verifica(); return true; },
  n(k) { return this.s.stats[k] || 0; },
  verifica() {
    for (const r of controlla(this.s)) { const tutte = this.s.giorno.ric.every(k => k.ok); this.s.stats.richieste = this.n('richieste') + 1; if (tutte) this.s.stats.giornate = this.n('giornate') + 1; this.suRichiesta(r, tutte); }
    for (const m of MISSIONI) if (!this.s.missioni.includes(m.id) && this.n(m.s) >= m.n) { this.s.missioni.push(m.id); this.suMissione(m); }
    for (const [id, c] of Object.entries(COATS)) if (c.need && !this.s.coats.includes(id) && this.n(c.need.stat) >= c.need.n) { this.s.coats.push(id); this.suSblocco(id, c); }
  },
  prossima() { return MISSIONI.find(m => !this.s.missioni.includes(m.id)); }
};
