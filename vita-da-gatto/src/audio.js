// ─────────────────────────────────────────────────────────────────────────────
// audio.js — tutti i suoni di "Vita da gatto", sintetizzati al volo.
//
// Come funziona, in breve:
//  1. I GENERATORI calcolano ogni suono campione per campione in un Float32Array
//     (modelli modali per gli oggetti, sorgente glottale + formanti per i versi).
//     Girano nei momenti liberi del browser, a turno, così non rubano fotogrammi.
//  2. Il MOTORE riproduce quei buffer con pochissimi nodi per voce
//     (sorgente → volume → pan), più un po' di riverbero condiviso.
//  3. Un battito a 80 ms gestisce musica, uccellini e cicli da spegnere.
//     ciclo() e ambiente(), chiamati a ogni fotogramma, scrivono solo numeri.
// ─────────────────────────────────────────────────────────────────────────────

const DUE_PI = Math.PI * 2;
const caso = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const scegli = (l) => l[(Math.random() * l.length) | 0];
const limita = (v, a = 0, b = 1) => (v > a ? (v < b ? v : b) : a); // NaN → a
const mischia = (a, b, t) => a + (b - a) * t;

// ═════════════════════════════ MATTONI DI SINTESI ════════════════════════════

const vuoto = (sr, sec) => new Float32Array(Math.ceil(sr * sec));

/** Filtro a variabili di stato (TPT): stabile anche con frequenza che si muove. */
class Filtro {
  constructor(sr, f, q = 0.7) {
    this.sr = sr;
    this.s1 = this.s2 = 0;
    this.basso = this.banda = this.alto = 0;
    this.accorda(f, q);
  }
  accorda(f, q) {
    const g = Math.tan(Math.PI * Math.min(f, this.sr * 0.45) / this.sr);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }
  passa(x) {
    const v3 = x - this.s2;
    const v1 = this.a1 * this.s1 + this.a2 * v3;
    const v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    this.basso = v2;
    this.banda = v1 * this.k; // guadagno 1 al centro
    this.alto = x - this.k * v1 - v2;
  }
}

/** Modo di vibrazione: sinusoide smorzata. `scivola` = rapporto di frequenza finale. */
function modo(b, sr, t0, f, amp, dec, scivola = 1, attacco = 0.0008) {
  const i0 = (t0 * sr) | 0;
  const n = Math.min(b.length - i0, (dec * 7 * sr) | 0);
  const calo = Math.exp(-1 / (dec * sr));
  const na = Math.max(1, attacco * sr);
  let fase = 0, env = amp;
  let passo = DUE_PI * f / sr;
  const fine = passo * scivola;
  const inerzia = 1 / (dec * 1.2 * sr);
  for (let i = 0; i < n; i++) {
    b[i0 + i] += Math.sin(fase) * env * (i < na ? i / na : 1);
    fase += passo;
    passo += (fine - passo) * inerzia;
    env *= calo;
  }
}

/** Sbuffo di rumore filtrato, con frequenza che scivola da f0 a f1. */
function sbuffo(b, sr, t0, dur, amp, f0, f1, q = 0.8, tipo = 'banda', attacco = 0.002, grana = 0) {
  const i0 = (t0 * sr) | 0;
  const n = Math.min(b.length - i0, (dur * sr) | 0);
  const na = Math.max(1, attacco * sr);
  const flt = new Filtro(sr, f0, q);
  let g = 1;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    if ((i & 15) === 0) {
      flt.accorda(f0 * Math.pow(f1 / f0, p), q);
      // "grana": ampiezza a scatti, per fruscii e scricchiolii
      if (grana && Math.random() < 0.12) g = 1 - grana * Math.random();
    }
    flt.passa(Math.random() * 2 - 1);
    const env = (i < na ? i / na : 1) * (1 - p) * (1 - p);
    b[i0 + i] += flt[tipo] * env * amp * g;
  }
}

/** Interpola una tabella [[t, v1, v2…], …] sulla colonna c, con curva morbida. */
function curva(tab, t, c = 1) {
  if (t <= tab[0][0]) return tab[0][c];
  for (let i = 1; i < tab.length; i++) {
    if (t <= tab[i][0]) {
      const a = tab[i - 1], z = tab[i];
      const p = (t - a[0]) / (z[0] - a[0]);
      return mischia(a[c], z[c], p * p * (3 - 2 * p));
    }
  }
  return tab[tab.length - 1][c];
}

/**
 * Voce felina: impulsi glottali (dente di sega senza aliasing, addolcito) che
 * attraversano cinque formanti in cascata, mosse nel tempo come una bocca vera.
 */
function voce(sr, o) {
  const b = vuoto(sr, o.dur + 0.03);
  const n = (o.dur * sr) | 0;
  // coefficienti e memorie dei cinque risonatori (Klatt)
  const A = new Float64Array(5), B = new Float64Array(5), C = new Float64Array(5);
  const Y1 = new Float64Array(5), Y2 = new Float64Array(5);
  const fis = [5300, 7400];
  const larg = [0.2, 0.09, 0.08, 0.08, 0.09];
  let fase = Math.random(), dispari = 0, tremolio = 0, sorg = 0, prec = 0;
  let passo = 0, amp = 0, ampObb = 0, trillo = 1, apertura = 0.3;
  const vibF = caso(5.3, 6.8), vibF0 = caso(DUE_PI);
  const trF = o.trilloHz || 27;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) {
      const t = i / n, s = i / sr;
      tremolio += (caso(-1, 1) - tremolio) * 0.05; // microvariazioni di intonazione
      const vib = Math.sin(vibF0 + DUE_PI * vibF * s) * (o.vib ?? 0.012) * limita(t * 2.5);
      const f0 = curva(o.f0, t) * (1 + vib + tremolio * 0.03);
      passo = f0 / sr;
      ampObb = curva(o.amp, t);
      apertura = curva(o.forme, t, 4);
      for (let k = 0; k < 5; k++) {
        const f = Math.min(k < 3 ? curva(o.forme, t, k + 1) : fis[k - 3], sr * 0.44);
        const r = Math.exp(-Math.PI * (60 + f * larg[k]) / sr);
        C[k] = -r * r;
        B[k] = 2 * r * Math.cos(DUE_PI * f / sr);
        A[k] = 1 - B[k] - C[k];
      }
      if (o.trillo) {
        const quanto = o.trillo * limita((o.trilloFine - t) * 8);
        trillo = 1 - quanto * (0.5 + 0.5 * Math.sin(DUE_PI * trF * s));
      }
    }
    amp += (ampObb - amp) * 0.01;
    fase += passo;
    if (fase >= 1) { fase -= 1; dispari ^= 1; }
    // dente di sega con correzione polyBLEP
    let x = 1 - 2 * fase;
    if (fase < passo) { const p = fase / passo; x += p + p - p * p - 1; }
    else if (fase > 1 - passo) { const p = (fase - 1) / passo; x += p * p + p + p + 1; }
    // voce roca: un impulso sì e uno no è più debole
    if (o.ruvido && dispari) x *= 1 - o.ruvido;
    // bocca chiusa = sorgente scura, bocca aperta = sorgente brillante
    sorg += (x - sorg) * (0.16 + 0.5 * apertura);
    x = sorg + (Math.random() * 2 - 1) * (o.fiato ?? 0.05) * (0.35 + 0.65 * fase);
    x *= amp * trillo;
    for (let k = 0; k < 5; k++) {
      const y = A[k] * x + B[k] * Y1[k] + C[k] * Y2[k];
      Y2[k] = Y1[k];
      Y1[k] = y;
      x = y;
    }
    b[i] = x + (x - prec) * 1.6; // un po' d'aria in alto
    prec = x;
  }
  return b;
}

// Posizioni della bocca: [F1, F2, F3, apertura] per un tratto vocale da gatto
const BOCCA = {
  m: [330, 1350, 3200, 0.05],
  i: [560, 2900, 3900, 0.45],
  e: [820, 2450, 3700, 0.7],
  a: [1280, 2100, 3600, 1],
  o: [820, 1380, 3300, 0.6],
  u: [460, 980, 3100, 0.2],
};
const bocche = (...l) => l.map(([t, v]) => [t, ...BOCCA[v]]);

/** Rifinitura: toglie la continua, sfuma i bordi, porta al livello voluto. */
function rifinisci(b, sr, livello) {
  const r = 1 - DUE_PI * 28 / sr;
  let x1 = 0, y = 0;
  for (let i = 0; i < b.length; i++) { const x = b[i]; y = x - x1 + r * y; x1 = x; b[i] = y; }
  const na = Math.min(b.length >> 2, (sr * 0.0006) | 0), nz = Math.min(b.length >> 2, (sr * 0.012) | 0);
  for (let i = 0; i < na; i++) b[i] *= i / na;
  for (let i = 0; i < nz; i++) b[b.length - 1 - i] *= i / nz;
  return livella(b, sr, livello);
}

