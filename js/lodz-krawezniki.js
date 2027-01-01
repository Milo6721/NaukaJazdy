/* ============================================================
   ŁÓDŹ — krawężniki: betonowe bloki na brzegu asfaltu, a przy
   przejściach łagodny najazd i płytki z wypustkami dla osób
   niewidomych.
   ============================================================ */
'use strict';
const LKR = { GR: .15, KOL: 0xd9d6cd, Y: .132 };
function LKmat() {
  if (MAT.krawez) return; const los = _lcg(7151); los(); const L = (a, b) => a + los() * (b - a);
  /* cztery bloki po metrze: ziarno, zacieki, ciemne spoiny */
  let c = plotno(512, 64), g = c.getContext('2d'); for (let i = 0; i < 4; i++) { const v = L(196, 220) | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(i * 128, 0, 128, 64); }
  for (let i = 0; i < 2600; i++) { const v = L(110, 245) | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 9},.34)`; g.fillRect(L(0, 512), L(0, 64), L(.8, 2.4), L(.8, 2.2)); }
  for (let i = 0; i < 26; i++) { const x = L(0, 512), w = L(6, 46), q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, 'rgba(90,84,72,0)'); q.addColorStop(.5, `rgba(90,84,72,${L(.06, .2).toFixed(2)})`); q.addColorStop(1, 'rgba(90,84,72,0)'); g.fillStyle = q; g.fillRect(x, 0, w, 64); }
  { const q = g.createLinearGradient(0, 64, 0, 34); q.addColorStop(0, 'rgba(58,55,49,.5)'); q.addColorStop(1, 'rgba(58,55,49,0)'); g.fillStyle = q; g.fillRect(0, 34, 512, 30); } for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(52,50,45,.8)'; g.fillRect(i * 128, 0, 2.4, 64); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(i * 128 + 3, 0, 1.6, 64); }
  MAT.krawez = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: tekstura(c) }));
  /* płytka 30 cm z sześcioma rzędami wypustek */
  c = plotno(128); g = c.getContext('2d'); g.fillStyle = '#d8d4c8'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 700; i++) { const v = L(140, 250) | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},.3)`; g.fillRect(L(0, 128), L(0, 128), 2, 2); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 16 + i * 32, y = 16 + j * 32, q = g.createRadialGradient(x - 3, y - 3, 1, x, y, 12); q.addColorStop(0, '#fffdf4'); q.addColorStop(.6, '#dcd8cb'); q.addColorStop(.85, '#8f8a7c'); q.addColorStop(1, 'rgba(143,138,124,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(70,66,58,.7)'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
  MAT.wypustki = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: tekstura(c), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); TWARDE.add('krawez'); TWARDE.add('wypustki');
}
/* plac z kostki leży wyżej niż asfalt: jego brzeg przy jezdni też dostaje krawężnik, a przy wjeździe niską opaskę */
function* LKplace(C) {
  const ramka = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p[0]) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a, b, c, d, p]; }, J = C.jezd.map(ramka), S = C.serw.map(ramka), w = (t, x, z) => t.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3] && LSwPolu(q[4], x, z)), o = []; let t0 = performance.now();
  for (const p of C.kos) for (const k of p) { let l = null, co = 0; for (let i = 0; i < k.length; i++) { if (performance.now() - t0 > 4) { yield; t0 = performance.now(); } const A = k[i], D = k[(i + 1) % k.length], L = Math.hypot(D[0] - A[0], D[1] - A[1]); if (L < .05) continue; const n = Math.max(1, Math.ceil(L / 2.5)), nx = (D[1] - A[1]) / L, nz = -(D[0] - A[0]) / L;
    for (let j = 0; j < n; j++) { const a = [lerp(A[0], D[0], j / n), lerp(A[1], D[1], j / n)], b = [lerp(A[0], D[0], (j + 1) / n), lerp(A[1], D[1], (j + 1) / n)], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; let t = 0; for (const str of [1, -1]) if (!t) { const q = [x - nx * .3 * str, z - nz * .3 * str]; if (w(J, ...q)) t = str; else if (w(S, ...q)) t = 2 * str; }
      if (t !== co || !l) { if (l) o.push(l); l = null; co = t; if (t) { l = [a]; l.str = Math.sign(t); l.niski = Math.abs(t) > 1; } } if (l) l.push(b); } } if (l) o.push(l); }
  for (const l of o) if (l.str < 0) l.reverse(); return o;
}
/* krawężnik wzdłuż łamanych; jezdnia jest po tej samej stronie każdej z nich */
function* LKlinie(C, linie, K, niski, Z) {
  const g1 = [0, 1, 0];
  let t0 = performance.now();
  for (const p0 of linie) {
    if (performance.now() - t0 > 4) { yield; t0 = performance.now(); } const P = []; let dl = 0;
    /* krótsze odcinki przy przejściach, żeby krawężnik łagodnie schodził w dół */
    for (let i = 0; i < p0.length; i++) { if (i) { const [ax, az] = p0[i - 1], [bx, bz] = p0[i], L = Math.hypot(bx - ax, bz - az); if (L < .04) continue; const r = L / 2 + 5, bl = Z.some(q => Math.hypot(q[0] - (ax + bx) / 2, q[1] - (az + bz) / 2) < r + q[4]), n = Math.max(1, Math.ceil(L / (bl ? .7 : 5))); for (let j = 1; j <= n; j++) P.push([lerp(ax, bx, j / n), lerp(az, bz, j / n), dl + L * j / n]); dl += L; } else P.push([p0[0][0], p0[0][1], 0]); }
    const n = P.length; if (n < 2) continue; const petla = Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < .05, kier = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; };
    /* n = od jezdni w stronę chodnika, d = jak bardzo krawężnik jest tu najazdem */
    for (let i = 0; i < n; i++) { const a = i ? kier(P[i - 1], P[i]) : petla ? kier(P[n - 2], P[0]) : null, b = i < n - 1 ? kier(P[i], P[i + 1]) : petla ? kier(P[0], P[1]) : null, u = a || b, v = b || a, x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z) || 1, m = Math.min(1.35, 2 / l); P[i].n = l < .5 ? u : [x / l * m, z / l * m]; P[i].d = p0.niski ? 1 : niski(P[i][0], P[i][1]); }
    const sk = p0.niski ? .2 : .36; for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i]; if (C.kd) C.kd.push([a[0], a[1], b[0], b[1], 1]); const q = (s, o, y) => [s[0] + s.n[0] * o, y, s[1] + s.n[1] * o], u0 = a[2] / 4, u1 = b[2] / 4, no = [-a.n[0], 0, -a.n[1]], kol = odcien(LKR.KOL, .94 + .1 * Math.abs(Math.sin(a[0] * 1.7 + a[1] * 2.3)));
      K.czworokat(q(a, 0, -.04), q(b, 0, -.04), q(b, 0, LKR.Y), q(a, 0, LKR.Y), odcien(kol, .86), [u0, 0, u1, 0, u1, .62, u0, .62], no); K.czworokat(q(a, 0, LKR.Y), q(b, 0, LKR.Y), q(b, LKR.GR, LKR.Y), q(a, LKR.GR, LKR.Y), kol, [u0, .4, u1, .4, u1, 1, u0, 1], g1);
      if (a.d > .01 || b.d > .01) K.czworokat(q(a, -sk * a.d, .004), q(b, -sk * b.d, .004), q(b, .004, .134 * b.d), q(a, .004, .134 * a.d), odcien(kol, .84), [u0, .3, u1, .3, u1, 1, u0, 1], [no[0] * .24, .97, no[2] * .24]); }
  }
}
function* LSkrawezniki(C, linie) {
  linie = linie.concat(yield* LKplace(C));
  LRmaty(); LKmat(); const K = partia('krawez', C.X, C.Z), W = partia('wypustki', C.X, C.Z), g1 = [0, 1, 0], Z = []; C.kd = [];
  for (const e of C.kr) if (!e.h) for (const z of e.zeb) { const q = LSat(e, z.s); if (q.x > C.X - 12 && q.x < C.X + LK + 12 && q.z > C.Z - 12 && q.z < C.Z + LK + 12) Z.push([q.x, q.z, Math.cos(q.k), Math.sin(q.k), e.w]); }
  const niski = (x, z) => { let m = 0; for (const [a, b, c, s, w] of Z) { const dx = x - a, dz = z - b; if (Math.abs(dx) > w + 5 || Math.abs(dz) > w + 5) continue; const u = Math.abs(dx * c + dz * s), v = Math.abs(-dx * s + dz * c); if (v < w + 2) m = Math.max(m, 1 - gladko(2, 2.9, u)); } return m; };
  C.niski = niski; C.zebK = Z; const ramka = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p[0]) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a, b, c, d, p]; }, R = C.row.map(ramka), rower = (x, z) => R.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3] && LSwPolu(q[4], x, z));
  yield* LKlinie(C, linie, K, niski, Z);
  /* płytki z wypustkami w poprzek dojścia do pasów */
  const ch = C.chod.map(ramka), naCh = (x, z) => ch.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3] && LSwPolu(q[4], x, z));
  for (const [x, z, c, s, w] of Z) for (const b of [1, -1]) { const o = [0, .3, .6].map(d => w + .62 + d), f = (u, v, y) => [x + c * u - s * v * b, y, z + s * u + c * v * b], m = f(0, w + .9, 0); if (m[0] < C.X || m[0] >= C.X + LK || m[2] < C.Z || m[2] >= C.Z + LK || ![-1.9, 0, 1.9].every(u => [w + .62, w + 1.22].every(v => { const q = f(u, v, 0); return naCh(q[0], q[2]) && !rower(q[0], q[2]); }))) continue; const U = [-1.95, 0, 1.95]; for (let i = 0; i < 2; i++) { const V = [f(U[i], o[0], LCH + .01), f(U[i + 1], o[0], LCH + .01), f(U[i + 1], o[2], LCH + .01), f(U[i], o[2], LCH + .01)], uv = [U[i] / .3, 0, U[i + 1] / .3, 0, U[i + 1] / .3, 2, U[i] / .3, 2]; if (b > 0) W.czworokat(V[1], V[0], V[3], V[2], 0xe2c65a, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], g1); else W.czworokat(...V, 0xe2c65a, uv, g1); } (C.wypustki = C.wypustki || []).push([m[0], m[2]]); }
}
/* łuki skrzyżowań, ronda, wysepki i zatoki: brzeg asfaltu, przy którym nie ma jeszcze ani krawężnika, ani pobocza */
function* LKluki(C) {
  const ramka = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p[0]) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a, b, c, d, p]; }, w = (t, x, z) => t.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3] && LSwPolu(q[4], x, z)), J = C.jezd.map(ramka), S = C.serw.concat(C.chod, C.row || [], C.kos || [], C.podj || []).map(ramka), M = new Map(), K = (a, b) => a * 4096 + b, kd = C.kd || [];
  for (const q of kd) for (let a = Math.floor((Math.min(q[0], q[2]) - 1) / 8); a <= Math.floor((Math.max(q[0], q[2]) + 1) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[3]) - 1) / 8); b <= Math.floor((Math.max(q[1], q[3]) + 1) / 8); b++) { const k = K(a, b), l = M.get(k); if (l) l.push(q); else M.set(k, [q]); }
  const od = (q, x, z) => { const ux = q[2] - q[0], uz = q[3] - q[1], t = kl(((x - q[0]) * ux + (z - q[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); return Math.hypot(q[0] + ux * t - x, q[1] + uz * t - z); }, jest = (x, z) => (M.get(K(Math.floor(x / 8), Math.floor(z / 8))) || []).some(q => od(q, x, z) < .45), sasiad = (x, z) => { let m = 16, t = 0; const a0 = Math.floor(x / 8), b0 = Math.floor(z / 8); for (let a = a0 - 2; a <= a0 + 2; a++) for (let b = b0 - 2; b <= b0 + 2; b++) for (const q of M.get(K(a, b)) || []) { const d = od(q, x, z); if (d < m) { m = d; t = q[4]; } } return t; };
  const miasto = [], piach = []; let t0 = performance.now(); const X0 = C.X + .05, X1 = C.X + LK - .05, Z0 = C.Z + .05, Z1 = C.Z + LK - .05;
  for (const p of C.jezd) for (const k of p) { let l = null; const koniec = () => { if (l && l.length > 1) { if (l.str < 0) l.reverse(); (l.typ === 1 ? miasto : piach).push(l); } l = null; };
    for (let i = 0; i < k.length; i++) { const A = k[i], D = k[(i + 1) % k.length], L = Math.hypot(D[0] - A[0], D[1] - A[1]); if (L < .05) continue; const n = Math.max(1, Math.ceil(L / 1.6)), nx = (D[1] - A[1]) / L, nz = -(D[0] - A[0]) / L;
      for (let j = 0; j < n; j++) { if (performance.now() - t0 > 4) { yield; t0 = performance.now(); } const a = [lerp(A[0], D[0], j / n), lerp(A[1], D[1], j / n)], b = [lerp(A[0], D[0], (j + 1) / n), lerp(A[1], D[1], (j + 1) / n)], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; let str = 0, typ = 0;
        if (x > X0 && x < X1 && z > Z0 && z < Z1 && !(jest(...a) && jest(x, z) && jest(...b))) { const f = (o, s) => [x + nx * o * s, z + nz * o * s], wn = w(J, ...f(.25, -1)), wz = w(J, ...f(.25, 1)); if (wn !== wz) { str = wn ? 1 : -1; const q = f(.3, str), q2 = f(.9, str); if (w(S, ...q) || w(J, ...q2) || LRpusto(q[0], q[1], 'pobocze') || LRpusto(q2[0], q2[1], 'chodnik')) str = 0; else { const e = LSnaj(x, z, 24); if (!e || e.e.h || e.e.kl === 7 || e.e.kl < 1) str = 0; else typ = sasiad(x, z) || (e.e.miasto ? 1 : 2); if (e && e.e.kl < 3 && typ === 2) str = 0; } } }
        if (!str || l && (l.str !== str || l.typ !== typ)) koniec(); if (str) { if (!l) { l = [a]; l.str = str; l.typ = typ; } l.push(b); } } }
    koniec(); }
  C.kd = null; yield* LKlinie(C, miasto, partia('krawez', C.X, C.Z), C.niski || (() => 0), C.zebK || []); const L = partia('zwir', C.X, C.Z); C.luki = [miasto.length, piach.length]; C.zebK = C.niski = null;
  /* na wsi zamiast krawężnika ten sam piach co na poboczu */
  for (const l of piach) for (let i = 1; i < l.length; i++) { const n = j => { const a = l[Math.max(0, j - 1)], b = l[Math.min(l.length - 1, j + 1)], x = b[0] - a[0], z = b[1] - a[1], d = Math.hypot(x, z) || 1; return [z / d, -x / d]; }, na = n(i - 1), nb = n(i), sz = j => .22 + .16 * Math.sin(l[j][0] * 1.3 + l[j][1] * .9), P = (j, m, o, y) => [l[j][0] + m[0] * o, y, l[j][1] + m[1] * o], a = [P(i - 1, na, -.3, .014), P(i - 1, na, .02, LG + .033), P(i - 1, na, sz(i - 1), LG + .03)], b = [P(i, nb, -.3, .014), P(i, nb, .02, LG + .033), P(i, nb, sz(i), LG + .03)]; for (let m = 0; m < 2; m++) { const v = [a[m], b[m], b[m + 1], a[m + 1]]; L.czworokat(...v, odcien([0xd2d4d6, 0xcfccc6][m], .96), v.flatMap(q => [q[0] / 2.2, q[2] / 2.2]), [0, 1, 0]); } }
}
