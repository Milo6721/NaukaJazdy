/* ============================================================
   PORY ROKU: wiosna i jesień w każdym świecie (lato to zwykły wygląd,
   a zima to pogoda „Śnieg”). Kolory liczy karta graficzna w materiałach,
   więc drzewa, trawa i pola zmieniają się wszędzie naraz. Liście leżą pod
   prawdziwymi drzewami, spadają z koron i lecą za przejeżdżającymi autami,
   a wiosną to samo robią płatki kwitnących drzew.
   ============================================================ */
'use strict';
/* uPora: x = jesień, y = wiosna. uLis: mapka opadłych liści wokół gracza, uLisP: róg mapki, 1 / bok, gęstość poza nią */
Object.assign(POGODA, { uKamD: { value: 0 }, /* wysokość terenu pod kamerą: materiały znają tylko położenie bez rzeźby terenu */ uPora: { value: new THREE.Vector2(0, 0) }, uLis: { value: null }, uLisP: { value: new THREE.Vector4(0, 0, 1 / 256, 0) } });
const PORA_GLSL = `uniform vec2 uPora; uniform sampler2D uLis; uniform vec4 uLisP;
  float lisNa(vec2 p){ vec2 q = (p - uLisP.xy) * uLisP.z, b = abs(q - .5); return mix(texture2D(uLis, q).r, uLisP.w, smoothstep(.44, .5, max(b.x, b.y))); }
  vec3 barwaLis(float h){ return uPora.y > 0. ? mix(vec3(.84, .8, .78), vec3(.82, .58, .64), step(.72, h)) : h < .42 ? mix(vec3(.56, .34, .045), vec3(.44, .2, .035), h * 2.4) : h < .62 ? vec3(.34, .09, .025) : h < .86 ? vec3(.2, .11, .045) : vec3(.3, .27, .06); }
  /* liście leżące na ziemi: z bliska widać każdy z osobna, z daleka tylko barwną plamę */
  void naZiemi(inout vec3 c, vec2 p, float ile, float dal, float mok){
    if (ile < .012) return; float wi = uPora.y, n = szum(p * .9 + 7.) * .6 + szum(p * 3.1) * .4, g = clamp(ile * (.3 + 1.35 * n), 0., 1.), bl = 1. - smoothstep(13., 36., dal); vec3 sr = (wi > 0. ? vec3(.7, .62, .62) : mix(vec3(.4, .2, .04), vec3(.24, .13, .045), szum(p * .37))) * (.7 + .5 * szum(p * 6.3)) * (1. - .35 * mok);
    c = mix(c, sr, g * (wi > 0. ? .1 : .42) * (1. - bl)); if (bl <= 0.) return;
    for (int i = 0; i < 3; i++) { float fi = float(i), r = (.115 + .035 * fi) * (wi > 0. ? .42 : 1.); vec2 q = p / r + vec2(3.7, 1.9) * fi, k = floor(q), m = mod(k, 509.) + fi * 31.; if (h2(m + .17) > g) continue;
      vec2 f = q - k - .5 - (vec2(h2(m + 3.1), h2(m + 8.7)) - .5) * .42; float a = h2(m + 5.3) * 6.283, l = .27 + .13 * h2(m + 1.9); f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; float e = 1. - f.x * f.x / (l * l), d = abs(f.y) - l * (wi > 0. ? .7 : .5) * e * (1. + .35 * f.x / l) * (1. + .18 * sin(f.x * 46.)), s = 1. - smoothstep(-.012, .03 + dal * .004, d); s *= step(0., e);
      vec3 kL = barwaLis(h2(m + 2.2)) * (.72 + .5 * h2(m + 6.6)) * (1. - .3 * mok) * (wi > 0. ? 1. : .82 + .9 * smoothstep(0., .5, abs(f.y) / l)); c *= 1. - .3 * bl * (1. - smoothstep(0., .1, d)); c = mix(c, kL, s * bl * .96); } }
  /* trawa i zioła: jesienią płowieją, wiosną są soczyście zielone */
  vec3 zielPory(vec3 c, float moc){ float z = clamp((c.g - max(c.r * .99, c.b * 1.2)) / max(c.g, .001) * 3.4, 0., 1.) * moc; return mix(c, uPora.y > 0. ? c.g * vec3(.62, 1.14, .3) : c.g * vec3(1.14, .95, .4), z * (uPora.y > 0. ? .72 : .6)); }
  float jasP(vec3 c){ return dot(c, vec3(.35, .55, .1)); }`;