/** Volume percepito: limita sia il picco sia l'energia su finestre di 50 ms. */
function livella(b, sr, livello) {
  let picco = 1e-9, rms = 1e-9;
  const fin = (sr * 0.05) | 0;
  for (let i = 0; i < b.length;) {
    let s = 0;
    const z = Math.min(b.length, i + fin);
    for (; i < z; i++) { const a = Math.abs(b[i]); if (a > picco) picco = a; s += a * a; }
    rms = Math.max(rms, Math.sqrt(s / fin));
  }
  const g = Math.min(livello / picco, livello * 0.36 / rms);
  for (let i = 0; i < b.length; i++) b[i] *= g;
  return b;
}

// ═══════════════════════════════ SUONI UNA TANTUM ════════════════════════════
// nome: [livello, varianti, generatore(sr)]  — "rinnova" = sempre nuovo a ogni uso

/** Nota tipo celesta/carillon, per i motivi di scoperta. */
function carillon(b, sr, t, f, amp, dec = 0.5) {
  modo(b, sr, t, f, amp, dec, 1, 0.002);
  modo(b, sr, t, f * 2.002, amp * 0.28, dec * 0.6, 1, 0.002);
  modo(b, sr, t, f * 4.01, amp * 0.16, dec * 0.22);
  modo(b, sr, t, f * 9.2, amp * 0.03, 0.02);
}
const nota = (m) => 440 * Math.pow(2, (m - 69) / 12);

