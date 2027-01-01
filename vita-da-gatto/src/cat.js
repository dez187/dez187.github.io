// Il gatto: corpo organico generato da una funzione di distanza, ossa, pelo a gusci,
// mantelli disegnati nello shader e animazione procedurale con zampe in IK.
import * as THREE from 'three';

export const BODIES = {
  strada: {
    name: 'Randagio', tag: 'Secco, furbo, nato sui tetti',
    shape: { leg: 1.05, g: .8, chest: .86, belly: 0, neck: .85, head: .97, cheek: .0, tail: .8, wide: .88, fur: .6 },
    stats: { speed: 3.5, run: 6.0, jump: 1.42, balance: 1.9, push: .8, stealth: 1.7, hunger: .65, tire: 1.0, sleep: 1, scratch: 1 },
    perks: ['Equilibrio perfetto sui fili', 'Topi e uccellini lo sentono tardi', 'Gli basta poco cibo'],
    bars: { Salto: 3, Scatto: 3, Equilibrio: 5, Silenzio: 5, Stazza: 1 }
  },
  atleta: {
    name: 'Atletico', tag: 'Tutto molle e muscoli',
    shape: { leg: 1.12, g: .93, chest: 1.06, belly: 0, neck: 1, head: 1, cheek: .25, tail: 1, wide: 1, fur: .7 },
    stats: { speed: 3.9, run: 7.4, jump: 1.85, balance: 1.2, push: 1.2, stealth: 1.0, hunger: 1.35, tire: .8, sleep: 1, scratch: 1.2 },
    perks: ['Salta più in alto di tutti', 'Scatto velocissimo', 'Ha fame più spesso'],
    bars: { Salto: 5, Scatto: 5, Equilibrio: 3, Silenzio: 3, Stazza: 3 }
  },
  casa: {
    name: 'Di casa', tag: 'Morbido, ben nutrito, irresistibile',
    shape: { leg: .88, g: 1.3, chest: 1.16, belly: 1, neck: 1.25, head: 1.08, cheek: 1, tail: 1.45, wide: 1.25, fur: 1.25 },
    stats: { speed: 3.0, run: 5.0, jump: 1.25, balance: .75, push: 2.4, stealth: .8, hunger: 1.0, tire: .9, sleep: 2, scratch: 2 },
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
  lattea:   { name: 'Via Lattea', p: 9, c: ['#1b1740', '#5b3aa0', '#2f8fc8'], eye: '#a8f0ff', need: { stat: 'tesori', n: 14 }, how: 'Trova tutti i 14 tesori' }
};

/* ---------- scheletro ---------- */
function skeleton(s) {
  const L = .2 * s.leg, T = L + .036, w = s.wide;
  const j = {
    hips: [0, T, -.15], spine: [0, T + .006, -.01], chest: [0, T, .11],
    neck: [0, T + .03, .172], head: [0, T + .1, .232],
    earL: [.036, T + .145, .226], earR: [-.036, T + .145, .226]
  };
  let y = T + .018, z = -.212;
  for (let i = 0; i < 6; i++) { j['tail' + i] = [0, y, z]; y += .006; z -= .062; }
  j.tailEnd = [0, y, z];
  for (const [k, m] of [['L', 1], ['R', -1]]) {
    j['sh' + k] = [.05 * w * m, L, .122]; j['el' + k] = [.054 * w * m, L * .52, .098]; j['pw' + k] = [.052 * w * m, .026, .125];
    j['hp' + k] = [.054 * w * m, L + .008, -.152]; j['kn' + k] = [.066 * w * m, L * .6, -.112];
    j['hk' + k] = [.062 * w * m, .074, -.202]; j['ft' + k] = [.062 * w * m, .02, -.172];
  }
  return j;
}
const PARENT = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', earL: 'head', earR: 'head',
  tail0: 'hips', tail1: 'tail0', tail2: 'tail1', tail3: 'tail2', tail4: 'tail3', tail5: 'tail4',
  shL: 'chest', elL: 'shL', pwL: 'elL', shR: 'chest', elR: 'shR', pwR: 'elR',
  hpL: 'hips', knL: 'hpL', hkL: 'knL', hpR: 'hips', knR: 'hpR', hkR: 'knR' };
