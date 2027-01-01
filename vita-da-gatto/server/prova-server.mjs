// Prove in locale di worker.js e src/cloud.js, senza rete né account: node server/prova-server.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;   // Node 18 non lo espone

// Il progetto non ha package.json: i file si caricano come moduli dal loro testo.
const modulo = testo => import(`data:text/javascript;base64,${Buffer.from(testo).toString('base64')}`);
const leggi = f => readFile(new URL(f, import.meta.url), 'utf8');
const worker = (await modulo(await leggi('./worker.js'))).default;

// ---------- D1 finto: riconosce solo le query previste e pretende il numero giusto di parametri ----------
function dbFinto() {
  const righe = new Map(), k = (p, i) => `${p}|${i}`;
  const esegui = (sql, a) => {
    assert.equal(a.length, (sql.match(/\?/g) || []).length, 'parametri bind');
    if (sql.startsWith('INSERT')) {
      const [provider, id, nome, creato, aggiornato] = a, v = righe.get(k(provider, id));
      const r = v ? { ...v, nome, aggiornato } : { provider, id, nome, salvataggio: null, creato, aggiornato };
      righe.set(k(provider, id), r); return r;
    }
    const [p, i, c] = a.slice(-3), r = righe.get(k(p, i)), trovata = r?.creato === c ? r : null;
    if (sql.startsWith('SELECT')) return trovata;
    if (sql.startsWith('UPDATE')) { if (trovata) [r.salvataggio, r.aggiornato] = a; return null; }
    if (sql.startsWith('DELETE')) { if (trovata) righe.delete(k(p, i)); return null; }
    throw new Error(`SQL imprevisto: ${sql}`);
  };
  return { righe, prepare: sql => ({ bind: (...a) => ({
    first: async col => { const r = esegui(sql, a); return col ? r?.[col] : r && { ...r }; },
    run: async () => { esegui(sql, a); return { success: true }; },
  }) }) };
}

// ---------- ambiente ----------
const GIOCO = 'https://dez187.github.io/vita-da-gatto/', ORIGINE = 'https://dez187.github.io';
const S = 'https://gatto.prova.workers.dev';
const DB = dbFinto();
const env = {
  DB, ALLOWED_RETURN: `${GIOCO}, http://localhost:8080/`, SESSION_SECRET: 'x'.repeat(40),
  GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsec', DISCORD_CLIENT_ID: 'did', DISCORD_CLIENT_SECRET: 'dsec',
};
const chiedi = (percorso, { method = 'GET', headers = {}, body } = {}, e = env) =>
  worker.fetch(new Request(S + percorso, { method, headers, body }), e);

// Provider finti: controllano davvero PKCE, redirect_uri e segreto.
let impronta, guasto = false, nomeDiscord = 'Micio';
const esterne = [];
async function fetchProvider(u, o = {}) {
  esterne.push(u);
  if (guasto) return new Response('giù', { status: 500 });
  if (o.method === 'POST') {
    const b = new URLSearchParams(o.body), g = u.includes('google');
    assert.equal(b.get('code'), 'CODICE');
    assert.equal(b.get('redirect_uri'), `${S}/callback/${g ? 'google' : 'discord'}`);
    assert.equal(b.get('client_secret'), g ? 'gsec' : 'dsec');
    assert.equal(createHash('sha256').update(b.get('code_verifier')).digest('base64url'), impronta, 'PKCE');
    return Response.json ? Response.json({ access_token: 'AT' }) : new Response('{"access_token":"AT"}');
  }
  assert.equal(o.headers.Authorization, 'Bearer AT');
  return new Response(JSON.stringify(u.includes('google')
    ? { sub: '111', name: 'Teo è qui' } : { id: '222', username: 'micio', global_name: nomeDiscord }));
}
globalThis.fetch = fetchProvider;

async function inizia(p = 'google', ritorno = GIOCO) {
  const r = await chiedi(`/login/${p}?ritorno=${encodeURIComponent(ritorno)}`);
  assert.equal(r.status, 302);
  const q = new URL(r.headers.get('location')).searchParams, sc = r.headers.get('set-cookie');
  impronta = q.get('code_challenge');
  return { q, sc, cookie: sc.split(';')[0], state: q.get('state') };
}
const torna = (p, state, cookie, altro = '&code=CODICE') =>
  chiedi(`/callback/${p}?state=${encodeURIComponent(state)}${altro}`, { headers: cookie ? { Cookie: cookie } : {} });