const SUONI = {
  miao: [0.8, 4, (sr) => {
    const h = caso(0.88, 1.14), cima = caso(0.32, 0.46);
    return voce(sr, {
      dur: caso(0.62, 0.95),
      f0: [[0, 430 * h], [0.12, 500 * h], [cima, caso(660, 760) * h], [0.72, 560 * h], [1, caso(340, 430) * h]],
      forme: bocche([0, 'm'], [0.09, 'm'], [0.2, 'i'], [caso(0.42, 0.5), 'a'], [0.8, 'o'], [1, 'u']),
      amp: [[0, 0], [0.07, 0.35], [0.2, 0.75], [0.42, 1], [0.75, 0.7], [1, 0]],
      vib: caso(0.008, 0.018), fiato: caso(0.03, 0.08),
    });
  }, true],
  miao_corto: [0.72, 4, (sr) => {
    const h = caso(0.92, 1.2);
    return voce(sr, {
      dur: caso(0.26, 0.38),
      f0: [[0, 520 * h], [0.35, 720 * h], [1, 470 * h]],
      forme: bocche([0, 'm'], [0.14, 'm'], [0.34, 'e'], [0.62, 'a'], [1, 'o']),
      amp: [[0, 0], [0.12, 0.45], [0.4, 1], [0.7, 0.7], [1, 0]],
      vib: 0.004, fiato: 0.05,
    });
  }, true],
  miao_domanda: [0.75, 4, (sr) => {
    const h = caso(0.9, 1.12);
    return voce(sr, {
      dur: caso(0.5, 0.72),
      f0: [[0, 480 * h], [0.3, 530 * h], [0.5, 500 * h], [1, caso(800, 930) * h]],
      forme: bocche([0, 'm'], [0.1, 'm'], [0.22, 'i'], [0.45, 'e'], [0.8, 'a'], [1, 'e']),
      amp: [[0, 0], [0.1, 0.4], [0.35, 0.8], [0.75, 1], [0.9, 0.7], [1, 0]],
      trillo: caso() < 0.5 ? 0.6 : 0, trilloFine: 0.3, vib: 0.007, fiato: 0.06,
    });
  }, true],
  miao_basso: [0.75, 3, (sr) => {
    const h = caso(0.88, 1.12);
    return voce(sr, {
      dur: caso(0.95, 1.4),
      f0: [[0, 190 * h], [0.3, 255 * h], [0.55, 275 * h], [0.8, 235 * h], [1, 165 * h]],
      forme: bocche([0, 'm'], [0.15, 'u'], [0.5, 'a'], [0.8, 'o'], [1, 'u']),
      amp: [[0, 0], [0.12, 0.5], [0.5, 1], [0.8, 0.75], [1, 0]],
      ruvido: caso(0.3, 0.55), vib: 0.016, fiato: 0.1,
    });
  }, true],
  trillo: [0.6, 4, (sr) => {
    const h = caso(0.9, 1.15);
    return voce(sr, {
      dur: caso(0.34, 0.5),
      f0: [[0, 330 * h], [0.5, 430 * h], [1, caso(620, 760) * h]],
      forme: bocche([0, 'u'], [0.4, 'o'], [0.72, 'i'], [1, 'e']),
      amp: [[0, 0], [0.1, 0.7], [0.55, 0.9], [0.8, 1], [1, 0]],
      trillo: 0.92, trilloFine: 0.72, trilloHz: caso(25, 31), vib: 0, fiato: 0.07,
    });
  }, true],
  soffio: [0.6, 3, (sr) => {
    const d = caso(0.55, 0.8), b = vuoto(sr, d);
    sbuffo(b, sr, 0, d, 1, 3400, 2500, 1.6, 'banda', 0.03, 0.35);
    sbuffo(b, sr, 0, d, 0.7, 7200, 5600, 1.2, 'banda', 0.045, 0.2);
    sbuffo(b, sr, 0.01, d * 0.7, 0.25, 1100, 800, 2, 'banda', 0.03, 0.8);
    return b;
  }],

  // — il cane —
  abbaio: [0.62, 5, (sr) => {
    const h = caso(0.88, 1.1), d = caso(0.17, 0.23), b = voce(sr, {
      dur: d, f0: [[0, 210 * h], [0.22, 390 * h], [0.5, 340 * h], [1, 150 * h]],
      forme: [[0, 420, 1000, 2500, 0.2], [0.2, 820, 1350, 2600, 1], [0.65, 700, 1150, 2500, 0.9], [1, 380, 850, 2400, 0.2]],
      amp: [[0, 0], [0.08, 0.9], [0.35, 1], [0.7, 0.5], [1, 0]], ruvido: caso(0.35, 0.55), vib: 0, fiato: 0.35,
    });
    sbuffo(b, sr, 0, d * 0.8, 0.12, 1500, 800, 1, 'banda', 0.006, 0.4);
    return b;
  }, true],
  guaito: [0.5, 3, (sr) => {
    const h = caso(0.92, 1.12);
    return voce(sr, {
      dur: caso(0.3, 0.42), f0: [[0, 620 * h], [0.25, 1080 * h], [0.6, 860 * h], [1, 520 * h]],
      forme: [[0, 600, 1500, 2900, 0.3], [0.4, 950, 1800, 3000, 0.8], [1, 500, 1200, 2700, 0.2]],
      amp: [[0, 0], [0.12, 1], [0.6, 0.6], [1, 0]], vib: 0.02, fiato: 0.06,
    });
  }, true],

  // — zampe e salti —
  passo: [0.16, 6, (sr) => {
    const b = vuoto(sr, 0.1);
    modo(b, sr, 0.001, caso(150, 215), 0.6, caso(0.012, 0.018), 0.7, 0.003);
    modo(b, sr, 0.001, caso(380, 520), 0.3, 0.008, 0.8, 0.002);
    sbuffo(b, sr, 0, caso(0.03, 0.05), 2.2, caso(900, 1400), 600, 0.7, 'basso', 0.003);
    if (caso() < 0.35) sbuffo(b, sr, caso(0.008, 0.02), 0.008, 0.3, 4200, 3800, 2); // unghietta
    return b;
  }],
  salto: [0.3, 3, (sr) => {
    const b = vuoto(sr, 0.26);
    sbuffo(b, sr, 0, 0.05, 0.6, 700, 300, 0.7, 'basso', 0.002);
    sbuffo(b, sr, 0.015, 0.23, 0.7, caso(450, 600), caso(1300, 1700), 1.1, 'banda', 0.07);
    return b;
  }],
  atterra: [0.42, 4, (sr) => {
    const b = vuoto(sr, 0.3), d = caso(0.018, 0.035);
    for (const [t, a] of [[0, 1], [d, 0.75]]) { // zampe davanti, poi dietro
      modo(b, sr, t, caso(115, 140), 0.9 * a, 0.035, 0.6, 0.002);
      modo(b, sr, t, caso(260, 330), 0.6 * a, 0.02, 0.8, 0.001);
      sbuffo(b, sr, t, 0.07, 2.4 * a, 1400, 500, 0.7, 'basso', 0.002);
    }
    return b;
  }],
  zampata: [0.4, 4, (sr) => {
    const b = vuoto(sr, 0.2);
    sbuffo(b, sr, 0, caso(0.13, 0.18), 1, caso(800, 1000), caso(2600, 3400), 1.3, 'banda', 0.045);
    sbuffo(b, sr, 0.05, 0.04, 0.4, 900, 400, 0.7, 'basso', 0.002);
    return b;
  }],

  // — oggetti —
  vetro: [0.5, 4, (sr) => {
    const b = vuoto(sr, 1.15);
    sbuffo(b, sr, 0, 0.05, 1, 5200, 3200, 0.7, 'alto', 0.0005);
    modo(b, sr, 0, caso(900, 1300), 0.35, 0.025);
    for (let i = 0; i < 13; i++) modo(b, sr, caso(0.012), caso(2100, 8800), caso(0.1, 0.4), caso(0.03, 0.16));
    for (let i = 0; i < 22; i++) { // schegge che ricadono
      const t = 0.05 + Math.pow(caso(), 1.5) * 0.75, a = 0.38 * (1 - t) * caso(0.3, 1), f = caso(2800, 8000);
      modo(b, sr, t, f, a, caso(0.015, 0.07));
      modo(b, sr, t, f * caso(1.3, 1.7), a * 0.6, caso(0.01, 0.04));
    }
    return b;
  }],
  ceramica: [0.52, 4, (sr) => {
    const b = vuoto(sr, 0.85);
    sbuffo(b, sr, 0, 0.05, 0.9, 2600, 1400, 0.7, 'banda', 0.0005);
    modo(b, sr, 0, caso(190, 250), 0.6, 0.03, 0.8);
    for (let i = 0; i < 9; i++) modo(b, sr, caso(0.008), caso(750, 4200), caso(0.15, 0.45), caso(0.015, 0.06));
    for (let i = 0; i < 12; i++) { // cocci
      const t = 0.05 + Math.pow(caso(), 1.3) * 0.55, a = 0.5 * (0.9 - t) * caso(0.3, 1), f = caso(1100, 3800);
      modo(b, sr, t, f, a, caso(0.008, 0.03));
      modo(b, sr, t, f * 1.62, a * 0.5, 0.012);
    }
    return b;
  }],
  tonfo: [0.6, 3, (sr) => {
    const b = vuoto(sr, 0.42);
    modo(b, sr, 0, caso(85, 105), 1, 0.07, 0.6, 0.002);
    modo(b, sr, 0, caso(190, 240), 0.7, 0.035, 0.8);
    modo(b, sr, 0, caso(360, 430), 0.5, 0.022, 0.85); // si sente anche sulle casse piccole
    sbuffo(b, sr, 0, 0.14, 2.6, 1700, 350, 0.7, 'basso', 0.001);
    return b;
  }],
  legno: [0.5, 4, (sr) => {
    const b = vuoto(sr, 0.5), h = caso(0.85, 1.2);
    for (const [t, a] of [[0, 1], [caso(0.11, 0.15), 0.4], [caso(0.2, 0.24), 0.16]]) {
      for (const [f, g, d] of [[310, 1, 0.045], [790, 0.6, 0.028], [1480, 0.35, 0.016], [2350, 0.2, 0.009]]) {
        modo(b, sr, t, f * h * caso(0.98, 1.02), g * a, d);
      }
      sbuffo(b, sr, t, 0.012, 0.5 * a, 2500, 1500, 0.8, 'banda', 0.0005);
    }
    return b;
  }],
  carta: [0.4, 4, (sr) => {
    const b = vuoto(sr, 0.5);
    for (let i = 0, t = 0; i < 4; i++, t += caso(0.05, 0.09)) {
      sbuffo(b, sr, t, caso(0.07, 0.14), caso(0.4, 1), caso(1800, 3000), caso(3500, 5500), 0.8, 'banda', 0.012, 0.8);
    }
    const t = caso(0.2, 0.26); // il libro tocca terra
    modo(b, sr, t, caso(150, 190), 0.5, 0.03, 0.7, 0.002);
    sbuffo(b, sr, t, 0.06, 0.8, 1500, 500, 0.7, 'basso', 0.001);
    return b;
  }],
  metallo: [0.45, 4, (sr) => {
    const b = vuoto(sr, 1.2), h = caso(0.85, 1.25);
    const modi = [[520, 0.5, 0.16], [1130, 0.8, 0.22], [1790, 0.6, 0.18], [2650, 0.5, 0.13], [3880, 0.35, 0.09], [5230, 0.2, 0.05]];
    for (const [t, a] of [[0, 1], [caso(0.15, 0.2), 0.45], [caso(0.28, 0.33), 0.22], [caso(0.38, 0.41), 0.1]]) {
      for (const [f, g, d] of modi) modo(b, sr, t, f * h, g * a * caso(0.5, 1), d);
      sbuffo(b, sr, t, 0.01, 0.6 * a, 4500, 3000, 0.7, 'banda', 0.0004);
    }
    return b;
  }],
  cartone: [0.42, 5, (sr) => {
    const b = vuoto(sr, 0.5), n = 2 + (caso(3) | 0);
    for (let i = 0; i < n; i++) {
      const t = i * caso(0.07, 0.11);
      sbuffo(b, sr, t, caso(0.1, 0.2), caso(0.5, 1), caso(700, 1100), caso(1400, 2400), 0.9, 'banda', 0.015, 0.9);
      modo(b, sr, t + 0.005, caso(170, 260), 0.28, 0.03, 0.9, 0.003); // scatola vuota che risuona
    }
    for (let i = 0; i < 9; i++) sbuffo(b, sr, caso(0.35), 0.006, caso(0.3, 0.8), 2400, 1500, 1.5); // crepitii
    return b;
  }],
  palla: [0.42, 4, (sr) => {
    const b = vuoto(sr, 0.28), f = caso(300, 360);
    modo(b, sr, 0, f, 1, 0.045, 0.62, 0.0015);
    modo(b, sr, 0, f * 2.3, 0.35, 0.02, 0.7);
    sbuffo(b, sr, 0, 0.015, 0.5, 1800, 900, 0.8, 'banda', 0.0005);
    return b;
  }],
  foglia: [0.13, 4, (sr) => {
    const b = vuoto(sr, 0.35);
    for (let i = 0, t = 0; i < 3; i++, t += caso(0.05, 0.1)) {
      sbuffo(b, sr, t, caso(0.05, 0.12), caso(0.4, 1), caso(3200, 4800), caso(2400, 3600), 1.1, 'banda', 0.01, 0.85);
    }
    return b;
  }],
  filo: [0.42, 3, (sr) => {
    const b = vuoto(sr, 1.3), f = caso(88, 112);
    for (let k = 1; k < 12; k++) { // corda un po' rigida, pizzicata vicino al bordo
      const a = Math.abs(Math.sin(k * 0.7)) / Math.pow(k, 0.75);
      modo(b, sr, 0, f * k * (1 + 0.0009 * k * k), a, 0.34 / (1 + k * 0.22), 0.96, 0.0015);
    }
    for (let i = 0; i < b.length; i++) { // l'oscillazione della corda si sente come tremolo
      const s = i / sr;
      b[i] *= 1 - 0.4 * (0.5 + 0.5 * Math.sin(DUE_PI * (9 - 3 * s) * s)) * Math.exp(-s * 1.5);
    }
    return b;
  }],
  campanella: [0.34, 4, (sr) => {
    const b = vuoto(sr, 1), h = caso(0.94, 1.06);
    for (const [t, a] of [[0, 1], [caso(0.07, 0.1), 0.6], [caso(0.15, 0.2), 0.35]]) {
      for (const [f, g, d] of [[2350, 1, 0.17], [3760, 0.45, 0.11], [5480, 0.3, 0.07], [7150, 0.12, 0.04]]) {
        modo(b, sr, t, f * h * caso(0.997, 1.003), g * a, d);
      }
    }
    return b;
  }],
  splat: [0.55, 4, (sr) => {
    const b = vuoto(sr, 0.55);
    modo(b, sr, 0, 130, 0.7, 0.03, 0.6, 0.002);
    sbuffo(b, sr, 0, 0.16, 1, 2800, 350, 1.1, 'basso', 0.002, 0.5);
    for (let i = 0; i < 8; i++) { // bollicine e gocce
      modo(b, sr, 0.02 + caso(0.35), caso(350, 1000), caso(0.12, 0.4), caso(0.008, 0.02), caso(1.5, 2.3), 0.003);
    }
    return b;
  }],
  timbro: [0.62, 3, (sr) => {
    const b = vuoto(sr, 0.3);
    modo(b, sr, 0, caso(112, 128), 1, 0.045, 0.7, 0.001);
    modo(b, sr, 0, caso(235, 260), 0.6, 0.03);
    modo(b, sr, 0, caso(400, 440), 0.55, 0.022);
    sbuffo(b, sr, 0, 0.035, 2, 2400, 700, 0.8, 'banda', 0.0005);
    sbuffo(b, sr, 0.09, 0.05, 0.16, 1500, 2600, 1, 'banda', 0.012, 0.8); // si stacca dal cartone
    return b;
  }],

  // — animaletti —
  squittio: [0.36, 4, (sr) => {
    const b = vuoto(sr, 0.4), n = 1 + (caso(3) | 0);
    for (let i = 0, t = 0; i < n; i++, t += caso(0.09, 0.13)) {
      verso(b, sr, t, caso(0.05, 0.08), caso(2900, 3400), caso(4100, 4800), caso(3000, 3500), caso(0.7, 1), 0.3);
    }
    return b;
  }],
  cinguettio: [0.34, 6, (sr) => {
    const b = vuoto(sr, 0.85), base = caso(2900, 3900), tipo = (caso(3) | 0);
    const n = 3 + (caso(4) | 0);
    for (let i = 0, t = 0; i < n && t < 0.7; i++) {
      const d = tipo === 1 ? caso(0.035, 0.05) : caso(0.06, 0.1);
      const su = tipo === 2 ? 0.8 : 1.35;
      const f = base * (tipo === 1 ? 1 + (i % 2) * 0.22 : caso(0.9, 1.15));
      verso(b, sr, t, d, f, f * su, f * caso(0.85, 1.1), caso(0.6, 1), 0.08);
      t += d + caso(0.02, 0.05);
    }
    return b;
  }],
  ali: [0.34, 4, (sr) => {
    const b = vuoto(sr, 0.7), ritmo = caso(0.062, 0.078);
    for (let i = 0; i < 8; i++) {
      const a = Math.exp(-i * 0.22);
      sbuffo(b, sr, i * ritmo, 0.055, a, caso(900, 1200), 420, 0.9, 'banda', 0.014);
      sbuffo(b, sr, i * ritmo + 0.008, 0.03, a * 0.35, 3200, 2200, 0.9, 'banda', 0.008);
    }
    return b;
  }],

  // — pappa —
  mangia: [0.4, 4, (sr) => {
    const b = vuoto(sr, 0.75);
    for (let i = 0, t = 0; i < 3; i++, t += caso(0.19, 0.24)) {
      for (let g = 0; g < 9; g++) { // ogni croccantino si rompe in tanti scrocchi
        const s = t + Math.pow(caso(), 1.6) * 0.085;
        sbuffo(b, sr, s, caso(0.004, 0.014), caso(0.4, 1), caso(1700, 3600), caso(1200, 2000), 1.4, 'banda', 0.0005);
        modo(b, sr, s, caso(500, 900), 0.18, 0.006);
      }
      sbuffo(b, sr, t, 0.1, 0.3, 700, 450, 1, 'banda', 0.01);
    }
    return b;
  }],
  acqua: [0.36, 4, (sr) => {
    const b = vuoto(sr, 0.85);
    for (let i = 0, t = 0; i < 4; i++, t += caso(0.18, 0.22)) {
      sbuffo(b, sr, t, 0.035, 0.35, 2200, 1200, 1.2, 'banda', 0.004);
      modo(b, sr, t + 0.012, caso(430, 560), 0.9, 0.016, caso(1.9, 2.4), 0.004);
      modo(b, sr, t + caso(0.04, 0.06), caso(800, 1100), 0.3, 0.01, 1.7, 0.003);
    }
    return b;
  }],

  // — motivi —
  tesoro: [0.42, 1, (sr) => {
    const b = vuoto(sr, 2);
    [72, 76, 79, 86].forEach((m, i) => carillon(b, sr, i * 0.1, nota(m), 0.8 + i * 0.06, 0.32));
    carillon(b, sr, 0.4, nota(83), 0.45, 0.4);
    return b;
  }],
  sblocco: [0.48, 1, (sr) => {
    const b = vuoto(sr, 2.6);
    [67, 72, 76, 79].forEach((m, i) => carillon(b, sr, i * 0.085, nota(m), 0.75, 0.25));
    [[0.42, 77], [0.56, 79]].forEach(([t, m]) => carillon(b, sr, t, nota(m), 0.8, 0.25));
    [60, 72, 76, 79, 84, 88].forEach((m, i) => carillon(b, sr, 0.74 + i * 0.012, nota(m), 0.6, 0.45));
    for (let i = 0; i < 9; i++) modo(b, sr, 0.8 + i * 0.065, nota(96 + [0, 2, 4, 7, 9][(caso(5) | 0)]), 0.11, 0.09);
    return b;
  }],
  missione: [0.42, 1, (sr) => {
    const b = vuoto(sr, 1.5);
    [[0, 67, 0.8], [0.15, 74, 0.8], [0.3, 72, 1]].forEach(([t, m, a]) => {
      carillon(b, sr, t, nota(m), a, 0.26);
      modo(b, sr, t, nota(m - 12), a * 0.5, 0.14, 1, 0.002);
    });
    return b;
  }],
  // — voci umane: un borbottio con le vocali vere, senza parole —
  uomo: [0.42, 6, (sr) => parlata(sr, caso(98, 132), 1)],
  donna: [0.42, 6, (sr) => parlata(sr, caso(185, 235), 1.16)],
  clic: [0.24, 3, (sr) => {
    const b = vuoto(sr, 0.07);
    modo(b, sr, 0, caso(1050, 1150), 0.8, 0.007);
    modo(b, sr, 0, caso(480, 520), 0.5, 0.009);
    sbuffo(b, sr, 0, 0.005, 0.4, 3500, 2500);
    return b;
  }],
};

