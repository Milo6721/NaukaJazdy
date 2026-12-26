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
      sc([a, y, f], [b, y, f], [b, g, f], [a, g, f], w); sc([a, y, e], [a, y, f], [a, g, f], [a, g, e], d); sc([b, y, f], [b, y, e], [b, g, e], [b, g, f], d); }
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
  }
  walec(mat, kol, x, y, z, r1, r2, h, n) {
    const g = new THREE.CylinderGeometry(r1, r2, h, n || 8), q = this.p(x, y + h / 2, z);
    partia(mat, this.x, this.z).siatka(g, new THREE.Matrix4().makeTranslation(...q), kol); g.dispose();
  }
}
const TYNKI = [0xe9d9b0, 0xdcb98a, 0xd99f7f, 0xc9d2b0, 0xe8c9b8, 0xb9c9cf, 0xf0e6d2, 0xcf8f73, 0xd8c27a, 0xbfb1c9, 0xa8bfa4, 0xe6b566, 0xd6d0c4, 0xc77f63, 0xb7d0d8, 0xefd9a0];
const DACHY = [0x9a4a32, 0x8a3b28, 0x7a4632, 0xb0593b, 0x4a4d52, 0x5d3d30, 0x3f4a45, 0x6d5548, 0xa3543c];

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

