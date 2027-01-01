// Gli umani: corpo con scheletro, percorsi che evitano gli ostacoli, e quello che fanno tutto il giorno.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FH } from './mondo.js';

const rnd = (a, b) => a + Math.random() * (b - a), caso = l => l[Math.random() * l.length | 0], ss = THREE.MathUtils.smoothstep;
const ang = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };

/* ======================= corpo ======================= */
const OSSA = ['radice', 'busto', 'testa', 'cosciaL', 'gambaL', 'cosciaR', 'gambaR', 'braccioL', 'avambrL', 'braccioR', 'avambrR'], ID = Object.fromEntries(OSSA.map((n, i) => [n, i]));
const PADRE = { busto: 'radice', testa: 'busto', cosciaL: 'radice', gambaL: 'cosciaL', cosciaR: 'radice', gambaR: 'cosciaR', braccioL: 'busto', avambrL: 'braccioL', braccioR: 'busto', avambrR: 'braccioR' };
const POS = { radice: [0, .92, 0], busto: [0, 1.0, 0], testa: [0, 1.46, 0], cosciaL: [.092, .92, 0], gambaL: [.092, .49, 0], cosciaR: [-.092, .92, 0], gambaR: [-.092, .49, 0], braccioL: [.19, 1.385, 0], avambrL: [.215, 1.11, 0], braccioR: [-.19, 1.385, 0], avambrR: [-.215, 1.11, 0] };
let MAT;
function corpo(o) {
  const G = [], k = o.largo || 1;
  const add = (g, c, peso) => { g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); const p = g.attributes.position, N = p.count, fc = typeof c === 'function', qa = fc ? null : new THREE.Color(c), col = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const q = qa || new THREE.Color(c(p.getY(i))); col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; const w = typeof peso === 'string' ? [peso, peso, 1] : peso(p.getX(i), p.getY(i), p.getZ(i)); if (Array.isArray(w[0])) { w.forEach((e, k) => { si[i * 4 + k] = ID[e[0]]; sw[i * 4 + k] = e[1]; }); continue; } si[i * 4] = ID[w[0]]; si[i * 4 + 1] = ID[w[1]]; sw[i * 4] = w[2]; sw[i * 4 + 1] = 1 - w[2]; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); G.push(g); };
  const giro = (pts, x = 0, sx = 1, sz = 1, z = 0, a = 0, l = 6.2832) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), l < 6 ? 10 : 18, a, l).scale(sx, 1, sz).translate(x, 0, z), palla = (x, y, z, a, b = a, c = a, s = 14) => new THREE.SphereGeometry(1, s, s * .7 | 0).scale(a, b, c).translate(x, y, z);
  const corto = o.corti;
  // gonna e grembiule seguono le due cosce con passaggio morbido; sotto il ginocchio si piegano con la gamba
  const falda = (x, y) => { const r = ss(y, .8, .96), l = ss(x, -.1, .1), g = (1 - r) * (1 - ss(y, .42, .58)), c = 1 - r - g; return g > .001 ? [['cosciaL', c * l], ['cosciaR', c * (1 - l)], ['gambaL', g * l], ['gambaR', g * (1 - l)]] : [['radice', r], ['cosciaL', c * l], ['cosciaR', c * (1 - l)]]; };
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    const x = .092 * m, peso = (X, y) => ['coscia' + s, 'gamba' + s, ss(y, .43, .55)];
    add(giro([[.0, .1], [.042, .1], [.05, .2], [.056, .33], [.054, .46], [.066, .6], [.082, .78], [.088, .93], [0, .97]], x, k), o.gonna ? y => y > 1.05 - o.gonna ? o.sotto : o.pelle : o.sotto, peso);
    add(palla(x, .045, .045, .047, .045, .125), o.scarpe, 'gamba' + s); add(new THREE.BoxGeometry(.088, .022, .245).translate(x, .011, .045), '#2a211c', 'gamba' + s);
    // braccia: manica, avambraccio, mano
    const X = .178 * m * k, inc = (g) => g.translate(0, -1.385, 0).rotateZ(.09 * m).translate(X, 1.385, 0), pb = (a, y) => ['braccio' + s, 'avambr' + s, ss(y, 1.06, 1.16)];
    add(inc(giro(corto ? [[0, 1.2], [.052, 1.2], [.056, 1.3], [.058, 1.38], [.04, 1.43], [0, 1.44]] : [[0, .88], [.034, .88], [.04, .98], [.046, 1.11], [.05, 1.25], [.057, 1.37], [.04, 1.43], [0, 1.44]])), o.sopra, pb);
    add(palla(.15 * m * k, 1.372, 0, .074, .062, .062), o.sopra, () => ['busto', 'braccio' + s, .7]);
    if (corto) add(inc(giro([[.026, .86], [.033, .98], [.038, 1.11], [.042, 1.22]])), o.pelle, pb);
    add(inc(palla(0, .825, .008, .026, .055, .036)), o.pelle, 'avambr' + s); add(inc(palla(-.012 * m, .84, .038, .012, .028, .014, 8)), o.pelle, 'avambr' + s);
  }
  const pt = (x, y) => ['busto', 'radice', ss(y, .94, 1.1)], f = o.donna, pan = o.pancia || 0;
  add(giro([[0, .86], [.1, .865], [f ? .165 : .15, .93], [.152, 1.0], [f ? .128 : .143, 1.1], [.155, 1.24], [.163, 1.33], [.135, 1.4], [.07, 1.445], [0, 1.46]], 0, k, .66 * k), o.sopra, pt);
  if (pan) add(palla(0, 1.09, .015, .158 * k, .22, .1 * k + pan, 20), o.sopra, pt); if (f) add(palla(0, 1.28, .026, .135, .1, .09, 18), o.sopra, 'busto');
  if (!o.gonna) add(giro([[0, .84], [.1, .85], [.168, .92], [.158, .995], [0, 1.0]], 0, k, .68 * k), o.sotto, (x, y) => ['radice', 'radice', 1]);
  else { const L = o.gonna; add(giro([[.14, 1.02], [.175, .9], [.2, .75], [.205 + L * .02, .95 - L], [.19, .95 - L]], 0, k, .74 * k), o.sotto, falda); }
  if (o.grembiule) { add(giro([[.215, .55], [.212, .75], [.185, .93], [.165, 1.0], [.16, 1.1], [.178, 1.22], [.178, 1.33]], 0, k, .74 * k, .012 + pan * .7, -.85, 1.7), o.grembiule, (x, y) => y < .96 ? falda(x, y) : pt(x, y)); }
  if (o.sciarpa) add(new THREE.TorusGeometry(.068, .028, 8, 18).rotateX(1.45).translate(0, 1.455, .004), o.sciarpa, 'busto');
  // testa
  const T = (g, c) => add(g, c, 'testa'); add(giro([[.05, 1.4], [.044, 1.46], [.048, 1.53]]), o.pelle, (x, y) => ['testa', 'busto', ss(y, 1.42, 1.5)]);
  T(palla(0, 1.605, .006, .08, .108, .095, 20), o.pelle); T(palla(0, 1.54, .018, .064, .06, .07, 18), o.pelle); const np = new THREE.Color(o.pelle).multiplyScalar(.93).getStyle(); T(palla(0, 1.578, .102, .012, .024, .02, 10), np); T(palla(0, 1.568, .112, .015, .012, .014, 10), np);
  for (const m of [1, -1]) {
    T(palla(.031 * m, 1.607, .085, .0135, .0095, .012, 10), '#f6f1e8'); T(palla(.031 * m, 1.606, .0945, .0062, .0068, .005, 8), o.occhi || '#3a2a1c'); T(new THREE.BoxGeometry(.032, .0065, .01).rotateZ(.05 * m).translate(.032 * m, 1.629, .091), o.ciglia || o.capelli); T(palla(.08 * m, 1.595, -.004, .012, .027, .019, 10), np);
    if (o.occhiali) T(new THREE.TorusGeometry(.021, .0026, 6, 18).translate(.031 * m, 1.606, .101), '#2a2522'); if (o.baffi) T(palla(.019 * m, 1.55, .096, .023, .008, .012, 10), o.capelli);
  }
  if (o.occhiali) T(new THREE.BoxGeometry(.02, .003, .003).translate(0, 1.609, .104), '#2a2522');
  T(new THREE.BoxGeometry(.036, .006, .008).translate(0, 1.534, .0885), '#a65f55'); if (o.barba) T(palla(0, 1.522, .034, .061, .046, .061), o.capelli);
  const cal = (l, rx, a = .087, b = .113, c = .103, y = 1.612, z = -.004) => new THREE.SphereGeometry(1, 20, 12, 0, 6.2832, 0, l).rotateX(rx).scale(a, b, c).translate(0, y, z), H = o.capelli;
  if (o.taglio !== 'calvo') { T(cal(1.62, -.5), H); for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; T(palla(Math.sin(a) * .074, 1.684 - Math.abs(i - 3) * .011 + (i % 2) * .004, Math.cos(a) * .07 - .002, .022, .019, .03, 8), H); } for (const m of [1, -1]) T(palla(.078 * m, 1.625, .018, .01, .034, .022, 8), H); } else T(cal(.5, -1.95, .083, .09, .097, 1.6), H);
  if (o.taglio === 'lunghi') { T(palla(0, 1.53, -.055, .088, .13, .055), H); for (const m of [1, -1]) T(palla(.072 * m, 1.545, -.005, .02, .085, .04, 10), H); }
  if (o.taglio === 'chignon') T(palla(0, 1.69, -.07, .042), H); if (o.taglio === 'coda') T(palla(0, 1.56, -.115, .026, .1, .03), H); if (o.taglio === 'ricci') for (let i = 0; i < 16; i++) { const a = i * 2.4, e = .25 + (i % 4) * .32; T(palla(Math.sin(a) * Math.sin(e) * .085, 1.62 + Math.cos(e) * .1, -.02 + Math.cos(a) * Math.sin(e) * .08 - .012, .036, .036, .036, 8), H); }
  if (o.cappello) { const c = o.cappello; if (c.tipo === 'panettiere') { T(giro([[.09, 1.66], [.092, 1.72], [.11, 1.76], [.105, 1.81], [0, 1.83]], 0, 1, 1.08, -.008), c.c); } else if (c.tipo === 'berretto') { T(cal(1.5, -.12, .094, .1, .112, 1.632), c.c); T(new THREE.CylinderGeometry(.075, .075, .008, 18).scale(1, 1, .9).rotateX(.16).translate(0, 1.648, .085), c.c); } else { T(giro([[.155, 1.665], [.092, 1.672], [.088, 1.75], [0, 1.765]], 0, 1, 1.08, -.006), c.c); } }
  const geo = mergeGeometries(G); G.forEach(g => g.dispose()); const ossa = {}, L = OSSA.map(n => { const b = new THREE.Bone(); ossa[n] = b; return b; }); for (const n of OSSA) { const p = PADRE[n], a = POS[n], q = p ? POS[p] : [0, 0, 0]; ossa[n].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); if (p) ossa[p].add(ossa[n]); }
  MAT = MAT || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide });
  const m = new THREE.SkinnedMesh(geo, MAT); m.add(ossa.radice); const gr = new THREE.Group(); gr.add(m); gr.updateMatrixWorld(true); m.bind(new THREE.Skeleton(L), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; gr.scale.setScalar(o.alto || 1); return { gr, m, ossa };
}