/** Qualche sillaba detta a mezza bocca: formanti umane, tono che scende alla fine. */
function parlata(sr, tono, k) {
  const V = [[730, 1090, 2440, 1], [530, 1840, 2480, .7], [570, 840, 2410, .6], [300, 2200, 2950, .4], [320, 870, 2240, .3]], n = 3 + (caso(3) | 0), f0 = [], forme = [], amp = [[0, 0]];
  for (let i = 0; i < n; i++) { const a = (i + .12) / n, z = (i + .8) / n, v = scegli(V), q = tono * caso(.9, 1.22) * (1 - .14 * i / n); f0.push([a, q], [z, q * .95]); const r = [v[0] * k, v[1] * k, v[2] * k, v[3]]; forme.push([a, ...r], [z, ...r]); amp.push([a + .05 / n, caso(.7, 1)], [z, .55], [(i + .97) / n, .08]); }
  amp.push([1, 0]); return voce(sr, { dur: n * caso(.13, .17), f0, forme, amp, vib: .004, fiato: .05 });
}

/** Verso sottile di animaletto: fischio che sale e scende, con un'armonica. */
function verso(b, sr, t0, dur, f0, f1, f2, amp, armonica) {
  const i0 = (t0 * sr) | 0, n = Math.min(b.length - i0, (dur * sr) | 0);
  let fase = 0;
  for (let i = 0; i < n; i++) {
    const p = i / n;
    const f = p < 0.5 ? mischia(f0, f1, Math.sin(p * Math.PI)) : mischia(f2, f1, Math.sin(p * Math.PI));
    fase += DUE_PI * f / sr;
    const env = Math.sin(Math.PI * Math.sqrt(p));
    b[i0 + i] += amp * env * (Math.sin(fase) + armonica * Math.sin(fase * 2));
  }
}

// ═══════════════════════════════ SUONI CONTINUI ══════════════════════════════
// Si ripetono senza giunture: l'eccitazione è periodica e i filtri fanno due giri,
// tenendo il secondo, così arrivano al punto di partenza già "a regime".

function ciclico(n, fai) {
  const b = new Float32Array(n);
  for (let giro = 0; giro < 2; giro++) for (let i = 0; i < n; i++) b[i] = fai(i, giro);
  return b;
}
const rumoreDi = (n) => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = Math.random() * 2 - 1; return r; };

/** Scurisce un rumore ad anello (6 dB/ottava sopra f), senza giunture. */
function scuro(r, sr, f) {
  const a = 1 - Math.exp(-DUE_PI * f / sr);
  let y = 0;
  return ciclico(r.length, (i) => (y += (r[i] - y) * a));
}

/** Somma un modo smorzato in un anello (la coda rientra dall'inizio). */
function modoAnello(b, sr, i0, f, amp, dec, scivola = 1) {
  const n = Math.min(b.length, (dec * 6 * sr) | 0), c = Math.exp(-1 / (dec * sr));
  let fase = 0, env = amp, w = DUE_PI * f / sr;
  const dw = w * (scivola - 1) / n;
  for (let i = 0; i < n; i++) {
    b[(i0 + i) % b.length] += Math.sin(fase) * env * Math.min(1, i / 24);
    fase += w; w += dw; env *= c;
  }
}

