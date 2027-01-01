// Fisica leggera: il mondo è fatto di scatole allineate agli assi (AABB).
// Il gatto è una scatoletta che sale i gradini, si arrampica sui bordi e cammina sui fili.

const CELL = 2;
const key = (i, j) => (i + 512) * 2048 + (j + 512);

export class Solids {
  constructor() { this.grid = new Map(); this.all = []; this.stamp = 0; }

  add(s) {
    s._q = 0;
    this.all.push(s);
    for (let i = Math.floor(s.x0 / CELL); i <= Math.floor(s.x1 / CELL); i++)
      for (let j = Math.floor(s.z0 / CELL); j <= Math.floor(s.z1 / CELL); j++) {
        const k = key(i, j);
        let c = this.grid.get(k);
        if (!c) this.grid.set(k, c = []);
        c.push(s);
      }
    return s;
  }

  // sposta un solido già presente (serve solo a chi si muove: pochi e piccoli)
  muovi(s, x0, x1, z0, z1) {
    const f = v => Math.floor(v / CELL), stesse = f(s.x0) === f(x0) && f(s.x1) === f(x1) && f(s.z0) === f(z0) && f(s.z1) === f(z1);
    if (!stesse) for (let i = f(s.x0); i <= f(s.x1); i++) for (let j = f(s.z0); j <= f(s.z1); j++) { const c = this.grid.get(key(i, j)), k = c ? c.indexOf(s) : -1; if (k >= 0) c.splice(k, 1); }
    s.x0 = x0; s.x1 = x1; s.z0 = z0; s.z1 = z1;
    if (!stesse) for (let i = f(x0); i <= f(x1); i++) for (let j = f(z0); j <= f(z1); j++) { const k = key(i, j); let c = this.grid.get(k); if (!c) this.grid.set(k, c = []); c.push(s); }
  }

  // Chiama fn per ogni solido che tocca il volume; se fn ritorna true si ferma.
  query(x0, y0, z0, x1, y1, z1, fn) {
    const st = ++this.stamp;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const c = this.grid.get(key(i, j));
        if (!c) continue;
        for (const s of c) {
          if (s._q === st) continue;
          s._q = st;
          if (s.off) continue;
          if (s.x0 < x1 && s.x1 > x0 && s.y0 < y1 && s.y1 > y0 && s.z0 < z1 && s.z1 > z0)
            if (fn(s)) return s;
        }
      }
    return null;
  }

  // Raggio contro i solidi: ritorna la distanza libera (max se nulla).
  ray(ox, oy, oz, dx, dy, dz, max, skip) {
    let best = max;
    const ex = ox + dx * max, ey = oy + dy * max, ez = oz + dz * max;
    this.query(Math.min(ox, ex) - .01, Math.min(oy, ey) - .01, Math.min(oz, ez) - .01,
      Math.max(ox, ex) + .01, Math.max(oy, ey) + .01, Math.max(oz, ez) + .01, s => {
        if (skip && skip(s)) return;
        let t0 = 0, t1 = best;
        for (const [o, d, a, b] of [[ox, dx, s.x0, s.x1], [oy, dy, s.y0, s.y1], [oz, dz, s.z0, s.z1]]) {
          if (Math.abs(d) < 1e-7) { if (o < a || o > b) return; continue; }
          let u = (a - o) / d, v = (b - o) / d;
          if (u > v) [u, v] = [v, u];
          if (u > t0) t0 = u;
          if (v < t1) t1 = v;
          if (t0 > t1) return;
        }
        if (t0 < best && t0 > 0) best = t0;
      });
    return best;
  }

  // Altezza del primo appoggio sotto un punto.
  ground(x, y, z, r = .05, depth = 40, skip) {
    let top = -Infinity, hit = null;
    this.query(x - r, y - depth, z - r, x + r, y + .05, z + r, s => {
      if (skip && skip(s)) return;
      if (s.y1 <= y + .05 && s.y1 > top) { top = s.y1; hit = s; }
    });
    return { y: top, s: hit };
  }
}

const STEP = .24;

export class Body {
  constructor(solids, r, h) {
    this.w = solids; this.r = r; this.h = h;
    this.x = this.y = this.z = 0;
    this.vx = this.vy = this.vz = 0;
    this.grounded = false; this.ground = null;
    this.ignoreWire = 0;
    this.mantle = null;      // {y, t} arrampicata in corso
    this.mantleMax = .5;
    this.stepUp = 0;         // salto visivo da ammorbidire
    this.landed = 0;         // velocità d'impatto dell'ultimo atterraggio
  }

  hit(x, y, z, extra) {
    const r = this.r, self = this;
    return this.w.query(x - r, y, z - r, x + r, y + this.h, z + r, s => {
      if (s.wire && (self.ignoreWire > 0 || s.y1 > self.y + .12)) return false;
      if (extra && extra(s)) return false;
      return true;
    });
  }

  set(x, y, z) {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0; this.mantle = null; this.grounded = false;
  }

  move(dt, climb) {
    this.landed = 0;
    if (this.ignoreWire > 0) this.ignoreWire -= dt;
    if (this.mantle) {
      const m = this.mantle;
      m.t += dt;
      this.y += (m.y - this.y) * Math.min(1, dt * 16);
      if (m.t > .22 || m.y - this.y < .015) {
        this.y = m.y + .001;
        const nx = this.x + m.dx * .13, nz = this.z + m.dz * .13;
        if (!this.hit(nx, this.y, nz)) { this.x = nx; this.z = nz; }
        this.mantle = null; this.vy = 0; this.grounded = true;
      }
      return;
    }
    const d = Math.hypot(this.vx, this.vy, this.vz) * dt;
    const n = Math.max(1, Math.ceil(d / .09));
    const h = dt / n;
    for (let i = 0; i < n && !this.mantle; i++) this.sub(h, climb);
  }

