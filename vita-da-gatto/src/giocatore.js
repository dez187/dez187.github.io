// Il gatto del giocatore: corsa, salti assistiti, arrampicate, equilibrio sui fili.
import * as THREE from 'three';
import { Body } from './physics.js';
import { Cat, BODIES } from './cat.js';

const G = 13.5, clamp = THREE.MathUtils.clamp;
const ang = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };

const _p = new THREE.Vector3(), _o = { x: 0, z: 0 };

export class Giocatore {
  constructor(scene, solids, ev) {
    this.cat = new Cat({ shells: 11 }); this.cat.group.scale.setScalar(1.15); scene.add(this.cat.group);
    this.b = new Body(solids, .14, .33); this.w = solids; this.ev = ev; this.yaw = 0; this.sp = 0; this.visY = 0; this.mode = 'stand'; this.act = 0; this.crouch = false; this.bal = 0; this.coy = 0; this.buf = 0; this.assist = null; this.stepAcc = 0; this.turn = 0; this.target = null; this.filo = null; this.peak = 0; this.stanco = 0; this.orlo = 0; this.balzo = false; this.vv = 0; this.pancia = 0; this.carica = 0;
  }
  // un corpo mobile (gatto o umano) spinge via il giocatore
  spingi(x, z, r) { const b = this.b, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz) || .01; if (d >= r) return false; const k = (r - d) / d; if (!b.scosta(dx * k, dz * k)) { b.scosta(dx * k, 0); b.scosta(0, dz * k); } return true; }
  get st() { return BODIES[this.cat.body].stats; }
  get pos() { return this.b; }
  metti(x, y, z, yaw = 0) { this.b.set(x, y, z); this.yaw = yaw; this.visY = y; this.sp = 0; this.assist = null; this.mode = 'stand'; this.bal = 0; this.filo = null; this.peak = y; this.carica = 0; }

  // cerca l'appoggio più sensato davanti: prima ciò che sta più in alto, poi oltre un vuoto
  cerca(yaw, preda) {
    const b = this.b, W = this.w, reach = this.st.jump + .42, run = this.st.run * .95, lim = (dist, dy, piu = 0) => { const up = Math.max(dy, 0) + .2 + piu, vy = Math.sqrt(2 * G * up), t = vy / G + Math.sqrt(2 * Math.max(.02, up - dy) / G); return { vy, t, v: dist / t }; };
    if (preda) { const d = Math.hypot(preda.x - b.x, preda.z - b.z), dy = preda.y - b.y; if (d < 3.6 && dy < reach && dy > -1.5) { const q = lim(d, dy, d * .14); if (q.v < run * 1.25) return { x: preda.x, y: preda.y, z: preda.z, ...q, preda: true }; } }
    // quanto spazio c'è sopra la testa: niente salti contro una mensola
    let lib = -1; const libero = () => { if (lib < 0) { lib = 0; while (lib < reach + .2 && !b.hit(b.x, b.y + lib + .1, b.z)) lib += .1; } return lib + .02; };
    let best = null, bs = 1e9;
    for (const off of [0, .16, -.16, .34, -.34]) {
      const sx = Math.sin(yaw + off), sz = Math.cos(yaw + off); let gap = false;
      for (let d = .15; d <= 4.1; d += .11) {
        const x = b.x + sx * d, z = b.z + sz * d; let top = -99, s = null;
        W.query(x - .05, b.y - 1.6, z - .05, x + .05, b.y + reach, z + .05, k => { if (k.y1 <= b.y + reach && k.y1 > top) { top = k.y1; s = k; } });
        const dy = top - b.y; if (dy < -.5) { gap = true; continue; }
        const su = dy > .25, oltre = gap && dy > -.5; if (!su && !oltre) continue;
        if (!s || b.hit(x, top + .01, z)) continue; const q = lim(d, dy); if (q.v > run) continue;
        if (dy - .25 > libero()) continue;
        const score = d + Math.abs(off) * 2.2 - (su ? Math.min(dy, 1) * .25 : 0) - (s.wire ? .25 : 0); if (score < bs) { bs = score; best = { x: s.wire && !s.wire.alongX ? s.wire.c : x, y: top, z: s.wire && s.wire.alongX ? s.wire.c : z, s, ...q }; } break;
      }
    }
    // si atterra un po' dentro l'appoggio, non in bilico sul bordo
    if (best && best.s && !best.s.wire) { const s = best.s, e = .2, cl = (v, a, c) => c - a < e * 2 ? (a + c) / 2 : clamp(v, a + e, c - e), x = cl(best.x, s.x0, s.x1), z = cl(best.z, s.z0, s.z1); if (Math.hypot(x - best.x, z - best.z) < .35 && !b.hit(x, best.y + .01, z)) { const q = lim(Math.hypot(x - b.x, z - b.z), best.y - b.y); if (q.v < run * 1.15) best = { ...best, x, z, ...q }; } }
    return best;
  }
  salta(dir, moving, preda) {
    const b = this.b, t = this.cerca(moving ? dir : this.yaw, preda); this.coy = 0; this.buf = 0; this.carica = 0; b.grounded = false; b.ground = null; this.peak = b.y;
    if (t) { const d = Math.hypot(t.x - b.x, t.z - b.z) || 1; this.yaw = d > .1 ? Math.atan2(t.x - b.x, t.z - b.z) : this.yaw; b.vy = t.vy; this.assist = { ...t, left: t.t + .12 }; this.balzo = !!t.preda; }
    else { const v = moving ? Math.max(this.sp, 2.2) : 0; b.vy = Math.sqrt(2 * G * this.st.jump * (moving ? .72 : .85)); b.vx = Math.sin(this.yaw) * v; b.vz = Math.cos(this.yaw) * v; this.assist = null; }
    if (this.filo) this.filo = null; this.ev('salto');
  }

  // i: {x,z (direzione nel mondo), m (0..1), corri, acquatta, salta, preda, blocca}
  update(dt, i) {
    const b = this.b, st = this.st, moving = i.m > .05 && !i.blocca, dir = Math.atan2(i.x, i.z); this.crouch = !!i.acquatta && b.grounded;
    this.buf = i.salta ? .14 : this.buf - dt; this.coy = b.grounded ? .12 : this.coy - dt;
    const onW = b.grounded && b.ground?.wire; let lean = 0;
    const stanco = this.stanco, top = (this.crouch ? 1.15 : i.corri && !stanco ? st.run : st.speed) * (stanco ? .8 : 1) * (onW ? .62 : 1), want = moving ? top * Math.min(1, i.m) : 0;
    if (!b.mantle) {
      if (b.grounded) {
        this.sp += (want - this.sp) * (1 - Math.exp(-dt * (want > this.sp ? 7 : 12)));
        if (moving) { const d = ang(this.yaw, dir), q = d * (1 - Math.exp(-dt * (onW ? 9 : 11))); this.yaw += q; this.turn += (clamp(d * 1.4, -1, 1) - this.turn) * Math.min(1, dt * 9); if (Math.abs(d) > 1.9) this.sp *= 1 - dt * 7; } else this.turn *= 1 - Math.min(1, dt * 8);
        b.vx = Math.sin(this.yaw) * this.sp; b.vz = Math.cos(this.yaw) * this.sp; b.vy = 0;
        // camminando ci si ferma sull'orlo: per scendere si insiste, si corre o si salta
        if (moving && !onW && !i.corri && this.sp > .2) { const q = .2, gx = b.x + Math.sin(this.yaw) * q, gz = b.z + Math.cos(this.yaw) * q; if (!this.w.query(gx - .1, b.y - .9, gz - .1, gx + .1, b.y + .3, gz + .1, () => true)) { this.orlo += dt; if (this.orlo < .45) { this.sp = 0; b.vx = b.vz = 0; } } else this.orlo = 0; } else if (!moving) this.orlo = 0; this.balzo = false;
        if (onW) this.sulFilo(dt, b.ground, moving, dir, i); else { if (this.filo) { this.fineFilo(); } this.bal = Math.max(0, this.bal - dt * 2); }
        // prima di staccare si carica sulle zampe: pochi centesimi, si vede ma non si aspetta
        if (i.blocca) this.carica = 0; else if (!this.assist && (this.buf > 0 || this.carica > 0)) { if (!this.carica) this.carica = .05; else if ((this.carica -= dt) <= 0) this.salta(dir, moving, i.preda); if (this.carica > 0) this.buf = .14; }
      } else {
        this.turn *= 1 - Math.min(1, dt * 6);
        if (this.assist) { const a = this.assist; a.left -= dt; const k = Math.max(a.left - .12, .03), ex = a.x - b.x, ez = a.z - b.z, v = Math.min(st.run * 1.4, Math.hypot(ex, ez) / k); const d = Math.hypot(ex, ez) || 1; if (d > .03) { b.vx = ex / d * v; b.vz = ez / d * v; } else b.vx = b.vz = 0; this.sp = v * .6; if (a.left < -.5) this.assist = null; }
        else if (moving) { const q = Math.min(1, dt * 3.4), v = Math.max(2.4, this.sp); b.vx += (Math.sin(dir) * v - b.vx) * q; b.vz += (Math.cos(dir) * v - b.vz) * q; this.yaw += ang(this.yaw, dir) * Math.min(1, dt * 5); }
        b.vy -= G * dt; if (b.vy < -17) b.vy = -17; if (this.buf > 0 && this.coy > 0 && b.vy < .1 && !i.blocca) this.salta(dir, moving, i.preda);
        // calamita verso il filo quando ci si cade sopra
        if (b.vy < 0 && b.ignoreWire <= 0) this.w.query(b.x - .42, b.y - .5, b.z - .42, b.x + .42, b.y + .02, b.z + .42, s => { if (!s.wire) return; const k = Math.min(1, dt * 14); if (s.wire.alongX) b.z += (s.wire.c - b.z) * k; else b.x += (s.wire.c - b.x) * k; return true; });
      }
    }
    if (b.y > this.peak) this.peak = b.y; const vy0 = b.vy, was = b.grounded, x0 = b.x, z0 = b.z; b.mantleMax = .52; b.move(dt, moving || this.assist);
    if (b.grounded && !b.mantle && !onW && !b.ground?.wire && (this.mode === 'stand' || this.mode === 'swipe')) { b.sporge(this.yaw, .29, .07, .1, .32); b.sporge(this.yaw, -.24, .05, .12, .26); }
    // contro un ostacolo il gatto si ferma davvero, invece di correre sul posto
    const ver = Math.hypot(b.x - x0, b.z - z0) / Math.max(dt, .001); this.vv += (ver - this.vv) * (1 - Math.exp(-dt * 16)); if (b.grounded && was && this.sp > .5 && ver < this.sp * .35) this.sp += (ver - this.sp) * (1 - Math.exp(-dt * 10));
    if (b.mantle && !this.wasM) this.ev('arrampica'); this.wasM = !!b.mantle;
    if (b.grounded && !was) { this.assist = null; const c = this.peak - b.y; this.ev('atterra', c); this.peak = b.y; this.cat.impatto(-vy0); this.sp = Math.hypot(b.vx, b.vz) * clamp(1.05 + vy0 * .04, .55, .8); }
    if (b.grounded) this.peak = b.y;
    // confini del quartiere
    b.x = clamp(b.x, -27, 44.4); b.z = clamp(b.z, -8.9, 24.3); if (b.y < -3) this.metti(b.x, .5, b.z, this.yaw);
    this.visY += b.y - this.visY > 1 || b.y - this.visY < -1 ? b.y - this.visY : (b.y - this.visY) * (1 - Math.exp(-dt * (b.grounded ? 22 : 60)));
    if (b.grounded && this.sp > .3) { const m = this.cat.phase < .5 ? 0 : 1; if (m !== this.stepAcc) { this.stepAcc = m; if (!m || this.sp < 4) this.ev('passo', b.ground); } } // il rumore segue le zampe
    if (this.filo) lean = Math.sin(performance.now() / 130) * this.bal * .5 + this.segno * this.bal * .35; if (this.mode === 'struscia') lean = Math.sin(performance.now() / 210) * .3;
    this.target = b.grounded && !i.blocca ? this.cerca(moving ? dir : this.yaw, i.preda) : null;
    const c = this.cat; c.group.position.set(b.x, this.visY, b.z); c.group.rotation.y = this.yaw;
    const mode = this.mode === 'pancia' ? 'sleep' : this.mode === 'struscia' || this.mode === 'soffia' ? 'stand' : this.mode !== 'stand' ? this.mode : !b.grounded && (this.coy < -.02 || b.vy > .5) ? 'air' : 'stand';
    // sotto un ripiano basso si cammina a testa china
    const sx = Math.sin(this.yaw) * .2, sz = Math.cos(this.yaw) * .2, basso = b.grounded && !!this.w.query(Math.min(b.x, b.x + sx) - .06, b.y + .34, Math.min(b.z, b.z + sz) - .06, Math.max(b.x, b.x + sx) + .06, b.y + .48, Math.max(b.z, b.z + sz) + .06, s => !s.wire && s.y0 > b.y + .32);
    c.update(dt, { basso, mode, carica: b.grounded && this.carica > 0 ? 1 : 0, speed: b.grounded ? Math.min(this.sp, this.vv + .05) / 1.15 : 0, vy: b.mantle ? 3 : b.vy, crouch: this.crouch || this.mode === 'soffia', turn: this.turn, lean, act: this.act });
    this.ritrai(dt);
    this.pancia += ((this.mode === 'pancia' ? 1 : 0) - this.pancia) * (1 - Math.exp(-dt * 7)); const p = this.pancia, q = p * 2.75 + (p > .5 ? Math.sin(performance.now() / 260) * .18 : 0); c.inner.rotation.z = p > .004 ? q : 0; c.inner.position.y = p > .004 ? .2 * p : 0;
  }
  // dove il corpo non ha spazio per scostarsi, il gatto disegnato si tira indietro: il muso non entra nei mobili
  ritrai(dt) {
    const c = this.cat, b = this.b, o = this.rit || (this.rit = { x: 0, z: 0 }); let X = 0, Z = 0;
    if (b.grounded && this.mode !== 'eat' && this.mode !== 'scratch' && this.mode !== 'pancia') {
      c.group.updateMatrixWorld(true); _p.set(0, 0, .02); c.b.head.localToWorld(_p); b.fuori(_p.x, _p.y, _p.z, .05, _o); const l = Math.hypot(_o.x, _o.z), k = l > .2 ? .2 / l : 1; X = _o.x * k; Z = _o.z * k;
    }
    const su = Math.hypot(X, Z) > Math.hypot(o.x, o.z), q = 1 - Math.exp(-dt * (su ? 45 : 9)); o.x += (X - o.x) * q; o.z += (Z - o.z) * q; c.group.position.x += o.x; c.group.position.z += o.z;
  }
  sulFilo(dt, s, moving, dir, i) {
    const b = this.b, w = s.wire, al = w.alongX, k = Math.min(1, dt * 10); if (!this.filo || this.filo.w !== w) { if (this.filo) this.fineFilo(); this.filo = { w, a: 1e9, z: -1e9 }; this.segno = Math.random() < .5 ? 1 : -1; this.ev('filo'); }
    const u = al ? b.x : b.z; this.filo.a = Math.min(this.filo.a, u); this.filo.z = Math.max(this.filo.z, u);
    if (al) { b.z += (w.c - b.z) * k; b.vz = 0; } else { b.x += (w.c - b.x) * k; b.vx = 0; }
    // si procede lungo il filo: la direzione si aggancia all'asse
    if (moving) { const f = al ? Math.sin(dir) : Math.cos(dir), sg = Math.sign(f) || 1, t = al ? (sg > 0 ? Math.PI / 2 : -Math.PI / 2) : (sg > 0 ? 0 : Math.PI); this.yaw += ang(this.yaw, t) * Math.min(1, dt * 12); const v = this.sp * Math.min(1, Math.abs(f) * 1.5) * sg; if (al) b.vx = v; else b.vz = v; }
    const v = Math.abs(al ? b.vx : b.vz), fast = i.corri ? .62 : .17; this.bal = clamp(this.bal + dt * (moving ? fast * (v / 2.4) / this.st.balance - (i.acquatta ? .35 : .06) : -.55), 0, 1.01);
    if (this.bal > 1) { b.ignoreWire = .7; b.grounded = false; const o = this.segno * 1.1; if (al) b.vz = o; else b.vx = o; b.vy = .6; this.bal = .2; this.filo = null; this.ev('scivola'); }
  }
  fineFilo() { const f = this.filo, p = f.w.pts, al = f.w.alongX, L = Math.abs(al ? p[p.length - 1].x - p[0].x : p[p.length - 1].z - p[0].z); if (f.z - f.a > L * .78) this.ev('filoFatto', f.w.name); this.filo = null; }
}
