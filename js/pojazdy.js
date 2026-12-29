/* ============================================================
   POJAZDY — modele 3D (nadwozia z przekrojów), wnętrze auta
   szkoleniowego, piesi oraz fizyka samochodu gracza.
   Model patrzy w +x, prawa strona to +z.
   ============================================================ */
'use strict';
/* wymiary i kształt: prof = [x, dół, linia okien, półszerokość], kab = [podstawa szyby, przód dachu, tył dachu, dół tylnej szyby, wys. dachu] */
const TYPY = {
  hatch:  { dl: 4.0, sz: 1.75, os: [-1.22, 1.26], kolo: .31, kab: [.92, .18, -1.32, -1.84, 1.46], pas: .93, prof: [[-2, .42, .74, .74], [-1.93, .27, .93, .84], [-1.3, .22, .96, .875], [0, .2, .93, .875], [.95, .21, .91, .87], [1.55, .24, .82, .85], [1.9, .28, .74, .83], [2, .36, .66, .76]] },
  sedan:  { dl: 4.6, sz: 1.82, os: [-1.38, 1.42], kolo: .33, kab: [1.0, .22, -.95, -1.62, 1.44], pas: .93, prof: [[-2.3, .44, .78, .76], [-2.2, .28, .97, .86], [-1.6, .22, .98, .91], [0, .2, .93, .91], [1.05, .21, .91, .9], [1.8, .25, .8, .88], [2.2, .28, .73, .85], [2.3, .37, .65, .78]] },
  kombi:  { dl: 4.65, sz: 1.82, os: [-1.36, 1.42], kolo: .33, kab: [1.0, .22, -1.85, -2.2, 1.47], pas: .94, prof: [[-2.33, .42, .78, .78], [-2.26, .27, .96, .87], [-1.6, .22, .97, .91], [0, .2, .94, .91], [1.05, .21, .92, .9], [1.8, .25, .81, .88], [2.23, .28, .74, .85], [2.33, .37, .66, .78]] },
  suv:    { dl: 4.45, sz: 1.88, os: [-1.3, 1.34], kolo: .37, kab: [.95, .3, -1.6, -2.08, 1.7], pas: 1.1, prof: [[-2.22, .5, .9, .8], [-2.14, .34, 1.1, .9], [-1.4, .3, 1.13, .94], [0, .28, 1.1, .94], [1, .29, 1.08, .93], [1.7, .32, 1, .91], [2.12, .36, .92, .89], [2.22, .45, .82, .82]] },
  sport:  { dl: 4.4, sz: 1.94, os: [-1.3, 1.34], kolo: .33, kab: [.98, -.02, -.62, -1.62, 1.13], pas: .8, prof: [[-2.2, .3, .72, .84], [-2.1, .19, .82, .94], [-1.35, .14, .85, .97], [-.2, .12, .77, .92], [.7, .12, .77, .93], [1.36, .13, .745, .965], [1.85, .15, .6, .94], [2.12, .17, .5, .9], [2.2, .22, .44, .82]] },
  dostawczy: { dl: 5.4, sz: 2.0, os: [-1.65, 1.72], kolo: .36, kab: [1.85, 1.15, .25, .25, 2.05], pas: 1.12, buda: 1, prof: [[-2.7, .45, 1.1, .92], [-2.65, .32, 1.12, .98], [0, .3, 1.12, 1], [1.8, .3, 1.12, .98], [2.35, .34, .98, .94], [2.6, .4, .86, .86], [2.7, .5, .7, .76]] }
};
const KOLORY = [0xd9dadb, 0x23262a, 0x8d9296, 0xa31f24, 0x1d4e89, 0x3c4a3e, 0xc9b99a, 0xe8e8e4, 0x5b6770, 0x7a2e2e, 0x2f6f8f, 0xd8912b];
const SZYBA = 0x18222b, CZARNY = 0x17181a, REFL = 0xf2f4f2, TYLNE = 0x8e1015;
/* wierzchołki podawane zgodnie z ruchem wskazówek zegara, patrząc z zewnątrz */
function kwadA(P, a, b, c, d, kol) { P.czworokat(b, a, d, c, kol); }
function kwadO(P, a, b, c, d, kol) { P.czworokat(a, b, c, d, kol); }
function pudloP(P, x, y, z, w, h, d, kol) { P.siatka(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeTranslation(x, y + h / 2, z), kol); }
function walecP(P, x, y, z, r, d, kol, n) { P.siatka(new THREE.CylinderGeometry(r, r, d, n || 16), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z), kol); }
/* normalne wygładzone tylko tam, gdzie blacha jest gładka — zagięcia zostają ostre */
function zZagieciami(geo, stopnie) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, nT = p.length / 9, F = new Float32Array(nT * 3), M = new Map(), N = new Float32Array(p.length), prog = Math.cos(stopnie * Math.PI / 180), kl1 = i => Math.round(p[i] * 2e3) + ',' + Math.round(p[i + 1] * 2e3) + ',' + Math.round(p[i + 2] * 2e3);
  for (let t = 0; t < nT; t++) { const a = t * 9, ux = p[a + 3] - p[a], uy = p[a + 4] - p[a + 1], uz = p[a + 5] - p[a + 2], vx = p[a + 6] - p[a], vy = p[a + 7] - p[a + 1], vz = p[a + 8] - p[a + 2]; F[t * 3] = uy * vz - uz * vy; F[t * 3 + 1] = uz * vx - ux * vz; F[t * 3 + 2] = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const q = kl1(a + k * 3); if (!M.has(q)) M.set(q, []); M.get(q).push(t); } }
  const dl = t => Math.hypot(F[t * 3], F[t * 3 + 1], F[t * 3 + 2]) || 1e-9; for (let t = 0; t < nT; t++) { const L = dl(t); for (let k = 0; k < 3; k++) { let x = 0, y = 0, z = 0; for (const u of M.get(kl1(t * 9 + k * 3))) { const d = (F[u * 3] * F[t * 3] + F[u * 3 + 1] * F[t * 3 + 1] + F[u * 3 + 2] * F[t * 3 + 2]) / (L * dl(u)); if (d > prog) { x += F[u * 3]; y += F[u * 3 + 1]; z += F[u * 3 + 2]; } } const l = Math.hypot(x, y, z) || 1, i = t * 9 + k * 3; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; } }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
