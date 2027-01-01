// Vita da gatto - server di accesso e salvataggi (Cloudflare Worker + D1, zero dipendenze).
// Variabili: DB (D1), ALLOWED_RETURN, SESSION_SECRET, GOOGLE_CLIENT_ID/SECRET, DISCORD_CLIENT_ID/SECRET.

const MAX_SALVATAGGIO = 32 * 1024;
const DURATA_STATO = 10 * 60_000;            // 10 minuti per completare l'accesso
const DURATA_SESSIONE = 60 * 24 * 3600_000;  // 60 giorni
const COOKIE = '__Host-vdg-login';

const PROVIDER = {
  google: {
    autorizza: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    profilo: 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid profile',
    extra: { prompt: 'select_account' },
    leggi: p => ({ id: p.sub, nome: p.name || p.given_name }),
  },
  discord: {
    autorizza: 'https://discord.com/oauth2/authorize',
    token: 'https://discord.com/api/oauth2/token',
    profilo: 'https://discord.com/api/v10/users/@me',
    scope: 'identify',
    extra: {},
    leggi: p => ({ id: p.id, nome: p.global_name || p.username }),
  },
};

// ---------- utilità ----------
const enc = new TextEncoder();
const b64 = byte => btoa(String.fromCharCode(...new Uint8Array(byte)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const daB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sha256 = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));

const chiave = (env, uso) => crypto.subtle.importKey(
  'raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, [uso]);

// Gettone = base64url(JSON).firma. Il "tipo" è dentro la firma: uno stato non può valere come sessione.
async function firma(env, tipo, dati, durata) {
  const corpo = b64(enc.encode(JSON.stringify({ ...dati, exp: Date.now() + durata })));
  const f = await crypto.subtle.sign('HMAC', await chiave(env, 'sign'), enc.encode(`${tipo}.${corpo}`));
  return `${corpo}.${b64(f)}`;
}

// Ritorna i dati, null se il gettone è falso, { scaduto: true } se autentico ma vecchio.
async function verifica(env, tipo, gettone) {
  try {
    const [corpo, f, altro] = String(gettone).split('.');
    if (!corpo || !f || altro !== undefined) return null;
    // crypto.subtle.verify confronta le firme a tempo costante
    const ok = await crypto.subtle.verify('HMAC', await chiave(env, 'verify'), daB64(f), enc.encode(`${tipo}.${corpo}`));
    if (!ok) return null;
    const dati = JSON.parse(new TextDecoder().decode(daB64(corpo)));
    return dati.exp > Date.now() ? dati : { scaduto: true };
  } catch { return null; }
}

const ritorni = env => (env.ALLOWED_RETURN || '').split(',').map(s => s.trim()).filter(s => {
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !u.hash; } catch { return false; }
});
const originiOk = env => ritorni(env).map(r => new URL(r).origin);
const pronto = env => (env.SESSION_SECRET || '').length >= 32 && !!env.DB && ritorni(env).length > 0;
const credenziali = (env, p) => {
  const id = env[`${p.toUpperCase()}_CLIENT_ID`], segreto = env[`${p.toUpperCase()}_CLIENT_SECRET`];
  return id && segreto ? { id, segreto } : null;
};
const attivi = env => pronto(env) ? Object.keys(PROVIDER).filter(p => credenziali(env, p)) : [];

const BASE = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const json = (dati, status = 200, h = {}) => new Response(JSON.stringify(dati), {
  status, headers: { ...BASE, 'Content-Type': 'application/json; charset=utf-8', ...h },
});
const vai = (dove, h = {}) => new Response(null, { status: 302, headers: { ...BASE, Location: dove, ...h } });
const cookie = (valore, durata) => ({
  'Set-Cookie': `${COOKIE}=${valore}; Path=/; Max-Age=${durata}; HttpOnly; Secure; SameSite=Lax`,
});

