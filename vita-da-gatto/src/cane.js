// Otto, il cane della trattoria: gira per la strada, rincorre i gatti, ma sotto sotto vuole un amico.
import * as THREE from 'three';
import { Cat } from './cat.js';
import { CUCCIA } from './mondo.js';

const K = 1.95, rnd = (a, b) => a + Math.random() * (b - a), ang = (a, b) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d; };
// dove passeggia, e quanto è veloce quando rincorre: meno di qualsiasi gatto che corre
const GIRO = [[-18, 7.6], [-9.5, 8], [-3, 7.4], [1, 9.4], [9, 7.2], [17, 7.4], [9, 9.6], [-4, 10], [-12, 9.8]], CORSA = 4.55;
const VERSI = { dorme: 'sleep', riposa: 'sit', sotto: 'sit' };

export class Cane {
  constructor(scene, solids, nav, ev) {
    this.w = solids; this.nav = nav; this.ev = ev; this.mem = () => 0; this.cool = 0; this.ab = 0; this.v = 0; this.k = 0; this.dist = 99; this.parla = null;
    this.c = new Cat({ body: 'cane', coat: 'cane', shells: 6 }); this.c.group.scale.setScalar(K); scene.add(this.c.group); this.aCuccia();
  }
  get caccia() { return this.st === 'insegue'; }
  get amico() { return this.mem() >= 2; }
  aCuccia() { Object.assign(this, { x: CUCCIA.x, y: .1, z: CUCCIA.z, yaw: CUCCIA.yaw, st: 'riposa', t: 6, via: null, v: 0, gioco: false, parla: null }); }
  // interrompe ogni inseguimento, per esempio quando si torna a casa o al menu
  calma() { if (['insegue', 'allerta', 'sotto', 'saluta'].includes(this.st)) this.passa('riposa', 3); this.gioco = false; this.cool = Math.max(this.cool, 6); }
  passa(st, t) { this.st = st; this.t = t; this.via = null; this.n = 0; }
  bau(t = 'Bau!') { this.ab = .24; this.parla = t; this.pt = .7; this.ev('bau', this); }
  vai(x, z, r = 9) { const v = this.nav.via(this.x, this.z, x, z, r); this.via = v; return !!v; }
  // rumore forte vicino: se dorme si sveglia
  sente(p, r = 5) { if (this.st === 'dorme' && Math.hypot(p.x - this.x, p.z - this.z) < r && Math.abs(p.y - this.y) < 2) this.passa('riposa', 2); }
  // il gatto che si ferma e soffia lo mette in fuga, ma non due volte di fila
  soffiato(p) {
    const d = Math.hypot(p.x - this.x, p.z - this.z); if (d > 3.6 || Math.abs(p.y - this.y) > 1.3 || this.st === 'dorme' || this.st === 'scappa') return false;
    if (this.coraggio > 0) { this.bau(); return false; }
    const via = this.caccia; this.coraggio = 24; this.cool = 14; this.gioco = false; this.passa('scappa', 3.6); let b = null, bd = -1; for (const q of GIRO) { const a = Math.hypot(q[0] - p.x, q[1] - p.z), e = Math.hypot(q[0] - this.x, q[1] - this.z); if (e > 3 && e < 14 && a - e * .4 > bd) { bd = a - e * .4; b = q; } } if (b) this.vai(...b); this.ev('spaventato', this, via); return true;
  }
  gioca() { this.gioco = true; this.passa('allerta', .9); this.bau(); }
  // gesto di pace: si siede e guarda
  fermati(t = 4) { if (this.st !== 'dorme') this.passa('riposa', t); this.cool = Math.max(this.cool, 22); this.gioco = false; }

  nota(c, i, d, dy) {
    if (!i.gioco || i.nascosto || this.cool > 0 || i.occupato || dy > 1.15) return false;
    if (this.st === 'dorme') { if (d > (i.acquatta ? .4 : .7 + i.speed * .55) / i.furtivo) return false; } else { const a = Math.abs(ang(this.yaw, Math.atan2(c.x - this.x, c.z - this.z))); if (d > (i.acquatta ? 3.2 : 7.5) || (a > (i.acquatta ? 1 : 1.9) && d > (i.acquatta ? .8 : 2.2))) return false; }
    const ex = c.x - this.x, ey = c.y + .25 - this.y - .5, ez = c.z - this.z, e = Math.hypot(ex, ey, ez) || .01; return this.w.ray(this.x, this.y + .5, this.z, ex / e, ey / e, ez / e, e, s => s.wire || s.noCam) > e - .25;
  }