/* ---- nadwozie auta: gęste przekroje z wyciętymi nadkolami i zaokrąglonymi narożami ---- */
function ksztalt(t) {
  const L = t.dl / 2, pr = t.prof, gl = q => q * q * (3 - 2 * q), wpr = (x, k) => { let i = 1; while (i < pr.length - 2 && pr[i + 1][0] < x) i++; const a = pr[i], b = pr[Math.min(i + 1, pr.length - 2)], q = kl((x - a[0]) / Math.max(.01, b[0] - a[0]), 0, 1); return lerp(a[k], b[k], k === 2 ? q : gl(q)); };
  const w = x => { const u = kl((Math.abs(x) - (L - .34)) / .34, 0, 1); return wpr(x, 3) * 1.0 - .24 * (1 - Math.sqrt(1 - u * u * .97)); }, g = x => { const u = kl((Math.abs(x) - (L - .1)) / .1, 0, 1); return wpr(x, 2) - .045 * u * u; }, d = x => wpr(x, 1) + .05 * kl((Math.abs(x) - (L - .45)) / .45, 0, 1);
  const luk = x => { let m = 0; for (const o of t.luki || t.os) { const R = t.kolo + .06, e = Math.abs(x - o); if (e < R) m = Math.max(m, t.kolo + Math.sqrt(R * R - e * e)); } return m; };
  const pol = x => { const W = w(x), D = d(x), G = g(x), H = G - D, a = Math.max(D, luk(x)), y = f => Math.max(a + f * .02, D + H * f); return [[0, D], [W * .69, D], [W * .7, a], [W * .955, a], [W * .985, y(.1)], [W, y(.4)], [W * 1.004, y(.63)], [W * .975, y(.86)], [W * .92, G], [W * .5, G + .024], [0, G + .032]]; };
  const bok = (x, y) => { const q = pol(x); for (let i = 4; i < 8; i++) if (y <= q[i + 1][1]) { const u = kl((y - q[i][1]) / Math.max(.001, q[i + 1][1] - q[i][1]), 0, 1); return lerp(q[i][0], q[i + 1][0], u); } return q[8][0]; };
  return { L, w, g, d, luk, pol, bok };
}
function nadwozie(P, t, kol, S) {
  const xs = new Set(), L = S.L; for (let x = -L; x <= L + .001; x += .1) xs.add(+x.toFixed(3)); for (const e of [.02, .05, .15, .25]) { xs.add(+(L - e).toFixed(3)); xs.add(+(-L + e).toFixed(3)); } for (const o of t.os) { const R = t.kolo + .06; for (let i = 0; i <= 10; i++) xs.add(+(o - R * Math.cos(i / 10 * Math.PI)).toFixed(3)); xs.add(+(o - R - .004).toFixed(3)); xs.add(+(o + R + .004).toFixed(3)); } xs.add(L);
  const X = [...xs].filter(x => x <= L && x >= -L).sort((a, b) => a - b), R = X.map(x => { const q = S.pol(x); return [...q.map(([z, y]) => [x, y, z]), ...q.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; }), m = R[0].length, p = [], c = [], K = rgb(kol), D = rgb(0x1a1b1d), W = rgb(0x0b0c0d);
  const tr = (a, b, d, k) => { p.push(...a, ...b, ...d); c.push(...k, ...k, ...k); }; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const n = (j + 1) % m, jj = Math.min(j, m - 1 - j), k = jj < 3 ? W : jj === 3 ? D : K; tr(R[i][j], R[i + 1][j], R[i][n], k); tr(R[i][n], R[i + 1][j], R[i + 1][n], k); }
  for (const [r, zn] of [[R[0], 1], [R[R.length - 1], -1]]) { let sy = 0; r.forEach(q => { sy += q[1] / m; }); const o = [r[0][0] - zn * .02, sy, 0]; const pt = (q, f) => q.map((v, e) => lerp(o[e], v, f)), T = (a, b, d) => { if (zn > 0) tr(a, b, d, K); else tr(a, d, b, K); }; for (let j = 0; j < m; j++) { const a = r[j], b = r[(j + 1) % m]; /* pierścienie: ściana gnie się przy zderzeniu razem z tablicą */ for (const [f0, f1] of [[1, .75], [.75, .5], [.5, .25]]) { const A = pt(a, f0), B = pt(b, f0), D1 = pt(b, f1), E = pt(a, f1); T(E, A, B); T(E, B, D1); } T(o, pt(a, .25), pt(b, .25)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); P.siatka(zZagieciami(g, 30), new THREE.Matrix4());
}
/* łatka przylegająca do boku nadwozia: x0..x1, wysokość od d(x) do g(x) */
function latka(P, S, x0, x1, dol, gora, zn, e, kol, n) { n = n || Math.max(1, Math.ceil(Math.abs(x1 - x0) / .035)); const f = q => (typeof q === 'function' ? q : () => q), D = f(dol), G = f(gora); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), pt = (x, y) => [x, y, zn * (S.bok(x, y) + e)], m = Math.max(1, Math.ceil((G(a) - D(a)) / .045)), wy = (x, j) => lerp(D(x), G(x), j / m); for (let j = 0; j < m; j++) { const q = [pt(a, wy(a, j)), pt(b, wy(b, j)), pt(b, wy(b, j + 1)), pt(a, wy(a, j + 1))]; if (zn < 0) q.reverse(); kwadO(P, ...q, kol); } } }
function plaskie(P, x, y, w, h, kol, zn) { const n = Math.max(1, Math.round(w / .22)); for (let i = 0; i < n; i++) { const a = zn * w * (.5 - i / n), b = zn * w * (.5 - (i + 1) / n); kwadO(P, [x, y, a], [x, y, b], [x, y + h, b], [x, y + h, a], kol); } }
/* położenie lamp na narożach: [x0, x1, środek wysokości, pół wysokości] */
const lampy = (t, S) => ({ p: [S.L - .36, S.L - .012, S.g(S.L - .2) - .15, .068], t: t.tylL ? [-S.L + t.tylL[0], -S.L + t.tylL[1], t.tylL[2], t.tylL[3]] : [-S.L + .012, -S.L + .3, S.g(-S.L + .1) - (t.buda ? .3 : .2), t.buda || t === TYPY.suv ? .15 : .085] });
/* gładka skorupa z przekrojów */
function skorupa(P, prof, kol, dolny) {
  const R = prof.map(([x, d, g, w]) => { const q = [[0, d], [w * .9, d], [w, d + (g - d) * .22], [w * 1.005, d + (g - d) * .55], [w * .985, d + (g - d) * .82], [w * .9, g - .015], [w * .6, g + .012], [0, g + .02]]; return [...q.map(([z, y]) => [x, y, z]), ...q.slice(1, -1).reverse().map(([z, y]) => [x, y, -z])]; });
  const g = new THREE.BufferGeometry(), p = [], ix = [], c = [], m = R[0].length, K = rgb(kol), D = rgb(dolny || CZARNY);
  R.forEach(r => r.forEach((q, i) => { p.push(...q); c.push(...(i === 0 || i === 1 || i === m - 1 ? D : K)); }));
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, e = a + m, f = b + m; ix.push(a, e, b, b, e, f); }
  for (const [k, zn] of [[0, 1], [R.length - 1, -1]]) { const n = p.length / 3, r = R[k]; let sy = 0; r.forEach(q => { sy += q[1] / m; }); p.push(r[0][0], sy, 0); c.push(...K); r.forEach(q => { p.push(...q); c.push(...K); }); for (let j = 0; j < m; j++) { const a = n + 1 + j, b = n + 1 + (j + 1) % m; if (zn > 0) ix.push(n, a, b); else ix.push(n, b, a); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); g.setIndex(ix); P.siatka(zZagieciami(g, 32), new THREE.Matrix4());
}
/* kabina: słupki i dach w kolorze lakieru, szyby lekko wysunięte */
function kabinaZew(P, t, kol, dachKol) {
  const [x1, x2, x3, x4, h] = t.kab, y = t.pas - .02, wb = t.sz / 2 * .93, wt = t.sz / 2 * .74, D = kol, r = .05;
  const L = z => [[x1, y, z * wb], [x2, h - .04, z * wt], [x3, h - .04, z * wt], [x4, y, z * wb]], a = L(-1), b = L(1);
  kwadA(P, a[0], b[0], b[1], a[1], D); kwadA(P, b[3], a[3], a[2], b[2], D); kwadA(P, b[0], b[3], b[2], b[1], D); kwadA(P, a[3], a[0], a[1], a[2], D);
  const T = [[x2 - .02, h, wt - r * 1.6], [x3 + .04, h, wt - r * 1.6]], K = dachKol || kol; kwadA(P, [T[0][0], h, -T[0][2]], [T[0][0], h, T[0][2]], [T[1][0], h, T[1][2]], [T[1][0], h, -T[1][2]], K);
  kwadA(P, [T[0][0], h, T[0][2]], b[1], b[2], [T[1][0], h, T[1][2]], K); kwadA(P, a[1], [T[0][0], h, -T[0][2]], [T[1][0], h, -T[1][2]], a[2], K); kwadA(P, a[1], b[1], [T[0][0], h, T[0][2]], [T[0][0], h, -T[0][2]], K); kwadA(P, b[2], a[2], [T[1][0], h, -T[1][2]], [T[1][0], h, T[1][2]], K);
  const szy = (A, B, C, E, m, o) => { const l = (p, q, t) => p.map((v, i) => lerp(v, q[i], t)), f = (u, v) => l(l(A, B, u), l(E, C, u), v), q = [f(m, .07), f(1 - m, .07), f(1 - m, .9), f(m, .9)].map(p => p.map((v, i) => v + o[i])); kwadA(P, ...q, SZYBA); };
  szy(a[0], b[0], b[1], a[1], .06, [.012, .008, 0]); if (!t.buda) szy(b[3], a[3], a[2], b[2], .08, [-.012, .008, 0]);
  const n = t.buda ? 1 : t.kab[2] - t.kab[3] > -.1 && x2 - x3 > 1.8 ? 3 : 2;
  for (const [A, B, C, E, zn] of [[b[0], b[3], b[2], b[1], 1], [a[0], a[3], a[2], a[1], -1]]) for (let i = 0; i < n; i++) { const l = (p, q, t) => p.map((v, k) => lerp(v, q[k], t)), u0 = i / n + .035, u1 = (i + 1) / n - .035, v0 = .08, v1 = .88, f = (u, v) => { const q = l(l(A, B, u), l(E, C, u), v); q[2] += zn * .01; return q; }, Q = [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]; if (zn < 0) Q.reverse(); kwadA(P, ...Q, SZYBA); }
}
const geoAut = {};
function geoAuta(typ, kol, dod) {
  const id = typ + kol + (dod || ''); if (geoAut[id]) return geoAut[id]; if (typ === 'porsche') return (geoAut[id] = suv.geo(kol)); if (typ === 'bean' || typ === 'trzyk') return (geoAut[id] = beanAuta.geo(typ, kol)); if (!['L', 'sport', 'super'].includes(dod)) return (geoAut[id] = przemaluj(typ + (dod === 'kurier' ? dod + kol : dod || ''), k => rysujAuto(typ, k, dod, kol), kol)); return (geoAut[id] = rysujAuto(typ, kol, dod, kol));
}
/* opływowa obudowa lusterka: zaokrąglona z przodu, z tyłu szkło */
let _lustG = null;
function lusterkoZew(P, x, y, z, h, kol) { if (!_lustG) { _lustG = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2); _lustG.rotateZ(-Math.PI / 2); _lustG.scale(.11, .075, .115); } const M = new THREE.Matrix4().makeRotationY(-z * .12).setPosition(x - .03, y, z * (h + .105)); P.siatka(_lustG, M, kol); P.siatka(new THREE.CylinderGeometry(1, 1, .012, 14).rotateZ(Math.PI / 2).scale(1, .074, .114), M, 0x16181b); P.siatka(new THREE.CylinderGeometry(1, 1, .014, 14).rotateZ(Math.PI / 2).scale(1, .062, .1), new THREE.Matrix4().makeRotationY(-z * .12).setPosition(x - .034, y, z * (h + .105)), SZYBA); }
function rysujAuto(typ, kol, dod, prawdziwy) {
  const t = TYPY[typ], P = new Partia(), h = t.sz / 2, S = t.S || (t.S = ksztalt(t)), L = t.dl / 2, ciemny = 0x15171a; nadwozie(P, t, kol, S); if (t.linia) kabinaGladka(P, t, kol, S); else kabinaZew(P, t, kol); if (!t.sup && dod !== 'sport' && dod !== 'L') osprzet(P, t, S, dod === 'kurier' ? prawdziwy : kol, dod);
  if (t.buda) { skorupa(P, [[-2.66, 1.05, 2.16, .93], [-2.6, 1.02, 2.22, .965], [0, 1.02, 2.24, .97], [1.12, 1.02, 2.2, .95], [1.22, 1.04, 2.1, .9]], kol, kol); plaskie(P, -2.668, 1.3, 1.5, .62, SZYBA, -1); }
  const Q = lampy(t, S), [a0, a1, ay, ah] = Q.p, [b0, b1, by, bh] = Q.t, gd = x => S.g(x) - .02, prog = x => S.d(x) + (S.g(x) - S.d(x)) * .1 + .02;
  for (const z of [-1, 1]) {
    /* reflektor w ciemnej ramce, lampa tylna, szczeliny drzwi, klamki, lusterko */
    if (!t.lampa) { latka(P, S, a0 - .03, a1, x => ay - ah * lerp(.55, 1.25, (x - a0) / (a1 - a0)), x => ay + ah * lerp(.95, 1.25, (x - a0) / (a1 - a0)), z, .004, ciemny); latka(P, S, a0 + .03, a1, x => ay - ah * lerp(.4, .85, (x - a0) / (a1 - a0)), x => ay + ah * lerp(.7, .9, (x - a0) / (a1 - a0)), z, .008, 0x6d767d); /* w środku: pasek dziennych świateł i dwie soczewki */ latka(P, S, a0 + .05, a1, x => ay + ah * lerp(.42, .5, (x - a0) / (a1 - a0)), x => ay + ah * lerp(.66, .86, (x - a0) / (a1 - a0)), z, .012, 0xffffff); for (const [q, r] of [[.105, .05], [.235, .038]]) { owalP(P, S, a1 - q, ay - ah * .12, r, r * .92, z, .012, 0x23282c); owalP(P, S, a1 - q, ay - ah * .12, r * .78, r * .72, z, .016, 0xf2f7fa); } }
    latka(P, S, b0, b1, by - bh, by + bh, z, .006, 0x7a0c10); latka(P, S, b0, b1 - .08, by - bh * .1, by + bh * .32, z, .009, 0xc9b7ae);
    const dr = t.buda ? [[1.78, .62]] : typ === 'hatch' || typ === 'sport' || t.sup || t.drzwi === 2 ? [[t.kab[0] - .1, -.42]] : [[t.kab[0] - .12, -.12], [-.12, Math.max(t.kab[3] + .55, t.os[0] + t.kolo * .55)]]; dr.forEach(([x0, x1], i) => { for (const x of i ? [x1] : [x0, x1]) { const y0 = Math.max(prog(x), S.luk(x) + .02); latka(P, S, x - .007, x + .007, y0, gd(x), z, .006, ciemny, 1); } latka(P, S, x1, x0, x => Math.max(prog(x), S.luk(x) + .02), x => Math.max(prog(x), S.luk(x) + .02) + .012, z, .006, ciemny); const hx = x1 + .17, hy = S.g(hx) - .15; pudloP(P, hx, hy, z * (S.bok(hx, hy) + .012), .17, .028, .03, kol === 0xf4f5f4 ? 0x2a2c2e : kol); });
    const lx = t.kab[0] - .3, ly = t.pas + .03; pudloP(P, lx, ly, z * (h + .02), .05, .05, .14, ciemny); lusterkoZew(P, lx, ly + .085, z, h, kol === 0xf4f5f4 || t === TYPY.bean ? 0x222426 : kol); }
  /* przód: atrapa, dolny wlot, listwa; tył: zderzak, linia klapy, tablice */
  const X = L + .024, wy = S.w(L) * 1.72; if (t.lampa) lampyPrzod(P, t, S, Q); if (t.atrapa !== 0 && !t.chrom && !t.teren && t.lampa !== 'oko') { plaskie(P, X, ay - .03, wy * .62, .085, ciemny, 1); plaskie(P, X + .004, ay + .005, wy * .6, .012, 0xb9bec2, 1); } if (!t.trzy) plaskie(P, X, S.d(L) + .02, wy * .7, .11, ciemny, 1); plaskie(P, -X, S.d(-L) + .01, wy * .86, .1, ciemny, -1); plaskie(P, -X, by + bh + .015, wy * .98, .012, ciemny, -1); if (t.trzy || t === TYPY.bean) plaskie(P, -X, by - bh * .3, wy * .5, .014, 0xb9bec2, -1);
  const ty = by - bh - .16; t.tabl = [t.tablP ? [...t.tablP, 1] : [X + .008, S.d(L) + .13, 1], [-X - (t.trzy || t === TYPY.bean ? .008 : .032), Math.max(ty, S.d(-L) + .13), -1]]; if (!t.sup && dod !== 'sport') detaleAut.rysuj(P, t, S, kol, dod, Q); for (const [x, y, z] of t.tabl) { plaskie(P, x - z * .003, y - .012, .55, .134, 0x222426, z); plaskie(P, x, y, .52, .11, 0xf5f5f0, z); if (dod === 'L' || dod === 'sport' || dod === 'super') continue; /* te auta mają tablicę z napisem, patrz tablice() */ pudloP(P, x, y + .001, z > 0 ? .235 : -.235, .004, .108, .05, 0x1d4fae); for (let i = 0; i < 6; i++) pudloP(P, x, y + .025, (z > 0 ? 1 : -1) * (.16 - i * .068 - (i > 1 ? .02 : 0)), .005, .06, .035, 0x24272a); }
  if (dod === 'karetka') { for (const z of [-1, 1]) { latka(P, S, -2.5, 1.2, x => Math.max(.74, S.luk(x) + .04), .92, z, .006, 0xd22020); pudloP(P, -.7, 1.55, z * (h - .035), .5, .14, .03, 0xd22020); pudloP(P, -.7, 1.37, z * (h - .035), .14, .5, .03, 0xd22020); } pudloP(P, .6, 2.2, 0, .3, .16, 1.3, 0x2a63d6); }
  if (dod === 'policja') { for (const z of [-1, 1]) latka(P, S, -L + .35, L - .42, x => Math.max(.62, S.luk(x) + .02), x => Math.max(.63, Math.min(.8, S.g(x) - .06)), z, .005, 0x1b4fae); pudloP(P, -.25, t.kab[4], 0, .26, .13, 1.1, 0x2a63d6); }
  if (dod === 'sport') { /* spojler, progi, pasy przez maskę i dach */
    const c = 0x15171a; for (const z of [-1, 1]) { latka(P, S, -.95, .98, x => S.d(x) + .005, x => S.d(x) + .09, z, .02, c); pudloP(P, -L + .28, S.g(-L + .28), z * .62, .16, .2, .035, c); latka(P, S, -.72, -.3, .42, .6, z, .008, c); for (const y of [.34, .5]) wydech(P, -L - .035, S.d(-L) + .03, z * y, .046); } detaleSport(P, t, S, L, kol); pudloP(P, -L + .22, S.g(-L + .28) + .2, 0, .32, .035, 1.7, c); pudloP(P, L - .12, S.d(L - .12) - .012, 0, .3, .025, 1.72, c); pudloP(P, -L + .02, .2, 0, .1, .1, 1.2, c);
    for (const z of [-.2, .2]) { const f = (x0, x1, y0, y1) => kwadA(P, [x1, y1, z - .09], [x1, y1, z + .09], [x0, y0, z + .09], [x0, y0, z - .09], 0xf4f4f0); for (let x = 1; x < L - .16; x += .1) f(x, x + .1, S.g(x) + .036, S.g(x + .1) + .036); for (let x = t.kab[2] - .04; x < t.kab[1] - .02; x += .08) f(x, x + .08, t.dachY(x) + .031, t.dachY(x + .08) + .031); }
  }
  if (dod === 'super') { P.lak = kol; detaleSuper(P, t, S, L, h); }
  if (dod === 'L') { for (const z of [-1, 1]) latka(P, S, -.85, .82, .5, .62, z, .005, 0x0d4fa3); pudloP(P, .02, t.kab[4], 0, .1, .05, .62, 0x25272a); }
  return P.geometria();
}
/* ---------- własna rejestracja: napis gracza na tablicy z przodu i z tyłu ---------- */
const REJ_MAX = 10, czystaRej = v => [...String(v === null || v === undefined ? '' : v).normalize('NFC').replace(/[\p{C}\p{M}<>]/gu, '').replace(/\s+/g, ' ').trim().toUpperCase()].slice(0, REJ_MAX).join('').trim();
/* rysuje tablicę: niebieski pasek z „PL” i napis dopasowany do szerokości */
function rysujTablice(g, W, H, tekst) {
  const r = H * .1, p = H * .055; g.fillStyle = '#15181b'; g.fillRect(0, 0, W, H); g.fillStyle = '#f7f7f2'; g.beginPath(); g.moveTo(p + r, p); g.arcTo(W - p, p, W - p, H - p, r); g.arcTo(W - p, H - p, p, H - p, r); g.arcTo(p, H - p, p, p, r); g.arcTo(p, p, W - p, p, r); g.fill(); const nw = H * .42; g.fillStyle = '#1d4fae'; g.fillRect(p, p, nw, H - 2 * p);
  g.fillStyle = '#ffd200'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(p + nw / 2 + Math.cos(a) * nw * .29, H * .33 + Math.sin(a) * nw * .29, H * .018, 0, 7); g.fill(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `700 ${Math.round(H * .26)}px 'Barlow Semi Condensed',Arial`; g.fillText('PL', p + nw / 2, H * .76);
  const x0 = p + nw, szer = W - x0 - p, mx = szer * .92; g.fillStyle = '#16191c'; g.font = `700 ${Math.round(H * .82)}px 'Barlow Semi Condensed',Arial`; const w = g.measureText(tekst).width || 1, k = Math.min(1.12, mx / w), ky = Math.max(k < .72 ? .72 + (k - .72) * .5 : 1, .5); g.save(); g.translate(x0 + szer / 2, H * .54); g.scale(k, ky); g.fillText(tekst, 0, 0); g.restore();
}
const matRej = new Map();
function matTablicy(tekst) {
  let m = matRej.get(tekst); if (m) return m; const c = plotno(512, 108); rysujTablice(c.getContext('2d'), 512, 108, tekst); const t = tekstura(c, false); m = new THREE.MeshLambertMaterial({ map: t, emissive: 0x2c2c2c, emissiveMap: t }); if (matRej.size > 60) { const [k, s] = matRej.entries().next().value; matRej.delete(k); s.map.dispose(); s.dispose(); } matRej.set(tekst, m); return m;
}
function tablice(G, tekst) {
  const U = G.userData, t = U.t; if (!t || !t.tabl || U.rejT === tekst) return; U.rejT = tekst; const m = matTablicy(tekst); if (U.rej) { for (const p of U.rej) p.material = m; return; }
  if (!t.tablG) t.tablG = t.tabl.map(([x, y, z]) => { const g = new THREE.PlaneGeometry(.52, .11); g.rotateY(z * Math.PI / 2); g.translate(x + z * .007, y + .055, 0); return g; }); U.rej = t.tablG.map(g => { const p = new THREE.Mesh(g, m); U.nadwozie.add(p); return p; });
}
/* napis z ustawień; kto nic nie wpisze, ma wylosowaną tablicę szkoleniową */
const mojaRej = () => czystaRej(zapis.ust.rejestracja) || zapis.ust.rejLos || (zapis.ust.rejLos = 'NAUKA ' + Math.floor(losuj(10, 999)), zapisz(), zapis.ust.rejLos);
function ustawRejestracje() { if (gracz) for (const G of new Set([gracz.G, gracz.zwykle, gracz.spG, prywatne.G, bean.G, ...kolekcja.M.values()])) if (G) tablice(G, mojaRej()); }

const geoKola = {};
/* koło jak w prawdziwym aucie: opona z obłym bokiem i rowkami, obręcz z rantem i jeden z kilku wzorów ramion;
   wzor: 0 pięć podwójnych ramion, 1 dziesięć cienkich, 2 pięć szerokich, 3 kołpak, 4 stalowe z otworami (ciężarówki) */
function geoKolo(r, sz, rozstaw, wzor) {
  wzor = wzor || 0; const id = r + '_' + sz + '_' + (rozstaw || 0) + '_' + wzor; if (geoKola[id]) return geoKola[id]; const P = new Partia(), w = sz / 2, G = 0x17181a, J = 0xb9bec2, S = 0x8b9095, D = 0x222428, O = new THREE.Matrix4(), K = wzor === 4 ? .6 : .69, ks = (pts, z, s, kol, n) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0] * r, q[1] * w)), n || 30); O.makeRotationX(s * Math.PI / 2).setPosition(0, 0, z); P.siatka(g, O, kol); };
  for (const z of rozstaw ? [-rozstaw, rozstaw] : [0]) {
    ks([[K, -.86], [K + .03, -1], [.86, -1.03], [.955, -.9], [.995, -.64], [1, -.5], [1, -.3], [.978, -.27], [.978, -.19], [1, -.16], [1, .16], [.978, .19], [.978, .27], [1, .3], [1, .5], [.995, .64], [.955, .9], [.86, 1.03], [K + .03, 1], [K, .86]], z, 1, G, 32);
    for (const s of rozstaw ? [Math.sign(z)] : [-1, 1]) {
      const A = f => z + s * w * f, pl = (R, f, kol, n) => { const g = new THREE.CircleGeometry(R * r, n || 24); if (s < 0) g.rotateY(Math.PI); P.siatka(g, new THREE.Matrix4().makeTranslation(0, 0, A(f)), kol); }, lam = (r0, r1, w0, w1, a0, a1, f0, f1, kol) => { const q = (R, a, e, f) => { const c = Math.cos(a), d = Math.sin(a); return [(R * c - e * d) * r, (R * d + e * c) * r, A(f)]; }, v = [q(r0, a0, -w0, f0), q(r1, a1, -w1, f1), q(r1, a1, w1, f1), q(r0, a0, w0, f0)], u = [q(r0, a0, -w0, f0 - .3), q(r1, a1, -w1, f1 - .3), q(r1, a1, w1, f1 - .3), q(r0, a0, w0, f0 - .3)]; const cz = (...e) => P.czworokat(...(s > 0 ? e : e.reverse()), kol); cz(...v); cz(u[0], u[1], v[1], v[0]); cz(v[3], v[2], u[2], u[3]); };
      ks([[K - .035, .2], [K - .03, .74], [K - .02, .9], [K + .012, 1.02], [K + .034, .97]], z, s, wzor === 5 ? 0x8b9196 : J, 30); pl(K - .03, .3, D); if (wzor < 3 || wzor === 6) { pl(.5, .34, 0x5d6165, 20); pl(.17, .36, D, 14); }
      if (wzor === 0) for (let i = 0; i < 5; i++) for (const e of [-1, 1]) lam(.12, K - .02, .042, .034, i / 5 * TAU + e * .16, i / 5 * TAU + e * .2, .8, .94, J);
      else if (wzor === 1) for (let i = 0; i < 10; i++) lam(.12, K - .02, .036, .026, i / 10 * TAU, i / 10 * TAU, .8, .95, 0xa9aeb3);
      else if (wzor === 2) for (let i = 0; i < 5; i++) { lam(.1, K - .02, .1, .066, i / 5 * TAU, i / 5 * TAU, .8, .94, S); lam(.16, K - .03, .045, .03, i / 5 * TAU, i / 5 * TAU, .84, .97, J); }
      else if (wzor === 3) { pl(K - .015, .8, 0xaab0b4); for (let i = 0; i < 9; i++) lam(.36, .59, .035, .06, i / 9 * TAU, i / 9 * TAU, .83, .85, D); }
      else if (wzor === 6) for (let i = 0; i < 7; i++) for (const e of [-1, 1]) { lam(.12, .44, .026, .02, i / 7 * TAU, i / 7 * TAU + e * .05, .8, .9, 0x7d8389); lam(.42, K - .02, .021, .024, i / 7 * TAU + e * .05, i / 7 * TAU + e * .2, .9, .97, 0x7d8389); }
      else if (wzor === 5) { /* prosta stalowa obręcz ze szczelinami i chromowanym deklem */ pl(K - .015, .5, 0x868c91, 30); ks([[.4, .52], [.44, .66], [.56, .7], [K - .02, .52]].reverse(), z, s, 0x949a9f, 28); for (let i = 0; i < 12; i++) lam(.57, .625, .035, .035, i / 12 * TAU, i / 12 * TAU, .72, .66, D); ks([[0, .92], [.16, .9], [.27, .82], [.33, .68], [.36, .52]].reverse(), z, s, 0xa2a8ad, 24); }
      else { pl(K - .015, .5, 0x9aa0a4); for (let i = 0; i < 8; i++) lam(.38, .5, .055, .055, i / 8 * TAU, i / 8 * TAU, .54, .54, D); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; P.siatka(new THREE.CylinderGeometry(.03 * r, .03 * r, .1 * w, 6), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(Math.cos(a) * .27 * r, Math.sin(a) * .27 * r, A(.55)), 0x6d7276); } }
      if (wzor !== 5) ks([[0, .97], [.1, .97], [.135, .9], [.135, .6]].reverse(), z, s, wzor === 4 ? 0x6d7276 : S, 16); if (wzor < 3 || wzor === 6) for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; P.siatka(new THREE.CylinderGeometry(.022 * r, .022 * r, .1 * w, 6), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(Math.cos(a) * .19 * r, Math.sin(a) * .19 * r, A(.8)), 0x5d6165); }
    }
  }
  return (geoKola[id] = P.geometria());
}
/* wzór felg pasujący do nadwozia */
const FELGI = { hatch: 3, sedan: 0, kombi: 1, suv: 2, mini: 2, elektryk: 1, limuzyna: 1, minivan: 0, terenowka: 2, coupe: 0, pickup: 2, kometa: 0, kabrio: 1, sport: 0, dostawczy: 3 };
const MATP = {};
function przygotujMatPojazdow() {
  MATP.lakier = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .22, envMapIntensity: .95 }); MATP.lakier.onBeforeCompile = s => { /* szyby aut są gładkie jak lustro, lakier trochę mniej */ s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat szA = 1. - smoothstep(.0045, .011, distance(vColor, vec3(.0091, .0159, .0242))); roughnessFactor = mix(roughnessFactor, .03, szA);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0., szA);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(.24), szA);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, vec3(.3, .55, .15))) * vec3(.97, 1.04, 1.1), szA * .8);'); }; MATP.kolo = new THREE.MeshLambertMaterial({ vertexColors: true });
  const b = (k, m) => { const c = kolLin(k); c.multiplyScalar(m || 1); return new THREE.MeshBasicMaterial({ color: c }); }; MATP.stop = b(0xff1c12, 2.2); MATP.kier = b(0xff9a10, 2.4); MATP.wst = b(0xffffff, 1.6); MATP.reflektor = b(0xfff3d6, 2.2); MATP.niebieskie = b(0x3f7dff, 3); MATP.zolte = b(0xffa915, 3);
  MATP.snop = new THREE.MeshBasicMaterial({ map: texSnop(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, fog: false });
}
function texSnop() { const c = plotno(128, 256), g = c.getContext('2d'), d = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const t = 1 - y / 255, w = .12 + t * .36, e = Math.abs(x / 127 - .5) / w, v = Math.max(0, 1 - e * e) * Math.pow(1 - t, 1.3) * Math.min(1, t * 9), i = (y * 128 + x) * 4; d.data[i] = 255 * v; d.data[i + 1] = 236 * v; d.data[i + 2] = 196 * v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return tekstura(c, false); }
function swiatlo(m, lista) { const P = new Partia(); lista.forEach(q => pudloP(P, ...q, 0xffffff)); const s = new THREE.Mesh(P.geometria(), m); s.visible = false; return s; }
/* gotowy pojazd osobowy lub dostawczy */
function zrobAuto(typ, kol, dod) { const G = zbudujAuto(typ, kol, dod); Object.assign(G.userData, { typ, kol, dod }); return G; }
function zbudujAuto(typ, kol, dod) {
  if (typ === 'porsche') return suv.zrob(kol); if (typ === 'bean' || typ === 'trzyk') return beanAuta.zrob(typ, kol);
  const t = TYPY[typ], G = new THREE.Group(), h = t.sz / 2, L = t.dl / 2, c = new THREE.Mesh(geoAuta(typ, kol, dod), MATP.lakier); c.castShadow = c.receiveShadow = true; G.add(c); G.userData = { t, dl: t.dl, sz: t.sz, kola: [], nadwozie: c, kol };
  if (dod === 'L' || dod === 'sport' || dod === 'super') { for (const x of t.os) for (const z of [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(geoKolo(t.kolo, dod === 'super' ? .27 : .2, 0, FELGI[typ] || 0), MATP.kolo); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, z * (h - .135)); G.add(q); G.userData.kola.push({ q, k, przod: x > 0 }); } }
  else for (const x of t.os) { const k = new THREE.Mesh(geoKolo(t.kolo, t.sr || .2, h - .02 - (t.sr || .2) / 2 - .015, FELGI[typ] || 0), MATP.kolo); k.position.set(x, t.kolo, 0); G.add(k); G.userData.kola.push({ q: k, k }); }
  dodajSwiatla(G, L, h, 0, 0, t); if (dod === 'karetka') { G.userData.kog = swiatlo(MATP.niebieskie, [[.6, 2.21, .35, .31, .17, .5], [.6, 2.21, -.35, .31, .17, .5]]); G.add(G.userData.kog); } if (dod === 'policja') { G.userData.kog = swiatlo(MATP.niebieskie, [[-.25, t.kab[4] + .01, 0, .27, .13, 1.12]]); G.add(G.userData.kog); }
  return G;
}
const geoLamp = {}; let nrTypu = 0;
function dodajSwiatla(G, L, h, yt, yp, t) {
  const U = G.userData; if (t.S) {
    const id = (t.nr || (t.nr = ++nrTypu)) + '|', S = t.S, Q = lampy(t, S), [a0, a1, ay, ah] = Q.p, [b0, b1, by, bh] = Q.t, m = (k, f, mat) => { if (!geoLamp[id + k]) { const P = new Partia(); f(P); geoLamp[id + k] = P.geometria(); } const s = new THREE.Mesh(geoLamp[id + k], mat); s.visible = false; return s; }, para = (P, ...q) => { for (const z of [-1, 1]) latka(P, S, ...q.slice(0, 4), z, .014, 0xffffff); };
    U.stop = m('stop', P => { para(P, b0, b1 - .03, by - bh * .9, by - bh * .15); plaskie(P, -L - .03, t.buda ? 2.13 : S.g(-L) - .035, .34, .022, 0xffffff, -1); }, MATP.stop); U.wst = m('wst', P => para(P, b0, b1 - .12, by - bh * .1, by + bh * .3), MATP.wst); const kr = z => P => { latka(P, S, b0, b1 - .02, by + bh * .36, by + bh * .92, z, .014, 0xffffff); latka(P, S, a0 + .02, a0 + .15, ay - ah * .4, ay + ah * .7, z, .014, 0xffffff); pudloP(P, t.kab[0] - .24, t.pas + .1, z * (h + .15), .02, .03, .1, 0xffffff); }; U.lewy = m('lewy', kr(-1), MATP.kier); U.prawy = m('prawy', kr(1), MATP.kier); U.refl = m('refl', P => (t.lampa ? lampyPrzod(P, t, S, Q, 1) : para(P, a1 - .17, a1 - .03, ay - ah * .6, ay + ah * .65)), MATP.reflektor);
    const s = new THREE.Mesh(geoLamp.snop || (geoLamp.snop = new THREE.PlaneGeometry(11, 26)), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(L + 12.6, .05, .6); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(U.stop, U.wst, U.lewy, U.prawy, U.refl, s); return; }
  U.stop = swiatlo(MATP.stop, [[-L + .085, yt + .02, h - .17, .14, .11, .25], [-L + .085, yt + .02, -h + .17, .14, .11, .25]]); U.wst = swiatlo(MATP.wst, [[-L + .085, yt - .03, h - .2, .14, .05, .2]]);
  U.lewy = swiatlo(MATP.kier, [[-L + .083, yt + .14, -h + .17, .14, .09, .25], [L - .16, yp + .02, -h + .13, .24, .1, .1]]); U.prawy = swiatlo(MATP.kier, [[-L + .083, yt + .14, h - .17, .14, .09, .25], [L - .16, yp + .02, h - .13, .24, .1, .1]]);
  U.refl = swiatlo(MATP.reflektor, [[L - .09, yp, h - .3, .14, .1, .22], [L - .09, yp, -h + .3, .14, .1, .22]]); const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 26), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(L + 12.6, .05, .6); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(U.stop, U.wst, U.lewy, U.prawy, U.refl, s);
}
/* autobus, ciężarówka, pług, tramwaj, pociąg — bryły pudełkowe z detalem */
function zrobDuzy(rodzaj, kol) {
  const P = new Partia(), G = new THREE.Group(); let dl, sz, osie = [], k = .48;
  const okna = (x0, x1, y, h, z, n) => { for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; for (const s of [-1, 1]) pudloP(P, x0 + (i + .5) * w, y, s * z, w - .1, h, .03, SZYBA); } };
  if (rodzaj === 'autobus') { dl = 11.2; sz = 2.5; skorupa(P, [[-5.6, .5, 2.7, 1.16], [-5.5, .35, 2.95, 1.23], [0, .33, 3, 1.25], [5.4, .33, 2.95, 1.23], [5.6, .5, 2.75, 1.12]], kol, CZARNY); okna(-5.2, 5, 1.3, 1.15, 1.235, 7); pudloP(P, 5.55, 1.2, 0, .08, 1.35, 2.15, SZYBA); pudloP(P, 5.57, 2.62, 0, .08, .24, 1.6, 0x2b1a05); pudloP(P, -5.6, 1.65, 0, .06, .85, 1.9, SZYBA); pudloP(P, -5.6, .62, 0, .07, .6, 1.5, 0x8f1f1a); pudloP(P, -5.61, .5, 0, .07, .12, .52, 0xf5f5f0); for (const z of [-1.02, 1.02]) pudloP(P, -5.59, .85, z, .07, .5, .16, 0x5a0c0e); for (const x of [3.9, -.2]) pudloP(P, x, .45, 1.24, 1.2, 1.9, .03, 0x232a30); osie = [-3, 3.1]; }
  else if (rodzaj === 'ciezarowka' || rodzaj === 'plug') {
    dl = 7.6; sz = 2.45; pudloP(P, 0, .55, 0, 7.2, .28, 1, 0x2a2c2f); skorupa(P, [[1.75, .6, 2.6, 1.14], [1.85, .55, 2.75, 1.2], [3.2, .55, 2.72, 1.2], [3.62, .55, 1.6, 1.18], [3.7, .6, 1.5, 1.12]], kol, CZARNY); kwadA(P, [3.655, 1.62, -1.05], [3.655, 1.62, 1.05], [3.27, 2.6, 1.02], [3.27, 2.6, -1.02], SZYBA); for (const s of [-1, 1]) pudloP(P, 2.65, 1.62, s * 1.2, .85, .75, .03, SZYBA); pudloP(P, 3.7, .7, 0, .1, .5, 1.3, 0x1c1e20);
    if (rodzaj === 'plug') { const w = 1.12; for (const s of [-1, 1]) kwadO(P, ...(s > 0 ? [[-3.7, .9, .6], [1.5, .9, .6], [1.5, 2.3, w], [-3.7, 2.3, w]] : [[1.5, .9, -.6], [-3.7, .9, -.6], [-3.7, 2.3, -w], [1.5, 2.3, -w]]), 0xf07d16); for (const [x, s] of [[-3.7, -1], [1.5, 1]]) kwadO(P, ...(s > 0 ? [[x, .9, .6], [x, .9, -.6], [x, 2.3, -w], [x, 2.3, w]] : [[x, .9, -.6], [x, .9, .6], [x, 2.3, w], [x, 2.3, -w]]), 0xf07d16); pudloP(P, -1.1, 2.1, 0, 5, .14, 2, 0xb59d73); walecP(P, -3.95, .62, 0, .34, .12, 0x6d7174, 14); pudloP(P, 2.4, 2.74, 0, .3, .2, 1.3, 0xffa915);
      const o = Math.sin(.42), c = Math.cos(.42); for (let i = 0; i < 6; i++) { const a = -1.75 + i * .584, b = a + .584, f = (z, y, d) => [4.35 + d - z * o, y, z * c]; for (const [y0, y1, d0, d1] of [[.03, .35, .18, 0], [.35, .8, 0, .04], [.8, 1.05, .04, .26]]) { kwadA(P, f(a, y0, d0), f(b, y0, d0), f(b, y1, d1), f(a, y1, d1), i % 2 ? 0xe5341d : 0xf4f4ee); kwadA(P, f(b, y0, d0), f(a, y0, d0), f(a, y1, d1), f(b, y1, d1), 0x70757a); } } pudloP(P, 3.95, .45, 0, .6, .16, .7, 0x35383b); }
    else { pudloP(P, -1.1, .9, 0, 5.3, 2.35, 2.42, 0xe9e9e4); pudloP(P, -1.1, 1.9, 0, 5.32, .35, 2.44, kol); }
    osie = [-2.5, 2.6];
  }
  G.userData = { dl, sz, kola: [], t: { kolo: k } }; const c = new THREE.Mesh(P.geometria(), MATP.lakier); c.castShadow = c.receiveShadow = true; G.add(c); for (const x of osie) { const q = new THREE.Mesh(geoKolo(k, .3, sz / 2 - .17, 4), MATP.kolo); q.position.set(x, k, 0); G.add(q); G.userData.kola.push({ q, k: q }); }
  dodajSwiatla(G, dl / 2, sz / 2, .75, .8, {}); if (rodzaj === 'plug') { const s = G.userData.kog = swiatlo(MATP.zolte, [[2.4, 2.76, .4, .32, .22, .4], [2.4, 2.76, -.4, .32, .22, .4]]); G.add(s); } return G;
}
function czlonSzynowy(typ, nr, ile) {
  const P = new Partia(), kon = nr === 0 ? 1 : nr === ile - 1 ? -1 : 0, L = typ === 'tram' ? 9 : 19, w = typ === 'tram' ? 1.18 : 1.4, H = typ === 'tram' ? 3.15 : 3.9, k1 = typ === 'tram' ? 0xc8322b : 0x1f4e9c, k2 = typ === 'tram' ? 0xf1ecdc : 0xe9ebec, d = typ === 'tram' ? .3 : .75, h = L / 2;
  const f = q => (kon < 0 ? [-q[0], q[1], q[2], q[3]] : q); let pr = kon ? [[-h, d, H, w], [h - 1.6, d, H, w], [h - .5, d, H - .25, w * .96], [h, d + .1, H * .62, w * .82]] : [[-h, d, H, w], [h, d, H, w]]; pr = pr.map(f); if (kon < 0) pr.reverse(); skorupa(P, pr.map(([x, a, b, c]) => [x, a + (b - a) * .42, b, c]), k2, k2); skorupa(P, pr.map(([x, a, b, c]) => [x, a, a + (b - a) * .46, c * 1.004]), k1);
  const n = Math.round(L / 1.6), y = d + (H - d) * .47, hh = (H - d) * .33; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -h + (i + .5) * L / n; if (kon && x * kon > h - 1.7) continue; pudloP(P, x, y, s * w * .99, L / n - .16, hh, .05, SZYBA); } if (kon) kwadA(P, ...(kon > 0 ? [[h - .02, y, -w * .7], [h - .02, y, w * .7], [h - .5, H - .5, w * .74], [h - .5, H - .5, -w * .74]] : [[-h + .02, y, w * .7], [-h + .02, y, -w * .7], [-h + .5, H - .5, -w * .74], [-h + .5, H - .5, w * .74]]), SZYBA);
  for (const x of [-h * .6, h * .6]) for (const e of [-.8, .8]) for (const z of [-.72, .72]) walecP(P, x + e, .36, z, .36, .12, 0x2a2b2d, 12); if (typ === 'tram') pudloP(P, 0, H, 0, 2.4, .22, 1.4, 0x8b8f92); const m = new THREE.Mesh(P.geometria(), MATP.lakier); m.castShadow = true; m.userData.dl = L; return m;
}

