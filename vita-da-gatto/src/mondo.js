// Il quartiere: sei palazzi, cinque appartamenti visitabili, tetti collegati da fili e travi, il parco.
import * as THREE from 'three';
import { Builder, ENV, OPEN_GLSL, VIA_GLSL, canvasTex } from './build.js';
import { A, shade } from './arredi.js';

export const FH = 3.2;
const Q = Math.PI / 2;
const PAL = {
  A: { x0: -6, x1: 6, z0: -5, z1: 5, n: 4, apt: 2, c: '#e2ac55', sh: '#2f6b57', trim: '#f2e3c2' },
  B: { x0: 11, x1: 23, z0: -5, z1: 5, n: 4, apt: 2, c: '#d68a72', sh: '#3f6a4c', trim: '#f4dfcb' },
  C: { x0: -6, x1: 6, z0: 12, z1: 22, n: 4, apt: 3, c: '#ecd9a6', sh: '#7d4a33', trim: '#fff3d6' },
  D: { x0: 11, x1: 23, z0: 12, z1: 22, n: 4, apt: 1, c: '#9bb8aa', sh: '#3c5670', trim: '#edf0e0' },
  E: { x0: -23, x1: -11, z0: -5, z1: 5, n: 3, apt: 2, c: '#c4634c', sh: '#2f5c58', trim: '#f1d9be' },
  F: { x0: -23, x1: -11, z0: 12, z1: 22, n: 3, apt: -1, c: '#e8dcc2', sh: '#4a7a62', trim: '#fff8e6' }
};
export const APT = [
  { id: 'casa', name: 'Casa tua', p: 'A' }, { id: 'pina', name: 'Da nonna Pina', p: 'B' }, { id: 'pittore', name: 'Lo studio del pittore', p: 'C' },
  { id: 'pixel', name: 'La tana dei videogiochi', p: 'D' }, { id: 'trasloco', name: 'L\u2019appartamento in trasloco', p: 'E' }
].map(a => { const p = PAL[a.p]; return { ...a, x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y0: p.apt * FH - .1, y1: (p.apt + 1) * FH, cx: (p.x0 + p.x1) / 2, cz: (p.z0 + p.z1) / 2 }; });

// botteghe aperte al piano terra: u = centro lungo la facciata, w = larghezza, profonde 3 metri
export const BOTTEGHE = [
  { id: 'bar', name: 'Bar Sport', p: 'A', s: 'S', u: 3.6, w: 3.2, c: '#c8503c', muro: '#f0dcb8', pav: '#b98a5c' },
  { id: 'pescheria', name: 'Pescheria', p: 'B', s: 'S', u: 14, w: 3.2, c: '#3f7f8f', muro: '#d6e9ec', pav: '#8fb0b8' },
  { id: 'fiori', name: 'Fiori', p: 'B', s: 'S', u: 20.6, w: 2.6, c: '#6b8e4e', muro: '#e6ecd2', pav: '#b9a68f' },
  { id: 'forno', name: 'Forno', p: 'C', s: 'N', u: 3.6, w: 3.2, c: '#d9a441', muro: '#f6e6c4', pav: '#c77b57' }
].map(v => { const p = PAL[v.p], S = v.s === 'S'; return { ...v, negozio: true, x0: v.u - v.w / 2, x1: v.u + v.w / 2, z0: S ? p.z1 - 3 : p.z0, z1: S ? p.z1 : p.z0 + 3, y0: -.1, y1: 2.8 }; });

// muro con aperture lungo un asse. ops: [{a,b,y0,y1}] (coordinate lungo il muro, quote assolute)
function wall(b, axis, c, t, from, to, y0, y1, ops, color, m = 'plaster') {
  const put = (a, e, lo, hi) => { if (e - a < .01 || hi - lo < .01) return; axis === 'x' ? b.box((a + e) / 2, lo, c, e - a, hi - lo, t, color, { m }) : b.box(c, lo, (a + e) / 2, t, hi - lo, e - a, color, { m }); };
  let p = from; for (const o of [...ops].sort((u, v) => u.a - v.a)) { put(p, o.a, y0, y1); put(o.a, o.b, y0, o.y0); put(o.a, o.b, o.y1, y1); p = o.b; } put(p, to, y0, y1);
}
const SIDES = { N: ['x', 'z0', -1], S: ['x', 'z1', 1], W: ['z', 'x0', -1], E: ['z', 'x1', 1] };
const ROT = { S: 0, E: 1, N: 2, W: 3 };
// punto su una facciata: u lungo il muro, quota y, rotazione che guarda fuori
function face(b, p, side, u, y, fn) { const [ax, k] = SIDES[side]; ax === 'x' ? b.at(u, y, p[k], ROT[side], fn) : b.at(p[k], y, u, ROT[side], fn); }

function finestra(b, lit, sh, trim, aperta) {
  if (!aperta) { b.box(0, 0, .0, 1.02, 1.5, .05, trim, { s: false }); for (const s of [-1, 1]) b.box(s * .245, .05, .012, .42, 1.4, .05, lit ? '#3a4a55' : '#26333c', { m: lit ? 'winOn' : 'win', s: false }); b.box(0, .95, .03, .9, .035, .03, trim, { s: false }); }
  b.box(0, -.1, .1, 1.3, .09, .24, trim, { m: 'plaster' });
  const ang = .0; for (const s of [-1, 1]) { b.box(s * .8, -.02, .05, .5, 1.56, .05, sh, { m: 'plain', s: false }); for (let i = 0; i < 9; i++) b.box(s * .8, .05 + i * .165, .082, .4, .1, .014, shade(sh, 1.16), { s: false }); }
}

function palazzo(b, id, ops) {
  const p = PAL[id], top = p.n * FH, w = p.x1 - p.x0, d = p.z1 - p.z0, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; b.chunk = 'p' + id;
  const a0 = p.apt * FH, a1 = (p.apt + 1) * FH - .16, hasApt = p.apt >= 0;
  if (hasApt) {
    const V = BOTTEGHE.filter(v => v.p === id).sort((a, e) => a.u - e.u);
    if (!V.length) b.box(cx, 0, cz, w, a0 - .01, d, p.c, { m: 'plaster' });
    else { // il piano terra si scava: retro pieno, pilastri fra le botteghe, solaio sopra
      const S = V[0].s === 'S', zf = S ? p.z1 - 1.5 : p.z0 + 1.5, zb = S ? p.z0 + (d - 3) / 2 : p.z1 - (d - 3) / 2; b.box(cx, 0, zb, w, a0 - .01, d - 3, p.c, { m: 'plaster' }); b.box(cx, 2.75, zf, w, a0 - .01 - 2.75, 3, p.c, { m: 'plaster' });
      let x = p.x0; for (const e of [...V.map(v => [v.x0, v.x1]), [p.x1, 0]]) { b.box((x + e[0]) / 2, 0, zf, e[0] - x, 2.75, 3, p.c, { m: 'plaster' }); x = e[1]; }
    }
    b.box(cx, a1, cz, w, top - a1, d, p.c, { m: 'plaster' });
    for (const s of 'NSEW') {
      const [ax, k, o] = SIDES[s], [f, t] = ax === 'x' ? [p.x0, p.x1] : [p.z0, p.z1], os = (ops[s] || []).map(q => ({ ...q, y0: a0 + q.y0, y1: a0 + q.y1 }));
      wall(b, ax, p[k] - o * .075, .15, f, t, a0 - .01, a1, os, p.c);
      wall(b, ax, p[k] - o * .2, .1, f + .15, t - .15, a0 - .01, a1, os, ops.inn || '#f3ead8');
      for (const q of ops[s] || []) face(b, p, s, (q.a + q.b) / 2, a0 + q.y0, () => {
        const wd = q.b - q.a, h = q.y1 - q.y0;
        for (const z of [-1, 1]) b.box(z * (wd / 2 + .032), 0, -.1, .08, h, .262, p.trim, { s: false }); b.box(0, h - .008, -.1, wd + .17, .08, .264, p.trim, { s: false }); if (q.porta) return;
        if (q.y0 > .3) { b.box(0, -.066, .02, wd + .3, .07, .506, p.trim, { m: 'plaster' }); for (const z of [-1, 1]) { b.box(z * (wd / 2 + .36), 0, .05, .6, h, .05, p.sh, { s: false }); for (let i = 0; i < 7; i++) b.box(z * (wd / 2 + .36), .08 + i * .17, .08, .48, .1, .014, shade(p.sh, 1.16), { s: false }); }
          for (const z of [-1, 1]) b.box(z * (wd / 2 - .02), .02, -.5, .03, h - .05, .5, p.trim, { s: false }).box(z * (wd / 2 - .035), .08, -.5, .01, h - .17, .4, '#bfe0e6', { m: 'win', s: false }); }
        b.zone('finestra', 0, .03, -.1, { r: 1.1, label: 'Guarda fuori', yaw: 0 });
      });
    }
    b.box(cx, a0 - .01, cz, w - .3, .012, d - .3, ops.fc || '#c08a58', { m: ops.floor || 'wood' }); b.box(cx, a1 - .012, cz, w - .3, .012, d - .3, '#fbf6ea', { s: false });
  } else b.box(cx, 0, cz, w, top, d, p.c, { m: 'plaster' });
  // facciate
  let k = id.charCodeAt(0) * 3;
  for (let f = 0; f < p.n; f++) {
    for (const s of 'NSEW') {
      const [ax] = SIDES[s], [lo, hi] = ax === 'x' ? [p.x0, p.x1] : [p.z0, p.z1], n = ax === 'x' ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const u = lo + (hi - lo) * (i + .5) / n; k++;
        if (f === 0 && (s === 'S' || s === 'N')) continue;
        if (f === p.apt && (ops[s] || []).some(q => u + 1.1 > q.a && u - 1.1 < q.b)) continue;
        if ((ops.skip || []).some(q => q[0] === s && Math.abs(q[1] - u) < q[3] && Math.abs(q[2] - (f * FH + 1.6)) < 1.7)) continue;
        face(b, p, s, u, f * FH + .95, () => finestra(b, (k * 7919) % 5 < 2, p.sh, p.trim));
      }
    }
    if (f) b.box(cx, f * FH - .12, cz, w + .1, .1, d + .1, p.trim, { m: 'plaster', s: false });
  }
  // zoccolo: si interrompe davanti alle botteghe aperte
  const zc = shade(p.c, .62), Z = BOTTEGHE.filter(v => v.p === id).sort((a, e) => a.u - e.u); for (const s of 'NS') { const z = s === 'N' ? p.z0 - .03 : p.z1 + .03; let x = p.x0 - .06; for (const e of [...Z.filter(v => v.s === s).map(v => [v.x0, v.x1]), [p.x1 + .06, 0]]) { b.box((x + e[0]) / 2, 0, z, e[0] - x, .5, .06, zc, { m: 'plaster', s: false }); x = e[1]; } } for (const x of [p.x0 - .03, p.x1 + .03]) b.box(x, 0, cz, .06, .5, d, zc, { m: 'plaster', s: false });
  // tetto a terrazza con parapetto
  b.box(cx, top - .02, cz, w - .1, .05, d - .1, '#c77b57', { m: 'cotto' }); b.box(cx, top - .25, cz, w + .3, .16, d + .3, p.trim, { m: 'plaster', s: false });
  for (const z of [p.z0, p.z1]) b.box(cx, top, z + (z < cz ? .1 : -.1), w, .35, .2, p.trim, { m: 'plaster' });
  for (const x of [p.x0, p.x1]) b.box(x + (x < cx ? .1 : -.1), top, cz, .2, .35, d - .4, p.trim, { m: 'plaster' });
  b.roofs.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1, y: top });
  for (const [x, z] of [[p.x0 + .1, p.z1 + .07], [p.x1 - .1, p.z0 - .07]]) b.cyl(x, 0, z, .05, top, '#7c5a45', { m: 'metal' });
}
function camino(b, x, y, z, h = 1.1) { b.box(x, y, z, .6, h, .6, '#b8694c', { m: 'brick' }).box(x, y + h, z, .74, .08, .74, '#d9c7a4', { m: 'plaster' }).cyl(x, y + h + .08, z, .14, .28, '#a8573c', { rt: .11 }); }
function antenna(b, x, y, z) { b.cyl(x, y, z, .02, 2.1, '#8e9294', { m: 'metal' }); for (let i = 0; i < 5; i++) b.geo(new THREE.CylinderGeometry(.008, .008, .7 - i * .08, 5), x, y + 2, z + i * .13 - .2, '#a7abad', { m: 'metal', rz: Q }); b.geo(new THREE.CylinderGeometry(.01, .01, .8, 5), x, y + 2, z + .05, '#a7abad', { m: 'metal', rx: Q }); }
function parabola(b, x, y, z, r = 0) { b.at(x, y, z, r, () => { b.cyl(0, 0, 0, .025, .6, '#8e9294', { m: 'metal' }).geo(new THREE.SphereGeometry(.42, 18, 8, 0, 6.3, 0, .95), 0, .72, -.3, '#e9e6dd', { rx: Q - .35 }); }); }
function balcone(b, p, side, u, y, w, d, c) {
  face(b, p, side, u, y, () => {
    b.box(0, -.16, d / 2, w, .16, d, p.trim, { m: 'plaster' }); b.box(0, .92, d - .04, w, .05, .09, c); for (const s of [-1, 1]) b.box(s * (w / 2 - .04), .92, d / 2, .09, .05, d, c);
    for (let i = 0; i <= w / .13; i++) b.box(-w / 2 + .03 + i * .13, 0, d - .04, .018, .92, .018, c, { m: 'metal', s: false }); for (const s of [-1, 1]) for (let i = 1; i < d / .13; i++) b.box(s * (w / 2 - .04), 0, i * .13, .018, .92, .018, c, { m: 'metal', s: false });
    b.solid(0, 0, d - .04, w, .92, .05).solid(-w / 2 + .04, 0, d / 2, .05, .92, d).solid(w / 2 - .04, 0, d / 2, .05, .92, d);
    const q = b.w(0, 0, d / 2), odd = b.T.r & 1, W = (odd ? d : w) / 2, D = (odd ? w : d) / 2; b.roofs.push({ x0: q.x - W, x1: q.x + W, z0: q.z - D, z1: q.z + D, y });
  });
}
function fiori(b, x, y, z, c, r = 0) { b.at(x, y, z, r, () => { b.box(0, 0, 0, .6, .16, .18, '#b9633f', { m: 'plaster' }); for (let i = 0; i < 16; i++) { const a = -.27 + (i % 8) * .077, k = i > 7 ? .05 : -.04; b.sph(a, .2 + (i * 37 % 7) * .018, k, .055, '#4d8448', { seg: 6 }); if (i % 2) b.sph(a + .02, .27 + (i * 53 % 7) * .02, k, .035, c, { seg: 6 }); } }); }

