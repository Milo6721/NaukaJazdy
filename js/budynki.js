/* ============================================================
   BUDYNKI I ZIELEŃ — każdy budynek powstaje z losowych proporcji,
   kolorów, dachów i dodatków, więc nie ma dwóch takich samych.
   Układ lokalny: x wzdłuż ulicy, z w głąb działki (front patrzy na jezdnię).
   ============================================================ */
'use strict';
class Rama {
  constructor(x, y, z, k) { this.x = x; this.y = y; this.z = z; this.c = Math.cos(k); this.s = Math.sin(k); this.k = k; }
  p(x, y, z) { return [this.x + x * this.c - z * this.s, this.y + y, this.z + x * this.s + z * this.c]; }
  n(x, y, z) { return [x * this.c - z * this.s, y, x * this.s + z * this.c]; }
  /* prostopadłościan: środek podstawy (x,y,z); uv w polach okiennych, gdy podano pw, ph */
  pudlo(mat, kol, x, y, z, w, h, d, o) {
    o = o || {}; const P = partia(mat, this.x, this.z), a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h;
    const uv = (sz, wy) => { if (!o.pw) return [0, 0, 1, 0, 1, 1, 0, 1]; const n = Math.max(1, Math.round(sz / o.pw)) / 4, m = Math.max(1, Math.round(wy / o.ph)) / 4, q = (o.przes || 0) / 4; return [q, 0, q + n, 0, q + n, m, q, m]; };
    const sc = (A, B, C, D, sz, u) => P.czworokat(this.p(...A), this.p(...B), this.p(...C), this.p(...D), kol, u || uv(sz, h));
    sc([b, y, e], [a, y, e], [a, g, e], [b, g, e], w, o.front); if (!o.tylkoFront) {
      sc([a, y, f], [b, y, f], [b, g, f], [a, g, f], w); const B = o.boki, Q = B ? partia('mur', this.x, this.z) : P, bk = (A1, B1, C1, D1) => Q.czworokat(this.p(...A1), this.p(...B1), this.p(...C1), this.p(...D1), B === undefined ? kol : B, uv(d, h)); bk([a, y, e], [a, y, f], [a, g, f], [a, g, e]); bk([b, y, f], [b, y, e], [b, g, e], [b, g, f]); }
    if (y > .9 && !o.bezGory && w * d > .5) sc([a, y, e], [b, y, e], [b, y, f], [a, y, f], w);
    if (Rama.zapis && !o.tylkoFront) Rama.zapis.push({ r: this, mat, kol, x0: a, x1: b, z0: e, z1: f, y0: y, y1: g, gora: !o.bezGory });
    if (!o.bezGory) partia(o.gora || (o.pw ? 'mur' : mat), this.x, this.z).czworokat(this.p(a, g, f), this.p(b, g, f), this.p(b, g, e), this.p(a, g, e), o.kolGory === undefined ? kol : o.kolGory);
  }
  /* dach dwuspadowy; wzdluz = kalenica równoległa do ulicy */
  dach(kol, x, y, z, w, d, h, ok, wzdluz, kolSzczytu, scianaMat) {
    const P = partia('dachowka', this.x, this.z), M = partia(scianaMat || 'mur', this.x, this.z), uv = (a, b) => [0, 0, a / 2.4, 0, a / 2.4, b / 2.4, 0, b / 2.4];
    const T = wzdluz ? (a, b, c) => this.p(x + a, y + b, z + c) : (a, b, c) => this.p(x - c, y + b, z + a);
    const W = wzdluz ? w : d, D = wzdluz ? d : w, sk = Math.hypot(D / 2 + ok, h), dy = -ok * h / (D / 2);
    P.czworokat(T(W / 2 + ok, dy, -D / 2 - ok), T(-W / 2 - ok, dy, -D / 2 - ok), T(-W / 2 - ok, h, 0), T(W / 2 + ok, h, 0), kol, uv(W, sk));
    P.czworokat(T(-W / 2 - ok, dy, D / 2 + ok), T(W / 2 + ok, dy, D / 2 + ok), T(W / 2 + ok, h, 0), T(-W / 2 - ok, h, 0), kol, uv(W, sk));
    P.czworokat(T(-W / 2 - ok, dy - .16, -D / 2 - ok), T(W / 2 + ok, dy - .16, -D / 2 - ok), T(W / 2 + ok, h - .16, 0), T(-W / 2 - ok, h - .16, 0), odcien(kol, .55), uv(W, sk));
    P.czworokat(T(W / 2 + ok, dy - .16, D / 2 + ok), T(-W / 2 - ok, dy - .16, D / 2 + ok), T(-W / 2 - ok, h - .16, 0), T(W / 2 + ok, h - .16, 0), odcien(kol, .55), uv(W, sk));
    M.trojkat(T(-W / 2, 0, -D / 2), T(-W / 2, 0, D / 2), T(-W / 2, h, 0), kolSzczytu); M.trojkat(T(W / 2, 0, D / 2), T(W / 2, 0, -D / 2), T(W / 2, h, 0), kolSzczytu);
  }
  dachKopertowy(kol, x, y, z, w, d, h, ok) {
    const P = partia('dachowka', this.x, this.z), a = w / 2 + ok, b = d / 2 + ok, r = Math.max(0, Math.abs(w - d) / 2), dl = w > d, uv = (s, t) => [0, 0, s / 2.4, 0, s / 2.4 * .7, t / 2.4, s / 2.4 * .3, t / 2.4];
    const A = this.p(x - a, y - .1, z - b), B = this.p(x + a, y - .1, z - b), C = this.p(x + a, y - .1, z + b), D = this.p(x - a, y - .1, z + b);
    const E = this.p(x - (dl ? r : 0), y + h, z - (dl ? 0 : r)), F = this.p(x + (dl ? r : 0), y + h, z + (dl ? 0 : r)), u = uv(w, d / 2);
    if (dl) { P.czworokat(B, A, E, F, kol, u); P.czworokat(D, C, F, E, kol, u); P.czworokat(A, D, E, E, kol, u); P.czworokat(C, B, F, F, kol, u); }
    else { P.czworokat(B, A, E, E, kol, u); P.czworokat(D, C, F, F, kol, u); P.czworokat(A, D, F, E, kol, u); P.czworokat(C, B, E, F, kol, u); }
    partia('mur', this.x, this.z).czworokat(A, B, C, D, odcien(kol, .5));
  }
  /* płaska naklejka na ścianie: okno lub drzwi; sc: f front, t tył, l/p boki */
  naklejka(typ, sc, u, y, w, h, W, D, kol, x0, z0) {
    const P = partia('okno', this.x, this.z), i = ELEMENTY[typ] / 4, uv = [i + .002, 0, i + .248, 0, i + .248, 1, i + .002, 1], e = .04; x0 = x0 || 0; z0 = z0 || 0;
    const m = { f: (a, b) => this.p(x0 - a, b, z0 - D / 2 - e), t: (a, b) => this.p(x0 + a, b, z0 + D / 2 + e), l: (a, b) => this.p(x0 - W / 2 - e, b, z0 + a), p: (a, b) => this.p(x0 + W / 2 + e, b, z0 - a) }[sc];
    P.czworokat(m(u - w / 2, y), m(u + w / 2, y), m(u + w / 2, y + h), m(u - w / 2, y + h), kol === undefined ? 0xffffff : kol, uv);
    if (typ[0] === 'o' && h < 2) { /* parapet i gzyms nad oknem */ const M = partia('mur', this.x, this.z), par = (y0, g, wy, dl, kl) => { const p = (a, b, c) => { const r = c / (sc === 'f' || sc === 't' ? D / 2 + e : W / 2 + e); return { f: [x0 - a, b, z0 - D / 2 - e - c], t: [x0 + a, b, z0 + D / 2 + e + c], l: [x0 - W / 2 - e - c, b, z0 + a], p: [x0 + W / 2 + e + c, b, z0 - a] }[sc]; }, a = u - dl / 2, b = u + dl / 2, q = (...r) => this.p(...p(...r)); M.czworokat(q(a, y0, wy), q(b, y0, wy), q(b, y0 + g, wy), q(a, y0 + g, wy), kl); M.czworokat(q(a, y0 + g, wy), q(b, y0 + g, wy), q(b, y0 + g, 0), q(a, y0 + g, 0), kl, undefined, [0, 1, 0]); M.czworokat(q(a, y0, 0), q(b, y0, 0), q(b, y0, wy), q(a, y0, wy), odcien(kl, .6), undefined, [0, -1, 0]); }; par(y - .07, .07, .13, w + .18, 0xd6d3cb); }
  }
  walec(mat, kol, x, y, z, r1, r2, h, n) {
    const g = new THREE.CylinderGeometry(r1, r2, h, n || 8), q = this.p(x, y + h / 2, z);
    if (mat === 'cegly') { const u = g.attributes.uv, a = Math.round((r1 + r2) * 3.14 / 4), b = h / 4; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); }
    partia(mat, this.x, this.z).siatka(g, new THREE.Matrix4().makeTranslation(...q), kol); g.dispose();
  }
}
const TYNKI = [0xe9d9b0, 0xdcb98a, 0xd99f7f, 0xc9d2b0, 0xe8c9b8, 0xb9c9cf, 0xf0e6d2, 0xcf8f73, 0xd8c27a, 0xbfb1c9, 0xa8bfa4, 0xe6b566, 0xd6d0c4, 0xc77f63, 0xb7d0d8, 0xefd9a0].map(k => stonuj(k, .24, .8));
const DACHY = [0x9a4a32, 0x8a3b28, 0x7a4632, 0xb0593b, 0x4a4d52, 0x5d3d30, 0x3f4a45, 0x6d5548, 0xa3543c].map(k => stonuj(k, .34, .95));