// ---------- accesso ----------
async function login(url, env, nome) {
  if (!attivi(env).includes(nome)) return json({ errore: 'provider-non-attivo' }, 404);
  const ritorno = url.searchParams.get('ritorno') ?? ritorni(env)[0];
  if (!ritorni(env).includes(ritorno)) return json({ errore: 'ritorno-non-consentito' }, 400);

  // Il verificatore PKCE resta nel cookie; lo stato ne contiene solo l'impronta, così è legato a questo browser.
  const verificatore = b64(crypto.getRandomValues(new Uint8Array(32)));
  const impronta = await sha256(verificatore);
  const state = await firma(env, 'stato', { p: nome, r: ritorno, i: impronta }, DURATA_STATO);
  const P = PROVIDER[nome];
  const q = new URLSearchParams({
    response_type: 'code', client_id: credenziali(env, nome).id, redirect_uri: `${url.origin}/callback/${nome}`,
    scope: P.scope, state, code_challenge: impronta, code_challenge_method: 'S256', ...P.extra,
  });
  return vai(`${P.autorizza}?${q}`, cookie(verificatore, DURATA_STATO / 1000));
}

async function profilo(url, env, nome, code, verificatore) {
  const P = PROVIDER[nome], c = credenziali(env, nome);
  const leggi = async (indirizzo, opzioni) => {
    const r = await fetch(indirizzo, { ...opzioni, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) throw new Error(`${nome}: risposta ${r.status}`);
    return r.json();
  };
  const comuni = { Accept: 'application/json', 'User-Agent': 'vita-da-gatto/1.0' };
  const t = await leggi(P.token, {
    method: 'POST',
    headers: { ...comuni, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', code, redirect_uri: `${url.origin}/callback/${nome}`,
      client_id: c.id, client_secret: c.segreto, code_verifier: verificatore,
    }).toString(),
  });
  // Il token del provider serve solo per questa lettura e non viene conservato.
  const u = P.leggi(await leggi(P.profilo, { headers: { ...comuni, Authorization: `Bearer ${t.access_token}` } }));
  if (typeof u.id !== 'string' || !u.id || u.id.length > 255) throw new Error(`${nome}: id mancante`);
  const pulito = [...String(u.nome || '').replace(/\p{C}/gu, '').trim()].slice(0, 40).join('');
  return { id: u.id, nome: pulito || 'Gatto' };
}

async function callback(req, url, env, nome) {
  if (!attivi(env).includes(nome)) return json({ errore: 'provider-non-attivo' }, 404);
  const q = url.searchParams;
  const errore = (codice, r = ritorni(env)[0]) => vai(`${r}#accesso-errore=${codice}`, cookie('', 0));

  const stato = await verifica(env, 'stato', q.get('state'));
  if (stato?.scaduto) return errore('scaduto');
  const verificatore = (req.headers.get('Cookie') || '').split(/;\s*/)
    .find(c => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!stato || stato.p !== nome || !ritorni(env).includes(stato.r)
    || !verificatore || await sha256(verificatore) !== stato.i) return errore('stato');
  if (q.get('error') || !q.get('code')) {
    return errore(q.get('error') === 'access_denied' ? 'annullato' : 'provider', stato.r);
  }

  let u;
  try { u = await profilo(url, env, nome, q.get('code'), verificatore); }
  catch (e) { console.error('accesso', e.message); return errore('provider', stato.r); }
  try {
    const ora = Date.now();
    const creato = await env.DB.prepare(
      'INSERT INTO utenti (provider, id, nome, creato, aggiornato) VALUES (?, ?, ?, ?, ?) '
      + 'ON CONFLICT (provider, id) DO UPDATE SET nome = excluded.nome, aggiornato = excluded.aggiornato RETURNING creato',
    ).bind(nome, u.id, u.nome, ora, ora).first('creato');
    const token = await firma(env, 'sessione', { p: nome, u: u.id, c: creato }, DURATA_SESSIONE);
    return vai(`${stato.r}#accesso=${token}`, cookie('', 0));
  } catch (e) { console.error('database', e.message); return errore('server', stato.r); }
}