/* ======================= appartamenti ======================= */
function casa(b) {
  const y = 2 * FH; b.chunk = 'iA';
  const I = '#f4e6cb', az = '#a9c6c2';
  wall(b, 'x', -.3, .12, -5.75, 5.75, y, y + 3.04, [{ a: -5.4, b: -4.4, y0: y, y1: y + 2.15 }, { a: 2.9, b: 3.9, y0: y, y1: y + 2.15 }], I);
  wall(b, 'z', .3, .12, -4.75, -.36, y, y + 3.04, [], az); wall(b, 'z', 1.6, .12, -.24, 4.75, y, y + 3.04, [{ a: 1.4, b: 3.4, y0: y, y1: y + 2.3 }], I);
  b.at(0, y, 0, 0, () => {
    // soggiorno
    b.at(-1.9, 0, 2.1, 0, () => A.tappeto(b, 2.9, 2.2, '#b5533c', '#ecd8ae'));
    b.at(-1.9, 0, .32, 0, () => A.sofa(b, '#3f7f78', 2.2));
    b.at(-1.9, 0, 2.05, 0, () => A.tavolo(b, 1.1, .6, .42));
    b.prop('tazza', -2.2, .43, 2.0).prop('libro', -1.7, .43, 2.15).prop('telecomando', -1.55, .43, 1.9).prop('bicchiere', -2.0, .43, 2.2);
    b.at(-1.4, 0, 4.48, 2, () => { A.mobiletto(b, 1.9, .5, .42); b.at(0, .5, 0, 0, () => A.tv(b)); }); b.prop('vaso', -.68, .51, 4.45).prop('cornice', -2.2, .51, 4.45);
    b.at(-5.52, 0, 1.9, 1, () => A.libreria(b, 1.5, 2.05, 5, '#a8794d', 3)); b.prop('soprammobile', -5.5, 2.06, 1.5).prop('vaso', -5.5, 2.06, 1.95).prop('cornice', -5.5, 2.06, 2.4);
    b.at(1.1, 0, .35, 0, () => A.lampada(b)); b.at(-5.3, 0, 3.05, 0, () => A.pianta(b, 1.3)); b.at(1.1, 0, 4.25, 3, () => A.tiragraffi(b));
    b.at(.55, 0, 1.9, 1, () => A.scatola(b, 'casa-salotto')); b.zone('gioco', .6, 0, 2.75, { r: .45, label: 'Gioca col topolino elettronico nuovo', id: 'topo-elettronico', toy: true });
    b.cyl(.6, 0, 2.75, .1, .05, '#8d8f96', { m: 'gloss' }).sph(.6, .07, 2.75, .05, '#8d8f96', { m: 'gloss', sz: 1.5 });
    b.at(-1.9, 1.35, -.22, 0, () => A.quadro(b, .9, .65, '#2f6f97', '#e0a53c')); b.at(-3.2, 1.5, -.22, 0, () => A.quadro(b, .45, .55, '#c8503c', '#33302e'));
    b.prop('palla', -3.6, .1, 3.2, { color: '#d8483a' }).prop('pallina', -.2, .05, 1.3); A.plafoniera(b.at ? sh(b, -1.9, 2.2) : b);
    // cucina
    b.at(5.42, 0, 2.6, 3, () => { A.cucina(b, 3.4); b.at(-.9, 0, 0, 0, () => A.fornello(b)); b.at(.7, 0, 0, 0, () => A.lavello(b)); b.box(0, 1.55, -.1, 3.2, .04, .3, '#a8794d', { m: 'wood' }); });
    b.prop('piatto', 5.45, 1.6, 1.4).prop('tazza', 5.45, 1.6, 1.8).prop('barattolo', 5.45, 1.6, 2.5).prop('barattolo', 5.45, 1.6, 2.75, { color: '#d9a441' }).prop('tazza', 5.45, 1.6, 3.4, { color: '#5c94b8' }).prop('bottiglia', 5.4, .92, 2.55);
    b.at(5.35, 0, .2, 3, () => A.frigo(b)); b.prop('biscotti', 5.3, 1.76, .2);
    b.at(3.35, 0, 1.9, 0, () => { b.at(0, 0, 0, 0, () => A.tavolo(b, 1.2, .8, .74)); b.at(0, 0, .72, 2, () => A.sedia(b)); b.at(0, 0, -.72, 0, () => A.sedia(b)); }); b.prop('piatto', 3.2, .75, 1.9).prop('bicchiere', 3.6, .75, 1.75).prop('pianta', 3.35, .75, 2.1);
    b.at(2.15, 0, 4.25, 0, () => A.ciotole(b)); sh(b, 3.6, 2.2, () => A.plafoniera(b, 3.02, '#ffe9c4')); b.at(3.6, 0, 4.66, 2, () => A.termosifone(b, 1.2));
    // camera
    b.at(-2.5, 0, -3.55, 0, () => A.letto(b, '#5c7fa8', 1.7)); b.at(-3.75, 0, -4.4, 0, () => A.mobiletto(b, .5, .5, .4)); b.at(-1.25, 0, -4.4, 0, () => A.mobiletto(b, .5, .5, .4));
    b.prop('sveglia', -3.75, .51, -4.35).prop('bicchiere', -1.3, .51, -4.35).prop('libro', -1.15, .51, -4.45); b.at(-5.62, 0, -2.3, 1, () => A.termosifone(b, 1.3));
    b.at(-.1, 0, -2.2, 3, () => { b.box(0, .05, -.05, 1.9, 2.1, .56, '#8a6a4c', { m: 'wood', r: .02 }); for (const s of [-1, 1]) b.box(s * .46, .12, .235, .86, 1.96, .02, '#9d7a58', { m: 'wood', s: false }); }); b.at(-.2, 2.15, -2.1, 3, () => A.scatola(b, 'casa-armadio', .6, .5, .26));
    b.at(-2.4, 0, -1.35, 0, () => A.tonda(b, .85, '#e7dfca', '#8fb0a8')); sh(b, -2.6, -2.4, () => A.plafoniera(b)); b.at(-2.5, 1.5, -4.72, 0, () => A.quadro(b, 1.2, .6, '#3f7f78', '#e76f51'));
    // studio e ripostiglio
    b.at(2.1, 0, -4.35, 0, () => A.scrivania(b, '#a8794d')); b.prop('portapenne', 1.6, .75, -4.4).prop('libro', 2.4, .75, -4.3).prop('soprammobile', 2.7, .75, -4.5).prop('mappamondo', 2.05, .75, -4.45);
    b.at(.55, 0, -2.3, 1, () => A.libreria(b, 1.6, 1.6, 4, '#c9a878', 9)); b.prop('vaso', .52, 1.61, -2.7).prop('cornice', .52, 1.61, -2.2).prop('soprammobile', .52, 1.61, -1.8);
    b.at(4.2, 0, -4.2, 0, () => A.scatola(b, 'casa-studio', .75, .6, .34)); b.at(5.2, 0, -4.3, 0, () => A.scatolaChiusa(b)); b.at(5.15, .4, -4.32, 0, () => A.scatolaChiusa(b, .4, .3, .36)); b.at(5.6, 0, -2.3, 3, () => A.termosifone(b, 1.3));
    b.at(3.1, 0, -2.4, 0, () => A.tonda(b, .9, '#d9a441', '#f4ead2')); b.prop('gomitolo', 3.0, .09, -2.2, { color: '#3e5f8a' }); sh(b, 3, -2.5, () => A.plafoniera(b));
    // la mensola dei tesori
    b.box(1.5, 0, -.62, 1.7, .42, .36, '#8a6a4c', { m: 'wood', r: .02 }); b.zone('mensola', 1.5, .42, -.62, { r: .1 });
  });
}
const sh = (b, x, z, fn) => { if (fn) b.at(x, 0, z, 0, fn); else { b.at(x, 0, z, 0, () => A.plafoniera(b)); return { cyl() { return this; }, lamp() { return this; } }; } };

