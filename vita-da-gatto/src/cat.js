// Il gatto: corpo organico generato da una funzione di distanza, ossa, pelo a gusci,
// mantelli disegnati nello shader e animazione procedurale con zampe in IK.
import * as THREE from 'three';

export const BODIES = {
  strada: {
    name: 'Randagio', tag: 'Secco, furbo, nato sui tetti',
    shape: { leg: 1.05, g: .8, chest: .86, belly: 0, neck: .85, head: .97, cheek: .0, tail: .8, wide: .88, fur: .6 },
    stats: { speed: 2.5, run: 6.0, jump: 1.42, balance: 1.9, push: .8, stealth: 1.7, hunger: .65, tire: 1.0, sleep: 1, scratch: 1 },
    perks: ['Equilibrio perfetto sui fili', 'Topi e uccellini lo sentono tardi', 'Gli basta poco cibo'],
    bars: { Salto: 3, Scatto: 3, Equilibrio: 5, Silenzio: 5, Stazza: 1 }
  },
  atleta: {
    name: 'Atletico', tag: 'Tutto molle e muscoli',
    shape: { leg: 1.12, g: .93, chest: 1.06, belly: 0, neck: 1, head: 1, cheek: .25, tail: 1, wide: 1, fur: .7 },
    stats: { speed: 2.7, run: 7.4, jump: 1.85, balance: 1.2, push: 1.2, stealth: 1.0, hunger: 1.35, tire: .8, sleep: 1, scratch: 1.2 },
    perks: ['Salta più in alto di tutti', 'Scatto velocissimo', 'Ha fame più spesso'],
    bars: { Salto: 5, Scatto: 5, Equilibrio: 3, Silenzio: 3, Stazza: 3 }
  },
  casa: {
    name: 'Di casa', tag: 'Morbido, ben nutrito, irresistibile',
    shape: { leg: .88, g: 1.3, chest: 1.16, belly: 1, neck: 1.25, head: 1.08, cheek: 1, tail: 1.45, wide: 1.25, fur: 1.25 },
    stats: { speed: 2.2, run: 5.0, jump: 1.25, balance: .75, push: 2.4, stealth: .8, hunger: 1.0, tire: .9, sleep: 2, scratch: 2 },
    perks: ['Butta giù anche gli oggetti pesanti', 'Dormendo recupera il doppio', 'Unghie devastanti sul divano'],
    bars: { Salto: 2, Scatto: 2, Equilibrio: 2, Silenzio: 2, Stazza: 5 }
  }
};

// pattern: 0 tinta unita, 1 tigrato, 2 smoking, 3 calico, 4 siamese, 5 maculato, 6 tartaruga, 7 pittura, 8 cartone, 9 via lattea
export const COATS = {
  rosso:    { name: 'Tigrato rosso', p: 1, c: ['#d98a45', '#a8531e', '#f6dfc0'], eye: '#c9a227' },
  grigio:   { name: 'Tigrato grigio', p: 1, c: ['#8f8a80', '#3d3a36', '#d9d3c6'], eye: '#8fae3c' },
  nero:     { name: 'Nero', p: 0, c: ['#262329', '#131116', '#34303a'], eye: '#e0b62c' },
  smoking:  { name: 'Smoking', p: 2, c: ['#232126', '#131116', '#f4f0e8'], eye: '#9cc04a', need: { stat: 'rotti', n: 10 }, how: 'Rompi 10 oggetti' },
  calico:   { name: 'Calico', p: 3, c: ['#f5f0e6', '#2a2528', '#d57f35'], eye: '#b9a02e', need: { stat: 'foglie', n: 5 }, how: 'Acchiappa 5 foglie che cadono' },
  bianco:   { name: 'Bianco', p: 0, c: ['#efece6', '#d9d4cb', '#ffffff'], eye: '#5aa9d6', need: { stat: 'neve', n: 1 }, how: 'Incantati a guardare la neve' },
  blu:      { name: 'Blu di Russia', p: 0, c: ['#717a88', '#525a68', '#8e97a5'], eye: '#5fb56a', need: { stat: 'pioggia', n: 1 }, how: 'Incantati a guardare la pioggia' },
  siamese:  { name: 'Siamese', p: 4, c: ['#e9dcc6', '#40302a', '#f6eee0'], eye: '#4a9fe0', need: { stat: 'appartamenti', n: 5 }, how: 'Entra in 5 appartamenti' },
  bengala:  { name: 'Maculato', p: 5, c: ['#cf9a58', '#4a2c17', '#f3e2c4'], eye: '#7fb04a', need: { stat: 'prede', n: 10 }, how: 'Acchiappa 10 fra topi e uccellini' },
  tarta:    { name: 'Tartaruga', p: 6, c: ['#2c2224', '#c0702f', '#7c4520'], eye: '#d0a030', need: { stat: 'amici', n: 3 }, how: 'Diventa amico di 3 gatti' },
  pittura:  { name: 'Tela d\u2019artista', p: 7, c: ['#f4f1ea', '#2f6fb0', '#e0483a'], eye: '#3aa59a', need: { stat: 'impronte', n: 60 }, how: 'Lascia 60 impronte di colore' },
  cartone:  { name: 'Cartone', p: 8, c: ['#c49a63', '#8a6234', '#ead7ab'], eye: '#3a2c1c', need: { stat: 'scatole', n: 8 }, how: 'Infilati in 8 scatole diverse' },
  argento:  { name: 'Tigrato argento', p: 1, c: ['#b9bcc2', '#33363d', '#eef0f2'], eye: '#8fc35a', need: { stat: 'giornate', n: 3 }, how: 'Completa 3 giornate' },
  cacao:    { name: 'Cacao', p: 4, c: ['#8a5a3c', '#3a2016', '#a87450'], eye: '#d9b13a', need: { stat: 'giornate', n: 7 }, how: 'Completa 7 giornate' },
  lattea:   { name: 'Via Lattea', p: 9, c: ['#1b1740', '#5b3aa0', '#2f8fc8'], eye: '#a8f0ff', need: { stat: 'tesori', n: 14 }, how: 'Trova tutti i 14 tesori' }
};

// il cane usa lo stesso scheletro e lo stesso passo, con proporzioni, muso, orecchie e coda sue. Va ingrandito: qui è alto come un gatto
const CANE = { shape: { cane: 1, leg: 1.2, g: .9, chest: 1.14, belly: 0, neck: 1.28, head: 1.08, cheek: 0, tail: 1.5, wide: 1.0, fur: .5, kv: 1.75 } };
const MANTO_CANE = { p: 10, c: ['#c98a4b', '#3b2a22', '#f4ecdf'], eye: '#6b3d1c' };
const forma = b => (b === 'cane' ? CANE : BODIES[b]).shape;

/* ---------- scheletro ---------- */
function skeleton(s) {
  const L = .2 * s.leg, T = L + .036, w = s.wide, h = s.head;
  const j = {
    hips: [0, T, -.165], spine: [0, T + .006, -.02], chest: [0, T, .105],
    neck: [0, T + .03, .168], head: [0, T + .088, .238],
    earL: [.0285 * h, T + .088 + .037 * h, .231], earR: [-.0285 * h, T + .088 + .037 * h, .231]
  };
  let y = T + .022, z = -.214; const pz = s.cane ? .037 : .051;
  if (s.cane) { const H = j.head = [0, T + .104, .25]; j.neck = [0, T + .034, .164]; j.earL = [.034 * h, H[1] + .03 * h, H[2] - .012 * h]; j.earR = [-j.earL[0], j.earL[1], j.earL[2]]; y = T + .028; z = -.204; }
  for (let i = 0; i < 6; i++) { j['tail' + i] = [0, y, z]; y += .005; z -= pz; }
  j.tailEnd = [0, y, z];
  for (const [k, m] of [['L', 1], ['R', -1]]) {
    j['sh' + k] = [.04 * w * m, L, .118]; j['el' + k] = [.043 * w * m, L * .54, .09]; j['pw' + k] = [.04 * w * m, .024, .112];
    j['hp' + k] = [.042 * w * m, L + .008, -.165]; j['kn' + k] = [.053 * w * m, L * .68, -.114];
    j['hk' + k] = [.049 * w * m, .084, -.211]; j['ft' + k] = [.049 * w * m, .018, -.194];
  }
  return j;
}
const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', earL: 'head', earR: 'head',
  tail0: 'hips', tail1: 'tail0', tail2: 'tail1', tail3: 'tail2', tail4: 'tail3', tail5: 'tail4',
  shL: 'chest', elL: 'shL', pwL: 'elL', shR: 'chest', elR: 'shR', pwR: 'elR',
  hpL: 'hips', knL: 'hpL', hkL: 'knL', hpR: 'hips', knR: 'hpR', hkR: 'knR' };
const BONES = Object.keys(PARENT);

