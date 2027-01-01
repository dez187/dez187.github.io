// Cielo, ora del giorno, pioggia, neve e foglie.
import * as THREE from 'three';
import { ENV, OPEN_GLSL } from './build.js';
import { leafTex } from './mondo.js';

export const METEO = { sereno: 'Sereno', vento: 'Vento e foglie', pioggia: 'Pioggia', neve: 'Neve' };
const lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;
const K = { // ora: [zenit, orizzonte, sole, intensità sole, cielo emisfero, intensità emisfero]
  0: ['#0a1230', '#1c2a52', '#8fa8e0', .55, '#4a5c94', .62], 5.2: ['#1a2450', '#4a4a78', '#8fa8e0', .45, '#5a6698', .7], 6.6: ['#4a78b0', '#f2b184', '#ffb070', 1.7, '#b8b4c8', .95], 9: ['#4f97d6', '#cfe4ea', '#fff0d0', 3.0, '#cfe2f2', 1.15],
  15: ['#4a8fd0', '#dbe6de', '#fff0cc', 3.1, '#cfe2f2', 1.15], 18: ['#4a6fae', '#f6c07a', '#ffb45e', 2.8, '#d8c4bc', 1.05], 19.6: ['#33406e', '#e0785a', '#ff8a50', 1.1, '#8f86a8', .85], 21: ['#121c42', '#2c3868', '#8fa8e0', .5, '#4f5f98', .66], 24: ['#0a1230', '#1c2a52', '#8fa8e0', .55, '#4a5c94', .62]
};
const KT = Object.keys(K).map(Number).sort((a, b) => a - b), KC = {}; for (const k of KT) KC[k] = K[k].map(v => typeof v === 'string' ? new THREE.Color(v) : v);