/* ---------- zajętość terenu ---------- */
const obrysy = [];                  // prostokąty obrócone: {x,z,k,w,d}
function osieOdd(a, b) {
  const rogi = q => { const c = Math.cos(q.k), s = Math.sin(q.k); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [q.x + i * q.w / 2 * c - j * q.d / 2 * s, q.z + i * q.w / 2 * s + j * q.d / 2 * c]); };
  const A = rogi(a), B = rogi(b);
  for (const q of [a, b]) for (const k of [q.k, q.k + Math.PI / 2]) {
    const c = Math.cos(k), s = Math.sin(k), f = t => t.map(p => p[0] * c + p[1] * s), u = f(A), v = f(B);
    if (Math.max(...u) < Math.min(...v) || Math.max(...v) < Math.min(...u)) return true;
  }
  return false;
}
function wolnaDzialka(q, odstep) {
  const c = Math.cos(q.k), s = Math.sin(q.k);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const x = q.x + i * q.w / 4 * c - j * q.d / 4 * s, z = q.z + i * q.w / 4 * s + j * q.d / 4 * c, d = najblizszaDroga(x, z, undefined, 24);
    if (d && d.odl < d.o.u.pol + (d.o.u.chodnik ? CHOD : 2) + odstep) return false;
    if (odlegloscOd(RZEKA, x, z) < RZEKA_SZER + 9 || odlegloscOd(KOLEJ, x, z) < 9) return false;
    for (const w of Object.values(wezly)) if (Math.hypot(x - w.x, z - w.z) < (w.rodzaj === 'r' ? RONDO_R + 5 : 9)) return false;
  }
  const r = Math.hypot(q.w, q.d) / 2;
  for (const o of obrysy) if (Math.hypot(o.x - q.x, o.z - q.z) < r + Math.hypot(o.w, o.d) / 2 && !osieOdd(q, o)) return false;
  return true;
}

