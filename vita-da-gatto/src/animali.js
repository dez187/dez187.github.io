// Topolini, uccellini, il puntino laser e gli altri gatti del quartiere.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Cat, BODIES } from './cat.js';
import { GATTI, TOPI, UCCELLI, APT } from './mondo.js';

const paint = (g, c) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const q = new THREE.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const el = (x, y, z, sx, sy, sz, c, rx = 0) => paint(new THREE.SphereGeometry(1, 12, 9).scale(sx, sy, sz).rotateX(rx).translate(x, y, z), c);
const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
const mk = g => { const m = new THREE.Mesh(g, M); m.castShadow = true; return m; };

function topo(c = '#8d8078') {
  const g = new THREE.Group(); g.add(mk(mergeGeometries([el(0, .035, -.01, .03, .032, .05, c), el(0, .038, .045, .02, .02, .028, c), el(0, .034, .074, .005, .005, .005, '#d98f8a'), el(.018, .062, .035, .015, .016, .005, '#d9a9a0'), el(-.018, .062, .035, .015, .016, .005, '#d9a9a0'), el(.012, .046, .06, .004, .005, .004, '#111'), el(-.012, .046, .06, .004, .005, .004, '#111')])));
  const t = mk(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .025, -.05], [.015, .018, -.09], [-.012, .014, -.13], [.01, .016, -.17]].map(p => new THREE.Vector3(...p))), 12, .004, 5), '#d9a9a0')); g.add(t); g.tail = t; return g;
}
function uccello(c, pancia) {
  const g = new THREE.Group(); g.add(mk(mergeGeometries([el(0, .07, -.005, .036, .038, .055, c, -.25), el(0, .066, .016, .031, .033, .04, pancia, -.25), el(0, .118, .035, .026, .026, .027, c), el(0, .088, -.075, .016, .005, .045, c, .2), paint(new THREE.ConeGeometry(.008, .026, 6).rotateX(Math.PI / 2).translate(0, .116, .071), '#e0a53c'), el(.018, .123, .05, .004, .005, .004, '#111'), el(-.018, .123, .05, .004, .005, .004, '#111'), paint(new THREE.CylinderGeometry(.002, .002, .04, 4).translate(.012, .02, .005), '#b9744a'), paint(new THREE.CylinderGeometry(.002, .002, .04, 4).translate(-.012, .02, .005), '#b9744a')])));
  g.w = [1, -1].map(s => { const w = mk(el(s * .045, 0, -.015, .05, .006, .034, c)); w.position.set(s * .024, .084, 0); g.add(w); return w; }); return g;
}
const rnd = (a, b) => a + Math.random() * (b - a), ang = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };

