// Mobili e oggetti fissi. Origine: centro a terra; il davanti guarda verso +z locale.
import * as THREE from 'three';

const W = '#a8794d', DK = '#5d4030', LT = '#d9b98a', WH = '#f2ece0', MT = '#8c9094';

export const A = {
  sofa(b, color = '#3f7f78', w = 2.1) {
    const c2 = shade(color, 1.12);
    b.box(0, .1, 0, w, .3, .86, color, { m: 'fabric', r: .05 })
      .box(0, .4, .06, w - .36, .12, .72, c2, { m: 'fabric', r: .05 })
      .box(0, .36, -.34, w, .5, .2, color, { m: 'fabric', r: .07 });
    for (const s of [-1, 1]) b.box(s * (w / 2 - .09), .36, .04, .2, .28, .8, color, { m: 'fabric', r: .07 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(s * (w / 2 - .12), 0, t * .34, .025, .1, DK);
    b.sph(-w / 2 + .42, .64, -.14, .2, '#e0a53c', { m: 'fabric', sz: .5 }).sph(w / 2 - .42, .64, -.14, .2, '#c8503c', { m: 'fabric', sz: .5 });
    b.zone('gratta', w / 2 + .12, 0, .1, { yaw: -Math.PI / 2, r: .55, label: 'Fatti le unghie sul divano', wall: [w / 2 + .012, .1, .1] });
    b.zone('gratta', -w / 2 - .12, 0, .1, { yaw: Math.PI / 2, r: .55, label: 'Fatti le unghie sul divano', wall: [-w / 2 - .012, .1, .1] });
    b.zone('gratta', 0, 0, .62, { yaw: Math.PI, r: .6, label: 'Fatti le unghie sul divano', wall: [0, .1, .445] });
    b.zone('cuccia', 0, .52, .06, { r: .7, label: 'Dormi sul divano', q: 1.2 });
  },
  poltrona(b, color = '#b5533c') {
    b.box(0, .1, 0, .86, .3, .8, color, { m: 'fabric', r: .06 }).box(0, .4, .06, .52, .1, .64, shade(color, 1.15), { m: 'fabric', r: .04 }).box(0, .36, -.32, .86, .62, .18, color, { m: 'fabric', r: .08 });
    for (const s of [-1, 1]) b.box(s * .35, .36, .04, .17, .24, .74, color, { m: 'fabric', r: .07 });
    b.zone('gratta', .55, 0, .05, { yaw: -Math.PI / 2, r: .5, label: 'Fatti le unghie sulla poltrona', wall: [.442, .1, .05] });
    b.zone('cuccia', 0, .5, .06, { r: .5, label: 'Dormi sulla poltrona', q: 1.2 });
  },
  tavolo(b, w = 1.2, d = .7, h = .74, color = W) {
    b.box(0, h - .05, 0, w, .05, d, color, { m: 'wood', r: .015 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(s * (w / 2 - .06), 0, t * (d / 2 - .06), .055, h - .05, .055, shade(color, .8), { m: 'wood' });
  },
  sedia(b, color = LT) {
    b.box(0, .42, 0, .42, .05, .42, color, { m: 'wood', r: .015 }).box(0, .6, -.19, .42, .34, .04, color, { m: 'wood', r: .015 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(s * .17, 0, t * .17, .04, t < 0 ? .62 : .42, .04, shade(color, .8), { m: 'wood' });
  },
  letto(b, color = '#5c7fa8', w = 1.6) {
    b.box(0, .08, 0, w, .22, 2, W, { m: 'wood', r: .02 }).box(0, .3, 0, w - .06, .2, 1.94, WH, { m: 'fabric', r: .07 })
      .box(0, .43, .24, w + .04, .1, 1.44, color, { m: 'fabric', r: .05, s: false }).solid(0, .43, .24, w, .1, 1.44).box(0, 0, -1.02, w + .1, .95, .07, DK, { m: 'wood', r: .03 });
    for (const s of [-1, 1]) b.box(s * w / 4, .48, -.72, w / 2 - .14, .12, .4, '#fffaf0', { m: 'fabric', r: .055 });
    b.zone('cuccia', 0, .54, .3, { r: .9, label: 'Dormi sul letto, proprio in mezzo', q: 1.4 });
  },
  libreria(b, w = 1.2, h = 2, n = 5, color = W, seed = 1, libri = true) {
    const d = .3, g = h / n; let s = seed * 7919 % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    b.box(0, 0, -d / 2 + .01, w, h, .02, shade(color, .75), { m: 'wood' });
    for (const k of [-1, 1]) b.box(k * (w / 2 - .015), 0, 0, .03, h, d, color, { m: 'wood' });
    for (let i = 0; i <= n; i++) b.box(0, Math.min(h - .03, i * g), 0, w - .06, .03, d, color, { m: 'wood' });
    const pal = ['#b2453a', '#2f6b57', '#3e5f8a', '#e0a53c', '#efe3c8', '#6b4a7a', '#33302e', '#c97f9a'];
    if (libri) for (let i = 1; i < n; i++) { let x = -w / 2 + .05; const fine = w / 2 - .08 - r() * w * .45; while (x < fine) { const t = .022 + r() * .03, hh = Math.min(g - .06, .17 + r() * .09); b.box(x + t / 2, i * g + .03, -.03, t, hh, .18, pal[r() * 8 | 0], { s: false }); x += t + .002; } b.solid((-w / 2 + .05 + x) / 2, i * g + .03, -.03, x + w / 2 - .05, .2, .18); }
  },
  mobiletto(b, w = 1.2, h = .5, d = .4, color = W) {
    b.box(0, .05, 0, w, h - .05, d, color, { m: 'wood', r: .015 }); const n = Math.max(1, Math.round(w / .5));
    for (let i = 0; i < n; i++) { const q = (w - .06) / n, x = -w / 2 + .03 + q * (i + .5); b.box(x, .1, d / 2, q - .03, h - .18, .02, shade(color, 1.14), { m: 'wood', r: .008, s: false }).sph(x + q * .32, h / 2 + .02, d / 2 + .025, .014, '#d8b35a', { m: 'metal', seg: 8 }); }
  },
  tv(b) {
    b.box(0, 0, 0, .3, .03, .18, '#222', { m: 'gloss' }).box(0, .03, 0, .05, .08, .04, '#222').box(0, .09, 0, 1.1, .62, .045, '#17181b', { m: 'gloss', r: .01 });
    b.box(0, .115, .024, 1.05, .56, .012, '#355e78', { m: 'glow', s: false });
  },
  cucina(b, w = 3, color = '#7fa08f', top = '#efe8da') {
    b.box(0, .08, 0, w, .78, .58, color, { m: 'wood', r: .01 }).box(0, .86, .01, w + .02, .045, .63, top, { m: 'gloss', r: .012 }).box(0, 0, -.03, w - .04, .08, .5, '#3a3a3a', { s: false });
    const n = Math.round(w / .6); for (let i = 0; i < n; i++) { const q = w / n, x = -w / 2 + q * (i + .5); b.box(x, .13, .295, q - .025, .68, .015, shade(color, 1.1), { m: 'wood', s: false, r: .006 }).box(x, .76, .31, q * .5, .016, .02, '#d8c08a', { m: 'metal', s: false }); }
  },
  fornello(b) { b.box(0, .905, .01, .56, .012, .5, '#1d1e20', { m: 'gloss', s: false }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(s * .14, .917, t * .12, .07, .012, '#3a3b3e', { m: 'metal' }); b.cyl(.14, .93, -.12, .1, .11, '#c2513c', { m: 'gloss' }).cyl(.14, 1.04, -.12, .102, .012, '#a8422f', { m: 'gloss' }); },
  lavello(b) { b.box(0, .9, .02, .5, .012, .38, '#9aa0a3', { m: 'metal', s: false }).cyl(0, .9, -.2, .014, .26, '#c9ced0', { m: 'metal' }).cyl(0, 1.15, -.13, .012, .16, '#c9ced0', { m: 'metal', rx: Math.PI / 2 }); b.zone('acqua', 0, .92, .05, { r: .6, label: 'Bevi le gocce dal rubinetto' }); },
  frigo(b, color = '#c9584a') { b.box(0, 0, 0, .68, 1.75, .64, color, { m: 'gloss', r: .06 }).box(0, 1.16, .325, .66, .012, .01, '#333', { s: false }).box(-.25, 1.28, .345, .03, .26, .03, '#e6e6e6', { m: 'metal', s: false }).box(-.25, .74, .345, .03, .3, .03, '#e6e6e6', { m: 'metal', s: false }); },
  lampada(b, color = '#f0d9a8') { b.cyl(0, 0, 0, .15, .03, DK).cyl(0, .03, 0, .014, 1.42, DK).cyl(0, 1.36, 0, .2, .26, color, { rt: .13, m: 'glow', open: false }).solid(0, 0, 0, .1, 1.6, .1).lamp(0, 1.4, 0, '#ffcf8f', 5); },
  plafoniera(b, h = 3.02, color = '#ffe9c4') { b.cyl(0, h - .1, 0, .2, .1, color, { m: 'glow' }).lamp(0, h - .5, 0, '#ffe0b0', 7); },
  tappeto(b, w, d, c1, c2) { b.box(0, .001, 0, w, .01, d, c1, { m: 'fabric', s: false }).box(0, .001, 0, w - .22, .016, d - .22, c2, { m: 'fabric', s: false }).box(0, .001, 0, w - .34, .022, d - .34, c1, { m: 'fabric', s: false }); },
  tonda(b, r, c1, c2) { b.cyl(0, .001, 0, r, .01, c1, { m: 'fabric', seg: 32 }).cyl(0, .001, 0, r * .74, .016, c2, { m: 'fabric', seg: 32 }).cyl(0, .001, 0, r * .42, .022, c1, { m: 'fabric', seg: 32 }); },
  pianta(b, h = 1.1, pot = '#c06b45') {
    b.cyl(0, 0, 0, .15, .28, pot, { rt: .2, s: true }).cyl(0, .272, 0, .17, .02, '#4a3526');
    for (let i = 0; i < 11; i++) { const a = i * 2.4, t = .35 + (i % 5) * .13, l = h * (.5 + (i % 4) * .15); b.geo(new THREE.SphereGeometry(.5, 8, 6), Math.sin(a) * t * .5, .28 + l * .52, Math.cos(a) * t * .5, i % 2 ? '#4f8a4a' : '#3b6e44', { m: 'foglie', rx: Math.cos(a) * t, rz: -Math.sin(a) * t, sx: .1, sy: l, sz: .16 }); }
  },
  tiragraffi(b) {
    b.box(0, 0, 0, .6, .05, .5, '#cdb793', { m: 'fabric', r: .02 }).cyl(-.16, .05, 0, .05, .6, '#c9a468', { m: 'fabric', s: true }).box(-.1, .65, 0, .44, .04, .4, '#cdb793', { m: 'fabric', r: .018 }).cyl(.14, .05, 0, .05, 1.1, '#c9a468', { m: 'fabric', s: true }).box(.1, 1.15, 0, .46, .05, .42, '#cdb793', { m: 'fabric', r: .02 });
    b.zone('gioco', 0, 0, .45, { r: .5, label: 'Prova il tiragraffi costoso', id: 'tiragraffi' }); b.zone('cuccia', .1, 1.2, 0, { r: .4, label: 'Dormi in cima', q: 1.1 });
  },
  ciotole(b) {
    b.box(0, 0, 0, .56, .012, .26, '#d97b5c', { m: 'fabric', s: false });
    for (const [x, c, f] of [[-.14, '#e8e2d4', '#8a5a34'], [.14, '#5c94b8', '#a9d8ea']]) b.cyl(x, .01, 0, .1, .05, c, { rt: .085, m: 'gloss', seg: 20 }).cyl(x, .046, 0, .07, .018, f, { m: x < 0 ? 'plain' : 'gloss', seg: 20 });
    b.zone('pappa', -.14, 0, .02, { r: .6, label: 'Mangia i croccantini' }); b.zone('acqua', .14, 0, .02, { r: .5, label: 'Bevi' });
  },
  // la regina del gioco: una scatola di cartone aperta in cui entrare
  scatola(b, id, w = .62, d = .5, h = .3, scritta = 1) {
    const c = ['#c79a62', '#bd8f58', '#d1a66e'][id.length % 3], t = .018;
    b.box(0, 0, 0, w, .014, d, shade(c, .8), { m: 'card' });
    for (const s of [-1, 1]) b.box(s * (w / 2 - t / 2), .014, 0, t, h, d, c, { m: 'card' }).box(0, .014, s * (d / 2 - t / 2), w, h, t, c, { m: 'card' });
    for (const s of [-1, 1]) {
      b.geo(new THREE.BoxGeometry(t * .7, d * .46, d - .02), s * (w / 2 + d * .15), h - .035, 0, shade(c, 1.1), { m: 'card', rz: s * -2.2 });
      b.geo(new THREE.BoxGeometry(w - .02, d * .46, t * .7), 0, h - .035, s * (d / 2 + d * .15), shade(c, 1.06), { m: 'card', rx: s * 2.2 });
    }
    b.box(0, .1, d / 2 + .001, .06, h - .08, .012, '#ecdcb4', { s: false });
    if (scritta) b.box(-w * .28, .07, d / 2 + .002, .1, .012, .01, '#7c3a2a', { s: false }).box(-w * .28, .1, d / 2 + .002, .1, .035, .01, '#7c3a2a', { s: false }).box(w * .28, .07, d / 2 + .002, .07, .08, .01, '#54402a', { s: false });
    const z = b.zone('scatola', 0, .014, 0, { r: .75, label: 'Infilati nella scatola', id }); b.cartons.push(z);
  },
  scatolaChiusa(b, w = .5, h = .4, d = .45, c = '#c2945c') { b.box(0, 0, 0, w, h, d, c, { m: 'card', r: .008 }).box(0, h - .002, 0, .06, .008, d + .014, '#ecdcb4', { s: false }).box(w * .27, h * .22, d / 2 + .002, .1, .1, .01, '#7c3a2a', { s: false }).box(0, h * .6, d / 2 + .001, .06, h * .39, .011, '#ecdcb4', { s: false }); },
  scrivania(b, color = '#3a3d45') { A.tavolo(b, 1.6, .7, .74, color); },
  pc(b) { // postazione da gioco con luci
    b.box(0, .74, -.16, .22, .015, .16, '#222').box(0, .75, -.18, .04, .14, .03, '#222').box(0, .86, -.17, .92, .42, .035, '#15161a', { m: 'gloss', r: .01 }).box(0, .885, -.151, .88, .37, .008, '#3a5bd0', { m: 'glow', s: false });
    b.box(-.2, .885, -.1445, .3, .2, .008, '#d0407a', { m: 'glow', s: false }).box(.2, 1.0, -.1445, .24, .16, .008, '#37c8a8', { m: 'glow', s: false });
    b.box(.62, .74, -.08, .22, .46, .44, '#1a1b20', { m: 'gloss', r: .012 }); for (const y of [.86, 1.0, 1.1]) b.cyl(.505, y, 0, .045, .006, '#e0409a', { m: 'glow', rz: Math.PI / 2 });
    b.zone('caldo', .62, 1.2, -.08, { r: .5, label: 'Dormi sul computer caldo', q: 1.6 }); b.lamp(0, 1.3, .3, '#9a7cff', 4);
  },
  cavalletto(b, seed = 0) {
    const P = [['#e9c46a', '#2a6f97', '#e76f51'], ['#264653', '#e9c46a', '#f4f1de'], ['#c44536', '#f2cc8f', '#3d5a80']][seed % 3];
    for (const s of [-1, 1]) b.geo(new THREE.BoxGeometry(.035, 1.7, .03), s * .2, .82, .02, W, { m: 'wood', rx: -.12, rz: s * .13 }); b.geo(new THREE.BoxGeometry(.03, 1.6, .03), 0, .78, -.28, W, { m: 'wood', rx: .22 });
    b.box(0, .62, .1, .66, .035, .08, W, { m: 'wood' }).box(0, .655, .08, .72, .82, .03, '#f7f3e8', { m: 'fabric' });
    b.box(0, .68, .097, .64, .3, .01, P[1], { s: false }).box(0, .98, .097, .64, .44, .01, P[0], { s: false }).cyl(.12, 1.2, .1, .1, .018, P[2], { rx: Math.PI / 2, seg: 20 }).box(-.18, .98, .1, .12, .26, .018, P[2], { s: false });
  },
  quadro(b, w, h, c1, c2, c3 = '#f2e8d5') { b.box(0, 0, 0, w, h, .03, DK, { m: 'wood', s: false }).box(0, .03, .014, w - .06, h - .06, .016, c3, { s: false }).box(0, h * .2, .02, w * .6, h * .28, .018, c1, { s: false }).cyl(w * .1, h * .62, .024, h * .14, .022, c2, { rx: Math.PI / 2 }); },
  termosifone(b, w = .9) { for (let i = 0; i < w / .09; i++) b.box(-w / 2 + .045 + i * .09, .1, 0, .07, .5, .11, '#f0ebdf', { m: 'gloss', r: .025, s: false }); b.solid(0, .1, 0, w, .5, .12); b.zone('caldo', 0, .62, 0, { r: .5, label: 'Dormi sul termosifone', q: 1.5 }); },
  panchina(b) { for (const z of [-.14, 0, .14]) b.box(0, .42, z, 1.5, .04, .11, '#3d6b4c', { m: 'wood' }); b.box(0, .56, -.24, 1.5, .11, .035, '#3d6b4c', { m: 'wood' }).box(0, .72, -.26, 1.5, .11, .035, '#3d6b4c', { m: 'wood' }); for (const s of [-.6, .6]) b.box(s, 0, -.04, .05, .44, .42, '#2c2e30', { m: 'metal' }).box(s, .44, -.27, .05, .42, .04, '#2c2e30', { m: 'metal' }); b.zone('cuccia', 0, .47, 0, { r: .7, label: 'Pisolino sulla panchina', q: 1 }); },
  lampione(b) { b.cyl(0, 0, 0, .12, .3, '#2c3434', { m: 'metal', s: true }).cyl(0, .3, 0, .045, 3, '#2c3434', { m: 'metal' }).solid(0, 0, 0, .12, 3.3, .12).cyl(0, 3.3, 0, .1, .34, '#ffdf9e', { rt: .17, m: 'glow', seg: 6 }).cyl(0, 3.64, 0, .22, .16, '#2c3434', { rt: .03, m: 'metal', seg: 6 }).lamp(0, 3.3, 0, '#ffc878', 14, { night: true }); },
  clima(b) { b.box(0, 0, 0, .78, .52, .32, '#dcd8cc', { m: 'plain', r: .02 }).cyl(-.12, .26, .162, .19, .012, '#8f908a', { rx: Math.PI / 2, seg: 20 }).cyl(-.12, .26, .17, .06, .012, '#5d5f5c', { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) b.box(.25, .12 + i * .08, .163, .18, .02, .006, '#a8a69c', { s: false }); for (const s of [-1, 1]) b.box(s * .28, -.06, 0, .04, .06, .32, '#77776f', { m: 'metal', s: false }); },
  tenda(b, w = 2.4, c1 = '#c8503c', c2 = '#f3ead6', d = 1.1) { const n = Math.round(w / .3); for (let i = 0; i < n; i++) b.geo(new THREE.BoxGeometry(w / n, .025, d), -w / 2 + w / n * (i + .5), -.14, d / 2, i % 2 ? c1 : c2, { m: 'fabric', rx: .24 }).box(-w / 2 + w / n * (i + .5), -.42, d - .03, w / n, .15, .012, i % 2 ? c1 : c2, { m: 'fabric', s: false }); b.solid(0, -.12, d / 2 - .2, w, .12, d - .4).solid(0, -.24, d - .22, w, .14, .44); },
  bidone(b, c = '#3c6e54') { b.box(0, .1, 0, 1.2, .95, .8, c, { m: 'plain', r: .05 }).box(0, 1.05, 0, 1.26, .1, .86, shade(c, .75), { r: .04 }); for (const s of [-1, 1]) b.cyl(s * .48, .08, .3, .08, .06, '#222', { rz: Math.PI / 2 }); },
  cassetta(b, c = '#b88a55') { for (const y of [.02, .13, .24]) { for (const s of [-1, 1]) b.box(0, y, s * .17, .5, .085, .015, c, { m: 'wood', s: false }).box(s * .25, y, 0, .015, .085, .34, c, { m: 'wood', s: false }); } b.box(0, .29, 0, .5, .02, .34, shade(c, .9), { m: 'wood', s: false }).solid(0, 0, 0, .52, .325, .37); },
  auto(b, c = '#e9dfc6') { // utilitaria anni '60
    b.box(0, .22, 0, 1.3, .42, 2.9, c, { m: 'gloss', r: .18 }).box(0, .58, .1, 1.16, .62, 1.55, c, { m: 'gloss', r: .2 });
    b.box(0, .74, .1, 1.175, .3, 1.16, '#22303a', { m: 'gloss', r: .06, s: false }).box(0, .74, .1, .96, .3, 1.57, '#22303a', { m: 'gloss', r: .06, s: false });
    for (const s of [-1, 1]) for (const z of [-.92, .92]) b.cyl(s * .58, .27, z, .27, .16, '#1b1b1d', { rz: Math.PI / 2, seg: 18 }).cyl(s * .6, .27, z, .14, .14, '#d9d9d9', { rz: Math.PI / 2, m: 'metal' });
    for (const s of [-1, 1]) b.cyl(s * .42, .46, -1.44, .1, .06, '#fff1cc', { rx: Math.PI / 2, m: 'glow' }).cyl(s * .48, .44, 1.44, .05, .04, '#c83a2c', { rx: Math.PI / 2, m: 'glow' });
    b.box(0, .2, -1.45, 1.2, .07, .07, '#d9d9d9', { m: 'metal', s: false }).box(0, .2, 1.45, 1.2, .07, .07, '#d9d9d9', { m: 'metal', s: false }); b.zone('caldo', 0, .64, -1.05, { r: .7, label: 'Dormi sul cofano tiepido', q: 1.4 });
  },
  vespa(b, c = '#6fb0a0') {
    for (const z of [-.5, .5]) b.cyl(0, .2, z, .2, .09, '#1b1b1d', { rz: Math.PI / 2, seg: 18 });
    b.sph(0, .44, .38, .25, c, { m: 'gloss', sx: .85, sz: 1.35 }).box(0, .22, -.05, .32, .06, .5, c, { m: 'gloss', r: .025 }).box(0, .25, -.36, .38, .52, .06, c, { m: 'gloss', r: .028 }).sph(0, .36, -.5, .17, c, { m: 'gloss', sx: .55, sz: 1.3 }).box(0, .68, .3, .26, .1, .56, '#4a3226', { m: 'plain', r: .045 }).cyl(0, .88, -.38, .09, .1, c, { rx: Math.PI / 2, m: 'gloss' }).cyl(0, .88, -.44, .07, .03, '#fff1cc', { rx: Math.PI / 2, m: 'glow' }).cyl(0, .9, -.36, .016, .66, '#333', { rz: Math.PI / 2 });
    b.solid(0, 0, .3, .4, .78, .66).solid(0, 0, -.4, .36, .78, .3);
  }
};
export function shade(c, k) { const q = new THREE.Color(c).convertLinearToSRGB(); q.r = Math.min(1, q.r * k); q.g = Math.min(1, q.g * k); q.b = Math.min(1, q.b * k); return q.convertSRGBToLinear().getStyle(); }
