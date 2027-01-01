// Costruttore del mondo: accumula forme colorate per blocco e materiale e le fonde in poche mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Solids } from './physics.js';

/* ---------- texture disegnate al volo ---------- */
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function canvasTex(size, draw, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size, rng(size * 7 + 11));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
function blotch(g, s, r, n, lo, hi, a, rad) {
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, q = rad * (.3 + r()), v = lo + r() * (hi - lo) | 0;
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
      if (x + ox < -q || x + ox > s + q || y + oy < -q || y + oy > s + q) continue;
      const d = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); d.addColorStop(0, grey(v, a)); d.addColorStop(1, grey(v, 0));
      g.fillStyle = d; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
}
const speck = (g, s, r, n, lo, hi, a) => { for (let i = 0; i < n; i++) { g.fillStyle = grey(lo + r() * (hi - lo) | 0, a); g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); } };
const TEX = {
  plaster: [.28, (g, s, r) => { g.fillStyle = grey(226); g.fillRect(0, 0, s, s); blotch(g, s, r, 90, 185, 250, .22, 90); speck(g, s, r, 5000, 190, 255, .3);
    g.strokeStyle = grey(150, .35); for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - .5) * 46; y += r() * 26; g.lineTo(x, y); } g.stroke(); } }],
  wood: [.62, (g, s, r) => { const n = 8, h = s / n; for (let i = 0; i < n; i++) { let x = -r() * s * .4; while (x < s) { const w = s * (.35 + r() * .35), v = 196 + r() * 54 | 0; g.fillStyle = grey(v); g.fillRect(x, i * h, w, h);
    for (let k = 0; k < 9; k++) { g.fillStyle = grey(v - 26, .3); g.fillRect(x, i * h + r() * h, w, 1); } g.fillStyle = grey(105, .8); g.fillRect(x, i * h, 2, h); x += w; } g.fillStyle = grey(105, .8); g.fillRect(0, i * h, s, 2); } }],
  tile: [.85, (g, s, r) => { const n = 4, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = grey(224 + r() * 26 | 0); g.fillRect(i * q, j * q, q, q); } g.fillStyle = grey(165); for (let i = 0; i < n; i++) { g.fillRect(i * q, 0, 4, s); g.fillRect(0, i * q, s, 4); } }],
  cotto: [.7, (g, s, r) => { const n = 8, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n / 2; j++) { const o = i % 2 ? q : 0; g.fillStyle = grey(188 + r() * 62 | 0); for (const w of [0, -s]) { g.fillRect(j * q * 2 + o + w, i * q, q * 2 - 4, q - 4); } } blotch(g, s, r, 30, 150, 240, .2, 60); }],
  cobble: [.5, (g, s, r) => { g.fillStyle = grey(132); g.fillRect(0, 0, s, s); const n = 10, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 178 + r() * 70 | 0, o = i % 2 ? q / 2 : 0; for (const w of [0, -s]) {
    g.fillStyle = grey(v); g.beginPath(); g.roundRect(j * q + o + 3 + w, i * q + 3, q - 6, q - 6, 11); g.fill(); g.fillStyle = grey(255, .16); g.beginPath(); g.roundRect(j * q + o + 7 + w, i * q + 6, q - 20, q - 24, 9); g.fill(); } } }],
  fabric: [2.4, (g, s) => { g.fillStyle = grey(232); g.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 8) for (let j = 0; j < s; j += 8) { g.fillStyle = grey((i + j) % 16 ? 250 : 208); g.fillRect(i, j, 7, 7); } }],
  brick: [.6, (g, s, r) => { g.fillStyle = grey(170); g.fillRect(0, 0, s, s); const n = 8, q = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { g.fillStyle = grey(195 + r() * 55 | 0); const o = i % 2 ? q : 0; for (const w of [0, -s]) g.fillRect(j * q * 2 + o + w + 2, i * q + 2, q * 2 - 5, q - 5); } }],
  grass: [.6, (g, s, r) => { g.fillStyle = grey(205); g.fillRect(0, 0, s, s); blotch(g, s, r, 60, 150, 250, .35, 50); for (let i = 0; i < 4000; i++) { g.strokeStyle = grey(140 + r() * 115 | 0, .5); const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 7, y - 9 * r()); g.stroke(); } }],
  card: [1.6, (g, s, r) => { g.fillStyle = grey(240); g.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 6) { g.fillStyle = grey(222, .6); g.fillRect(0, i, s, 2); } speck(g, s, r, 1500, 190, 255, .4); }]
};
const MAT = { // tipo: [texture, ruvidità, metallo]
  plaster: ['plaster', .95, 0], wood: ['wood', .6, 0], tile: ['tile', .35, 0], cotto: ['cotto', .9, 0], cobble: ['cobble', .85, 0], fabric: ['fabric', 1, 0],
  brick: ['brick', .95, 0], grass: ['grass', 1, 0], card: ['card', .95, 0], plain: [null, .7, 0], gloss: [null, .22, 0], metal: [null, .38, .6],
  foglie: [null, .7, 0], glow: [null, .6, 0], win: [null, .12, .1], winOn: [null, .12, .1]
};