/* ---------- auto szkoleniowe z wnętrzem ---------- */
let daszek = null;
/* elka widziana z zewnątrz: auto z „L” na dachu */
function zrobElke(_, kol) {
  const G = zrobAuto('hatch', kol || 0xf4f5f4, 'L'), t = TYPY.hatch; if (!daszek) {
  const c = plotno(256, 128), g = c.getContext('2d'); g.fillStyle = '#0d4fa3'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(8, 8, 240, 112); g.fillStyle = '#0d4fa3'; g.fillRect(14, 14, 228, 100); g.fillStyle = '#fff'; g.font = "700 104px 'Barlow Semi Condensed',Arial"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('L', 128, 68);
  const b = new THREE.MeshLambertMaterial({ map: tekstura(c, false) }), s = new THREE.MeshLambertMaterial({ color: kolLin(0x0d4fa3) }); daszek = [new THREE.BoxGeometry(.12, .3, .62), [b, b, s, s, s, s]]; }
  const L = new THREE.Mesh(...daszek); L.position.set(.02, t.kab[4] + .2, 0); G.add(L); G.userData.tablica = L; return G;
}
function zrobAutoL() {
  const G = zrobElke(), U = G.userData;
  /* wnętrze: widoczne tylko z kabiny, patrz kabina.js */
  U.wnetrze = kabina.zbuduj(U); G.add(U.wnetrze); return G;
}