export class Animali {
  constructor(scene, solids, topAt, ev) {
    this.scene = scene; this.w = solids; this.ev = ev; this.topAt = topAt;
    this.topi = TOPI.map((q, i) => { const g = topo(['#8d8078', '#b9a68f', '#6f6a70'][i % 3]); scene.add(g); return { g, q, x: rnd(q.x0, q.x1), y: q.y, z: rnd(q.z0, q.z1), yaw: 0, st: 'fermo', t: rnd(1, 4), tx: 0, tz: 0, via: 0 }; });
    this.uc = UCCELLI.map((p, i) => { const g = uccello(...[['#5c7f9c', '#e0a070'], ['#8a6a50', '#e7d9c0'], ['#6f7480', '#b9bcc4'], ['#c9a02e', '#f0e0a0']][i % 4]); scene.add(g); return { g, casa: p, x: p[0], y: p[1], z: p[2], yaw: rnd(0, 6), st: 'becca', t: rnd(1, 4), vx: 0, vy: 0, vz: 0, s: Math.random() * 9 }; });
    this.gatti = GATTI.map(d => { const c = new Cat({ body: d.body, coat: d.coat, shells: 8 }); c.group.scale.setScalar(1.15); scene.add(c.group); return { d, c, x: d.giro[0][0], y: d.y, z: d.giro[0][1], yaw: rnd(0, 6), k: 0, st: 'seduto', t: rnd(2, 6), v: 0, gioco: 0 }; });
    // puntino laser
    this.dot = new THREE.Group(); const m = new THREE.Mesh(new THREE.CircleGeometry(.022, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4a3a' })); const h = new THREE.Mesh(new THREE.CircleGeometry(.09, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false })); this.dot.add(m, h); this.dot.visible = false; scene.add(this.dot);
    this.las = { on: 0, next: 14, x: 0, y: 0, z: 0, tx: 0, tz: 0, t: 0, pausa: 0 };
    // riflesso di sole sul pavimento: un'altra luce da rincorrere
  }
  rumore(cat, st, crouch, speed) { return (crouch ? .9 : 1.5 + speed * .62) / st.stealth; }

  update(dt, cat, stats, info) {
    const rum = info.balzo ? .4 : this.rumore(cat, stats, info.crouch, info.speed), T = this.t = (this.t || 0) + dt;
    for (const m of this.topi) {
      m.t -= dt; if (m.via > 0) { m.via -= dt; m.g.visible = false; if (m.via <= 0 && Math.hypot(m.q.x0 - cat.x, m.q.z0 - cat.z) > 1) { m.x = rnd(m.q.x0, m.q.x1); m.z = rnd(m.q.z0, m.q.z1); m.y = m.q.y; m.st = 'fermo'; m.g.visible = true; } continue; }
      const dx = m.x - cat.x, dz = m.z - cat.z, d = Math.hypot(dx, dz), livello = Math.abs(m.y - cat.y) < 1.2; if (d > 28) { m.g.visible = false; continue; } m.g.visible = true; let v = 0;
      if (livello && d < rum * 1.15 && m.st !== 'scappa') { m.st = 'scappa'; m.t = rnd(1.4, 2.6); if (d < 4) this.ev('squit', m); m.z2 = Math.random() < .5 ? 1 : -1; }
      if (m.st === 'scappa') { v = 3.5; let a = Math.atan2(dx, dz) + Math.sin(T * 5 + m.q.x0) * .7; const q = m.q; if (m.x < q.x0 + .25 || m.x > q.x1 - .25 || m.z < q.z0 + .25 || m.z > q.z1 - .25) a = Math.atan2((q.x0 + q.x1) / 2 - m.x, (q.z0 + q.z1) / 2 - m.z) + m.z2 * .9; m.yaw += ang(m.yaw, a) * Math.min(1, dt * 11); if (m.t < 0) m.st = d < 1.5 ? 'scappa' : 'fermo', m.t = rnd(.6, 1.6); }
      else if (m.st === 'gira') { v = .8; m.yaw += ang(m.yaw, Math.atan2(m.tx - m.x, m.tz - m.z)) * Math.min(1, dt * 7); if (m.t < 0 || Math.hypot(m.tx - m.x, m.tz - m.z) < .12) { m.st = 'fermo'; m.t = rnd(.5, 2.5); } } else if (m.t < 0) { m.st = 'gira'; m.t = 3; m.tx = rnd(m.q.x0, m.q.x1); m.tz = rnd(m.q.z0, m.q.z1); }
      if (v) { const nx = m.x + Math.sin(m.yaw) * v * dt, nz = m.z + Math.cos(m.yaw) * v * dt, h = (x, z) => this.w.query(x - .04, m.y + .03, z - .04, x + .04, m.y + .09, z + .04, () => true); if (!h(nx, m.z)) m.x = nx; else m.yaw += 2.2 * (m.z2 || 1); if (!h(m.x, nz)) m.z = nz; else m.yaw += 1.6 * (m.z2 || 1); m.x = Math.min(Math.max(m.x, m.q.x0 - .3), m.q.x1 + .3); m.z = Math.min(Math.max(m.z, m.q.z0 - .3), m.q.z1 + .3); const gy = this.w.ground(m.x, m.y + .15, m.z, .03, .5).y; if (gy > -99) m.y = gy; }
      m.g.position.set(m.x, m.y + (v ? Math.abs(Math.sin(T * 30)) * .008 : 0), m.z); m.g.rotation.y = m.yaw; m.g.tail.rotation.y = Math.sin(T * (v ? 18 : 2)) * .2; m.g.scale.set(1.35, 1.35 * (m.st === 'fermo' ? 1 + Math.sin(T * 9) * .02 : 1), 1.35);
    }
    for (const u of this.uc) {
      u.t -= dt; const d = Math.hypot(u.x - cat.x, u.z - cat.z); if (u.st !== 'via' && d > 34) { u.g.visible = false; continue; } u.g.visible = true; let flap = 0;
      if (u.st === 'becca') { if (d < rum * 1.5 && Math.abs(u.y - cat.y) < 2.2) this.vola(u, cat); else { if (u.t < 0) { u.t = rnd(.4, 2); u.hop = rnd(-1.2, 1.2); if (Math.random() < .07 && d < 12) this.ev('cip', u); } const p = Math.max(0, Math.sin(T * 7 + u.s)) * (Math.sin(T * .9 + u.s) > 0 ? 1 : 0); u.g.rotation.set(p * .75, u.yaw, 0); if (u.hop) { u.yaw += u.hop * dt * 4; const nx = u.x + Math.sin(u.yaw) * dt * .5, nz = u.z + Math.cos(u.yaw) * dt * .5; if (Math.hypot(nx - u.casa[0], nz - u.casa[2]) < 1.3) { u.x = nx; u.z = nz; } u.hop *= 1 - dt * 5; if (Math.abs(u.hop) < .1) u.hop = 0; } } }
      else if (u.st === 'vola') { u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt; u.vy += (2.4 - u.vy) * dt; flap = 1; u.g.rotation.set(-.35, Math.atan2(u.vx, u.vz), 0); if (u.t < 0) { u.st = 'via'; u.t = rnd(14, 26); } }
      else if (u.st === 'via') { u.g.visible = false; if (u.t < 0 && Math.hypot(u.casa[0] - cat.x, u.casa[2] - cat.z) > 6) { u.st = 'torna'; u.x = u.casa[0] + 7; u.y = u.casa[1] + 7; u.z = u.casa[2] + 5; } }
      else if (u.st === 'torna') { const ex = u.casa[0] - u.x, ey = u.casa[1] - u.y, ez = u.casa[2] - u.z, e = Math.hypot(ex, ey, ez); flap = 1; if (e < .1) { u.st = 'becca'; u.t = 1;[u.x, u.y, u.z] = u.casa; } else { const v = Math.min(5, 1 + e * 1.5); u.x += ex / e * v * dt; u.y += ey / e * v * dt; u.z += ez / e * v * dt; u.g.rotation.set(0, Math.atan2(ex, ez), 0); u.yaw = u.g.rotation.y; } }
      u.g.position.set(u.x, u.y, u.z); u.g.scale.setScalar(1.45); const a = flap ? Math.sin(T * 34 + u.s) * .95 : 0; u.g.w[0].rotation.z = flap ? a : -1.15; u.g.w[1].rotation.z = flap ? -a : 1.15;
    }
    this.laser(dt, cat); for (const n of this.gatti) this.gatto(n, dt, cat, info);
  }
  vola(u, cat) { const dx = u.x - cat.x, dz = u.z - cat.z, d = Math.hypot(dx, dz) || 1; u.st = 'vola'; u.t = 3.5; const s = rnd(2.6, 3.6); u.vx = dx / d * s + rnd(-1, 1); u.vz = dz / d * s + rnd(-1, 1); u.vy = 2.2; this.ev('ali', u); }
  spaventa(p, r) { for (const u of this.uc) if (u.st === 'becca' && Math.hypot(u.x - p.x, u.z - p.z) < r && Math.abs(u.y - p.y) < 4) this.vola(u, p); }

  // il puntino compare in casa e nella tana dei videogiochi
  laser(dt, cat) {
    const l = this.las, a = APT.find(a => (a.id === 'casa' || a.id === 'pixel') && cat.x > a.x0 && cat.x < a.x1 && cat.z > a.z0 && cat.z < a.z1 && cat.y > a.y0 && cat.y < a.y1);
    if (!a) { l.on = 0; this.dot.visible = false; l.next = Math.min(l.next, 6); return; }
    if (!l.on) { l.next -= dt; this.dot.visible = false; if (l.next < 0 && cat.grounded && cat.y < a.y0 + .4) { l.on = 26; l.x = cat.x; l.z = cat.z; l.y = a.y0 + .1; this.meta(l, cat); l.x = l.tx; l.z = l.tz; this.ev('laser', l); } return; }
    l.on -= dt; if (l.on <= 0) { l.on = 0; l.next = 22; return; } l.t -= dt; l.pausa -= dt; const d = Math.hypot(l.x - cat.x, l.z - cat.z); if ((l.t < 0 || (d < .75 && Math.random() < dt * 2.6)) && l.pausa < 0) { this.meta(l, cat); l.pausa = .5; l.t = rnd(.8, 2.1); }
    const ex = l.tx - l.x, ez = l.tz - l.z; l.x += ex * Math.min(1, dt * 6); l.z += ez * Math.min(1, dt * 6); this.dot.visible = true; this.dot.position.set(l.x + Math.sin(this.t * 31) * .008, l.y + .016, l.z + Math.cos(this.t * 27) * .008);
  }
  meta(l, cat) { for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = rnd(.9, 2.3), x = cat.x + Math.cos(a) * r, z = cat.z + Math.sin(a) * r; if (!this.w.query(x - .15, l.y + .03, z - .15, x + .15, l.y + .3, z + .15, () => true) && this.w.ray(cat.x, l.y + .25, cat.z, (x - cat.x) / r, 0, (z - cat.z) / r, r) >= r - .01) { l.tx = x; l.tz = z; return; } } l.tx = cat.x; l.tz = cat.z; }

  gatto(n, dt, cat, info) {
    const d = Math.hypot(n.x - cat.x, n.z - cat.z), vis = d < 40 && Math.hypot(n.y - cat.y) < 15; if (!vis) { n.c.group.visible = false; return; } const inq = d < 5 || !info.frusto || info.frusto.intersectsSphere(_sf.set(_v.set(n.x, n.y + .3, n.z), 1.1)); n.c.group.visible = inq; n.c.setShells(Math.abs(n.y - cat.y) > 2.4 ? 0 : d < 4 ? 2 : d < 9 ? 1 : 0); n.t -= dt; let want = 0; const near = d < 3.2 && Math.abs(n.y - cat.y) < 1;
    if (n.saluto > 0) { n.saluto -= dt; n.st = 'seduto'; n.yaw += ang(n.yaw, Math.atan2(cat.x - n.x, cat.z - n.z)) * Math.min(1, dt * 5); }
    else if (n.gioco > 0) { n.gioco -= dt; if (n.t < 0 || d < 1) { let b = n.k, bd = 0; n.d.giro.forEach((p, i) => { const q = Math.hypot(p[0] - cat.x, p[1] - cat.z); if (i !== n.k && q > bd) { bd = q; b = i; } }); if (n.t < 0 || b !== n.k) { n.k = b; n.t = 1.3; } } want = BODIES[n.d.body].stats.run * .62; }
    else if (n.st === 'cammina') { want = .85; if (Math.hypot(n.d.giro[n.k][0] - n.x, n.d.giro[n.k][1] - n.z) < .2) { n.st = Math.random() < .3 ? 'pagnotta' : Math.random() < .3 ? 'lecca' : 'seduto'; n.t = rnd(5, 14); } }
    else if (n.t < 0 && !near) { n.st = 'cammina'; n.k = (n.k + 1) % n.d.giro.length; }
    if (want) { const p = n.d.giro[n.k], dx = p[0] - n.x, dz = p[1] - n.z, e = Math.hypot(dx, dz); if (e > .1) { n.yaw += ang(n.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7); n.x += dx / e * Math.min(e, n.v * dt); n.z += dz / e * Math.min(e, n.v * dt); } else want = 0; } n.v += (want - n.v) * Math.min(1, dt * 6);
    n.c.look = near ? _v.set(cat.x, cat.y + .3, cat.z).clone() : null; n.c.wet = this.topAt(n.x, n.z) > n.y + .4 ? 0 : info.pioggia * .8; n.c.group.position.set(n.x, n.y, n.z); n.c.group.rotation.y = n.yaw;
    const mode = n.saluto > 0 ? 'slowblink' : want || n.v > .1 ? 'cammina' : { seduto: 'sit', pagnotta: 'loaf', lecca: near ? 'sit' : 'groom', cammina: 'cammina' }[n.st]; if (inq) n.c.update(dt, { mode, speed: n.v / 1.15 });
  }
}
const _v = new THREE.Vector3(), _sf = new THREE.Sphere();