// ---------- API ----------
// Legge il corpo fermandosi appena supera il limite. null = troppo grande.
async function leggiCorpo(req) {
  if (Number(req.headers.get('Content-Length')) > MAX_SALVATAGGIO) return null;
  if (!req.body) return '';
  const lettore = req.body.getReader(), dec = new TextDecoder('utf-8', { fatal: true });
  let testo = '', totale = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) return testo + dec.decode();
    if ((totale += value.byteLength) > MAX_SALVATAGGIO) { await lettore.cancel(); return null; }
    testo += dec.decode(value, { stream: true });
  }
}

async function api(req, env, rotta, h) {
  if (rotta === 'GET /providers') return json({ providers: attivi(env) }, 200, h);
  if (!pronto(env)) return json({ errore: 'server-non-configurato' }, 503, h);

  const s = await verifica(env, 'sessione', (req.headers.get('Authorization') || '').match(/^Bearer (\S+)$/i)?.[1]);
  // "creato" nel token: se l'account viene cancellato e rifatto, i vecchi token non valgono più.
  const DOVE = 'WHERE provider = ? AND id = ? AND creato = ?';
  const chi = [s?.p, s?.u, s?.c];
  const utente = s && !s.scaduto
    && await env.DB.prepare(`SELECT nome, salvataggio FROM utenti ${DOVE}`).bind(...chi).first();
  if (!utente) return json({ errore: 'non-autorizzato' }, 401, h);

  switch (rotta) {
    case 'GET /me': return json({ nome: utente.nome, provider: s.p }, 200, h);
    case 'GET /save':
      return json({ salvataggio: utente.salvataggio ? JSON.parse(utente.salvataggio) : null }, 200, h);
    case 'PUT /save': {
      let testo, dati;
      try {
        testo = await leggiCorpo(req);
        if (testo === null) return json({ errore: 'troppo-grande' }, 413, h);
        dati = JSON.parse(testo);
      } catch { return json({ errore: 'json-non-valido' }, 400, h); }
      if (!dati || typeof dati !== 'object' || Array.isArray(dati)) return json({ errore: 'json-non-valido' }, 400, h);
      await env.DB.prepare(`UPDATE utenti SET salvataggio = ?, aggiornato = ? ${DOVE}`)
        .bind(testo, Date.now(), ...chi).run();
      return json({ ok: true }, 200, h);
    }
    case 'DELETE /account':
      await env.DB.prepare(`DELETE FROM utenti ${DOVE}`).bind(...chi).run();
      return json({ ok: true }, 200, h);
  }
}

const ROTTE_API = ['GET /providers', 'GET /me', 'GET /save', 'PUT /save', 'DELETE /account'];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Mai in chiaro, tranne nelle prove in locale
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
      url.protocol = 'https:';
      return new Response(null, { status: 308, headers: { ...BASE, Location: url.href } });
    }
    const origine = req.headers.get('Origin');
    const consentita = originiOk(env).includes(origine);
    const h = { Vary: 'Origin', ...(consentita && { 'Access-Control-Allow-Origin': origine }) };
    try {
      const [, azione, nome] = url.pathname.match(/^\/(login|callback)\/([a-z]+)$/) || [];
      if (req.method === 'GET' && azione === 'login') return await login(url, env, nome);
      if (req.method === 'GET' && azione === 'callback') return await callback(req, url, env, nome);

      if (origine && !consentita) return json({ errore: 'origine-non-consentita' }, 403, h);
      if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: {
          ...BASE, ...h, 'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '7200',
        } });
      }
      const rotta = `${req.method} ${url.pathname}`;
      if (ROTTE_API.includes(rotta)) return await api(req, env, rotta, h);
      return json({ errore: 'non-trovato' }, 404, h);
    } catch (e) {
      console.error('errore', e.message);
      return json({ errore: 'server' }, 500, h);
    }
  },
};