/* sportowe auto gracza: ma wspólne wnętrze ze zwykłym, tylko niżej */
function zrobSport(A) { const G = zrobAuto('sport', 0xc9141a, 'sport'), U = G.userData, B = A.userData; for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = B[k]; G.visible = false; return G; }

/* ---------- fizyka samochodu gracza ---------- */
/* skrzynia: obroty silnika na 1 km/h na kolejnych biegach (zero to luz) */
const PRZEL = [0, 150, 95, 68, 51, 40, 30], OBR_MAX = 6500, ZMIANA = .34;
/* miejsce biegu w kulisie: kolumna i rząd */
const KULISA = { '-1': [-1.5, -1], 0: [.5, 0], 1: [-.5, -1], 2: [-.5, 1], 3: [.5, -1], 4: [.5, 1], 5: [1.5, -1], 6: [1.5, 1] };
const NAZWA_B = b => (b < 0 ? 'R' : b ? String(b) : 'N');
/* droga gałki: z biegu na luz, w bok i na nowy bieg */
function drogaGalki(a, b, t) { const p = [a, [a[0], 0], [b[0], 0], b], d = [Math.abs(a[1]), Math.abs(a[0] - b[0]) * .8, Math.abs(b[1])], L = d[0] + d[1] + d[2] || 1; let s = t * t * (3 - 2 * t) * L; for (let i = 0; i < 3; i++) { if (s <= d[i] || i === 2) { const f = d[i] ? Math.min(1, s / d[i]) : 1; return [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f)]; } s -= d[i]; } return b; }
/* osiągi: moc, największe przyspieszenie, przyczepność, skrzynia, ciąg, opór powietrza i hamowanie trawą */
const OSIAGI = {
  zwykle: { moc: 214000 / 1150, gran: 0, mu: 1, prz: 1, ciag: .128, opor: .00088, zm: 1, trawa: .9 },
  sport: { moc: 430, gran: 13, mu: 1.4, prz: .7, ciag: .36, opor: .00068, zm: 1.45, trawa: .9 }
};
class AutoGracza {
  constructor() { this.x = this.z = this.k = this.kv = this.v = this.skret = this.gaz = this.ham = 0; this.bieg = 1; this.obroty = 900; this.wsteczny = false; this.kier = 0; this.G = zrobAutoL(); this.dl = this.G.userData.dl; this.sz = this.G.userData.sz; this.przech = 0; this.poch = 0; this.wys = this.pochyl = this.bokiem = this.spad = 0; this.tonie = null; this.poslizg = 0; this.recz = false; this.zwykle = this.G; this.sport = false; this.zm = 1; this.os = OSIAGI.zwykle; tablice(this.G, mojaRej()); }
  /* zamienia zwykłe auto na sportowe i z powrotem */
  tryb(sport) {
    if (this.sport === sport) return; if (sport && !this.spG) scena.add(this.spG = zrobSport(this.zwykle)); this.sport = sport; this.zamien(sport ? this.spG : this.zwykle, sport ? OSIAGI.sport : OSIAGI.zwykle);
  }
  /* przesiadka do innego modelu: wnętrze i dźwignia przechodzą razem z kierowcą */
  zamien(B, os) {
    const A = this.G; this.os = os; if (A === B) return; wyklep(A.userData); wyklep(B.userData); tablice(B, mojaRej()); B.visible = A.visible; A.visible = false; B.add(B.userData.wnetrze); B.userData.wnetrze.position.y = this.sport ? -.11 : this.porsche ? prywatne.Y : this.bean ? bean.Y : this.kolek ? kolekcja.dy(B) : 0; B.userData.wnetrze.position.x = this.kolek ? kolekcja.dx(B) : 0; B.userData.nadwozie.castShadow = A.userData.nadwozie.castShadow; this.G = B; kabina.stroj(B); this.dl = B.userData.dl; this.sz = B.userData.sz; this.zm = 0; this.pokaz(0);
  }
  ustaw(x, z, k, zostaw) { if (this.pieszo) pieszo.koniec(true); if (!zostaw) this.tryb(false); this.zm = 1; Object.assign(this, { trzyma: false, x, z, k, kv: k, v: 0, skret: 0, wsteczny: false, kier: 0, bieg: 1, om: 0, uszk: 0, poslizg: 0, buksuje: 0, zmiana: 0, nowy: 1, zgasl: false, dlawi: 0, galka: [...KULISA[1]], galka0: KULISA[1], zgrzyt: 0, pochyl: 0, spad: 0, bokiem: 0, tonie: null, mokre: 0 }); wyklep(this.G.userData); slady.ost = [null, null]; if (this.heli) heli.postaw(); this.pokaz(0); }
  przyczepnosc(poza) { const s = poziomSniegu(this.x, this.z); let m = pogoda.rodzaj === 'burza' ? .82 : pogoda.mokro ? .88 : pogoda.rodzaj === 'mgla' ? 1.16 : 1.24; if (pogoda.rodzaj === 'snieg') m = lerp(.76, .5, kl(s * 1.7, 0, 1)); m *= this.os.mu; return poza ? m * .76 : m; }
  /* przełożenie biegu; sportowa skrzynia jest dłuższa */
  prz(b) { return PRZEL[b] * this.os.prz; }
  /* wrzuca bieg w skrzyni manualnej; zwraca powód, gdy się nie da */
  wrzuc(b) {
    if (!this.manual || b === this.nowy) return ''; const kmh = Math.abs(this.v) * 3.6; if (b < 0 && Math.abs(this.v) > .9) { this.zgrzyt = .3; dzwiek.zgrzyt(); return 'Wsteczny wrzuca się dopiero po zatrzymaniu.'; } if (b > 0 && this.v < -.9) { this.zgrzyt = .3; dzwiek.zgrzyt(); return 'Najpierw zatrzymaj auto.'; }
    if (b > 0 && kmh * this.prz(b) > 7100) { this.zgrzyt = .3; dzwiek.zgrzyt(); return 'Za szybko na ' + ['', 'jedynkę', 'dwójkę', 'trójkę', 'czwórkę', 'piątkę'][b] + '. Najpierw zwolnij.'; }
    this.galka0 = [...this.galka]; this.nowy = b; this.zmiana = ZMIANA; this.zgasl = false; this.dlawi = 0; dzwiek.bieg(); return '';
  }
  /* bieg pasujący do prędkości i sytuacji, z zapasem, żeby podpowiedź nie skakała */
  zalecany(skret) { const v = Math.abs(this.v) * 3.6; if (this.nowy < 0 && v < 12) return -1; const p = [13, 32, 50, 70, 92].map((q, i) => q + this.gaz * 5 + (this.nowy > i + 1 ? -5 : 0)); let b = 1; for (const q of p) if (v > q) b++; return skret && v < 44 && b > 2 ? 2 : b; }
  krokSkrzyni(dt) {
    if (this.zmiana > 0) { this.zmiana = Math.max(0, this.zmiana - dt); const t = 1 - this.zmiana / ZMIANA; this.galka = this.zmiana ? drogaGalki(this.galka0, KULISA[this.nowy], t) : [...KULISA[this.nowy]]; if (t >= .55) this.bieg = this.nowy; } this.zgrzyt = Math.max(0, this.zgrzyt - dt); this.wsteczny = this.bieg < 0;
  }
  /* ciąg silnika na danym biegu: za nisko dławi się, za wysoko odcina zapłon */
  ciag(V, dt) {
    const b = Math.abs(this.bieg); if (!b || this.zmiana > 0 || this.zgasl) return 0; const obr = V * 3.6 * this.prz(b); if (obr > OBR_MAX) return 0; if (b > 2 && V < 1.4 && this.gaz > .3) { this.dlawi += dt; if (this.dlawi > .9) { this.zgasl = true; dzwiek.stuk(.2); return 0; } } else this.dlawi = 0;
    const r = Math.max(obr, 1000), T = r < 3400 ? lerp(.55, 1, (r - 1000) / 2400) : r < 5000 ? 1 : lerp(1, .8, (r - 5000) / 1500), sp = lerp([0, .8, .42, .16, .08, .06, .05][b], 1, kl(obr / 1500, 0, 1)); return this.gaz * this.os.ciag * T * this.prz(b) * sp;
  }
  krok(dt, st, poza) {
    /* st: gaz 0..1, ham 0..1, skret −1..1, recz */
    this.recz = !!st.recz || !!this.trzyma;
    const mu = this.przyczepnosc(poza), g = 9.81, przod = !this.wsteczny; let gaz = st.gaz, ham = st.ham;
    if (this.manual) this.krokSkrzyni(dt); else {
    /* na wsteczny czeka chwilę po zatrzymaniu, a do przodu rusza od razu po naciśnięciu gazu */
    if (Math.abs(this.v) < .35) { if (!przod) { if (gaz > .1 && ham < .1) this.wsteczny = false; } else if (this.czekaBieg <= 0 && ham > .5 && gaz < .1 && !this.bezWst) this.wsteczny = true; }
    if (Math.abs(this.v) < .35) this.czekaBieg = ham > .5 && przod ? (this.czekaBieg || 0) - dt : ham < .1 ? .45 : 0; else this.czekaBieg = .45;
    if (this.wsteczny) { const t = gaz; gaz = ham; ham = t; } }
    this.gaz += (gaz - this.gaz) * Math.min(1, dt * 6); this.ham += (ham - this.ham) * Math.min(1, dt * 9);
    /* kierownica wraca sama; przy większej prędkości skręca łagodniej */
    /* i nie prosi opon o więcej, niż mogą dać — chyba że zaciągniesz ręczny */
    const maxS = Math.min(lerp(.6, .085, Math.pow(kl(Math.abs(this.v) / 30, 0, 1), .62)), this.recz ? 9 : Math.atan(mu * g * (pogoda.sucho ? .94 : 1.12) * 2.48 / Math.max(4, this.v * this.v))), cel = st.skret * maxS, tempo = (Math.abs(cel) > Math.abs(this.skret) ? 1.15 : 2) * (st.analog ? 2 : 1); this.skret += kl(cel - this.skret, -tempo * dt, tempo * dt);
    const V = Math.abs(this.v), moc = this.os.moc, granica = this.wsteczny ? 3.2 : this.os.gran ? this.os.gran : lerp(4.4, 8.8, kl(V / 5, 0, 1)), chceN = this.manual ? Math.min(this.ciag(V, dt), granica) : this.gaz * Math.min(granica, moc / Math.max(V, 3)), naped = Math.min(chceN, mu * g * .74) * (this.wsteczny && V > 7 ? 0 : 1); this.buksuje = !this.wsteczny && this.gaz > .85 && V < 9 && V > .4 && (!this.manual || this.bieg === 1 && !this.zmiana) ? (pogoda.sucho ? .34 : .6) * (1 - V / 9) : 0;
    const opor = .12 + this.os.opor * V * V + (this.gaz < .05 ? (this.manual ? (this.bieg && !this.zmiana && V > 2 ? .25 + V * 3.6 * this.prz(Math.abs(this.bieg)) / OBR_MAX * 2.3 : .1) : .6) : this.manual && this.bieg && V * 3.6 * this.prz(Math.abs(this.bieg)) > OBR_MAX ? 1.6 : 0) + (poza ? this.os.trawa + (this.os.trawa > 1 ? V * .09 : 0) : 0), hamow = this.ham * Math.min(11, mu * g * .93) + (this.recz ? Math.min(4, mu * g * .42) : 0), zn = this.wsteczny ? -1 : 1; let v = this.v * zn;
    v += (naped - 9.81 * (this.spad || 0) * zn) * dt; const op = (opor + hamow) * dt; v = v > 0 ? Math.max(0, v - op) : Math.min(0, v + op); this.a = (v * zn - this.v) / Math.max(dt, .001); this.v = v * zn;
    /* skręt: model rowerowy ograniczony przyczepnością */
    let om = this.v * Math.tan(this.skret) / 2.48; if (this.czolg) { /* gąsienice: w miejscu czołg obraca się dookoła siebie */ const sk = st.skret * (this.v < -.3 ? -1 : 1); this.skrG = (this.skrG || 0) + (sk - (this.skrG || 0)) * Math.min(1, dt * 5); om = lerp(this.skrG * 1.05, om, kl(V / 7, 0, 1)); } const gr = mu * g * (this.recz ? .5 : this.ham > .8 && mu < .8 ? .66 : .98) / Math.max(V, 1.2), chce = om, zakr = gr * (this.recz ? 2.7 : 1.25); this.k = kat(this.k + (kl(chce, -zakr, zakr) + (this.om || 0)) * dt); this.om = (this.om || 0) * Math.exp(-dt * 3.2);
    let sl = kat(this.k - this.kv); const mx = gr * dt; this.kv = kat(this.kv + kl(sl, -mx, mx)); sl = kat(this.k - this.kv); if (V < 2) this.kv = this.k; const mxs = this.recz || Math.abs(this.om) > .3 ? .95 : .5; if (Math.abs(sl) > mxs) this.k = kat(this.kv + Math.sign(sl) * mxs); this.poslizg = Math.abs(chce) > gr * 1.03 || Math.abs(sl) > .07 ? Math.min(1, this.poslizg + dt * 4) : Math.max(0, this.poslizg - dt * 3);
    this.x += Math.cos(this.kv) * this.v * dt; this.z += Math.sin(this.kv) * this.v * dt; this.przech += (kl(om * this.v, -7, 7) * .0065 - this.przech) * Math.min(1, dt * 5); this.poch += (kl(this.a || 0, -8, 5) * .0045 - this.poch) * Math.min(1, dt * 6);
    /* automatyczna skrzynia — do dźwięku i obrotomierza */
    if (this.manual) { const b = Math.abs(this.bieg), k = V * 3.6 * this.prz(b), luz = !b || this.zmiana > 0, cel = this.zgasl ? 0 : luz ? (b || this.zmiana ? Math.max(900, V * 3.6 * this.prz(Math.abs(this.nowy))) : 850 + this.gaz * 4600) : Math.max(850 + this.gaz * (k < 2400 ? 1100 : 0), k); this.obroty += (Math.min(6700, cel) - this.obroty) * Math.min(1, dt * (luz ? 7 : 11)); return; }
    const kmh = V * 3.6, zm = [0, 20, 40, 64, 92, 126].map(q => q * this.os.zm), prog = this.bieg < 6 ? zm[this.bieg] + this.gaz * 17 : 999; if (kmh > prog) this.bieg++; else if (this.bieg > 1 && kmh < zm[this.bieg - 1] - 5) this.bieg--; const pr = this.prz(this.bieg), obr = Math.max(850 + this.gaz * 500, kmh * pr); this.obroty += (Math.min(6200, obr) - this.obroty) * Math.min(1, dt * 8);
  }
  /* prędkość po zderzeniu, podana w osiach mapy */
  nadaj(vx, vz, om) { const c = Math.cos(this.k), s = Math.sin(this.k), f = vx * c + vz * s, b = -vx * s + vz * c, v = Math.hypot(f, b); this.v = (f < 0 ? -1 : 1) * Math.min(v, Math.abs(f) + Math.abs(b) * .5); this.kv = kat(this.k + (v > .4 ? kl(Math.atan2(b, Math.abs(f)) * (f < 0 ? -1 : 1), -.9, .9) : 0)); if (om !== undefined) this.om = kl(om, -3.4, 3.4); }
  pokaz(dt) {
    if (this.pieszo) { pieszo.pokaz(dt); return; } const G = this.G, U = G.userData, y = this.wys || 0; G.position.set(this.x, y, this.z); G.rotation.set(this.bokiem || 0, -this.k, this.pochyl || 0, 'YXZ'); if (this.zm < 1) { this.zm = Math.min(1, this.zm + dt * 2.8); const e = 1 - (1 - this.zm) ** 3, w = this.sport ? 1.3 : .76; G.scale.set(lerp(this.sport ? .92 : 1.08, 1, e), lerp(w, 1, e), 1); } else G.scale.set(1, 1, 1); if (this.czolg) { U.nadwozie.rotation.set(this.przech * .3, 0, this.poch * .3); ruszajCzolg(U.cz, this.v * dt); } else U.nadwozie.rotation.set(this.przech, 0, this.poch); if (U.tablica) U.tablica.rotation.copy(U.nadwozie.rotation);
    for (const w of U.kola) { w.k.rotation.z -= this.v * dt / U.t.kolo; if (w.przod) w.q.rotation.y = -this.skret; } kabina.klatka(dt || 0);
    const m = performance.now() % 760 < 400; U.lewy.visible = m && (this.kier < 0 || this.awar); U.prawy.visible = m && (this.kier > 0 || this.awar); U.stop.visible = this.ham > .08; U.wst.visible = this.wsteczny; U.refl.visible = true; U.snop.visible = pogoda.noc;
  }
}