/* ======================= pose ======================= */
const Z = () => ({ y: 0, rx: 0, bx: 0, by: 0, tx: 0, ty: 0, cL: 0, gL: .04, cR: 0, gR: .04, bL: .03, aL: -.16, bR: .03, aR: -.16, zL: 0, zR: 0, fL: 0, fR: 0 });
function posa(h, t) {
  const p = Z(), v = h.v; let libero = true; // libero: l'altezza si ricava dalla gamba più distesa
  if (v > .12) {
    const corre = ss(v, 2.2, 3.6), A = Math.min(.24 + v * .17, .8), w = h.fase, s = Math.sin(w), c = Math.cos(w); p.cL = -s * A - .1 * corre; p.cR = s * A - .1 * corre; p.gL = .08 + Math.max(0, c) * (.75 + .9 * corre) * Math.min(1, A * 2); p.gR = .08 + Math.max(0, -c) * (.75 + .9 * corre) * Math.min(1, A * 2); p.bL = s * A * .8; p.bR = -s * A * .8; p.aL = p.aR = -.2 - 1.25 * corre; p.by = s * .1; p.bx = .03 + .2 * corre; p.tx = -.02 - .14 * corre;
    if (h.posa === 'insegue' && corre > .5) { p.bR = -1.1 + s * .4; p.aR = -.7; p.bL = -.9 - s * .4; p.aL = -.6; }
  } else {
    const r = Math.sin(t * 1.5 + h.s); p.bx = r * .012; p.by = Math.sin(t * .5 + h.s) * .05; p.ty = Math.sin(t * .33 + h.s * 2) * .3;
    switch (h.posa) {
      case 'braccia': p.bL = p.bR = .12; p.aL = p.aR = -.25; p.zL = .62; p.zR = -.62; p.fL = -1.3; p.fR = 1.3; break;
      case 'lavora': { const q = Math.sin(t * 5); p.bL = -.75 + q * .08; p.aL = -.95; p.zL = -.18; p.bR = -.75 - q * .12; p.aR = -.95 + q * .1; p.zR = .18; p.tx = .32; p.bx = .1; p.ty = 0; break; }
      case 'dipinge': p.bR = -1.2 + Math.sin(t * 2.2) * .22; p.aR = -.55 + Math.sin(t * 3.1) * .2; p.bL = -.5; p.aL = -1.4; p.zL = -.25; p.ty = Math.sin(t * .4) * .2; break;
      case 'saluta': p.bR = -2.5; p.zR = .25; p.aR = -.35 + Math.sin(t * 9) * .3; break;
      case 'sgrida': { const q = Math.sin(t * 11); p.bR = -1.35 + q * .14; p.aR = -.5 - q * .2; p.bL = .12; p.aL = -.25; p.zL = .62; p.fL = -1.3; p.tx = .25; p.bx = .12; break; }
      case 'lancia': { const k = Math.min(1, (h.pt || 0) * 1.8); p.bR = -.3 - Math.sin(k * 3.14) * 1.1; p.aR = -.5; p.bx = .2; break; }
      case 'china': p.cL = -1.75; p.gL = 2.15; p.cR = -1.05; p.gR = 1.9; p.bx = .75; p.tx = -.15; p.bR = -.85 + Math.sin(t * 6) * .15; p.aR = -.3; p.bL = -.6; p.aL = -.7; break;
      case 'coccola': p.cL = -1.85; p.gL = 2.2; p.cR = -1.15; p.gR = 2.0; p.bx = .72; p.tx = -.1; p.bR = -.95 + Math.sin(t * 3.4) * .16; p.aR = -.22 + Math.sin(t * 3.4 + .8) * .12; p.zR = .22; p.bL = -.35; p.aL = -1.1; p.ty = 0; break;
      case 'siede': case 'siedecoccola': case 'gioca': case 'legge': p.cL = p.cR = -1.5; p.gL = p.gR = 1.45; p.bx = -.06 + r * .012; libero = false; p.y = (h.sedile ?? .47) + .09 - .92; p.bL = p.bR = -.5; p.aL = p.aR = -.75; p.zL = -.1; p.zR = .1;
        if (h.posa === 'gioca') { const q = Math.sin(t * 13) * .05; p.bL = -.7 + q; p.bR = -.7 - q; p.aL = p.aR = -.85; p.bx = .1; p.ty = 0; } if (h.posa === 'legge') { p.bL = p.bR = -.75; p.aL = p.aR = -1.1; p.zL = -.2; p.zR = .2; p.tx = .32; p.ty = 0; } if (h.posa === 'siedecoccola') { p.bx = .45; p.bR = -.65 + Math.sin(t * 3.4) * .16; p.aR = -.15; p.tx = .2; p.ty = 0; } break;
      case 'steso': libero = false; p.y = -.0; p.bL = p.bR = .02; p.aL = p.aR = -.5; p.bx = r * .02; p.ty = .25; break;
    }
  }
  if (libero) { const q = (a, b) => .43 * Math.cos(a) + .43 * Math.cos(a + b); p.y = Math.max(q(p.cL, p.gL), q(p.cR, p.gR)) - .86; } return p;
}

