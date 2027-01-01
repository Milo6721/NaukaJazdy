/* ============================================================
   ZIELEŃ PRZY DRODZE EKSPRESOWEJ: kolory ziemi, trawa na poboczach
   i w pasie rozdziału, pola za siatką, runo w lasach, żwirowy brzeg asfaltu.
   ============================================================ */
'use strict';
const EZ = { TRAWA: 0x788a58, LAS: [0x566341, 0x4c583a, 0x625d41], POLA: [[.3, 1, 0xb3a56f], [.42, 4, 0xab9c64], [.58, 2, 0x7f8d55], [.74, 3, 0x76894f], [1, 0, 0x7b8a5a]] };
/* położenie względem osi drogi: s wzdłuż, bok w prawo (oś biegnie zawsze na wschód) */
function osE(x, z) {
  const P = EKS.os.p, ds = EKS.os.ds; let a = 0, b = P.length - 1; while (b - a > 1) { const m = a + b >> 1; if (P[m][0] < x) a = m; else b = m; } let t = 0, k = 0, dx = 0, dz = 0;
  for (let i = 0; i < 4; i++) { const p = P[a], q = P[a + 1]; k = Math.atan2(q[1] - p[1], q[0] - p[0]); dx = x - p[0]; dz = z - p[1]; t = (dx * Math.cos(k) + dz * Math.sin(k)) / ds; const n = kl(a + Math.floor(t), 0, P.length - 2); if (n === a) break; a = n; } return { s: (a + t) * ds, bok: -dx * Math.sin(k) + dz * Math.cos(k), k };
}
const lasE = (s, b, zap) => EKS.lasy.some(([a, e, st]) => s > a + zap && s < e - zap && b * st > (st > 0 ? 17.5 : 30.5) + zap * .1 && b * st < (st > 0 ? 88 : 100)), wiesE = (s, b) => EKS.wsie.some(([q, st]) => s > q - 34 && s < q + 300 && b * st > 0);
/* pole w kratce: [rodzaj uprawy, kolor, odległość od miedzy] */
function poleE(x, z) { const A = Math.floor(x / 210), v = (z + x * .08) / 130, B = Math.floor(v), r = uprRozne(A + 3, B + 5), P = EZ.POLA.find(q => r < q[0]), a = x - A * 210, b = (v - B) * 130; return [P[1], P[2], Math.min(a, 210 - a, b, 130 - b)]; }
function kolorE(x, z) { const o = osE(x, z), v = .9 + .1 * Math.sin(x * .3) * Math.cos(z * .25); if (lasE(o.s, o.bok, 4)) return [odcien(EZ.LAS[Math.abs(Math.floor(x / 31) + Math.floor(z / 27)) % 3], v), 1]; if (o.bok > -33 && o.bok < 19 || wiesE(o.s, o.bok) && Math.abs(o.bok) < 130) return [odcien(EZ.TRAWA, v), 0]; return [odcien(poleE(x, z)[1], v), 0]; }
const lacznicaE = (s, b, m) => { const E = EKS, w = s < E.wj[0] ? E.trzeci + 40 - (s - E.wj[0]) * .216 : lacznicaWj(s), z = s > E.zj[1] ? E.trzeci + 46 + (s - E.zj[1]) * .256 : lacznicaZj(s); return s < E.wj[1] + 10 && Math.abs(b - w) < m || s > E.zj[0] - 10 && Math.abs(b - z) < m; };
function uprawaE(x, z) {
  const o = osE(x, z), b = o.bok; if (b < 20.5 && b > -35 || Math.abs(b) > 92 || o.s < 20 || o.s > EKS.os.L - 20) return null; const [u, , miedza] = poleE(x, z); if (!u || miedza < 7 || lasE(o.s, b, -8) || wiesE(o.s, b) || b > 0 && (o.s < 760 || o.s > EKS.wyl[0] - 120) || EKS.wiadukty.some(w => Math.abs(w - o.s) < 24)) return null;
  for (const p of przeszkodyPrzy(x, z)) if (wypchnij(p, x, z, 1.2)) return null; return { y: EKS.wys(x, z), kol: rgb(poleE(x, z)[1]), u };
}
function trawaE(x, z) {
  const o = osE(x, z), b = o.bok, s = o.s, L = EKS.os.L; if (s < 5 || s > L - 5) return null; const pas = b < -4.95 && b > -8.55; if (pas ? Math.abs(b + 6.75) < .2 : b < krawedzE(s) + 1.5 && b > -21.5) return null; if (lacznicaE(s, b, 4.1)) return null; for (const [a, e, q] of EKS.ekrany) if (s > a - 1 && s < e + 1 && Math.abs(b - q) < .45) return null;
  for (const w of EKS.wiadukty) { const d = Math.abs(s - w); if (d < 5.6 || d < 16 && (b > 22 || b < -35)) return null; } const las = lasE(s, b, 3) ? 1 : 0; if (!las && pogoda.rodzaj !== 'snieg' && uprawaE(x, z)) return null; for (const p of przeszkodyPrzy(x, z)) if (!p.r && wypchnij(p, x, z, .5)) return null;
  const blisko = b > -29 && b < 15.4; return { y: EKS.wys(x, z), kol: las ? rgb(EZ.LAS[0]) : b > -33 && b < 19 ? rgb(EZ.TRAWA) : rgb(poleE(x, z)[1]), las, h: pas ? .5 : blisko ? .62 : 1.05, kw: pas ? 0 : blisko ? .05 : .26 };
}
/* żwir wzdłuż obu jezdni i łącznic */
function zwirE() {
  const D = EKS.os, n = D.p.length - 1, E = EKS, pas = (f, zn, a, e, ok) => { let t = []; const koniec = () => { if (t.length > 1) for (let i = 0; i < t.length - 1; i += 20) { const q = t.slice(i, i + 21); q.przed = t[i - 1]; q.po = t[i + 21]; pobocze(q, zn); } t = []; }; for (let s = a; s <= e; s += 5) { if (ok && !ok(s)) { koniec(); continue; } const q = D.punkt(s, f(s)); t.push([q.x, q.z]); } koniec(); };
  pas(krawedzE, 1, 0, n * 5 - 5, s => !lacznicaE(s, krawedzE(s) + 1, 3.9)); pas(() => -4.25, -1, 0, n * 5 - 5); pas(() => -9.25, 1, 0, n * 5 - 5); pas(() => -19.75, -1, 0, n * 5 - 5);
  for (const [f, a, e] of [[lacznicaWj, E.wj[0], E.wj[1]], [lacznicaZj, E.zj[0], E.zj[1]]]) { pas(s => f(s) + 2.7, 1, a, e, s => f(s) + 2.7 > krawedzE(s) + .3); pas(s => f(s) - 2.7, -1, a, e, s => f(s) - 2.7 > krawedzE(s) + 2.6); }
}