/* ---------- forma ---------- */
// ogni pezzo: capsula da a a b con raggi ra, rb; sx schiaccia di lato, k è la morbidezza del raccordo, neg scava
function prims(s, j) {
  const P = [], g = s.g, c = s.chest, h = s.head, tl = s.tail;
  const add = (bone, a, b, ra, rb, k = .024, sx = 1, neg = false) => P.push({ bone: BONES.indexOf(bone), a, b, ra, rb, k, sx, neg, side: 0 });
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  // tronco: torace profondo e stretto, ventre che risale verso i fianchi, groppa tonda
  add('chest', off(j.chest, 0, -.006, -.05), off(j.chest, 0, -.01, .012), .061 * c, .057 * c, .024, .8 * (.9 + .1 * s.wide));
  add('chest', off(j.chest, 0, -.012, .024), off(j.chest, 0, .002, .044), .045 * c, .041 * c, .024, .86);
  add('chest', off(j.chest, 0, .032, -.03), off(j.chest, 0, .03, .01), .028, .026, .024, .8);
  add('spine', off(j.spine, 0, .004, -.05), off(j.spine, 0, .0, .07), .046 * (.45 + .55 * g), .054 * (.45 + .55 * g), .026, .86);
  add('hips', off(j.hips, 0, .005, -.008), off(j.hips, 0, .008, .085), .05 * (.45 + .55 * g), .045 * (.45 + .55 * g), .026, .9);
  if (s.belly) {
    add('spine', off(j.spine, 0, -.028, -.05), off(j.spine, 0, -.03, .05), .07, .068, .03);
    add('hips', off(j.hips, 0, -.034, .05), off(j.hips, 0, -.032, .07), .058, .06, .03);
  }
  add('neck', off(j.chest, 0, .014, .036), off(j.head, 0, -.014, -.02), .043 * s.neck, .035 * s.neck, .024, .92);
  // testa: cranio tondo, zigomi larghi, canna nasale, cuscinetti dei baffi, mento
  const H = j.head, q = (x, y, z) => [H[0] + x * h, H[1] + y * h, H[2] + z * h];
  if (s.cane) { // cranio più stretto, stop, canna nasale lunga, labbra, orecchie che pendono
    add('head', q(0, .010, -.016), q(0, .013, .008), .043 * h, .040 * h, .018, .96); add('head', q(0, .002, .03), q(0, -.006, .098), .0265 * h, .0165 * h, .018);
    add('head', q(0, -.02, .0), q(0, -.021, .04), .024 * h, .015 * h, .014);
    for (const m of [1, -1]) {
      add('head', q(.019 * m, -.008, .004), q(.014 * m, -.009, .034), .027 * h, .019 * h, .014); add('head', q(.0085 * m, -.012, .052), q(.0075 * m, -.0145, .094), .0145 * h, .0115 * h, .008);
      add('head', q(.016 * m, .0285, .024), q(.017 * m, .0285, .027), .0115 * h, .011 * h, .012); add('head', q(.0225 * m, .0135, .0505), q(.0235 * m, .0135, .0505), .0118 * h, .0118 * h, .008, 1, true);
      const e = m > 0 ? 'earL' : 'earR'; add(e, q(.034 * m, .033, -.012), q(.05 * m, .012, -.008), .0165 * h, .019 * h, .007, .5); add(e, q(.05 * m, .012, -.008), q(.054 * m, -.03, .0), .0195 * h, .0145 * h, .006, .42);
    }
  } else {
  add('head', q(0, .012, -.014), q(0, .012, .006), .046 * h, .045 * h, .018, 1.03);
  for (const m of [1, -1]) add('head', q(.021 * m, -.008, .004), q(.019 * m, -.009, .020), (.030 + .006 * s.cheek) * h, (.025 + .004 * s.cheek) * h, .014);
  add('head', q(0, -.022, .010), q(0, -.025, .036), .025 * h, .016 * h, .014);
  add('head', q(0, .016, .032), q(0, -.002, .055), .017 * h, .0092 * h, .013);
  for (const m of [1, -1]) {
    add('head', q(.0088 * m, -.0145, .045), q(.0078 * m, -.0155, .0545), .0135 * h, .0108 * h, .008);
    add('head', q(.029 * m, .034, -.008), q(.031 * m, .044, -.010), .017 * h, .012 * h, .014);
    add('head', q(.0235 * m, .0075, .0555), q(.0245 * m, .0075, .0555), .0125 * h, .0125 * h, .009, 1, true);
  }
  add('head', q(0, -.0275, .043), q(0, -.0275, .049), .0092 * h, .0084 * h, .007);
  }
  const fr = .86 + .16 * g;
  for (const [k, m] of [['L', 1], ['R', -1]]) {
    // zampa davanti: spalla piatta, avambraccio sottile, piede con quattro dita
    add('sh' + k, off(j['sh' + k], -.004 * m, .03, -.012), off(j['sh' + k], 0, -.004, .004), .034 * c, .031 * fr * c, .02, .66);
    add('sh' + k, off(j['sh' + k], 0, 0, 0), j['el' + k], .029 * fr * c, .0195 * fr, .016, .8);
    add('el' + k, j['el' + k], off(j['pw' + k], 0, .02, -.002), .0178 * fr, .0118 * fr, .012);
    add('pw' + k, off(j['pw' + k], 0, .012, -.002), off(j['pw' + k], 0, -.007, .012), .0122 * fr, .0148 * fr, .01);
    // zampa dietro: coscia larga e piatta, garretto alto, piede lungo
    add('hp' + k, off(j['hp' + k], -.004 * m, .012, -.006), off(j['kn' + k], -.004 * m, .006, -.006), .050 * (.5 + .5 * g), .033 * fr, .022, .62);
    add('kn' + k, j['kn' + k], j['hk' + k], .0245 * fr, .0118 * fr, .014, .86);
    add('hk' + k, off(j['hk' + k], 0, .002, -.003), off(j['ft' + k], 0, .006, 0), .0118 * fr, .0122 * fr, .01);
    add('hk' + k, off(j['ft' + k], 0, -.001, .002), off(j['ft' + k], 0, -.002, .026), .0132 * fr, .0146 * fr, .01);
    for (const [x, z] of [[-.0112, .0], [-.0040, .0058], [.0040, .0058], [.0112, .0]]) {
      const A = off(j['pw' + k], x * fr, -.0125, .0205 + z), B = off(j['ft' + k], x * fr, -.0068, .034 + z);
      add('pw' + k, A, off(A, 0, -.001, .004), .0082 * fr, .0074 * fr, .0035);
      add('hk' + k, B, off(B, 0, -.001, .004), .0080 * fr, .0072 * fr, .0035);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = j['tail' + i], b = i < 5 ? j['tail' + (i + 1)] : j.tailEnd, r = t => (.0098 + .003 * tl) * (1.12 - .34 * t);
    add('tail' + i, a, b, r(i / 6), r((i + 1) / 6), .016);
  }
  for (const p of P) {
    const n = BONES[p.bone]; if (/^(sh|el|pw|hp|kn|hk)/.test(n)) p.side = n.endsWith('L') ? 1 : -1;
    p.d = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]];
    p.l2 = p.d[0] ** 2 + p.d[1] ** 2 + p.d[2] ** 2 + 1e-9;
  }
  return P;
}
function pd(p, x, y, z) {
  const ax = x - p.a[0], ay = y - p.a[1], az = z - p.a[2], d = p.d;
  let t = (ax * d[0] + ay * d[1] + az * d[2]) / p.l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const bx = (ax - d[0] * t) / p.sx, by = ay - d[1] * t, bz = az - d[2] * t;
  return (Math.sqrt(bx * bx + by * by + bz * bz) - (p.ra + (p.rb - p.ra) * t)) * (p.sx < 1 ? p.sx : 1);
}
const K = .03;
function field(P, x, y, z) {
  let m = 1;
  for (let i = 0; i < P.length; i++) {
    const p = P[i], k = p.k; let d = pd(p, x, y, z);
    if (p.neg) { d = -d; const h = k - Math.abs(m - d); m = (d > m ? d : m) + (h > 0 ? h * h / k * .25 : 0); continue; }
    const h = k - Math.abs(m - d);
    m = (d < m ? d : m) - (h > 0 ? h * h / k * .25 : 0);
  }
  return m;
}
// griglia più fitta dove servono i dettagli: muso e piedi
function assi(a, b, grosso, fini) { const o = []; let v = a; while (v < b) { o.push(v); v += fini.some(([p, q, c]) => v >= p && v < q) ? fini.find(([p, q]) => v >= p && v < q)[2] : grosso; } o.push(v); return Float32Array.from(o); }
// punto della superficie davanti a (x, y), cercato da lontano verso il muso
function davanti(P, H, x, y, l = .14) { let z = H[2] + l; for (let i = 0; i < 60; i++) { const d = field(P, H[0] + x, H[1] + y, z); if (d < .0004) break; z -= Math.max(.0004, d * .8); } return z - H[2]; }
function normale(P, x, y, z) { const e = .003; return new THREE.Vector3(field(P, x + e, y, z) - field(P, x - e, y, z), field(P, x, y + e, z) - field(P, x, y - e, z), field(P, x, y, z + e) - field(P, x, y, z - e)).normalize(); }
// padiglione: coppa a punta, due facce (dietro pelo, dentro pelle rosa)
function orecchio(j, h, m, out) {
  const E = j['ear' + (m > 0 ? 'L' : 'R')], bone = BONES.indexOf('ear' + (m > 0 ? 'L' : 'R')), NU = 10, NV = 9, W = .0258 * h, A = .060 * h;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.08, .5 * m, -.2 * m, 'YZX')), v = new THREE.Vector3();
  for (const dentro of [0, 1]) {
    const base = out.pos.length / 3;
    for (let b = 0; b <= NV; b++) for (let a = 0; a <= NU; a++) {
      const t = b / NV, u = a / NU * 2 - 1, y = -.2 + 1.2 * t, k = Math.max(0, y), ro = W * (Math.pow(1 - k, .78) * (1 + .22 * k) + .035), an = u * 1.3, sp = dentro ? .0016 : 0;
      v.set(Math.sin(an) * (ro - sp) * 1.03, y * A, (.34 - Math.cos(an)) * (ro - sp) * .8 + (dentro ? .0012 : 0) - k * k * .004);
      v.x += m * k * k * .004; v.applyQuaternion(q); out.pos.push(E[0] + v.x, E[1] + v.y, E[2] + v.z); out.inn.push(dentro); out.bone.push(bone);
    }
    for (let b = 0; b < NV; b++) for (let a = 0; a < NU; a++) { const i = base + b * (NU + 1) + a, r = [i, i + 1, i + NU + 2, i, i + NU + 2, i + NU + 1]; out.idx.push(...(dentro ? r : [r[0], r[2], r[1], r[3], r[5], r[4]])); }
  }
}