export const ENV = { // uniform condivisi da tutto il mondo statico
  uSnow: { value: 0 }, uWetW: { value: 0 }, uNight: { value: 0 }, uHgt: { value: null }, uBox: { value: new THREE.Vector4(-38, -22, 88, 60) }, uTime: { value: 0 }, uVia: { value: 0 }
};
// le foglie tra la telecamera e il gatto si diradano fino a sparire (uVia = distanza entro cui succede)
export const VIA_GLSL = `float vd=length(vViewPosition); if(vd<uVia && smoothstep(uVia*.75,uVia,vd)<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;`;
export const OPEN_GLSL = `uniform sampler2D uHgt; uniform vec4 uBox; float topAt(vec2 p){ return texture2D(uHgt,(p-uBox.xy)/uBox.zw).r; }`;

function material(type) {
  const [tx, rough, metal] = MAT[type];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
  if (type === 'glow') m.emissive = new THREE.Color('#fff');
  const U = { ...ENV };
  if (tx) { const [sc, fn] = TEX[tx]; U.uTex = { value: canvasTex(512, fn) }; U.uSc = { value: sc }; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;').replace('#include <begin_vertex>', 'vWP=position; vWN=normal; vec3 transformed=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP,vWN; uniform float uSnow,uWetW,uNight,uTime,uSc; uniform sampler2D uTex; ${type === 'foglie' ? 'uniform float uVia;' : ''} ${OPEN_GLSL}
      float hh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${type === 'foglie' ? VIA_GLSL : ''}
        vec3 an=abs(vWN); float snowA=0., wetA=0.;
        ${tx ? 'vec3 gX=dFdx(vWP)*uSc,gY=dFdy(vWP)*uSc; bool pY=an.y>.6,pX=an.x>.6; vec2 uvw=pY?vWP.xz:pX?vWP.zy:vWP.xy; diffuseColor.rgb*=textureGrad(uTex,uvw*uSc,pY?gX.xz:pX?gX.zy:gX.xy,pY?gY.xz:pX?gY.zy:gY.xy).r*1.04;' : ''}
        float op=smoothstep(-.35,-.15,vWP.y-topAt(vWP.xz+vWN.xz*.12));
        wetA=uWetW*op; snowA=uSnow*op*smoothstep(.45,.8,vWN.y+nn(vWP.xz*3.)*.18-.1)*smoothstep(1.-uSnow*1.3,1.15-uSnow*1.1,nn(vWP.xz*1.3)*.6+nn(vWP.xz*7.)*.4+.12);
        diffuseColor.rgb*=1.-.42*wetA; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.),snowA);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float pud=wetA*step(.9,vWN.y)*smoothstep(.45,.62,nn(vWP.xz*.8)); roughnessFactor=mix(roughnessFactor,mix(.42,.04,pud),wetA); roughnessFactor=mix(roughnessFactor,.9,snowA);`)
      .replace('#include <emissivemap_fragment>', type === 'winOn' ? 'totalEmissiveRadiance=vec3(1.,.66,.3)*uNight*(.55+.5*hh(floor(vWP.xz*.7)+floor(vWP.y*.31)));'
        : type === 'glow' ? 'totalEmissiveRadiance=vColor.rgb*(.35+1.5*uNight);' : '');
  };
  m.customProgramCacheKey = () => 'mondo-' + (tx ? 't' : 'n') + (type === 'winOn' ? 'w' : type === 'glow' ? 'g' : type === 'foglie' ? 'f' : '');
  return m;
}

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export class Builder {
  constructor() {
    this.solids = new Solids(); this.buf = new Map(); this.stack = []; this.T = { x: 0, y: 0, z: 0, r: 0 }; this.chunk = 'citta';
    this.zones = []; this.props = []; this.lamps = []; this.roofs = []; this.treasures = []; this.cartons = []; this.decals = [];
  }
  // trasformazione locale a quarti di giro (le collisioni restano allineate)
  at(x, y, z, r, fn) {
    const o = this.T, p = this.w(x, y, z);
    this.T = { x: p.x, y: p.y, z: p.z, r: (o.r + r) & 3 }; fn(this); this.T = o; return this;
  }
  w(x, y, z) {
    const { r } = this.T; let a = x, c = z;
    if (r === 1) { a = z; c = -x; } else if (r === 2) { a = -x; c = -z; } else if (r === 3) { a = -z; c = x; }
    return { x: this.T.x + a, y: this.T.y + y, z: this.T.z + c };
  }
  yaw(a = 0) { return a + this.T.r * Math.PI / 2; }
  raw(g, color, m, chunk = this.chunk) {
    const n = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
    const c = new Float32Array(n.attributes.position.count * 3); _c.set(color);
    for (let i = 0; i < c.length; i += 3) { c[i] = _c.r; c[i + 1] = _c.g; c[i + 2] = _c.b; }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const k = chunk + '|' + m; if (!this.buf.has(k)) this.buf.set(k, []); this.buf.get(k).push(n);
  }
  // geometria libera con posizione e rotazione locali
  geo(g, x, y, z, color, { m = 'plain', rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const p = this.w(x, y, z);
    _q.setFromEuler(_e.set(0, this.yaw(), 0)); const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    g.applyMatrix4(_m.compose(new THREE.Vector3(p.x, p.y, p.z), _q.multiply(q2), new THREE.Vector3(sx, sy, sz)));
    this.raw(g, color, m); return this;
  }
  box(x, y, z, w, h, d, color, { m = 'plain', r = 0, s = true, ...o } = {}) {
    const p = this.w(x, y, z), odd = this.T.r & 1, W = odd ? d : w, D = odd ? w : d;
    if (color) {
      const g = r ? new RoundedBoxGeometry(W, h, D, 2, Math.min(r, W / 2.01, h / 2.01, D / 2.01)) : new THREE.BoxGeometry(W, h, D);
      g.translate(p.x, p.y + h / 2, p.z); this.raw(g, color, m);
    }
    if (s) this.solids.add({ x0: p.x - W / 2, x1: p.x + W / 2, y0: p.y, y1: p.y + h, z0: p.z - D / 2, z1: p.z + D / 2, ...o });
    return this;
  }
  solid(x, y, z, w, h, d, o) { return this.box(x, y, z, w, h, d, null, { ...o }); }
  cyl(x, y, z, r, h, color, { m = 'plain', rt = r, seg = 14, s = false, rx = 0, rz = 0, open = false } = {}) {
    const g = new THREE.CylinderGeometry(rt, r, h, seg, 1, open);
    if (!rx && !rz) g.translate(0, h / 2, 0);
    this.geo(g, x, y, z, color, { m, rx, rz });
    if (s) this.solid(x, y, z, r * 1.7, h, r * 1.7);
    return this;
  }
  sph(x, y, z, r, color, { m = 'plain', sx = 1, sy = 1, sz = 1, seg = 14 } = {}) { return this.geo(new THREE.SphereGeometry(r, seg, seg * .7 | 0), x, y, z, color, { m, sx, sy, sz }); }
  zone(t, x, y, z, o = {}) { const p = this.w(x, y, z); const k = { t, ...p, r: .8, ...o, yaw: o.yaw !== undefined ? this.yaw(o.yaw) : undefined }; if (o.wall) k.wall = this.w(...o.wall); this.zones.push(k); return k; }
  prop(type, x, y, z, o = {}) { this.props.push({ type, ...this.w(x, y, z), ...o }); return this; }
  lamp(x, y, z, color = '#ffd9a0', power = 6, o = {}) { this.lamps.push({ ...this.w(x, y, z), color, power, ...o }); return this; }
  treasure(id, name, shape, x, y, z) { this.treasures.push({ id, name, shape, ...this.w(x, y, z) }); return this; }

  // filo o corda tesa: catena di segmentini larghi e camminabili
  line(ax, ay, az, bx, by, bz, { sag = .3, w = .1, color = '#2b2a2c', name = 'filo', vis = true } = {}) {
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az), L = alongX ? bx - ax : bz - az, n = Math.ceil(Math.abs(L) / .22), pts = [];
    const wire = { alongX, c: alongX ? az : ax, name };
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t)); }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], y = Math.max(a.y, b.y), h = w / 2;
      this.solids.add({ x0: alongX ? Math.min(a.x, b.x) : ax - h, x1: alongX ? Math.max(a.x, b.x) : ax + h, z0: alongX ? az - h : Math.min(a.z, b.z), z1: alongX ? az + h : Math.max(a.z, b.z), y0: y - .05, y1: y, wire, noCam: true });
    }
    if (vis) this.raw(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().setY(p.y - .016))), n, .016, 6), color, 'plain');
    wire.pts = pts; return pts;
  }

  finish(scene) {
    const meshes = [];
    const mats = {};
    for (const [k, list] of this.buf) {
      const t = k.split('|')[1];
      const g = mergeGeometries(list, false); list.forEach(x => x.dispose());
      const mesh = new THREE.Mesh(g, mats[t] = mats[t] || material(t));
      mesh.castShadow = t !== 'glow'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = k;
      scene.add(mesh); meshes.push(mesh);
    }
    this.buf.clear();
    // mappa delle altezze: dice a pioggia, neve e bagnato dove c'è un tetto sopra
    const N = 352, M = 240, d = new Float32Array(N * M), B = ENV.uBox.value;
    for (const r of this.roofs) for (let j = Math.max(0, Math.ceil((r.z0 - B.y) / B.w * M - .5)); j < Math.min(M, (r.z1 - B.y) / B.w * M - .5); j++)
      for (let i = Math.max(0, Math.ceil((r.x0 - B.x) / B.z * N - .5)); i < Math.min(N, (r.x1 - B.x) / B.z * N - .5); i++) d[j * N + i] = Math.max(d[j * N + i], r.y);
    const t = new THREE.DataTexture(d, N, M, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; ENV.uHgt.value = t;
    this.topAt = (x, z) => { const i = (x - B.x) / B.z * N | 0, j = (z - B.y) / B.w * M | 0; return i < 0 || j < 0 || i >= N || j >= M ? 0 : d[j * N + i]; };
    return meshes;
  }
}