/* ======================= percorsi ======================= */
export class Nav {
  constructor(w, x0, x1, z0, z1, y, c = .2, r = .21, h0 = .27, h1 = 1.6) {
    Object.assign(this, { w, x0, z0, y, c }); const W = this.W = Math.ceil((x1 - x0) / c), H = this.H = Math.ceil((z1 - z0) / c), n = W * H; this.ok = new Uint8Array(n); this.g = new Float32Array(n); this.da = new Int32Array(n); this.st = new Int32Array(n); this.giro = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * c, z = z0 + (j + .5) * c; this.ok[j * W + i] = w.query(x - r, y + h0, z - r, x + r, y + h1, z + r, s => !s.wire && !s.porta) ? 0 : 1; }
  }
  cella(x, z) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((z - this.z0) / this.c); return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  libera(x, z) { const k = this.cella(x, z); return k >= 0 && !!this.ok[k]; }
  px(k) { return this.x0 + (k % this.W + .5) * this.c; } pz(k) { return this.z0 + ((k / this.W | 0) + .5) * this.c; }
  vicina(x, z, max = 9) { const k = this.cella(x, z); if (k >= 0 && this.ok[k]) return k; let b = -1, bd = 1e9; const I = Math.floor((x - this.x0) / this.c), J = Math.floor((z - this.z0) / this.c); for (let j = J - max; j <= J + max; j++) for (let i = I - max; i <= I + max; i++) { if (i < 0 || j < 0 || i >= this.W || j >= this.H || !this.ok[j * this.W + i]) continue; const d = (i - I) ** 2 + (j - J) ** 2; if (d < bd) { bd = d; b = j * this.W + i; } } return b; }
  dritto(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.c * .5)); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0; if (!this.libera(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
  via(ax, az, bx, bz, raggio = 9) {
    const a = this.vicina(ax, az), b = this.vicina(bx, bz, raggio); if (a < 0 || b < 0) return null; const esatto = this.libera(bx, bz); if (this.dritto(ax, az, bx, bz)) return [[bx, bz]];
    const { W, H, ok, g, da, st } = this, T = ++this.giro, tx = b % W, tz = b / W | 0, F = [], K = [], su = (f, k) => { let i = F.length; F.push(f); K.push(k); while (i) { const p = (i - 1) >> 1; if (F[p] <= F[i]) break; [F[p], F[i]] = [F[i], F[p]]; [K[p], K[i]] = [K[i], K[p]]; i = p; } }, giu = () => { const r = K[0], f = F.pop(), k = K.pop(); if (F.length) { F[0] = f; K[0] = k; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= F.length) break; if (c + 1 < F.length && F[c + 1] < F[c]) c++; if (F[i] <= F[c]) break;[F[c], F[i]] = [F[i], F[c]];[K[c], K[i]] = [K[i], K[c]]; i = c; } } return r; };
    g[a] = 0; st[a] = T; da[a] = -1; su(0, a); let trovato = false;
    while (F.length) { const k = giu(); if (k === b) { trovato = true; break; } const i = k % W, j = k / W | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const x = i + di, z = j + dj; if (x < 0 || z < 0 || x >= W || z >= H) continue; const q = z * W + x; if (!ok[q] || (di && dj && (!ok[j * W + x] || !ok[z * W + i]))) continue; const c = g[k] + (di && dj ? 1.414 : 1); if (st[q] === T && g[q] <= c) continue; st[q] = T; g[q] = c; da[q] = k; su(c + Math.hypot(x - tx, z - tz), q); } }
    if (!trovato) return null; const L = []; for (let k = b; k !== -1; k = da[k]) L.push([this.px(k), this.pz(k)]); L.reverse(); if (esatto) L[L.length - 1] = [bx, bz];
    const R = []; let p = [ax, az], i = 0; while (i < L.length - 1) { let j = L.length - 1; while (j > i + 1 && !this.dritto(...p, ...L[j])) j--; if (j === i) j++; R.push(L[j]); p = L[j]; i = j; } if (!R.length) R.push(L[L.length - 1]); return R;
  }
}