async function accedi(p = 'google') {
  const { state, cookie } = await inizia(p);
  const l = (await torna(p, state, cookie)).headers.get('location');
  assert.ok(l.startsWith(`${GIOCO}#accesso=`), l);
  return l.split('#accesso=')[1];
}
const con = (t, altro = {}) => ({ Authorization: `Bearer ${t}`, Origin: ORIGINE, ...altro });
const finisce = async (r, codice) => {
  const x = await r;
  assert.equal(x.status, 302);
  assert.equal(x.headers.get('location'), `${GIOCO}#accesso-errore=${codice}`);
};
const altera = s => (s[0] === 'A' ? 'B' : 'A') + s.slice(1);
const falsifica = t => { const [c, f] = t.split('.'); return `${c}.${altera(f)}`; };
async function traMs(ms, fn) { const vero = Date.now; Date.now = () => vero() + ms; try { return await fn(); } finally { Date.now = vero; } }

// ---------- prove ----------
let ok = 0, ko = 0;
async function prova(nome, fn) {
  try { await fn(); ok++; console.log(`  ok  ${nome}`); }
  catch (e) { ko++; console.error(`  KO  ${nome}\n      ${e.stack}`); }
}
console.warn = () => {};   // avvisi attesi nelle prove sugli errori
console.error = (orig => (...a) => (/^(accesso|database|errore)$/.test(a[0]) ? null : orig(...a)))(console.error);