/* korony drzew. vPor: los drzewa, gatunek (0 lipa i inne, 1 brzoza i wierzba, 2 iglaste, 3 krzewy, 4 żywopłot), sad */
const PORA_DRZEWO = `
  if (uPora.x + uPora.y > 0. && liscP > .5) {
    float H = vPor.x, L = jasP(diffuseColor.rgb), n1 = szum(vUv * ziaP), n2 = szum(vWp.xz * .9 + vWp.y * .8), g = gatP;
    if (uPora.x > 0.) {
      vec3 zo = vec3(2.6, 1.68, .17), po = vec3(2.6, 1.08, .13), cz = vec3(2.3, .5, .14), br = vec3(1.6, .88, .32), zi = vec3(1.2, 1.3, .3), a = H < .36 ? zo : H < .55 ? po : H < .64 ? cz : H < .84 ? mix(zi, zo, .5) : br;
      if (g > .5 && g < 1.5) a = mix(zo, zi, H * .55); if (g > 2.5) a = mix(zi, H < .3 ? cz : H < .6 ? zo : br, g > 3.5 ? .22 : .6);
      a = mix(a, br, .5 * smoothstep(.55, .85, n1)); a = mix(a, mix(zi, zo, .25), .55 * smoothstep(.55, .85, n2)); diffuseColor.rgb = a * L;
    } else {
      vec3 zi = mix(vec3(.98, 1.52, .3), vec3(1.34, 1.7, .34), H) * (.9 + .25 * n2), c = zi * L; float kw = max(vPor.z, g < .5 ? step(fract(H * 7.31), .17) : 0.);
      if (kw > .5) { vec3 k = fract(H * 13.7) < .68 ? vec3(.93, .92, .9) : vec3(.92, .62, .72); c = mix(c, k * min(1., .26 + 4.4 * L), smoothstep(.16, .3, n1)); } else if (g > 2.5 && g < 3.5 && fract(H * 7.31) < .34) c = mix(c, vec3(.9, .62, .04) * min(1., .35 + 5. * L), smoothstep(.3, .42, n1));
      diffuseColor.rgb = c;
    }
  }`;