/* ======================= chi sono ======================= */
const P = ['#f0c9a4', '#e2b088', '#c98f66', '#8d5f43', '#f4d4b8'];
const ASPETTI = {
  casa: { pelle: P[0], capelli: '#5a3b28', taglio: 'coda', donna: 1, sopra: '#d9a441', sotto: '#3e5f8a', scarpe: '#f2ece0', sciarpa: '#b3453a', alto: .98 },
  pesce: { pelle: P[1], capelli: '#3a322c', taglio: 'corti', baffi: 1, sopra: '#e9eef0', sotto: '#33424e', scarpe: '#2f4a3c', grembiule: '#3f7f8f', cappello: { tipo: 'berretto', c: '#2c4a5c' }, largo: 1.16, pancia: .05, alto: 1.03 },
  bar: { pelle: P[2], capelli: '#1f1a18', taglio: 'corti', barba: 1, sopra: '#f2ece0', sotto: '#2b2a2c', scarpe: '#1d1a18', grembiule: '#7a2f28', corti: 1, alto: 1.02 },
  forno: { pelle: P[0], capelli: '#b0683a', taglio: 'chignon', donna: 1, sopra: '#fbf6ea', sotto: '#a9773f', gonna: .55, scarpe: '#5d4030', grembiule: '#f2e3c2', cappello: { tipo: 'panettiere', c: '#fffaf0' }, largo: 1.08, alto: .95 },
  fiori: { pelle: P[3], capelli: '#231a17', taglio: 'ricci', donna: 1, sopra: '#b07ad0', sotto: '#4a5a3c', scarpe: '#7a4a32', grembiule: '#4d8448', corti: 1, alto: .97 },
  pina: { pelle: P[4], capelli: '#dcd8d2', taglio: 'chignon', donna: 1, occhiali: 1, sopra: '#a55a78', sotto: '#5c4a6a', gonna: .6, scarpe: '#6b4a3a', largo: 1.1, alto: .9 },
  pittore: { pelle: P[1], capelli: '#8a8580', taglio: 'lunghi', barba: 1, sopra: '#4a6a92', sotto: '#d8cdb4', scarpe: '#5d4030', cappello: { tipo: 'berretto', c: '#b3261e' }, alto: 1.04 },
  pixel: { pelle: P[4], capelli: '#2f8f88', taglio: 'corti', occhiali: 1, sopra: '#2b2d3a', sotto: '#4a4f63', scarpe: '#d0407a', alto: 1 },
  p1: { pelle: P[0], capelli: '#2c211b', taglio: 'corti', sopra: '#35536b', sotto: '#8a7a62', scarpe: '#3a2a20', alto: 1.05 }, p2: { pelle: P[2], capelli: '#3b2418', taglio: 'lunghi', donna: 1, sopra: '#c8503c', sotto: '#2f3a4a', scarpe: '#e9dcc0', alto: .97 },
  p3: { pelle: P[3], capelli: '#1c1614', taglio: 'corti', sopra: '#e0a53c', sotto: '#3a3a40', scarpe: '#f2ece0', corti: 1, alto: 1.06 }, p4: { pelle: P[4], capelli: '#cfcac2', taglio: 'calvo', baffi: 1, occhiali: 1, sopra: '#6b7a52', sotto: '#5c4f42', scarpe: '#33261e', cappello: { tipo: 'tesa', c: '#5a4a3a' }, pancia: .04, alto: .98 },
  p5: { pelle: P[1], capelli: '#d3a24e', taglio: 'coda', donna: 1, sopra: '#2f8f7f', sotto: '#e6d9be', gonna: .5, scarpe: '#a8422f', alto: .96 }, p6: { pelle: P[0], capelli: '#7a4a2c', taglio: 'ricci', sopra: '#8c5a78', sotto: '#35425a', scarpe: '#2b2a2c', sciarpa: '#e0a53c', alto: 1.01 }, legge: { pelle: P[2], capelli: '#4a4038', taglio: 'corti', barba: 1, occhiali: 1, sopra: '#7a8f9c', sotto: '#4f4638', scarpe: '#5d4030', alto: 1.02 }
};
// mete della passeggiata lungo la strada e nel parco
const METE = [[-25, 6.6], [-19.5, 7.2], [-14.6, 6], [-9.5, 9.6], [-4, 6.4], [-1, 6.2], [3.6, 9.2], [0, 10.7], [-3.4, 10.7], [3.6, 10.7], [9, 7], [14.2, 7], [17.4, 6.2], [20.6, 7.1], [20.3, 10.6], [14, 10.7], [-17, 10.7], [-20.6, 10.7], [25, 8], [29.5, 7.5], [33, 9.9], [39, 5]];
const VETRINE = [[-4, 6.1, 3.14, 'Un cacciavite a stella. Ecco cosa mi manca.'], [-3.4, 10.9, 0, 'Questo l\u2019ho già letto.'], [20.3, 10.9, 0, 'Il vinile suona meglio, non c\u2019è niente da fare.'], [-19.5, 6.3, 3.14, 'Stasera tagliatelle.'], [3.6, 10.9, 0, 'Che profumo di pane.'], [-20.6, 10.9, 0, 'Devo farmi accorciare i pantaloni.']];
const DOLCI = ['Ma che bel micio!', 'Ps ps ps! Vieni qui!', 'Ciao, palla di pelo.', 'Guarda che musetto!', 'E tu di chi sei?'];

