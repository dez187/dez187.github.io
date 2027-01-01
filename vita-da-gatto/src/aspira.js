// L'aspirapolvere robot di casa: gira da solo, si ferma davanti al gatto, e ci si può salire sopra.
import * as THREE from 'three';
import { Nav } from './umani.js';
import { FH } from './mondo.js';

const Y = 2 * FH + .003, R = .17, H = .1, BASE = { x: .2, z: .12, yaw: 0 };
const ang = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };

export class Aspira {
  constructor(scene, solids, ev) {
    this.w = solids; this.ev = ev; Object.assign(this, { ...BASE, y: Y, v: 0, st: 'base', t: 0, prox: 150, via: null, att: 0, gira: 0, colpi: 0, sopra: false, corsa: 0, led: 0 });
    // due mappe: da solo passa sotto i mobili, con il gatto in groppa sceglie strade più alte
    this.nB = new Nav(solids, -5.8, 5.8, -4.8, 4.8, 2 * FH, .12, .19, .02, .13); this.nA = new Nav(solids, -5.8, 5.8, -4.8, 4.8, 2 * FH, .12, .22, .02, .5);
    const g = this.g = new THREE.Group(), m = (c, r = .4, e) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...(e && { emissive: e, emissiveIntensity: 1.4 }) }), add = (geo, mt, y, z = 0) => { const k = new THREE.Mesh(geo, mt); k.position.set(0, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
    const nero = m('#26282c', .35), chiaro = m('#e9e6df', .3); add(new THREE.CylinderGeometry(R, R * .97, .066, 40), nero, .052); add(new THREE.CylinderGeometry(R * .9, R * .93, .008, 40), chiaro, .088); add(new THREE.CylinderGeometry(.042, .045, .016, 24), nero, .096, -.045);
    add(new THREE.CylinderGeometry(R + .005, R + .005, .034, 24, 1, true, -1.25, 2.5), m('#4a4d54', .6), .05); this.spia = m('#7be08a', .4, '#4fd068'); add(new THREE.CylinderGeometry(.013, .013, .006, 16), this.spia, .094, .07);
    this.sp = [1, -1].map(s => { const k = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.006, .004, .075), m('#d8b35a', .9)); b.position.set(Math.sin(i * 2.094) * .036, 0, Math.cos(i * 2.094) * .036); b.rotation.y = i * 2.094; k.add(b); } k.position.set(s * .115, .016, .115); g.add(k); return k; }); scene.add(g);
    const d = this.base = new THREE.Group(); for (const [w, h, p, y, z, c] of [[.2, .14, .05, .07, -.315, '#26282c'], [.2, .012, .14, .006, -.24, '#3a3d43']]) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m(c, .5)); k.position.set(0, y, z); k.castShadow = k.receiveShadow = true; d.add(k); } d.position.set(BASE.x, 2 * FH + .002, BASE.z); scene.add(d);
    this.s = solids.add({ x0: 0, x1: 0, y0: Y, y1: Y + H, z0: 0, z1: 0, noCam: true, robot: true }); this.posa();
  }
  posa() { const r = R * .93; this.w.muovi(this.s, this.x - r, this.x + r, this.z - r, this.z + r); }
  get acceso() { return this.st !== 'base'; }
  avvia() { if (this.acceso) return false; this.st = 'pulisce'; this.t = 110; this.via = null; this.att = .9; this.colpi = 0; this.ev('acceso', this); return true; }
  aCasa() { Object.assign(this, { ...BASE, st: 'base', v: 0, via: null, gira: 0, sopra: false, corsa: 0, prox: Math.max(this.prox, 40) }); this.posa(); }
  // la zampata lo fa girare su se stesso; alla terza torna offeso alla base
  colpo(p, yaw) {
    const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz); if (!this.acceso || this.sopra || Math.abs(this.y - p.y) > .35 || d > .72 || (d > .25 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d < .2)) return false;
    this.gira = (Math.random() < .5 ? -1 : 1) * (1.8 + Math.random()); this.via = null; this.att = .3; if (++this.colpi > 2) { this.st = 'torna'; this.colpi = 0; } this.ev('colpito', this); return true;
  }
  meta() {
    const nav = this.sopra ? this.nA : this.nB; if (this.st === 'torna') return this.nB.via(this.x, this.z, BASE.x, BASE.z + .12) || this.nB.via(this.x, this.z, BASE.x, BASE.z + .3, 14);
    for (let i = 0; i < 12; i++) { const x = -5.4 + Math.random() * 10.8, z = -4.5 + Math.random() * 9; if (!nav.libera(x, z) || Math.hypot(x - this.x, z - this.z) < 1) continue; const v = nav.via(this.x, this.z, x, z); if (v) return v; } return null;
  }
  // gatto: corpo del giocatore; og: oggetti a terra; gente: umani in casa
  update(dt, c, { og, gente, attivo, giorno }) {
    const s = this.s, x0 = this.x, z0 = this.z, y0 = this.yaw; this.sopra = attivo && c.grounded && c.ground === s;
    if (this.st === 'base') { this.prox -= dt; if (this.prox < 0 && attivo && giorno && Math.hypot(c.x - this.x, c.z - this.z) < 9 && Math.abs(c.y - this.y) < 2.5) this.avvia(); }
    else {
      if (this.st === 'pulisce' && !this.sopra && (this.t -= dt) < 0) { this.st = 'torna'; this.via = null; }
      let want = 0; if (this.gira) { const q = Math.sign(this.gira) * Math.min(Math.abs(this.gira), dt * 7); this.yaw += q; this.gira -= q; if (Math.abs(this.gira) < .01) this.gira = 0; }
      else if (this.att > 0) this.att -= dt;
      else {
        if (!this.via) { this.via = this.meta(); if (!this.via) { this.att = .6; if (this.st === 'torna') { if ((this.perso = (this.perso || 0) + 1) > 20) this.aCasa(); } } else this.perso = 0; }
        if (this.via) {
          const p = this.via[0], dx = p[0] - this.x, dz = p[1] - this.z, d = Math.hypot(dx, dz), a = ang(this.yaw, Math.atan2(dx, dz)); if (d < .04) { this.via.shift(); if (!this.via.length) { this.via = null; if (this.st === 'torna') { this.arriva = true; } } }
          else if (Math.abs(a) > .12) this.yaw += Math.sign(a) * Math.min(Math.abs(a), dt * 2.6); else { this.yaw += a * Math.min(1, dt * 8); want = Math.min(this.sopra ? .62 : .42, .1 + d * 2); }
        }
      }
      // davanti al gatto o a un piede si ferma e cambia strada
      if (want) { const fx = this.x + Math.sin(this.yaw) * .07, fz = this.z + Math.cos(this.yaw) * .07, tocca = (x, z, r, y) => Math.abs(y - this.y) < .25 && Math.hypot(x - fx, z - fz) < r && (x - this.x) * Math.sin(this.yaw) + (z - this.z) * Math.cos(this.yaw) > 0; if (!this.sopra && attivo && tocca(c.x, c.z, R + .17, c.y)) { want = this.v = 0; this.gira = (Math.random() < .5 ? -1 : 1) * 1.7; this.via = null; this.ev('tocca', this); } else if (gente.some(h => h.on && tocca(h.x, h.z, R + .16, h.y))) { want = this.v = 0; this.gira = 1.9; this.via = null; } }
      this.v += (want - this.v) * Math.min(1, dt * 6); if (want) { const p = this.via[0], d = Math.hypot(p[0] - this.x, p[1] - this.z) || 1, q = Math.min(d, this.v * dt); this.x += (p[0] - this.x) / d * q; this.z += (p[1] - this.z) / d * q; }
      if (this.arriva) { this.arriva = false; this.st = 'rientra'; }
      if (this.st === 'rientra') { this.via = null; this.att = 1; const a = ang(this.yaw, BASE.yaw); this.yaw += a * Math.min(1, dt * 4); if (Math.abs(a) < .05) { const k = Math.min(1, dt * 3); this.x += (BASE.x - this.x) * k; this.z += (BASE.z - this.z) * k; if (Math.hypot(this.x - BASE.x, this.z - BASE.z) < .01) { this.aCasa(); this.prox = 170 + Math.random() * 120; this.ev('fermo', this); } } }
      for (const o of og.list) { if (o.broken || o.preso || Math.abs(o.x - this.x) > .4 || Math.abs(o.z - this.z) > .4 || Math.abs(o.y - this.y) > .09) continue; const dx = o.x - this.x, dz = o.z - this.z, d = Math.hypot(dx, dz) || .01; if (d < R + o.t.r * .9 && Math.hypot(o.vx, o.vz) < .5) og.impulso(o, dx / d, dz / d, o.t.ball ? .5 : .35); }
    }
    const dx = this.x - x0, dz = this.z - z0, dy = ang(y0, this.yaw); let girato = 0;
    if (dx || dz) this.posa();
    if (this.sopra) { // il passeggero viaggia con lui, se c'è posto
      const ca = Math.cos(dy), sa = Math.sin(dy), rx = c.x - x0, rz = c.z - z0, nx = this.x + rx * ca + rz * sa, nz = this.z - rx * sa + rz * ca; if (!c.hit(nx, c.y + .002, nz)) { c.x = nx; c.z = nz; girato = dy; }
      if (this.acceso) { const p = this.corsa; this.corsa += dt; if (p < 5 && this.corsa >= 5) this.ev('giro', this); }
    } else this.corsa = 0;
    const d = Math.hypot(this.x - c.x, this.z - c.z), vis = d < 24 && Math.abs(c.y - this.y) < 6; this.dist = Math.hypot(d, (c.y - this.y) * 1.6); this.g.visible = this.base.visible = vis;
    if (vis) { this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.yaw; const k = this.acceso ? 1 : 0; this.led += dt; this.sp[0].rotation.y += dt * 14 * k; this.sp[1].rotation.y -= dt * 14 * k; this.spia.emissiveIntensity = k ? 1.6 : .5 + Math.sin(this.led * 2) * .4; }
    return girato;
  }
}