const KOL_LISCI = [[.56, .34, .045], [.5, .25, .04], [.34, .09, .025], [.2, .11, .045], [.44, .3, .05]], KOL_PLATKI = [[.84, .8, .78], [.82, .58, .64]];
const sezon = {
  jest: 'lato', N: 256, drz: [], x: 1e9, z: 0, l: [], m: null, SPADA: 150, WIR: 170, t: 0,
  LISCIASTE: new Set(['lipa', 'brzoza', 'wierzba', 'robinia', 'krzew', 'krzak']), R: { lipa: 2.9, brzoza: 2.1, wierzba: 3, robinia: 2.8, krzew: 1.5, krzak: .9 }, WYS: { lipa: 6, brzoza: 7.4, wierzba: 5, robinia: 7, krzew: 1.8, krzak: .7 },
  /* śnieg to zima, tor wyścigowy ma zawsze lato */
  jaki(rodzaj, tor) { return rodzaj === 'snieg' ? 'zima' : tor ? 'lato' : ['wiosna', 'jesien'].includes(zapis.ust.sezon) ? zapis.ust.sezon : 'lato'; },
  /* jesienią słońce stoi niżej i świeci cieplej, wiosną powietrze jest przejrzyste */
  niebo(rodzaj, noc) { const s = this.jaki(rodzaj); return noc || rodzaj !== 'slonce' ? null : s === 'jesien' ? { gora: 0x3c78be, dol: 0xcbd6dc, sl: 0xffe0b0, moc: 2.25, mgla: [190, 700], zie: 0xa18a5e, kie: [.66, .5, .45] } : s === 'wiosna' ? { gora: 0x2c74cc, dol: 0xc4dff0 } : null; },
  ustaw(rodzaj, tor) {
    const s = this.jaki(rodzaj, tor), P = POGODA.uPora.value; if (!this.tex) { const t = this.tex = new THREE.DataTexture(new Uint8Array(this.N * this.N), this.N, this.N, THREE.LuminanceFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; POGODA.uLis.value = t; }
    P.set(s === 'jesien' ? 1 : 0, s === 'wiosna' ? 1 : 0); if (s === this.jest) return; this.jest = s; this.x = 1e9; if (TR.klucz) TR.klucz.fill(null); if (PO.klucz) PO.klucz.fill(null); UP.zr = null; for (const q of this.l) q.t = 0; if (this.m) this.m.visible = false;
  },
  kwitnie(t, x, z, sad) { const H = this.los(x, z); return !!sad || t === 'lipa' && (H * 7.31) % 1 < .17; },
  los(x, z) { const v = x * .7131 + z * .5177; return v - Math.floor(v); },
  /* drzewa, które na zdjęciach stoją bez liści, wiosną i jesienią mają korony; te w ogrodach i w sadzie wiosną kwitną */
  LISCIE: { klonZ: ['lipa', .5, .5], brzozaZ: ['brzoza', 1.15, 1.18], krzewZ: ['krzew', .8, .85] },
  model(p) {
    const s = this.jest; if (s !== 'jesien' && s !== 'wiosna') return p; if (p.por === s) return p.zLiscmi || p; p.por = s; const [t, od] = p.g.split('|'), q = this.LISCIE[t]; if (!q) { p.zLiscmi = null; return p; }
    const v = (p.c[0] + p.c[1] + p.c[2]) / 3, sad = t === 'klonZ' && s === 'wiosna' && (this.los(p.x, p.z) * 5.3) % 1 < .7; return p.zLiscmi = { x: p.x, y: p.y, z: p.z, a: p.a, g: q[0] + '|' + od, s: p.s * q[1], sz: p.sz && p.sz * q[1], sy: p.sy * q[2], c: [v, v, v + (sad ? 10 : 0)] };
  },
  /* wszystkie drzewa liściaste w zasięgu r, niezależnie od świata */
  drzewa(x, z, r, f) {
    for (const S of swiatyDrzew) if (S.G.visible && S.G.parent && (S.G !== swiat.miasto || swiat.miasto.visible)) for (const k in S.g) { const g = S.g[k]; if (this.LISCIASTE.has(g.t)) for (const p of g.l) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) f(g.t, p.x, p.y || 0, p.z, p.s, false); }
    if (gra.mod === lodz && lodz.GL && lodz.GL.visible) for (const C of lodz.kom.values()) { if (!C.gotowa || C.X > x + r || C.X + LK < x - r || C.Z > z + r || C.Z + LK < z - r) continue; for (const p0 of C.drz) { const p = this.model(p0), t = p.g.split('|')[0]; if (this.LISCIASTE.has(t) && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) f(t, p.x, p.y || 0, p.z, p.s, p.c[2] > 5); } }
  },
  /* mapka: metr na punkt, pod każdym drzewem plama liści, rozwiana trochę z wiatrem */
  mapka(x, z) {
    const N = this.N, D = this.tex.image.data, x0 = Math.round(x) - N / 2, z0 = Math.round(z) - N / 2, W = new Float32Array(N * N), jes = this.jest === 'jesien'; this.x = x; this.z = z; this.x0 = x0; this.z0 = z0; this.drz.length = 0; let suma = 0;
    this.drzewa(x, z, N / 2 + 6, (t, X, Y, Z, s, sad) => {
      const kw = !jes && this.kwitnie(t, X, Z, sad); if (!jes && !kw) return; const R = this.R[t] * s, a = Math.hypot(X - x, Z - z); if (a < 52) this.drz.push({ x: X, y: Y, z: Z, r: R, h: this.WYS[t] * s }); const moc = t === 'krzak' ? .35 : jes ? .85 : .42, dal = R * 2.7 + 1.6, cx = X + .7 - x0, cz = Z + .4 - z0;
      for (let j = Math.max(0, Math.floor(cz - dal)); j <= Math.min(N - 1, cz + dal); j++) for (let i = Math.max(0, Math.floor(cx - dal)); i <= Math.min(N - 1, cx + dal); i++) { const d = Math.hypot(i + .5 - cx, j + .5 - cz) / dal; if (d < 1) { const q = moc * (1 - gladko(.18, 1, d)), o = j * N + i; W[o] = 1 - (1 - W[o]) * (1 - q); } }
    });
    for (let i = 0; i < W.length; i++) suma += W[i]; /* wiatr roznosi trochę liści po całej okolicy */ const tlo = Math.min(jes ? .13 : .02, suma / W.length * .8); for (let i = 0; i < W.length; i++) D[i] = Math.round(255 * Math.max(W[i], tlo)); this.tex.needsUpdate = true; POGODA.uLisP.value.set(x0, z0, 1 / N, suma / W.length); this.sr = suma / W.length;
  },
  gestosc(x, z) { const N = this.N, i = Math.floor(x - this.x0), j = Math.floor(z - this.z0); return i < 0 || j < 0 || i >= N || j >= N || !this.tex ? 0 : this.tex.image.data[j * N + i] / 255; },
  zrob() {
    const c = plotno(64, 64), g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(3, 32); g.bezierCurveTo(16, 4, 42, 6, 61, 32); g.bezierCurveTo(42, 58, 16, 60, 3, 32); g.fill(); g.strokeStyle = '#b9b2a4'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 32); g.lineTo(58, 32); g.stroke(); const n = this.SPADA + this.WIR, t = wycinanka(c), G = new THREE.PlaneGeometry(1, 1); G.rotateX(-Math.PI / 2);
    const m = this.m = new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide }), n); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.name = 'lecace liscie'; scena.add(m); for (let i = 0; i < n; i++) this.l.push({ t: 0, wir: i >= this.SPADA });
  },
  nowy(q, x, y, z, vx, vy, vz, zie, t) { const p = this.jest === 'wiosna', K = p ? KOL_PLATKI : KOL_LISCI, k = K[Math.floor(Math.random() * K.length)], v = losuj(.8, 1.25); Object.assign(q, { x, y, z, vx, vy, vz, zie, t, a: losuj(0, TAU), b: losuj(-1, 1), sa: losuj(-4, 4), sb: losuj(2, 6), f: losuj(0, TAU), r: p ? losuj(.03, .05) : losuj(.075, .14), lezy: false, k: [k[0] * v, k[1] * v, k[2] * v] }); },
  /* auto jadące po liściach podrywa je za sobą */
  wir(p, dt) {
    const V = Math.abs(p.v || 0); if (V < 4 || p.heli || (p.wys || 0) > 2) return; const c = Math.cos(p.k), s = Math.sin(p.k), dl = (p.dl || 4.3) / 2, g = this.gestosc(p.x - c * dl, p.z - s * dl); if (g < .06 || Math.random() > dt * g * Math.min(46, V * 2.6) * (this.jest === 'wiosna' ? .6 : 1)) return;
    for (let i = 0; i < 2; i++) { const q = this.l[this.SPADA + (this.nr = ((this.nr || 0) + 1) % this.WIR)], b = rozrzut(.95), zn = Math.sign(p.v); this.nowy(q, p.x - c * dl * zn - s * b, (p.wys || 0) + .06, p.z - s * dl * zn + c * b, c * p.v * losuj(.15, .5) - s * b * 1.3 + rozrzut(.7), losuj(.7, 1.6) + V * .045, s * p.v * losuj(.15, .5) + c * b * 1.3 + rozrzut(.7), p.wys || 0, losuj(2.5, 5)); }
  },
  klatka(dt, x, z) {
    const s = this.jest; if (s !== 'jesien' && s !== 'wiosna') return; if (!this.m) this.zrob(); const M = this.m; this.t -= dt; if (Math.abs(x - this.x) + Math.abs(z - this.z) > 20 || lodz.zmianaLis || this.t < 0) { lodz.zmianaLis = false; this.t = 4; this.mapka(x, z); }
    M.visible = true; if (!dt) return; dt = Math.min(dt, .05); const D = this.drz, wi = pogoda.rodzaj === 'burza' ? 2.6 : pogoda.rodzaj === 'deszcz' ? 1.1 : .55, mok = pogoda.mokro;
    if (gra.stan === 'jazda' || gra.stan === 'wyscig') { const g = gracz; if (g && !g.pieszo) this.wir(g, dt); if (!mok) for (const p of ruch.auta) if (Math.abs(p.x - x) < 42 && Math.abs(p.z - z) < 42) this.wir(p, dt); }
    const A = M.instanceMatrix.array, K = M.instanceColor.array; let n = 0;
    for (const q of this.l) {
      if (q.t <= 0) { if (q.wir || !D.length || Math.random() > dt * (s === 'jesien' ? .45 : .3) * Math.min(1, D.length / 6) * (.6 + wi)) continue; const d = D[Math.floor(Math.random() * D.length)], a = losuj(0, TAU), r = Math.sqrt(Math.random()) * d.r; this.nowy(q, d.x + Math.cos(a) * r, d.y + d.h * losuj(.5, 1), d.z + Math.sin(a) * r, wi * .7, -.6, wi * .4, d.y, losuj(9, 15)); }
      q.t -= dt; if (!q.lezy) { q.f += dt * q.sb; const o = Math.exp(-dt * 1.9); q.vx = (q.vx - wi * .7) * o + wi * .7; q.vz = (q.vz - wi * .4) * o + wi * .4; q.vy = q.vy * o - (1 - o) * (this.jest === 'wiosna' ? .7 : 1.05); q.x += (q.vx + Math.sin(q.f) * .55) * dt; q.z += (q.vz + Math.cos(q.f * .8) * .55) * dt; q.y += q.vy * dt; q.a += q.sa * dt; q.b = Math.sin(q.f) * .95; if (q.y < q.zie + .02 && q.vy < 0) { q.y = q.zie + .02; q.lezy = true; q.b = .06; q.t = Math.min(q.t, losuj(1.5, 4)); } }
      const o = n * 16, c = Math.cos(q.a), S = Math.sin(q.a), cb = Math.cos(q.b), sb = Math.sin(q.b), r = q.r * Math.min(1, q.t * 2.5), w = r * .78; A[o] = c * cb * r; A[o + 1] = sb * r; A[o + 2] = S * cb * r; A[o + 3] = 0; A[o + 4] = -c * sb * r; A[o + 5] = cb * r; A[o + 6] = -S * sb * r; A[o + 7] = 0; A[o + 8] = -S * w; A[o + 9] = 0; A[o + 10] = c * w; A[o + 11] = 0; A[o + 12] = q.x; A[o + 13] = q.y; A[o + 14] = q.z; A[o + 15] = 1; K.set(q.k, n * 3); n++;
    }
    M.count = n; M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
  },
  /* ---------- pola: jesienią ścierniska i wschodzące oziminy, wiosną kwitnący rzepak i młode zboże ---------- */
  RZEPAK: [[1.246, .397], [1.2, .423]],
  rzepak(k) { return k[1] > .2 && this.RZEPAK.some(([r, b]) => Math.abs(k[0] / k[1] - r) < .014 && Math.abs(k[2] / k[1] - b) < .0125); },
  uprawa(T) {
    if (!T || this.jest !== 'jesien' && this.jest !== 'wiosna') return T; const { y, kol, u } = T;
    if (this.jest === 'jesien') return u === 1 ? { y, kol: [kol[0] * .92, kol[1] * .88, kol[2] * .8], u: 4 } : u === 2 ? { y, kol: [.085, .165, .03], u: 2, h: .36 } : T;
    return this.rzepak(kol) && u !== 2 && u !== 3 ? { y, kol, u: 5 } : u === 3 ? { y, kol: [.1, .2, .035], u: 3, h: .5 } : { y, kol: [.095, .2, .032], u: 2, h: u === 2 ? .78 : .55 };
  },
  /* łan kwitnącego rzepaku: zielone łodygi, a u góry gęste żółte kwiaty */
  texRzepak() {
    const W = 1024, H = 512, c = plotno(W, H), g = c.getContext('2d'), los = _lcg(8123), L = (a, b) => a + los() * (b - a), K = (x, f) => { for (const q of [-W, 0, W]) { if (x + q < -90 || x + q > W + 90) continue; g.save(); g.translate(x + q, 0); f(); g.restore(); } };
    for (let i = 0; i < 210; i++) { const x = L(0, W), h = L(300, 430), q = L(-24, 24), v = L(.6, 1.05), ga = [-1, 1, -1, 1].map(s => [s * L(22, 52), L(.55, .86), L(30, 74)]), lisc = [[L(-70, 70), L(.15, .5)], [L(-60, 60), L(.2, .6)]]; K(x, () => { g.strokeStyle = `rgb(${92 * v | 0},${132 * v | 0},${62 * v | 0})`; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(q * .2, H - h * .6, q, H - h); g.stroke(); g.fillStyle = `rgb(${84 * v | 0},${128 * v | 0},${70 * v | 0})`; for (const [a, t] of lisc) { const y = H - h * t; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(a * .5, y - 34, a, y - 8); g.quadraticCurveTo(a * .5, y + 6, 0, y); g.fill(); }
      const kw = (X, Y, n, R) => { for (let j = 0; j < n; j++) { const a = j * 2.4 + i, r = Math.sqrt(j / n) * R, u = .82 + .18 * ((j * 7 + i) % 5) / 4; g.fillStyle = `rgb(${246 * u | 0},${214 * u | 0},${38 * u | 0})`; g.beginPath(); g.ellipse(X + Math.cos(a) * r, Y + Math.sin(a) * r * .9, 4.4, 3.4, a, 0, TAU); g.fill(); } }; for (const [a, t, d] of ga) { const y = H - h * t; g.lineWidth = 2.2; g.beginPath(); g.moveTo(q * t, y); g.quadraticCurveTo(q * t + a * .7, y - d * .5, q * t + a, y - d); g.stroke(); kw(q * t + a, y - d, 16, 15); } kw(q, H - h, 24, 20); }); }
    const t = wycinanka(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
};