export class Umani {
  constructor(scene, M, ev) {
    this.scene = scene; this.M = M; this.w = M.solids; this.ev = ev; this.list = []; this.t = 0; this.cibi = []; this.mem = () => 0; this.nome = () => 'Micio';
    this.nS = new Nav(this.w, -26.4, 43.8, 1.9, 15.1, 0); this.nC = new Nav(this.w, -7.3, 5.7, -4.7, 4.7, 2 * FH, .15, .2);
    const u = (id, tipo, nome, x, y, z, yaw, o = {}) => { const c = corpo(ASPETTI[id]); scene.add(c.gr); const h = { id, tipo, nome, x, y, z, yaw, v: 0, vel: 1.25, fase: rnd(0, 6), s: rnd(0, 9), coda: [], int: null, posa: 'fermo', cur: Z(), cool: 0, pt: 0, c, voce: ASPETTI[id].donna ? 'donna' : 'uomo', nav: this.nS, on: true, ...o }; c.m.name = 'umano-' + id; this.list.push(h); return h; };
    this.pesce = u('pesce', 'negozio', 'Il pescivendolo', 13.9, .11, 2.55, 0, { posti: [[13.5, 2.5, 0, 'lavora'], [13.9, 2.5, 0, 'braccia'], [15.1, 5.9, -1.2, 'braccia'], [13.5, 2.5, 3.14, 'lavora']], frasi: ['Pesce fresco! Freschissimo!', 'Alici, sgombri, orate!', 'E tu che guardi?'], vel: 1.3 });
    u('bar', 'negozio', 'Il barista', 3.5, .11, 2.5, 0, { posti: [[3.6, 2.5, 0, 'lavora'], [4.4, 2.5, 0, 'braccia'], [3, 2.5, 3.14, 'lavora']], da: 'latte', dice: 'Un goccio di latte, offre la casa.', frasi: ['Un caffè al banco!', 'Arriva, arriva.'] });
    u('forno', 'negozio', 'La fornaia', 3.4, .11, 14.4, 3.14, { posti: [[3.5, 14.4, 3.14, 'lavora'], [3.1, 10.7, 3.14, 'braccia'], [3.2, 14.4, 3.14, 'braccia']], da: 'focaccia', dice: 'Tieni, un pezzo di focaccia. Non dirlo a nessuno.', frasi: ['Pane appena sfornato!', 'Chi vuole la focaccia?'] });
    u('fiori', 'negozio', 'La fioraia', 20.6, .11, 2.4, 0, { posti: [[20.9, 2.35, 0, 'lavora'], [21.2, 5.9, -.3, 'braccia'], [20.5, 3.6, .4, 'china']], frasi: ['Crisantemi, ciclamini, due euro!', 'Attento ai vasi, micio.'] });
    const fisso = (id, nome, x, y, z, yaw, po, o) => u(id, 'fisso', nome, x, y, z, yaw, { fissa: po, posa: po, nav: null, ...o });
    fisso('pina', 'Nonna Pina', 16.06, 2 * FH, 1.9, -Math.PI / 2, 'siede', { sedile: .47, apt: 'pina', da: 'biscotto', dice: 'Uno per te, uno per me.', frasi: ['Ai miei tempi i gatti salutavano.', 'Duchessa, lascia stare il gomitolo.'], rotto: ['La mia porcellana!', 'Quella era della bisnonna!', 'Disgraziato!'] });
    fisso('pittore', 'Il pittore', -2.3, 3 * FH, 14.8, -Math.PI / 2, 'dipinge', { apt: 'pittore', frasi: ['Manca qualcosa. Forse un gatto.', 'Fermo così! Perfetto.'], rotto: ['Il blu! Il mio blu!', 'Arte concettuale. La tengo.'] });
    fisso('pixel', 'Il videogiocatore', 12.72, FH, 17.2, -Math.PI / 2, 'gioca', { sedile: .52, apt: 'pixel', frasi: ['Ancora una partita e smetto.', 'Giù dalla tastiera, dai.'], rotto: ['Era in edizione limitata!', 'Lag nella vita reale.'] });
    fisso('legge', 'Il signore sulla panchina', 31.8, .03, 7.2, Math.PI / 2, 'legge', { sedile: .46, da: 'prosciutto', dice: 'Metà panino a te. Sei d\u2019accordo?', frasi: ['Che pace.', 'Oggi niente pioggia, dicono.'] });
    [['p1', 'Il signore in giacca', 1.35], ['p2', 'La ragazza in rosso', 1.25], ['p3', 'Il ragazzo in giallo', 1.5], ['p4', 'Il signor Aldo', .85], ['p5', 'La signora con la gonna', 1.1], ['p6', 'Il ragazzo riccio', 1.3]].forEach(([id, nome, vel], i) => { const m = METE[(i * 4 + 2) % METE.length]; u(id, 'passante', nome, m[0], .05, m[1], 0, { vel, gentile: id !== 'p1', da: id === 'p5' ? 'prosciutto' : id === 'p4' ? 'biscotto' : null, dice: id === 'p5' ? 'Un po\u2019 di prosciutto? Tanto è per la pasta al forno.' : 'Ho un biscotto in tasca. È tuo.', frasi: id === 'p1' ? ['Etciù! Un gatto!', 'Sono allergico, via via.'] : DOLCI }); });
    // l'umano di casa
    this.casa = u('casa', 'casa', 'La tua umana', -6.7, 2 * FH, .47, Math.PI / 2, { nav: this.nC, vel: 1.15, on: false, fuori: 95, frasi: ['Amore della mamma!', 'Ciao, peste.'] }); this.posta();
    this.scale = this.list.length;
  }
  // porta di casa: un'anta che gira sul cardine
  posta() { const g = this.porta = new THREE.Group(), m = (c, r = .6) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), b = (w, h, d, x, y, z, c, r) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c, r)); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); }; b(.05, 2.17, .9, 0, 1.09, .45, '#6b4630'); for (const y of [.6, 1.55]) b(.066, .72, .62, 0, y, .45, '#7d5540'); b(.11, .03, .1, 0, 1.02, .8, '#d8b35a', .3); g.position.set(-5.79, 2 * FH + .005, .02); this.ap = 0; this.scene.add(g); }

  /* ---- incarichi: {a:[x,z], yaw, guarda, posa, t, dice, su:[x,z], inizio, durante, fine} ---- */
  interrompi(h, k) { if (h.int?.forte && !k.forte) return false; h.int = k; h.via = null; return true; }
  dice(h, t, s = 2.6) { h.parla = t; h.pt2 = s; if (t) this.ev('dice', h, t); }
  prossimo(h) {
    if (h.tipo === 'fisso') return { posa: h.fissa, t: rnd(8, 16), yaw: h.yaw, fine: () => this.chiacchiera(h) };
    if (h.tipo === 'negozio') { h.n = ((h.n ?? -1) + 1 + (Math.random() < .3 ? 1 : 0)) % h.posti.length; if (h === this.pesce && this.mem('pesce') <= -2) h.n = h.n % 2 + 1; /* chi è stato derubato non volta le spalle */ const p = h.posti[h.n]; return { a: [p[0], p[1]], yaw: p[2], posa: p[3], t: rnd(9, 18), inizio: () => Math.random() < .5 && this.chiacchiera(h) }; }
    if (h.tipo === 'passante') { if (Math.random() < .3) { const v = caso(VETRINE); return { a: [v[0] + rnd(-.5, .5), v[1]], yaw: v[2], posa: 'braccia', t: rnd(4, 8), inizio: () => Math.random() < .6 && this.dice(h, v[3]) }; } const m = caso(METE); return { a: [m[0] + rnd(-.8, .8), m[1] + rnd(-.4, .4)], t: rnd(1, 4) }; }
    return { t: 1 };
  }
  chiacchiera(h) { if (!this.cat || h.int || Math.hypot(h.x - this.cat.x, h.z - this.cat.z) > 8 || Math.abs(h.y - this.cat.y) > 2) return; if (h.tipo !== 'passante') this.dice(h, this.frase(h)); }
  // chi si ricorda del gatto lo dice
  frase(h) {
    const m = this.mem(h.id), n = this.nome(); if (!m || Math.random() < .35) return caso(h.frasi);
    if (h === this.pesce && m < 0) return caso(['Ti tengo d\u2019occhio, ladro.', 'Giù le zampe dal banco.', 'Li ho contati, i pesci. Uno per uno.']); if (m < 0) return caso(['Ah. Di nuovo tu.', 'Oggi fai il bravo, sì?']);
    return m > 1 ? caso([n + '! Il mio preferito.', 'Buongiorno, ' + n + '.', 'Ti stavo aspettando, ' + n + '.']) : caso(['Ehi, io ti conosco!', 'Di nuovo qui, micio?']);
  }
  // un boccone tenuto da parte per chi è diventato di casa
  offri(h, t) { return this.interrompi(h, { guarda: !h.fissa, yaw: h.fissa ? h.yaw : undefined, posa: h.fissa ? 'siedecoccola' : 'lancia', t: 1.7, dice: t, durante: () => { if (!h.int.l && h.int.tt > .45) { h.int.l = 1; this.getta(h); } } }); }

  passo(h, dt) {
    const c = this.cat; let k = h.int || h.coda[0]; if (!k) { k = this.prossimo(h); h.coda.push(k); } let want = 0;
    if (k.a && !k.arr) {
      if (!h.via) { h.via = h.nav?.via(h.x, h.z, ...k.a); if (!h.via) { k.arr = true; if (k.senza) k.senza(); } }
      if (h.via) { const p = h.via[0], dx = p[0] - h.x, dz = p[1] - h.z, d = Math.hypot(dx, dz); if (d < .12 || (h.via.length > 1 && d < .22)) { h.via.shift(); if (!h.via.length) { h.via = null; k.arr = true; } } else { want = k.vel || h.vel; const t = Math.atan2(dx, dz), q = ang(h.yaw, t); h.yaw += q * Math.min(1, dt * 8); const v = h.v * Math.max(.15, Math.cos(Math.min(1.5, Math.abs(q)))); h.x += dx / d * Math.min(d, v * dt); h.z += dz / d * Math.min(d, v * dt); } h.posa = k.corsa ? 'insegue' : 'fermo'; }
    } else {
      if (!k.i) { k.i = 1; k.tt = 0; h.pt = 0; h.posa = k.posa || 'fermo'; if (k.dice) this.dice(h, k.dice); k.inizio?.(); } k.tt += dt; if (k.su) { const q = Math.min(1, dt * 5); h.x += (k.su[0] - h.x) * q; h.z += (k.su[1] - h.z) * q; }
      const y = k.guarda ? Math.atan2(c.x - h.x, c.z - h.z) : k.yaw; if (y !== undefined) h.yaw += ang(h.yaw, y) * Math.min(1, dt * 6); k.durante?.(dt, h); if (k.tt > (k.t || 1)) { if (h.int === k) h.int = null; else if (h.coda[0] === k) h.coda.shift(); h.via = null; h.posa = h.fissa || 'fermo'; k.fine?.(); if (h.int !== k && h.coda[0]) { const z = h.coda[0]; if (z.a && !z.i) z.arr = false; else if (z.a) { z.arr = false; z.i = 0; } } }
    }
    h.v += (want - h.v) * Math.min(1, dt * (want > 3 ? 4 : 7)); const g = h.nav === this.nS ? this.w.ground(h.x, h.y + .45, h.z, .08, 1.2, s => s.wire || s.porta || s.y1 > h.y + .4) : null; if (g && g.y > -50) h.y += (g.y - h.y) * Math.min(1, dt * 12);
  }

  /* ---- il pescivendolo ---- */
  furto(cat, acquattato) {
    const h = this.pesce, d = Math.hypot(cat.x - h.x, cat.z - h.z), a = Math.abs(ang(h.yaw, Math.atan2(cat.x - h.x, cat.z - h.z))); const sosp = Math.max(0, -this.mem('pesce')); if (acquattato && a > 1.3 + sosp * .25 && d > .9) { this.ev('inosservato', h); return; }
    h.caccia = { t: 0, alto: 0, rip: 0 }; this.interrompi(h, { forte: true, guarda: true, posa: 'sgrida', t: .75, dice: 'Al ladro! Ridammi quel pesce!', fine: () => this.insegui(h) }); this.ev('caccia', h);
  }
  insegui(h) { const c = this.cat; h.int = { forte: true, a: [c.x, c.z], vel: 4.7 + Math.max(0, -this.mem('pesce')) * .07, corsa: true, t: .05, fine: () => h.caccia && this.insegui(h) }; h.via = null; }
  caccia(h, dt) {
    const c = this.cat, k = h.caccia, d = Math.hypot(c.x - h.x, c.z - h.z); k.t += dt; if (k.fine) return; if (c.y > h.y + 1.05 || !h.nav.libera(c.x, c.z)) k.alto += dt; else k.alto = Math.max(0, k.alto - dt * 2);
    if (d < .62 && Math.abs(c.y - h.y) < .95 && k.t > .8) { k.fine = true; h.caccia = null; h.v = 0; this.interrompi(h, { forte: true, guarda: true, posa: 'coccola', t: 1.2, dice: caso(['Preso! Questo torna sul ghiaccio.', 'Qua la sardina, delinquente.']) }); h.via = null; this.ev('preso', h); return; }
    if (k.alto > 3 + Math.max(0, -this.mem('pesce')) || d > 16 || k.t > 26) { h.caccia = null; h.int = null; this.interrompi(h, { guarda: true, posa: 'sgrida', t: 2, dice: caso(['Tanto torni, eh?', 'Scendi, se hai coraggio!', 'Mi costi più tu del ghiaccio.']) }); this.ev('fuga', h); return; }
    if (h.int?.corsa && (k.rip -= dt) < 0) { k.rip = .3; const v = h.nav.via(h.x, h.z, c.x, c.z, 14); if (v) { h.via = v; h.int.arr = false; } }
  }

  /* ---- l'umana di casa: entra, riordina, riempie la ciotola, cucina, si siede, dorme, esce ---- */
  rientra() {
    const h = this.casa, y = 2 * FH; Object.assign(h, { on: true, x: -6.72, z: .47, y, yaw: Math.PI / 2, v: 0, coda: [], int: null, via: null, posa: 'fermo', dentro: true, parla: null }); this.ev('chiavi', h); const q = h.coda, D = this.danni(), G = D.length;
    q.push({ t: 1.1, yaw: Math.PI / 2, inizio: () => { this.apri = true; this.ev('porta', h); } }, { a: [-4.9, .75], t: 1.6, guarda: true, posa: 'saluta', dice: caso(['Sono a casa! Dov\u2019è il mio micio?', this.nome() + ', sono tornata!']), fine: () => { this.apri = false; this.ev('porta', h); this.ev('tornata', h); } });
    if (G) { q.push({ t: 2.2, guarda: true, posa: G > 2 ? 'sgrida' : 'braccia', dice: G > 6 ? 'Sono passati i ladri?!' : G > 2 ? 'Chi è stato? Non guardarmi così.' : 'Ah. Abbiamo ridecorato.', inizio: () => this.ev('sgridata', h) }); for (const o of D.slice(0, 5)) q.push({ a: [o.home.x + .35, o.home.z + .35], t: 1.5, posa: 'china', fine: () => this.ev('riordina', h, o) }); q.push({ t: .2, fine: () => this.ev('riordinaTutto', h) }); }
    q.push({ a: [2.55, 3.55], yaw: -.6, posa: 'china', t: 2.4, inizio: () => { const m = this.mem('casa'); this.dice(h, m >= 2 ? 'Doppia scatoletta, te la sei meritata.' : m <= -2 ? 'Dopo quello che hai combinato, solo croccantini.' : 'Ecco la scatoletta buona.'); }, fine: () => this.mem('casa') > -2 && this.ev('scatoletta', h) }, { a: [4.72, 3.5], yaw: Math.PI / 2, posa: 'lavora', t: 11, dice: 'E adesso qualcosa per me.' });
    this.ora > 21.5 || this.ora < 5 ? q.push(this.letto()) : q.push(this.divano());
    q.push({ a: [-4.9, .75], t: 1.8, guarda: true, posa: 'saluta', dice: 'Torno presto. Non distruggere niente.', fine: () => { this.apri = true; this.ev('porta', h); } }, { a: [-5.25, .47], t: .6, yaw: -Math.PI / 2 }, { a: [-6.75, .47], t: .9, yaw: -Math.PI / 2, fine: () => { this.apri = false; h.on = false; h.dentro = false; h.fuori = rnd(130, 190); this.ev('uscita', h); } });
  }
  divano() { const h = this.casa; return { a: [-2.5, 1.2], yaw: 0, posa: 'siede', t: 48, su: [-2.5, .36], dice: 'Cinque minuti di divano.', inizio: () => h.sedile = .52 }; }
  letto() { const h = this.casa; return { a: [-3.75, -2.2], yaw: 0, posa: 'steso', t: 60, su: [-2.95, -2.8], dice: 'Buonanotte, micio.', inizio: () => h.steso = 1, fine: () => { h.steso = 0; } }; }
  danni() { return this.og ? this.og.list.filter(o => (o.broken || o.fallen) && !o.preso && o.home.x > -6 && o.home.x < 6 && o.home.z > -5 && o.home.z < 5 && o.home.y > 2 * FH - .1 && o.home.y < 3 * FH) : []; }

  /* ---- cose che fa il gatto ---- */
  nellaStanza(r, p = this.cat) { return this.list.filter(h => h.on && Math.hypot(h.x - p.x, h.z - p.z) < r && Math.abs(h.y - p.y) < 1.6); }
  rumore(tipo, p) { for (const h of this.list) { if (!h.on || h.caccia || h.steso || (h.cr || 0) > 0 || Math.abs(h.y - p.y) > 2.2 || Math.hypot(h.x - p.x, h.z - p.z) > 9 || !(h.tipo === 'casa' || h.rotto || (h.tipo === 'negozio' && Math.hypot(h.x - p.x, h.z - p.z) < 5))) continue; h.cr = 5; const t = tipo === 'graffi' ? caso(['Il divano no!', 'C\u2019è il tiragraffi!', 'Giù le unghie!']) : h.rotto ? caso(h.rotto) : h.tipo === 'casa' ? caso(['Ehi! Ti ho visto.', 'No. No. NO.', 'Anche quello?!', 'Era un regalo di mia zia.']) : 'Ehi! Chi paga?'; const sed = h.fissa || h.posa === 'siede'; this.interrompi(h, { guarda: !sed, yaw: sed ? h.yaw : undefined, posa: h.posa === 'siede' || h.fissa === 'siede' ? 'siede' : h.fissa === 'gioca' ? 'gioca' : 'sgrida', t: 2, dice: t }); this.ev('sgridata', h); } }
  // miagolio, pancia all'aria o fusa: chi può dà qualcosa da mangiare
  chiede(r = 3.6) {
    const c = this.cat, L = this.nellaStanza(r).filter(h => !h.caccia && !h.steso && (h.cd || 0) <= 0).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z)); const h = L.find(h => h.da) || L.find(h => h.tipo === 'casa'); if (!h) { const q = L[0]; if (q && q.frasi && !q.int) this.dice(q, q === this.pesce ? 'Il pesce si compra, non si miagola.' : this.frase(q)); return !!q; }
    h.cd = this.mem(h.id) >= 2 ? 20 : 38; if (h.tipo === 'casa') { if (this.mem('casa') <= -2) { this.interrompi(h, { guarda: true, posa: 'braccia', t: 2, dice: 'No. Prima parliamo di quei cocci.' }); return true; } this.interrompi(h, { a: [2.55, 3.55], yaw: -.6, posa: 'china', t: 2.2, dice: 'Ho capito, ho capito. Hai fame.', fine: () => this.ev('scatoletta', h) }); return true; }
    this.offri(h, h.dice); return true;
  }
  getta(h) { const c = this.cat, d = Math.hypot(c.x - h.x, c.z - h.z) || 1, f = { latte: ['#fbfaf4', 'il latte'], focaccia: ['#d9a04c', 'la focaccia'], biscotto: ['#b9804a', 'il biscotto'], prosciutto: ['#e58f86', 'il prosciutto'] }[h.da]; const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: f[0], roughness: .7 }); if (h.da === 'latte') { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .06, .03, 20), new THREE.MeshStandardMaterial({ color: '#5c94b8', roughness: .3 })), l = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .004, 20), m); p.position.y = .015; l.position.y = .031; g.add(p, l); } else { const a = new THREE.Mesh(h.da === 'prosciutto' ? new THREE.BoxGeometry(.13, .012, .07) : h.da === 'biscotto' ? new THREE.CylinderGeometry(.045, .045, .018, 16) : new THREE.BoxGeometry(.11, .035, .08), m); a.position.y = .012; a.castShadow = true; g.add(a); }
    const k = Math.min(1, Math.max(0, d - .42) / d); let x = h.x + (c.x - h.x) * k, z = h.z + (c.z - h.z) * k; if (this.w.query(x - .05, c.y + .05, z - .05, x + .05, c.y + .3, z + .05, s => !s.wire)) { x = c.x; z = c.z; } const y = this.w.ground(x, c.y + .2, z, .03, 1.2).y; this.scene.add(g); this.cibi.push({ g, nome: f[1], tipo: h.da, x, y: y > -50 ? y : c.y, z, da: [h.x, h.y + .9, h.z], t: 0, vita: 50 }); }
  togli(k) { this.scene.remove(k.g); k.g.traverse(o => o.isMesh && (o.geometry.dispose(), o.material.dispose())); this.cibi = this.cibi.filter(x => x !== k); }
  coccole(h) { const sd = h.posa === 'siede' || h.fissa === 'siede' || h.fissa === 'legge' || h.fissa === 'gioca'; if (h.int?.attesa) h.int = null; h.attesa = 0; this.interrompi(h, { forte: true, guarda: !sd && !h.steso, yaw: sd ? h.yaw : undefined, posa: h.steso ? 'steso' : sd ? 'siedecoccola' : 'coccola', t: 3.6, dice: h.tipo === 'casa' ? caso(['Chi è il più bello? Tu.', 'Fai le fusa? Fai le fusa.']) : h.id === 'p1' ? 'Etciù! Va bene, una sola.' : caso(['Ma quanto sei morbido!', 'Guarda che musetto.', 'Ti porterei a casa.']), durante: dt => { if (sd || h.steso) return; const c = this.cat, dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz) || 1, e = d - .68; if (Math.abs(e) > .04) { const nx = h.x - dx / d * e * Math.min(1, dt * 5), nz = h.z - dz / d * e * Math.min(1, dt * 5); if (!h.nav || h.nav.libera(nx, nz)) { h.x = nx; h.z = nz; } } } }); h.cool = 35; }
  soffiata() { let n = 0; for (const h of this.nellaStanza(3)) { if (h.caccia || h.steso || h.fissa) continue; n++; h.cool = 50; this.interrompi(h, { guarda: true, posa: 'braccia', t: 1.8, dice: caso(['Ehi, calma!', 'Che caratterino.', 'Ok, ok, non ti tocco.']) }); } return n; }

  update(dt, cat, info) {
    this.cat = cat; this.t += dt; this.ora = info.ora; const H = this.casa; if (!H.on && info.gioco) { H.fuori -= dt; if (H.fuori < 0) this.rientra(); }
    this.ap += ((this.apri ? 1 : 0) - this.ap) * Math.min(1, dt * 5); this.porta.rotation.y = this.ap * 1.45; this.porta.visible = Math.abs(cat.x) < 20 && Math.abs(cat.y - 2 * FH) < 7;
    for (const h of this.list) {
      h.cool -= dt; h.cd = (h.cd || 0) - dt; h.cr = (h.cr || 0) - dt; h.pt += dt; if (h.parla && (h.pt2 -= dt) < 0) h.parla = null; if (!h.on) { h.c.gr.visible = false; continue; }
      const d = Math.hypot(h.x - cat.x, h.z - cat.z), dy = Math.abs(h.y - cat.y); h.d = d + dy; if (h.caccia) this.caccia(h, dt);
      // i passanti gentili si fermano, si chinano e aspettano
      if (h.tipo === 'passante' && !h.int && h.cool < 0 && d < 2.3 && dy < .7 && info.speed < 3.2) { h.cool = 30; if (h.gentile) { if (Math.random() < .75) this.interrompi(h, { guarda: true, posa: 'coccola', t: 7, attesa: true, dice: this.frase(h) }); } else this.interrompi(h, { guarda: true, posa: 'braccia', t: 1.6, dice: caso(h.frasi) }); }
      // dopo qualche furto il pescivendolo tiene d'occhio chi si avvicina senza acquattarsi
      if (h === this.pesce && !h.int && info.gioco && !info.acquatta && this.mem('pesce') <= -2 && d < 3.6 && dy < 1.4 && (h.occhio = (h.occhio || 0) - dt) < 0) { h.occhio = 11; this.interrompi(h, { guarda: true, posa: 'braccia', t: 3.5, dice: caso(['Ti vedo, sai?', 'Alla larga dal banco, tu.', 'Oggi no, caro mio.']) }); this.ev('occhio', h); }
      this.passo(h, dt); h.fase += dt * h.v * 6.2832 / (3.36 * (h.c.gr.scale.x) * Math.sin(Math.min(.24 + h.v * .17, .8)) + .001);
      const vis = h.d < 46 && (!info.frusto || d < 3 || info.frusto.intersectsSphere(_s.set(_v.set(h.x, h.y + .9, h.z), 1.3))) && !(h.nav !== this.nS && h.tipo !== 'passante' && dy > 7); h.c.gr.visible = vis; if (!vis) continue; h.c.m.castShadow = h.d < 20;
      const p = posa(h, this.t), c = h.cur, k = 1 - Math.exp(-dt * (h.v > .12 ? 18 : 8)), b = h.c.ossa; for (const n in p) c[n] += (p[n] - c[n]) * k;
      // guarda il gatto, se è davanti
      let gy = 0, gx = 0; if (h.d < 5 && h.v < 2 && !h.steso && h.posa !== 'gioca' && h.posa !== 'legge') { const a = ang(h.yaw, Math.atan2(cat.x - h.x, cat.z - h.z)); if (Math.abs(a) < 1.5) { gy = Math.max(-1, Math.min(1, a)); gx = Math.atan2(h.y + 1.55 + c.y - cat.y - .25, Math.max(.4, d)) * .75; } } h.gy = (h.gy || 0) + (gy - (h.gy || 0)) * Math.min(1, dt * 5); h.gx = (h.gx || 0) + (gx - (h.gx || 0)) * Math.min(1, dt * 5); const at = Math.min(1, Math.abs(h.gx) * 3 + Math.abs(h.gy));
      b.radice.position.y = .92 + c.y; b.busto.rotation.set(c.bx, c.by + h.gy * .25, 0); b.testa.rotation.set(c.tx * (1 - at * .7) + Math.max(-.6, Math.min(.75, h.gx - c.bx * at)), c.ty * (1 - at) + h.gy * .75, 0); b.cosciaL.rotation.x = c.cL; b.cosciaR.rotation.x = c.cR; b.gambaL.rotation.x = c.gL; b.gambaR.rotation.x = c.gR; b.braccioL.rotation.set(c.bL, 0, c.zL); b.braccioR.rotation.set(c.bR, 0, c.zR); b.avambrL.rotation.set(c.aL, 0, c.fL); b.avambrR.rotation.set(c.aR, 0, c.fR);
      const g = h.c.gr; h.st = (h.st || 0) + ((h.steso ? 1 : 0) - (h.st || 0)) * Math.min(1, dt * 4); g.position.set(h.x, h.y + h.st * .66, h.z); g.rotation.set(-h.st * Math.PI / 2, h.yaw, 0, 'YXZ');
    }
    for (const k of [...this.cibi]) { k.t += dt; const q = Math.min(1, k.t / .55), y = k.da[1] + (k.y - k.da[1]) * q + Math.sin(q * Math.PI) * .25; k.g.position.set(k.da[0] + (k.x - k.da[0]) * q, k.tipo === 'latte' ? k.y + (1 - q) * .5 : y, k.da[2] + (k.z - k.da[2]) * q); if (k.t > k.vita) this.togli(k); }
  }
  azzera() { const h = this.pesce; if (h.caccia) { h.caccia = null; h.int = null; h.via = null; } for (const k of [...this.cibi]) this.togli(k); }
  ostacoli() { return this.list.filter(h => h.on && h.c.gr.visible && h.d < 2.5 && !h.steso && h.posa !== 'siede' && !h.fissa); }
}
const _v = new THREE.Vector3(), _s = new THREE.Sphere();
