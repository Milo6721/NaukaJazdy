'use strict';
/* Dłoń kierowcy w sportowej rękawiczce.
   Kształt powstaje z kości, stawów i mięśni jako gładka bryła, a palce same zamykają się na tym, co trzymają.
   Układ dłoni prawej: x do palców, y w stronę grzbietu, z w stronę małego palca. Lewa dłoń to jej lustrzane odbicie. */
const DLON = {
  /* staw u nasady, długości członów, promienie stawów, rozchylenie */
  palce: [
    { m: [.0905, .0015, -.0268], d: [.0455, .0265, .0195], r: [.0113, .0100, .0091, .0082], od: .075 },
    { m: [.0940, .0035, -.0060], d: [.0500, .0305, .0205], r: [.0115, .0102, .0092, .0083], od: .015 },
    { m: [.0880, .0020, .0140], d: [.0462, .0285, .0200], r: [.0110, .0097, .0088, .0080], od: -.045 },
    { m: [.0790, -.0025, .0322], d: [.0360, .0212, .0175], r: [.0099, .0087, .0079, .0072], od: -.12 }
  ],
  kciuk: { m: [.0205, -.0085, -.0225], d: [.0440, .0330, .0235], r: [.0150, .0125, .0113, .0094] },
  KOSCI: 17, krok: .0025
};
const _dm = new THREE.Matrix4(), _dv = new THREE.Vector3();
/* macierze kości dla ustawienia palców; p.z = [[podstawa, środek, koniec, rozchylenie]…], p.k = [odchylenie, opadanie, obrót, zgięcie, zgięcie końca] */
function kosciDloni(p, W) {
  W = W || Array.from({ length: DLON.KOSCI }, () => new THREE.Matrix4()); W[0].identity(); W[16].identity(); const R = _dm;
  DLON.palce.forEach((q, i) => { const a = p.z[i], M = W[1 + i * 3]; M.makeTranslation(...q.m).multiply(R.makeRotationY(q.od + (a[3] || 0))).multiply(R.makeRotationZ(-a[0])); W[2 + i * 3].copy(M).multiply(R.makeTranslation(q.d[0], 0, 0)).multiply(R.makeRotationZ(-a[1])); W[3 + i * 3].copy(W[2 + i * 3]).multiply(R.makeTranslation(q.d[1], 0, 0)).multiply(R.makeRotationZ(-a[2])); });
  const k = DLON.kciuk, a = p.k; W[13].makeTranslation(...k.m).multiply(R.makeRotationY(a[0])).multiply(R.makeRotationZ(-a[1])).multiply(R.makeRotationX(a[2])); W[14].copy(W[13]).multiply(R.makeTranslation(k.d[0], 0, 0)).multiply(R.makeRotationZ(-a[3])); W[15].copy(W[14]).multiply(R.makeTranslation(k.d[1], 0, 0)).multiply(R.makeRotationZ(-a[4])); return W;
}
const POZA_PLASKA = { z: [[0, 0, 0, .06], [0, 0, 0, .02], [0, 0, 0, -.02], [0, 0, 0, -.06]], k: [.82, .05, 0, 0, 0] };
const POZA_OTWARTA = { z: [[.32, .42, .22, .03], [.36, .46, .24, .01], [.42, .5, .26, -.01], [.46, .52, .28, -.03]], k: [.72, .3, -.75, .12, .18] };
/* w tym ustawieniu powstaje siatka: palce lekko zgięte i rozsunięte, żeby nic się nie zrosło */
const POZA_SIATKI = { z: [[.62, .66, .38, .07], [.66, .68, .4, .02], [.7, .7, .4, -.03], [.72, .7, .4, -.09]], k: [.86, .3, -.85, .22, .28] };
const mieszajPoze = (a, b, t) => ({ z: a.z.map((q, i) => q.map((v, j) => lerp(v, b.z[i][j] || 0, t))), k: a.k.map((v, i) => lerp(v, b.k[i], t)) });
/* bryła dłoni: odległość punktu od powierzchni */
function brylaDloni(W) {
  const T = (b, x, y, z) => { _dv.set(x, y, z).applyMatrix4(W[b]); return [_dv.x, _dv.y, _dv.z]; }, st = (a, b, r1, r2) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [a[0], a[1], a[2], x, y, z, 1 / Math.max(1e-9, x * x + y * y + z * z), r1, r2 - r1]; }, H = (a, b, r1, r2) => st(a, b, r1, r2);
  const P = DLON.palce, K = DLON.kciuk, k0 = T(13, 0, 0, 0), k1 = T(14, 0, 0, 0), k2 = T(15, 0, 0, 0), k3 = T(15, K.d[2], .0005, 0);
  /* śródręcze, kłąb kciuka, kłąb małego palca, błona przy kciuku, nadgarstek */
  const dl = [
    H([.004, .000, -.0125], [.0870, .0005, -.0245], .0165, .0122), H([.004, .002, -.004], [.0905, .0025, -.0060], .0170, .0124), H([.004, .002, .005], [.0845, .0012, .0135], .0170, .0120), H([.006, -.001, .0135], [.0755, -.0030, .0310], .0160, .0108),
    H(T(13, .002, -.001, 0), T(13, .034, -.0035, 0), .0148, .0140), H([.022, -.0105, .0205], [.058, -.0085, .0275], .0130, .0112), H([.012, -.0075, 0], [.060, -.0040, .006], .0135, .0110),
    H(T(13, .030, .001, .002), [.0640, -.002, -.0240], .0092, .0085),
    H([.004, 0, -.0105], [-.055, 0, -.0120], .0195, .0205), H([.004, 0, .0105], [-.055, 0, .0120], .0195, .0205)
  ], pal = P.map((q, i) => { const a = 1 + i * 3, p0 = T(a, 0, 0, 0), p1 = T(a + 1, 0, 0, 0), p2 = T(a + 2, 0, 0, 0), p3 = T(a + 2, q.d[2], .0004, 0), r = q.r; return { b: a, c: [H(p0, p1, r[0], r[1]), H(p1, p2, r[1], r[2]), H(p2, p3, r[2], r[3])], d: [H(T(a, q.d[0] * .34, -.0024, 0), T(a, q.d[0] * .66, -.0024, 0), r[0] * .93, r[1] * .96), H(T(a + 1, q.d[1] * .4, -.0019, 0), T(a + 1, q.d[1] * .62, -.0019, 0), r[1] * .93, r[2] * .95), H(T(a + 2, q.d[2] * .42, -.0014, 0), T(a + 2, q.d[2] * .8, -.0012, 0), r[2] * .96, r[3])], g: [H(T(a + 1, -.004, .0006, 0), T(a + 1, .004, .0006, 0), r[1] * .96, r[1] * .96), H(T(a, -.004, .002, 0), T(a, .006, .002, 0), r[0] * .93, r[0] * .93)] }; });
  const kc = { b: 14, c: [H(k1, k2, K.r[1], K.r[2]), H(k2, k3, K.r[2], K.r[3])], d: [H(T(15, K.d[2] * .35, -.0022, 0), T(15, K.d[2] * .78, -.0018, 0), K.r[2] * .95, K.r[3] * 1.02)], g: [H(T(14, -.004, .0012, 0), T(14, .004, .0012, 0), K.r[1] * .98, K.r[1] * .97)] };
  const o = (q, x, y, z) => { const a = x - q[0], b = y - q[1], c = z - q[2]; let t = (a * q[3] + b * q[4] + c * q[5]) * q[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = a - t * q[3], f = b - t * q[4], g = c - t * q[5]; return Math.sqrt(e * e + f * f + g * g) - q[7] - q[8] * t; };
  const s = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : a < b ? a : b; };
  const palma = (x, y, z) => { let d = o(dl[0], x, y, z); for (let i = 1; i < dl.length; i++) d = s(d, o(dl[i], x, y, z), .011); return d; };
  const palec = (F, x, y, z, D) => { const c = F.c, n = c.length; let p = o(c[0], x, y, z); if (D && p > .045) return D.v; if (n === 3) p = s(p, o(F.d[0], x, y, z), .004); p = s(p, o(F.g[n === 3 ? 1 : 0], x, y, z), .004); let m = o(c[1], x, y, z), e; if (n === 3) { m = s(m, o(F.d[1], x, y, z), .004); e = s(o(c[2], x, y, z), o(F.d[2], x, y, z), .003); m = s(m, e, .0035); m = s(m, o(F.g[0], x, y, z), .003); } else m = s(m, o(F.d[0], x, y, z), .004); return [p, m]; };
  const f = (x, y, z) => { const D = palma(x, y, z); let w = D; for (const F of pal) { if (o(F.c[0], x, y, z) > .06) continue; const [p, m] = palec(F, x, y, z), e = s(s(D, p, .0085), s(p, m, .0035), .0012); w = s(w, e, .0012); } const [p, m] = palec(kc, x, y, z), e = s(s(D, p, .0095), s(p, m, .004), .0012); return s(w, e, .0012); };
  return { f, palma, pal, kc, o, dl };
}
/* siatka bryły: liczymy tylko komórki przy powierzchni, a wierzchołki dosuwamy do niej dokładnie */
function siatkaBryly(f, a, b, h) {
  const n = [0, 1, 2].map(i => Math.ceil((b[i] - a[i]) / h / 4) * 4), [X, Y, Z] = n, A = X + 1, B = Y + 1, V = new Float32Array(A * B * (Z + 1)).fill(9), I = (i, j, k) => i + A * (j + B * k), kom = [], H = 4 * h;
  for (let k = 0; k < Z; k += 4) for (let j = 0; j < Y; j += 4) for (let i = 0; i < X; i += 4) { if (Math.abs(f(a[0] + (i + 2) * h, a[1] + (j + 2) * h, a[2] + (k + 2) * h)) > H * 1.05) continue; for (let r = 0; r <= 4; r++) for (let q = 0; q <= 4; q++) for (let p = 0; p <= 4; p++) { const e = I(i + p, j + q, k + r); if (V[e] === 9) V[e] = f(a[0] + (i + p) * h, a[1] + (j + q) * h, a[2] + (k + r) * h); } for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) kom.push(i + p, j + q, k + r); }
  const P = [], N = [], num = new Map(), T = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], w = new Float32Array(8), gr = (x, y, z) => { const e = .0004; return [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]; };
  for (let c = 0; c < kom.length; c += 3) { const i = kom[c], j = kom[c + 1], k = kom[c + 2]; let m = 0; for (let q = 0; q < 8; q++) { w[q] = V[I(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (w[q] < 0) m++; } if (!m || m === 8) continue; let x = 0, y = 0, z = 0, l = 0; for (const [p, q] of E) if (w[p] < 0 !== w[q] < 0) { const t = w[p] / (w[p] - w[q]); x += (p & 1) + t * ((q & 1) - (p & 1)); y += (p >> 1 & 1) + t * ((q >> 1 & 1) - (p >> 1 & 1)); z += (p >> 2) + t * ((q >> 2) - (p >> 2)); l++; } x = a[0] + (i + x / l) * h; y = a[1] + (j + y / l) * h; z = a[2] + (k + z / l) * h; let g; for (let q = 0; q < 2; q++) { g = gr(x, y, z); const G = Math.hypot(...g) || 1, d = kl(f(x, y, z), -h, h) / G; x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } g = gr(x, y, z); const G = Math.hypot(...g) || 1; num.set(I(i, j, k), P.length / 3); P.push(x, y, z); N.push(g[0] / G, g[1] / G, g[2] / G); }
  const cz = (p, q, r, t, od) => { if (p === undefined || q === undefined || r === undefined || t === undefined) return; if (od) T.push(p, r, q, p, t, r); else T.push(p, q, r, p, r, t); };
  for (let c = 0; c < kom.length; c += 3) { const i = kom[c], j = kom[c + 1], k = kom[c + 2], v = V[I(i, j, k)], G = (x, y, z) => num.get(I(x, y, z)); for (const [e, g] of [[I(i + 1, j, k), 0], [I(i, j + 1, k), 1], [I(i, j, k + 1), 2]]) { const u = V[e]; if (v < 0 === u < 0) continue; const od = v >= 0; if (g === 0) cz(G(i, j - 1, k - 1), G(i, j, k - 1), G(i, j, k), G(i, j - 1, k), od); else if (g === 1) cz(G(i - 1, j, k - 1), G(i - 1, j, k), G(i, j, k), G(i, j, k - 1), od); else cz(G(i - 1, j - 1, k), G(i, j - 1, k), G(i, j, k), G(i - 1, j, k), od); } }
  return { P: new Float32Array(P), N: new Float32Array(N), T };
}
/* palce zamykają się na trzymanym przedmiocie: człon po członie, aż do dotknięcia; ob(x, y, z) = odległość od przedmiotu */
function chwyc(p, ob, max) {
  max = max || [1.3, 1.75, 1.05]; const W = kosciDloni(p), krok = .02, w = .0012, traf = (b, L, r1, r2) => { let m = 1; for (let i = 0; i <= 8; i++) { const t = i / 8; _dv.set(L * t, -.001, 0).applyMatrix4(W[b]); m = Math.min(m, ob(_dv.x, _dv.y, _dv.z) - lerp(r1, r2, t)); } return m; };
  DLON.palce.forEach((q, i) => { const a = p.z[i]; for (let j = 0; j < 3; j++) { for (;;) { kosciDloni(p, W); if (a[j] >= max[j] || traf(1 + i * 3 + j, q.d[j], q.r[j], q.r[j + 1]) <= -w) break; a[j] += krok; if (j === 1) a[2] = Math.max(a[2], a[1] * .3); } } });
  const k = DLON.kciuk; for (const j of [3, 4]) for (;;) { kosciDloni(p, W); if (p.k[j] >= [0, 0, 0, .75, 1.05][j] || traf(11 + j, k.d[j - 2], k.r[j - 2], k.r[j - 1]) <= -w) break; p.k[j] += krok; } return p;
}
/* ---- rękawiczka: wierzch i spód rozłożone na płasko na jednej teksturze ---- */
const RZUT = { x0: -.078, z0: -.135, w: .3, h: .2 };
function rekawiczka() {
  const S = 1024, c = plotno(S), b = plotno(S), g = c.getContext('2d'), h = b.getContext('2d'), F = kosciDloni(POZA_PLASKA), M = F.map(m => { const e = m.elements; return [e[0], e[2], e[8], e[10], e[12] * 1e3, e[14] * 1e3]; }), sx = S / 300, sy = S / 2 / 200;
  const CZ = '#2a2d32', CIEM = '#3a3e44', GRAF = '#5d656d', CZER = '#d0161f', BIEL = '#f4f6f7';
  g.fillStyle = CZ; g.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  /* splot materiału */
  for (let y = 0; y < S; y += 4) for (let x = (y / 4 % 2) * 3; x < S; x += 6) { g.fillStyle = 'rgba(255,255,255,.045)'; g.fillRect(x, y, 3, 2); h.fillStyle = '#8b8b8b'; h.fillRect(x, y, 3, 2); }
  /* układ milimetrowy: dół = 0 wierzch, 1 spód; k = kość */
  const uk = (d, k, f) => { for (const q of [g, h]) { q.save(); q.setTransform(sx, 0, 0, sy, 78 * sx, (135 + d * 200) * sy); const m = M[k || 0]; q.transform(m[0], m[1], m[2], m[3], m[4], m[5]); q.lineJoin = q.lineCap = 'round'; } f(); g.restore(); h.restore(); };
  const ks = (q, p) => { q.beginPath(); p(q); }, zar = (x0, x1, a0, a1, r) => q => { q.moveTo(x0 + r, -a0); q.lineTo(x1 - r, -a1); q.quadraticCurveTo(x1, -a1, x1, -a1 + r); q.lineTo(x1, a1 - r); q.quadraticCurveTo(x1, a1, x1 - r, a1); q.lineTo(x0 + r, a0); q.quadraticCurveTo(x0, a0, x0, a0 - r); q.lineTo(x0, -a0 + r); q.quadraticCurveTo(x0, -a0, x0 + r, -a0); q.closePath(); };
  /* panel: kolor, wypukłość, przeszycie w środku */
  const panel = (p, kol, wyp, szew) => { h.save(); h.filter = 'blur(2px)'; ks(h, p); h.fillStyle = wyp; h.fill(); h.restore(); ks(g, p); g.fillStyle = kol; g.fill(); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = .7; g.stroke(); ks(h, p); h.strokeStyle = '#303030'; h.lineWidth = .8; h.stroke(); if (szew) { for (const [q, k] of [[g, szew], [h, '#f4f4f4']]) { q.save(); ks(q, p); q.clip(); ks(q, p); q.setLineDash([1.5, .9]); q.strokeStyle = k; q.lineWidth = 2.6; q.stroke(); q.setLineDash([]); q.strokeStyle = q === g ? kol : wyp; q.lineWidth = 1.9; ks(q, p); q.stroke(); q.restore(); } } };
  const linia = (p, kol, w) => { ks(h, p); h.strokeStyle = '#2c2c2c'; h.lineWidth = w + .7; h.stroke(); ks(g, p); g.strokeStyle = kol; g.lineWidth = w; g.stroke(); }, dziurki = (x0, x1, y0, y1, d, r, kol) => { for (let x = x0, i = 0; x <= x1; x += d * .87, i++) for (let y = y0 + (i % 2) * d / 2; y <= y1; y += d) for (const [q, k] of [[g, kol], [h, '#202020']]) { q.beginPath(); q.arc(x, y, r, 0, 7); q.fillStyle = k; q.fill(); } };
  const zebra = (x0, x1, a) => { for (let x = x0; x <= x1; x += 2.6) { h.fillStyle = '#d8d8d8'; h.fillRect(x - .75, -a, 1.5, 2 * a); h.fillStyle = '#383838'; h.fillRect(x + .75, -a, .9, 2 * a); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x - .7, -a, 1.3, 2 * a); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + .75, -a, .8, 2 * a); } };
  /* ---- wierzch ---- */
  uk(0, 0, () => {
    dziurki(8, 62, -20, 26, 3.6, .62, '#050607');
    panel(q => { q.moveTo(6, -13); q.bezierCurveTo(26, -20, 44, -27, 66, -34); q.lineTo(70, -24); q.bezierCurveTo(48, -15, 30, -7, 8, -3); q.closePath(); }, CZER, '#a6a6a6', '#f3c9cb'); panel(q => { q.moveTo(8, 6); q.bezierCurveTo(28, 9, 44, 15, 64, 24); q.lineTo(58, 33); q.bezierCurveTo(40, 25, 24, 18, 6, 14); q.closePath(); }, GRAF, '#a0a0a0', '#8d959d');
    linia(q => { q.moveTo(10, 1.5); q.bezierCurveTo(30, -2, 48, -7, 68, -13); }, BIEL, 1.1);
    /* pasek na rzep */
    panel(q => { q.rect(-31, -48, 24, 96); }, '#1a1c1f', '#b0b0b0', '#5a6168'); panel(q => { q.moveTo(-29, -20); q.lineTo(-9, -20); q.lineTo(-9, 9); q.quadraticCurveTo(-9, 14, -14, 14); q.lineTo(-24, 14); q.quadraticCurveTo(-29, 14, -29, 9); q.closePath(); }, CZER, '#dcdcdc', '#f3c9cb'); for (const z of [-11, -4.5, 2]) linia(q => { q.moveTo(-24, z); q.lineTo(-19, z + 4); q.lineTo(-14, z); }, BIEL, 1.7);
    zebra(-3, 3, 40); zebra(-46, -35, 40);
  });
  DLON.palce.forEach((p, i) => {
    const [a, d, e] = p.d.map(v => v * 1e3), r = p.r.map(v => v * 1e3);
    uk(0, 1 + i * 3, () => { panel(zar(-10, 10, r[0] * .9, r[0] * .82, 5), '#4a5057', '#e4e4e4', '#6d757d'); for (const x of [-4.5, 0, 4.5]) linia(q => { q.moveTo(x, -5.4); q.lineTo(x, 5.4); }, '#0c0d0f', .9); panel(zar(13, a - 7.5, r[0] * .66, r[1] * .62, 2.6), i === 3 ? GRAF : CZER, '#b8b8b8', i === 3 ? '#8d959d' : '#f3c9cb'); });
    uk(0, 2 + i * 3, () => { zebra(-5.2, 5.4, r[1] * .74); panel(zar(8.4, d - 4.6, r[1] * .6, r[2] * .58, 2), CIEM, '#adadad', '#737b83'); });
    uk(0, 3 + i * 3, () => { zebra(-2.6, 2.6, r[2] * .7); linia(q => { q.moveTo(5.5, -r[2] * .62); q.quadraticCurveTo(e + 3, -r[3] * .7, e + 4, 0); q.quadraticCurveTo(e + 3, r[3] * .7, 5.5, r[2] * .62); }, '#50575f', .7); });
  });
  { const [a, d, e] = DLON.kciuk.d.map(v => v * 1e3); uk(0, 13, () => { zebra(a - 5, a + 1, 9); }); uk(0, 14, () => { panel(zar(5, d - 6, 7.4, 6.6, 2.6), CZER, '#b8b8b8', '#f3c9cb'); zebra(d - 4, d, 8); }); uk(0, 15, () => { zebra(0, 2.6, 8); linia(q => { q.moveTo(7, -7.4); q.quadraticCurveTo(e + 4, -7.6, e + 5, 0); q.quadraticCurveTo(e + 4, 7.6, 7, 7.4); }, '#50575f', .7); }); }
  /* ---- spód: wzmocniona skóra i silikonowe punkty ---- */
  const punkty = (x0, x1, a, d) => { for (let x = x0, i = 0; x <= x1; x += d * .87, i++) for (let y = -a + (i % 2) * d / 2; y <= a; y += d) for (const [q, k] of [[g, '#9c1219'], [h, '#ffffff']]) { q.beginPath(); q.arc(x, y, .85, 0, 7); q.fillStyle = k; q.fill(); } };
  uk(1, 0, () => {
    panel(q => { q.moveTo(8, 2); q.bezierCurveTo(26, 0, 44, 6, 66, 4); q.quadraticCurveTo(74, 12, 70, 34); q.bezierCurveTo(50, 38, 26, 36, 8, 30); q.closePath(); }, '#484d54', '#a8a8a8', '#7b838b'); panel(q => { q.moveTo(66, -36); q.quadraticCurveTo(80, -34, 82, -10); q.lineTo(80, 38); q.lineTo(74, 36); q.quadraticCurveTo(76, 0, 60, -20); q.closePath(); }, '#484d54', '#a8a8a8', '#7b838b'); for (let x = 14; x < 66; x += 6.4) for (let z = 8; z < 32; z += 5) for (const [q, k] of [[g, '#9c1219'], [h, '#ffffff']]) { q.beginPath(); q.arc(x + (z / 5 % 2) * 3, z, 1.1, 0, 7); q.fillStyle = k; q.fill(); }
    panel(q => { q.rect(-31, -48, 24, 96); }, '#1a1c1f', '#b0b0b0', '#5a6168'); zebra(-46, -35, 40);
  });
  uk(1, 13, () => { panel(zar(4, 40, 11, 10, 6), '#484d54', '#a8a8a8', '#7b838b'); });
  DLON.palce.forEach((p, i) => { const [a, d, e] = p.d.map(v => v * 1e3), r = p.r.map(v => v * 1e3); uk(1, 1 + i * 3, () => { panel(zar(9, a - 4, r[0] * .66, r[1] * .66, 2.6), '#40454b', '#9e9e9e', '#6d757d'); }); uk(1, 2 + i * 3, () => { panel(zar(4, d - 3, r[1] * .66, r[2] * .66, 2.4), '#40454b', '#9e9e9e', '#6d757d'); }); uk(1, 3 + i * 3, () => { panel(zar(3, e + 5, r[2] * .7, r[3] * .7, 4), '#4c5158', '#a6a6a6', '#7b838b'); punkty(6, e + 1, 4.2, 2.8); }); });
  uk(1, 14, () => { panel(zar(4, 29, 8, 7.4, 3), '#40454b', '#9e9e9e', '#6d757d'); }); uk(1, 15, () => { panel(zar(3, DLON.kciuk.d[2] * 1e3 + 5, 7.6, 7, 4.5), '#4c5158', '#a6a6a6', '#7b838b'); punkty(7, 23, 4.6, 2.9); });
  const T = tekstura(c, false), B = tekstura(b, false); B.encoding = THREE.LinearEncoding; T.anisotropy = B.anisotropy = 4; return { T, B, c, b };
}
/* wypukłe ochraniacze na kostkach (w układzie rozłożonej dłoni) */
function ochraniacze() { const F = kosciDloni(POZA_PLASKA), L = []; DLON.palce.forEach((p, i) => { L.push([F[1 + i * 3], 0, .0105, p.r[0] * .9, .0017], [F[1 + i * 3], (.013 + p.d[0] - .0075) / 2, (p.d[0] - .0205) / 2, p.r[0] * .64, .0008]); }); const W = L.map(q => [new THREE.Matrix4().copy(q[0]).invert().elements, ...q.slice(1)]), g = q => { q = kl(q, 0, 1); return q * q * (3 - 2 * q); }; return (x, z) => { let h = 0; for (const [e, sr, a, b, w] of W) { const X = Math.abs(e[0] * x + e[8] * z + e[12] - sr) - a, Z = Math.abs(e[2] * x + e[10] * z + e[14]) - b; if (X > .0012 || Z > .0012) continue; h = Math.max(h, w * g((.0012 - X) / .0028) * g((.0012 - Z) / .0028)); } return h; }; }
/* gotowa siatka dłoni w danym ustawieniu palców, z przypisaniem do kości */
function geoDloni(poza, h) {
  const W = kosciDloni(poza), B = brylaDloni(W), Q = siatkaBryly(B.f, [-.052, -.125, -.14], [.172, .045, .075], h || DLON.krok), n = Q.P.length / 3, F = kosciDloni(POZA_PLASKA), D = W.map((m, i) => new THREE.Matrix4().multiplyMatrices(F[i], new THREE.Matrix4().copy(m).invert()).elements), och = ochraniacze(), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), U = new Float32Array(n * 3), P = Q.P, N = Q.N, d = new Float32Array(16);
  const rodz = b => (b === 0 ? -1 : b === 13 ? 0 : b > 13 ? b - 1 : (b - 1) % 3 ? b - 1 : 0), reka = [0, 1, 2, 3, 5, 6];
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; d[0] = 9; for (const q of reka) d[0] = Math.min(d[0], B.o(B.dl[q], x, y, z)); B.pal.forEach(q => q.c.forEach((c, j) => { d[q.b + j] = B.o(c, x, y, z); })); d[13] = B.o(B.dl[4], x, y, z); d[14] = B.o(B.kc.c[0], x, y, z); d[15] = B.o(B.kc.c[1], x, y, z); let b = 0; for (let q = 1; q < 16; q++) if (d[q] < d[b]) b = q;
    const w = []; for (let q = 0; q < 16; q++) if (q === b || rodz(q) === b || rodz(b) === q) { const e = Math.exp(-(d[q] - d[b]) / .0042); if (e > .02) w.push([q, e]); } const wn = kl((-.006 - x) / .03, 0, 1), wg = wn * wn * (3 - 2 * wn); w.sort((p, q) => q[1] - p[1]); w.length = Math.min(w.length, 3); let s = 0; for (const q of w) s += q[1]; for (const q of w) q[1] *= (1 - wg) / s; if (wg) w.push([16, wg]);
    let fx = 0, fy = 0, fz = 0, ny = 0; w.forEach(([q, e], j) => { SI[i * 4 + j] = q; SW[i * 4 + j] = e; const m = D[q]; fx += e * (m[0] * x + m[4] * y + m[8] * z + m[12]); fz += e * (m[2] * x + m[6] * y + m[10] * z + m[14]); ny += e * (m[1] * N[i * 3] + m[5] * N[i * 3 + 1] + m[9] * N[i * 3 + 2]); }); U[i * 3] = fx; U[i * 3 + 1] = fz; U[i * 3 + 2] = ny;
    if (ny > .1) { const e = och(fx, fz) * Math.min(1, (ny - .1) * 2.5); if (e) { P[i * 3] += N[i * 3] * e; P[i * 3 + 1] += N[i * 3 + 1] * e; P[i * 3 + 2] += N[i * 3 + 2] * e; } }
  }
  /* normalne z gotowej siatki, żeby ochraniacze łapały światło */
  const T = Q.T, G = new Float32Array(n * 3); for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { G[q] += x; G[q + 1] += y; G[q + 2] += z; } }
  /* wierzch i spód mają osobne miejsca na teksturze */
  const kop = [new Map(), new Map()], pP = [], pN = [], pU = [], pI = [], pW = [], ix = []; for (let i = 0; i < T.length; i += 3) { /* palce, które się stykają, nie są ze sobą zrośnięte */ let zr = false; for (let j = 0; j < 3; j++) { const a = T[i + j] * 3, b = T[i + (j + 1) % 3] * 3; if (Math.hypot(U[a] - U[b], U[a + 1] - U[b + 1]) > .0075) zr = true; } if (zr) continue; const s = U[T[i] * 3 + 2] + U[T[i + 1] * 3 + 2] + U[T[i + 2] * 3 + 2] >= 0 ? 0 : 1; for (let j = 0; j < 3; j++) { const v = T[i + j]; let e = kop[s].get(v); if (e === undefined) { e = pP.length / 3; kop[s].set(v, e); pP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const l = Math.hypot(G[v * 3], G[v * 3 + 1], G[v * 3 + 2]) || 1; pN.push(G[v * 3] / l, G[v * 3 + 1] / l, G[v * 3 + 2] / l); pU.push((U[v * 3] - RZUT.x0) / RZUT.w, 1 - ((U[v * 3 + 1] - RZUT.z0) / RZUT.h + s) / 2); for (let q = 0; q < 4; q++) { pI.push(SI[v * 4 + q]); pW.push(SW[v * 4 + q]); } } ix.push(e); } }
  const g = new THREE.BufferGeometry(), A = (k, a, m, T) => g.setAttribute(k, new THREE.BufferAttribute(new (T || Float32Array)(a), m)); A('position', pP, 3); A('normal', pN, 3); A('uv', pU, 2); A('skinIndex', pI, 4, Uint16Array); A('skinWeight', pW, 4); g.setIndex(ix); g.userData = { kosci: W, poza }; return g;
}
/* dłoń z kośćmi: ustaw(poza) porusza palcami, przedramię ma kość 16 */
function dlonZKoscmi(geo, mat) {
  const B = Array.from({ length: DLON.KOSCI }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; for (const b of B) m.add(b); const od = geo.userData.kosci.map(q => new THREE.Matrix4().copy(q).invert()); m.bind(new THREE.Skeleton(B, od), new THREE.Matrix4()); m.userData.B = B;
  m.userData.ustaw = p => { kosciDloni(p, m.userData.W || (m.userData.W = Array.from({ length: DLON.KOSCI }, () => new THREE.Matrix4()))); const W = m.userData.W; for (let i = 0; i < 16; i++) B[i].matrix.copy(W[i]); }; m.userData.ustaw(geo.userData.poza); return m;
}
/* ---- chwyty ---- */
/* wieniec leży ukośnie w dłoni: od nasady palca wskazującego do kłębu małego palca */
function chwytWienca(r) {
  const p = { z: [[.55, .3, .1, 0], [.55, .3, .1, 0], [.6, .3, .1, 0], [.7, .3, .1, .02]], k: [.98, .28, -1, 0, 0] }, a = .5, u = [-Math.sin(a), 0, Math.cos(a)], C = [.0745, -.05, -.002], B = brylaDloni(kosciDloni(p)); for (;;) { let m = 1; for (let t = -.03; t <= .035; t += .005) m = Math.min(m, B.palma(C[0] + t * u[0], C[1], C[2] + t * u[2]) - r); if (m <= -.0016) break; C[1] += .0004; }
  chwyc(p, (x, y, z) => { const a = x - C[0], b = y - C[1], c = z - C[2], t = a * u[0] + b * u[1] + c * u[2]; return Math.hypot(a - t * u[0], b - t * u[1], c - t * u[2]) - r; }); return { poza: p, C, u };
}
/* gałka biegów: dłoń leży na niej z góry, palce obejmują ją z przodu */
function chwytGalki(r) {
  const p = { z: [[.5, .35, .15, .05], [.5, .35, .15, .02], [.52, .36, .15, 0], [.55, .36, .15, 0]], k: [.55, .5, -1.15, .05, .1] }, B = brylaDloni(kosciDloni(p)), C = [.0660, -.07, -.0040]; while (B.palma(...C) - r > -.0016) C[1] += .0004;
  chwyc(p, (x, y, z) => { const a = x - C[0], b = y - C[1], c = z - C[2]; return Math.min(Math.hypot(a, b, c) - r, b < 0 ? Math.hypot(a, c) - .0125 : 9); }, [.92, 1.12, .62]); return { poza: p, C };
}
/* przedramię w rękawie: od mankietu przy nadgarstku (x = −.036) do łokcia */
function geoRekawa(L) {
  const X = [], n = 36, m = 46; for (let i = 0; i <= m; i++) X.push(-.034 - (L - .02) * i / m); const P = [], U = [], ix = [], sz = (a, x) => { const q = kl((-x - .05) / (L - .05), 0, 1), m = kl((-x - .034) / .012, 0, 1), b = lerp(.0345, .0500, Math.pow(q, .8)), z = x > -.062 ? .0325 + .0012 * Math.sin((-x - .034) * 900) : b, A = lerp(1.06, 1.0, q); let r = z; if (x <= -.062) { const s = kl((-.062 - x) / .012, 0, 1); r = lerp(.0325, b + .0035 * (1 - kl((-.062 - x) / .06, 0, 1)), s * s * (3 - 2 * s)); const f = .0017 * kl((-.062 - x) / .03, 0, 1), F = (w, k, e, o) => { const v = Math.sin(x * w + k * a + 1.7 * Math.sin(a + e) + 2.1 * Math.sin(x * 37 + e)); return (1 - Math.abs(v)) ** 2 * Math.max(0, .35 + .65 * Math.cos(a - o + x * 9)); }; r += f * (F(96, 1, .4, 2.4) * 1.5 + F(71, -2, 1.9, 4.6) * 1.3 + F(128, 1, 3.1, .4) - .7); } return [r * (.86 + .14 * q) * lerp(.93, 1, m), r * A * lerp(.93, 1, m)]; };
  P.push(); for (let i = -1; i <= m; i++) for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, x = i < 0 ? X[0] - .004 : X[i], [ry, rz] = sz(a, X[Math.max(0, i)]), k = i < 0 ? .72 : 1; P.push(x, Math.cos(a) * ry * k, Math.sin(a) * rz * k); U.push(j / n, 1 - Math.max(0, i) / m); }
  for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= m + 1; i++) { const a = i * (n + 1), b = a + n, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), l = Math.hypot(...v) || 1; for (const q of [a, b]) N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } return g;
}
/* ramię od łokcia (x = 0) do barku (x = −L), z zaokrąglonym łokciem */
function geoRamienia(L) {
  const P = [], U = [], ix = [], n = 32, X = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; X.push([.050 * Math.cos(a), Math.max(.0004, .0515 * Math.sin(a))]); } for (let i = 1; i <= 26; i++) { const t = i / 26; X.push([-L * t, lerp(.0515, .066, t)]); } for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; X.push([-L - .066 * Math.sin(a), Math.max(.0004, .066 * Math.cos(a))]); }
  X.forEach(([x, r], i) => { for (let j = 0; j <= n; j++) { const a = j / n * TAU, f = x < -.004 ? .0022 * kl(-x / .05, 0, 1) * ((1 - Math.abs(Math.sin(x * 82 + a + 1.8 * Math.sin(a + 1.1) + 1.6 * Math.sin(x * 33)))) ** 2 * (1 + .6 * Math.cos(a - 1)) - .5) : 0, q = r + f; P.push(x, Math.cos(a) * q, Math.sin(a) * q); U.push(j / n, .86 * (1 - i / (X.length - 1))); } });
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < X.length; i++) { const a = i * (n + 1), b = a + n, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), l = Math.hypot(...v) || 1; for (const q of [a, b]) N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } return g;
}
function texRekawa(str) { const bn = str === 'bean', gar = bn || str === 'garnitur' || str === 'johnny'; const c = plotno(512), b = plotno(512), g = c.getContext('2d'), h = b.getContext('2d'); g.fillStyle = bn ? '#5f4f38' : gar ? '#232b42' : str === 'policja' ? '#1a2540' : '#4b5058'; g.fillRect(0, 0, 512, 512); h.fillStyle = '#808080'; h.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 3) for (let x = y % 2; x < 512; x += 4) { g.fillStyle = (x + y) % 3 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.09)'; g.fillRect(x, y, 2, 2); h.fillStyle = (x + y) % 3 ? '#909090' : '#707070'; h.fillRect(x, y, 2, 2); } if (bn) { /* tweed w jodełkę */ for (let y = 0; y < 512; y += 5) for (let x = 0; x < 512; x += 16) { const w = x / 16 % 2 ? 1 : -1; for (const [k, dy] of [['rgba(176,148,106,.5)', 0], ['rgba(30,22,14,.45)', 2.5]]) { g.strokeStyle = k; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + dy - w * 5); g.lineTo(x + 16, y + dy + w * 5); g.stroke(); } } } if (gar) { /* biały mankiet koszuli, a nad nim rękaw marynarki z guzikami */ g.fillStyle = '#eceae4'; g.fillRect(0, 0, 512, 40); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 40, 512, 5); h.fillStyle = '#a8a8a8'; h.fillRect(0, 0, 512, 30); h.fillStyle = '#303030'; h.fillRect(0, 38, 512, 5); for (const y of [62, 78, 94]) { g.fillStyle = bn ? '#2a1a10' : '#0c0f16'; g.beginPath(); g.ellipse(150, y, 13, 6, 0, 0, 7); g.fill(); h.fillStyle = '#c8c8c8'; h.beginPath(); h.ellipse(150, y, 13, 6, 0, 0, 7); h.fill(); } const T = tekstura(c, false), B = tekstura(b, false); B.encoding = THREE.LinearEncoding; return { T, B }; } g.fillStyle = '#2d3136'; g.fillRect(0, 0, 512, 58); for (let x = 0; x < 512; x += 8) { h.fillStyle = '#b0b0b0'; h.fillRect(x, 0, 4, 56); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, 0, 4, 56); } /* lampas po zewnętrznej stronie */ for (const [x, w, k] of [[392, 26, str === 'policja' ? '#c4e600' : '#d0161f'], [387, 5, '#f4f6f7'], [418, 5, '#f4f6f7']]) { g.fillStyle = k; g.fillRect(x, 58, w, 454); } h.fillStyle = '#404040'; for (const x of [385, 424, 160]) h.fillRect(x, 58, 2, 454); const T = tekstura(c, false), B = tekstura(b, false); B.encoding = THREE.LinearEncoding; return { T, B }; }