  update(dt, c, i) {
    const d = Math.hypot(c.x - this.x, c.z - this.z), dy = Math.abs(c.y - this.y); this.dist = d + dy; this.t -= dt; this.cool -= dt; this.coraggio = (this.coraggio || 0) - dt; this.ab -= dt; if (this.parla && (this.pt -= dt) < 0) this.parla = null;
    const notte = i.ora > 21.5 || i.ora < 6.5, verso = (x, z, k = 6) => this.yaw += ang(this.yaw, Math.atan2(x - this.x, z - this.z)) * Math.min(1, dt * k); let vel = 0, guarda = d < 6 && dy < 3, scodi = 0, coda = 0, apre = 0, lingua = 0;
    if (!i.gioco && this.st !== 'dorme' && (this.caccia || this.st === 'allerta')) this.calma();
    if (['cammina', 'riposa', 'dorme', 'annusa'].includes(this.st) && this.nota(c, i, d, dy)) { if (this.amico) { if (d < 4.5) { this.passa('saluta', rnd(6, 10)); this.cool = 26; this.bau('Uof!'); } } else { this.passa('allerta', 1.15); this.ev('vista', this); } }
    switch (this.st) {
      case 'dorme': guarda = false; if (this.t < 0 && !notte) this.passa('riposa', 3); break;
      case 'riposa': scodi = this.amico && d < 3 ? .7 : this.cool > 0 && d < 2.5 ? .35 : 0; apre = .25; lingua = 1; if (guarda && d < 3) verso(c.x, c.z, 3); if (this.t < 0) this.giro(notte); break;
      case 'annusa': if (this.t < 0) this.giro(notte); break;
      case 'cammina': vel = 1.15; if (!this.via) { if (this.cuccia) { this.cuccia = false; this.yaw += ang(this.yaw, CUCCIA.yaw) * Math.min(1, dt * 4); this.passa('dorme', rnd(35, 60)); } else this.passa(Math.random() < .55 ? 'annusa' : 'riposa', rnd(3, 7)); } break;
      case 'saluta': { scodi = 1; apre = .35; lingua = 1; if (i.nascosto || this.t < 0) { this.passa('riposa', 3); break; } this.rip = (this.rip || 0) - dt; if (d > 1.25) { if (this.rip < 0) { this.rip = .4; this.vai(c.x, c.z); } vel = d > 3 ? 2.6 : 1.2; } else { this.via = null; verso(c.x, c.z); } break; }
      case 'allerta': verso(c.x, c.z, 8); scodi = this.gioco ? 1 : 0; coda = .25; if (!this.n && this.t < .75) { this.n = 1; this.bau(); } else if (this.n === 1 && this.t < .35) { this.n = 2; this.bau(); } if (this.t < 0) { const g = this.gioco; this.passa('insegue', 0); this.dur = 0; this.alto = 0; this.rip = 0; this.bt = 1.4; this.gioco = g; this.ev('insegue', this); } break;
      case 'insegue': {
        this.dur += dt; apre = .5; lingua = 1; vel = CORSA * Math.min(1, .55 + this.dur * .45) * Math.max(.62, 1 - Math.max(0, this.dur - 4) * .08); scodi = this.gioco ? .8 : 0; if ((this.bt -= dt) < 0) { this.bt = rnd(1.1, 2.4); this.bau(caso(['Bau!', 'Bau bau!', 'Uof!'])); }
        if (i.nascosto) { this.smette('nascosto'); break; }
        const su = c.y > this.y + .8 || !this.nav.libera(c.x, c.z); this.alto = su ? this.alto + dt : Math.max(0, this.alto - dt * 2); const hx = this.x + Math.sin(this.yaw) * .45, hz = this.z + Math.cos(this.yaw) * .45;
        if (dy < .6 && this.dur > .5 && Math.min(d, Math.hypot(c.x - hx, c.z - hz)) < .42) { const g = this.gioco; this.gioco = false; this.v = 0; this.cool = 32; this.passa('lecca', 1.8); this.ev('preso', this, g); break; }
        if (this.alto > 2.4) { this.smette('alto'); break; } if (d > 9.5 || this.dur > 13) { this.smette('lontano'); break; }
        if ((this.rip -= dt) < 0) { this.rip = .22; this.vai(c.x, c.z, 14); } if (!this.via && su) { vel = 0; verso(c.x, c.z); } break; }
      case 'sotto': scodi = .4; apre = .3; lingua = 1; verso(c.x, c.z, 4); if (this.t < 5 - this.n * 1.1 && this.n < 4) { this.n++; this.bau(this.n > 2 ? 'Uff.' : 'Bau!'); } if (this.t < 0) this.giro(notte); break;
      case 'lecca': scodi = 1; apre = .45; lingua = 1; verso(c.x, c.z); if (this.t < 0) this.passa('riposa', 5); break;
      case 'scappa': vel = 4.2; coda = -1.15; guarda = false; if (this.t < 0 || !this.via) this.passa('riposa', 4); break;
    }
    // passo lungo il percorso
    let want = 0; if (vel && this.via?.length) { const p = this.via[0], dx = p[0] - this.x, dz = p[1] - this.z, e = Math.hypot(dx, dz), ult = this.via.length === 1; if (e < (ult ? .12 : .3)) { this.via.shift(); if (!this.via.length) this.via = null; want = vel; } else { want = vel; const q = ang(this.yaw, Math.atan2(dx, dz)); this.yaw += q * Math.min(1, dt * (vel > 3 ? 9 : 5)); const s = Math.min(e, this.v * Math.max(.25, Math.cos(Math.min(1.4, Math.abs(q)))) * dt); this.x += dx / e * s; this.z += dz / e * s; } }
    this.v += (want - this.v) * Math.min(1, dt * (want > 3 ? 3.5 : 7)); if (this.v < .02) this.v = 0;
    for (const h of i.gente) if (h.on && Math.abs(h.y - this.y) < 1) { const ex = this.x - h.x, ez = this.z - h.z, e = Math.hypot(ex, ez) || .01; if (e < .5) { const q = (.5 - e) * Math.min(1, dt * 8), nx = this.x + ex / e * q, nz = this.z + ez / e * q; if (this.nav.libera(nx, nz)) { this.x = nx; this.z = nz; } } }
    const g = this.w.ground(this.x, this.y + .45, this.z, .08, 1.2, s => s.wire || s.porta || s.y1 > this.y + .4); if (g.y > -50) this.y += (g.y - this.y) * Math.min(1, dt * 12);
    // disegno
    const k = this.c, vis = d < 42 && dy < 18, inq = vis && (d < 4 || !i.frusto || i.frusto.intersectsSphere(_s.set(_v.set(this.x, this.y + .4, this.z), 1.3))); k.group.visible = inq; if (!inq) return;
    k.setShells(d < 5 ? 2 : d < 11 ? 1 : 0); k.group.position.set(this.x, this.y, this.z); k.group.rotation.y = this.yaw; k.look = guarda && this.st !== 'annusa' ? (k.look || new THREE.Vector3()).set(c.x, c.y + .22, c.z) : null; k.wet = i.pioggia * .8;
    k.scodi = (k.scodi || 0) + (scodi - (k.scodi || 0)) * Math.min(1, dt * 6); k.coda = (k.coda || 0) + (coda - (k.coda || 0)) * Math.min(1, dt * 7); k.apre = this.ab > .04 ? 1 : apre; k.fuori = this.ab > 0 ? 0 : lingua * (.7 + .3 * Math.sin(k.t * 9));
    k.update(dt, { mode: this.v > .1 ? 'cammina' : this.st === 'annusa' ? 'eat' : VERSI[this.st] || 'fermo', speed: this.v / K }); if (this.ab > 0) { const q = Math.sin(Math.min(1, this.ab / .24) * Math.PI); k.b.head.rotation.x -= q * .3; k.b.neck.rotation.x -= q * .12; }
  }
  smette(come) { const g = this.gioco; this.gioco = false; this.cool = 20; this.passa(come === 'alto' ? 'sotto' : 'riposa', come === 'alto' ? 5 : 3); this.ev('seminato', this, come, g); }
  giro(notte) { if (notte || ++this.k % 5 === 0) { this.passa('cammina', 60); this.cuccia = this.vai(CUCCIA.x, CUCCIA.z); return; } const q = GIRO[Math.random() * GIRO.length | 0]; this.passa('cammina', 60); this.cuccia = false; this.vai(q[0] + rnd(-.8, .8), q[1] + rnd(-.5, .5)); }
}
const caso = l => l[Math.random() * l.length | 0], _v = new THREE.Vector3(), _s = new THREE.Sphere();