/* ---------- typy budynków ---------- */
function kamienica(R, w, d) {
  const pi = rndEl([2, 3, 3, 4]), hp = rndZ(3.2, 3.7), kol = rndEl(TYNKI), hP = 4.1, H = hP + pi * hp, mat = rnd() < .16 ? 'cegla' : 'kamienica', kd = rndEl(DACHY), sk = Math.floor(rnd() * 16);
  const n = Math.max(1, Math.round(w / 7.5)), kf = mat === 'cegla' ? 0xffffff : kol;
  for (let i = 0; i < n; i++) { const q = (sk + i * 5) % 16, u = (q % 4) / 4, v = 1 - ((q >> 2) + 1) / 4; R.pudlo('parter', 0xffffff, -w / 2 + (i + .5) * w / n, -.5, 0, w / n, hP + .5, d, { front: [u, v, u + .25, v, u + .25, v + .25, u, v + .25], bezGory: true, tylkoFront: true }); }
  R.pudlo('mur', odcien(kol, .82), 0, -.5, .06, w, hP + .5, d - .1, { bezGory: true });
  R.pudlo(mat, kf, 0, hP, 0, w, pi * hp, d, { pw: 3.1, ph: hp, przes: Math.floor(rnd() * 4), bezGory: true });
  R.pudlo('mur', 0xf3eee2, 0, hP - .18, 0, w + .2, .3, d + .35, {}); R.pudlo('mur', 0xf3eee2, 0, H - .1, 0, w + .15, .42, d + .7, {});
  if (rnd() < .4) { const ww = rndZ(2.8, 3.6), x = rndEl([-1, 0, 1]) * (w / 2 - ww / 2 - .8) * .8, hh = hp * Math.max(1, pi - 1); R.pudlo(mat, kf, x, hP + hp * .02, -d / 2 - .55, ww, hh, 1.2, { pw: 3.1, ph: hp }); R.dachKopertowy(kd, x, hP + hh, -d / 2 - .5, ww, 1.3, 1.1, .15); }
  else if (rnd() < .6) for (let p = 1; p < pi; p++) { const x = rndEl([-1, 1]) * w / 4; R.pudlo('mur', 0xcfcabd, x, hP + p * hp, -d / 2 - .5, 2.6, .16, 1, {}); R.pudlo('metal', 0x2c2f33, x, hP + p * hp + .16, -d / 2 - .97, 2.6, .85, .05, {}); }
  const dh = rndZ(2.6, 4.6), typ = rnd();
  if (typ < .22) { R.pudlo('mur', odcien(kol, .92), 0, H, 0, w, .9, d, { kolGory: 0x8b8a86 }); R.pudlo('mur', 0x77787a, rndZ(-w / 4, w / 4), H + .9, 0, 2.6, 1.8, 2.6, {}); }
  else { const wz = typ < .8; R.dach(kd, 0, H + .3, 0, w, d, wz ? dh : dh * 1.25, .35, wz, mat === 'cegla' ? 0xa85a44 : kol);
    if (wz) { const m = Math.floor(rndZ(0, w / 3.6)); for (let i = 0; i < m; i++) { const x = -w / 2 + (i + 1) * w / (m + 1); R.pudlo('mur', 0xefeae0, x, H + .5, -d / 4 - .6, 1.5, 1.5, 1.8, {}); R.naklejka('okno2', 'f', 0, H + .75, 1, 1.05, 1.5, 1.8, undefined, x, -d / 4 - .6); R.dach(kd, x, H + 2, -d / 4 - .3, 1.6, 2.4, .7, .12, false, 0xefeae0); } } }
  for (let i = 0; i < 1 + rnd() * 2; i++) R.pudlo('mur', 0x9c5a45, rndZ(-w / 3, w / 3), H + dh * .35, d * .22, .8, dh * .75 + 1, .7, { kolGory: 0x333333 });
  if (rnd() < .1) { R.pudlo(mat, kf, w / 2 - 1.8, hP, -d / 2 + 1.3, 3.6, pi * hp + 2.4, 3.4, { pw: 3.1, ph: hp }); R.dachKopertowy(kd, w / 2 - 1.8, H + 2.4, -d / 2 + 1.3, 3.6, 3.4, 4.4, .25); }
}
function blok(R, w, d) {
  const n = rndEl([4, 5, 5, 6, 8, 10]), hp = 2.8, H = n * hp + 1, baza = rndEl([0xf1ede2, 0xe7e9ea, 0xf3e7cc, 0xe4ead9, 0xe9ddd6]), akc = rndEl([0xd9843b, 0x5f8f5a, 0x4f7ea6, 0xc4523c, 0xd6b13e, 0x7c6aa6, 0x3f8f93]);
  R.pudlo('mur', 0x8d8f91, 0, -.6, 0, w, 1.6, d, { bezGory: true }); R.pudlo('blok', baza, 0, 1, 0, w, n * hp, d, { pw: 3.2, ph: hp, kolGory: 0x86888a, przes: Math.floor(rnd() * 4) });
  const pas = Math.floor(rndZ(1, 3.9)), wz = rnd();
  if (wz < .5) for (let i = 0; i < pas; i++) R.pudlo('mur', akc, -w / 2 + (i + .5) * w / pas, 1, 0, 1.1, n * hp + .02, d + .1, {});
  else for (let p = 0; p < n; p += 2) R.pudlo('mur', akc, 0, 1 + p * hp + 2.3, 0, w + .06, .5, d + .06, { bezGory: true });
  const kb = Math.max(2, Math.round(w / 9)); for (let i = 0; i < kb; i++) { const x = -w / 2 + (i + .5) * w / kb + rndZ(-.8, .8); for (let p = 1; p < n; p++) { R.pudlo('mur', 0xd9d9d5, x, 1 + p * hp, -d / 2 - .6, 3, .15, 1.2, {}); R.pudlo('mur', rnd() < .8 ? akc : 0xffffff, x, 1 + p * hp + .15, -d / 2 - 1.17, 3, .9, .06, {}); } }
  for (let i = 0; i < Math.max(1, Math.round(w / 15)); i++) { const x = -w / 2 + (i + .5) * 15; if (x > w / 2 - 2) break; R.pudlo('mur', odcien(akc, .9), x, -.3, d / 2 + .7, 3, 3, 1.5, {}); R.pudlo('mur', 0x77797b, x, H, 0, 3.2, 1.7, 3.4, {}); }
  R.pudlo('mur', odcien(baza, .8), 0, H - .02, 0, w + .1, .5, d + .1, { kolGory: 0x86888a });
}
const DOM_SCIANY = [0xf4efe2, 0xf1ead2, 0xe9dcc0, 0xffffff, 0xe3e6e2, 0xf0d9b5, 0xd9e0d0, 0xf2e2da, 0xdfe6ec, 0xc9b79a];
function domek(R, w, d) {
  const pi = rnd() < .45 ? 2 : 1, hp = 2.9, k0 = rndEl(DOM_SCIANY), kd = rndEl(DACHY), H = pi * hp + .5, typ = rnd(), dr = rnd() < .14, sc = dr ? 0x8a5a36 : k0, okn = dr ? 'okno1' : 'okno2';
  R.pudlo('mur', 0x8b8781, 0, -1.6, 0, w + .1, 2.1, d + .1, {}); R.pudlo('mur', sc, 0, .5, 0, w, pi * hp, d, {});
  if (dr) for (let y = .8; y < H; y += .45) R.pudlo('mur', 0x6f4527, 0, y, 0, w + .05, .06, d + .05, { bezGory: true });
  else if (rnd() < .4) R.pudlo('mur', rndEl([0xb98d5c, 0x9a9a98, 0xa5654a]), rndEl([-1, 1]) * (w / 4 + .025), .5, 0, w / 2, rndEl([hp, pi * hp]) - .02, d + .05, { bezGory: true });
  const drz = rndZ(-.3, .3) * w; R.naklejka('drzwi', 'f', drz, .5, 1.1, 2.15, w, d, rndEl([0xffffff, 0xcfe0d2, 0xd8c3b0, 0x9fb4c8])); R.pudlo('mur', 0xa9a5a0, -drz, -.4, -d / 2 - .8, 1.9, .9, 1.6, {});
  for (let p = 0; p < pi; p++) for (const [s, W] of [['f', w], ['t', w], ['l', d], ['p', d]]) { const m = Math.max(1, Math.floor(W / rndZ(2.9, 4.2))); for (let i = 0; i < m; i++) { const u = -W / 2 + (i + .5) * W / m; if (s === 'f' && !p && Math.abs(u - drz) < 1.5) continue; R.naklejka(okn, s, u, 1.35 + p * hp, rndEl([1, 1.3, 1.7]), 1.35, w, d); } }
  const h = typ < .8 ? rndZ(.36, .56) * Math.min(w, d) : 0;
  if (typ < .5) { const wz = rnd() < .55; R.dach(kd, 0, H, 0, w, d, h, .55, wz, sc); R.naklejka(okn, wz ? 'l' : 'f', 0, H + .4, .9, .95, w, d); }
  else if (typ < .8) R.dachKopertowy(kd, 0, H, 0, w, d, h * .8, .6);
  else { R.pudlo('mur', 0x55585c, 0, H, 0, w + .5, .35, d + .5, {}); if (rnd() < .6) { const w2 = w * .55; R.pudlo('mur', rndEl([0xb98d5c, 0xd8d8d4, 0x7c8084]), -w / 2 + w2 / 2 + .2, H + .3, 0, w2, 2.7, d * .8, { kolGory: 0x55585c }); R.naklejka('okno2', 'f', 0, H + .95, 2, 1.4, w2, d * .8, undefined, -w / 2 + w2 / 2 + .2, 0); } }
  if (h) R.pudlo('mur', rndEl([0x9c5a45, 0xd9d5ca]), w * .2, H + h * .3, d * .12, .7, h * .9 + .6, .6, { kolGory: 0x333333 });
  if (rnd() < .5) { const x = rndEl([-1, 1]) * (w / 2 + 1.75); R.pudlo('mur', odcien(sc, .96), x, -1.2, .6, 3.4, 3.9, 6, { kolGory: 0x66696c }); R.naklejka('garaz', 'f', 0, .05, 2.7, 2.2, 3.4, 6, rndEl([0xffffff, 0xa9764a, 0x8a8d90]), x, .6); }
  if (rnd() < .4) { R.pudlo('mur', kd, -drz, 2.85, -d / 2 - 1, 2.6, .16, 2, {}); for (const e of [-1.1, 1.1]) R.walec('mur', 0xf6f4ee, -drz + e, .3, -d / 2 - 1.8, .09, .09, 2.6, 6); }
}
function hala(R, w, d) {
  const h = rndZ(6, 9), k = rndEl([0xb9c2c8, 0xd8d5cb, 0x8fa3ad, 0xc9b28f]), a = rndEl([0x2f6aa0, 0xc4442f, 0x3d8056, 0xe0962c]);
  R.pudlo('mur', k, 0, -.6, 0, w, h + .6, d, { kolGory: 0x8d9296 }); R.pudlo('mur', a, 0, h - 1.1, 0, w + .1, .8, d + .1, { bezGory: true });
  for (let i = 0; i < Math.floor(w / 7); i++) R.naklejka('garaz', 'f', -w / 2 + 4 + i * 7, 0, 4, 4, w, d, i % 2 ? 0xffffff : 0xbfc7cc);
  if (rnd() < .5) R.dach(0x7f868b, 0, h, 0, w, d, 1.8, .3, true, k); R.pudlo('biuro', 0xffffff, w / 2 - 4, 0, -d / 2 - 1.6, 8, 5.8, 3.4, { pw: 3.6, ph: 2.9, kolGory: 0x8d9296 });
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

/* ---------- drzewa ---------- */
const DRZEWA = {}; const sadzonki = {};
/* atlas: liście lipy | liście brzozy / gałązka świerku | kora (ciemna i brzozowa) */
function texLisci() {
  const N = 1024, H = N / 2, c = plotno(N), g = c.getContext('2d'); g.clearRect(0, 0, N, N); const sz = v => `rgb(${v | 0},${v | 0},${v | 0})`;
  const lisc = (x, y, r, k, w, v) => { g.save(); g.translate(x, y); g.rotate(k); g.fillStyle = sz(v); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * .2, -r * w, r, 0); g.quadraticCurveTo(-r * .2, r * w, -r, 0); g.fill(); g.strokeStyle = sz(v * .72); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r * .8, 0); g.stroke(); g.restore(); };
  [[0, 17, .95, 760], [H, 11, .85, 1050]].forEach(([ox, r, w, n]) => { for (let i = 0; i < 26; i++) { const k = rnd() * TAU; g.strokeStyle = 'rgb(96,84,70)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox + H / 2, H / 2); g.lineTo(ox + H / 2 + Math.cos(k) * 190, H / 2 + Math.sin(k) * 190); g.stroke(); }
    for (let i = 0; i < n; i++) { const k = rnd() * TAU, f = 1 + .16 * Math.sin(k * 5 + ox) + .1 * Math.sin(k * 11), d = Math.sqrt(rnd()) * 196 * f, x = ox + H / 2 + Math.cos(k) * d, y = H / 2 + Math.sin(k) * d; lisc(x, y, r * rndZ(.75, 1.25), rnd() * TAU, w, 120 + 125 * (i / n) * rndZ(.7, 1)); } });
  /* gałąź świerku: oś i pęki igieł zwężające się ku końcowi */
  for (let i = 0; i < 24; i++) { const t = i / 24, x = 14 + t * 480, dl = (1 - t) * 205 + 26; for (const z of [-1, 1]) { const ex = x + dl * .55, ey = H * 1.5 + z * dl; g.strokeStyle = 'rgb(88,74,60)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, H * 1.5); g.lineTo(ex, ey); g.stroke(); const m = Math.ceil(dl / 9); for (let j = 0; j < m; j++) { const q = j / m, px = lerp(x, ex, q), py = lerp(H * 1.5, ey, q); for (const a of [-.55, .55, 0]) { const kk = Math.atan2(ey - H * 1.5, ex - x) + a + rndZ(-.2, .2), l = rndZ(14, 24); g.strokeStyle = sz(125 + 120 * rnd()); g.lineWidth = 2.4; g.beginPath(); g.moveTo(px, py); g.lineTo(kl(px + Math.cos(kk) * l, 2, H - 3), kl(py + Math.sin(kk) * l, H + 3, N - 3)); g.stroke(); } } } }
  /* kora */
  for (let x = 0; x < 256; x += 4) for (let y = 0; y < H; y += 16) { const v = 150 + 60 * Math.sin(x * .19 + Math.sin(y * .03) * 2.2) + rndZ(-42, 42); g.fillStyle = sz(v); g.fillRect(H + x, H + y, 5, 18); } g.fillStyle = 'rgb(232,232,228)'; g.fillRect(H + 256, H, 256, H); for (let i = 0; i < 90; i++) { g.fillStyle = sz(rndZ(38, 120)); g.fillRect(H + 256 + rnd() * 230, H + rnd() * H, rndZ(10, 70), rndZ(3, 11)); }
  /* kolor pod przezroczystością — bez jasnych obwódek przy zmniejszaniu */
  const t = tekstura(c, false); t.premultiplyAlpha = false; const d = g.getImageData(0, 0, N, N); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 150; d.data[i + 3] = 1; } g.putImageData(d, 0, 0); return t;
}
const UVD = { lisc: [.01, .51, .49, .99], drobny: [.51, .51, .99, .99], igly: [.005, .01, .495, .49], kora: [.51, .01, .74, .49], brzoza: [.76, .01, .99, .49], srodek: [.2, .7, .3, .8] };
function przygotujDrzewa() {
  for (const bl of [1, 0]) {
    const W = bl ? 1 : 0; let P;
    const uv = (q, a, b) => [lerp(q[0], q[2], a), lerp(q[1], q[3], b)];
    /* pień i konary: stożek z korą między dwoma punktami */
    const pien = (A, B, r0, r1, kol, q, n) => { const d = B.map((v, i) => v - A[i]), l = Math.hypot(...d), k = Math.atan2(d[2], d[0]), e = Math.acos(d[1] / l), u = [Math.cos(k) * Math.cos(e), -Math.sin(e), Math.sin(k) * Math.cos(e)], w = [-Math.sin(k), 0, Math.cos(k)]; for (let i = 0; i < n; i++) { const f = (a, C, r) => C.map((v, j) => v + (u[j] * Math.cos(a) + w[j] * Math.sin(a)) * r), a0 = i / n * TAU, a1 = (i + 1) / n * TAU, m = f((a0 + a1) / 2, [0, 0, 0], 1); P.czworokat(f(a1, A, r0), f(a0, A, r0), f(a0, B, r1), f(a1, B, r1), kol, [...uv(q, (i + 1) / n, 0), ...uv(q, i / n, 0), ...uv(q, i / n, 1), ...uv(q, (i + 1) / n, 1)], m); } };
    /* pęk liści: płaszczyzny rozrzucone po powierzchni kuli, światło liczone jak dla całej korony */
    const pek = (x, y, z, r, kol, q, n, sr, sp) => { sp = sp || 1; if (!bl) n = Math.ceil(n / 3.4); const R = r * (bl ? .78 : 1.12); for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, k = i * 2.39996 + rndZ(-.3, .3), s = Math.sqrt(1 - h * h), v = [Math.cos(k) * s, h * sp, Math.sin(k) * s], c = [x + v[0] * r * .62, y + v[1] * r * .62, z + v[2] * r * .62], t = [v[0] + rndZ(-.75, .75), v[1] + rndZ(-.6, .75), v[2] + rndZ(-.75, .75)], tl = Math.hypot(...t) || 1, N = t.map(e => e / tl); let a = [-N[2], 0, N[0]]; const al = Math.hypot(...a) || 1; a = a.map(e => e / al); const b = [a[1] * N[2] - a[2] * N[1], a[2] * N[0] - a[0] * N[2], a[0] * N[1] - a[1] * N[0]].map(e => -e), o = rnd() * TAU, co = Math.cos(o), si = Math.sin(o); const F = (e, f) => c.map((w, j) => w + (a[j] * (e * co - f * si) + b[j] * (e * si + f * co)) * R * .95); const nn = [c[0] - sr[0], (c[1] - sr[1]) * .8 + r * .75, c[2] - sr[2]], nl = Math.hypot(...nn) || 1, jas = kl(.66 + .2 * (c[1] - sr[1]) / r + rndZ(-.08, .1) + .12, .68, 1.2); P.czworokat(F(-1, -1), F(1, -1), F(1, 1), F(-1, 1), odcien(kol, jas), [...uv(q, 0, 0), ...uv(q, 1, 0), ...uv(q, 1, 1), ...uv(q, 0, 1)], nn.map(e => e / nl)); } };
    const D = n => { DRZEWA[n + W] = P.geometria(); }, K = 0x8a7258, nP = bl ? 8 : 4;
    P = new Partia(); pien([0, -.3, 0], [0, 2.6, 0], .36, .24, K, UVD.kora, nP); for (const [x, y, z] of [[1.5, 4.6, .6], [-1.3, 4.7, -.9], [.2, 6.4, .2], [-.6, 4.5, 1.3], [.7, 4.8, -1.4]]) if (bl || y > 6) pien([0, 2.45, 0], [x, y, z], .17, .05, K, UVD.kora, bl ? 5 : 3); { const c = [0, 4.9, 0], L = UVD.lisc; pek(0, 5.1, 0, 2.1, 0x5f8a3c, L, 26, c); pek(1.6, 4.5, .7, 1.55, 0x5a8338, L, 16, c); pek(-1.4, 4.6, -1, 1.55, 0x6a9443, L, 16, c); pek(.2, 6.5, .2, 1.5, 0x73a04a, L, 16, c); pek(-.8, 4.5, 1.5, 1.4, 0x5f8a3c, L, 14, c); pek(.8, 4.8, -1.6, 1.4, 0x64903f, L, 14, c); } D('lipa');
    P = new Partia(); pien([0, -.3, 0], [.12, 4, .05], .2, .13, 0xffffff, UVD.brzoza, nP); pien([.12, 4, .05], [0, 8.2, 0], .13, .03, 0xffffff, UVD.brzoza, nP); if (bl) for (const [y, x, z] of [[2.8, 1.1, .5], [3.4, -1, .4], [4.4, .3, -1.1], [5.2, -.8, -.5]]) pien([.1, y, 0], [x, y + 1.3, z], .06, .02, 0xd8d6d0, UVD.brzoza, 4); { const c = [0, 5.4, 0], L = UVD.drobny; pek(0, 5.9, 0, 1.5, 0x86aa4c, L, 20, c, 1.3); pek(.75, 4.5, .4, 1.2, 0x7da047, L, 13, c, 1.2); pek(-.75, 4.6, .3, 1.15, 0x86aa4c, L, 13, c, 1.2); pek(.1, 4.7, -.9, 1.1, 0x7da047, L, 11, c, 1.2); pek(-.1, 7.7, 0, 1, 0x97ba5a, L, 12, c, 1.3); } D('brzoza');
    P = new Partia(); pien([0, -.3, 0], [.15, 5, 0], .28, .19, 0xa9765a, UVD.kora, nP); pien([.15, 5, 0], [0, 9.3, 0], .19, .06, 0xb8794f, UVD.kora, nP); if (bl) for (const [y, x, z] of [[6.4, 1.3, .6], [7, -1.2, -.4], [7.8, .5, -1.1], [5.6, -.9, .8]]) pien([.08, y, 0], [x, y + .5, z], .07, .03, 0x9a6b4d, UVD.kora, 4); { const c = [0, 7.8, 0], L = UVD.drobny; for (const [x, y, z, r, k] of [[0, 9.1, 0, 1.35, 0x5b7f49], [1.35, 7.1, .7, 1.05, 0x4c7040], [-1.3, 7.7, -.5, 1.1, 0x547945], [.5, 8.3, -1.2, 1, 0x547945], [-.9, 6.3, .9, .85, 0x4c7040]]) pek(x, y, z, r, k, L, 13, c, .5); } D('sosna');
    P = new Partia(); pien([0, -.3, 0], [0, 7.7, 0], .24, .02, 0x7d6551, UVD.kora, nP); { const okr = bl ? 17 : 7; for (let i = 0; i < okr; i++) { const t = i / okr, y = 1 + t * 7.4, dl = (1 - t) * 2.35 + .3, n = bl ? Math.round(8 - t * 3.5) : 5; for (let j = 0; j < n; j++) { const k = j / n * TAU + i * 1.13 + rndZ(-.15, .15), L = dl * rndZ(.85, 1.12), op = L * rndZ(.42, .62), w = L * (bl ? .46 : .7), ca = Math.cos(k), sa = Math.sin(k), f = (r, b, h) => [ca * r - sa * b, h, sa * r + ca * b], kol = odcien(0x4c7c50, .72 + t * .42 + rndZ(-.08, .08)), nn = [ca * .82, .57, sa * .82], q = UVD.igly; P.czworokat(f(0, w, y - op * .12), f(L, w, y - op), f(L, -w, y - op), f(0, -w, y - op * .12), kol, [...uv(q, 0, 1), ...uv(q, 1, 1), ...uv(q, 1, 0), ...uv(q, 0, 0)], nn); } } } D('swierk');
    P = new Partia(); { const c = [0, .1, 0], L = UVD.lisc; pek(0, .55, 0, .85, 0x5a8240, L, 13, c, .8); pek(.6, .4, .2, .6, 0x638d47, L, 8, c, .8); pek(-.55, .4, -.3, .55, 0x537a3b, L, 8, c, .8); } D('krzak');
  }
}
function posadz(t, x, y, z, s) { const k = t + '|' + Math.floor(x / 160) + '|' + Math.floor(z / 160); (sadzonki[k] || (sadzonki[k] = [])).push([x, y, z, s]); if (t !== 'krzak') dodajPrzeszkode({ x, z, r: .34 * s, drzewo: 1 }); }
const gajeDrzew = [];
function wstawDrzewa(G) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const k in sadzonki) {
    const t = sadzonki[k], n = k.split('|')[0]; let sx = 0, sz = 0, r = 0; t.forEach(p => { sx += p[0] / t.length; sz += p[2] / t.length; }); t.forEach(p => { r = Math.max(r, Math.hypot(p[0] - sx, p[2] - sz)); });
    const [bl, da] = [1, 0].map(W => { const g = DRZEWA[n + W].clone(), im = new THREE.InstancedMesh(g, MAT.korona, t.length); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 0), r + 12); im.position.set(sx, 0, sz); im.castShadow = !!W; im.receiveShadow = false; im.customDepthMaterial = MAT.cienLisci; G.add(im); return im; });
    t.forEach(([x, y, z, s], i) => { m.compose(new THREE.Vector3(x - sx, y, z - sz), q.setFromAxisAngle(Y, rnd() * TAU), new THREE.Vector3(s * rndZ(.88, 1.12), s * rndZ(.88, 1.2), s)); const v = rndZ(.8, 1.18); c.setRGB(v * rndZ(.92, 1.14), v, v * .95); for (const im of [bl, da]) { im.setMatrixAt(i, m); im.setColorAt(i, c); } });
    da.visible = false; gajeDrzew.push({ bl, da, x: sx, z: sz, r });
  }
}
/* bliskie gaje w pełnej jakości, dalekie uproszczone */
function wybierzDrzewa(x, z, blisko) { for (const g of gajeDrzew) { const d = Math.hypot(x - g.x, z - g.z) - g.r, b = d < (blisko || 45); g.bl.visible = b; g.da.visible = !b && d < 620; } }