const ANELLI = {
  // Fusa: la laringe apre e chiude ~25 volte al secondo; ogni scatto è uno sbuffo
  // d'aria che fa risuonare gola e torace. Inspira più acuto, espira più cupo.
  fusa: (sr) => {
    const respiri = [[0, 1.05, 27.5, 0.85], [1.17, 1.3, 24, 1], [2.6, 1, 27, 0.8], [3.72, 1.38, 23.5, 1]];
    const n = (5.24 * sr) | 0, exc = new Float32Array(n), r = rumoreDi(n);
    for (const [t0, d, hz, a] of respiri) {
      for (let t = 0; t < d;) {
        const p = t / d, inv = Math.pow(Math.sin(Math.PI * limita(0.04 + p * 0.94)), 0.55);
        const i0 = ((t0 + t) * sr) | 0, forza = a * inv * caso(0.8, 1.1), nn = (0.03 * sr) | 0;
        for (let i = 0; i < nn; i++) {
          const env = Math.exp(-i / (0.0075 * sr)) * Math.min(1, i / (0.0012 * sr));
          exc[(i0 + i) % n] += forza * env * (0.75 * r[(i0 + i) % n] + 0.5 * Math.cos(i / sr * DUE_PI * 95));
        }
        t += (1 / hz) * caso(0.96, 1.04);
      }
    }
    const f = [new Filtro(sr, 105, 2.2), new Filtro(sr, 235, 2.4), new Filtro(sr, 480, 2), new Filtro(sr, 1150, 1.3)];
    const g = [0.8, 1.3, 1.7, 1.2];
    return ciclico(n, (i) => {
      let y = 0;
      for (let k = 0; k < 4; k++) { f[k].passa(exc[i]); y += f[k].banda * g[k]; }
      return y;
    });
  },
  // Graffi: tre strappi al secondo, ognuno con le unghie che saltano di filo in filo
  graffi: (sr) => {
    const n = 2 * sr | 0, b = new Float32Array(n);
    for (let s = 0; s < 6; s++) {
      const t0 = s / 3 + caso(0.03), d = caso(0.19, 0.24), su = s % 2 ? 1.12 : 1;
      const tmp = vuoto(sr, 0.3);
      sbuffo(tmp, sr, 0, d, 0.5, 1900 * su, 1300 * su, 1.1, 'banda', 0.02, 0.5);
      for (let u = 0; u < 4; u++) {
        for (let t = caso(0.02); t < d; t += caso(0.004, 0.013)) {
          const a = Math.sin(Math.PI * limita(t / d + 0.08)) * caso(0.3, 1);
          sbuffo(tmp, sr, t, 0.005, a, caso(1800, 3800) * su, 1500, 1.5, 'banda', 0.0004);
        }
      }
      modo(tmp, sr, 0, 170, 0.35, 0.02, 0.8, 0.002); // la zampa che batte sull'imbottitura
      const i0 = (t0 * sr) | 0;
      for (let i = 0; i < tmp.length; i++) b[(i0 + i) % n] += tmp[i];
    }
    return b;
  },
  // Dondolio: due cigolii (andata e ritorno) fatti di micro-scatti nel metallo
  dondolio: (sr) => {
    const n = (3.4 * sr) | 0, exc = new Float32Array(n);
    for (const [t0, d, fa, fb] of [[0.15, 0.85, 75, 165], [1.85, 0.95, 150, 62]]) {
      for (let t = 0; t < d;) {
        const p = t / d;
        exc[((t0 + t) * sr) | 0] += Math.sin(Math.PI * p) * caso(0.5, 1);
        t += caso(0.9, 1.1) / mischia(fa, fb, p);
      }
    }
    const f = [new Filtro(sr, 640, 14), new Filtro(sr, 1270, 16), new Filtro(sr, 2180, 14)], g = [1, 0.8, 0.45];
    const b = ciclico(n, (i) => {
      let y = 0;
      for (let k = 0; k < 3; k++) { f[k].passa(exc[i]); y += f[k].banda * g[k]; }
      return y;
    });
    return b;
  },
  // Aspirapolvere: motorino che ronza, aria che soffia, spazzoline che battono
  robot: (sr) => {
    const n = 2 * sr | 0, r = rumoreDi(n), a = new Filtro(sr, 900, 0.7), c = new Filtro(sr, 2600, 1.4);
    return ciclico(n, (i) => {
      const t = i / sr; a.passa(r[i]); c.passa(r[i]);
      const motore = Math.sin(DUE_PI * 118 * t) * 0.3 + Math.sin(DUE_PI * 236 * t + 0.4) * 0.2 + Math.sin(DUE_PI * 708 * t) * 0.07;
      return (motore + a.banda * 0.5 + c.banda * 0.16) * (1 + 0.1 * Math.sin(DUE_PI * 9 * t));
    });
  },
  pioggia: (sr) => {
    const n = (4.3 * sr) | 0, r = rumoreDi(n);
    const a = new Filtro(sr, 1500, 0.6), c = new Filtro(sr, 6500, 0.6);
    const b = ciclico(n, (i) => { a.passa(r[i]); c.passa(a.alto + a.banda * 0.7); return c.basso * 0.22; });
    for (let i = 0; i < 420; i++) modoAnello(b, sr, caso(n) | 0, caso(1400, 5200), Math.pow(caso(), 3) * 0.5, caso(0.002, 0.005));
    for (let i = 0; i < 26; i++) modoAnello(b, sr, caso(n) | 0, caso(380, 950), caso(0.08, 0.3), caso(0.008, 0.016), 1.8); // gocce sul davanzale
    return b;
  },
  vento: (sr) => {
    const n = 9 * sr, r = scuro(rumoreDi(n), sr, 400);
    const a = new Filtro(sr, 400, 1.1), c = new Filtro(sr, 800, 7);
    const on = (i, k, f) => Math.sin(DUE_PI * k * i / n + f);
    return ciclico(n, (i) => {
      if ((i & 31) === 0) {
        a.accorda(380 * Math.pow(2, 0.7 * on(i, 2, 0) + 0.35 * on(i, 5, 1)), 1.1);
        c.accorda(760 * Math.pow(2, 0.4 * on(i, 2, 0.3) + 0.15 * on(i, 7, 2)), 7); // fischio tra i palazzi
      }
      a.passa(r[i]); c.passa(r[i]);
      const raffica = 0.55 + 0.3 * on(i, 2, 0.1) + 0.15 * on(i, 5, 1.2);
      return a.banda * raffica + c.banda * 0.35 * raffica * raffica;
    });
  },
  // Neve: quasi silenzio. Un fruscio ovattato e qualche cristallo.
  neve: (sr) => {
    const n = 7 * sr, r = rumoreDi(n), a = new Filtro(sr, 520, 0.6);
    const b = ciclico(n, (i) => { a.passa(r[i]); return a.basso * (0.7 + 0.3 * Math.sin(DUE_PI * i / n)); });
    for (let i = 0; i < 5; i++) modoAnello(b, sr, caso(n) | 0, nota(scegli([96, 98, 101, 103, 105])), caso(0.02, 0.05), 0.16);
    return b;
  },
  // Giorno: il brusio della città oltre i tetti
  brusio: (sr) => {
    const n = 11 * sr, r = scuro(rumoreDi(n), sr, 500), a = new Filtro(sr, 260, 0.6), c = new Filtro(sr, 620, 0.9);
    let auto = 0; // qualche macchina che passa lontano
    return ciclico(n, (i) => {
      if ((i & 127) === 0) {
        const p = DUE_PI * i / n;
        auto = 0.12 + 0.3 * Math.pow(0.5 + 0.5 * Math.sin(p), 4) + 0.18 * Math.pow(0.5 + 0.5 * Math.sin(2 * p + 2), 6);
      }
      a.passa(r[i]); c.passa(r[i]);
      return a.basso * 0.6 + c.banda * auto * 5;
    });
  },
  grilli: (sr) => {
    const n = (5.6 * sr) | 0, b = new Float32Array(n);
    for (const [f, a, per] of [[4250, 1, 0.7], [4720, 0.4, 0.933]]) {
      for (let t = caso(0.2); t < 5.3; t += per * caso(0.94, 1.06)) {
        if (caso() < 0.15) continue;
        for (let k = 0; k < 4; k++) { // ogni frinito = quattro colpi d'ala
          const i0 = ((t + k * 0.034) * sr) | 0, nn = (0.022 * sr) | 0;
          for (let i = 0; i < nn; i++) {
            const e = Math.sin(Math.PI * i / nn);
            b[(i0 + i) % n] += a * (0.55 + 0.15 * k) * e * e * Math.sin(DUE_PI * f * i / sr);
          }
        }
      }
    }
    return b;
  },
};
const LIV_ANELLI = { fusa: 0.6, graffi: 0.5, dondolio: 0.3, robot: 0.34, pioggia: 0.42, vento: 0.42, neve: 0.12, brusio: 0.16, grilli: 0.15 };

// ═══════════════════════════════ STRUMENTI MUSICALI ══════════════════════════
// Pochi campioni di base: le altre note si ottengono cambiando la velocità.