const geoCache = {};
function buildGeometry(body) {
  if (geoCache[body]) return geoCache[body];
  const s = forma(body), D = s.cane, j = skeleton(s), P = prims(s, j), C = .0078, H = j.head;
  const X = assi(-.15, .15, C, [D ? [-.078, .078, .0046] : [-.068, .068, .0046]]), Y = assi(-.012, s.leg * .2 + (D ? .23 : .2), C, [[-.012, .03, .0052], [H[1] - (D ? .055 : .045), H[1] + (D ? .05 : .03), .0046]]), Z = assi(D ? -.48 : -.60, D ? .41 : .34, C, [[H[2] + (D ? -.03 : .01), D ? .41 : .34, .0042]]);
  const nx = X.length, ny = Y.length, nz = Z.length, F = new Float32Array(nx * ny * nz).fill(1), id = (i, k, l) => i + nx * (k + ny * l);
  const B = 5, lim = C * B * .9 + K, vicini = new Map(), liste = [];
  for (let l = 0; l < nz; l += B) for (let k = 0; k < ny; k += B) for (let i = 0; i < nx; i += B) {
    const i1 = Math.min(nx, i + B), k1 = Math.min(ny, k + B), l1 = Math.min(nz, l + B);
    const cx = (X[i] + X[i1 - 1]) / 2, cy = (Y[k] + Y[k1 - 1]) / 2, cz = (Z[l] + Z[l1 - 1]) / 2, c = field(P, cx, cy, cz), far = Math.abs(c) > lim;
    const Q = far ? P : P.filter(p => pd(p, cx, cy, cz) < Math.max(c, 0) + .085); if (!far) vicini.set((i / B | 0) + 64 * ((k / B | 0) + 64 * (l / B | 0)), Q);
    for (let c3 = l; c3 < l1; c3++) for (let c2 = k; c2 < k1; c2++) for (let c1 = i; c1 < i1; c1++) F[id(c1, c2, c3)] = far ? c : field(Q, X[c1], Y[c2], Z[c3]);
  }
  // surface nets
  const pos = [], idx = [], map = new Int32Array(nx * ny * nz).fill(-1);
  const cor = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const edg = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const v = new Float32Array(8);
  for (let l = 0; l < nz - 1; l++) for (let k = 0; k < ny - 1; k++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = F[id(i + cor[c][0], k + cor[c][1], l + cor[c][2])]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, q = 0;
    for (const [a, b] of edg) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]), A = cor[a], D = cor[b];
      sx += A[0] + (D[0] - A[0]) * t; sy += A[1] + (D[1] - A[1]) * t; sz += A[2] + (D[2] - A[2]) * t; q++;
    }
    map[id(i, k, l)] = pos.length / 3; liste.push(vicini.get((i / B | 0) + 64 * ((k / B | 0) + 64 * (l / B | 0))) || P);
    pos.push(X[i] + (X[i + 1] - X[i]) * sx / q, Y[k] + (Y[k + 1] - Y[k]) * sy / q, Z[l] + (Z[l + 1] - Z[l]) * sz / q);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) for (let k = 1; k < ny - 1; k++) for (let i = 1; i < nx - 1; i++) {
    const o = F[id(i, k, l)] < 0;
    if (o !== F[id(i + 1, k, l)] < 0) quad(map[id(i, k - 1, l - 1)], map[id(i, k, l - 1)], map[id(i, k, l)], map[id(i, k - 1, l)], o);
    if (o !== F[id(i, k + 1, l)] < 0) quad(map[id(i - 1, k, l - 1)], map[id(i - 1, k, l)], map[id(i, k, l)], map[id(i, k, l - 1)], o);
    if (o !== F[id(i, k, l + 1)] < 0) quad(map[id(i - 1, k - 1, l)], map[id(i, k - 1, l)], map[id(i, k, l)], map[id(i - 1, k, l)], o);
  }
  const N0 = pos.length / 3, ore = { pos, idx: [], inn: new Array(N0).fill(0), bone: [] }; if (!D) { orecchio(j, s.head, 1, ore); orecchio(j, s.head, -1, ore); }
  const N = pos.length / 3, nor = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = .003;
  for (let t = 0; t < ore.idx.length; t += 3) { const [a, b, c] = [ore.idx[t], ore.idx[t + 1], ore.idx[t + 2]].map(i => i * 3), ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2]; for (const i of [a, b, c]) { nor[i] += uy * wz - uz * wy; nor[i + 1] += uz * wx - ux * wz; nor[i + 2] += ux * wy - uy * wx; } }
  for (let i = N0; i < N; i++) { const q = 1 / (Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1); nor[i * 3] *= q; nor[i * 3 + 1] *= q; nor[i * 3 + 2] *= q; si[i * 4] = ore.bone[i - N0]; sw[i * 4] = 1; }
  for (const i of ore.idx) idx.push(i);
  const bd = new Float32Array(BONES.length);
  for (let i = 0; i < N0; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const V = liste[i]; let a = field(V, x + e, y, z) - field(V, x - e, y, z), b = field(V, x, y + e, z) - field(V, x, y - e, z), c = field(V, x, y, z + e) - field(V, x, y, z - e);
    const q = 1 / (Math.hypot(a, b, c) || 1); nor[i * 3] = a * q; nor[i * 3 + 1] = b * q; nor[i * 3 + 2] = c * q;
    bd.fill(9);
    for (const p of V) { if (p.neg || p.side && p.side * x < -.004) continue; const d = Math.max(0, pd(p, x, y, z)); if (d < bd[p.bone]) bd[p.bone] = d; }
    const top = [...bd.keys()].sort((u, w) => bd[u] - bd[w]).slice(0, 4);
    let sum = 0; const ws = top.map(t => { const r = 1 / Math.pow(bd[t] + .009, 4); sum += r; return r; });
    for (let t = 0; t < 4; t++) { si[i * 4 + t] = top[t]; sw[i * 4 + t] = ws[t] / sum; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('inn', new THREE.Float32BufferAttribute(ore.inn, 1));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .2, 0), 1);
  // posti di occhi e naso, misurati sulla superficie vera
  const h = s.head, posto = (x, y) => { const z = davanti(P, H, x, y, D ? .18 : .14); return { p: new THREE.Vector3(x, y, z), n: normale(P, H[0] + x, H[1] + y, H[2] + z) }; };
  return geoCache[body] = { g, j, s, viso: { occhio: D ? posto(.0215 * h, .0135 * h) : posto(.0225 * h, .0075 * h), naso: posto(0, D ? -.001 * h : -.0055 * h), baffi: posto(.0125 * h, -.0155 * h) } };
}

