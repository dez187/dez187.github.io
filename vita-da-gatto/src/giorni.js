// Giornate: tre richieste al giorno, e la memoria di chi vive nel quartiere.
// Si cambia giorno alle 6 del mattino del gioco. Qui c'è solo la logica, niente grafica.

// d: dove si fa (se ne pesca una per gruppo), s: contatore in dati.s.stats, se: quando può uscire
export const RICHIESTE = [
  { id: 'rotti', d: 'casa', t: 'Rompi 3 cose', s: 'rotti', n: 3 },
  { id: 'graffi', d: 'casa', t: 'Dai 8 graffi ai mobili', s: 'graffi', n: 8 },
  { id: 'robot', d: 'casa', t: 'Fatti un giro sull\u2019aspirapolvere', s: 'giri', n: 1 },
  { id: 'scatole', d: 'casa', t: 'Mettiti in 2 scatole', s: 'inscatola', n: 2 },
  { id: 'regalo', d: 'casa', t: 'Porta un regalo alla tua umana', s: 'regali', n: 1 },
  { id: 'laser', d: 'casa', t: 'Prendi 2 volte il puntino rosso', s: 'laser', n: 2 },
  { id: 'offerte', d: 'strada', t: 'Fatti offrire da mangiare 2 volte', s: 'offerte', n: 2 },
  { id: 'coccole', d: 'strada', t: 'Fatti accarezzare 2 volte', s: 'coccole', n: 2 },
  { id: 'fuga', d: 'strada', t: 'Ruba un pesce e seminalo', s: 'fughe', n: 1 },
  { id: 'cane', d: 'strada', t: 'Fatti rincorrere da Otto e seminalo', s: 'cani', n: 1 },
  { id: 'struscia', d: 'strada', t: 'Strusciati 3 volte', s: 'strusciate', n: 3 },
  { id: 'dono', d: 'strada', t: 'Regala qualcosa a chi lavora in strada', s: 'doni', n: 1 },
  { id: 'rincorsa', d: 'strada', t: 'Vinci una rincorsa con un gatto amico', s: 'rincorse', n: 1, se: s => s.amici.length > 0 },
  { id: 'prede', d: 'caccia', t: 'Acchiappa 2 fra topi e uccellini', s: 'prede', n: 2 },
  { id: 'topo', d: 'caccia', t: 'Acchiappa un topolino', s: 'topi', n: 1 },
  { id: 'filo', d: 'caccia', t: 'Attraversa un filo', s: 'fili', n: 1 },
  { id: 'tetto', d: 'caccia', t: 'Dormi su un tetto', s: 'dormitetto', n: 1, se: s => s.missioni.includes('tetto') },
  { id: 'colore', d: 'caccia', t: 'Lascia 15 impronte di colore', s: 'impronte', n: 15, se: s => s.apt.includes('pittore') },
  { id: 'annusa', d: 'caccia', t: 'Segui il naso: annusa 3 volte', s: 'annusate', n: 3 }
];
const PER_ID = Object.fromEntries(RICHIESTE.map(r => [r.id, r]));

// chi si ricorda del gatto. offre: lascia da parte qualcosa quando la simpatia arriva a 2
export const PERSONE = {
  casa: { nome: 'La tua umana' }, pesce: { nome: 'Il pescivendolo' }, forno: { nome: 'La fornaia', offre: 1 }, bar: { nome: 'Il barista', offre: 1 }, fiori: { nome: 'La fioraia' },
  pina: { nome: 'Nonna Pina', offre: 1 }, legge: { nome: 'Il signore sulla panchina', offre: 1 }, pittore: { nome: 'Il pittore' }, pixel: { nome: 'Il videogiocatore' },
  p1: { nome: 'Il signore in giacca' }, p2: { nome: 'La ragazza in rosso' }, p3: { nome: 'Il ragazzo in giallo' }, p4: { nome: 'Il signor Aldo' }, p5: { nome: 'La signora con la gonna' }, p6: { nome: 'Il ragazzo riccio' }, cane: { nome: 'Otto, il cane' }
};
export function opinione(id, v) {
  if (id === 'casa') return v >= 2 ? 'È fiera di te: doppia scatoletta' : v === 1 ? 'Ti trova bravo' : v === 0 ? 'Ti vuole bene' : v === -1 ? 'È un po\u2019 stufa dei danni' : 'Troppi danni: niente scatoletta';
  if (id === 'cane') return v >= 2 ? '\u00c8 tuo amico' : v === 1 ? 'Ti annusa volentieri, ma ti rincorre ancora' : v === 0 ? 'Ti rincorre appena ti vede' : 'Ti rincorre, e si ricorda perch\u00e9';
  if (id === 'pesce' && v < 0) return v === -1 ? 'Ricorda il furto' : 'Ti tiene d\u2019occhio. Un regalo lo calma';
  return v >= 2 ? PERSONE[id].offre ? 'Ogni giorno ti mette da parte qualcosa' : 'Ti chiama per nome' : v === 1 ? 'Ti trova simpatico' : v === 0 ? 'Non ti conosce ancora' : v === -1 ? 'Ce l\u2019ha un po\u2019 con te' : 'Non ti sopporta';
}