const STRUMENTI = {
  // Vibrafono: fondamentale lunga, quarta parziale breve, tremolo del motorino
  vibra: { basi: [57, 66, 75, 84], liv: 0.5, fai: (sr, m) => {
    const b = vuoto(sr, 2.9), f = nota(m), d = 0.85 * Math.pow(0.5, (m - 60) / 30);
    modo(b, sr, 0, f, 1, d, 1, 0.004);
    modo(b, sr, 0, f * 3.99, 0.16, d * 0.28, 1, 0.003);
    modo(b, sr, 0, f * 9.7, 0.025, 0.03);
    sbuffo(b, sr, 0, 0.02, 0.06, 900, 500, 0.8, 'basso', 0.002); // feltro del battente
    for (let i = 0; i < b.length; i++) b[i] *= 0.88 + 0.12 * Math.cos(DUE_PI * 4.6 * i / sr);
    return b;
  } },
  // Contrabbasso pizzicato: armoniche che si spengono dalle più alte
  basso: { basi: [31, 40, 49], liv: 0.55, fai: (sr, m) => {
    const b = vuoto(sr, 1.5), f = nota(m);
    for (let k = 1; k < 10; k++) {
      modo(b, sr, 0, f * k * (1 + 0.0002 * k * k), Math.abs(Math.sin(k * 0.85)) / Math.pow(k, 0.95), 0.36 / (1 + k * 0.45), 0.994, 0.004);
    }
    sbuffo(b, sr, 0, 0.018, 0.14, 1100, 600, 0.9, 'banda', 0.002); // polpastrello
    return b;
  } },
  spazzola: { basi: [60], liv: 0.14, fai: (sr) => {
    const b = vuoto(sr, 0.2);
    sbuffo(b, sr, 0, 0.19, 1, 3800, 5200, 0.7, 'banda', 0.03);
    return b;
  } },
};

// ═══════════════════════════════════ ARMONIA ═════════════════════════════════
// Accordo = [gradi di distanza dalla tonica in semitoni, tipo]

const TIPI = {
  M7: [0, 4, 7, 11, 14], M6: [0, 4, 7, 9, 14], m7: [0, 3, 7, 10, 14], m6: [0, 3, 7, 9, 14],
  d7: [0, 4, 7, 10, 14], d9b: [0, 4, 7, 10, 13], sus: [0, 5, 7, 10, 14], sem: [0, 3, 6, 10, 15], dim: [0, 3, 6, 9, 12],
};
const MAGGIORI = [
  [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, 'd7'], [4, 'm7'], [9, 'd9b'], [2, 'm7'], [7, 'sus']],
  [[0, 'M7'], [5, 'M7'], [4, 'm7'], [9, 'm7'], [2, 'm7'], [7, 'd7'], [0, 'M6'], [7, 'sus']],
  [[0, 'M7'], [0, 'M6'], [2, 'd7'], [2, 'd7'], [2, 'm7'], [1, 'd7'], [0, 'M7'], [7, 'sus']],
  [[0, 'M7'], [1, 'dim'], [2, 'm7'], [3, 'dim'], [4, 'm7'], [9, 'd9b'], [2, 'm7'], [7, 'd7']],
  [[5, 'M7'], [5, 'm6'], [4, 'm7'], [9, 'm7'], [2, 'm7'], [7, 'd7'], [0, 'M7'], [0, 'M6']],
];
const MINORI = [
  [[0, 'm7'], [5, 'm7'], [10, 'd7'], [3, 'M7'], [8, 'M7'], [2, 'sem'], [7, 'd9b'], [0, 'm6']],
  [[0, 'm7'], [0, 'm6'], [8, 'M7'], [8, 'M7'], [2, 'sem'], [7, 'd9b'], [0, 'm7'], [7, 'd9b']],
  [[0, 'm7'], [10, 'd7'], [8, 'M7'], [7, 'd9b'], [5, 'm7'], [0, 'm7'], [2, 'sem'], [7, 'd9b']],
];
const SCALA_MAG = [0, 2, 4, 5, 7, 9, 11], SCALA_MIN = [0, 2, 3, 5, 7, 8, 10];
// Cellule ritmiche di due battute, in ottavi [attacchi]; 3/4 = 6 ottavi, 4/4 = 8
const RITMI = {
  3: [[0, 4, 6], [0, 3, 4, 6], [2, 4, 6, 10], [0, 6, 8, 10], [0, 2, 4, 6]],
  4: [[0, 3, 6, 8], [1, 3, 6, 11], [0, 3, 8], [2, 3, 6, 10], [0, 5, 6, 11]],
};

// ═══════════════════════════════════ MOTORE ══════════════════════════════════

const MAX_EFFETTI = 15, MAX_NOTE = 9; // in tutto 24 voci
const BATTITO = 80, ANTICIPO = 0.45; // ms tra i controlli, secondi pianificati in avanti

let ctx = null, rotto = false, nataA = 0;
const nodi = {}; // bus e filtri permanenti
const vol = { effetti: 0.9, musica: 0.5, ambiente: 0.7 };
const scorta = Object.create(null); // nome → { buffer[], ultimo }
const campioni = Object.create(null); // strumento → AudioBuffer[]
const anelli = Object.create(null); // nome → AudioBuffer
const coda = []; // lavori di sintesi da fare nei momenti liberi
const vociEff = [], vociMus = [];

const nascosto = () => typeof document !== 'undefined' && document.hidden;

function inBuffer(dati) {
  const ab = ctx.createBuffer(1, dati.length, ctx.sampleRate);
  ab.getChannelData(0).set(dati);
  return ab;
}

// — produzione dei suoni, un lavoro alla volta —
function generaVariante(nome) {
  const [liv, , fai] = SUONI[nome];
  return inBuffer(rifinisci(fai(ctx.sampleRate), ctx.sampleRate, liv));
}
function prendiAnello(nome) {
  return anelli[nome] || (anelli[nome] = inBuffer(livella(ANELLI[nome](ctx.sampleRate), ctx.sampleRate, LIV_ANELLI[nome])));
}
function prendiCampione(str, i) {
  const s = STRUMENTI[str], c = campioni[str] || (campioni[str] = []);
  return c[i] || (c[i] = inBuffer(rifinisci(s.fai(ctx.sampleRate, s.basi[i]), ctx.sampleRate, s.liv)));
}
let lavoroInCorso = false;
function lavora() {
  if (lavoroInCorso || !coda.length) return;
  lavoroInCorso = true;
  const esegui = () => {
    lavoroInCorso = false;
    const l = coda.shift();
    try { l && l(); } catch { /* un suono in meno, pazienza */ }
    lavora();
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(esegui, { timeout: 400 });
  else setTimeout(esegui, 24);
}
function preparaTutto() {
  const giri = 6;
  for (let g = 0; g < giri; g++) {
    for (const nome in SUONI) {
      if (g < SUONI[nome][1]) coda.push(() => { const s = scorta[nome]; if (s.buffer.length < SUONI[nome][1]) s.buffer.push(generaVariante(nome)); });
    }
    if (g === 0) {
      for (const n in STRUMENTI) STRUMENTI[n].basi.forEach((_, i) => coda.push(() => prendiCampione(n, i)));
      for (const n in ANELLI) coda.push(() => prendiAnello(n));
    }
  }
  lavora();
}

// — voci —
function togli(lista, v) {
  const i = lista.indexOf(v);
  if (i >= 0) lista.splice(i, 1);
}
function scollega(v) {
  v.src.onended = null;
  v.src.disconnect();
  v.g.disconnect();
  if (v.p) v.p.disconnect();
}
/** Ferma in fretta ma senza clic la voce più vecchia. */
function ruba(lista) {
  const v = lista.shift(), ora = ctx.currentTime;
  if (!v) return;
  if (ctx.state !== 'running' || v.inizio > ora) { try { v.src.stop(); } catch {} scollega(v); return; }
  v.g.gain.cancelScheduledValues(ora);
  v.g.gain.setTargetAtTime(0, ora, 0.008);
  v.src.stop(ora + 0.05); // onended scollegherà i nodi
}
function riproduci(buffer, { quando = 0, volume = 1, pan = 0, velocita = 1, uscita, lista, max }) {
  while (lista.length >= max) ruba(lista);
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buffer;
  src.playbackRate.value = velocita;
  g.gain.value = volume;
  src.connect(g);
  let p = null;
  if (pan && ctx.createStereoPanner) {
    p = ctx.createStereoPanner();
    p.pan.value = limita(pan, -1, 1);
    g.connect(p).connect(uscita);
  } else g.connect(uscita);
  const v = { src, g, p, inizio: quando || ctx.currentTime };
  src.onended = () => { togli(lista, v); scollega(v); };
  src.start(quando);
  lista.push(v);
  return v;
}

/** Riverbero da stanza accogliente: breve, caldo, generato. */
function rispostaStanza() {
  const sr = ctx.sampleRate, n = (sr * 1.1) | 0, ab = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ab.getChannelData(c);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n;
      y += (Math.random() * 2 - 1 - y) * mischia(0.55, 0.12, p); // le code sono più scure
      d[i] = y * Math.exp(-p * 6.5) * Math.min(1, i / (sr * 0.006));
    }
  }
  return ab;
}