function pina(b) {
  const y = 2 * FH; b.chunk = 'iB';
  wall(b, 'z', 17.6, .12, -4.75, 4.75, y, y + 3.04, [{ a: -.6, b: .9, y0: y, y1: y + 2.3 }], '#efd9c4');
  b.at(17, y, 0, 0, () => {
    b.at(-2.9, 0, .6, 0, () => A.tappeto(b, 3.4, 2.6, '#8e3b3f', '#e3c48c')); b.at(-3.0, 0, -1.0, 0, () => A.sofa(b, '#8c5a78', 2.1)); b.at(-.9, 0, 1.9, 3, () => A.poltrona(b, '#c07a3e')); b.at(-3.0, 0, .9, 0, () => A.tavolo(b, 1.2, .7, .44, '#7a5238'));
    b.prop('tazza', -3.3, .45, .8, { color: '#e8b7bd' }).prop('teiera', -2.9, .45, .95).prop('biscotti', -2.6, .45, .8).prop('gomitolo', -1.6, .09, 2.5, { color: '#d8483a' }).prop('gomitolo', -4.2, .09, 2.2, { color: '#d9a441' });
    b.at(-5.5, 0, 1.6, 1, () => A.libreria(b, 2.2, 1.9, 4, '#7a5238', 5, false)); for (const [i, h] of [.5, .98, 1.45, 1.9].entries()) for (let k = 0; k < 4; k++) b.prop(['porcellana', 'piatto', 'vaso', 'tazza', 'porcellana'][(i + k) % 5], -5.47, h + .01, .8 + k * .5, { color: ['#7fa8c9', '#e8b7bd', '#f2ece0', '#c9d6a3'][(i * 3 + k) % 4] });
    b.at(-3.4, 0, 4.4, 2, () => { A.mobiletto(b, 1.8, .8, .44, '#7a5238'); }); b.prop('radio', -3.9, .81, 4.4).prop('cornice', -3.3, .81, 4.45).prop('porcellana', -2.9, .81, 4.35).prop('cornice', -2.65, .81, 4.45);
    b.at(-.0, 0, 4.2, 0, () => A.pianta(b, 1.2)); b.at(-.1, 0, -4.2, 0, () => A.lampada(b, '#f4c9b0')); b.at(-4.9, 0, -4.1, 1, () => A.scatola(b, 'pina-lana', .55, .46, .28)); b.at(-2.6, 1.5, -4.72, 0, () => A.quadro(b, .8, .6, '#6b8e4e', '#e9c46a')); b.at(-1.5, 1.4, -4.72, 0, () => A.quadro(b, .4, .5, '#8c5a78', '#33302e'));
    b.at(-5.6, 0, -2.3, 1, () => A.termosifone(b, 1.2)); b.at(-2.9, 0, -4.25, 0, () => A.mobiletto(b, 1.4, .76, .44, '#7a5238')); b.prop('porcellana', -3.3, .77, -4.25, { color: '#c9d6a3' }).prop('vaso', -2.9, .77, -4.25).prop('porcellana', -2.5, .77, -4.25);
    sh(b, -2.6, .6, () => A.plafoniera(b, 3.02, '#ffe2b8'));
    // cucina e cuccia
    b.at(3.0, 0, -4.4, 0, () => { A.cucina(b, 4.2, '#e0c27a', '#f6efe0'); b.at(-1, 0, 0, 0, () => A.fornello(b)); b.at(1, 0, 0, 0, () => A.lavello(b)); b.box(0, 1.5, -.1, 3.8, .04, .3, '#7a5238', { m: 'wood' }); });
    for (let i = 0; i < 6; i++) b.prop(i % 2 ? 'barattolo' : 'piatto', 1.5 + i * .58, 1.55, -4.45, { color: ['#e0a53c', '#7fa8c9', '#c8503c'][i % 3] }); b.prop('torta', 3.0, .92, -4.3);
    b.at(3.2, 0, -1.4, 0, () => A.tavolo(b, 1.3, .9, .74, '#7a5238')); b.at(3.2, 0, -.6, 2, () => A.sedia(b, '#7a5238')); b.at(3.2, 0, -2.2, 0, () => A.sedia(b, '#7a5238')); b.prop('vaso', 3.2, .75, -1.4, { color: '#7fa8c9' }).prop('tazza', 2.8, .75, -1.2);
    b.at(4.2, 0, 3.4, 2, () => A.letto(b, '#b9788a', 1.5)); b.at(1.6, 0, 3.3, 1, () => A.mobiletto(b, 1.2, .8, .44, '#7a5238')); b.prop('sveglia', 1.6, .81, 3.0).prop('cornice', 1.6, .81, 3.5); b.at(1.4, 0, 1.6, 0, () => A.ciotole(b)); sh(b, 3.2, .2, () => A.plafoniera(b, 3.02, '#ffe2b8'));
  });
}
function pittore(b) {
  const y = 3 * FH; b.chunk = 'iC';
  b.at(0, y, 17, 0, () => {
    b.box(0, .001, 0, 7.5, .007, 6, '#e9e2d2', { m: 'fabric', s: false }); const col = ['#2f6fb0', '#e0483a', '#f0a81c', '#2f8f68', '#7a4aa0'];
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) b.cyl((r() - .5) * 7.2, .004, (r() - .5) * 5.7, .02 + r() * .12, .007 + i * .00015, col[i % 5], { seg: 9 });
    for (const [x, z, c] of [[-1.6, -.4, 0], [1.4, .8, 1], [-.2, 1.7, 2], [2.2, -1.2, 3]]) { b.cyl(x, .012, z, .36, .012, col[c], { m: 'gloss', seg: 24 }); b.zone('vernice', x, .012, z, { r: .36, color: col[c], auto: true }); b.geo(new THREE.CylinderGeometry(.1, .1, .22, 14), x + .42, .1, z, '#d6d6d6', { m: 'metal', rz: Q, ry: .6 }); }
    b.at(-3.2, 0, -2.2, 1, () => A.cavalletto(b, 0)); b.at(3.4, 0, -2.8, 3, () => A.cavalletto(b, 1)); b.at(.4, 0, 3.4, 2, () => A.cavalletto(b, 2)); b.solid(-3.2, 0, -2.2, .2, 1.5, .6).solid(3.4, 0, -2.8, .2, 1.5, .6).solid(.4, 0, 3.4, .6, 1.5, .2);
    b.at(4.9, 0, 2.2, 3, () => A.sofa(b, '#d9a441', 2)); b.at(-5.3, 0, 2.6, 1, () => A.scrivania(b, '#c9a878')); for (let i = 0; i < 5; i++) b.prop('pennelli', -5.35, .75, 2.0 + i * .28, { color: col[i] });
    b.at(-5.52, 0, -3.1, 1, () => A.libreria(b, 1.3, 2, 5, '#c9a878', 12)); b.prop('busto', -5.45, 2.01, -3.1).prop('vaso', -5.45, 2.01, -2.7, { color: '#2f6fb0' });
    b.at(2.6, 0, 4.4, 2, () => { A.cucina(b, 2.4, '#56627a'); b.at(.5, 0, 0, 0, () => A.lavello(b)); }); b.prop('tazza', 2.2, .92, 4.4).prop('pennelli', 2.0, .92, 4.45).prop('bottiglia', 3.5, .92, 4.4); b.at(-2.6, 0, 4.2, 0, () => A.scatola(b, 'pittore-tele', .7, .55, .3));
    b.at(0, 0, .2, 0, () => A.tavolo(b, 1.1, .7, .6, '#c9a878')); for (let i = 0; i < 4; i++) b.prop('pennelli', -.35 + i * .23, .61, .2 + (i % 2) * .15, { color: col[i + 1] }); b.at(-4.9, 0, 4.1, 0, () => A.pianta(b, 1.6, '#3d5a80'));
    for (const [x, h] of [[-3.6, 1.3], [-2.4, 1.5], [1.2, 1.35], [2.4, 1.5]]) b.at(x, h, -4.72, 0, () => A.quadro(b, .8, .7, col[(x * 3 + 20 | 0) % 5], col[(h * 10 | 0) % 5])); sh(b, -2.5, 0, () => A.plafoniera(b, 3.02, '#fff1d6')); sh(b, 2.5, 0, () => A.plafoniera(b, 3.02, '#fff1d6'));
  });
}
function pixel(b) {
  const y = FH; b.chunk = 'iD';
  wall(b, 'z', 18.5, .12, 12.25, 21.75, y, y + 3.04, [{ a: 16.2, b: 17.6, y0: y, y1: y + 2.3 }], '#4a5272');
  b.at(17, y, 17, 0, () => {
    b.at(-2.2, 0, -.2, 0, () => A.tappeto(b, 3.6, 2.8, '#33305a', '#37c8a8')); b.at(-5.3, 0, .2, 1, () => { A.scrivania(b); A.pc(b); }); b.at(-4.3, 0, .2, 3, () => { b.cyl(0, 0, 0, .28, .05, '#222', { seg: 5 }).cyl(0, .05, 0, .03, .38, '#333').box(0, .42, 0, .5, .1, .5, '#d0407a', { m: 'fabric', r: .04 }).box(0, .5, -.24, .48, .7, .09, '#d0407a', { m: 'fabric', r: .04 }); });
    b.prop('tastiera', -5.1, .75, .1).prop('tazza', -5.2, .75, .75, { color: '#37c8a8' }).prop('pupazzo', -5.5, .75, 1.0).prop('lattina', -5.1, .75, -.5).prop('lattina', -5.3, .75, -.62, { color: '#d0407a' });
    b.at(-2.2, 0, 4.35, 2, () => { A.mobiletto(b, 2, .45, .44, '#2b2d3a'); b.at(0, .45, -.02, 0, () => A.tv(b)); }); b.prop('consolle', -3.0, .46, 4.25).prop('pupazzo', -1.4, .46, 4.35, { color: '#d9a441' }); b.at(-2.2, 0, 1.1, 2, () => A.sofa(b, '#41508a', 2));
    b.at(-5.52, 0, -2.6, 1, () => A.libreria(b, 1.5, 2, 5, '#2b2d3a', 21, false)); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) b.prop(k % 3 === 2 ? 'cubo' : 'pupazzo', -5.5, .41 + i * .4 - .0 + (i === 4 ? 0 : .02), -3.15 + k * .36, { color: ['#d0407a', '#37c8a8', '#e0a53c', '#7a5cff', '#e76f51'][(i * 2 + k) % 5] });
    b.at(-.1, 0, -4.0, 0, () => A.scatola(b, 'pixel-gpu', .7, .5, .3)); b.at(.7, 0, 3.8, 0, () => A.pianta(b, 1)); b.zone('laser', -2.2, 0, -1.4, { r: 1.2 }); b.box(-1.5, 2.9, -4.7, 7, .03, .03, '#7a5cff', { m: 'glow', s: false }).box(-5.72, 2.9, 0, .03, .03, 9.4, '#d0407a', { m: 'glow', s: false });
    b.at(-3.3, 1.35, -4.72, 0, () => A.quadro(b, .7, .95, '#7a5cff', '#37c8a8', '#16172a')); b.at(.3, 1.4, -4.72, 0, () => A.quadro(b, .7, .95, '#d0407a', '#e0a53c', '#16172a')); sh(b, -2, .5, () => b.lamp(0, 2.5, 0, '#a88cff', 7));
    b.at(3.9, 0, 3.4, 2, () => A.letto(b, '#37806f', 1.5)); b.at(2.1, 0, 4.0, 1, () => A.scatola(b, 'pixel-sushi', .5, .42, .26)); b.at(4.2, 0, -4.4, 0, () => { A.cucina(b, 2.6, '#2b2d3a', '#d9d9d9'); b.at(.5, 0, 0, 0, () => A.lavello(b)); }); for (let i = 0; i < 4; i++) b.prop('lattina', 3.2 + i * .14, .92, -4.35, { color: ['#d0407a', '#37c8a8', '#e0a53c', '#7a5cff'][i] });
    b.prop('pizza', 3.9, .92, -4.3); b.at(5.35, 0, -2.3, 3, () => A.frigo(b, '#dfe3e8')); b.at(2.6, 0, -1.5, 0, () => A.ciotole(b)); sh(b, 3.8, 0, () => A.plafoniera(b));
  });
}
function trasloco(b) {
  const y = 2 * FH; b.chunk = 'iE'; wall(b, 'x', .2, .12, -22.75, -11.25, y, y + 3.04, [{ a: -18.4, b: -16.6, y0: y, y1: y + 2.4 }], '#e6e9e2');
  b.at(-17, y, 0, 0, () => {
    const c = (id, x, z, r, ...a) => b.at(x, 0, z, r, () => A.scatola(b, id, ...a)), k = (x, h, z, ...a) => b.at(x, h, z, 0, () => A.scatolaChiusa(b, ...a));
    c('trasloco-1', 2.6, -3.0, 0, .9, .7, .36); c('trasloco-2', -.6, -3.9, 1); c('trasloco-3', -3.6, -1.2, 0, .7, .5, .28); c('trasloco-4', 3.5, 3.2, 1, .8, .6, .34); c('trasloco-5', -2.4, 3.6, 0);
    k(1.3, 0, -4.2, .6, .5, .5); k(1.3, .5, -4.2, .5, .4, .42); k(1.9, 0, -4.3, .5, .36, .45); k(-2.4, 0, -4.2, .7, .5, .5); k(-3.1, 0, -4.2, .5, .4, .45); k(-2.5, .5, -4.2, .5, .4, .45); k(-2.5, .9, -4.2, .4, .34, .4); k(-5.2, 0, -3.9, .6, .6, .6); k(-5.2, .6, -3.9, .5, .4, .5); k(-5.2, 0, -3.1, .6, .4, .5); k(4.9, 0, .9, .7, .5, .6); k(5.0, .5, .9, .5, .4, .5); k(4.3, 0, .9, .5, .4, .5); k(-4.9, 0, 4.2, .7, .5, .6); k(-4.9, .5, 4.2, .6, .5, .5); k(-4.9, 1.0, 4.2, .5, .4, .45); k(-4.1, 0, 4.2, .6, .4, .6);
    b.at(-4.6, 0, 1.6, 1, () => A.poltrona(b, '#7f8f6b')); b.box(1, 0, 4.2, 2.2, .05, 1.0, '#efe9dc', { m: 'fabric', r: .02 }).box(1, .05, 4.2, 2.1, .18, .95, '#f6f2e8', { m: 'fabric', r: .07 }); b.zone('cuccia', 1, .24, 4.2, { r: .9, label: 'Dormi sul materasso', q: 1.3 }); b.cyl(-1, 0, 1.2, .12, 1.6, '#b0603f', { m: 'fabric', s: true });
    b.prop('vaso', 1.3, .91, -4.2).prop('cornice', -2.5, 1.25, -4.2).prop('soprammobile', -5.2, 1.01, -3.9).prop('tazza', 5.0, .91, .9).prop('pallina', .5, .05, -1.5).prop('palla', -1, .1, 3, { color: '#5c94b8' }).prop('libro', 1.9, .37, -4.3).prop('pupazzo', -4.9, 1.41, 4.2);
    sh(b, 1, -2.3, () => { b.cyl(0, 2.55, 0, .01, .5, '#222').sph(0, 2.5, 0, .06, '#ffe6b0', { m: 'glow' }).lamp(0, 2.3, 0, '#ffdca8', 7); }); sh(b, 0, 2.6, () => { b.cyl(0, 2.55, 0, .01, .5, '#222').sph(0, 2.5, 0, .06, '#ffe6b0', { m: 'glow' }).lamp(0, 2.3, 0, '#ffdca8', 7); });
  });
}