export class Cielo {
  constructor(scene, trees) {
    this.scene = scene; this.trees = trees; this.ora = 16.2; this.tipo = 'vento'; this.scelta = 'auto'; this.left = 70; this.p = { pioggia: 0, neve: 0, vento: .6, nubi: .1 }; this.wet = 0; this.snow = 0;
    this.u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, nubi: { value: 0 }, t: ENV.uTime, night: ENV.uNight };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 zen,hor,sunC,sunD; uniform float nubi,t,night;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.545);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.03)*.26+n(p*4.1)*.14+n(p*8.2)*.07;}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,zen,pow(y,.55)); float s=max(dot(v,sunD),0.); c+=sunC*(pow(s,8.)*.16+pow(s,900.)*mix(2.4,1.,night))*(1.-nubi*.85);
      if(night>.3){ vec3 q=floor(v*170.); float st=step(.9965,h(q.xy+q.z*7.)); c+=st*(.5+.5*sin(t*2.+h(q.yz)*40.))*(night-.3)*(1.-nubi)*smoothstep(.02,.25,v.y); }
      if(v.y>.01){ vec2 p=v.xz/(v.y+.13)*1.15+t*.008; float f=smoothstep(.62-nubi*.42,.95-nubi*.35,fb(p)+.08); vec3 cl=mix(mix(vec3(1.),hor,.35)*mix(1.,.24,night),mix(vec3(.55,.59,.66),hor*.6,.3)*mix(1.,.3,night),nubi*.75); c=mix(c,cl,f*.88*smoothstep(.01,.2,v.y)); }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -1; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const c = this.sun.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 90; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .035; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#a08a6c', 1); scene.add(this.hemi); scene.fog = new THREE.Fog('#cfe4ea', 45, 150);
    this.pioggia(); this.neve(); this.foglie(); this.gocce();
  }
  part(n, geo, frag, vert, extra = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.attributes.position = geo.attributes.position; if (geo.attributes.uv) g.attributes.uv = geo.attributes.uv; const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const u = { uT: ENV.uTime, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uWind: { value: 0 }, uHgt: ENV.uHgt, uBox: ENV.uBox, uNight: ENV.uNight, ...extra };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, side: THREE.DoubleSide, vertexShader: `attribute vec4 seed; uniform float uT,uA,uWind; uniform vec3 uC; varying float vA; varying vec2 vU; ${OPEN_GLSL}
      void main(){ vU=uv; ${vert} gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, fragmentShader: `uniform float uNight; varying float vA; varying vec2 vU; void main(){ ${frag} }` })); m.frustumCulled = false; m.visible = false; this.scene.add(m); return m;
  }
  pioggia() { this.rain = this.part(5200, new THREE.PlaneGeometry(1, 1), 'gl_FragColor=vec4(mix(vec3(.82,.88,.95),vec3(.45,.55,.75),uNight),vA*(1.-abs(vU.x-.5)*2.)*.42);', `
      vec3 b=vec3(22.,13.,22.); vec3 c=mod(seed.xyz*b-vec3(uT*uWind*2.5,uT*(15.+seed.w*5.),0.)-uC+b*.5,b)-b*.5+uC; float top=topAt(c.xz); vA=(seed.w<uA&&c.y>top)?smoothstep(.5,2.6,distance(c,cameraPosition)):0.; vec3 up=normalize(vec3(-uWind*.16,-1.,0.)); vec3 sd=normalize(cross(up,c-cameraPosition)); vec3 P=c+up*position.y*.55+sd*position.x*.011; if(vA<.02) P=vec3(0.,-99.,0.);`);
    this.rings = this.part(900, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 'float d=length(vU-.5)*2.; float r=smoothstep(.16,.0,abs(d-vA)); gl_FragColor=vec4(vec3(.9,.95,1.),r*(1.-vA)*.5);', `
      float k=fract(uT*1.7+seed.w); float id=floor(uT*1.7+seed.w); vec2 b=vec2(15.); vec2 q=fract(seed.xy+vec2(sin(id*12.9+seed.z*78.),cos(id*4.1+seed.z*35.))*43.7)*b; vec2 c=mod(q-uC.xz+b*.5,b)-b*.5+uC.xz; float top=max(topAt(c),0.); vA=k; vec3 P=vec3(c.x,top+.03,c.y)+position*.16; if(seed.z>uA||abs(top-uC.y)>6.) P=vec3(0.,-99.,0.);`); }
  neve() { this.sn = this.part(5200, new THREE.PlaneGeometry(1, 1), 'float d=length(vU-.5)*2.; gl_FragColor=vec4(mix(vec3(1.),vec3(.72,.8,1.),uNight),vA*smoothstep(1.,.25,d)*.95);', `
      vec3 b=vec3(20.,12.,20.); float t=uT+seed.w*50.; vec3 c=mod(seed.xyz*b+vec3(sin(t*.8+seed.x*9.)*.5-uT*uWind,-uT*(.85+seed.w*.6),cos(t*.7+seed.z*9.)*.5)-uC+b*.5,b)-b*.5+uC; float top=topAt(c.xz); vA=(seed.w<uA&&c.y>top)?1.:0.; vec3 P=c+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y)*(.022+.03*seed.y); if(vA<.5) P=vec3(0.,-99.,0.);`); }
  // foglie vere: si possono rincorrere e acchiappare
  foglie() { this.L = 90; this.lm = new THREE.InstancedMesh(new THREE.PlaneGeometry(.15, .17), new THREE.MeshStandardMaterial({ alphaMap: leafTex(), alphaTest: .5, side: THREE.DoubleSide, roughness: .8 }), this.L); this.lm.frustumCulled = false; this.lm.castShadow = true; this.scene.add(this.lm); const cs = ['#d9822b', '#c8562a', '#e0a53c', '#b8442e', '#c9a02e']; this.lf = Array.from({ length: this.L }, (_, i) => { this.lm.setColorAt(i, new THREE.Color(cs[i % 5])); return { st: 'giu', t: Math.random() * 8, x: 0, y: -50, z: 0, s: Math.random() * 9 }; }); }
  // fiocchi o foglie giganti "speciali" che cadono vicino al gatto
  gocce() { const g = new THREE.SphereGeometry(.035, 8, 6); this.fm = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#cfe4ff', emissiveIntensity: .35, roughness: .4 }), 14); this.fm.frustumCulled = false; this.scene.add(this.fm); this.ff = Array.from({ length: 14 }, () => ({ y: -50, t: 0, s: Math.random() * 9 })); }
  nasci(l, near, solids) { let x, z, y; const tr = this.trees.filter(t => Math.hypot(t[0] - near.x, t[1] - near.z) < 26); if (tr.length && Math.random() < .72) { const t = tr[Math.random() * tr.length | 0], a = Math.random() * 6.28, r = 1.7 * t[2] * Math.random(); x = t[0] + Math.cos(a) * r; z = t[1] + Math.sin(a) * r; y = 3.4 * t[2] + Math.random(); } else { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 6; x = near.x + Math.cos(a) * r; z = near.z + Math.sin(a) * r; y = near.y + 2.6 + Math.random() * 2; } if (y < this.topAt(x, z) + .3) return false; l.x = x; l.y = y; l.z = z; l.st = 'aria'; l.t = 0; const g = solids.ground(x, y, z, .02, 30, s => s.wire); l.g = Math.max(g.y, 0); return true; }

  update(dt, cat, cam, solids, indoor) {
    ENV.uTime.value += dt; this.ora = (this.ora + dt / 50 * (this.veloce || 1)) % 24; // un giorno intero dura 20 minuti
    if (this.scelta === 'auto') { this.left -= dt; if (this.left < 0) { const o = ['sereno', 'vento', 'pioggia', 'neve'].filter(x => x !== this.tipo); this.tipo = o[Math.random() * o.length | 0]; this.left = 80 + Math.random() * 60; } } else this.tipo = this.scelta;
    const T = { sereno: [0, 0, .18, .06], vento: [0, 0, 1, .28], pioggia: [1, 0, .35, 1], neve: [0, 1, .15, .9] }[this.tipo], p = this.p, k = Math.min(1, dt * .28); p.pioggia += (T[0] - p.pioggia) * k; p.neve += (T[1] - p.neve) * k; p.vento += (T[2] - p.vento) * k; p.nubi += (T[3] - p.nubi) * k;
    this.wet += ((p.pioggia > .25 ? 1 : 0) - this.wet) * dt * (p.pioggia > .25 ? .12 : .03); this.snow += ((p.neve > .25 ? 1 : 0) - this.snow) * dt * (p.neve > .25 ? .035 : .05); ENV.uWetW.value = this.wet; ENV.uSnow.value = this.snow;
    // luce
    const h = this.ora; let i = 0; while (i < KT.length - 2 && KT[i + 1] <= h) i++; const a = KC[KT[i]], b = KC[KT[i + 1]], f = (h - KT[i]) / (KT[i + 1] - KT[i]); const u = this.u; u.zen.value.lerpColors(a[0], b[0], f); u.hor.value.lerpColors(a[1], b[1], f); u.sunC.value.lerpColors(a[2], b[2], f); const gr = _c.set('#8a95a5').multiplyScalar(lerp(.16, 1, Math.min(1, lerp(a[5], b[5], f) - .05))); u.zen.value.lerp(gr, p.nubi * .8); u.hor.value.lerp(gr, p.nubi * .62); u.nubi.value = p.nubi;
    const night = ss(h, 18.9, 20.6) + 1 - ss(h, 5.4, 7); ENV.uNight.value = Math.min(1, night); this.notte = ENV.uNight.value;
    const day = h > 5.9 && h < 20.2, g = day ? (h - 5.9) / 14.3 : ((h + 24 - 20.2) % 24) / 9.7, el = Math.sin(g * Math.PI), az = lerp(-1.25, 1.25, g); u.sunD.value.set(Math.sin(az) * .9, .22 + el * .95, -.5).normalize(); const fade = day ? Math.min(1, el * 5) : Math.min(1, el * 4);
    this.sun.color.copy(u.sunC.value); this.sun.intensity = lerp(a[3], b[3], f) * (1 - p.nubi * .72) * lerp(.15, 1, fade); this.hemi.color.lerpColors(a[4], b[4], f); this.hemi.intensity = lerp(a[5], b[5], f) * (1 + p.nubi * .12) * (indoor ? 1.75 : 1.5 + this.notte * .95); this.hemi.groundColor.set('#a08a6c').lerp(_c.set('#dfe6f2'), this.snow * .6).multiplyScalar(1 - .45 * this.notte);
    const sd = u.sunD.value, tx = 34 / this.sun.shadow.mapSize.x; _x.set(sd.z, 0, -sd.x).normalize(); _y.crossVectors(sd, _x); const px = Math.round((cat.x * _x.x + cat.z * _x.z) / tx) * tx, py = Math.round((cat.x * _y.x + cat.y * _y.y + cat.z * _y.z) / tx) * tx, pz = Math.round(cat.x * sd.x + cat.y * sd.y + cat.z * sd.z); this.sun.target.position.set(0, 0, 0).addScaledVector(_x, px).addScaledVector(_y, py).addScaledVector(sd, pz); this.sun.position.copy(this.sun.target.position).addScaledVector(sd, 45); this.scene.fog.color.copy(u.hor.value); this.scene.fog.near = lerp(45, 22, Math.max(p.pioggia, p.neve)); this.scene.fog.far = lerp(160, 85, Math.max(p.pioggia, p.neve)); this.dome.position.copy(cam.position);
    for (const [m, v] of [[this.rain, p.pioggia], [this.rings, p.pioggia], [this.sn, p.neve]]) { m.visible = v > .02; m.material.uniforms.uA.value = v; m.material.uniforms.uWind.value = p.vento; m.material.uniforms.uC.value.copy(cam.position); } this.rings.material.uniforms.uC.value.set(cat.x, cat.y, cat.z);
    // foglie
    const rate = p.vento > .5 ? 1 : p.vento > .1 ? .22 : .06; for (let n = 0; n < this.L; n++) { const l = this.lf[n]; l.t += dt; if (l.st === 'giu') { if (l.t > 5 && Math.random() < dt * rate * .5 && p.neve < .4) this.nasci(l, cat, solids); } else { const w = p.vento; l.y -= (.5 + .25 * Math.sin(l.t * 3 + l.s)) * dt; l.x += (Math.sin(l.t * 1.9 + l.s) * .7 + w * .55) * dt; l.z += Math.cos(l.t * 1.6 + l.s) * .6 * dt; if (l.y < l.g + .012) { const gr = solids.ground(l.x, l.y + .3, l.z, .02, 30, s => s.wire); if (gr.y > l.y - .1 || gr.y < -99) { l.y = Math.max(gr.y, 0) + .012; l.st = 'giu'; l.t = -4 - Math.random() * 6; } else l.g = gr.y; } }
      const air = l.st === 'aria'; _q.setFromEuler(_e.set(air ? Math.sin(l.t * 2.3 + l.s) * 1.1 : -1.5708, l.s + (air ? l.t * 1.3 : 0), air ? Math.cos(l.t * 1.7) * .8 : 0)); if (!air) _q.setFromEuler(_e.set(-1.5708, 0, l.s)); _m.compose(_v.set(l.x, l.y, l.z), _q, _s.setScalar(1)); this.lm.setMatrixAt(n, _m); } this.lm.instanceMatrix.needsUpdate = true;
    this.fm.visible = p.neve > .3; if (this.fm.visible) { this.ff.forEach((l, n) => { l.t += dt; if (l.y < (l.g ?? 0) + .02 || Math.hypot(l.x - cat.x, l.z - cat.z) > 9) { const a = Math.random() * 6.28, r = .6 + Math.random() * 3.5; l.x = cat.x + Math.cos(a) * r; l.z = cat.z + Math.sin(a) * r; l.y = cat.y + 1.5 + Math.random() * 2; if (l.y < this.topAt(l.x, l.z)) { l.y = -60; l.g = -90; l.x = 999; } else l.g = Math.max(0, solids.ground(l.x, l.y, l.z, .02, 30).y); } l.y -= .55 * dt; l.x += Math.sin(l.t * 1.3 + l.s) * .25 * dt; _m.makeScale(1, 1, 1).setPosition(l.x, l.y, l.z); this.fm.setMatrixAt(n, _m); }); this.fm.instanceMatrix.needsUpdate = true; }
  }
  // cosa c'è da acchiappare vicino a un punto
  vicina(p, r) { let best = null, bd = r; for (const l of this.lf) if (l.st === 'aria') { const d = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z); if (d < bd) { bd = d; best = l; best.tipo = 'foglia'; } } if (this.fm.visible) for (const l of this.ff) { const d = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z); if (d < bd) { bd = d; best = l; best.tipo = 'fiocco'; } } return best; }
  prendi(l) { if (l.tipo === 'foglia') { l.st = 'giu'; l.y = -50; l.t = 0; } else l.y = -60; }
}
const _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3();