  // muso e coda sporgono dalla scatoletta: se finiscono in un ostacolo alto si scosta il corpo
  sporge(yaw, d, r, h0, h1) {
    const px = this.x + Math.sin(yaw) * d, pz = this.z + Math.cos(yaw) * d; let ox = 0, oz = 0;
    this.w.query(px - r, this.y + h0, pz - r, px + r, this.y + h1, pz + r, s => {
      if (s.wire || s.y1 <= this.y + STEP + .03) return;
      const a = s.x0 - (px + r), b = s.x1 - (px - r), c = s.z0 - (pz + r), e = s.z1 - (pz - r), mx = -a < b ? a : b, mz = -c < e ? c : e;
      // si esce dal lato in cui sta il corpo, non attraverso il muro
      const fx = this.x <= s.x0 || this.x >= s.x1, fz = this.z <= s.z0 || this.z >= s.z1;
      if (fx && (!fz || Math.abs(mx) <= Math.abs(mz))) { const v = this.x <= s.x0 ? a : b; if (Math.abs(v) > Math.abs(ox)) ox = v; }
      else if (fz) { const v = this.z <= s.z0 ? c : e; if (Math.abs(v) > Math.abs(oz)) oz = v; }
    });
    if (ox) this.scosta(ox, 0); if (oz) this.scosta(0, oz); return ox || oz;
  }
  // quanto va spostata una pallina (il muso) per uscire dagli ostacoli, sempre verso il lato dove sta il corpo
  fuori(px, py, pz, r, out) {
    out.x = out.z = 0;
    for (let k = 0; k < 2; k++) {
      const X = px + out.x, Z = pz + out.z; let v = 0, asse = 0;
      this.w.query(X - r, py - r, Z - r, X + r, py + r, Z + r, s => {
        if (s.wire) return; const fx = this.x <= s.x0 || this.x >= s.x1, fz = this.z <= s.z0 || this.z >= s.z1; if (!fx && !fz) return;
        const a = this.x <= s.x0 ? s.x0 - X - r : s.x1 - X + r, b = this.z <= s.z0 ? s.z0 - Z - r : s.z1 - Z + r, suX = fx && (!fz || Math.abs(a) <= Math.abs(b)), d = suX ? a : b;
        if (Math.abs(d) > Math.abs(v)) { v = d; asse = suX ? 0 : 1; }
      });
      if (!v) break; if (asse) out.z += v; else out.x += v;
    }
    return out;
  }
  scosta(dx, dz) {
    const q = .1, x = this.x + Math.max(-q, Math.min(q, dx)), z = this.z + Math.max(-q, Math.min(q, dz)), r = this.r;
    if (this.hit(x, this.y + .001, z)) return false;
    if (this.grounded && !this.w.query(x - r * .5, this.y - .3, z - r * .5, x + r * .5, this.y + .02, z + r * .5, () => true)) return false;
    this.x = x; this.z = z; return true;
  }

  sub(dt, climb) {
    const was = this.grounded;
    this.axis(this.vx * dt, 0, climb);
    if (this.mantle) return;
    this.axis(0, this.vz * dt, climb);
    if (this.mantle) return;

    const dy = this.vy * dt;
    let ny = this.y + dy;
    const r = this.r;
    this.grounded = false;
    if (dy <= 0) {
      let top = -Infinity, g = null;
      const snap = was && this.vy <= 0 ? STEP : 0;
      this.w.query(this.x - r, ny - snap - .002, this.z - r, this.x + r, this.y + .02, this.z + r, s => {
        if (s.wire && this.ignoreWire > 0) return;
        if (s.y1 <= this.y + .021 && s.y1 > top) { top = s.y1; g = s; }
      });
      if (g) {
        if (!was) this.landed = -this.vy;
        const drop = this.y - (top + .001);
        if (was && drop > .03) this.stepUp -= drop;
        ny = top + .001; this.vy = 0; this.grounded = true; this.ground = g;
      }
    } else if (this.hit(this.x, ny, this.z)) { ny = this.y; this.vy = 0; }
    this.y = ny;
  }

  axis(dx, dz, climb) {
    if (!dx && !dz) return;
    const nx = this.x + dx, nz = this.z + dz;
    let top = -Infinity, any = false;
    const r = this.r;
    this.w.query(nx - r, this.y, nz - r, nx + r, this.y + this.h, nz + r, s => {
      if (s.wire && (this.ignoreWire > 0 || s.y1 > this.y + .12)) return;
      any = true; if (s.y1 > top) top = s.y1;
    });
    if (!any) { this.x = nx; this.z = nz; return; }
    const rise = top - this.y;
    if (this.grounded && rise <= STEP && !this.hit(nx, top + .002, nz)) {
      this.stepUp += rise; this.x = nx; this.z = nz; this.y = top + .002; return;
    }
    if (climb && !this.grounded && this.vy < 3 && rise <= this.mantleMax && rise > 0
      && !this.hit(nx + Math.sign(dx) * .06, top + .004, nz + Math.sign(dz) * .06)
      && !this.hit(this.x, top + .004, this.z)
      && !this.w.query(this.x - r, this.y + this.h, this.z - r, this.x + r, top + this.h, this.z + r, s => !s.wire)) {
      this.mantle = { y: top + .003, t: 0, dx: Math.sign(dx), dz: Math.sign(dz) };
      this.vy = 0; return;
    }
    if (dx) this.vx = 0; else this.vz = 0;
  }
}