/* ---------- szczegóły elewacji ---------- */
let _prz = 0, _wys = 0;
function ozdobKamienice(R, w, d, o) {
  _ze = 1000 + Math.abs(Math.round(R.x * 13 + R.z * 7)); const f = -d / 2, m = Math.max(1, Math.round(w / 3.1)), cw = w / m, jas = 0xf1ece0, ciem = odcien(o.kol, .88), lz = lsE();
  /* narożne pilastry albo boniowanie, gzymsy między piętrami */
  if (o.mat !== 'cegla') { if (lz < .5) for (const x of [-w / 2 + .3, w / 2 - .3]) { R.pudlo('mur', jas, x, o.hP + .1, f - .05, .5, o.H - o.hP - .3, .14, { bezGory: true }); R.pudlo('mur', jas, x, o.H - .55, f - .09, .66, .3, .22, {}); } else for (const x of [-w / 2 + .3, w / 2 - .3]) for (let y = o.hP + .2, i = 0; y < o.H - .5; y += .48, i++) R.pudlo('mur', ciem, x, y, f - .03, i % 2 ? .62 : .44, .4, .08, { tylkoFront: true, bezGory: true }); }
  for (let p = 1; p < o.pi; p++) if (p === 1 || lz > .6) R.pudlo('mur', jas, 0, o.hP + p * o.hp - .06, f - .05, w, .13, .16, {});
  for (let i = 0; i < Math.floor(w / .62); i++) R.pudlo('mur', jas, -w / 2 + .31 + i * .62, o.H - .3, f - .2, .17, .2, .3, { bezGory: true });
  /* parapety, które rzucają cień */
  for (let p = 0; p < o.pi; p++) for (let i = 0; i < m; i++) R.pudlo('mur', jas, -w / 2 + (i + .5) * cw, o.hP + p * o.hp + .165 * o.hp - .02, f - .1, cw * .54, .07, .22, {});
  /* rynna, markizy i szyldy */
  R.pudlo('metal', 0x7f8a86, w / 2 - .06, .1, f - .1, .1, o.H - .3, .1, { bezGory: true });
  for (let i = 0; i < o.n; i++) { const q = (o.sk + i * 5) % 16, x = -w / 2 + (i + .5) * w / o.n, k = parseInt(SKLEPY[q][1].slice(1), 16), l = lsE(); if (l < .42 && !przystanki.markiza(R.p(x, 0, f), w / o.n)) for (const s of [-1, 1]) markiza(R, x + s * w / o.n * .22, 2.85, f, w / o.n * .38, k); if (l > .55) { const X = x + w / o.n * .47; R.pudlo('metal', 0x222426, X, 3.35, f - .42, .04, .05, .85, {}); R.pudlo('mur', k, X, 2.62, f - .48, .09, .68, .62, {}); R.pudlo('mur', parseInt(SKLEPY[q][2].slice(1), 16), X, 2.86, f - .48, .11, .2, .42, {}); } }
  /* boczne ściany */ if (o.mat !== 'cegla') for (const b of [-1, 1]) ozdobSzczyt(partia('szczyt', R.x, R.z), (u, y) => R.p(b * (w / 2 + .015), y, -b * u), d, .1, o.H - .2, R.x * 17 + R.z * 31 + b * 5, o.hP + .2);
}
function ozdobBlok(R, w, d, o) {
  _ze = 2000 + Math.abs(Math.round(R.x * 11 + R.z * 17)); const m = Math.max(1, Math.round(w / 3.2)), cw = w / m, styl = lsE();
  for (const st of [-1, 1]) for (let i = 0; i < m; i++) { const t = (i + o.prz) % 4; if (t !== 1 && !(t === 2 && styl < .45 && (i + 1) < m && i > 0)) continue; const x = st * (st < 0 ? 1 : -1) * 0 + (st < 0 ? w / 2 - (i + .5) * cw : -w / 2 + (i + .5) * cw), z = st * (d / 2 + .62), kt = t !== 1;
    for (let p = 1; p < o.n; p++) { const y = 1 + p * o.hp; R.pudlo('mur', 0xd4d3ce, x, y - .02, z, cw - .1, .16, 1.24, {}); if (kt || styl > .75) { balustradaB(R, x, y + .14, z, st, cw - .1); } else { R.pudlo('mur', lsE() < .9 ? o.akc : 0xf2f1ec, x, y + .24, z + st * .57, cw - .1, .72, .07, {}); R.pudlo('metal', 0xb9bcbe, x, y + 1.02, z + st * .57, cw - .1, .06, .09, {}); } for (const b of [-1, 1]) R.pudlo('mur', styl > .5 ? o.baza : 0xe2e1dc, x + b * (cw / 2 - .06), y + .14, z, .09, styl > .75 ? .95 : 1.02, 1.16, {}); if (lsE() < .3) for (let q = 0; q < 3; q++) R.pudlo('mur', [0x5c7f45, 0xb9503f, 0xd9a03a, 0x4d7040][Math.floor(lsE() * 4)], x - cw * .3 + q * .5, y + .94, z + st * .66, .4, .24, .2, {}); if (lsE() < .16) R.pudlo('mur', [0xe9e6da, 0x4f6fa0, 0xb0555a, 0x7a8f5c][Math.floor(lsE() * 4)], x + lzE(-.4, .4), y + .5, z + st * .3, .9, .85, .03, {}); } R.pudlo('mur', 0xd4d3ce, x, 1 + o.n * o.hp - .02, z, cw - .1, .12, 1.24, {}); }
  /* szczyt: pas koloru, numer klatki i rząd małych okien */
  for (const b of [-1, 1]) { const k = b * (w / 2 + .02); R.pudlo('mur', o.akc, k, 1, b * d * .18, .05, o.n * o.hp, d * .26, { bezGory: true }); R.pudlo('mur', odcien(o.akc, 1.18), k, 1, b * d * .36, .06, o.n * o.hp, d * .08, { bezGory: true }); for (let p = 0; p < o.n; p++) R.naklejka('okno2', b < 0 ? 'l' : 'p', b * d * .22 * (b < 0 ? -1 : 1), 1.9 + p * o.hp, .9, 1.2, w + .04, d); }
  /* cokół, rynny, anteny i kominki na dachu */
  R.pudlo('mur', 0x77777a, 0, .92, 0, w + .12, .1, d + .12, {}); for (const x of [-w / 2 + .2, w / 2 - .2]) R.pudlo('metal', 0xc9cbcb, x, .1, -d / 2 - .07, .11, o.H, .11, { bezGory: true });
  for (let i = 0; i < 4; i++) { const x = lzE(-w * .42, w * .42), z = lzE(-d * .3, d * .3); if (i < 2) { R.pudlo('metal', 0xb7babc, x, o.H + .4, z, .05, lzE(1.6, 3), .05, {}); for (let j = 0; j < 4; j++) R.pudlo('metal', 0xb7babc, x, o.H + 1.3 + j * .22, z, .03, .03, 1.1 - j * .16, {}); } else R.pudlo('mur', 0xa9a49c, x, o.H + .3, z, .9, 1, .7, { kolGory: 0x444444 }); }
}
function balustradaB(R, x, y, z, st, w) { const n = Math.floor(w / .3); R.pudlo('metal', 0x5b6166, x, y + .86, z + st * .57, w, .06, .06, {}); R.pudlo('metal', 0x5b6166, x, y + .06, z + st * .57, w, .05, .05, {}); for (let i = 0; i <= n; i++) R.pudlo('metal', 0x5b6166, x - w / 2 + i * w / n, y + .08, z + st * .57, .03, .8, .03, { bezGory: true }); }
function ozdobDom(R, w, d, o) {
  _ze = 3000 + Math.abs(Math.round(R.x * 19 + R.z * 5)); const f = -d / 2; if (o.typ < .8) for (const s of [-1, 1]) { R.pudlo('metal', 0x5a4b42, s * (w / 2 - .12), .2, f - .09, .09, o.H - .2, .09, { bezGory: true }); }
  R.pudlo('mur', 0xe9e6dd, o.drz > 0 ? -o.drz - .85 : -o.drz + .85, 1.9, f - .1, .16, .28, .14, {}); R.pudlo('mur', 0x6f6a63, -o.drz, .44, f - .8, 1.5, .05, 1.2, {});
  /* skrzynki z kwiatami pod oknami i ławka przed domem */
  if (lsE() < .5) { const x = o.drz > 0 ? w * .3 : -w * .3; for (let i = 0; i < 6; i++) R.pudlo('mur', [0xc4434f, 0xe2a83c, 0xd9778f, 0x54793f, 0x54793f][Math.floor(lsE() * 5)], x - .5 + i * .2, .62 + lsE() * .06, f - .28, .17, .22, .2, {}); R.pudlo('mur', 0x7a5236, x, .45, f - .28, 1.3, .2, .26, {}); }
}
/* ---------- typy budynków ---------- */
function kamienica(R, w, d) {
  const pi = rndEl([2, 3, 3, 4]), hp = rndZ(3.2, 3.7), kol = rndEl(TYNKI), hP = 4.1, H = hP + pi * hp, mat = rnd() < .16 ? 'cegla' : 'kamienica', kd = rndEl(DACHY), sk = Math.floor(rnd() * 16);
  const n = Math.max(1, Math.round(w / 7.5)), kf = mat === 'cegla' ? 0xffffff : kol;
  for (let i = 0; i < n; i++) { const q = (sk + i * 5) % 16, u = (q % 4) / 4, v = 1 - ((q >> 2) + 1) / 4; R.pudlo('parter', 0xffffff, -w / 2 + (i + .5) * w / n, -.5, 0, w / n, hP + .5, d, { front: [u, v, u + .25, v, u + .25, v + .25, u, v + .25], bezGory: true, tylkoFront: true }); }
  R.pudlo('mur', odcien(kol, .82), 0, -.5, .06, w, hP + .5, d - .1, { bezGory: true });
  R.pudlo(mat, kf, 0, hP, 0, w, pi * hp, d, { pw: 3.1, ph: hp, przes: Math.floor(rnd() * 4), bezGory: true, boki: mat === 'cegla' ? 0x8f4b39 : odcien(kol, .9) }); ozdobKamienice(R, w, d, { n, hP, H, pi, hp, sk, kol, mat });
  R.pudlo('mur', 0xf3eee2, 0, hP - .18, 0, w + .2, .3, d + .35, {}); R.pudlo('mur', 0xf3eee2, 0, H - .1, 0, w + .15, .42, d + .7, {});
  if (rnd() < .4) { const ww = rndZ(2.8, 3.6), x = rndEl([-1, 0, 1]) * (w / 2 - ww / 2 - .8) * .8, hh = hp * Math.max(1, pi - 1); R.pudlo(mat, kf, x, hP + hp * .02, -d / 2 - .55, ww, hh, 1.2, { pw: 3.1, ph: hp }); R.dachKopertowy(kd, x, hP + hh, -d / 2 - .5, ww, 1.3, 1.1, .15); }
  else if (rnd() < .6) for (let p = 1; p < pi; p++) { const x = rndEl([-1, 1]) * w / 4; const m = Math.max(1, Math.round(w / 3.1)), cw = w / m, X = -w / 2 + (Math.round((x + w / 2) / cw - .5) + .5) * cw, y = hP + p * hp + .1; R.pudlo('mur', 0xcfcabd, X, y, -d / 2 - .5, 2.5, .14, 1, {}); for (const z of [-.95, .95]) R.pudlo('mur', 0xe4dfd2, X + z, y - .38, -d / 2 - .3, .16, .38, .56, {}); balustrada(R, 0x2a2c2f, X, y + .14, -d / 2 - .97, 2.44, .95, .96); }
  const dh = rndZ(2.6, 4.6), typ = rnd();
  if (typ < .22) { R.pudlo('mur', odcien(kol, .92), 0, H, 0, w, .9, d, { kolGory: 0x8b8a86 }); R.pudlo('mur', 0x77787a, rndZ(-w / 4, w / 4), H + .9, 0, 2.6, 1.8, 2.6, {}); }
  else { const wz = typ < .8; R.dach(kd, 0, H + .3, 0, w, d, wz ? dh : dh * 1.25, .35, wz, mat === 'cegla' ? 0xa85a44 : kol);
    if (wz) { const m = Math.floor(rndZ(0, w / 3.6)); for (let i = 0; i < m; i++) { const x = -w / 2 + (i + 1) * w / (m + 1); R.pudlo('mur', 0xefeae0, x, H + .5, -d / 4 - .6, 1.5, 1.5, 1.8, {}); R.naklejka('okno2', 'f', 0, H + .75, 1, 1.05, 1.5, 1.8, undefined, x, -d / 4 - .6); R.dach(kd, x, H + 2, -d / 4 - .3, 1.6, 2.4, .7, .12, false, 0xefeae0); } } }
  _wys = H; for (let i = 0; i < 1 + rnd() * 2; i++) R.pudlo('mur', 0x9c5a45, rndZ(-w / 3, w / 3), H + dh * .35, d * .22, .8, dh * .75 + 1, .7, { kolGory: 0x333333 });
  if (rnd() < .1) { R.pudlo(mat, kf, w / 2 - 1.8, hP, -d / 2 + 1.3, 3.6, pi * hp + 2.4, 3.4, { pw: 3.1, ph: hp }); R.dachKopertowy(kd, w / 2 - 1.8, H + 2.4, -d / 2 + 1.3, 3.6, 3.4, 4.4, .25); }
}
function blok(R, w, d) {
  const n = rndEl([4, 5, 5, 6, 8, 10]), hp = 2.8, H = n * hp + 1, baza = rndEl([0xf1ede2, 0xe7e9ea, 0xf3e7cc, 0xe4ead9, 0xe9ddd6]), akc = rndEl([0xd9843b, 0x5f8f5a, 0x4f7ea6, 0xc4523c, 0xd6b13e, 0x7c6aa6, 0x3f8f93]);
  R.pudlo('mur', 0x8d8f91, 0, -.6, 0, w, 1.6, d, { bezGory: true }); R.pudlo('blok', baza, 0, 1, 0, w, n * hp, d, { pw: 3.2, ph: hp, kolGory: 0x86888a, przes: _prz = Math.floor(rnd() * 4), boki: baza });
  const pas = Math.floor(rndZ(1, 3.9)), wz = rnd();
  if (wz < .5) for (let i = 0; i < pas; i++) R.pudlo('mur', akc, -w / 2 + (i + .5) * w / pas, 1, 0, 1.1, n * hp + .02, d + .1, {});
  else for (let p = 0; p < n; p += 2) R.pudlo('mur', akc, 0, 1 + p * hp + 2.3, 0, w + .06, .5, d + .06, { bezGory: true });
  const kb = Math.max(2, Math.round(w / 9)); for (let i = 0; i < kb; i++) { rndZ(-.8, .8); for (let p = 1; p < n; p++) rnd(); } ozdobBlok(R, w, d, { n, hp, H, akc, baza, prz: _prz, wz });
  for (let i = 0; i < Math.max(1, Math.round(w / 15)); i++) { const x = -w / 2 + (i + .5) * 15; if (x > w / 2 - 2) break; R.pudlo('mur', odcien(akc, .9), x, -.3, d / 2 + .7, 3, 3, 1.5, {}); R.naklejka('drzwi', 't', x, .15, 1.5, 2.25, 3, d + 2.9, 0xb9c4cc); R.pudlo('mur', 0xe6e4de, x, 2.7, d / 2 + 1.6, 3.4, .16, 1.9, {}); R.pudlo('mur', 0x77797b, x, H, 0, 3.2, 1.7, 3.4, {}); }
  R.pudlo('mur', odcien(baza, .8), 0, H - .02, 0, w + .1, .5, d + .1, { kolGory: 0x86888a });
}
const DOM_SCIANY = [0xf4efe2, 0xf1ead2, 0xe9dcc0, 0xffffff, 0xe3e6e2, 0xf0d9b5, 0xd9e0d0, 0xf2e2da, 0xdfe6ec, 0xc9b79a];
function domek(R, w, d) {
  const pi = rnd() < .45 ? 2 : 1, hp = 2.9, k0 = rndEl(DOM_SCIANY), kd = rndEl(DACHY), H = pi * hp + .5, typ = rnd(), dr = rnd() < .14, sc = dr ? 0x7c6049 : k0, okn = dr ? 'okno1' : 'okno2';
  R.pudlo('mur', 0x8b8781, 0, -1.6, 0, w + .1, 2.1, d + .1, {}); R.pudlo('mur', sc, 0, .5, 0, w, pi * hp, d, {});
  if (dr) for (let y = .8; y < H; y += .45) R.pudlo('mur', 0x634a38, 0, y, 0, w + .05, .06, d + .05, { bezGory: true });
  else if (rnd() < .4) R.pudlo('mur', rndEl([0xb98d5c, 0x9a9a98, 0xa5654a]), rndEl([-1, 1]) * (w / 4 + .025), .5, 0, w / 2, rndEl([hp, pi * hp]) - .02, d + .05, { bezGory: true });
  const drz = rndZ(-.3, .3) * w; R.naklejka('drzwi', 'f', drz, .5, 1.1, 2.15, w, d, rndEl([0xffffff, 0xcfe0d2, 0xd8c3b0, 0x9fb4c8])); R.pudlo('mur', 0xa9a5a0, -drz, -.4, -d / 2 - .8, 1.9, .9, 1.6, {});
  for (let p = 0; p < pi; p++) for (const [s, W] of [['f', w], ['t', w], ['l', d], ['p', d]]) { const m = Math.max(1, Math.floor(W / rndZ(2.9, 4.2))); for (let i = 0; i < m; i++) { const u = -W / 2 + (i + .5) * W / m; if (s === 'f' && !p && Math.abs(u - drz) < 1.5) continue; R.naklejka(okn, s, u, 1.35 + p * hp, rndEl([1, 1.3, 1.7]), 1.35, w, d); } }
  const h = typ < .8 ? rndZ(.36, .56) * Math.min(w, d) : 0;
  if (typ < .5) { const wz = rnd() < .55; R.dach(kd, 0, H, 0, w, d, h, .55, wz, sc); R.naklejka(okn, wz ? 'l' : 'f', 0, H + .4, .9, .95, w, d); }
  else if (typ < .8) R.dachKopertowy(kd, 0, H, 0, w, d, h * .8, .6);
  else { R.pudlo('mur', 0x55585c, 0, H, 0, w + .5, .35, d + .5, {}); if (rnd() < .6) { const w2 = w * .55; R.pudlo('mur', rndEl([0xb98d5c, 0xd8d8d4, 0x7c8084]), -w / 2 + w2 / 2 + .2, H + .3, 0, w2, 2.7, d * .8, { kolGory: 0x55585c }); R.naklejka('okno2', 'f', 0, H + .95, 2, 1.4, w2, d * .8, undefined, -w / 2 + w2 / 2 + .2, 0); } }
  if (h) { const kk = rndEl([0x9c5a45, 0xd9d5ca]); R.pudlo('mur', kk, w * .2, H + h * .3, d * .12, .7, h * .9 + .6, .6, { kolGory: 0x333333 }); R.pudlo('mur', 0x8f8c86, w * .2, H + h * 1.2 + .6, d * .12, .86, .1, .76, {}); } ozdobDom(R, w, d, { H, drz, typ, sc });
  if (rnd() < .5) { const x = rndEl([-1, 1]) * (w / 2 + 1.75); R.pudlo('mur', odcien(sc, .96), x, -1.2, .6, 3.4, 3.9, 6, { kolGory: 0x66696c }); R.naklejka('garaz', 'f', 0, .05, 2.7, 2.2, 3.4, 6, rndEl([0xffffff, 0xa9764a, 0x8a8d90]), x, .6); }
  if (rnd() < .4) { R.pudlo('mur', kd, -drz, 2.85, -d / 2 - 1, 2.6, .16, 2, {}); for (const e of [-1.1, 1.1]) R.walec('mur', 0xf6f4ee, -drz + e, .3, -d / 2 - 1.8, .09, .09, 2.6, 6); }
}
function hala(R, w, d) {
  const h = rndZ(6, 9), k = rndEl([0xb9c2c8, 0xd8d5cb, 0x8fa3ad, 0xc9b28f]), a = rndEl([0x2f6aa0, 0xc4442f, 0x3d8056, 0xe0962c]);
  R.pudlo('mur', k, 0, -.6, 0, w, h + .6, d, { kolGory: 0x8d9296 }); R.pudlo('mur', a, 0, h - 1.1, 0, w + .1, .8, d + .1, { bezGory: true });
  for (let i = 0; i < Math.floor(w / 7); i++) R.naklejka('garaz', 'f', -w / 2 + 4 + i * 7, 0, 4, 4, w, d, i % 2 ? 0xffffff : 0xbfc7cc);
  if (rnd() < .5) R.dach(0x7f868b, 0, h, 0, w, d, 1.8, .3, true, k); for (let i = 0; i < Math.floor(w / 1.1); i++) R.pudlo('mur', odcien(k, .93), -w / 2 + .55 + i * 1.1, .1, 0, .12, h - 1.3, d + .07, { bezGory: true }); for (const x of [-w / 3, 0, w / 3]) { R.pudlo('metal', 0x9aa0a4, x, h, d * .2, 1.6, 1, 1.4, {}); } R.pudlo('biuro', 0xffffff, w / 2 - 4, 0, -d / 2 - 1.6, 8, 5.8, 3.4, { pw: 3.6, ph: 2.9, kolGory: 0x8d9296 });
}
function biurowiec(R, w, d) { const n = rndEl([4, 5, 7, 9]), h = n * 3.4; R.pudlo('biuro', rndEl([0xffffff, 0xd9ecf2, 0xf1e6cf]), 0, 0, 0, w, h, d, { pw: 3.6, ph: 3.4, kolGory: 0x8b8f92 }); R.pudlo('mur', 0xe4e4e0, 0, h, 0, w + .3, .7, d + .3, { kolGory: 0x8b8f92 }); R.pudlo('mur', 0xb9bcbe, 0, -.6, 0, w + .6, .9, d + .6, {}); R.pudlo('mur', 0x9b9fa2, w * .15, h + .7, 0, w * .4, 2, d * .5, {}); R.pudlo('mur', 0x3c4146, 0, 3.2, -d / 2 - 1.2, 5, .25, 2.6, {}); }
function szpital(R, w, d) {
  R.pudlo('blok', 0xfbfbf8, 0, 1, 0, w, 16.8, d, { pw: 3.2, ph: 2.8, kolGory: 0x9a9da0 }); R.pudlo('mur', 0xb9bcbe, 0, -.6, 0, w, 1.6, d, { bezGory: true });
  R.pudlo('biuro', 0xffffff, 0, 0, -d / 2 - 3, w * .5, 4.4, 6, { pw: 3.6, ph: 4.4, kolGory: 0xdedede }); R.pudlo('mur', 0x0f63a8, 0, 4.4, -d / 2 - 3, w * .5 + .3, .8, 6.3, {});
  R.pudlo('mur', 0xffffff, w * .3, 12, -d / 2 - .15, 4.6, 4.6, .3, {}); R.pudlo('mur', 0xd40000, w * .3, 12.6, -d / 2 - .34, 1.1, 3.4, .1, {}); R.pudlo('mur', 0xd40000, w * .3, 13.75, -d / 2 - .34, 3.4, 1.1, .1, {});
}
function szkola(R, w, d) { R.pudlo('cegla', 0xffffff, 0, .4, 0, w, 7.2, d, { pw: 3.4, ph: 3.6 }); R.pudlo('mur', 0x8b8781, 0, -.6, 0, w + .2, 1, d + .2, {}); R.dachKopertowy(0x7a4632, 0, 7.6, 0, w, d, 3.6, .6); R.pudlo('cegla', 0xf3e6d8, 0, .4, -d / 2 - 1.2, 7, 9, 3, { pw: 3.4, ph: 4.5 }); R.dach(0x7a4632, 0, 9.4, -d / 2 - 1.2, 7, 3, 1.8, .3, false, 0xc98a6d); R.pudlo('mur', 0x4d4f52, w / 2 + 11, -.2, 2, 18, .25, d, { kolGory: 0xb5624a }); }
function kosciol(R) { const k = 0xf0e7d2, d = 0x8a3b28; R.pudlo('mur', k, 0, -.6, 6, 11, 9.6, 22, {}); R.dach(d, 0, 9, 6, 11, 22, 6.5, .4, false, k); for (const s of ['l', 'p']) for (let i = -3; i <= 3; i++) R.naklejka('okno1', s, i * 2.8, 3, 1.1, 4, 11, 22, 0xffe9b0, 0, 6); R.pudlo('mur', k, 0, -.6, -6.5, 5.4, 19, 5.4, {}); R.dachKopertowy(d, 0, 18.4, -6.5, 5.4, 5.4, 9, .3); R.naklejka('drzwi', 'f', 0, 0, 2.2, 3.6, 5.4, 5.4, 0xffffff, 0, -6.5); R.naklejka('okno2', 'f', 0, 12, 1.4, 2.4, 5.4, 5.4, 0xffffff, 0, -6.5); R.pudlo('metal', 0xd8b04a, 0, 27, -6.5, .16, 2, .16, {}); R.pudlo('metal', 0xd8b04a, 0, 28.1, -6.5, 1, .16, .16, {}); }
function stacja(R) {
  R.pudlo('mur', 0x6b6e71, 0, -.3, 0, 30, .34, 22, {}); R.pudlo('mur', 0xf4f4f0, 0, 4.6, -2, 17, .9, 9, {}); R.pudlo('mur', 0xd8232a, 0, 4.75, -2, 17.1, .45, 9.1, { bezGory: true });
  for (const x of [-6.5, 6.5]) { R.walec('metal', 0xe6e6e2, x, 0, -2, .22, .22, 4.6); for (const z of [-3.6, -.4]) { R.pudlo('mur', 0xf4f4f0, x, 0, z, .8, 1.7, 1, {}); R.pudlo('mur', 0x1f7a3d, x, 1.05, z, .84, .4, 1.04, {}); } }
  R.pudlo('biuro', 0xffffff, 0, 0, 7.5, 14, 3.8, 6, { pw: 3.6, ph: 3.8, kolGory: 0x8b8f92 }); R.pudlo('mur', 0xd8232a, 0, 3.3, 7.5, 14.2, .6, 6.2, { bezGory: true }); R.pudlo('mur', 0x1f3f7a, -14, 0, -9.4, 2, 6.2, .5, {}); R.pudlo('mur', 0xffffff, -14, 3.2, -9.7, 1.6, 2.4, .1, {});
}