export const vuoto = () => ({ n: 0, ora: 16.2, ric: [], mem: {}, fatto: {}, euro0: 0 });
const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export function pulisciGiorno(o) {
  const g = vuoto(); if (!o || typeof o !== 'object') return g;
  g.n = Math.floor(num(o.n, 0, 99999, 0)); g.ora = num(o.ora, 0, 23.99, 16.2); g.euro0 = num(o.euro0, 0, 1e9, 0);
  if (Array.isArray(o.ric)) g.ric = o.ric.filter(r => r && Object.hasOwn(PER_ID, r.id)).slice(0, 3).map(r => ({ id: r.id, base: num(r.base, 0, 1e9, 0), ok: !!r.ok }));
  if (o.mem && typeof o.mem === 'object') for (const k in PERSONE) if (Number.isFinite(o.mem[k])) g.mem[k] = Math.round(num(o.mem[k], -3, 3, 0));
  if (o.fatto && typeof o.fatto === 'object') for (const k of Object.keys(o.fatto).slice(0, 80)) g.fatto[k.slice(0, 24)] = 1;
  return g;
}

const n = (s, k) => s.stats[k] || 0;
// apre un giorno nuovo e ritorna com'è andato quello appena finito
export function nuovoGiorno(s, caso = Math.random) {
  const g = s.giorno, prima = g.n ? { n: g.n, fatte: g.ric.filter(r => r.ok).length, su: g.ric.length, euro: Math.round(n(s, 'euro') - g.euro0) } : null, ieri = g.ric.map(r => r.id);
  g.n++; g.fatto = {}; g.euro0 = n(s, 'euro'); for (const k in g.mem) if (g.mem[k] < 0) g.mem[k]++; // i torti si dimenticano, un giorno alla volta
  g.ric = ['casa', 'strada', 'caccia'].map(d => { const L = RICHIESTE.filter(r => r.d === d && !ieri.includes(r.id) && (!r.se || r.se(s))), r = L[Math.min(L.length - 1, caso() * L.length | 0)]; return { id: r.id, base: n(s, r.s), ok: false }; });
  return prima;
}
export const stato = s => s.giorno.ric.map(r => { const q = PER_ID[r.id]; return { ...q, ok: r.ok, fatte: r.ok ? q.n : Math.min(q.n, Math.max(0, Math.floor(n(s, q.s) - r.base))) }; });
// segna le richieste appena completate e le ritorna
export function controlla(s) { const L = []; for (const r of s.giorno.ric) if (!r.ok && n(s, PER_ID[r.id].s) - r.base >= PER_ID[r.id].n) { r.ok = true; L.push(PER_ID[r.id]); } return L; }

export const memoria = (s, id) => s.giorno.mem[id] || 0;
// cambia la simpatia di qualcuno; con una chiave vale una volta al giorno. Ritorna [prima, dopo] o null
export function ricorda(s, id, d, chiave) {
  if (!PERSONE[id]) return null; const g = s.giorno, k = id + ':' + chiave; if (chiave) { if (g.fatto[k]) return null; g.fatto[k] = 1; }
  const a = g.mem[id] || 0, b = Math.min(3, Math.max(-3, a + d)); g.mem[id] = b; return a === b ? null : [a, b];
}
