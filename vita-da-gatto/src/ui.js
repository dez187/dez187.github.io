// Menu, diario, impostazioni, avvisi.
import { BODIES, COATS } from './cat.js';
import { dati, MISSIONI } from './dati.js';
import { METEO } from './cielo.js';
import { GATTI } from './mondo.js';
import { stato, opinione, PERSONE } from './giorni.js';

export const $ = s => document.querySelector(s);
export const el = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) k === 'class' ? e.className = p[k] : k in e && k !== 'style' ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...c.filter(x => x != null)); return e; };
const LUCCHETTO = '<svg viewBox="0 0 16 16" fill="#3a2415" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>';
const SAGOME = {
  strada: '<path d="M12 42V27c0-4 3-6 7-6h24l5-7-1-8 5 4h4l5-4v9c0 4-3 7-7 8l-3 3v16h-3V30H20l-2 12h-3l1-11zM12 27C6 24 7 12 11 5l2 1c-3 8-3 14 1 18z"/>',
  atleta: '<path d="M11 42V27c0-5 3-7 8-7h23l5-5-1-10 6 5h4l6-5v10c0 5-3 7-7 8l-2 4v15h-4l-1-12H21l-3 12h-4l1-11zM11 27C4 23 5 11 10 3l3 1c-4 9-3 15 2 19z"/>',
  casa: '<path d="M8 42V28c0-8 6-11 13-11h20l5-3-1-9 6 4h6l6-4v9c0 6-3 9-7 10l-1 3v15h-6v-5H19v5h-5v-7zM9 29C1 25 2 13 8 6l5 2C8 15 9 20 14 23z"/>'
};
export const tinta = id => { const c = COATS[id].c; return `linear-gradient(135deg,${c[0]} 0 46%,${c[1]} 46% 70%,${c[2]} 70%)`; };