/* ======================= botteghe aperte ======================= */
function botteghe(b) {
  for (const v of BOTTEGHE) face(b, PAL[v.p], v.s, v.u, 0, () => {
    const w = v.w, W = (...a) => b.box(...a); b.chunk = 'b' + v.id;
    for (const s of [-1, 1]) W(s * (w / 2 + .05), .1, .05, .14, 2.62, .14, '#4a3226', { m: 'wood', s: false }); W(0, 2.5, .1, w + .3, .42, .12, v.c, { s: false }); b.decals.push({ text: v.name.toUpperCase(), ...b.w(0, 2.71, .17), yaw: b.yaw(), w: w - .2, h: .36, fg: '#fff3d8' });
    W(0, .08, -1.49, w, .03, 2.99, v.pav, { m: 'tile' }); W(0, .1, -2.985, w, 2.65, .03, v.muro, { m: 'plaster', s: false }); for (const s of [-1, 1]) W(s * (w / 2 - .015), .1, -1.49, .03, 2.65, 2.96, v.muro, { m: 'plaster', s: false }); W(0, 2.72, -1.49, w, .03, 2.96, '#fbf6ea', { s: false });
    for (const s of [-1, 1]) W(s * (w / 2 - .035), .11, -1.49, .02, .9, 2.94, shade(v.c, .9), { m: 'tile', s: false }); W(0, .11, -2.965, w - .06, .9, .02, shade(v.c, .9), { m: 'tile', s: false });
    b.cyl(0, 2.5, -1.3, .22, .16, '#ffe6b0', { rt: .06, m: 'glow' }).lamp(0, 2.25, -1.2, '#ffdca8', 9);
    if (v.id === 'pescheria') {
      W(-.4, .11, -1.75, 2.2, .76, .7, '#e8f0f0', { m: 'gloss', r: .02 }); W(-.4, .87, -1.75, 2.14, .05, .64, '#f2fafc', { m: 'plaster' }); W(-.4, .3, -1.39, 2.0, .3, .02, v.c, { s: false });
      for (let i = 0; i < 11; i++) { const x = -1.3 + i * .18, c = ['#9fb4bd', '#d98a6a', '#8fa6b4'][i % 3]; b.sph(x, .945, -1.72 + (i % 2) * .08, .05, c, { m: 'gloss', sx: .75, sy: .6, sz: 3, seg: 10 }); b.geo(new THREE.ConeGeometry(.05, .09, 4), x, .945, -1.53 + (i % 2) * .08, c, { m: 'gloss', rx: -Q, sz: .3 }); }
      W(.45, .92, -1.85, .26, .2, .24, '#c8503c', { r: .03 }); W(.45, 1.12, -1.8, .3, .02, .26, '#d9dde0', { m: 'metal', s: false }); W(-.2, 1.5, -2.86, 2.2, .04, .22, '#a8794d', { m: 'wood' }); for (let i = 0; i < 4; i++) b.prop('barattolo', -1 + i * .42, 1.55, -2.86, { color: ['#5c94b8', '#e0a53c'][i % 2] });
      for (let i = 0; i < 3; i++) b.at(-1.25, .11 + i * .33, -2.6, 0, () => A.cassetta(b, '#8fb8c4')); b.zone('pesce', -.4, .92, -1.7, { r: 1.2, label: 'Ruba il pesce dal banco' });
    } else if (v.id === 'bar') {
      W(.35, .11, -1.85, 2.3, 1, .5, '#7a4a32', { m: 'wood', r: .01 }); W(.35, 1.11, -1.83, 2.4, .05, .6, '#e9dcc0', { m: 'gloss', r: .01 }); for (const y of [1.35, 1.8]) W(.2, y, -2.86, 2.4, .035, .22, '#a8794d', { m: 'wood' });
      for (let i = 0; i < 6; i++) b.prop('bottiglia', -.7 + i * .36, 1.386, -2.86, { color: ['#3f6b46', '#b9633f', '#e0a53c', '#5c94b8'][i % 4] }).prop(i % 2 ? 'bicchiere' : 'tazza', -.7 + i * .36, 1.836, -2.86);
      W(1.1, 1.16, -1.9, .5, .4, .36, '#c23a2c', { m: 'gloss', r: .04 }); W(1.1, 1.2, -1.71, .4, .1, .03, '#d9dde0', { m: 'metal', s: false }); b.cyl(1.0, 1.56, -1.9, .035, .05, '#f2ece0').cyl(1.2, 1.56, -1.9, .035, .05, '#f2ece0'); b.prop('tazza', .1, 1.162, -1.75).prop('tazza', -.25, 1.162, -1.85, { color: '#c8503c' });
      b.at(-1.25, .11, -1.9, 0, () => A.scatola(b, 'bar-bibite', .5, .42, .26)); b.at(1.3, 1.7, -.02, 0, () => {});
    } else if (v.id === 'forno') {
      W(-.35, .11, -1.75, 2.1, .9, .6, '#a8794d', { m: 'wood', r: .01 }); W(-.35, 1.01, -1.75, 2.16, .04, .64, '#f2ece0', { m: 'gloss' }); W(-1, .11, -2.6, 1.1, 1.7, .7, '#8f4a2c', { m: 'brick' }); W(-1, .95, -2.245, .6, .38, .02, '#ff9a3c', { m: 'glow', s: false });
      for (let i = 0; i < 9; i++) b.sph(-1.2 + i * .2, 1.1, -1.72 + (i % 2) * .12, .08, i % 3 ? '#c98a45' : '#b8733a', { sx: i % 2 ? .75 : 1.1, sy: .7, sz: i % 2 ? 1.9 : 1, seg: 10 }); for (const y of [1.3, 1.75]) { W(.6, y, -2.85, 1.6, .035, .26, '#a8794d', { m: 'wood' }); for (let i = 0; i < 5; i++) b.sph(0 + i * .3, y + .1, -2.85, .1, '#c98a45', { sx: 1.1, sy: .7, sz: 1, seg: 10 }); }
      b.zone('caldo', -1, 1.83, -2.5, { r: .9, label: 'Dormi sul forno caldo', q: 1.6 }); b.prop('torta', .35, 1.05, -1.75);
    } else {
      W(-.3, .11, -2.1, 1.5, .8, .55, '#8a6a4c', { m: 'wood', r: .01 }); b.prop('vaso', -.7, .92, -2.1).prop('pianta', -.3, .92, -2.05).prop('vaso', .1, .92, -2.1, { color: '#5c94b8' });
      for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, x = s * (w / 2 - .22), z = -.45 - (i >> 1) * .5; b.cyl(x, .11, z, .12, .28, '#8e9294', { rt: .16, m: 'metal', s: true }); for (let k = 0; k < 7; k++) b.sph(x + Math.sin(k) * .09, .5 + (k % 3) * .06, z + Math.cos(k) * .09, .06, k % 2 ? '#4d8448' : ['#e0483a', '#e0a53c', '#e76f9a', '#b07ad0'][i % 4], { seg: 7 }); }
      b.at(-.95, .11, -2.68, 0, () => A.scatola(b, 'fiori-bulbi', .46, .4, .24));
    }
  }); b.chunk = 'strada';
}