/* ---------- mantello ---------- */
const COAT_GLSL = `
uniform vec3 uC1,uC2,uC3; uniform int uPat; uniform float uShell,uWet,uT; uniform vec3 uHead,uEye; uniform float uTorso,uHS;
varying vec3 vBP; varying float vInn;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.6+vn(p*2.1)*.28+vn(p*4.3)*.12;}
vec3 coat(vec3 p){
 vec3 h=p-uHead; float n=fb(p*22.); float belly=1.-smoothstep(uTorso-.085,uTorso-.03,p.y+n*.02);
 bool isHead=p.z>uHead.z-.07&&p.y>uHead.y-.06; bool tail=p.z<-.235;
 vec3 hh=h/uHS; float muz=1.-smoothstep(.017,.027,length((hh-vec3(0.,-.022,.052))*vec3(.85,1.,.8))+n*.006);
 float legs=1.-smoothstep(uTorso-.1,uTorso-.07,p.y);
 vec3 c=uC1;
 if(uPat==0){ c=mix(uC1,uC3,belly*.35+muz*.25); c=mix(c,uC2,smoothstep(.5,.8,n)*.3); }
 else if(uPat==1||uPat==5){
  float s;
  if(tail) s=sin(p.z*150.+n*2.);
  else if(isHead){ s=sin(abs(hh.x)*(400.-hh.y*1500.)+1.5)*smoothstep(.012,.024,hh.y)*step(hh.z,.05); s=max(s,(abs(hh.x)>.027&&hh.z<.05)?sin(hh.y*300.+hh.z*150.+.6)*.9*smoothstep(.026,.034,abs(hh.x))*step(hh.y,.016):-1.); }
  else if(p.y<uTorso-.07) s=sin(p.y*205.+n*5.)*.9;
  else s=mix(sin(p.z*165.+n*10.+(uTorso-p.y)*26.),sin(p.y*190.+n*7.),smoothstep(-.175,-.2,p.z))*(.72+.5*n);
  float spine=smoothstep(.014,.004,abs(p.x))*step(uTorso,p.y)*step(p.z,uHead.z-.06);
  if(uPat==5&&!tail&&!isHead){ vec3 q=p*vec3(34.,34.,26.); q+=n*1.2; float d=9.; vec3 i=floor(q);
   for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int e=-1;e<=1;e++){vec3 o=vec3(a,b,e);vec3 r=o+vec3(h31(i+o),h31(i+o+7.),h31(i+o+13.))-fract(q);d=min(d,length(r));}
   s=smoothstep(.5,.38,d)*(1.-.55*smoothstep(.24,.12,d))*2.-1.; }
  c=mix(uC1,uC2,smoothstep(.1,.62,s)*.78*(1.-belly*.6)); c=mix(c,uC2,spine*.7);
  c=mix(c,uC3,max(belly*.75*step(p.y,uTorso)*(1.-smoothstep(.028,.05,abs(p.x))),max(muz*.95,(1.-smoothstep(.03,.045,p.y))*.5)));
  c*=.9+.25*n; }
 else if(uPat==2){ c=mix(uC1,uC2,n*.4);
  float w=1.-smoothstep(.04,.05,p.y+n*.012);
  w=max(w,smoothstep(.0,.02,p.z-.1-(p.y-uTorso)*.35+n*.02)*step(p.y,uHead.y-.03)*(1.-smoothstep(.03,.042,abs(p.x)+n*.012)));
  w=max(w,belly*(1.-smoothstep(.03,.045,abs(p.x)))*step(-.2,p.z));
  w=max(w,muz); w=max(w,step(.02,h.z)*smoothstep(.012,.006,abs(h.x)+max(h.y,0.)*.16)); if(tail) w=smoothstep(-.53,-.55,p.z);
  c=mix(c,uC3,clamp(w,0.,1.)); }
 else if(uPat==3){ float a=fb(p*13.+3.),b=fb(p*12.+19.); float up=smoothstep(uTorso-.06,uTorso-.01,p.y);
  c=mix(c,uC3,smoothstep(.53,.56,a)*up); c=mix(c,uC2,smoothstep(.56,.59,b)*up); if(tail) c=mix(uC2,uC3,step(.5,fract(p.z*7.))); c=mix(c,uC1,muz); }
 else if(uPat==4){ float m=1.-smoothstep(.03,.066,length(h-vec3(0.,-.006,.058))); m=max(m,smoothstep(.055,.075,h.y)*float(isHead));
  m=max(m,(1.-smoothstep(.05,uTorso-.07,p.y))*.95); if(tail) m=max(m,smoothstep(-.23,-.3,p.z));
  c=mix(uC1,uC2,clamp(m,0.,1.)); c=mix(c,uC2,.16*(1.-belly)*n*2.*.5); }
 else if(uPat==6){ float a=fb(p*26.+5.),b=fb(p*34.+11.); c=mix(uC1,uC2,smoothstep(.5,.56,a)); c=mix(c,uC3,smoothstep(.55,.6,b)*.8); }
 else if(uPat==7){ vec3 cs[4]; cs[0]=uC2;cs[1]=uC3;cs[2]=vec3(.95,.66,.08);cs[3]=vec3(.1,.5,.36);
  for(int i=0;i<4;i++){ float a=fb(p*17.+float(i)*13.7); c=mix(c,cs[i],smoothstep(.585,.6,a)); } }
 else if(uPat==8){ c=uC1*(.9+.2*n); c*=.93+.07*sin(p.z*900.); float t=smoothstep(.019,.017,abs(p.x))*step(uTorso,p.y); c=mix(c,uC3,t*.85);
  float q=step(.5,fract(p.z*9.))*step(abs(p.y-uTorso+.01),.012)*step(abs(p.z),.11); c=mix(c,uC2*.5,q*.8); c=mix(c,uC2,(1.-smoothstep(.03,.05,p.y))*.5); }
 else if(uPat==10){ float up=smoothstep(uTorso-.035,uTorso+.012,p.y+n*.035)*(1.-smoothstep(uHead.z-.10,uHead.z-.06,p.z)); c=mix(uC1*(.86+.28*n),uC2,up*.94);
  float w=1.-smoothstep(.055,.08,p.y+n*.025); w=max(w,belly*.85*(1.-smoothstep(.03,.05,abs(p.x))));
  w=max(w,smoothstep(0.,.02,p.z-.1-(p.y-uTorso)*.35+n*.02)*step(p.y,uHead.y-.03)*(1.-smoothstep(.03,.045,abs(p.x)+n*.012)));
  w*=max(1.-smoothstep(0.,.02,p.y-uTorso-(p.z-.13)*.85),1.-smoothstep(.055,.085,p.y));
  if(tail){ c=mix(uC2,uC1,smoothstep(uTorso+.03,uTorso,p.y)*.4); w=1.-smoothstep(-.385,-.365,p.z+n*.02); }
  if(isHead){ float ax=abs(hh.x); c=mix(c,uC2*1.35,smoothstep(.038,.045,ax)*.8*smoothstep(-.042,-.034,hh.z)); w=smoothstep(.05,.066,hh.z+n*.008)*(1.-smoothstep(.03,.036,ax)); w=max(w,(1.-smoothstep(.0045,.0085,ax+n*.004))*smoothstep(.0,.02,hh.z)); w=max(w,(1.-smoothstep(-.022,-.012,hh.y+n*.006))*(1.-smoothstep(.03,.038,ax))*smoothstep(-.02,.0,hh.z)); }
  c=mix(c,uC3,clamp(w,0.,1.)); }
 else { float a=fb(p*9.+uT*.05); c=mix(uC1,uC2,smoothstep(.35,.65,a)); c=mix(c,uC3,smoothstep(.55,.8,fb(p*12.-uT*.04))); }
 vec3 ey=vec3(abs(h.x),h.yz)-uEye; float de=length(ey*vec3(.86,1.15,.7))/uHS; if(h.z>0.&&(uPat==1||uPat==5)) c=mix(c,mix(uC3,c,.35),(1.-smoothstep(.0155,.0215,de))*.55); c=mix(c,c*.16,1.-smoothstep(.0125,.0155,de)); 
 if(hh.z>.04&&uPat!=10){ float ax=abs(hh.x), b=smoothstep(.0011,.0004,ax)*step(-.0185,hh.y)*step(hh.y,-.0095); b=max(b,smoothstep(.0013,.0005,abs(hh.y+.0185+ax*.55-ax*ax*34.))*step(ax,.014)); c=mix(c,vec3(.16,.07,.06),b*.85); }
 c=mix(c,mix(vec3(.80,.50,.44),uPat==4?uC2:uC1,uPat==4?.75:.28),vInn);
 return c; }
`;
const EMIT_GLSL = `
 if(uPat==9){ vec3 q=floor(vBP*260.); float s=step(.986,h31(q)); totalEmissiveRadiance+=vec3(.9,.95,1.)*s*(.6+.4*sin(uT*3.+h31(q+4.)*40.))+coat(vBP)*.25; }
`;