console.log('Server');
await prova('login: scope minimi, PKCE, cookie protetto, no-store', async () => {
  const g = await inizia('google');
  assert.equal(g.q.get('scope'), 'openid profile');
  assert.equal(g.q.get('code_challenge_method'), 'S256');
  assert.equal(g.q.get('redirect_uri'), `${S}/callback/google`);
  for (const a of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(g.sc.includes(a), a);
  assert.ok(!g.q.toString().includes(g.cookie.split('=')[1]), 'il verificatore non esce dal cookie');
  assert.equal((await inizia('discord')).q.get('scope'), 'identify');
});
for (const p of ['google', 'discord']) await prova(`flusso riuscito con ${p}`, async () => {
  const { state, cookie } = await inizia(p), r = await torna(p, state, cookie);
  const l = new URL(r.headers.get('location'));
  assert.equal(l.search, ''); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.match(r.headers.get('set-cookie'), /Max-Age=0/);
  const me = await chiedi('/me', { headers: con(l.hash.slice('#accesso='.length)) });
  assert.deepEqual(await me.json(), { nome: p === 'google' ? 'Teo è qui' : 'Micio', provider: p });
});
await prova('si salva solo il necessario', async () => {
  assert.deepEqual(Object.keys(DB.righe.get('google|111')).sort(), ['aggiornato', 'creato', 'id', 'nome', 'provider', 'salvataggio']);
});
await prova('nome ripulito e accorciato', async () => {
  nomeDiscord = `\u202e\u0000${'🐱'.repeat(60)}`; await accedi('discord'); nomeDiscord = 'Micio';
  assert.equal(DB.righe.get('discord|222').nome, '🐱'.repeat(40));
});
await prova('state manomesso, mancante, di altro browser o altro provider', async () => {
  const { state, cookie } = await inizia(), prima = esterne.length;
  await finisce(torna('google', altera(state), cookie), 'stato');
  await finisce(torna('google', falsifica(state), cookie), 'stato');
  await finisce(torna('google', '', cookie), 'stato');
  await finisce(torna('google', state, null), 'stato');
  await finisce(torna('google', state, '__Host-vdg-login=altro'), 'stato');
  await finisce(torna('discord', state, cookie), 'stato');
  assert.equal(esterne.length, prima, 'nessuna chiamata al provider');
});
await prova('state scaduto', async () => {
  const { state, cookie } = await inizia();
  await traMs(11 * 60_000, () => finisce(torna('google', state, cookie), 'scaduto'));
});
await prova('accesso annullato e provider guasto', async () => {
  const { state, cookie } = await inizia();
  await finisce(torna('google', state, cookie, '&error=access_denied'), 'annullato');
  guasto = true; await finisce(torna('google', state, cookie), 'provider'); guasto = false;
});
await prova('database guasto: errore pulito', async () => {
  const { state, cookie } = await inizia(), vero = env.DB;
  env.DB = { prepare() { throw new Error('giù'); } };
  await finisce(torna('google', state, cookie), 'server'); env.DB = vero;
});
await prova('ritorno non consentito', async () => {
  for (const r of ['https://cattivo.it/', `${GIOCO}x`, GIOCO.slice(0, -1), `${GIOCO}#`, 'https://dez187.github.io.cattivo.it/vita-da-gatto/', '//cattivo.it', '']) {
    const x = await chiedi(`/login/google?ritorno=${encodeURIComponent(r)}`);
    assert.equal(x.status, 400, r); assert.equal(x.headers.get('location'), null);
  }
});
await prova('token falso, assente, scaduto o di altro tipo', async () => {
  const t = await accedi(), { state } = await inizia();
  for (const x of [falsifica(t), altera(t), `${t}.a`, 'ciao', 'a.b', state]) assert.equal((await chiedi('/me', { headers: con(x) })).status, 401);
  assert.equal((await chiedi('/me')).status, 401);
  const e2 = { ...env, SESSION_SECRET: 'y'.repeat(40) };
  assert.equal((await chiedi('/me', { headers: con(t) }, e2)).status, 401);
  await traMs(59 * 864e5, async () => assert.equal((await chiedi('/me', { headers: con(t) })).status, 200));
  await traMs(61 * 864e5, async () => assert.equal((await chiedi('/me', { headers: con(t) })).status, 401));
});
await prova('CORS solo per le origini consentite', async () => {
  const pre = o => chiedi('/save', { method: 'OPTIONS', headers: { Origin: o, 'Access-Control-Request-Method': 'PUT' } });
  const si = await pre(ORIGINE);
  assert.equal(si.status, 204); assert.equal(si.headers.get('access-control-allow-origin'), ORIGINE);
  assert.match(si.headers.get('access-control-allow-methods'), /PUT.*DELETE/);
  assert.match(si.headers.get('access-control-allow-headers'), /Authorization/);
  for (const o of ['https://cattivo.it', 'http://dez187.github.io', 'null']) {
    const no = await pre(o);
    assert.equal(no.status, 403); assert.equal(no.headers.get('access-control-allow-origin'), null);
    assert.equal((await chiedi('/providers', { headers: { Origin: o } })).status, 403);
  }
  const err = await chiedi('/me', { headers: { Origin: ORIGINE } });
  assert.equal(err.headers.get('access-control-allow-origin'), ORIGINE, 'anche sugli errori');
  assert.equal(err.headers.get('vary'), 'Origin');
});
await prova('salvataggio: andata e ritorno, limiti e JSON non valido', async () => {
  const h = con(await accedi());
  const metti = body => chiedi('/save', { method: 'PUT', headers: h, body });
  const prendi = async () => (await (await chiedi('/save', { headers: h })).json()).salvataggio;
  assert.equal(await prendi(), null);
  assert.equal((await metti('{"pesci":3,"nome":"Fuffì"}')).status, 200);
  assert.deepEqual(await prendi(), { pesci: 3, nome: 'Fuffì' });
  const lungo = n => `{"a":"${'x'.repeat(n - 8)}"}`;
  assert.equal((await metti(lungo(32769))).status, 413);
  assert.equal((await metti(`{"a":"${'è'.repeat(20000)}"}`)).status, 413, 'conta i byte, non i caratteri');
  for (const b of ['[1]', 'null', '3', '"x"', '{', '', new Uint8Array([0x7b, 0xff, 0x7d])]) assert.equal((await metti(b)).status, 400, String(b));
  assert.deepEqual(await prendi(), { pesci: 3, nome: 'Fuffì' }, 'i rifiuti non toccano i dati');
  assert.equal((await metti(lungo(32768))).status, 200);
  await accedi(); assert.equal((await prendi()).a.length, 32760, 'un nuovo accesso conserva i progressi');
});
await prova('cancellazione: sparisce tutto e i vecchi token non rivivono', async () => {
  const t = await accedi('discord'), g = await accedi('google');
  assert.equal((await chiedi('/account', { method: 'DELETE', headers: con(t) })).status, 200);
  assert.equal(DB.righe.has('discord|222'), false); assert.equal(DB.righe.has('google|111'), true);
  assert.equal((await chiedi('/me', { headers: con(t) })).status, 401);
  const nuovo = await traMs(5000, () => accedi('discord'));
  assert.equal((await chiedi('/me', { headers: con(t) })).status, 401);
  assert.equal((await chiedi('/me', { headers: con(nuovo) })).status, 200);
  assert.equal((await chiedi('/me', { headers: con(g) })).status, 200);
});
await prova('provider non configurati e server incompleto', async () => {
  const lista = async e => (await (await chiedi('/providers', {}, e)).json()).providers;
  assert.deepEqual(await lista(env), ['google', 'discord']);
  const soloG = { ...env, DISCORD_CLIENT_SECRET: '' };
  assert.deepEqual(await lista(soloG), ['google']);
  assert.equal((await chiedi('/login/discord', {}, soloG)).status, 404);
  for (const manca of ['SESSION_SECRET', 'DB', 'ALLOWED_RETURN']) {
    const e = { ...env, [manca]: undefined };
    assert.deepEqual(await lista(e), []);
    assert.equal((await chiedi('/me', {}, e)).status, 503);
  }
  assert.equal((await chiedi('/login/constructor')).status, 404);
  assert.equal((await chiedi('/boh')).status, 404);
});
await prova('http viene portato su https', async () => {
  const r = await worker.fetch(new Request(`${S.replace('https', 'http')}/me`), env);
  assert.equal(r.status, 308); assert.equal(r.headers.get('location'), `${S}/me`);
});

// ---------- client vero contro server vero, con browser finto ----------
console.log('Client');
const sorgente = (await leggi('../src/cloud.js')).replace('const INTERVALLO = 8000;', 'const INTERVALLO = 150;');
assert.ok(sorgente.includes('INTERVALLO = 150'));
let n = 0, put = [], giu = false;
const dispositivo = new Map();
globalThis.localStorage = { getItem: k => dispositivo.get(k) ?? null, setItem: (k, v) => dispositivo.set(k, String(v)), removeItem: k => dispositivo.delete(k) };
globalThis.history = { state: null, replaceState(_s, _t, u) { location.hash = ''; location.pulito = u; } };
function pagina(hash = '') {
  globalThis.location = { origin: ORIGINE, pathname: '/vita-da-gatto/index.html', search: '', hash, assign(u) { this.verso = u; } };
}
globalThis.fetch = async (u, o = {}) => {
  if (!String(u).startsWith(S)) return fetchProvider(u, o);
  if (giu) throw new TypeError('rete');
  if (o.method === 'PUT') put.push({ t: Date.now(), ...JSON.parse(o.body), keepalive: o.keepalive });
  return worker.fetch(new Request(u, { method: o.method, headers: { ...o.headers, Origin: ORIGINE }, body: o.body }), env);
};
const client = (url = S) => modulo(`${sorgente.replace(/import \{ SERVER_URL \}.*\n/, `const SERVER_URL = '${url}';\n`)}\n//${n++}`);
async function clientDentro() {
  const t = await accedi('discord'); pagina(`#accesso=${t}`);
  dispositivo.set('vdg-login', String(Date.now()));
  const c = await client();
  assert.deepEqual(await c.avvia(), { utente: { nome: 'Micio', provider: 'discord' }, errore: null });
  put = []; return c;
}
const pausa = ms => new Promise(r => setTimeout(r, ms));

await prova('spento con SERVER_URL vuoto', async () => {
  pagina(); dispositivo.clear();
  const c = await client('');
  assert.equal(c.cloudAttivo(), false);
  assert.deepEqual(await c.avvia(), { utente: null, errore: null });
  assert.deepEqual([await c.provider(), c.entra('google'), await c.carica(), await c.salva({ a: 1 }), await c.salvaSubito({ a: 1 }), await c.eliminaAccount()],
    [[], false, null, false, false, false]);
  c.esci();
});
await prova('entra() usa un ritorno accettato dal server', async () => {
  pagina(); const c = await client();
  assert.deepEqual(await c.provider(), ['google', 'discord']);
  c.entra('google');
  assert.equal((await chiedi(location.verso.slice(S.length))).status, 302);
});
await prova('avvia(): token conservato e tolto dall\'indirizzo', async () => {
  await clientDentro();
  assert.equal(location.hash, ''); assert.equal(location.pulito, '/vita-da-gatto/index.html');
  assert.ok(dispositivo.get('vdg-token')); assert.equal(dispositivo.has('vdg-login'), false);
});
await prova('token ricevuto senza aver chiesto l\'accesso: rifiutato', async () => {
  dispositivo.clear(); pagina(`#accesso=${await accedi()}`);
  const r = await (await client()).avvia();
  assert.equal(r.utente, null); assert.match(r.errore, /verificare/); assert.equal(dispositivo.has('vdg-token'), false);
});
await prova('errore nel fragment tradotto in italiano', async () => {
  dispositivo.clear(); pagina('#accesso-errore=annullato');
  assert.deepEqual(await (await client()).avvia(), { utente: null, errore: 'Accesso annullato.' });
});
await prova('salva(): bloccato prima di carica(), poi accorpato', async () => {
  const c = await clientDentro();
  assert.equal(await c.salva({ v: 0 }), false); assert.equal(c.caricamentoRiuscito(), false);
  await c.carica(); assert.equal(c.caricamentoRiuscito(), true);
  const esiti = [c.salva({ v: 1 }), c.salva({ v: 2 }), c.salva({ v: 3 })];
  assert.deepEqual(await Promise.all(esiti), [true, true, true]);
  await Promise.all([c.salva({ v: 4 }), c.salva({ v: 5 })]);
  assert.deepEqual(put.map(p => p.v), [3, 5]);
  assert.ok(put[1].t - put[0].t >= 145, `intervallo ${put[1].t - put[0].t}`);
  assert.deepEqual(await c.carica(), { v: 5 });
});
await prova('salvaSubito(): immediato, keepalive, sostituisce quello in attesa', async () => {
  const c = await clientDentro(); await c.carica();
  await c.salva({ v: 10 });
  const vecchio = c.salva({ v: 11 });
  assert.equal(await c.salvaSubito({ v: 12 }), true); assert.equal(await vecchio, true);
  await c.salvaSubito({ v: 12 }); await pausa(200);
  assert.deepEqual(put.map(p => [p.v, p.keepalive]), [[10, false], [12, true]]);
  const ciclico = {}; ciclico.io = ciclico;
  assert.equal(await c.salva(ciclico), false);
  assert.equal(await c.salva({ a: 'x'.repeat(40000) }), false);
});
await prova('server giù: nessuna eccezione e token conservato', async () => {
  const c = await clientDentro(); await c.carica(); giu = true;
  assert.equal(await c.salva({ v: 20 }), false);
  assert.equal(await c.salvaSubito({ v: 20 }), false);
  assert.equal(await c.carica(), null); assert.equal(await c.eliminaAccount(), false);
  assert.deepEqual(await c.provider(), []);
  pagina(); const r = await (await client()).avvia(); giu = false;
  assert.equal(r.utente, null); assert.match(r.errore, /non raggiungibile/);
  assert.ok(dispositivo.get('vdg-token'));
  assert.equal((await (await client()).avvia()).utente.nome, 'Micio', 'quando torna su si riprende');
});
await prova('401: uscita pulita', async () => {
  const c = await clientDentro(); await c.carica();
  DB.righe.delete('discord|222');
  assert.equal(await c.salva({ v: 30 }), false);
  assert.equal(dispositivo.has('vdg-token'), false); assert.equal(await c.carica(), null);
});
await prova('esci() manda l\'ultimo salvataggio; eliminaAccount() cancella', async () => {
  let c = await clientDentro(); await c.carica();
  await c.salva({ v: 40 }); c.salva({ v: 41 }); c.esci(); await pausa(50);
  assert.equal(dispositivo.has('vdg-token'), false);
  assert.equal(DB.righe.get('discord|222').salvataggio, '{"v":41}');
  c = await clientDentro();
  assert.equal(await c.eliminaAccount(), true);
  assert.equal(DB.righe.has('discord|222'), false); assert.equal(dispositivo.has('vdg-token'), false);
});

console.log(`\n${ok} prove riuscite, ${ko} fallite`);
process.exitCode = ko ? 1 : 0;
