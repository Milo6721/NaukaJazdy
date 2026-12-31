/* ============================================================
   POLICJA — wygląd zwykłego radiowozu i policjantów.
   Radiowóz to srebrna Octavia: granatowy pas, odblaskowa kreska
   i napis POLICJA są wycięte prosto w blasze (trójkąty nadwozia
   dzielą się wzdłuż liter), więc nic nie odstaje ani nie miga.
   Takie auta jeżdżą w ruchu, w pościgu i jako wsparcie.
   ============================================================ */
'use strict';
const POL_KOL = 0xd3d8dc, POL_GRANAT = 0x0c3fae, POL_ODBLASK = 0xcdf000;
/* gdzie Octavia ma belkę świetlną i błyski w atrapie i na tylnej szybie */
const BELKA_O = { y: 1.452, X: -.10, kr: .062, p: [2.335, .505, .30], t: [-1.62, 1.262, .30] };
const policja = {
  /* litery z wypukłych kawałków, w kwadracie o wysokości 1 */
  litera(z) {
    const t = .2, W = .62, c = .12, R = (a, b, d, e) => [[a, b], [d, b], [d, e], [a, e]], P = (a, b) => [[W - t, a], [W - c, a], [W, a + c], [W, b - c], [W - c, b], [W - t, b]], L = (a, b) => P(a, b).map(([x, y]) => [W - x, y]).reverse(), pel = [L(0, 1), R(t, 0, W - t, t), R(t, 1 - t, W - t, 1)];
    return { P: [R(0, 0, t, 1), R(t, 1 - t, W - t, 1), R(t, .36, W - t, .36 + t), P(.36, 1)], O: [...pel, P(0, 1)], L: [R(0, 0, t, 1), R(t, 0, W - .06, t)], I: [R(0, 0, t, 1)], C: [L(0, 1), R(t, 0, W, t), R(t, 1 - t, W, 1), R(W - t, t, W, .34), R(W - t, .66, W, 1 - t)], J: [[[W - t, 0], [W - c, 0], [W, c], [W, 1], [W - t, 1]], R(t, 0, W - t, t), [[0, c], [c, 0], [t, 0], [t, .32], [0, .32]]], A: [[[0, 0], [.21, 0], [.46, 1], [.25, 1]], [[.50, 0], [.71, 0], [.46, 1], [.25, 1]], R(.17, .2, .54, .37)] }[z];
  },
  /* napis: kawałki ustawione wokół środka (0, 0), h = wysokość, sx = rozciągnięcie */
  napis(t, h, sx) { const K = []; let x = 0; const sz = { I: .2, A: .71, L: .56 }; for (const z of t) { for (const p of this.litera(z)) K.push(p.map(([a, b]) => [(x + a) * h * sx, (b - .5) * h])); x += (sz[z] || .62) + .15; } const s = (x - .15) * h * sx / 2; return K.map(p => p.map(([a, b]) => [a - s, b])); },
  /* jeden wypukły kształt do namalowania */
  wzor(p, f, w, kol) { let pole = 0; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; pole += a * d - b * c; }); const q = pole < 0 ? [...p].reverse() : p; return { p: q, f, w, kol, u0: Math.min(...q.map(e => e[0])), u1: Math.max(...q.map(e => e[0])), v0: Math.min(...q.map(e => e[1])), v1: Math.max(...q.map(e => e[1])) }; },
  /* co i gdzie maluje się na aucie: wielokąt w rzucie (u, v), rzut punktu blachy i warunek, który bok auta */
  wzory() {
    if (this.wz) return this.wz; const W = [], dodaj = (P, f, w, kol) => { for (const p of P) W.push(this.wzor(p, f, w, kol)); };
    for (const s of [-1, 1]) { const f = (x, y) => [s * x, y], bok = (x, y, z, nx, ny, nz) => z * s > .55 && nz * s > .25, X = P => P.map(p => p.map(([a, b]) => [s * a, b]));
      /* pas z przodu jest węższy i lekko się podnosi ku tyłowi */
      dodaj(X([[[.95, .545], [2.16, .600], [2.16, .735], [.95, .800]], [[-.95, .545], [.95, .545], [.95, .800], [-.95, .815]], [[-2.20, .600], [-.95, .545], [-.95, .815], [-2.20, .900]]]), f, bok, POL_GRANAT);
      dodaj(X([[[.95, .490], [2.16, .545], [2.16, .580], [.95, .525]], [[-.95, .490], [.95, .490], [.95, .525], [-.95, .525]], [[-2.20, .545], [-.95, .490], [-.95, .525], [-2.20, .580]]]), f, bok, POL_ODBLASK);
      dodaj(this.napis('POLICJA', .165, 1.28).map(p => p.map(([a, b]) => [a + s * .10, b + .674])), f, bok, 0xf4f7f9); }
    dodaj(this.napis('POLICJA', .185, 1.18).map(p => p.map(([a, b]) => [a, b])), (x, y, z) => [-z, 1.60 - x], (x, y, z, nx, ny) => x > 1.1 && ny > .6, POL_GRANAT);
    const tyl = (x, y, z, nx) => x < -1.95 && nx < -.35; dodaj([[[-.60, .418], [.60, .418], [.60, .478], [-.60, .478]]], (x, y, z) => [z, y], tyl, POL_ODBLASK); dodaj(this.napis('POLICJA', .072, 1.4).map(p => p.map(([a, b]) => [a, b + .925])), (x, y, z) => [z, y], tyl, POL_GRANAT); return (this.wz = W);
  },
  /* dzieli wielokąt prostą: co po lewej stronie odcinka a→b, a co po prawej */
  tnij(P, f, a, b) {
    const L = [], R = [], d = P.map(q => { const [u, v] = f(q[0], q[1], q[2]); return (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]); }); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, A = P[i], B = P[j]; if (d[i] >= 0) L.push(A); if (d[i] <= 0) R.push(A); if (d[i] * d[j] < 0) { const t = d[i] / (d[i] - d[j]), C = A.map((v, k) => v + (B[k] - v) * t); L.push(C); R.push(C); } } return [L, R];
  },
  /* maluje pasy i napisy na blasze: trójkąt przecięty linią rozpada się na części w różnych kolorach */
  maluj(C, wz) {
    const W = wz || this.wzory(), p = Array.from(C.p), q = Array.from(C.q), k = Array.from(C.k), T = [], kol = new Map(); for (let i = 0; i < C.t.length; i += 3) {
      const I = [C.t[i], C.t[i + 1], C.t[i + 2]]; if (C.k[I[0]] !== 0) { T.push(...I); continue; } const V = I.map(j => [C.p[j * 3], C.p[j * 3 + 1], C.p[j * 3 + 2], C.q[j * 3], C.q[j * 3 + 1], C.q[j * 3 + 2]]), s = V[0].map((_, j) => (V[0][j] + V[1][j] + V[2][j]) / 3); let cz = null; for (const w of W) {
        if (!w.w(...s)) continue; const uv = V.map(v => w.f(v[0], v[1], v[2])); if (Math.max(uv[0][0], uv[1][0], uv[2][0]) < w.u0 || Math.min(uv[0][0], uv[1][0], uv[2][0]) > w.u1 || Math.max(uv[0][1], uv[1][1], uv[2][1]) < w.v0 || Math.min(uv[0][1], uv[1][1], uv[2][1]) > w.v1) continue;
        const nowe = []; for (const e of cz || [{ P: V, kol: 0 }]) { let P = e.P; for (let j = 0; j < w.p.length && P.length > 2; j++) { const [L, R] = this.tnij(P, w.f, w.p[j], w.p[(j + 1) % w.p.length]); if (R.length > 2) nowe.push({ P: R, kol: e.kol }); P = L; } if (P.length > 2) nowe.push({ P, kol: w.kol }); } cz = nowe; }
      if (!cz || cz.every(e => !e.kol)) { T.push(...I); continue; } for (const e of cz) { const o = k.length; for (const v of e.P) { p.push(v[0], v[1], v[2]); q.push(v[3], v[4], v[5]); k.push(0); if (e.kol) kol.set(k.length - 1, e.kol); } for (let j = 2; j < e.P.length; j++) T.push(o, o + j - 1, o + j); }
    }
    return { p, q, k, t: T, kol };
  },
  /* policjant z drogówki: odblaskowa kurtka, granatowe spodnie i biała czapka */
  czlowiek(pl) {
    const p = losujPostac({ pl: pl || (Math.random() < .7 ? 'm' : 'k'), wiek: 'dorosly', czapka: 'daszek', bezDod: true }); Object.assign(p, { gora: 'wiatr', dol: 'spodnie', but: 'botek', szalik: false, okulary: 0, krawat: false, wys: p.pl === 'k' ? .98 : 1.03 }); const K = (n, h) => { p.pal[G_[n]] = kolLin(h); }; K('gora', 0xbfe000); K('dol', 0x18223c); K('but', 0x14130f); K('pod', 0x0e0d0c); K('akc', 0xeef1f3); K('spod', 0x18223c); return new Postac(p);
  }
};