function costruisci() {
  const G = (v, verso) => { const g = ctx.createGain(); g.gain.value = v; if (verso) g.connect(verso); return g; };
  const PB = (f, verso) => { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = 0.5; b.connect(verso); return b; };

  // Uscita: compressore, poi una curva morbida che non supera mai 0.97
  const argine = ctx.createWaveShaper(), cv = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) {
    const x = i / 512 - 1, a = Math.abs(x);
    cv[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27));
  }
  argine.curve = cv;
  argine.connect(ctx.destination);
  const uscita = nodi.uscita = G(0.85, argine);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 4;
  comp.attack.value = 0.004; comp.release.value = 0.18;
  comp.connect(uscita);

  nodi.effetti = G(vol.effetti, comp);
  nodi.ambiente = G(vol.ambiente, comp);
  nodi.musica = G(vol.musica, comp);

  const stanza = ctx.createConvolver();
  stanza.buffer = rispostaStanza();
  nodi.effettiIn = G(1, nodi.effetti);
  nodi.timbro = PB(3600, nodi.musica); // colore della musica: di notte si chiude
  // un riverbero solo, ma il volume della musica deve valere anche per la sua coda
  const mandaMus = G(0.5, stanza);
  nodi.musica.connect(mandaMus);
  const mandaEff = G(0.16, stanza);
  nodi.effetti.connect(mandaEff);
  stanza.connect(comp);

  nodi.muro = G(1, nodi.ambiente); // in casa arriva anche più piano
  nodi.fuori = PB(16000, nodi.muro); // tutto ciò che sta fuori dalla finestra
}

// — suoni continui —
// Record fissi: nessuna allocazione nei fotogrammi in cui il valore non cambia.
const cont = {};
for (const [nome, tau, bus, sorgenti] of [
  ['fusa', 0.25, 'effettiIn', 1], ['graffi', 0.05, 'effettiIn', 1], ['dondolio', 0.2, 'effettiIn', 1], ['robot', 0.15, 'effettiIn', 1],
  ['pioggia', 0.8, 'fuori', 2], ['vento', 0.9, 'fuori', 2], ['neve', 1, 'fuori', 1], ['brusio', 1.5, 'fuori', 1], ['grilli', 1.2, 'fuori', 1],
]) cont[nome] = { nome, tau, bus, sorgenti, pubblico: bus === 'effettiIn', v: 0, messo: 0, vivo: null, spentoA: 0 };

function accendi(c) {
  const g = ctx.createGain(), pezzi = [g], ab = prendiAnello(c.nome);
  g.gain.value = 0;
  g.connect(nodi[c.bus]);
  const src = [];
  for (let i = 0; i < c.sorgenti; i++) {
    const s = ctx.createBufferSource();
    s.buffer = ab;
    s.loop = true;
    let arrivo = g;
    if (c.sorgenti > 1) {
      s.playbackRate.value = i ? 0.87 : 1; // due giri sfasati: larghezza e niente ripetizioni
      if (ctx.createStereoPanner) {
        arrivo = ctx.createStereoPanner();
        arrivo.pan.value = i ? 0.7 : -0.7;
        arrivo.connect(g);
        pezzi.push(arrivo);
      }
    }
    s.connect(arrivo);
    s.start(0, caso(ab.duration * 0.9));
    src.push(s);
  }
  c.vivo = { g, src, pezzi };
}
function spegni(c) {
  for (const s of c.vivo.src) { try { s.stop(); } catch {} s.disconnect(); }
  for (const p of c.vivo.pezzi) p.disconnect();
  c.vivo = null;
}
function applica(c) {
  if (!c.vivo) { if (!c.v) return; accendi(c); }
  c.vivo.g.gain.setTargetAtTime(c.v, ctx.currentTime, c.tau);
  c.messo = c.v;
  if (!c.v) c.spentoA = ctx.currentTime;
}

// — ambiente —
const amb = { attivo: false, pioggia: 0, vento: 0, neve: 0, notte: 0, interno: 0 };
let internoMesso = -1, prossimoUccello = 0;
function curaAmbiente(ora) {
  if (amb.attivo) {
    const quiete = (1 - amb.pioggia * 0.85) * (1 - amb.neve * 0.7);
    cont.pioggia.v = amb.pioggia;
    cont.vento.v = amb.vento;
    cont.neve.v = amb.neve;
    cont.brusio.v = (1 - amb.notte * 0.75) * (1 - amb.neve * 0.6);
    cont.grilli.v = amb.notte * (1 - amb.pioggia) * (1 - amb.neve);
    if (Math.abs(amb.interno - internoMesso) > 0.01) {
      internoMesso = amb.interno;
      nodi.muro.gain.setTargetAtTime(1 - 0.5 * internoMesso, ora, 0.25);
      nodi.fuori.frequency.setTargetAtTime(16000 * Math.pow(620 / 16000, internoMesso), ora, 0.25);
    }
    // cinguettii radi, solo di giorno e con tempo decente
    const giorno = (1 - amb.notte) * quiete;
    if (ora > prossimoUccello) {
      if (prossimoUccello && giorno > 0.4 && vol.ambiente > 0) {
        const pan = caso(-0.8, 0.8), v = caso(0.12, 0.34) * giorno;
        suonaSu('cinguettio', v, pan, caso(0.85, 1.15), nodi.fuori);
        if (caso() < 0.35) suonaSu('cinguettio', v * 0.6, -pan, caso(0.85, 1.15), nodi.fuori, ora + caso(1.1, 1.8));
      }
      prossimoUccello = ora + caso(4, 13);
    }
  }
  for (const nome in cont) {
    const c = cont[nome];
    if (Math.abs(c.v - c.messo) > 0.004 || (!c.v && c.messo)) applica(c);
    else if (c.vivo && !c.v && ora - c.spentoA > c.tau * 7) spegni(c);
  }
}

// — musica generativa —
const mus = { prossima: 0, brano: null, battuta: 0, note: [] };

function nuovoBrano() {
  const notte = amb.notte > 0.5;
  const tempi = caso() < 0.6 ? 3 : 4;
  const prog = scegli(notte ? MINORI : MAGGIORI);
  const ritmo = scegli(RITMI[tempi]);
  return {
    notte, tempi, prog,
    tonica: scegli(notte ? [0, 2, 9, 7] : [0, 5, 7, 10, 3]),
    quarto: 60 / (tempi === 3 ? caso(92, 108) : caso(104, 118)) * (notte ? 1.34 : 1),
    ritmo, risposta: scegli(RITMI[tempi]),
    contorno: Array.from({ length: 6 }, () => scegli([-4, -2, -2, 2, 2, 3, 5])),
    lunghezza: scegli([16, 16, 24]), // giri da 8 battute: dopo un po' è bello il silenzio
    melodia: notte ? 69 : 74, voci: [57, 62, 65],
  };
}

/** Nota dell'accordo (o della scala) più vicina a `m`, dentro l'estensione data. */
function vicina(m, classi, min, max) {
  let meglio = m, dist = 99;
  for (let n = min; n <= max; n++) {
    if (!classi.includes(((n % 12) + 12) % 12)) continue;
    const d = Math.abs(n - m) + Math.random() * 0.4;
    if (d < dist) { dist = d; meglio = n; }
  }
  return meglio;
}

function scriviBattuta(t0) {
  const B = mus.brano, k = mus.battuta, q = B.quarto, ottavo = q / 2;
  const ultima = k >= B.lunghezza;
  const [grado, tipoA] = ultima ? [0, B.notte ? 'm6' : 'M7'] : B.prog[k % 8];
  const rad = (B.tonica + grado) % 12;
  const note12 = TIPI[tipoA].map((s) => (rad + s) % 12);
  const agg = (t, str, m, v, pan = 0) => mus.note.push({ t: t0 + t + caso(0.014), str, m, v: v * caso(0.85, 1.1), pan });
  const fondo = vicina(36, [rad], 30, 43);

  // ripieno: terza, settima e nona, muovendo ogni voce il meno possibile
  const colore = [note12[1], note12[3], note12[4]];
  B.voci = B.voci.map((v, i) => vicina(v, [colore[i]], 52, 69));
  const accordo = (t, v) => B.voci.forEach((m, i) => agg(t + i * 0.012, 'vibra', m, v, -0.25));

  if (ultima) { // chiusa: accordo arpeggiato e si lascia spegnere
    agg(0, 'basso', fondo, 0.7);
    B.voci.forEach((m, i) => agg(0.02 + i * q * 0.5, 'vibra', m, 0.3, -0.2));
    agg(q * 1.5, 'vibra', vicina(B.melodia, [note12[1], note12[2]], 67, 81), 0.34, 0.2);
    return 5 * q;
  }

  if (B.tempi === 3) {
    agg(0, 'basso', fondo, 0.75);
    if (k % 2 && caso() < 0.35) agg(2 * q, 'basso', vicina(fondo + 5, [note12[2]], 33, 48), 0.45);
    if (caso() < 0.85) accordo(q, 0.15);
    if (caso() < 0.3) accordo(2 * q, 0.1);
    if (!B.notte) { agg(q, 'spazzola', 60, 0.4, 0.3); agg(2 * q, 'spazzola', 60, 0.28, 0.3); }
  } else {
    agg(0, 'basso', fondo, 0.72);
    agg(2 * q, 'basso', vicina(fondo + 5, [note12[2]], 33, 48), 0.5);
    if (caso() < 0.4) agg(3.5 * q, 'basso', fondo, 0.35);
    accordo(k % 2 ? ottavo : q, 0.14);
    if (caso() < 0.6) accordo(k % 2 ? 3 * q : 2.5 * q, 0.11);
    if (!B.notte) for (let i = 1; i < 4; i += 2) agg(i * q, 'spazzola', 60, 0.35, 0.3);
  }

  // melodia: frasi di 4 battute (motivo, risposta); ogni tanto tace
  const fraseMuta = k < 4 ? k < 2 : ((k >> 2) % 4 === 3);
  if (fraseMuta) return B.tempi * q;
  const cella = (k >> 1) % 2 ? B.risposta : B.ritmo, lungh = B.tempi * 2;
  const scala = (B.notte ? SCALA_MIN : SCALA_MAG).map((s) => (s + B.tonica) % 12);
  const min = B.notte ? 62 : 67, max = B.notte ? 77 : 82;
  cella.forEach((o, i) => {
    if ((o >= lungh ? 1 : 0) !== k % 2) return; // la cellula copre due battute
    if (caso() < (B.notte ? 0.25 : 0.14)) return;
    const s = o % lungh, forte = s % (B.tempi === 3 ? 6 : 4) === 0;
    let passo = B.contorno[i % 6] * (caso() < 0.15 ? -1 : 1);
    if (B.melodia > max - 4) passo = -Math.abs(passo);
    if (B.melodia < min + 4) passo = Math.abs(passo);
    // sui tempi forti note dell'accordo; altrove anche note di passaggio, più piano
    const diPassaggio = !forte && Math.abs(passo) <= 2 && caso() < 0.5;
    B.melodia = vicina(B.melodia + passo, diPassaggio ? scala : note12, min, max);
    agg(s * ottavo, 'vibra', B.melodia, forte ? 0.42 : diPassaggio ? 0.26 : 0.34, 0.18);
  });
  return B.tempi * q;
}