/* ======================= esterno ======================= */
function strada(b) {
  b.chunk = 'strada';
  b.box(5, -.3, 7.5, 86, .3, 58, '#a89c8c', { m: 'cobble' });
  for (const p of Object.values(PAL)) b.box((p.x0 + p.x1) / 2, 0, (p.z0 + p.z1) / 2, p.x1 - p.x0 + 1.8, .1, p.z1 - p.z0 + 1.8, '#c9bda8', { m: 'tile' });
  // botteghe al piano terra
  const shop = (p, s, u, name, c, w = 3) => face(b, PAL[p], s, u, 0, () => { b.box(0, 0, .03, w, 2.5, .08, '#4a3226', { m: 'wood', s: false }).box(0, .5, .06, w - .3, 1.75, .05, '#4a5a60', { m: 'winOn', s: false }).box(0, 2.45, .1, w + .1, .42, .1, c, { s: false }); b.decals.push({ text: name, ...b.w(0, 2.66, .16), yaw: b.yaw(), w: w - .3, h: .36, fg: '#fff3d8' }); });
  const porta = (p, s, u, c = '#3c5a48') => face(b, PAL[p], s, u, .1, () => { b.box(0, 0, .03, 1.5, 2.6, .1, PAL[p].trim, { m: 'plaster', s: false }); for (const k of [-1, 1]) { b.box(k * .32, 0, .07, .6, 2.35, .06, c, { m: 'wood', s: false }); for (const y of [.15, .9, 1.65]) b.box(k * .32, y, .105, .42, .58, .02, shade(c, 1.2), { m: 'wood', s: false }); } b.sph(.08, 1.1, .13, .035, '#d8b35a', { m: 'metal' }); });
  porta('A', 'S', -1); shop('A', 'S', -4, 'FERRAMENTA', '#3e5f8a', 2.8); porta('B', 'S', 17.4, '#7a4a32');
  shop('C', 'N', -3.4, 'LIBRERIA', '#8c5a78', 3.2); porta('C', 'N', 0, '#7d4a33'); porta('D', 'N', 14, '#3c5670'); shop('D', 'N', 20.3, 'DISCHI', '#33302e', 3); shop('E', 'S', -19.5, 'TRATTORIA', '#a8422f', 4); porta('E', 'S', -15, '#2f5c58'); porta('F', 'N', -17, '#4a7a62'); shop('F', 'N', -20.6, 'SARTORIA', '#7a5cff', 2.8); shop('F', 'N', -13.4, 'CARTOLERIA', '#c79a42', 2.8);
  face(b, PAL.A, 'S', -1, .1, () => b.zone('casa', 0, 0, .35, { r: .8, label: 'Torna a casa dal portone' }));
  botteghe(b);
  for (const x of [6.2, 7.3]) for (const z of [13.6, 16.2, 18.8]) b.solids.add({ x0: x - .04, x1: x + .04, y0: 0, y1: 2.4, z0: z - .04, z1: z + .04 }); // pali dell'impalcatura
  // pianerottolo dietro la porta di casa
  b.at(-6.72, 2 * FH, .47, 0, () => { const c = PAL.A.c, i = '#d8c7a4'; b.box(0, -.2, 0, 1.44, .2, 1.5, c, { m: 'plaster' }).box(0, 2.5, 0, 1.44, .15, 1.5, c, { m: 'plaster' }).box(-.68, 0, 0, .08, 2.5, 1.5, c, { m: 'plaster' }); for (const s of [-1, 1]) b.box(0, 0, s * .71, 1.28, 2.5, .08, c, { m: 'plaster' }).box(0, 0, s * .664, 1.28, 2.5, .01, i, { m: 'plaster', s: false }); b.box(-.63, 0, 0, .01, 2.5, 1.3, i, { m: 'plaster', s: false }).box(0, .001, 0, 1.28, .012, 1.3, '#a8917a', { m: 'tile', s: false }).box(.1, .002, 0, .6, .024, .9, '#7a5238', { m: 'fabric', s: false }); });
  b.solids.add({ x0: -6.1, x1: -5.75, y0: 2 * FH, y1: 2 * FH + 2.4, z0: -.1, z1: 1.05, porta: true });
  // via per risalire al balcone di casa: casse, tenda del bar, climatizzatori
  b.at(6.0, 0, 6.6, 0, () => { A.cassetta(b); b.at(0, .325, 0, 1, () => A.cassetta(b, '#a87a48')); }); b.at(6.0, 0, 7.1, 0, () => A.cassetta(b, '#c29a66')); b.at(6.05, 0, 6.0, 1, () => b.box(0, 0, 0, .6, 1.1, .8, '#5a6a70', { m: 'metal', r: .03 }));
  face(b, PAL.A, 'S', 3.6, 2.45, () => A.tenda(b, 3.6, '#c8503c', '#f3ead6', 1.25));
  for (const [u, y] of [[2.4, 3.2], [1.1, 4.05], [-.2, 4.95], [1.1, 5.85]]) face(b, PAL.A, 'S', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  balcone(b, PAL.A, 'S', -3.6, 2 * FH, 4.4, 1.5, '#39443f'); fiori(b, -5.3, 2 * FH, 6.2, '#e0483a', 1); fiori(b, -2.9, 2 * FH, 6.28, '#e76f9a'); b.at(-4.5, 2 * FH, 6.05, 0, () => A.cassetta(b)); b.treasure('tappo', 'Il tappo del 1987', 'tappo', -1.75, 2 * FH, 6.15);
  for (const [u, y] of [[-.5, 7.1], [.8, 8.05], [-.5, 9.0], [.8, 9.95], [-.5, 10.9], [.8, 11.85]]) face(b, PAL.A, 'S', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  // collegamenti
  b.box(8.5, 7.22, -2.3, 5.5, .07, .3, '#a8794d', { m: 'wood' }); b.line(-6, 7.28, -2.3, -11, 7.28, -2.3, { sag: .28, name: 'cavo del telefono' });
  b.line(-2, 13.14, 4.95, -2, 10.56, 10.8, { sag: .15, name: 'filo del tram' }); b.box(17, 13.13, 8.5, .34, .12, 7.5, '#b8633c', { m: 'metal' }); for (let i = 0; i < 9; i++) b.box(17, 13.16, 5.2 + i * .83, .36, .02, .06, '#8f4a2c', { m: 'metal', s: false });
  const st = b.line(-17, 9.94, 4.95, -17, 9.94, 12.05, { sag: .55, name: 'filo del bucato', color: '#e9e2d0' }); for (const [i, c] of ['#f2ece0', '#5c94b8', '#e0a53c', '#c8503c', '#f2ece0', '#8fb0a8'].entries()) { const p = st[4 + i * 4]; b.geo(new THREE.PlaneGeometry(.62, .7 + (i % 3) * .16, 1, 1), p.x, p.y - .42 - (i % 3) * .08, p.z, c, { m: 'fabric', ry: Q }).geo(new THREE.PlaneGeometry(.62, .7 + (i % 3) * .16), p.x - .01, p.y - .42 - (i % 3) * .08, p.z, c, { m: 'fabric', ry: -Q }); }
  b.box(-8.5, 10.43, 17, 5.5, .08, .26, '#8a6a4c', { m: 'wood' }); b.box(8.5, 13.13, 15, 5.5, .08, .28, '#a8794d', { m: 'wood' });
  const lu = b.line(6, 13.14, 2.4, 11, 13.14, 2.4, { sag: .5, name: 'filo delle lucine' }); lu.forEach((p, i) => { if (i % 2) b.sph(p.x, p.y - .09, p.z, .045, ['#ffd27a', '#ff9d7a', '#9fe0c8', '#ffd27a'][i % 4], { m: 'glow', seg: 8 }); }); b.lamp(8.5, 12.4, 2.4, '#ffc878', 10, { night: true });
  b.line(-6, 13.14, 2, -11, 9.94, 2, { sag: .1, name: 'cavo ripido' }); b.line(23, 13.14, 8.2, 27.5, 9.2, 8.2, { sag: .1, vis: false, name: 'x' });
  b.solids.all.filter(s => s.wire && s.wire.name === 'x').forEach(s => s.off = true);
  // nonna Pina: balcone e climatizzatori verso il tetto
  balcone(b, PAL.B, 'S', 14.4, 2 * FH, 3, 1.3, '#39443f'); fiori(b, 13.5, 2 * FH, 6.05, '#e0a53c'); fiori(b, 14.3, 2 * FH, 6.05, '#e0483a'); fiori(b, 15.1, 2 * FH, 6.05, '#b07ad0'); for (const [u, y] of [[16.4, 7.1], [17.7, 8.05], [16.4, 9.0], [17.7, 9.95], [16.4, 10.9], [17.7, 11.85]]) face(b, PAL.B, 'S', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  // pittore: balcone a nord; tana: balcone a nord
  balcone(b, PAL.C, 'N', -2.2, 3 * FH, 3.4, 1.2, '#6a4636'); fiori(b, -3.3, 3 * FH, 11.05, '#5c94d8'); for (const [u, y] of [[.1, 10.5], [1.4, 11.4]]) face(b, PAL.C, 'N', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  balcone(b, PAL.D, 'N', 16.6, FH, 3.4, 1.2, '#2c3a48'); face(b, PAL.D, 'N', 20.3, 2.45, () => A.tenda(b, 3, '#33302e', '#d9a441', 1.2)); b.at(22.3, 0, 10.6, 1, () => A.bidone(b, '#3e5f8a')); for (const [u, y] of [[20, 3.1], [18.75, 4.1], [20, 5.05], [18.75, 6], [20, 6.95], [18.75, 7.9], [20, 8.85], [18.75, 9.8], [20, 10.75], [18.75, 11.7]]) face(b, PAL.D, 'N', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  // trasloco: dal davanzale sud al tetto
  b.at(-16.75, .1, 6.15, 0, () => A.bidone(b, '#5a6a3c'));
  for (const [u, y] of [[-15.1, 7.5], [-13.9, 8.4]]) face(b, PAL.E, 'S', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  face(b, PAL.E, 'S', -19.5, 2.45, () => A.tenda(b, 4, '#a8422f', '#f3ead6', 1.25)); for (const [u, y] of [[-17.0, 3.3], [-15.7, 4.2], [-14.4, 5.1], [-15.7, 6.0]]) face(b, PAL.E, 'S', u, y, () => b.at(0, 0, .2, 0, () => A.clima(b)));
  // ponteggio nel vicolo fra C e D
  for (let i = 1; i <= 9; i++) { const y = i * 1.36, z = i % 2 ? 15 : 17.4; b.box(6.75, y, z, 1.15, .06, 2.8, '#b58a55', { m: 'wood' }); b.box(7.3, y + .9, 16.2, .035, .035, 5.2, '#d9962e', { m: 'metal', s: false }); }
  for (const z of [13.6, 16.2, 18.8]) for (const x of [6.22, 7.3]) b.cyl(x, 0, z, .03, 13.2, '#d9962e', { m: 'metal', seg: 8 }); b.at(6.8, 0, 13.2, 0, () => A.cassetta(b)); b.at(6.8, 0, 18.9, 0, () => A.scatola(b, 'vicolo-ponteggio'));

  // tetti
  camino(b, -3.8, 4 * FH, -3); camino(b, 3.5, 4 * FH, -3.4, 1.4); antenna(b, 1, 4 * FH, -2); parabola(b, 4.8, 4 * FH, .2, 1); b.at(2.5, 4 * FH, 3.2, 0, () => A.scatola(b, 'tetto-casa')); b.at(-4.6, 4 * FH, 1, 1, () => A.panchina(b)); for (const x of [-1.5, -.5]) b.box(x, 4 * FH, -1, .5, .3, .5, '#b9633f', { m: 'plaster' }); A.pianta(at0(b, -1.5, 4 * FH + .05, -1)); A.pianta(at0(b, -.5, 4 * FH + .05, -1));
  camino(b, 20.5, 4 * FH, -3); parabola(b, 12.5, 4 * FH, -4, 0); antenna(b, 21, 4 * FH, 3); camino(b, 13, 4 * FH, .5, .9); b.cyl(18.5, 4 * FH, -1, .9, 1.5, '#c9ced0', { m: 'metal', seg: 24 }).solid(18.5, 4 * FH, -1, 1.6, 1.5, 1.6); b.line(13, 14.2, 0, 21, 14.2, 0, { vis: false, name: 'y' }); b.solids.all.filter(s => s.wire && s.wire.name === 'y').forEach(s => s.off = true);
  camino(b, -4, 4 * FH, 20); antenna(b, 4.5, 4 * FH, 20.5); b.box(0, 4 * FH, 17.5, 2.6, 2.2, 2.2, '#f0e4c4', { m: 'plaster' }).box(0, 4 * FH + 2.2, 17.5, 3, .14, 2.6, '#b8694c', { m: 'cotto' }).box(-.2, 4 * FH, 16.37, .9, 1.9, .05, '#7d4a33', { m: 'wood', s: false }); b.at(1.9, 4 * FH, 17.5, 0, () => b.box(0, 0, 0, .8, 1, .9, '#dcd8cc', { m: 'metal', r: .03 })); b.at(3.6, 4 * FH, 14, 1, () => A.scatola(b, 'tetto-pittore', .6, .5, .28));
  camino(b, 21, 4 * FH, 20); parabola(b, 12.4, 4 * FH, 20.6, 2); antenna(b, 13, 4 * FH, 13.6); for (const x of [18, 19.8]) b.at(x, 4 * FH, 18, 0, () => { for (const k of [-1, 1]) b.box(k * .35, 0, 0, .06, .35, .5, '#8a6a4c', { m: 'wood', s: false }); b.geo(new THREE.BoxGeometry(.75, .04, 1.7), 0, .38, 0, '#37a08c', { m: 'fabric', rx: -.0 }).solid(0, .3, 0, .75, .1, 1.7).zone('cuccia', 0, .42, 0, { r: .7, label: 'Dormi sulla sdraio', q: 1.3 }); });
  camino(b, -21, 3 * FH, -3.5); antenna(b, -13, 3 * FH, -3.8); b.at(-14.5, 3 * FH, -1, 0, () => A.scatola(b, 'tetto-trasloco'));
  // serra e colombaia sul tetto F
  const fy = 3 * FH, sx = -18.5, sz = 18.2; for (const x of [-2.4, 0, 2.4]) for (const z of [-1.9, 1.9]) b.box(sx + x, fy, sz + z, .07, 2.3, .07, '#f2f2ea', { s: false }); for (const x of [-2.4, 2.4]) { b.box(sx + x, fy, sz, .05, .5, 3.8, '#f2f2ea').box(sx + x, fy + .5, sz, .012, 1.7, 3.8, '#a8cfd4', { m: 'win', s: false }); b.solid(sx + x, fy + .5, sz, .03, 1.75, 3.8); } b.box(sx, fy, sz + 1.9, 4.8, .5, .05, '#f2f2ea').box(sx, fy + .5, sz + 1.9, 4.8, 1.7, .012, '#a8cfd4', { m: 'win' }); b.box(sx - 1.5, fy, sz - 1.9, 1.8, .5, .05, '#f2f2ea').box(sx + 1.5, fy, sz - 1.9, 1.8, .5, .05, '#f2f2ea'); b.box(sx, fy + 2.25, sz, 5, .07, 4, '#dfeeee', { m: 'plain' }); b.roofs.push({ x0: sx - 2.5, x1: sx + 2.5, z0: sz - 2, z1: sz + 2, y: fy + 2.3 });
  for (const s of [-1, 1]) { b.at(sx + s * 1.8, fy, sz + .2, 1, () => A.tavolo(b, 3, .7, .6, '#8a6a4c')); for (let i = 0; i < 4; i++) { const z = sz - .9 + i * .75; i % 2 ? b.prop('pianta', sx + s * 1.8, fy + .61, z) : fiori(b, sx + s * 1.8, fy + .6, z, ['#e0483a', '#e0a53c', '#e76f9a', '#b07ad0'][i]); } } b.at(sx, fy, sz + 1.2, 0, () => A.pianta(b, 1.5)); b.lamp(sx, fy + 1.9, sz, '#ffe0b0', 6); b.at(sx + .4, fy, sz - .2, 0, () => A.scatola(b, 'serra', .6, .5, .28));
  b.box(-12.6, fy, 20, 1.4, 1.5, 1.6, '#8fb0a8', { m: 'wood' }).box(-12.6, fy + 1.5, 20, 1.7, .1, 1.9, '#5c4232', { m: 'wood' }); for (let i = 0; i < 6; i++) b.cyl(-13.31, fy + .5 + (i / 3 | 0) * .5, 19.5 + (i % 3) * .5, .11, .02, '#2a211c', { rz: Q }); camino(b, -21.5, fy, 13.4, .9);
}
const at0 = (b, x, y, z) => new Proxy(b, { get(t, k) { if (k === 'cyl' || k === 'geo') return (a, ...r) => { k === 'geo' ? t.geo(a, r[0] + x, r[1] + y, r[2] + z, ...r.slice(3)) : t.cyl(a + x, r[0] + y, r[1] + z, ...r.slice(2)); return at0(b, x, y, z); }; return t[k]; } });

export const CUCCIA = { x: -22.2, z: 6.55, yaw: 1.2 };
function piazza(b) {
  b.chunk = 'piazza';
  for (const [x, z] of [[-9.6, 6.6], [7.6, 10.4], [24.6, 6.4], [-24.6, 10.6], [-9.4, -6.4], [9.4, -6.4], [33, 15], [39, 3]]) b.at(x, 0, z, 0, () => A.lampione(b));
  b.at(-13.5, 0, 7.6, 1, () => A.auto(b, '#e9dfc6')); b.at(13.6, 0, 9.8, 3, () => A.auto(b, '#c8503c')); b.at(1.6, 0, 10.5, 1, () => A.vespa(b)); b.at(-8.8, 0, 11, 0, () => A.bidone(b)); b.at(-7.3, 0, 1, 1, () => A.bidone(b, '#a8763c')); b.at(-7.6, 0, 3, 0, () => A.cassetta(b)); b.at(-9.6, 0, -1.2, 1, () => A.cassetta(b)); b.at(-9.4, 0, 2.6, 0, () => A.scatola(b, 'vicolo-casa', .7, .55, .3)); b.at(9.9, 0, -3.5, 0, () => A.scatolaChiusa(b, .6, .5, .5));
  // la cuccia di Otto, accanto alla trattoria
  b.at(CUCCIA.x, .1, 5.52, 0, () => { b.box(0, 0, 0, .8, .62, .84, '#8fb0a8', { m: 'wood' }).box(0, .03, .424, .42, .46, .012, '#1d1512', { s: false }); const t = new THREE.CylinderGeometry(.46, .46, .84, 3); t.rotateX(-Q); b.geo(t, 0, .735, 0, '#8fb0a8', { m: 'wood', sy: .5 }).solid(0, .62, 0, .5, .2, .84); for (const s of [-1, 1]) b.geo(new THREE.BoxGeometry(.58, .035, 1), s * .22, .81, 0, '#a8422f', { m: 'wood', rz: -s * .71 }); b.decals.push({ text: 'OTTO', ...b.w(0, .6, .45), yaw: b.yaw(), w: .6, h: .11, fg: '#3a2418' }); });
  b.box(CUCCIA.x, .1, CUCCIA.z, 1.15, .02, .8, '#a8563c', { m: 'fabric', s: false }); b.cyl(CUCCIA.x + .95, .1, 5.5, .12, .07, '#5c94b8', { rt: .14, m: 'gloss' }).cyl(CUCCIA.x + .95, .15, 5.5, .115, .025, '#8a5a34', { m: 'plaster' }); b.zone('ciotolacane', CUCCIA.x + .95, .1, 5.55, { r: .7, label: 'Assaggia la pappa di Otto' });
  // tavolini del bar
  for (const x of [2.6, 4.3]) { b.cyl(x, .1, 7, .22, .03, '#333').cyl(x, .1, 7, .025, .7, '#333').cyl(x, .8, 7, .36, .03, '#f2ece0', { m: 'gloss', seg: 24 }).solid(x, .8, 7, .6, .03, .6).solid(x, .1, 7, .08, .7, .08); b.at(x, .0, 7.7, 2, () => A.sedia(b, '#c8503c')); b.prop('tazza', x - .1, .84, 7).prop('bicchiere', x + .15, .84, 6.95); }
  // pescheria: cassette di pesce
  for (let i = 0; i < 3; i++) b.at(12.9 + i * .62, .1, 5.5, 0, () => { b.at(0, .3, 0, 0, () => A.cassetta(b, '#8fb8c4')); b.box(0, 0, 0, .5, .3, .34, '#6f8f9a'); b.box(0, .6, 0, .46, .02, .3, '#e8f4f6', { s: false }); for (let k = 0; k < 4; k++) b.sph(-.15 + k * .1, .635, (k % 2) * .05 - .02, .045, '#9fb4bd', { m: 'gloss', sz: 2.6, sx: .8, seg: 8 }); }); b.zone('pesce', 13.5, .5, 5.8, { r: 1.1, label: 'Ruba un pesciolino' });
  for (let i = 0; i < 6; i++) { b.cyl(19.6 + (i % 3) * .5, .1, 5.5 + (i / 3 | 0) * .4, .13, .26, '#8e9294', { rt: .17, m: 'metal' }); for (let k = 0; k < 6; k++) b.sph(19.6 + (i % 3) * .5 + Math.sin(k) * .09, .5 + (k % 3) * .05, 5.5 + (i / 3 | 0) * .4 + Math.cos(k) * .09, .06, k % 2 ? '#4d8448' : ['#e0483a', '#e0a53c', '#e76f9a'][i % 3], { seg: 7 }); } b.solid(20.1, .1, 5.7, 1.4, .4, .8);
  // parco a est
  b.box(36, -.02, 7.5, 17, .05, 32, '#7fa056', { m: 'grass' }); b.box(36, 0, 7.5, 16.98, .045, 2.2, '#d9c8a2', { m: 'plaster', s: false }).box(36, 0, 7.5, 2.2, .055, 31, '#d9c8a2', { m: 'plaster', s: false }); b.cyl(36, 0, 7.5, 3.4, .065, '#d9c8a2', { m: 'plaster', seg: 32 });
  b.cyl(36, .04, 7.5, 1.9, .42, '#d9cdb4', { m: 'plaster', seg: 28 }).cyl(36, .34, 7.5, 1.68, .13, '#6fb3c0', { m: 'gloss', seg: 28 }).cyl(36, .4, 7.5, .22, .95, '#d9cdb4', { m: 'plaster' }).cyl(36, 1.3, 7.5, .3, .18, '#d9cdb4', { rt: .75, m: 'plaster', seg: 20 }); b.solid(36, 0, 7.5, 2.6, .46, 3.7).solid(36, 0, 7.5, 3.7, .46, 2.6).solid(36, .4, 7.5, .8, 1.1, .8); b.zone('acqua', 36, .48, 9.0, { r: 1.3, label: 'Bevi dalla fontana' });
  for (const [x, z, r] of [[32.2, 7.5, 1], [39.8, 7.5, 3], [36, 3.6, 0], [36, 11.5, 2]]) b.at(x, .03, z, r, () => A.panchina(b)); b.at(31, .03, 18, 0, () => A.scatola(b, 'parco', .7, .55, .3)); b.at(41, .03, -3, 1, () => A.cassetta(b));
  for (let i = 0; i < 26; i++) { const x = 28.6 + (i * 61 % 150) / 10, z = -7.4 + (i * 97 % 300) / 10; if (Math.abs(x - 36) < 2 || Math.abs(z - 7.5) < 2 || Math.hypot(x - 36, z - 7.5) < 4) continue; b.sph(x, .1, z, .22 + (i % 3) * .1, i % 2 ? '#5f8a48' : '#6f9a50', { sy: .8, seg: 9 }); if (i % 3 === 0) b.sph(x + .1, .32, z + .1, .04, '#e0a53c', { seg: 6 }).sph(x - .08, .3, z + .14, .04, '#f2ece0', { seg: 6 }); }
  // quinte: palazzi lontani con tetti di coppi
  b.chunk = 'quinte'; const cols = ['#d9a066', '#c97b5f', '#e6cf9c', '#a9b89a', '#d8b08c', '#b9665033'.slice(0, 7), '#e9dcc0', '#c9967a']; let n = 0;
  const q = (x0, x1, z0, z1, rot) => { n++; if (rot === 'E' || rot === 'W') z1 -= .101; const h = 14.6 + (n * 7 % 5) * .9, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = cols[n % 8]; b.box(cx, 0, cz, w, h, d, c, { m: 'plaster' }); b.solid(cx, h, cz, w, 9, d, { noCam: true }); b.roofs.push({ x0, x1, z0, z1, y: h + 2 });
    const g = new THREE.CylinderGeometry(.01, 1, 1, 4, 1); g.rotateY(Math.PI / 4); b.geo(g, cx, h + .9, cz, '#b9694a', { m: 'cotto', sx: (w + .8) * .7071, sy: 1.9, sz: (d + .8) * .7071 });
    const side = { S: [cx, z1, w, 0], N: [cx, z0, w, 2], E: [x1, cz, d, 1], W: [x0, cz, d, 3] }[rot], m = Math.floor(side[2] / 2.7); b.at(side[0], 0, side[1], side[3], () => { for (let f = 0; f < 4; f++) for (let i = 0; i < m; i++) { const u = -side[2] / 2 + side[2] * (i + .5) / m, L = (i * 5 + f * 3 + n) % 5 < 2; b.box(u, f * 3.4 + 1.2, .01, 1, 1.5, .05, '#f2e6cf', { s: false }).box(u, f * 3.4 + 1.27, .03, .84, 1.36, .04, L ? '#3a4a55' : '#26333c', { m: L ? 'winOn' : 'win', s: false }); for (const k of [-1, 1]) b.box(u + k * .74, f * 3.4 + 1.2, .05, .46, 1.5, .05, ['#2f6b57', '#7a4a32', '#3e5f8a'][n % 3], { s: false }); } }); };
  for (let x = -32; x < 44; x += 11) q(x, Math.min(x + 11, 46), -18, -9.2, 'S'); for (let x = -32; x < 44; x += 11) q(x, Math.min(x + 11, 46), 24.6, 33, 'N'); for (const z of [-9.2, 2.2, 13.4]) { q(-36, -27.4, z, z + 11.3, 'E'); q(44.8, 50, z, z + 11.3, 'W'); }
}

/* ======================= alberi con chioma di foglie ======================= */
const TREES = [[-8.5, 8.6, 1], [8.5, 8.3, 1.05], [-26, 8, 1], [30.5, 1.5, 1.25], [41.5, 2, 1.1], [31, 13, 1.1], [41.5, 12.5, 1.3], [33, -5, 1.15], [39.5, 18.5, 1.2], [32, 20.5, .95], [25.3, 14, .9]];
function alberi(b, scene) {
  b.chunk = 'piazza'; const pos = [], nrm = [], col = [], uv = [], idx = []; const cs = ['#d9822b', '#c8562a', '#e0a53c', '#b8442e', '#a8962e', '#8f9a3a'].map(c => new THREE.Color(c)); let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler();
  for (const [x, z, k] of TREES) {
    b.cyl(x, 0, z, .2 * k, 3.1 * k, '#6b5240', { rt: .12 * k, m: 'wood' }).solid(x, 0, z, .34 * k, 3.1 * k, .34 * k); for (let i = 0; i < 5; i++) { const a = i * 1.256 + x; b.geo(new THREE.CylinderGeometry(.03, .08 * k, 1.5 * k, 6), x + Math.sin(a) * .5 * k, 3.3 * k, z + Math.cos(a) * .5 * k, '#6b5240', { m: 'wood', rx: Math.cos(a) * .75, rz: -Math.sin(a) * .75 }); }
    for (let i = 0; i < 1100; i++) {
      const a = r() * 6.283, h = Math.acos(2 * r() - 1), R = (1.15 + .85 * Math.pow(r(), .4)) * k, lob = 1 + .22 * Math.sin(a * 3 + x) * Math.sin(h * 3); const nx = Math.sin(h) * Math.cos(a), ny = Math.cos(h), nz = Math.sin(h) * Math.sin(a), px = x + nx * R * lob, py = 4.25 * k + ny * R * .8 * lob, pz = z + nz * R * lob, sz = (.13 + r() * .12) * k; q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); const c = cs[r() * 6 | 0], B = pos.length / 3, sh = .62 + .38 * (ny * .5 + .5) * (R / 2 / k);
      for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(u * sz, w * sz, 0).applyQuaternion(q); pos.push(px + v.x, py + v.y, pz + v.z); nrm.push(nx, ny * .8 + .35, nz); col.push(c.r * sh, c.g * sh, c.b * sh); uv.push(u * .5 + .5, w * .5 + .5); } idx.push(B, B + 1, B + 2, B, B + 2, B + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, alphaMap: leafTex(), alphaTest: .45, side: THREE.DoubleSide, roughness: .9 });
  m.onBeforeCompile = s => { s.uniforms.uTime = ENV.uTime; s.uniforms.uSnow = ENV.uSnow; s.uniforms.uVia = ENV.uVia; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', 'vec3 transformed=position; transformed+=vec3(sin(uTime*1.3+position.y*2.+position.x),sin(uTime*2.1+position.x*3.)*.5,cos(uTime*1.1+position.z*2.))*.035;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSnow, uVia;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\n' + VIA_GLSL + '\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.96,1.),uSnow*.75*smoothstep(.1,.7,(inverse(viewMatrix)*vec4(normalize(vNormal),0.)).y));'); };
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: m.alphaMap, alphaTest: .45 }); scene.add(mesh);
}
export function leafTex() { return canvasTex(64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(60, 18, 56, 46, 33, 58); g.lineTo(33, 63); g.lineTo(31, 63); g.lineTo(31, 58); g.bezierCurveTo(8, 46, 4, 18, 32, 2); g.fill(); }); }

/* ======================= tutto insieme ======================= */
export function costruisci(scene) {
  const b = new Builder(), win = (a, e) => ({ a, b: e, y0: .9, y1: 2.35 }), door = (a, e) => ({ a, b: e, y0: 0, y1: 2.35 });
  palazzo(b, 'A', { S: [door(-5, -3.5), win(2.8, 4.4)], E: [win(-3, -1.6)], W: [win(-3, -1.6), { a: 0, b: .94, y0: 0, y1: 2.2, porta: true }], skip: [['S', 0, 4.8, 2], ['S', 0, 8, 2], ['S', 0, 11.2, 2], ['W', 0, 8, 1.4], ['W', 0, 4.8, .1]], inn: '#f4e6cb' });
  palazzo(b, 'B', { W: [win(-3, -1.6)], S: [door(13.6, 15.1)], skip: [['S', 16.8, 8, 2], ['S', 16.8, 11.2, 2]], inn: '#f3dccb', fc: '#a8703f' });
  palazzo(b, 'C', { N: [door(-3, -1.5)], W: [win(16.3, 17.7)], skip: [['N', .5, 11.2, 1.2], ['E', 15, 5, 9], ['E', 15, 8, 9], ['E', 15, 11, 9]], inn: '#faf5ea', fc: '#c9a878' });
  palazzo(b, 'D', { N: [door(15.8, 17.3)], skip: [['N', 19.4, 4.8, 1.2], ['N', 19.4, 8, 1.2], ['N', 19.4, 11.2, 1.2]], inn: '#565f82', fc: '#6a5a52' });
  palazzo(b, 'E', { E: [win(-3, -1.6)], S: [win(-17.7, -16.2)], skip: [['S', -14.7, 8, 1.4], ['S', -16, 4.8, 1.8]], inn: '#eceee6', fc: '#b89a70' });
  palazzo(b, 'F', {});
  casa(b); pina(b); pittore(b); pixel(b); trasloco(b); strada(b); piazza(b); alberi(b, scene);
  const t = (...a) => b.treasure(...a);
  t('bottone', 'Bottone del cappotto buono', 'bottone', -1.9, 2 * FH, -4.0); t('calzino', 'Calzino spaiato', 'calzino', 2.1, 2 * FH, -4.5); t('uncinetto', 'L\u2019uncinetto di nonna Pina', 'chiave', 12.1, 2 * FH + 1.91, .5); t('ditale', 'Ditale d\u2019argento', 'tappo', 21.9, 2 * FH, 4.4);
  t('tubetto', 'Tubetto di blu oltremare', 'tubetto', 4.9, 3 * FH, 19.9); t('pennello', 'Pennello di martora', 'chiave', -5.4, 3 * FH + 2.01, 13.6); t('dado', 'Dado a venti facce', 'dado', 11.6, FH + 2.03, 14.9); t('tasto', 'Il tasto Esc', 'dado', 21.9, FH, 20.9); t('cartolina', 'Cartolina mai spedita', 'carta', -22.2, 2 * FH + 1.41, 4.2);
  t('piuma', 'Piuma di piccione reale', 'piuma', -12.6, 3 * FH + 1.61, 20); t('biglia', 'Biglia di vetro', 'biglia', 18.5, 4 * FH + 1.51, -1); t('chiave', 'Chiave di chissà cosa', 'chiave', -21, 3 * FH + 1.19, -3.5); t('moneta', 'Moneta da 200 lire', 'moneta', 36, .5, 6.1);
  const meshes = b.finish(scene);
  // insegne
  const im = []; for (const d of b.decals) { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = d.fg; g.font = '92px "Saira Stencil One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.text, 512, 70, 980); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(d.h * 8, d.h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8 })); m.position.set(d.x, d.y, d.z); m.rotation.y = d.yaw; if (d.h * 8 > d.w) m.scale.x = d.w / (d.h * 8); scene.add(m); im.push(m); }
  return { b, solids: b.solids, zones: b.zones, props: b.props, lamps: b.lamps, treasures: b.treasures, cartons: b.cartons, trees: TREES, topAt: b.topAt, meshes };
}

export function dove(x, y, z) { for (const a of [...APT, ...BOTTEGHE]) if (x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1 && y > a.y0 && y < a.y1) return a; return null; }
export const PARTENZA = { x: -3.3, y: 2 * FH + .02, z: 3.2, yaw: Math.PI / 2 };
// gatti del quartiere. giro: punti fra cui passeggiano, tutti alla stessa quota
export const GATTI = [
  { id: 'bartolo', name: 'Bartolo', body: 'casa', coat: 'rosso', y: .1, giro: [[5.6, 7.9], [1.2, 7.9], [1.2, 9.2], [5.6, 9.2]], chi: 'Re del marciapiede davanti al Bar Sport', chiede: 'Un topo. Acchiappalo davanti a me, poi ne riparliamo.', stat: 'topi', n: 1, fatto: 'Mica male, per uno di casa. Il marciapiede è anche tuo.' },
  { id: 'duchessa', name: 'Duchessa', body: 'casa', coat: 'bianco', y: 2 * FH, giro: [[13.2, 2.9], [15.6, 3.2], [15.6, .2], [15.0, -3.4]], chi: 'La gatta di nonna Pina', chiede: 'Qui dentro è tutto troppo in ordine. Rompi cinque cose, caro.', stat: 'rotti', n: 5, fatto: 'Finalmente un po\u2019 di vita. Serviti pure dei croccantini.' },
  { id: 'pixel', name: 'Pixel', body: 'atleta', coat: 'siamese', y: FH, giro: [[13.6, 15.2], [17, 15], [17, 16.8], [13.6, 16.8]], chi: 'Vive di notte, nella tana dei videogiochi', chiede: 'Il puntino rosso. Prendilo tre volte e ti rispetto.', stat: 'laser', n: 3, fatto: 'Tre su tre. Il puntino non esiste, ma tu sì.' },
  { id: 'tempera', name: 'Tempera', body: 'strada', coat: 'calico', y: 3 * FH, giro: [[-3.6, 16.6], [-3.4, 19.6], [2.6, 19.2], [3.0, 16.4]], chi: 'Musa e assistente del pittore', chiede: 'Questo pavimento è una tela vuota. Lascia venti impronte di colore.', stat: 'impronte', n: 20, fatto: 'Sublime. Lo intitoleremo «Chi è stato».' },
  { id: 'nuvola', name: 'Nuvola', body: 'strada', coat: 'blu', y: 3 * FH, giro: [[-14, 14], [-15.6, 15.4], [-20, 14.6], [-15, 18.5]], chi: 'Guarda il cielo dal tetto della serra', chiede: 'Quando il cielo fa qualcosa di bello, fermati a guardarlo con calma.', stat: 'incanti', n: 1, fatto: 'Visto? Non serviva rincorrere niente.' }
];
export const TOPI = [ // stanze in cui girano i topolini: rettangolo e quota
  { y: 2 * FH, x0: 1.9, x1: 4.8, z0: 0, z1: 4.0 }, { y: 2 * FH, x0: -21.5, x1: -12.4, z0: -3.4, z1: -.2 }, { y: 0, x0: -10.2, x1: -6.9, z0: -7.5, z1: 5 }, { y: 0, x0: 6.9, x1: 10.2, z0: -7.5, z1: 5 }, { y: 0, x0: 7.6, x1: 10, z0: 13, z1: 22 }, { y: .03, x0: 29, x1: 35, z0: 9.5, z1: 20 }
];
export const UCCELLI = [[34, .03, 4.5], [38.5, .03, 9.5], [33.5, .03, 10.8], [0, 4 * FH, .8], [3.6, 4 * FH, 1.6], [15.5, 4 * FH, -2], [16, 4 * FH, 2.5], [-15, 3 * FH, 3], [-19, 3 * FH, 0], [-14.2, 3 * FH, 17.5], [-15.2, 3 * FH, 20.5], [-3, 4 * FH, 14.5], [3, 4 * FH, 19], [15, 4 * FH, 16], [0, 0, 8.6], [20, 0, 8.4]];