const BONES = Object.keys(PARENT);

/* ---------- forma ---------- */
function prims(s, j) {
  const P = [], g = s.g, c = s.chest, h = s.head, tl = s.tail;
  const add = (bone, a, b, ra, rb) => P.push({ bone: BONES.indexOf(bone), a, b, ra, rb, side: 0 });
  const off = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  add('hips', j.hips, off(j.spine, 0, 0, -.02), .064 * g, .06 * g);
  add('spine', off(j.spine, 0, 0, -.02), off(j.chest, 0, 0, -.03), .06 * g, .066 * (g + c) / 2);
  add('chest', off(j.chest, 0, -.004, -.03), off(j.chest, 0, -.002, .032), .068 * c, .058 * c);
  if (s.belly) {
    add('spine', off(j.spine, 0, -.03, -.05), off(j.spine, 0, -.026, .05), .08, .074);
    add('hips', off(j.hips, 0, -.036, .03), off(j.hips, 0, -.03, .05), .07, .07);
  }
  add('neck', off(j.neck, 0, -.022, -.01), off(j.head, 0, -.02, -.012), .048 * s.neck, .046 * s.neck);
  const H = j.head;
  add('head', off(H, 0, .01, .0), off(H, 0, .006, .016), .055 * h, .053 * h);
  add('head', off(H, .02, -.008, .018), off(H, -.02, -.008, .018), .041 * h, .041 * h);
  if (s.cheek) for (const m of [1, -1]) add('head', off(H, .034 * m, -.018, .012), off(H, .03 * m, -.02, .02), .031 * (1 + .2 * s.cheek), .028);
  add('head', off(H, .010, -.018, .05), off(H, .009, -.02, .064), .022 * h, .0165 * h);
  add('head', off(H, -.010, -.018, .05), off(H, -.009, -.02, .064), .022 * h, .0165 * h);
  add('head', off(H, 0, .008, .046), off(H, 0, -.008, .068), .017, .010);
  add('head', off(H, 0, -.034, .044), off(H, 0, -.034, .056), .014, .012);
  for (const [k, m] of [['L', 1], ['R', -1]]) {
    const E = j['ear' + k];
    add('ear' + k, off(E, 0, -.006, .002), off(E, .014 * m, .06, .0), .025, .004);
    add('ear' + k, off(E, -.012 * m, -.004, .004), off(E, .012 * m, .05, .002), .016, .004);
    const fr = .9 + .1 * g;
    add('sh' + k, off(j['sh' + k], 0, .012, 0), j['el' + k], .036 * fr * c, .0245 * fr);
    add('el' + k, j['el' + k], off(j['pw' + k], 0, .012, 0), .0235 * fr, .0175 * fr);
    add('pw' + k, off(j['pw' + k], 0, -.002, .002), off(j['pw' + k], 0, -.005, .022), .0195 * fr, .0185 * fr);
    add('hp' + k, off(j['hp' + k], 0, -.004, .004), j['kn' + k], .051 * (.55 + .45 * g), .034 * fr);
    add('kn' + k, j['kn' + k], j['hk' + k], .030 * fr, .0165 * fr);
    add('hk' + k, j['hk' + k], off(j['ft' + k], 0, .004, .004), .0155 * fr, .0165 * fr);
    add('hk' + k, off(j['ft' + k], 0, .001, .006), off(j['ft' + k], 0, 0, .03), .018 * fr, .018 * fr);
  }
  for (let i = 0; i < 6; i++) {
    const a = j['tail' + i], b = i < 5 ? j['tail' + (i + 1)] : j.tailEnd;
    const r = t => tl * (.0165 + .004 * Math.sin(t * 2.6)) * (i === 5 && t > .9 ? .8 : 1);
    add('tail' + i, a, b, r(i / 6), r((i + 1) / 6));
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
  const bx = ax - d[0] * t, by = ay - d[1] * t, bz = az - d[2] * t;
  return Math.sqrt(bx * bx + by * by + bz * bz) - (p.ra + (p.rb - p.ra) * t);
}
const K = .02;
function field(P, x, y, z) {
  let m = 1;
  for (let i = 0; i < P.length; i++) {
    const d = pd(P[i], x, y, z), h = K - Math.abs(m - d);
    m = (d < m ? d : m) - (h > 0 ? h * h / K * .25 : 0);
  }
  return m;
}

const geoCache = {};
function buildGeometry(body) {
  if (geoCache[body]) return geoCache[body];
  const s = BODIES[body].shape, j = skeleton(s), P = prims(s, j), C = .0078;
  const lo = [-.15, -.012, -.63], n = [Math.ceil(.3 / C), Math.ceil((s.leg * .2 + .29) / C), Math.ceil(1.0 / C)];
  const [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), id = (i, k, l) => i + nx * (k + ny * l);
  const B = 5, lim = C * B * .9 + K;
  for (let l = 0; l < nz; l += B) for (let k = 0; k < ny; k += B) for (let i = 0; i < nx; i += B) {
    const c = field(P, lo[0] + (i + B / 2 - .5) * C, lo[1] + (k + B / 2 - .5) * C, lo[2] + (l + B / 2 - .5) * C);
    const far = Math.abs(c) > lim;
    for (let c3 = l; c3 < Math.min(nz, l + B); c3++) for (let c2 = k; c2 < Math.min(ny, k + B); c2++) for (let c1 = i; c1 < Math.min(nx, i + B); c1++)
      F[id(c1, c2, c3)] = far ? c : field(P, lo[0] + c1 * C, lo[1] + c2 * C, lo[2] + c3 * C);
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
    map[id(i, k, l)] = pos.length / 3;
    pos.push(lo[0] + (i + sx / q) * C, lo[1] + (k + sy / q) * C, lo[2] + (l + sz / q) * C);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) for (let k = 1; k < ny - 1; k++) for (let i = 1; i < nx - 1; i++) {
    const o = F[id(i, k, l)] < 0;
    if (o !== F[id(i + 1, k, l)] < 0) quad(map[id(i, k - 1, l - 1)], map[id(i, k, l - 1)], map[id(i, k, l)], map[id(i, k - 1, l)], o);
    if (o !== F[id(i, k + 1, l)] < 0) quad(map[id(i - 1, k, l - 1)], map[id(i - 1, k, l)], map[id(i, k, l)], map[id(i, k, l - 1)], o);
    if (o !== F[id(i, k, l + 1)] < 0) quad(map[id(i - 1, k - 1, l)], map[id(i, k - 1, l)], map[id(i, k, l)], map[id(i - 1, k, l)], o);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = .003;
  const bd = new Float32Array(BONES.length);
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let a = field(P, x + e, y, z) - field(P, x - e, y, z), b = field(P, x, y + e, z) - field(P, x, y - e, z), c = field(P, x, y, z + e) - field(P, x, y, z - e);
    const q = 1 / (Math.hypot(a, b, c) || 1); nor[i * 3] = a * q; nor[i * 3 + 1] = b * q; nor[i * 3 + 2] = c * q;
    bd.fill(9);
    for (const p of P) { if (p.side && p.side * x < -.004) continue; const d = Math.max(0, pd(p, x, y, z)); if (d < bd[p.bone]) bd[p.bone] = d; }
    const top = [...bd.keys()].sort((u, w) => bd[u] - bd[w]).slice(0, 4);
    let sum = 0; const ws = top.map(t => { const r = 1 / Math.pow(bd[t] + .009, 4); sum += r; return r; });
    for (let t = 0; t < 4; t++) { si[i * 4 + t] = top[t]; sw[i * 4 + t] = ws[t] / sum; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .2, 0), 1);
  return geoCache[body] = { g, j, s };
}

/* ---------- mantello ---------- */
const COAT_GLSL = `
uniform vec3 uC1,uC2,uC3; uniform int uPat; uniform float uShell,uWet,uT; uniform vec3 uHead; uniform float uTorso;
varying vec3 vBP;
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.6+vn(p*2.1)*.28+vn(p*4.3)*.12;}
vec3 coat(vec3 p){
 vec3 h=p-uHead; float n=fb(p*22.); float belly=1.-smoothstep(uTorso-.085,uTorso-.03,p.y+n*.02);
 bool isHead=p.z>uHead.z-.07&&p.y>uHead.y-.06; bool tail=p.z<-.235;
 float muz=1.-smoothstep(.022,.04,length((h-vec3(0.,-.026,.062))*vec3(.8,1.,1.)));
 float legs=1.-smoothstep(uTorso-.1,uTorso-.07,p.y);
 vec3 c=uC1;
 if(uPat==0){ c=mix(uC1,uC3,belly*.35+muz*.25); c=mix(c,uC2,smoothstep(.5,.8,n)*.3); }
 else if(uPat==1||uPat==5){
  float s;
  if(tail) s=sin(p.z*150.+n*2.);
  else if(isHead){ s=h.z<.045? sin(abs(h.x)*210.+1.2)*smoothstep(.005,.03,h.y): -1.; s=max(s,(abs(h.x)>.03&&h.z>-.02)?sin(h.y*190.+abs(h.x)*60.)*.85:-1.); }
  else if(p.y<uTorso-.07) s=sin(p.y*165.+n*4.)*.9;
  else s=sin(p.z*92.+n*9.+abs(p.x)*16.);
  float spine=smoothstep(.022,.006,abs(p.x))*step(uTorso,p.y)*step(p.z,uHead.z-.06);
  if(uPat==5&&!tail&&!isHead){ vec3 q=p*vec3(34.,34.,26.); q+=n*1.2; float d=9.; vec3 i=floor(q);
   for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int e=-1;e<=1;e++){vec3 o=vec3(a,b,e);vec3 r=o+vec3(h31(i+o),h31(i+o+7.),h31(i+o+13.))-fract(q);d=min(d,length(r));}
   s=smoothstep(.5,.38,d)*(1.-.55*smoothstep(.24,.12,d))*2.-1.; }
  c=mix(uC1,uC2,smoothstep(.05,.6,s)*.85*(1.-belly*.6)); c=mix(c,uC2,spine*.7);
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
 else { float a=fb(p*9.+uT*.05); c=mix(uC1,uC2,smoothstep(.35,.65,a)); c=mix(c,uC3,smoothstep(.55,.8,fb(p*12.-uT*.04))); }
 return c; }
`;
const EMIT_GLSL = `
 if(uPat==9){ vec3 q=floor(vBP*260.); float s=step(.986,h31(q)); totalEmissiveRadiance+=vec3(.9,.95,1.)*s*(.6+.4*sin(uT*3.+h31(q+4.)*40.))+coat(vBP)*.25; }
`;

export class Cat {
  constructor({ body = 'atleta', coat = 'rosso', shells = 10 } = {}) {
    this.group = new THREE.Group();
    this.inner = new THREE.Group(); this.group.add(this.inner);
    this.shellN = shells; this.t = Math.random() * 9; this.phase = 0; this.blink = 2; this.cur = null;
    this.look = null; this.wet = 0; this.pupil = .4; this.eyeOpen = 1; this.ear = 0;
    this.u = { uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() }, uPat: { value: 0 },
      uWet: { value: 0 }, uT: { value: 0 }, uHead: { value: new THREE.Vector3() }, uTorso: { value: .23 }, uLen: { value: .01 } };
    this.eyeMat = new THREE.MeshStandardMaterial({ roughness: .12, emissiveIntensity: .35 });
    this.setBody(body); this.setCoat(coat);
  }

  material(shell) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    const U = this.u, sh = { value: shell };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uShell: sh });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP; uniform float uShell,uLen,uWet; uniform vec3 uHead;')
        .replace('#include <begin_vertex>', `vBP=position; float fl=uLen*(1.-.55*uWet)*(position.z>uHead.z+.01?.26:1.)*(position.y>uHead.y+.05?.4:1.)*(position.y<.05?.45:1.)*(position.z<-.24?1.35:1.);
          vec3 transformed=position+objectNormal*uShell*fl; transformed+=vec3(0.,-.5,-.55)*uShell*uShell*fl;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COAT_GLSL)
        .replace('#include <color_fragment>', `
          if(uShell>0.){ float r=h31(floor(vBP*430.)); float r2=h31(floor(vBP*250.)+3.); if(mix(r,r2,.35)<uShell*.92+.04) discard; }
          diffuseColor.rgb=coat(vBP)*(uShell>0.?mix(.72,1.12,uShell):.62)*(1.-.4*uWet);`)
        .replace('#include <emissivemap_fragment>', EMIT_GLSL + `
          float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.); totalEmissiveRadiance+=diffuseColor.rgb*rim*.12;`);
    };
    m.customProgramCacheKey = () => 'gatto2';
    return m;
  }

  setBody(body) {
    if (this.body === body) return;
    this.body = body;
    const { g, j, s } = buildGeometry(body);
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
    this.u.uHead.value.set(...j.head); this.u.uTorso.value = j.hips[1]; this.u.uLen.value = .0125 * s.fur;
    this.meshes = [];
    for (let i = 0; i <= this.shellN; i++) {
      const m = new THREE.SkinnedMesh(g, this.material(i / Math.max(1, this.shellN)));
      m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false;
      m.castShadow = i === 0; m.receiveShadow = true;
      this.inner.add(m); this.meshes.push(m);
    }
    this.face(s.head);
    // gambe: geometria dell'IK
    const pl = (a, b) => ({ y: b[1] - a[1], z: b[2] - a[2] });
    const leg = (S, A, B, k) => { const u = pl(j[S], j[A]), l = pl(j[A], j[B]);
      return { u, l, a: Math.hypot(u.y, u.z), b: Math.hypot(l.y, l.z), fu: Math.atan2(u.z, u.y), fl: Math.atan2(l.z, l.y), k }; };
    this.legs = { FL: leg('shL', 'elL', 'pwL', 1), FR: leg('shR', 'elR', 'pwR', 1), RL: leg('hpL', 'knL', 'hkL', -1), RR: leg('hpR', 'knR', 'hkR', -1) };
  }

  face(h) {
    const head = this.b.head, sph = new THREE.SphereGeometry(1, 20, 14);
    const blk = new THREE.MeshStandardMaterial({ color: '#08060a', roughness: .1 }), wht = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.eyes = [];
    for (const m of [1, -1]) {
      const e = new THREE.Group(); e.position.set(.0262 * m * h, .0095, .0612 * h); e.rotation.y = .4 * m; e.rotation.x = -.08;
      const lid = new THREE.Mesh(sph, blk); lid.scale.set(.0186, .0162, .0098); lid.position.z = -.0012;
      const ball = new THREE.Mesh(sph, this.eyeMat); ball.scale.set(.0168, .0144, .0108);
      const pup = new THREE.Mesh(sph, blk); pup.position.z = .0066; pup.scale.set(.005, .0108, .0049);
      const gl = new THREE.Mesh(sph, wht); gl.scale.setScalar(.0022); gl.position.set(-.004, .0055, .0112);
      e.add(lid, ball, pup, gl); head.add(e); this.eyes.push({ e, pup });
    }
    this.noseMat = this.noseMat || new THREE.MeshStandardMaterial({ color: '#d98f8a', roughness: .4 });
    const nose = new THREE.Mesh(sph, this.noseMat); nose.scale.set(.0062, .0045, .0045); nose.position.set(0, -.0085, .0815 * h); head.add(nose);
    const inMat = new THREE.MeshStandardMaterial({ color: '#d9a39a', roughness: 1, side: THREE.DoubleSide });
    for (const [k, m] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Shape(); sh.moveTo(-.011, 0); sh.quadraticCurveTo(-.008, .024, .005 * m, .037); sh.quadraticCurveTo(.012, .02, .011, 0);
      const e = new THREE.Mesh(new THREE.ShapeGeometry(sh), inMat); e.position.set(0, .002, .0235); e.rotation.x = -.34; e.rotation.y = .2 * m; this.b['ear' + k].add(e);
    }
    const pts = [];
    for (const m of [1, -1]) for (let i = 0; i < 4; i++) pts.push(.014 * m, -.02 + i * .002, .07 * h, (.075 + .008 * i) * m, -.034 + i * .014, .058 * h);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    head.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#f7f3ea', transparent: true, opacity: .6 })));
  }

  setCoat(id) {
    const c = COATS[id]; this.coat = id;
    this.u.uPat.value = c.p; this.u.uC1.value.set(c.c[0]); this.u.uC2.value.set(c.c[1]); this.u.uC3.value.set(c.c[2]);
    this.eyeMat.color.set(c.eye); this.eyeMat.emissive.set(c.eye);
  }

  setShells(on) { this.meshes.forEach((m, i) => m.visible = i === 0 || (on && (on === 2 || i % 2 === 0))); }

  // st: {mode, speed, vy, crouch, turn, act (0..1), lean}
  pose(st, dt) {
    const t = this.t, v = st.speed || 0, sl = this.s.leg, L = .2 * sl;
    const p = { rY: 0, rZ: 0, rP: 0, rR: 0, rYaw: 0, sP: 0, cP: 0, sY: 0, cY: 0, nP: 0, nY: 0, hP: 0, hY: 0, hR: 0,
      tB: .55, tC: .12, tY: 0, tW: .12, psi: 0, ear: 0,
      FLx: 0, FLy: 0, FLz: 0, FRx: 0, FRy: 0, FRz: 0, RLx: 0, RLy: 0, RLz: 0, RRx: 0, RRy: 0, RRz: 0 };
    const br = Math.sin(t * 2.2) * .003;
    switch (st.mode) {
      case 'sit': case 'groom': case 'watch':
        Object.assign(p, { rY: -.105 * sl, rZ: -.01, rP: -.62, sP: -.04, cP: .2, nP: .12, hP: .36, psi: -.9, RLz: .075, RRz: .075, RLx: .012, RRx: -.012,
          FLz: -.062, FRz: -.062, tB: -.25, tC: -.02, tY: .42, tW: .05 });
        if (st.mode === 'groom') { const k = Math.sin(t * 7); Object.assign(p, { FRy: .15 + k * .02, FRz: .05, FRx: .035, hP: .75 + k * .16, nP: .3, hY: -.15, hR: .15 }); }
        if (st.mode === 'watch') { p.hP = .05; p.nP = -.05; p.ear = .12; p.hR = Math.sin(t * .9) * .09; p.tW = .2; }
        break;
      case 'loaf':
        Object.assign(p, { rY: -L * .66 + br, sP: .02, FLz: -.02, FRz: -.02, FLy: .0, FRy: .0, RLz: .055, RRz: .055, psi: -.9, nP: -.04, hP: .06, tB: -.1, tC: -.03, tY: .5, tW: .02 });
        break;
      case 'sleep':
        Object.assign(p, { rY: -L * .68 + br * 2, rR: .22, sY: .62, cY: .66, nY: .5, hY: .25, nP: 1.15, hP: -.35, hR: .3, FLz: -.01, FRz: -.05, FLx: .05, FRx: .05, RLz: .09, RRz: .07, RLx: .03, RRx: .05,
          psi: -.9, tB: -.28, tC: .0, tY: -.58, tW: .01, ear: -.1 });
        break;
      case 'eat':
        Object.assign(p, { rP: .1, cP: .34, FLz: .05, FRz: .03, nP: .62, hP: .1 + Math.sin(t * 9) * .1, tB: .15, rY: -.02 });
        break;
      case 'scratch': {
        const a = Math.sin(t * 10);
        Object.assign(p, { rP: -.98, rY: -.02, rZ: .0, sP: -.12, cP: -.1, FLy: L + .17 + a * .055, FRy: L + .17 - a * .055, FLz: .115, FRz: .115, FLx: .0, nP: .15, hP: .55, RLz: .03, RRz: .03, tB: -.5, tW: .3 });
        break; }
      case 'slowblink':
        Object.assign(p, { rY: -.105 * sl, rP: -.62, cP: .2, nP: .12, hP: .4, hR: .14, psi: -.9, RLz: .075, RRz: .075, FLz: -.062, FRz: -.062, tB: -.25, tY: .42 });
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
          const A = Math.min(.03 + v * .024, .125) * sl, duty = .62 - .26 * run;
          this.phase = (this.phase + dt * v * duty / (2 * A)) % 1;
          const ft = (k, o) => {
            const f = (this.phase + o) % 1;
            if (f < duty) { p[k + 'z'] += A * (1 - 2 * f / duty); }
            else { const q = (f - duty) / (1 - duty); p[k + 'z'] += -A + 2 * A * (q * q * (3 - 2 * q)); p[k + 'y'] += Math.sin(q * Math.PI) * (.032 + .05 * run); }
          };
          const O = run > .5 ? { RL: 0, RR: .12, FL: .5, FR: .62 } : { RL: 0, FL: .22, RR: .5, FR: .72 };
          for (const k in O) ft(k, O[k]);
          const w = this.phase * Math.PI * 2;
          p.rY = -.012 + Math.sin(w * (run > .5 ? 1 : 2)) * (.004 + .018 * run) - .015 * run;
          p.rYaw = Math.sin(w) * .05 * (1 - run); p.sY = -Math.sin(w) * .07 * (1 - run); p.rR = Math.cos(w) * .03 * (1 - run);
          p.sP = Math.sin(w + .8) * .26 * run; p.cP = -Math.sin(w + .4) * .2 * run; p.rP = -Math.sin(w + .8) * .1 * run;
          p.nP = .12 * run - p.cP * .5; p.hP = Math.sin(w * 2) * .03; p.tB = .62 - .5 * run; p.tC = .16 - .1 * run; p.tW = .1;
        } else { p.rY = br; p.hP = .02; p.tW = .16; }
        if (st.crouch) { p.rY -= .072 * sl; p.cP += .05; p.nP += .28; p.hP -= .3; p.tB = -.05; p.tC = .0; p.ear = -.25;
          for (const k of ['FL', 'FR']) p[k + 'z'] += .03; if (v < .1) { p.rYaw = Math.sin(t * 11) * .07; p.tW = .35; } }
        if (st.mode === 'swipe') { const a = st.act, q = Math.sin(a * Math.PI); p.FRy = q * .17 + .02; p.FRz = -.02 + q * .17; p.FRx = (.5 - a) * .16 * q; p.cP -= .15 * q; p.hP = .2; p.nY = -.1; }
        if (st.mode === 'pounce') { p.nP = .5; }
      }
    }
    if (st.turn) { p.sY += st.turn * .22; p.cY += st.turn * .2; p.nY += st.turn * .25; p.tY -= st.turn * .12; }
    if (st.lean) { p.rR += st.lean; p.tY += st.lean * .6; p.tB = .8; }
    return p;
  }

  update(dt, st) {
    this.t += dt; this.u.uT.value = this.t; this.u.uWet.value = this.wet;
    const p = this.pose(st, dt), b = this.b;
    if (!this.cur) this.cur = p;
    const c = this.cur, gait = (st.speed || 0) > .08, k1 = 1 - Math.exp(-dt * 11), k2 = 1 - Math.exp(-dt * (gait || st.mode === 'scratch' || st.mode === 'swipe' ? 34 : 12));
    for (const k in p) c[k] += (p[k] - c[k]) * (/^[FR][LR][xyz]$/.test(k) ? k2 : k1);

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
    for (let i = 0; i < 6; i++) b['tail' + i].rotation.set(i ? c.tC * (i < 3 ? 1 : 1.6) : c.tB, c.tY * (i ? 1 : .5) + Math.sin(this.t * 2.1 - i * .75) * c.tW * .8 + (i ? 0 : tw * .5), 0);
    const fl = Math.sin(this.t * 1.3) > .985 ? .3 : 0;
    b.earL.rotation.set(-c.ear, 0, -Math.abs(c.ear) * .6 - fl); b.earR.rotation.set(-c.ear, 0, Math.abs(c.ear) * .6 + fl);

    b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix();
    _mc.copy(b.hips.matrix).multiply(b.spine.matrix).multiply(b.chest.matrix).invert(); _mh.copy(b.hips.matrix).invert();
    this.ik('FL', 'sh', 'el', 'pw', 'L', _mc, c.rP + c.sP + c.cP, 0); this.ik('FR', 'sh', 'el', 'pw', 'R', _mc, c.rP + c.sP + c.cP, 0);
    this.ik('RL', 'hp', 'kn', 'hk', 'L', _mh, c.rP, c.psi); this.ik('RR', 'hp', 'kn', 'hk', 'R', _mh, c.rP, c.psi);

    // occhi
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.5 + Math.random() * 4.5;
    const shut = st.mode === 'sleep' ? .07 : st.mode === 'slowblink' ? .1 + .9 * Math.pow(Math.abs(Math.cos(this.t * 1.3)), 2) : this.blink < 0 ? .1 : st.mode === 'loaf' ? .55 : 1;
    this.eyeOpen += (shut - this.eyeOpen) * Math.min(1, dt * (st.mode === 'slowblink' ? 6 : 26));
    const pu = st.mode === 'watch' || st.crouch ? 1 : this.pupil; this.pu = (this.pu || .4) + (pu - (this.pu || .4)) * Math.min(1, dt * 5);
    for (const e of this.eyes) { e.e.scale.y = this.eyeOpen; e.pup.scale.x = .0032 + .0076 * this.pu; }
  }

  ik(leg, a, m, e, side, inv, pitch, psi) {
    const g = this.legs[leg], j = this.j, c = this.cur, rear = leg[0] === 'R';
    const end = j[(rear ? 'ft' : 'pw') + side];
    _v.set(end[0] + c[leg + 'x'], end[1] + c[leg + 'y'], end[2] + c[leg + 'z']);
    if (rear) { const h = j['hk' + side], oy = h[1] - end[1], oz = h[2] - end[2], cs = Math.cos(psi), sn = Math.sin(psi); _v.y += oy * cs - oz * sn; _v.z += oy * sn + oz * cs; }
    _v.applyMatrix4(inv);
    const S = this.rest[a + side], dy = _v.y - S.y, dz = _v.z - S.z;
    const d = THREE.MathUtils.clamp(Math.hypot(dy, dz), Math.abs(g.a - g.b) + .004, g.a + g.b - .0005);
    const al = Math.acos(THREE.MathUtils.clamp((g.a * g.a + d * d - g.b * g.b) / (2 * g.a * d), -1, 1));
    const ft = Math.atan2(dz, dy), fu = ft + g.k * al;
    const ly = Math.cos(ft) * d - Math.cos(fu) * g.a, lz = Math.sin(ft) * d - Math.sin(fu) * g.a, fl = Math.atan2(lz, ly);
    const t1 = wrap(fu - g.fu), t2 = wrap(fl - g.fl - t1);
    const restX = j[e + side][0] - j[a + side][0];
    const zx = THREE.MathUtils.clamp(Math.atan2(_v.x - S.x - restX, d), -.7, .7);
    const A = this.b[a + side], M = this.b[m + side], E = this.b[e + side];
    A.rotation.set(t1, 0, zx); M.rotation.set(t2, 0, 0);
    E.rotation.set(wrap(psi - pitch - t1 - t2) * (rear ? 1 : .8), 0, 0);
  }

  worldHead(out) { return this.b.head.getWorldPosition(out); }
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _mc = new THREE.Matrix4(), _mh = new THREE.Matrix4();
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