let timbroMesso = -1;
function curaMusica(ora) {
  if (!(vol.musica > 0)) { mus.note.length = 0; mus.brano = null; mus.prossima = ora + 1; return; }
  if (Math.abs(amb.notte - timbroMesso) > 0.02) {
    timbroMesso = amb.notte;
    nodi.timbro.frequency.setTargetAtTime(mischia(3600, 1300, timbroMesso), ora, 1.5);
  }
  if (!mus.prossima) mus.prossima = ora + 2.5; // un respiro prima di cominciare
  if (ora > mus.prossima + 1) mus.prossima = ora + 0.1; // siamo rimasti indietro: niente recuperi
  while (mus.prossima < ora + ANTICIPO) {
    if (!mus.brano) { mus.brano = nuovoBrano(); mus.battuta = 0; }
    // se è cambiata la luce, si chiude alla fine del giro
    const B = mus.brano;
    if (mus.battuta && mus.battuta % 8 === 0 && B.notte !== amb.notte > 0.5) B.lunghezza = Math.min(B.lunghezza, mus.battuta);
    const fine = mus.battuta >= B.lunghezza;
    mus.prossima += scriviBattuta(mus.prossima);
    mus.battuta++;
    if (fine) { mus.brano = null; mus.prossima += B.notte ? caso(14, 30) : caso(9, 22); }
  }
  for (let i = mus.note.length - 1; i >= 0; i--) {
    const n = mus.note[i];
    if (n.t > ora + ANTICIPO) continue;
    mus.note[i] = mus.note[mus.note.length - 1];
    mus.note.pop();
    if (n.t < ora - 0.15) continue;
    const S = STRUMENTI[n.str];
    let base = 0;
    for (let j = 1; j < S.basi.length; j++) if (Math.abs(S.basi[j] - n.m) < Math.abs(S.basi[base] - n.m)) base = j;
    riproduci(prendiCampione(n.str, base), {
      quando: Math.max(n.t, ora + 0.005), volume: n.v, pan: n.pan,
      velocita: Math.pow(2, (n.m - S.basi[base]) / 12), uscita: nodi.timbro, lista: vociMus, max: MAX_NOTE,
    });
  }
}

function battito() {
  if (!ctx || nascosto() || ctx.state !== 'running') return;
  try {
    const ora = ctx.currentTime;
    curaAmbiente(ora);
    curaMusica(ora);
  } catch (e) { if (!battito.detto) { battito.detto = true; console.warn('[audio]', e); } }
}

function suonaSu(nome, volume, pan, velocita, uscita, quando = 0) {
  const s = scorta[nome], def = SUONI[nome];
  if (!s.buffer.length) s.buffer.push(generaVariante(nome));
  let i = (Math.random() * s.buffer.length) | 0;
  if (i === s.ultimo && s.buffer.length > 1) i = (i + 1) % s.buffer.length; // mai due volte uguale di fila
  s.ultimo = i;
  riproduci(s.buffer[i], { quando, volume, pan, velocita, uscita, lista: vociEff, max: MAX_EFFETTI });
  // i versi non si riciclano: la variante appena usata viene rifatta da capo
  if (def[3] && !s.inArrivo) {
    s.inArrivo = true;
    coda.unshift(() => { s.inArrivo = false; s.buffer[i] = generaVariante(nome); });
    lavora();
  }
}

function riprendi() {
  if (!ctx || nascosto() || ctx.state === 'running' || ctx.state === 'closed') return;
  try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch {}
}

function alCambioVisibilita() {
  if (!ctx) return;
  const g = nodi.uscita.gain, ora = ctx.currentTime;
  g.cancelScheduledValues(ora);
  if (document.hidden) { // sfuma, poi dorme
    g.setTargetAtTime(0, ora, 0.015);
    setTimeout(() => { if (document.hidden) { try { ctx.suspend().catch(() => {}); } catch {} } }, 90);
  } else {
    riprendi();
    g.setTargetAtTime(0.85, ora, 0.08);
  }
}

// ═════════════════════════════════ API PUBBLICA ══════════════════════════════

export const audio = {
  /** Da chiamare su un gesto dell'utente. Si può richiamare quante volte si vuole. */
  avvia() {
    if (rotto) return;
    if (ctx) { riprendi(); return; }
    try {
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) { rotto = true; return; }
      ctx = new AC({ latencyHint: 'interactive' });
      costruisci();
      for (const nome in SUONI) scorta[nome] = { buffer: [], ultimo: -1, inArrivo: false };
      nataA = performance.now();
      riprendi();
      document.addEventListener('visibilitychange', alCambioVisibilita);
      // alcuni browser (iOS) rimettono in pausa l'audio: il gesto successivo lo sveglia
      for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, riprendi, { passive: true });
      setInterval(battito, BATTITO);
      preparaTutto();
      for (const nome in cont) if (cont[nome].v) applica(cont[nome]); // cicli chiesti prima dell'avvio
    } catch (e) {
      rotto = true;
      if (ctx) { try { ctx.close(); } catch {} }
      ctx = null;
      console.warn('[audio] WebAudio non disponibile', e);
    }
  },

  /** Volumi 0..1; quelli omessi restano come sono. */
  volumi({ effetti, musica, ambiente } = {}) {
    if (effetti !== undefined) vol.effetti = limita(effetti);
    if (musica !== undefined) vol.musica = limita(musica);
    if (ambiente !== undefined) vol.ambiente = limita(ambiente);
    if (!ctx) return;
    for (const n in vol) nodi[n].gain.setTargetAtTime(vol[n], ctx.currentTime, 0.06);
  },

  /** Suono una tantum. */
  suona(nome, { vol: volume = 1, pan = 0, pitch = 1 } = {}) {
    if (!ctx || nascosto() || !Object.prototype.hasOwnProperty.call(SUONI, nome)) return;
    if (!(volume > 0) || !(vol.effetti > 0)) return;
    // contesto ancora bloccato dal browser: non accumulare suoni da sparare tutti insieme
    if (ctx.state !== 'running' && performance.now() - nataA > 800) return;
    try {
      const motivo = nome === 'tesoro' || nome === 'sblocco' || nome === 'missione';
      const velocita = limita(pitch, 0.25, 4) * (motivo ? 1 : caso(0.965, 1.035));
      suonaSu(nome, Math.min(volume, 2), pan, velocita, nodi.effettiIn);
    } catch (e) { console.warn('[audio]', nome, e); }
  },

  /** Suono continuo; si può chiamare a ogni fotogramma. */
  ciclo(nome, intensita) {
    const c = cont[nome];
    if (!c || !c.pubblico) return;
    const v = limita(intensita);
    if (v === c.v) return;
    c.v = v;
    // accensioni, spegnimenti e salti subito; le sfumature le raccoglie il battito
    if (ctx && !nascosto() && (!v || !c.messo || Math.abs(v - c.messo) > 0.08)) {
      try { applica(c); } catch {}
    }
  },

  /** Stato del mondo fuori; si può chiamare a ogni fotogramma (scrive solo numeri). */
  ambiente(a) {
    if (!a) return;
    amb.attivo = true;
    amb.pioggia = limita(a.pioggia);
    amb.vento = limita(a.vento);
    amb.neve = limita(a.neve);
    amb.notte = limita(a.notte);
    amb.interno = limita(a.interno);
  },
};