// calotta a mandorla per occhio e pupilla
function mandorla(rx, ry, R, tonda) {
  const N = 14, M = 8, p = [], uv = [], ix = [];
  for (let b = 0; b <= M; b++) for (let a = 0; a <= N; a++) { const u = a / N * 2 - 1, v = b / M * 2 - 1, k = Math.pow(1 - u * u, tonda ? .5 : v > 0 ? .5 : .62), x = rx * u, y = ry * v * k; p.push(x, y, Math.sqrt(Math.max(0, R * R - x * x - y * y)) - R + R * .18); uv.push(.5 + x / rx * .5, .5 + y / rx * .5); }
  for (let b = 0; b < M; b++) for (let a = 0; a < N; a++) { const i = b * (N + 1) + a; ix.push(i, i + 1, i + N + 2, i, i + N + 2, i + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
let irideT; function iride() {
  if (irideT) return irideT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  d.addColorStop(0, '#ffffff'); d.addColorStop(.45, '#f2f2f2'); d.addColorStop(.78, '#c4c4c4'); d.addColorStop(.94, '#6d6d6d'); d.addColorStop(1, '#2a2a2a'); x.fillStyle = d; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 46 + (i * 7 % 13); x.strokeStyle = i % 2 ? '#ffffff30' : '#00000026'; x.beginPath(); x.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12); x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.stroke(); }
  irideT = new THREE.CanvasTexture(c); irideT.colorSpace = THREE.SRGBColorSpace; return irideT;
}

export class Cat {
  constructor({ body = 'atleta', coat = 'rosso', shells = 10 } = {}) {
    this.group = new THREE.Group();
    this.inner = new THREE.Group(); this.group.add(this.inner);
    this.shellN = shells; this.t = Math.random() * 9; this.phase = 0; this.blink = 2; this.cur = null;
    this.look = null; this.wet = 0; this.pupil = .4; this.eyeOpen = 1; this.ear = 0;
    this.u = { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() }, uPat: { value: 0 },
      uWet: { value: 0 }, uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uHS: { value: 1 }, uTorso: { value: .23 }, uLen: { value: .01 }, uPuff: { value: 0 } };
    this.eyeMat = new THREE.MeshStandardMaterial({ roughness: .12, emissiveIntensity: .35 });
    this.setBody(body); this.setCoat(coat);
  }

  material(shell) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    const U = this.u, sh = { value: shell };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uShell: sh });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP; varying float vInn; attribute float inn; uniform float uShell,uLen,uWet,uPuff; uniform vec3 uHead;')
        .replace('#include <begin_vertex>', `vBP=position; vInn=inn; float fl=uLen*(1.-.55*uWet)*mix(1.,.17,smoothstep(uHead.z-.016,uHead.z+.03,position.z))*(position.y>uHead.y+.036?.3:1.)*mix(.3,1.,smoothstep(.02,.12,position.y))*(position.z<-.24?1.5:1.)*(1.-.75*inn);
          float gonfia=uPuff*(1.-smoothstep(-.3,-.225,position.z)); fl*=1.+gonfia*.8+uPuff*.7*step(.5,objectNormal.y); vec3 transformed=position+objectNormal*(uShell*fl+gonfia*.013); transformed+=vec3(0.,-.5,-.55)*uShell*uShell*fl;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COAT_GLSL)
        .replace('#include <color_fragment>', `
          if(uShell>0.){ float px=length(fwidth(vBP)); float r=mix(h31(floor(vBP*430.)),.5,smoothstep(.45,1.2,px*430.)); float r2=mix(h31(floor(vBP*250.)+3.),.5,smoothstep(.45,1.2,px*250.)); if(mix(r,r2,.35)<uShell*.92+.04) discard; }
          diffuseColor.rgb=coat(vBP)*(uShell>0.?mix(.72,1.12,uShell):.62)*(1.-.4*uWet);`)
        .replace('#include <emissivemap_fragment>', EMIT_GLSL + `
          float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.); totalEmissiveRadiance+=diffuseColor.rgb*rim*.2;`);
    };
    m.customProgramCacheKey = () => 'gatto3';
    return m;
  }

  setBody(body) {
    if (this.body === body) return;
    this.body = body;
    const { g, j, s, viso } = buildGeometry(body);
    this.j = j; this.s = s;
    this.inner.clear();
    const bones = {}; this.b = bones;
    const list = BONES.map(n => { const b = new THREE.Bone(); b.name = n; bones[n] = b; return b; });
    for (const n of BONES) {
      const p = PARENT[n], a = j[n], q = p ? j[p] : [0, 0, 0];
      bones[n].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
      if (p) bones[p].add(bones[n]);
    }
    this.rest = {}; for (const n of BONES) this.rest[n] = bones[n].position.clone();
    this.inner.add(bones.hips);
    this.inner.updateMatrixWorld(true);
    const inv = list.map((b, i) => new THREE.Matrix4().makeTranslation(...j[BONES[i]].map(v => -v)));
    this.skel = new THREE.Skeleton(list, inv);
    this.u.uHead.value.set(...j.head); this.u.uTorso.value = j.hips[1]; this.u.uLen.value = .0115 * s.fur; this.u.uEye.value.copy(viso.occhio.p); this.u.uHS.value = s.head;
    this.meshes = [];
    for (let i = 0; i <= this.shellN; i++) {
      const m = new THREE.SkinnedMesh(g, this.material(i / Math.max(1, this.shellN)));
      m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false;
      m.castShadow = i === 0; m.receiveShadow = true;
      this.inner.add(m); this.meshes.push(m);
    }
    this.face(s.head, viso);
    // gambe: geometria dell'IK
    const pl = (a, b) => ({ y: b[1] - a[1], z: b[2] - a[2] });
    const leg = (S, A, B, k) => { const u = pl(j[S], j[A]), l = pl(j[A], j[B]);
      return { u, l, a: Math.hypot(u.y, u.z), b: Math.hypot(l.y, l.z), fu: Math.atan2(u.z, u.y), fl: Math.atan2(l.z, l.y), k }; };
    this.legs = { FL: leg('shL', 'elL', 'pwL', 1), FR: leg('shR', 'elR', 'pwR', 1), RL: leg('hpL', 'knL', 'hkL', -1), RR: leg('hpR', 'knR', 'hkR', -1) };
  }

  face(h, viso) {
    const head = this.b.head, sph = new THREE.SphereGeometry(1, 20, 14), pelo = this.u.uLen.value * .17;
    const blk = new THREE.MeshStandardMaterial({ color: '#07050a', roughness: .18 }), wht = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.eyeMat.map = this.eyeMat.emissiveMap = iride();
    const D = this.s.cane; this.eyes = []; const avanti = new THREE.Vector3(0, 0, 1);
    for (const m of [1, -1]) {
      const o = viso.occhio, e = new THREE.Group(), n = new THREE.Vector3(o.n.x * m, o.n.y, o.n.z).lerp(new THREE.Vector3(.34 * m, .02, .94), .75).normalize();
      e.position.set(o.p.x * m, o.p.y, o.p.z).addScaledVector(n, pelo + .0012); e.quaternion.setFromUnitVectors(avanti, n);
      const t = new THREE.Group(); t.rotation.z = .25 * m; e.add(t);
      const rim = new THREE.Mesh(mandorla(.0139 * h, .0102 * h, .017 * h), blk), ball = new THREE.Mesh(mandorla(.0123 * h, .0087 * h, .0165 * h), this.eyeMat); ball.position.z = .0009;
      const pup = new THREE.Mesh(mandorla(.0062 * h, .0078 * h, .0165 * h, true), blk); pup.position.z = .0014; pup.rotation.z = -.25 * m;
      const gl = new THREE.Mesh(sph, wht); gl.scale.set(.0015, .0015, .0006); gl.position.set(-.0032 * h, .0042 * h, .0013);
      t.add(rim, ball, pup, gl); if (D) { e.scale.setScalar(.86); t.rotation.z = .1 * m; } head.add(e); this.eyes.push({ e: t, pup });
    }
    this.noseMat = this.noseMat || new THREE.MeshStandardMaterial({ color: '#c97f78', roughness: .45 });
    const ng = new THREE.SphereGeometry(1, 18, 12), np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const y = np.getY(i); np.setX(i, np.getX(i) * (y > 0 ? 1 : 1 + y * .72)); } ng.computeVertexNormals();
    const nose = new THREE.Mesh(ng, this.noseMat); nose.scale.set(.0054 * h, .0038 * h, .0032 * h); nose.position.copy(viso.naso.p); nose.position.z += pelo * .6; nose.rotation.x = -.25; head.add(nose);
    if (D) { // tartufo nero e mandibola che si apre, con la lingua
      this.noseMat.color.set('#1b1516'); this.noseMat.roughness = .3; nose.scale.set(.0108 * h, .0082 * h, .0078 * h); nose.position.z -= .003; nose.rotation.x = -.1;
      const J = this.mascella = new THREE.Group(), q = (sx, sy, sz, y, z, c, r) => { const k = new THREE.Mesh(sph, new THREE.MeshStandardMaterial({ color: c, roughness: r })); k.scale.set(sx * h, sy * h, sz * h); k.position.set(0, y * h, z * h); k.castShadow = true; J.add(k); return k; };
      J.position.set(0, -.017 * h, .03 * h); q(.0125, .0068, .034, -.0085, .03, '#e4d8c6', .9); q(.0105, .004, .031, -.0045, .031, '#4a1f22', .5); this.lingua = q(.0085, .0022, .024, -.0012, .038, '#e07f86', .35); this.apre = this.apr = 0; head.add(J); return;
    }
    // baffi curvi, che partono dai cuscinetti, e qualche vibrissa sopra gli occhi
    const pts = [], B = viso.baffi.p, curva = (a, b, c) => { for (let i = 0; i < 6; i++) for (const t of [i / 6, (i + 1) / 6]) { const u = 1 - t; for (let q = 0; q < 3; q++) pts.push(u * u * a[q] + 2 * u * t * b[q] + t * t * c[q]); } };
    for (const m of [1, -1]) {
      for (let i = 0; i < 7; i++) { const r = i % 4, k = i / 6, x = B.x * (.9 + r * .12), y = B.y + .0035 - k * .006, L = .056 + .012 * Math.sin(i * 2.3); curva([x * m, y, B.z - r * .003], [(x + L * .55) * m, y + .012 - k * .014, B.z + .004], [(x + L) * m, y + .006 - k * .034, B.z - .026]); }
      for (let i = 0; i < 2; i++) curva([(.017 + i * .004) * m * h, .022 * h, .034 * h], [(.022 + i * .007) * m, .046 * h, .048], [(.03 + i * .012) * m, .066 * h, .036]);
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    head.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#f7f3ea', transparent: true, opacity: .55 })));
  }

  setCoat(id) {
    const c = id === 'cane' ? MANTO_CANE : COATS[id]; this.coat = id;
    this.u.uPat.value = c.p; this.u.uC1.value.set(c.c[0]); this.u.uC2.value.set(c.c[1]); this.u.uC3.value.set(c.c[2]);
    this.eyeMat.color.set(c.eye); this.eyeMat.emissive.set(c.eye);
  }

  setShells(on) { this.meshes.forEach((m, i) => m.visible = i === 0 || (on && (on === 2 || i % 2 === 0))); }

  // st: {mode, speed, vy, crouch, turn, act (0..1), lean}
  pose(st, dt) {
    const t = this.t, v = (st.speed || 0) * (this.s.kv || 1), sl = this.s.leg, L = .2 * sl;
    const p = { rY: 0, rZ: 0, rP: 0, rR: 0, rYaw: 0, sP: 0, cP: 0, sY: 0, cY: 0, nP: 0, nY: 0, hP: 0, hY: 0, hR: 0,
      tB: .55, tC: .12, tY: 0, tW: .12, tR: 0, psi: 0, ear: 0,
      FLx: 0, FLy: 0, FLz: 0, FRx: 0, FRy: 0, FRz: 0, RLx: 0, RLy: 0, RLz: 0, RRx: 0, RRy: 0, RRz: 0 };
    const br = Math.sin(t * 2.2) * .003;
    switch (st.mode) {
      case 'sit': case 'groom': case 'watch':
        Object.assign(p, { rY: -.142 * sl, rZ: -.01, rP: -.78, sP: .36, cP: .06, nP: -.1, hP: .46, psi: -1.0, RLz: .085, RRz: .085, RLx: .014, RRx: -.014,
          FLz: -.07, FRz: -.07, tB: .12, tC: .05, tY: .42, tW: .05 });
        if (st.mode === 'groom') { const k = Math.sin(t * 7); Object.assign(p, { FRy: .15 + k * .02, FRz: .05, FRx: .035, hP: .7 + k * .16, nP: .22, hY: -.15, hR: .15 }); }
        if (st.mode === 'watch') { p.hP = .3; p.nP = -.16; p.ear = .12; p.hR = Math.sin(t * .9) * .09; p.tW = .2; }
        break;
      case 'loaf':
        Object.assign(p, { rY: -L * (this.s.belly ? .66 : .78) + br, sP: .02, FLz: -.02, FRz: -.02, FLy: .0, FRy: .0, RLz: .055, RRz: .055, psi: -.9, nP: -.04, hP: .06, tB: -.1, tC: -.03, tY: .5, tW: .02 });
        break;
      case 'sleep':
        if (this.s.cane) { Object.assign(p, { rY: -L * .8 + br * 2, rR: .05, sY: .16, cY: .2, nY: .3, hY: .15, nP: .98, hP: -.72, hR: .12, FLz: .1, FRz: .07, FLx: .012, RLz: .07, RRz: .05, RLx: .02, RRx: -.02, psi: -.9, tB: -.3, tC: -.02, tY: .4, tW: 0, ear: -.1 }); break; }
        Object.assign(p, { rY: -L * (this.s.belly ? .68 : .8) + br * 2, rR: .22, sY: .62, cY: .66, nY: .5, hY: .25, nP: 1.15, hP: -.35, hR: .3, FLz: -.01, FRz: -.05, FLx: .05, FRx: .05, RLz: .09, RRz: .07, RLx: .03, RRx: .05,
          psi: -.9, tB: -.42, tC: .04, tY: -.5, tR: -.5, tW: .01, ear: -.1 });
        break;
      case 'eat':
        Object.assign(p, { rP: .1, cP: .34, FLz: .05, FRz: .03, nP: .62, hP: .1 + Math.sin(t * 9) * .1, tB: .15, rY: -.02 });
        break;
      case 'scratch': {
        const a = Math.sin(t * 10);
        Object.assign(p, { rP: -.98, rY: -.02, rZ: .0, sP: -.12, cP: -.1, FLy: L + .17 + a * .055, FRy: L + .17 - a * .055, FLz: .115, FRz: .115, FLx: .0, nP: .15, hP: .55, RLz: .03, RRz: .03, tB: -.5, tW: .3 });
        break; }
      case 'slowblink':
        Object.assign(p, { rY: -.142 * sl, rZ: -.01, rP: -.78, sP: .36, cP: .06, nP: -.1, hP: .5, hR: .14, psi: -1.0, RLz: .085, RRz: .085, FLz: -.07, FRz: -.07, tB: .12, tC: .05, tY: .42 });
        break;
      case 'air': {
        const up = THREE.MathUtils.clamp((st.vy || 0) / 4, -1, 1);
        Object.assign(p, up > 0
          ? { rP: -.42 * up, sP: -.05, cP: -.05, FLy: .07, FRy: .09, FLz: .07, FRz: .1, RLz: -.1 * up, RRz: -.12 * up, RLy: .0, RRy: .01, psi: .7 * up, nP: .15, hP: .2, tB: .1 }
          : { rP: -.34 * up, sP: -.06, cP: -.04, FLy: .02, FRy: .035, FLz: .06, FRz: .08, RLy: .05, RRy: .06, RLz: -.02, RRz: -.04, nP: -.2, hP: .15, tB: .9, tC: .05 });
        break; }
      default: {
        const run = THREE.MathUtils.smoothstep(v, 3.9, 5.2);
        if (v > .08) {
          p.rY = -.01 - .012 * run; p.nP = .05 + .07 * run; p.tB = .62 - .5 * run; p.tC = .16 - .1 * run; p.tW = .07; p.passi = 1;
        } else { p.rY = br; p.hP = .02; p.tW = .16; }
        if (st.crouch || st.basso) { p.rY -= .072 * sl; p.cP += .05; p.nP += .28; p.hP -= .3; p.tB = -.05; p.tC = .0; p.ear = -.25;
          for (const k of ['FL', 'FR']) p[k + 'z'] += .03; if (v < .1 && !st.basso) { p.rYaw = Math.sin(t * 11) * .07; p.tW = .35; } }
        if (st.mode === 'swipe') { const a = st.act, q = Math.sin(a * Math.PI); p.FRy = q * .17 + .02; p.FRz = -.02 + q * .17; p.FRx = (.5 - a) * .16 * q; p.cP -= .15 * q; p.hP = .2; p.nY = -.1; }
        if (st.mode === 'pounce') { p.nP = .5; }
      }
    }
    if (st.turn) { p.sY += st.turn * .22; p.cY += st.turn * .2; p.nY += st.turn * .25; p.tY -= st.turn * .03; }
    if (st.lean) { p.rR += st.lean; p.tY += st.lean * .6; p.tB = .8; }
    return p;
  }

  // il mondo bussa: un suono da ascoltare, uno spavento, il contraccolpo di un atterraggio
  ascolta(x, y, z, t = 1.2) { this.suono = { x, y, z, t }; }
  spavento(t = 1.4) { this.paura = Math.max(this.paura || 0, t); }
  impatto(v) { const m = this.molle; if (!m || v < .8) return; v = Math.min(v, 11); m.vf -= v * .17; m.dopo = .045; m.colpo = v * .135; }

  // molle: il peso scende sulle zampe, la coda arriva in ritardo, le orecchie cercano il rumore
  inerzia(dt, st, c, gw, R) {
    const m = this.molle || (this.molle = { f: 0, vf: 0, r: 0, vr: 0, dopo: 0, colpo: 0, aria: 9, yaw: null, sp: 0, acc: 0, w: 0, x: Array(6).fill(0), vx: Array(6).fill(0), y: Array(6).fill(0), vy: Array(6).fill(0), fr: 3, eL: 0, eR: 0, tL: 2, tR: 4, pu: 0 });
    const sl = this.s.leg, aria = st.mode === 'air', carica = st.carica || 0, yaw = this.group.rotation.y, clamp = THREE.MathUtils.clamp, giu = st.mode === 'sleep' || st.mode === 'loaf'; if (dt <= 0) return m;
    // stacco: le zampe dietro restano un attimo indietro, tese
    if (aria && !m.era && (st.vy || 0) > 1.5) { m.aria = 0; m.vr = .75; m.vf = .5; } m.era = aria; m.aria += dt;
    let d = m.yaw === null ? 0 : wrap(yaw - m.yaw); m.yaw = yaw; if (Math.abs(d) > 1) d = 0; m.w += (clamp(d / dt, -9, 9) - m.w) * Math.min(1, dt * 20);
    const sp = st.speed || 0, a = clamp((sp - m.sp) / dt, -25, 25); m.sp = sp; m.acc += (a - m.acc) * Math.min(1, dt * 12); const vy = aria ? clamp(st.vy || 0, -9, 6) : 0;
    if ((m.fr -= dt) < 0) { m.fr = 3 + Math.random() * 7; if (!giu) { const s = Math.random() < .5 ? 5 : -5; m.vy[3] += s * .5; m.vy[4] += s; m.vy[5] += s * 1.3; } } // ogni tanto uno scatto della punta
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, K = carica ? 620 : 210, D = carica ? 46 : 16;
    for (let i = 0; i < n; i++) {
      if (m.dopo > 0 && (m.dopo -= h) <= 0) { m.vr -= m.colpo; m.colpo = 0; }
      m.vf += ((-.034 * sl * carica - m.f) * K - m.vf * D) * h; m.vr += ((-.064 * sl * carica - m.r) * K - m.vr * D) * h; m.f += m.vf * h; m.r += m.vr * h;
      const L = -.085 * sl; if (m.f < L) { m.f = L; m.vf = Math.max(0, m.vf); } if (m.r < L) { m.r = L; m.vr = Math.max(0, m.vr); }
      for (let k = 0; k < 6; k++) { const q = 125 - k * 14, z = .8 * Math.sqrt(q); m.vy[k] += ((-.024 * m.w - m.y[k]) * q - m.vy[k] * z) * h; m.vx[k] += ((-.017 * vy - .002 * m.acc - m.x[k]) * q - m.vx[k] * z) * h; m.y[k] += m.vy[k] * h; m.x[k] += m.vx[k] * h; }
    }
    if (this.mascella) return m; // il cane ha orecchie e umore suoi
    const pitch = Math.atan2(m.r - m.f, .33), s = Math.max(0, 1 - m.aria / .17) * (aria ? 1 : 0); c.rY += m.r; c.rP += pitch; c.nP += -pitch * .5 - m.f * 1.4; c.hP -= pitch * .35; for (const k of ['RL', 'RR']) { c[k + 'y'] -= .06 * sl * s; c[k + 'z'] -= .075 * sl * s; }
    // spavento: schiena a gobba, coda dritta e gonfia
    this.paura = Math.max(0, (this.paura || 0) - dt); const pv = Math.min(1, this.paura / .5); m.pu += (pv - m.pu) * (1 - Math.exp(-dt * (pv > m.pu ? 16 : 1.9))); this.u.uPuff.value = m.pu < .005 ? 0 : m.pu;
    if (m.pu > .005) { const g = m.pu * (giu || st.mode === 'sit' ? 0 : 1), ferma = g * (aria || R * gw > .5 || st.mode && !['stand', 'fermo', 'cammina'].includes(st.mode) ? 0 : 1 - Math.min(1, sp / 2.5)); c.tB += (1.02 - c.tB) * g * (1 - .6 * R * gw); c.tC += (.03 - c.tC) * g; c.rP -= .28 * ferma; c.sP += .5 * ferma; c.cP += .06 * ferma; c.nP -= .12 * ferma; c.rY += .008 * ferma; }
    // orecchie: verso il suono, ognuna per conto suo
    let L = 0, Rr = 0; const o = this.suono; if (o) { o.t -= dt; if (o.t <= 0) this.suono = null; else { const q = this.group.worldToLocal(_v.set(o.x, o.y, o.z)), y = wrap(Math.atan2(q.x, q.z) - c.rYaw - c.sY - c.cY - c.nY - c.hY - (this.ly || 0)), v = st.mode === 'sleep' ? .55 : 1; L = clamp(y < -2.2 ? 1 : y, -.35, 1) * v; Rr = clamp(y > 2.2 ? -1 : y, -1, .35) * v; } }
    const ke = 1 - Math.exp(-dt * 15); m.eL += (L - m.eL) * ke; m.eR += (Rr - m.eR) * ke;
    for (const k of ['tL', 'tR']) if ((m[k] -= dt) < -.13) m[k] = 2 + Math.random() * 7; return m;
  }

  // passo, trotto e galoppo: si sommano alla posa senza filtri, così la zampa a terra non scivola
  andatura(dt, v, on) {
    const G = this.G || (this.G = {}), ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, PI2 = Math.PI * 2, sl = this.s.leg;
    this.gw = (this.gw || 0) + ((on ? 1 : 0) - (this.gw || 0)) * (1 - Math.exp(-dt * (on ? 12 : 9))); if (on) this.gv = this.gw < .1 ? v : (this.gv || 0) + (v - (this.gv || 0)) * (1 - Math.exp(-dt * 12));
    const s = this.gv || 0, kv = this.s.kv || 1, T = ss(s * kv, .9, 2.1), R = ss(s * kv, 3.5, 4.8), W = 1 - T;
    const A0 = mix(mix(Math.min(.05 + s * .035, .09), .126, T), .17, R) * sl, duty0 = mix(mix(.66, .45, T), .25, R), H = mix(mix(.026, .042, T), .066, R);
    if (on) this.phase = (this.phase + dt * s * duty0 / (2 * A0)) % 1;
    const O = { RL: 0, RR: mix(.5, .13, R), FL: mix(mix(.25, .46, T), .5, R), FR: mix(mix(.75, .96, T), .63, R) }, on2 = f => PI2 * (this.phase + f);
    for (const k in O) {
      const f = (this.phase + O[k]) % 1, rear = k[0] === 'R', ac = rear ? 1 : mix(.95, .78, T), A = A0 * ac, duty = duty0 * ac; let z, y = 0, piega = 0, psi = 0, su = 0;
      if (f < duty) { const q = f / duty; z = A * (1 - 2 * q); psi = mix(-.1, .34, q * q); su = Math.sin(q * Math.PI); }
      else {
        const q = (f - duty) / (1 - duty), q2 = q * q, q3 = q2 * q, m = -2 * A * (1 - duty) / duty * .8; // parte e arriva con la velocità del terreno
        z = A * (4 * q3 - 6 * q2 + 1) * -1 + m * (2 * q3 - 3 * q2 + q); y = Math.sin(Math.PI * Math.pow(q, .8)) * H * (rear ? .8 : 1); piega = Math.sin(Math.PI * Math.pow(q, .7)) * (1 - q * .5); psi = mix(.34, -.1, ss(q, .25, 1)) + piega * .25;
      }
      G[k + 'z'] = z + (rear ? 0 : .012); G[k + 'y'] = y; G[k + 'c'] = piega; G[k + 'p'] = psi; G[k + 's'] = su; G[k + 'a'] = z / A;
    }
    // corpo: bacino e spalle girano con le zampe, il peso passa da un lato all'altro
    const mid = duty0 / 2, bob = Math.cos(2 * on2(-mid)), F = Math.cos(on2(0) - .15), av = Math.cos(on2(O.FL)), di = Math.cos(on2(0)), q = 1 - R;
    G.rY = -.012 * T * q - bob * mix(.003, .0075, T) * q - Math.cos(on2(-.38)) * .02 * R; G.rYaw = -di * mix(.075, .05, T) * q; G.rR = Math.cos(on2(-mid)) * mix(.05, .025, T) * q;
    const sp = -av * mix(.06, .04, T) * q - G.rYaw; G.sY = sp * .5; G.cY = sp * .5; G.rP = -F * .12 * R + bob * .008 * q; G.sP = F * .3 * R; G.cP = -F * .2 * R;
    G.nY = av * mix(.05, .035, T) * q; G.nP = F * .08 * R + Math.cos(2 * on2(-mid) + .9) * mix(.03, .012, T) * q; G.hP = -G.nP * .6; G.T = T; G.R = R; return G;
  }

  update(dt, st) {
    this.t += dt; this.u.uT.value = this.t; this.u.uWet.value = this.wet;
    const p = this.pose(st, dt), b = this.b;
    if (!this.cur) { this.cur = { ...p }; delete this.cur.passi; }
    const gait = !!p.passi; delete p.passi; const cu = this.cur, k1 = 1 - Math.exp(-dt * 11), k2 = 1 - Math.exp(-dt * (gait || st.mode === 'scratch' || st.mode === 'swipe' ? 34 : 12));
    for (const k in p) cu[k] += (p[k] - cu[k]) * (/^[FR][LR][xyz]$/.test(k) ? k2 : k1);
    const G = this.andatura(dt, st.speed || 0, gait), gw = this.gw, c = this.fin || (this.fin = {}); for (const k in p) c[k] = cu[k] + (G[k] || 0) * gw;
    // anche e scapole scorrono: la spalla che porta il peso sporge, quella che avanza scivola in avanti
    const B = (n, k) => b[n].position.set(this.rest[n].x, this.rest[n].y + G[k + 's'] * .011 * (1 - G.R) * gw, this.rest[n].z + G[k + 'a'] * .03 * gw); B('shL', 'FL'); B('shR', 'FR');

    const M = this.inerzia(dt, st, c, gw, G.R), tl = st.mode === 'sleep' || st.mode === 'loaf' ? 0 : 1;

    // sguardo
    let ly = 0, lp = 0;
    if (this.look && st.mode !== 'sleep' && st.mode !== 'eat' && st.mode !== 'groom') {
      const q = this.group.worldToLocal(_v.copy(this.look)); q.sub(_w.set(...this.j.head));
      const yaw = Math.atan2(q.x, q.z);
      if (Math.abs(yaw) < 2.0) { ly = THREE.MathUtils.clamp(yaw, -1.15, 1.15); lp = THREE.MathUtils.clamp(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -.9, .7); }
    }
    this.ly = (this.ly || 0) + (ly - (this.ly || 0)) * k1 * .6; this.lp = (this.lp || 0) + (lp - (this.lp || 0)) * k1 * .6;

    const R = this.rest;
    b.hips.position.set(R.hips.x, R.hips.y + c.rY, R.hips.z + c.rZ); b.hips.rotation.set(c.rP, c.rYaw, c.rR);
    b.spine.rotation.set(c.sP, c.sY, 0); b.chest.rotation.set(c.cP, c.cY, 0);
    b.neck.rotation.set(c.nP + this.lp * .4, c.nY + this.ly * .45, 0); b.head.rotation.set(c.hP + this.lp * .6, c.hY + this.ly * .55, c.hR);
    const tw = Math.sin(this.t * 1.7) * c.tW;
    for (let i = 0; i < 6; i++) b['tail' + i].rotation.set((i ? c.tC * (i < 3 ? 1 : 1.6) : c.tB) + M.x[i] * tl, M.y[i] * tl + c.tY * (i ? 1 : .5) + Math.sin(this.t * 2.1 - i * .75) * c.tW * .8 + Math.sin(this.phase * 6.2832 - i * .7) * .075 * gw * (1 - G.R) + (i ? 0 : tw * .5), i ? 0 : c.tR);
    const sc = t => t < 0 ? Math.sin(-t / .13 * Math.PI) * .38 : 0, fL = sc(M.tL), fR = sc(M.tR), pa = M.pu, ve = .22 * G.R * gw, ez = Math.abs(c.ear) * .6 + pa * .62 + ve * .5;
    b.earL.rotation.set(-c.ear - pa * .42 - ve, M.eL * (1 - pa) + pa * .55 + fL * .8, -ez - fL); b.earR.rotation.set(-c.ear - pa * .42 - ve, M.eR * (1 - pa) - pa * .55 - fR * .8, ez + fR);

    if (this.mascella) { // coda che scodinzola, orecchie molli, bocca
      const w = this.scodi || 0, or = .1 + Math.abs(Math.sin(this.phase * 6.2832)) * (.16 + .5 * G.R) * gw + c.ear * -.3; b.tail0.rotation.x += this.coda || 0; for (let i = 0; i < 4; i++) b['tail' + i].rotation.y += Math.sin(this.t * 15 - i * .6) * .3 * w; b.hips.rotation.y += Math.sin(this.t * 15) * .05 * w;
      b.earL.rotation.set(0, 0, or); b.earR.rotation.set(0, 0, -or); this.apr += (this.apre - this.apr) * Math.min(1, dt * 22); this.mascella.rotation.x = .5 * this.apr; this.lingua.position.z = (.038 + .014 * (this.fuori || 0)) * this.s.head;
    }
    b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix();
    _mc.copy(b.hips.matrix).multiply(b.spine.matrix).multiply(b.chest.matrix).invert(); _mh.copy(b.hips.matrix).invert();
    this.ik('FL', 'sh', 'el', 'pw', 'L', _mc, c.rP + c.sP + c.cP, 0); this.ik('FR', 'sh', 'el', 'pw', 'R', _mc, c.rP + c.sP + c.cP, 0);
    this.ik('RL', 'hp', 'kn', 'hk', 'L', _mh, c.rP, c.psi + G.RLp * gw); this.ik('RR', 'hp', 'kn', 'hk', 'R', _mh, c.rP, c.psi + G.RRp * gw);

    // occhi
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.5 + Math.random() * 4.5;
    const shut = st.mode === 'sleep' ? .07 : st.mode === 'slowblink' ? .1 + .9 * Math.pow(Math.abs(Math.cos(this.t * 1.3)), 2) : this.blink < 0 ? .1 : st.mode === 'loaf' ? .55 : 1;
    this.eyeOpen += (shut - this.eyeOpen) * Math.min(1, dt * (st.mode === 'slowblink' ? 6 : 26));
    const pu = st.mode === 'watch' || st.crouch ? 1 : this.pupil; this.pu = (this.pu || .4) + (pu - (this.pu || .4)) * Math.min(1, dt * 5);
    for (const e of this.eyes) { e.e.scale.y = this.eyeOpen; e.pup.scale.x = this.mascella ? 1.15 : .2 + .85 * this.pu; }
  }

  ik(leg, a, m, e, side, inv, pitch, psi) {
    const g = this.legs[leg], j = this.j, c = this.fin, rear = leg[0] === 'R';
    const end = j[(rear ? 'ft' : 'pw') + side];
    _v.set(end[0] + c[leg + 'x'], end[1] + c[leg + 'y'], end[2] + c[leg + 'z']);
    if (rear) { const h = j['hk' + side], oy = h[1] - end[1], oz = h[2] - end[2], cs = Math.cos(psi), sn = Math.sin(psi); _v.y += oy * cs - oz * sn; _v.z += oy * sn + oz * cs; }
    _v.applyMatrix4(inv);
    const S = this.b[a + side].position, dy = _v.y - S.y, dz = _v.z - S.z;
    const d = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(g.a - g.b) + .004, g.a + g.b - .0005);
    const al = Math.acos(THREE.MathUtils.clamp((g.a * g.a + d * d - g.b * g.b) / (2 * g.a * d), -1, 1));
    const ft = Math.atan2(dz, dy), fu = ft + g.k * al;
    const ly = Math.cos(ft) * d - Math.cos(fu) * g.a, lz = Math.sin(ft) * d - Math.sin(fu) * g.a, fl = Math.atan2(lz, ly);
    const t1 = wrap(fu - g.fu), t2 = wrap(fl - g.fl - t1);
    const restX = j[e + side][0] - j[a + side][0];
    const zx = THREE.MathUtils.clamp(Math.atan2(_v.x - S.x - restX, d), -.7, .7);
    const A = this.b[a + side], M = this.b[m + side], E = this.b[e + side];
    A.rotation.set(t1, 0, zx); M.rotation.set(t2, 0, 0);
    E.rotation.set(wrap(psi - pitch - t1 - t2) * (rear ? 1 : .8) + this.G[leg + 'c'] * this.gw * (rear ? .35 : 1.1), 0, 0);
  }

  worldHead(out) { return this.b.head.getWorldPosition(out); }
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _mc = new THREE.Matrix4(), _mh = new THREE.Matrix4();
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
