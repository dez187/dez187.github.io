// Oggetti che si spingono, rotolano, cadono e si rompono. Più schegge, polvere e impronte.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); const q = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const C = (r, rt, h, y, c, s = 16) => col(new THREE.CylinderGeometry(rt, r, h, s).translate(0, y + h / 2, 0), c);
const B = (w, h, d, x, y, z, c) => col(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
const S = (r, x, y, z, c, s = 14) => col(new THREE.SphereGeometry(r, s, s * .7 | 0).translate(x, y, z), c);
const L = (pts, c) => col(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 20), c);

// r: mezzo lato, h: altezza, m: peso, rompe: suono alla rottura, eur: danno in euro
const TIPI = {
  vaso: { r: .07, h: .24, m: 1, rompe: 'ceramica', eur: 35, c: '#c8684a', f: c => [L([[0, 0], [.05, 0], [.08, .07], [.07, .14], [.035, .19], [.05, .24], [.04, .24], [.025, .19], [0, .18]], c), ...[0, 1, 2].map(i => S(.03, Math.sin(i * 2.1) * .035, .31 + i * .02, Math.cos(i * 2.1) * .035, ['#e0a53c', '#e0483a', '#f2ece0'][i])), C(.004, .004, .1, .22, '#4d8448', 5)] },
  bicchiere: { r: .035, h: .12, m: .4, rompe: 'vetro', eur: 4, c: '#a9dbe4', f: c => [L([[0, 0], [.028, 0], [.036, .12], [.032, .12], [.025, .01], [0, .01]], c)] },
  tazza: { r: .045, h: .09, m: .5, rompe: 'ceramica', eur: 8, c: '#f2ece0', f: c => [L([[0, 0], [.035, 0], [.045, .09], [.038, .09], [.03, .012], [0, .012]], c), col(new THREE.TorusGeometry(.024, .006, 6, 14).translate(.055, .045, 0), c)] },
  piatto: { r: .09, h: .03, m: .5, rompe: 'ceramica', eur: 9, c: '#f2ece0', f: c => [L([[0, 0], [.05, 0], [.1, .022], [.1, .028], [.05, .008], [0, .008]], c)] },
  porcellana: { r: .05, h: .16, m: .5, rompe: 'ceramica', eur: 60, c: '#7fa8c9', f: c => [C(.045, .04, .02, 0, '#f2ece0'), S(.04, 0, .06, 0, c), S(.03, 0, .12, .01, '#f2ece0'), C(.012, .001, .03, .14, c), S(.014, 0, .12, .04, '#e0a53c', 8)] },
  teiera: { r: .08, h: .16, m: 1, rompe: 'ceramica', eur: 42, c: '#e8b7bd', f: c => [S(.075, 0, .075, 0, c), S(.016, 0, .158, 0, '#d8b35a'), col(new THREE.TorusGeometry(.04, .009, 6, 14).translate(.085, .08, 0), c), col(new THREE.CylinderGeometry(.01, .018, .1, 8).rotateZ(.9).translate(-.095, .095, 0), c)] },
  barattolo: { r: .05, h: .14, m: .8, rompe: 'vetro', eur: 6, c: '#c8503c', f: c => [C(.045, .045, .11, 0, c), C(.047, .047, .028, .112, '#d8c08a')] },
  bottiglia: { r: .038, h: .28, m: .9, rompe: 'vetro', eur: 14, c: '#3f6b46', f: c => [L([[0, 0], [.038, 0], [.038, .17], [.013, .22], [.013, .28], [0, .28]], c), C(.039, .039, .07, .06, '#f2ece0')] },
  cornice: { r: .07, h: .2, m: .5, rompe: 'vetro', eur: 18, c: '#5d4030', f: c => [B(.15, .19, .02, 0, 0, 0, c), B(.12, .15, .004, 0, .02, .011, '#cfe0dc'), S(.022, 0, .105, .012, '#d9a06a', 8), B(.06, .05, .004, 0, .03, .013, '#c8503c')] },
  libro: { r: .1, h: .04, m: .8, suono: 'carta', eur: 0, c: '#3e5f8a', f: c => [B(.16, .035, .21, 0, 0, 0, c), B(.15, .025, .205, .008, .005, .003, '#f4ecd8')] },
  soprammobile: { r: .05, h: .15, m: .6, rompe: 'ceramica', eur: 27, c: '#e0a53c', f: c => [C(.045, .045, .015, 0, '#5d4030'), S(.045, 0, .06, 0, c), S(.03, 0, .115, 0, c), C(.01, .002, .03, .138, c, 6)] },
  sveglia: { r: .05, h: .12, m: .6, suono: 'campanella', eur: 12, c: '#c8503c', f: c => [col(new THREE.CylinderGeometry(.05, .05, .04, 20).rotateX(Math.PI / 2).translate(0, .06, 0), c), col(new THREE.CylinderGeometry(.042, .042, .044, 20).rotateX(Math.PI / 2).translate(0, .06, 0), '#f7f3e8'), S(.016, -.028, .115, 0, '#d8b35a', 8), S(.016, .028, .115, 0, '#d8b35a', 8), B(.004, .03, .047, 0, .06, 0, '#222')] },
  telecomando: { r: .06, h: .025, m: .3, suono: 'legno', eur: 0, c: '#26272b', f: c => [B(.05, .022, .17, 0, 0, 0, c), B(.012, .004, .012, 0, .021, -.06, '#e0483a')] },
  portapenne: { r: .04, h: .17, m: .4, suono: 'legno', eur: 2, c: '#3f7f78', f: c => [C(.038, .038, .1, 0, c), ...[0, 1, 2, 3].map(i => col(new THREE.CylinderGeometry(.005, .005, .15, 6).rotateZ((i - 1.5) * .13).translate((i - 1.5) * .014, .1, (i % 2) * .014 - .007), ['#e0a53c', '#e0483a', '#3e5f8a', '#4d8448'][i]))] },
  pennelli: { r: .045, h: .2, m: .5, rompe: 'vetro', eur: 7, splat: true, c: '#2f6fb0', f: c => [C(.042, .042, .1, 0, '#dfe9ea'), C(.038, .038, .07, .034, c), ...[0, 1, 2].map(i => col(new THREE.CylinderGeometry(.004, .005, .19, 6).rotateZ((i - 1) * .2).translate((i - 1) * .018, .12, 0), '#a8794d')), ...[0, 1, 2].map(i => S(.011, (i - 1) * .036, .215, 0, c, 7))] },
  mappamondo: { r: .08, h: .24, m: .9, suono: 'tonfo', eur: 30, c: '#4a8fb0', f: c => [C(.05, .04, .02, 0, '#5d4030'), C(.008, .008, .05, .02, '#d8b35a'), S(.075, 0, .145, 0, c, 20), S(.04, .045, .165, .03, '#7fa056', 8), S(.036, -.04, .13, .042, '#7fa056', 8)] },
  pianta: { r: .07, h: .22, m: 1.1, rompe: 'ceramica', eur: 12, c: '#c06b45', f: c => [C(.045, .065, .1, 0, c), C(.06, .06, .01, .094, '#4a3526'), ...Array.from({ length: 9 }, (_, i) => col(new THREE.SphereGeometry(.5, 7, 5).scale(.03, .14, .05).translate(0, .06, 0).rotateX(.35 + (i % 3) * .25).rotateY(i * .7).translate(0, .1, 0), i % 2 ? '#4f8a4a' : '#6f9a50'))] },
  biscotti: { r: .08, h: .15, m: .9, suono: 'metallo', eur: 5, c: '#c8503c', f: c => [C(.08, .08, .12, 0, c, 20), C(.083, .083, .03, .12, '#d8c08a', 20), C(.0805, .0805, .04, .04, '#f2ece0', 20)] },
  radio: { r: .11, h: .17, m: 1.7, suono: 'metallo', eur: 45, c: '#a8794d', f: c => [B(.26, .16, .1, 0, 0, 0, c), B(.12, .11, .006, -.055, .025, .05, '#e7d5ac'), col(new THREE.CylinderGeometry(.025, .025, .012, 14).rotateX(Math.PI / 2).translate(.075, .1, .055), '#33302e'), C(.003, .003, .22, .15, '#999', 5)] },
  torta: { r: .11, h: .1, m: 1, suono: 'splat', eur: 15, c: '#8a5a34', f: c => [C(.12, .12, .01, 0, '#f2ece0', 24), C(.1, .1, .07, .01, c, 24), C(.102, .1, .02, .07, '#fbe9e0', 24), ...[0, 1, 2, 3, 4].map(i => S(.014, Math.sin(i * 1.26) * .07, .098, Math.cos(i * 1.26) * .07, '#d8303a', 8))] },
  busto: { r: .09, h: .34, m: 2.2, rompe: 'ceramica', eur: 120, c: '#f0ece2', f: c => [C(.07, .06, .06, 0, c), S(.085, 0, .11, 0, c), C(.032, .03, .07, .15, c), S(.055, 0, .255, .005, c), S(.014, 0, .25, .06, c, 8), S(.05, 0, .28, -.015, '#dcd6c8')] },
  tastiera: { r: .13, h: .03, m: .7, suono: 'legno', eur: 70, c: '#1d1e24', f: c => [B(.16, .022, .42, 0, 0, 0, c), ...Array.from({ length: 24 }, (_, i) => B(.026, .01, .026, -.05 + (i % 4) * .033, .022, -.17 + (i / 4 | 0) * .068, ['#d0407a', '#37c8a8', '#7a5cff'][i % 3]))] },
  pupazzo: { r: .05, h: .17, m: .4, suono: 'legno', eur: 22, c: '#37c8a8', f: c => [S(.055, 0, .115, 0, c), C(.03, .025, .06, 0, c), S(.01, -.02, .12, .05, '#111', 8), S(.01, .02, .12, .05, '#111', 8), S(.016, -.04, .165, 0, c, 8), S(.016, .04, .165, 0, c, 8)] },
  cubo: { r: .04, h: .08, m: .4, suono: 'legno', eur: 0, c: '#e0a53c', f: c => [B(.08, .08, .08, 0, 0, 0, '#222'), B(.07, .07, .084, 0, .005, 0, c), B(.084, .07, .07, 0, .005, 0, '#d0407a'), B(.07, .084, .07, 0, -.002, 0, '#37c8a8')] },
  lattina: { r: .035, h: .12, m: .25, suono: 'metallo', eur: 1, c: '#37c8a8', f: c => [C(.033, .033, .11, .004, c), C(.028, .028, .118, 0, '#d5d8da')] },
  consolle: { r: .12, h: .05, m: 1.3, suono: 'legno', eur: 300, c: '#e9ebee', f: c => [B(.26, .045, .2, 0, 0, 0, c), B(.262, .01, .202, 0, .018, 0, '#22232a')] },
  pizza: { r: .15, h: .04, m: .7, suono: 'carta', eur: 9, c: '#e7d5ac', f: c => [B(.32, .035, .32, 0, 0, 0, c), C(.13, .13, .012, .034, '#d99a4a', 24), C(.115, .115, .008, .042, '#d8503a', 24), ...[0, 1, 2, 3, 4].map(i => C(.022, .022, .006, .048, '#f7f0dc', 10).translate(Math.sin(i * 1.26) * .07, 0, Math.cos(i * 1.26) * .07))] },
  palla: { r: .1, h: .2, m: .5, ball: 1, bounce: .72, suono: 'palla', c: '#d8483a', f: c => [S(.1, 0, .1, 0, c, 22), C(.1012, .1012, .03, .085, '#f7f0dc', 30)] },
  gomitolo: { r: .085, h: .17, m: .35, ball: 1, bounce: .25, suono: 'foglia', c: '#d8483a', f: c => [S(.08, 0, .085, 0, c, 18), ...Array.from({ length: 9 }, (_, i) => col(new THREE.TorusGeometry(.079, .0075, 5, 26).rotateX(i * .7).rotateY(i * 1.3).translate(0, .085, 0), i % 2 ? c : '#f0d9c0'))] },
  pallina: { r: .045, h: .09, m: .1, ball: 1, bounce: .85, suono: 'palla', c: '#fff6e0', f: c => [S(.045, 0, .045, 0, c, 16)] }
};
const cache = new Map();
const MATP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide });

export class Oggetti {
  constructor(scene, solids, specs, ev) {
    this.scene = scene; this.w = solids; this.ev = ev; this.list = []; this.active = new Set();
    for (const s of specs) {
      const t = TIPI[s.type]; if (!t) { console.warn('oggetto sconosciuto', s.type); continue; }
      const c = s.color || t.c, k = s.type + c; if (!cache.has(k)) cache.set(k, mergeGeometries(t.f(c)));
      const mesh = new THREE.Mesh(cache.get(k), MATP); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
      const o = { type: s.type, t, c, mesh, home: { x: s.x, y: s.y, z: s.z }, seed: (s.x * 13 + s.z * 7) };
      this.list.push(o); this.reset(o);
    }
    // schegge
    this.N = 260; this.sh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.022), new THREE.MeshStandardMaterial({ roughness: .4 }), this.N); this.sh.frustumCulled = false; this.sh.castShadow = true; scene.add(this.sh);
    this.pt = Array.from({ length: this.N }, () => ({ l: 0 })); this.pi = 0; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < this.N; i++) { this.sh.setMatrixAt(i, z); this.sh.setColorAt(i, new THREE.Color('#fff')); }
    // impronte (colore o neve)
    this.PN = 320; const g = mergeGeometries([[0, 0, .55], [-.5, .62, .24], [-.17, .86, .25], [.17, .86, .25], [.5, .62, .24]].map(([x, y, r]) => new THREE.CircleGeometry(r, 10).translate(x, y, 0))).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(.022, 1, .022);
    this.pr = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), this.PN); this.pr.frustumCulled = false; this.pr.receiveShadow = true; scene.add(this.pr); this.pk = 0; for (let i = 0; i < this.PN; i++) { this.pr.setMatrixAt(i, z); this.pr.setColorAt(i, new THREE.Color('#fff')); }
  }
  reset(o) { Object.assign(o, { ...o.home, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, rest: true, broken: false, fallen: false, preso: false, top: o.home.y }); o.mesh.visible = true; o.mesh.position.set(o.x, o.y, o.z); o.mesh.rotation.set(0, o.seed % 6.28, 0); this.active.delete(o); }
  riordina(lontanoDa) { let n = 0; for (const o of this.list) if ((o.broken || o.fallen) && (!lontanoDa || Math.hypot(o.home.x - lontanoDa.x, o.home.z - lontanoDa.z) > 0)) { this.reset(o); n++; } return n; }

  impulso(o, dx, dz, f, up = 0) { const k = f / Math.max(.4, o.t.m); o.vx += dx * k; o.vz += dz * k; o.vy += up * Math.min(1, k); o.rest = false; if (!o.t.ball) { o.wx += dz * k * 2; o.wz -= dx * k * 2; } this.active.add(o); }

  scheggia(x, y, z, c, n, sp = 2, size = 1) { const q = new THREE.Color(c); for (let i = 0; i < n; i++) { const p = this.pt[this.pi], a = Math.random() * 6.28; Object.assign(p, { x, y: y + .05, z, vx: Math.cos(a) * sp * Math.random(), vz: Math.sin(a) * sp * Math.random(), vy: 1 + Math.random() * sp, l: 2.6 + Math.random(), s: (.5 + Math.random()) * size, r: Math.random() * 6, f: y - .6 }); const g = this.w.ground(x, y + .1, z, .01, 3); p.f = g.y > -99 ? g.y : y - 1; this.sh.setColorAt(this.pi, q); this.pi = (this.pi + 1) % this.N; } this.sh.instanceColor.needsUpdate = true; }

  impronta(x, y, z, yaw, c) { _m.makeRotationY(yaw).setPosition(x, y + .006, z); this.pr.setMatrixAt(this.pk, _m); this.pr.setColorAt(this.pk, _c.set(c)); this.pk = (this.pk + 1) % this.PN; this.pr.instanceMatrix.needsUpdate = true; this.pr.instanceColor.needsUpdate = true; }

  aPortata(o, p) { const dy = o.y - p.y; return !o.broken && !o.preso && dy >= -.35 && dy <= .6 && Math.hypot(o.x - p.x, o.z - p.z) - o.t.r < .75; }
  davanti(p, yaw) { // l'oggetto più vicino davanti al muso
    const fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = .75; for (const o of this.list) { if (o.broken || o.preso) continue; const dx = o.x - p.x, dz = o.z - p.z, dy = o.y - p.y; if (dy < -.35 || dy > .6) continue; const d = Math.hypot(dx, dz) - o.t.r; if (d < bd && (dx * fx + dz * fz > -.02 || d < .1)) { bd = d; best = o; } }
    return best;
  }
  colpisci(p, yaw, forza, scelto) { // zampata: l'oggetto mirato, altrimenti quello davanti
    const fx = Math.sin(yaw), fz = Math.cos(yaw), best = scelto && this.aPortata(scelto, p) ? scelto : this.davanti(p, yaw);
    if (!best) return null; const b = best.t.ball; this.impulso(best, fx, fz, (b ? 2.4 : 1.5) * forza, b ? 1.4 : .5); return best;
  }

  // due oggetti non si attraversano: si scostano e si passano parte della spinta
  fraLoro(o) {
    for (const k of this.list) {
      if (k === o || k.broken || k.preso || Math.abs(k.x - o.x) > .3 || Math.abs(k.z - o.z) > .3 || k.y > o.y + o.t.h * .8 || o.y > k.y + k.t.h * .8) continue;
      const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz) || .001, m = (o.t.r + k.t.r) * .92; if (d >= m) continue;
      const nx = dx / d, nz = dz / d, v = (o.vx - k.vx) * nx + (o.vz - k.vz) * nz; if (v < .12) continue;
      const M = o.t.m + k.t.m, j = v * 1.15; o.vx -= nx * j * k.t.m / M; o.vz -= nz * j * k.t.m / M; k.vx += nx * j * o.t.m / M; k.vz += nz * j * o.t.m / M; k.rest = false; this.active.add(k); if (v > .8) this.ev('urto', k, v);
    }
  }
  // vicino si vede tutto e fa ombra, lontano no: meno lavoro per la scheda grafica
  visibili(p) { for (const o of this.list) { const l = Math.abs(o.x - p.x) + Math.abs(o.z - p.z) + Math.abs(o.y - p.y) * 1.6; o.mesh.visible = !o.broken && l < 21; o.mesh.castShadow = l < 8; } }

  update(dt, cat, push) {
    // il gatto che cammina sposta ciò che tocca
    const R = .15, sp = Math.hypot(cat.vx, cat.vz);
    for (const o of this.list) {
      if (o.broken || o.preso || Math.abs(o.x - cat.x) > .4 || Math.abs(o.z - cat.z) > .4 || o.y > cat.y + .3 || o.y + o.t.h < cat.y - .02) continue;
      const dx = o.x - cat.x, dz = o.z - cat.z, d = Math.hypot(dx, dz) || .01, m = R + o.t.r; if (d > m) continue;
      const k = Math.min(1, push / o.t.m), v = Math.max(.35, sp) * (o.t.ball ? 1.25 : .75) * k; const nx = dx / d, nz = dz / d, vn = o.vx * nx + o.vz * nz; if (vn < v) { o.vx += nx * (v - vn); o.vz += nz * (v - vn); o.rest = false; this.active.add(o); if (o.t.ball && sp > 2 && o.vy < .5) o.vy += .8; this.ev('tocca', o); }
    }
    for (const o of this.active) { if (o.preso) { this.active.delete(o); continue; } this.fraLoro(o); this.passo(o, dt); }
    let any = false; for (let i = 0; i < this.N; i++) { const p = this.pt[i]; if (p.l <= 0) continue; any = true; p.l -= dt; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.f + .01) { p.y = p.f + .01; p.vy *= -.3; p.vx *= .6; p.vz *= .6; } p.r += (Math.abs(p.vx) + Math.abs(p.vz)) * dt * 6; const s = p.s * Math.min(1, Math.max(0, p.l) * 2); _m.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.r, p.r * .7, 0)), _s.set(s, s, s)); this.sh.setMatrixAt(i, _m); } if (any) this.sh.instanceMatrix.needsUpdate = true;
  }

  passo(o, dt) {
    const t = o.t, r = t.r, n = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vy, o.vz) * dt / .06)); dt /= n;
    const hit = (x, y, z) => this.w.query(x - r, y, z - r, x + r, y + t.h, z + r, s => !s.wire);
    for (let i = 0; i < n; i++) {
      o.vy -= 12 * dt; let nx = o.x + o.vx * dt; const e = t.ball ? t.bounce : .2;
      if (hit(nx, o.y + .01, o.z)) { if (t.ball && Math.abs(o.vx) > .6) this.ev('urto', o, Math.abs(o.vx)); o.vx *= -e; nx = o.x; } o.x = nx; let nz = o.z + o.vz * dt; if (hit(o.x, o.y + .01, nz)) { o.vz *= -e; nz = o.z; } o.z = nz;
      // un oggetto in bilico cade quando il suo centro supera il bordo
      const ny = o.y + o.vy * dt; let top = -Infinity; const q = t.ball ? r * .5 : r * .55; this.w.query(o.x - q, ny - .01, o.z - q, o.x + q, o.y + .03, o.z + q, s => { if (!s.wire && s.y1 <= o.y + .031 && s.y1 > top) top = s.y1; });
      if (top > -99 && o.vy <= 0) {
        const v = -o.vy; o.y = top; if (v > .7) { const caduta = o.top - top; if (caduta > .28) { o.fallen = true; if (t.rompe && caduta > .33) { this.rompi(o, caduta); return; } } this.ev('atterra', o, v, caduta); o.top = top; }
        o.vy = t.ball && v > .5 ? v * t.bounce : 0; const f = Math.exp(-dt * (t.ball ? .55 : 9)); o.vx *= f; o.vz *= f; if (!t.ball) { o.wx *= .5; o.wz *= .5; const E = o.mesh.rotation; if (o.fallen) { E.x += (Math.PI / 2 - E.x) * .2; } else { E.x *= .8; E.z *= .8; } }
        if (Math.hypot(o.vx, o.vz) < .03 && Math.abs(o.vy) < .1) { o.rest = true; this.active.delete(o); }
      } else { o.y = ny; if (o.y > o.top) o.top = o.y; }
      if (o.y < -5) { this.reset(o); return; }
      if (t.ball) { const d = Math.hypot(o.vx, o.vz); if (d > .01) { _q.setFromAxisAngle(_v.set(o.vz / d, 0, -o.vx / d), d * dt / r); o.mesh.quaternion.premultiply(_q); } } else if (top < -99) { o.mesh.rotation.x += (o.wx + .8) * dt * 2; o.mesh.rotation.z += o.wz * dt * 2; }
    }
    // le palle ruotano attorno al centro, non alla base
    if (t.ball) { _v.set(0, r, 0).applyQuaternion(o.mesh.quaternion); o.mesh.position.set(o.x - _v.x, o.y + r - _v.y, o.z - _v.z); } else o.mesh.position.set(o.x, o.y + (o.fallen && o.rest ? r * .5 : 0), o.z);
  }
  rompi(o, caduta) { o.broken = true; o.mesh.visible = false; this.active.delete(o); this.scheggia(o.x, o.y, o.z, o.c, 12, 2.1); this.scheggia(o.x, o.y, o.z, '#f2ece0', 5, 1.7); if (o.t.splat) this.scheggia(o.x, o.y, o.z, o.c, 14, 3, 1.5); this.ev('rotto', o, caduta); }
}
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