export class UI {
  constructor(h) {
    this.h = h; this.av = $('#avvisi');
    $('#nome').oninput = e => { dati.s.nome = e.target.value.trim() || 'Micio'; dati.scrivi(); };
    $('#gioca').onclick = () => h.gioca(); $('#b-diario').onclick = () => this.diario(); $('#b-pausa').onclick = () => this.pausa();
    document.querySelectorAll('[data-apri]').forEach(b => b.onclick = () => this[b.dataset.apri]());
    const d = this.d = $('#foglio'); d.querySelector('.chiudi').onclick = () => d.close(); d.addEventListener('close', () => h.chiuso()); d.addEventListener('click', e => { if (e.target === d) d.close(); });
    const ic = { fame: ['Fame', '#e0a53c', '<path d="M3 13h20c0 6-3 9-7 9h-6c-4 0-7-3-7-9zm4-3a3 3 0 0 1 5-3 3 3 0 0 1 5 0 3 3 0 0 1 3 3z"/>'], energia: ['Energia', '#7fb0c9', '<path d="M17 3a10 10 0 1 0 6 15A9 9 0 0 1 17 3z"/>'], gioco: ['Divertimento', '#d8503a', '<path d="M4 10l9-6 9 6v11H4zm2 2v7h14v-7z"/><path d="M11 9h4v6h-4z"/>'] };
    this.bis = {}; for (const k in ic) { const e = el('div', { title: ic[k][0], role: 'img' }); e.style.setProperty('--c', ic[k][1]); e.innerHTML = `<svg viewBox="0 0 26 26" aria-hidden="true">${ic[k][2]}</svg>`; $('#bisogni').append(e); this.bis[k] = { e, n: ic[k][0], v: -1 }; }
  }
  /* ---- menu ---- */
  menu() {
    const s = dati.s, c = $('#corpi'); c.replaceChildren(); $('#nome').value = s.nome; $('#gioca').textContent = s.iniziato ? 'Torna in giro' : 'Esci dalla scatola';
    for (const [id, b] of Object.entries(BODIES)) { const e = el('button', { role: 'radio', 'aria-checked': id === s.body }); e.innerHTML = `<svg viewBox="0 0 70 46" fill="currentColor" aria-hidden="true">${SAGOME[id]}</svg>`; e.append(b.name); e.onclick = () => { s.body = id; dati.scrivi(); this.h.aspetto(); this.menu(); }; c.append(e); }
    const B = BODIES[s.body], q = $('#qualita'); q.replaceChildren(el('p', {}, B.tag + '. ' + B.perks.join('. ') + '.')); for (const [k, v] of Object.entries(B.bars)) { const u = el('u', { 'aria-label': v + ' su 5' }); for (let i = 1; i <= 5; i++) u.append(el('i', { class: i <= v ? 'p' : '' })); q.append(el('div', {}, k, u)); }
    const m = $('#manti'); m.replaceChildren(); const dice = id => { const k = COATS[id], ok = s.coats.includes(id); $('#manto-t').textContent = ok ? k.name : `${k.name}: ${k.how.toLowerCase()} (${Math.min(dati.n(k.need.stat), k.need.n)} su ${k.need.n})`; };
    for (const id in COATS) { const ok = s.coats.includes(id), e = el('button', { role: 'radio', 'aria-checked': id === s.coat, class: ok ? '' : 'chiuso', 'aria-label': COATS[id].name + (ok ? '' : ', da sbloccare: ' + COATS[id].how) }); if (ok) e.style.background = tinta(id); else e.innerHTML = LUCCHETTO; e.onmouseenter = e.onfocus = () => dice(id); e.onmouseleave = () => dice(s.coat); e.onclick = () => { dice(id); if (!ok) return; s.coat = id; dati.scrivi(); this.h.aspetto(); m.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === e)); }; m.append(e); } dice(s.coat);
  }
  conto(st) { // st: {attivo, utente, provider[], errore}
    const c = $('#conto'); c.replaceChildren(); const P = { google: 'Accedi con Google', discord: 'Accedi con Discord' };
    if (st.utente) { const n = el('p'); n.textContent = `Ciao ${st.utente.nome}, i progressi sono salvati online.`; c.append(n, el('button', { class: 'liscio', onclick: () => this.h.esci() }, 'Esci dall\u2019account')); return; }
    if (st.errore) { const n = el('p'); n.textContent = st.errore; c.append(n); }
    if (st.attivo && st.provider?.length) c.append(el('p', {}, 'I progressi restano su questo dispositivo. Accedi per ritrovarli ovunque.'), ...st.provider.filter(p => P[p]).map(p => el('button', { class: 'liscio', onclick: () => this.h.entra(p) }, P[p])));
    else c.append(el('p', {}, 'I progressi si salvano da soli su questo dispositivo.'));
  }
  /* ---- fogli ---- */
  apri(t, ...c) { this.d.querySelector('h2').textContent = t; const b = this.d.querySelector('.corpo'); b.replaceChildren(...c); b.scrollTop = 0; if (!this.d.open) this.d.showModal(); this.h.aperto(); }
  pausa() { const b = (t, f) => el('button', { class: 'liscio', onclick: f }, t); this.apri('Pausa', el('div', { class: 'azioni' }, b('Continua', () => this.d.close()), b('Diario', () => this.diario()), b('Comandi', () => this.comandi()), b('Impostazioni', () => this.opzioni()), b('Riportami a casa', () => { this.d.close(); this.h.casa(); }), b('Cambia gatto', () => { this.d.close(); this.h.menu(); })), this.riepilogo()); }
  riepilogo() { const n = k => dati.n(k), u = el('ul', { class: 'righe' }); for (const [t, v] of [['Oggetti rotti', n('rotti')], ['Danni totali', Math.round(n('euro')) + ' €'], ['Graffi sui mobili', n('graffi')], ['Topolini e uccellini', n('prede')], ['Foglie e fiocchi al volo', n('foglie') + n('fiocchi')], ['Pisolini', n('dormite')], ['Scatole provate', n('scatole')]]) u.append(el('li', {}, el('b', {}, t), el('em', {}, String(v)))); return u; }
  diario(tab = 'oggi') {
    const T = { oggi: 'Oggi', missioni: 'Cose da fare', manti: 'Mantelli', tesori: 'Tesori', gatti: 'Gatti' }, nav = el('div', { class: 'linguette', role: 'tablist' }); for (const k in T) nav.append(el('button', { role: 'tab', 'aria-selected': k === tab, onclick: () => this.diario(k) }, T[k])); let c; const s = dati.s;
    if (tab === 'oggi') { const G = s.giorno, u = el('ul', { class: 'righe' }), v = el('ul', { class: 'righe' }); for (const r of stato(s)) u.append(el('li', { class: r.ok ? 'fatto' : '' }, el('b', {}, r.t), el('em', {}, r.ok ? 'Fatto' : r.n > 1 ? r.fatte + ' / ' + r.n : '')));
      for (const id in PERSONE) { const m = G.mem[id]; if (m || id === 'casa') v.append(el('li', {}, el('b', {}, PERSONE[id].nome), el('span', {}, opinione(id, m || 0)))); } const f = dati.n('giornate');
      c = el('div', {}, el('h3', {}, 'Giorno ' + G.n), el('p', { class: 'nota' }, 'Si ricomincia all\u2019alba. Dormendo il tempo passa prima. Giornate complete finora: ' + f + '.'), u, el('h3', {}, 'Chi si ricorda di te'), v); }
    else if (tab === 'missioni') { c = el('ul', { class: 'righe' }); for (const m of [...MISSIONI].sort((a, b) => s.missioni.includes(a.id) - s.missioni.includes(b.id))) { const ok = s.missioni.includes(m.id); c.append(el('li', { class: ok ? 'fatto' : '' }, el('b', {}, m.t), el('em', {}, ok ? 'Fatto' : m.n > 1 ? `${Math.min(Math.round(dati.n(m.s)), m.n)} / ${m.n}` : ''), ok ? null : el('span', {}, m.d))); } }
    else if (tab === 'manti') { c = el('div', { class: 'griglia' }); for (const [id, k] of Object.entries(COATS)) { const ok = s.coats.includes(id), i = el('i'); i.style.background = tinta(id); const d = el('div', { class: ok ? '' : 'no' }, i, el('span', {}, el('b', {}, k.name), ok ? 'Sbloccato' : `${k.how} (${Math.min(dati.n(k.need.stat), k.need.n)}/${k.need.n})`)); if (ok) { const b = el('button', { class: 'testo', onclick: () => { s.coat = id; dati.scrivi(); this.h.aspetto(); this.diario('manti'); } }, s.coat === id ? 'Lo porti ora' : 'Indossa'); d.lastChild.replaceChild(b, d.lastChild.lastChild); } c.append(d); } }
    else if (tab === 'tesori') { c = el('ul', { class: 'righe' }); for (const t of this.h.tesori()) { const ok = s.tesori.includes(t.id); c.append(el('li', { class: ok ? 'fatto' : '' }, el('b', {}, ok ? t.name : 'Ancora nascosto'), el('em', {}, ok ? 'Trovato' : ''), ok ? null : el('span', {}, `Zona: ${t.zona}`))); } }
    else { c = el('ul', { class: 'righe' }); for (const g of GATTI) { const a = s.amici.includes(g.id), v = s.stats['visto_' + g.id]; c.append(el('li', { class: a ? 'fatto' : '' }, el('b', {}, v || a ? g.name : 'Un gatto che non conosci'), el('em', {}, a ? 'Amico' : ''), el('span', {}, a ? g.chi : v ? `${g.chi}. «${g.chiede}» ${Math.min(Math.round(dati.n(g.stat)), g.n)} su ${g.n}.` : g.chi))); } }
    this.apri('Diario', nav, c);
  }
  comandi() { const d = el('dl', { class: 'tasti' }); const r = (k, t) => d.append(el('dt', {}, ...k.map(x => el('kbd', {}, x))), el('dd', {}, t)); r(['W', 'A', 'S', 'D'], 'Cammina (anche con le frecce)'); r(['Mouse'], 'Guarda intorno'); r(['Spazio'], 'Salta. Il cerchietto mostra dove atterri'); r(['Maiusc'], 'Corri'); r(['C'], 'Acquattati: fai meno rumore. Poi Spazio per balzare'); r(['Clic', 'F'], 'Zampata su ciò che indica il puntatore. Diventa rosso quando ci arrivi'); r(['E'], 'Usa: scatole, divano, ciotole, cibo, gatti e persone'); r(['G'], 'Prendi in bocca un oggetto piccolo, o posalo'); r(['V'], 'Strusciati su persone, gatti e mobili'); r(['B'], 'Pancia all\u2019aria: agli umani piace, e a volte danno da mangiare'); r(['H'], 'Annusa: trova tesori, scatole e topolini vicini'); r(['X'], 'Soffia: se resti fermo, mette in fuga anche il cane'); r(['Z'], 'Siediti'); r(['R'], 'Dormi dove sei'); r(['Q'], 'Miagola: chi ha del cibo te ne dà'); r(['J'], 'Diario'); r(['Esc'], 'Pausa'); this.apri('Comandi', d, el('p', {}, 'Sul telefono trovi la leva a sinistra, i tasti a destra e trascini lo schermo per guardare. Se lasci il gatto da solo per un po\u2019, farà di testa sua.')); }
  opzioni() {
    const o = dati.s.opz, g = el('div', { class: 'opz' }), riga = (t, e) => { const id = 'o' + g.children.length; e.id = id; g.append(el('label', { htmlFor: id }, t), e); }, sel = (k, m) => { const e = el('select'); for (const v in m) e.append(el('option', { value: v, selected: o[k] === v }, m[v])); e.onchange = () => { o[k] = e.value; dati.scrivi(); this.h.opzioni(); }; return e; }, rng = (k, a, b) => { const e = el('input', { type: 'range', min: a, max: b, step: .05, value: o[k] }); e.oninput = () => { o[k] = +e.value; this.h.opzioni(); }; e.onchange = () => dati.scrivi(); return e; };
    riga('Grafica', sel('q', { auto: 'Automatica', alta: 'Alta', media: 'Media', bassa: 'Bassa' })); riga('Tempo', sel('meteo', { auto: 'Cambia da solo', ...METEO })); riga('Suoni', rng('effetti', 0, 1)); riga('Ambiente', rng('ambiente', 0, 1)); riga('Musica', rng('musica', 0, 1)); riga('Sensibilità dello sguardo', rng('sens', .3, 2.5)); const inv = el('input', { type: 'checkbox', checked: o.inverti }); inv.onchange = () => { o.inverti = inv.checked; dati.scrivi(); }; riga('Inverti su e giù', inv); const mir = el('input', { type: 'checkbox', checked: o.mirino }); mir.onchange = () => { o.mirino = mir.checked; dati.scrivi(); }; riga('Mostra il puntatore', mir); const fp = el('input', { type: 'checkbox', checked: o.fps }); fp.onchange = () => { o.fps = fp.checked; dati.scrivi(); this.h.opzioni(); }; riga('Mostra i fotogrammi al secondo', fp);
    const t = el('textarea', { rows: 2, placeholder: 'Incolla qui un codice di salvataggio' }), m = el('p'); m.style.margin = 0; const b = (x, f) => el('button', { class: 'liscio', onclick: f }, x); let sicuro = false; const az = b('Ricomincia da capo', () => { if (!sicuro) { sicuro = true; az.textContent = 'Cancella davvero i progressi'; return; } dati.azzera(); this.h.azzera(); this.d.close(); });
    g.append(el('div', { class: 'tutta' }, t, b('Copia il mio codice', async () => { const c = dati.esporta(); try { await navigator.clipboard.writeText(c); m.textContent = 'Codice copiato. Incollalo qui su un altro dispositivo.'; } catch { t.value = c; t.select(); m.textContent = 'Copia il codice dal riquadro.'; } }), b('Carica il codice', () => { m.textContent = dati.importa(t.value) ? 'Progressi caricati.' : 'Questo codice non è valido. Controlla di averlo copiato tutto.'; this.h.aspetto(); }), az, this.h.utente() ? b('Elimina account e dati online', () => this.h.elimina(m)) : null, m)); this.apri('Impostazioni', g);
  }
  /* ---- in gioco ---- */
  bisogni(b) { for (const k in this.bis) { const q = this.bis[k], v = Math.round(b[k]); if (v === q.v) continue; q.v = v; q.e.style.setProperty('--v', v); q.e.setAttribute('aria-label', `${q.n} ${v} su 100`); q.e.classList.toggle('basso', v < 18); } }
  missione() { const m = dati.prossima(), e = $('#missione'); e.hidden = !m; if (m) { e.children[0].textContent = m.t; e.children[1].textContent = m.d; } }
  // le tre richieste del giorno, sotto la missione; chi ha appena iniziato vede prima solo le missioni
  oggi() { const s = dati.s, L = s.missioni.length > 2 ? stato(s) : [], k = L.map(r => r.id + r.fatte + r.ok).join(); if (k === this.ok) return; this.ok = k; const e = $('#oggi'); e.hidden = !L.length; e.replaceChildren(...L.map(r => el('li', { class: r.ok ? 'ok' : '' }, r.t + (r.n > 1 && !r.ok ? ' (' + r.fatte + ' su ' + r.n + ')' : '')))); }
  danni(su) { const e = $('#danni'), v = Math.round(dati.n('euro')); e.textContent = v ? v + ' € di danni' : ''; if (su) { e.classList.add('su'); clearTimeout(this.dt); this.dt = setTimeout(() => e.classList.remove('su'), 350); } }
  // m: null per nasconderlo, altrimenti {nome, nota, vicino}; nome vuoto = non si mira a niente
  mirino(m) { const e = $('#mirino'); e.hidden = !m; if (!m) return; const k = m.nome + '|' + m.nota + '|' + m.vicino; if (k === this.mk) return; this.mk = k; e.className = m.nome ? m.vicino ? 'su vicino' : 'su' : ''; e.querySelector('b').textContent = m.nome; e.querySelector('span').textContent = m.nota; }
  presa(x, y) { $('#presa').style.transform = `translate(${Math.min(innerWidth - 150, Math.max(30, x)).toFixed(1)}px,${Math.min(innerHeight - 40, Math.max(90, y)).toFixed(1)}px)`; }
  invito(t) { if (this.it === t) return; this.it = t; const e = $('#invito'); e.hidden = !t; if (t) e.lastElementChild.textContent = t; }
  // gesti in più disponibili in questo momento: [['G', 'Prendi in bocca'], …]
  altri(L) { const k = L.join(); if (k === this.ak) return; this.ak = k; $('#altri').replaceChildren(...L.map(([t, d]) => el('p', {}, el('kbd', {}, t), d))); }
  // quello che dicono gli umani, sopra la loro testa
  fumetti(L) { const m = this.fu || (this.fu = new Map()); for (const [id, e] of m) if (!L.some(k => k.id === id)) { e.remove(); m.delete(id); } for (const k of L) { let e = m.get(k.id); if (!e) { e = el('p'); m.set(k.id, e); $('#fumetti').append(e); } if (e.textContent !== k.t) { e.textContent = k.t; e.larga = 0; } e.style.visibility = k.ok ? '' : 'hidden'; e.larga = e.larga || e.offsetWidth / 2; e.style.transform = `translate(${Math.min(innerWidth - e.larga - 8, Math.max(e.larga + 8, k.x)).toFixed(1)}px,${Math.min(innerHeight - 90, Math.max(64, k.y)).toFixed(1)}px) translate(-50%,-100%)`; } }
  avviso(t, d, forte) { const e = el('div', { class: 'avviso' + (forte ? ' forte' : '') }, el('b', {}, t), d || ''); this.av.append(e); while (this.av.children.length > 3) this.av.firstChild.remove(); setTimeout(() => { e.style.opacity = 0; setTimeout(() => e.remove(), 500); }, forte ? 6000 : 3800); }
  luogo(t) { const e = $('#luogo'); e.textContent = t; e.classList.add('si'); clearTimeout(this.lt); this.lt = setTimeout(() => e.classList.remove('si'), 2400); }
  pensa(t, s = 3) { const e = $('#pensiero'); e.textContent = t; e.hidden = false; this.pt = s; }
  pensiero(dt, x, y, ok) { const e = $('#pensiero'); if (e.hidden) return; this.pt -= dt; if (this.pt <= 0) { e.hidden = true; return; } e.style.visibility = ok ? '' : 'hidden'; e.style.transform = `translate(${Math.min(innerWidth - 240, Math.max(8, x))}px,${Math.max(8, y)}px) translateY(-100%)`; }
  equilibrio(v, s) { const e = $('#equilibrio'); e.hidden = v < .12; if (v >= .12) { e.firstChild.style.left = 50 + s * v * 48 + '%'; e.firstChild.style.background = v > .7 ? '#ff5a46' : ''; } }
}
