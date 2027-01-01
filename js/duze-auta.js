/* ============================================================
   DUŻE AUTA — autobus, ciężarówka, tramwaj i pociąg: gładka karoseria
   z nadkolami, przednia szyba zachodząca na boki, drzwi, wyświetlacz
   z numerem linii, kabina z owiewką i skrzynia z drzwiami z tyłu.
   ============================================================ */
'use strict';
const duzeAuta = (() => {
  const C = 0x141618, D = 0x24272a, SR = 0xb4babe, ALU = 0xc3c8cb;
  /* czworokąt zwrócony w stronę o, niezależnie od kolejności punktów */
  function sciana(p, c, a, b, d, e, o, kol) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = rgb(kol), q = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [a, e, d, b] : [a, b, d, e];
    for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); c.push(...k); }
  }
  /* pudło z pierścieni: poziomy Y z szerokościami F, obrys w(x), dół z wycięciami na koła, pochylenie przodu i tyłu */
  function karoseria(P, o) {
    const p = [], c = [], X = new Set(), dod = x => { if (x > o.x0 && x < o.x1) X.add(+x.toFixed(3)); }, { Y, F } = o, n = Y.length; X.add(o.x0); X.add(o.x1); for (const x of o.ciecia) dod(x); for (let x = o.x0; x < o.x1; x += .5) dod(x); for (const e of [.05, .12, .22, .36]) { dod(o.x0 + e); dod(o.x1 - e); }
    for (const a of o.osie) for (let i = 0; i <= 16; i++) dod(a + Math.cos(i / 16 * Math.PI) * o.R); const xs = [...X].sort((a, b) => a - b);
    const dol = x => { let y = Y[0]; for (const a of o.osie) { const d = Math.abs(x - a); if (d < o.R) y = Math.max(y, o.k + Math.sqrt(o.R * o.R - d * d)); } return y; };
    const nz = o.nz === undefined ? 1 : o.nz, tz = o.tz === undefined ? 1 : o.tz, szer = x => { const f = Math.max(0, 1 - (o.x1 - x) / (o.nosL || .36)), t = Math.max(0, 1 - (x - o.x0) / .22); return o.w - (o.nosW || .2) * nz * f * f - .09 * tz * t * t; };
    const R = xs.map(x => { const d = dol(x), w = szer(x), f = nz * Math.max(0, 1 - (o.x1 - x) / (o.pochL || .9)), t = tz * Math.max(0, 1 - (x - o.x0) / .5); return Y.map((y0, j) => { const y = Math.max(y0, d + j * .002); return [x - f * Math.max(0, y - o.yp) * o.poch - f * Math.max(0, y - o.yd) * .5 + t * Math.max(0, y - o.yd) * .4, y, w * F[j]]; }); });
    for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; for (let j = 0; j < n - 1; j++) for (const s of [-1, 1]) { const z = q => [q[0], q[1], q[2] * s], a = R[i][j], b = R[i + 1][j], d = R[i + 1][j + 1], e = R[i][j + 1]; if (Math.max(d[1] - b[1], e[1] - a[1]) < .01 && Math.abs(d[2] - b[2]) < .02) continue; sciana(p, c, z(a), z(b), z(d), z(e), [0, F[j + 1] < .9 ? 1 : 0, s], o.kolor(m, j, s)); } }
    for (const [r, s] of [[R[0], -1], [R[R.length - 1], 1]]) for (let j = 0; j < n - 1; j++) { const a = r[j], b = r[j + 1]; for (let i = 0; i < 4; i++) { const u = i / 2 - 1, v = (i + 1) / 2 - 1; sciana(p, c, [a[0], a[1], a[2] * u], [a[0], a[1], a[2] * v], [b[0], b[1], b[2] * v], [b[0], b[1], b[2] * u], [s, 0, 0], o.czolo(j, s)); } }
    /* wykładzina nadkola: ciemny łuk od karoserii do środka auta */
    for (const a of o.osie) { const L = [[a + o.R, Y[0]]]; for (let i = 0; i <= 16; i++) { const q = i / 16 * Math.PI; L.push([a + Math.cos(q) * o.R, o.k + Math.sin(q) * o.R]); } L.push([a - o.R, Y[0]]); for (let i = 0; i < L.length - 1; i++) for (const s of [-1, 1]) { const [x, y] = L[i], [u, v] = L[i + 1]; sciana(p, c, [x, y, s * .86], [x, y, s * (szer(x) - .004)], [u, v, s * (szer(u) - .004)], [u, v, s * .86], [a - (x + u) / 2, o.k - (y + v) / 2 + (i === 0 || i === L.length - 2 ? 0 : -.01), 0], 0x0a0b0c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); P.siatka(zZagieciami(g, 34), new THREE.Matrix4());
    /* ciemne wnętrze nadkoli */
    for (const a of o.osie) pudloP(P, a, o.k - .1, 0, o.R * 2 + .04, o.R + .14, 1.8, 0x0b0c0d);
  }
  /* prostokąt na przedniej (s = 1) albo tylnej ścianie, środek w z, dół w y */
  function plat(P, x, y, z, w, h, kol, s) { const a = s * w / 2; kwadO(P, [x, y, z + a], [x, y, z - a], [x, y + h, z - a], [x, y + h, z + a], kol); }
  function rejestracja(P, x, y, s) { plat(P, x, y - .012, 0, .55, .134, C, s); plat(P, x + s * .004, y, 0, .52, .11, 0xf5f5f0, s); plat(P, x + s * .007, y + .001, s * .235, .05, .108, 0x1d4fae, s); for (let i = 0; i < 6; i++) plat(P, x + s * .007, y + .025, s * (.16 - i * .068 - (i > 1 ? .02 : 0)), .035, .06, D, s); }
  /* litery z punktów, jak na wyświetlaczu w autobusie */
  const ZN = { 0: '757557', 1: '262227', 2: '717477', 5: '747177', 6: '747577', 8: '757577', C: '744447', E: '746447', N: '577755', T: '722222', R: '757655', U: '555557', M: '577555', ' ': '000000' };
  function napis(P, x, y, t, r) { const L = t.length * 4 - 1; [...t].forEach((l, i) => { const m = ZN[l]; for (let v = 0; v < 6; v++) for (let u = 0; u < 3; u++) if (+m[v] >> (2 - u) & 1) plat(P, x, y + (5 - v) * r, (L / 2 - i * 4 - u) * r, r * .82, r * .82, 0xffab2e, 1); }); }
  /* lampy: z przodu ciemna obudowa z dwiema soczewkami, z tyłu pionowy zestaw */
  function lampy(P, x0, x1, zp, yp, zt, yt) {
    for (const z of [-1, 1]) {
      plat(P, x1 + .006, yp - .1, z * zp, .44, .2, C, 1); for (const q of [-.1, .1]) walecX(P, x1 + .006, yp, z * zp + q, .078, .02, 0xe9eef1); plat(P, x1 + .01, yp + .083, z * zp, .4, .014, 0xffffff, 1);
      plat(P, x0 - .006, yt - .16, z * zt, .24, .48, C, -1); plat(P, x0 - .01, yt - .15, z * zt, .21, .1, 0xc9b7ae, -1); plat(P, x0 - .01, yt - .03, z * zt, .21, .13, 0x7a0c10, -1); plat(P, x0 - .01, yt + .12, z * zt, .21, .1, 0xb5651a, -1);
    }
  }
  function lusterka(P, x, y, w) { for (const z of [-1, 1]) { pudloP(P, x - .06, y + .5, z * (w + .05), .05, .05, .26, C); pudloP(P, x - .02, y, z * (w + .16), .13, .52, .2, C); plat(P, x - .087, y + .03, z * (w + .16), .17, .46, 0x9fb0ba, -1); } }
  function autobus(P, kol) {
    const Y = [.33, .5, .98, 1.12, 2.0, 2.04, 2.42, 2.5, 2.74, 2.9, 3.0, 3.03], F = [.985, 1, 1, 1, .994, .994, .988, .985, .97, .89, .6, 0], osie = [-3, 3.1], drzwi = [[3.95, 5.1], [-.55, .75], [-5, -3.95]], okna = [-5.35, -3.9, -2.3, -.62, .82, 2.35, 3.88, 5.18], dach = 0xe4e7e8;
    const wDrzwiach = x => drzwi.find(d => x > d[0] && x < d[1]), rama = (x, d) => Math.min(Math.abs(x - d[0]), Math.abs(x - d[1]), Math.abs(x - (d[0] + d[1]) / 2)) < .04;
    karoseria(P, {
      x0: -5.6, x1: 5.6, w: 1.25, Y, F, osie, R: .6, k: .48, yp: 1, poch: .06, yd: 2.7, ciecia: [...okna.flatMap(x => [x - .04, x + .04]), 5.24, ...drzwi.flatMap(([a, b]) => [a, a + .04, (a + b) / 2 - .04, (a + b) / 2 + .04, b - .04, b])],
      kolor(x, j, s) {
        const d = s > 0 && wDrzwiach(x); if (d && j > 0 && j < 6) return rama(x, d) ? C : j === 1 ? 0x2b3034 : j === 4 ? SZYBA : SZYBA; if (j === 0) return D; if (j < 3) return x > 5.24 && j === 2 ? C : kol; if (j < 6) return x > 5.24 ? SZYBA : okna.some(q => Math.abs(x - q) < .04) || j === 4 && x > -2.3 && x < 3.8 ? C : SZYBA; if (j === 6) return C; if (j === 7) return kol; return dach;
      },
      czolo: (j, s) => (j === 0 ? D : j < 3 ? (j === 2 && s > 0 ? C : kol) : j < 6 ? SZYBA : j === 6 ? (s > 0 ? SZYBA : C) : j === 7 ? (s > 0 ? C : kol) : dach)
    });
    /* przód: wyświetlacz, wycieraczki, atrapa, zderzak */
    napis(P, 5.545, 2.555, '86 CENTRUM', .026); for (const z of [-1, 1]) kwadO(P, [5.608, 1.14, z * .1 + .012], [5.608, 1.14, z * .1 - .012], [5.575, 1.72, z * .1 - .012 + .5], [5.575, 1.72, z * .1 + .012 + .5], C); plat(P, 5.606, .56, 0, 1.1, .14, C, 1); for (let i = 0; i < 3; i++) plat(P, 5.61, .585 + i * .036, 0, 1.06, .009, SR, 1); lampy(P, -5.6, 5.6, .9, .82, 1.0, .77); rejestracja(P, 5.606, .36, 1);
    /* tył: klapa silnika z kratką i numer linii */
    plat(P, -5.606, .56, 0, 1.62, .5, 0x1b1e21, -1); for (let i = 0; i < 7; i++) plat(P, -5.61, .62 + i * .058, 0, 1.5, .012, 0x3b4146, -1); rejestracja(P, -5.606, .37, -1);
    /* dach: klimatyzacja i klapy; boki: kierunkowskazy, listwa, lusterka */
    for (const [x, w] of [[-2.6, 2.6], [1.4, 1.1]]) { pudloP(P, x, 2.97, 0, w, .2, 1.5, 0xd5d9db); pudloP(P, x, 3.17, 0, w - .3, .02, 1.2, 0x6c7276); } pudloP(P, 3.6, 3.0, 0, .8, .07, .8, 0xc9ced1); for (const z of [-1, 1]) { for (const x of [-3.78, -1.6, 1.6]) pudloP(P, x, .86, z * 1.252, .12, .05, .015, 0xd98a1c); } lusterka(P, 5.62, 1.72, 1.2);
  }
  /* kabina ciężarówki; przednia szyba pochylona, boki z drzwiami */
  function kabina(P, kol, plug) {
    const Y = [.45, .72, 1.3, 1.5, 2.28, 2.36, 2.62, 2.74, 2.8], F = [.985, 1, 1, 1, .985, .975, .94, .8, 0], okno = [2.28, 3.4];
    karoseria(P, {
      x0: 1.72, x1: 3.72, w: 1.2, Y, F, osie: [2.6], R: .6, k: .48, yp: 1.45, poch: .2, yd: 2.55, ciecia: [2.12, 2.14, okno[0], okno[1], 3.46, 3.48, 3.58],
      kolor(x, j) { if (j === 0) return D; if (x > 2.12 && x < 2.14 || x > 3.46 && x < 3.48) return j < 5 ? C : kol; if (j === 3) return x > okno[0] && x < okno[1] || x > 3.58 ? SZYBA : kol; if (j === 4) return x > okno[0] ? C : kol; return kol; },
      czolo: (j, s) => (s < 0 ? kol : j === 0 ? D : j < 3 ? kol : j === 3 ? SZYBA : j === 4 ? C : kol)
    });
    plat(P, 3.726, .8, 0, 1.24, .46, C, 1); for (let i = 0; i < 5; i++) plat(P, 3.73, .85 + i * .085, 0, 1.18, .018, SR, 1); lampy(P, plug ? -3.74 : -3.76, 3.72, .87, .62, .98, .72); if (!plug) rejestracja(P, 3.726, .5, 1); lusterka(P, 3.66, 1.56, 1.18);
    for (const z of [-1, 1]) { kwadO(P, [3.728, 1.5, z * .32 + .012], [3.728, 1.5, z * .32 - .012], [3.6, 2, z * .32 + .33], [3.6, 2, z * .32 + .354], C); pudloP(P, 2.36, 1.34, z * 1.205, .2, .035, .03, C); pudloP(P, 3.5, .84, z * 1.19, .1, .06, .03, 0xd98a1c); }
    /* osłona przeciwsłoneczna */ pudloP(P, 3.56, 2.33, 0, .16, .07, 2.05, C);
  }
  function ciezarowka(P, kol, plug) {
    pudloP(P, -.2, .62, 0, 7.0, .24, .9, D); kabina(P, kol, plug); for (const z of [-1, 1]) { walecX(P, .75, .62, z * .93, .24, .95, ALU); for (const x of [.4, 1.1]) pudloP(P, x, .37, z * .93, .05, .5, .5, D); pudloP(P, -3.22, .34, z * 1.02, .02, .5, .42, C); } pudloP(P, -3.7, .42, 0, .1, .12, 2.1, D); if (plug) return;
    /* skrzynia: ściany, aluminiowe krawędzie, pas i ukośny znak firmowy, drzwi z ryglami */
    const x0 = -3.74, x1 = 1.52, y0 = .92, y1 = 3.25, w = 1.215, L = x1 - x0, m = (x0 + x1) / 2, B = 0xeceeed; pudloP(P, m, y0, 0, L, y1 - y0, w * 2, B);
    for (const z of [-1, 1]) { const Z = z * (w + .004), bok = (a, b, c, d, k, e) => { const q = [[a, c, Z + z * (e || 0)], [b, c, Z + z * (e || 0)], [b, d, Z + z * (e || 0)], [a, d, Z + z * (e || 0)]]; if (z < 0) q.reverse(); kwadO(P, ...q, k); }; for (const [a, b, c, d] of [[x0, x1, y0, y0 + .09], [x0, x1, y1 - .08, y1], [x0, x0 + .08, y0, y1], [x1 - .08, x1, y0, y1]]) bok(a, b, c, d, ALU, .006); bok(x0 + .08, x1 - .08, 1.28, 1.44, kol); bok(x0 + .08, x1 - .08, 1.5, 1.54, kol); for (let i = 0; i < 3; i++) { const a = x0 + 2.9 + i * .52, q = [[a, 1.8, Z], [a + .3, 1.8, Z], [a + .86, 2.8, Z], [a + .56, 2.8, Z]]; if (z < 0) q.reverse(); kwadO(P, ...q, kol); } for (let i = 0; i < 5; i++) bok(x0 + .5 + i * 1.05, x0 + .62 + i * 1.05, y0 + .02, y0 + .06, i % 2 ? 0xd98a1c : 0xb3121a, .008); }
    const t = x0 - .006; plat(P, t, y0, 0, w * 2, .09, ALU, -1); plat(P, t, y1 - .08, 0, w * 2, .08, ALU, -1); for (const z of [-1.17, 1.17]) plat(P, t, y0, z, .09, y1 - y0, ALU, -1); plat(P, t - .002, y0 + .09, 0, .022, y1 - y0 - .17, D, -1); for (const z of [-.62, -.3, .3, .62]) { pudloP(P, x0 - .025, y0 + .05, z, .03, y1 - y0 - .1, .035, SR); pudloP(P, x0 - .04, 1.5, z, .03, .05, .2, D); } rejestracja(P, -3.756, .5, -1);
    /* owiewka nad kabiną */
    const a = 3.02, b = 1.75, h0 = 2.77, h1 = 3.2, v = 1.02, o = (...q) => kwadO(P, ...q, kol); for (const z of [-1, 1]) { const q = [[b, h0, z * v], [a, h0, z * v], [a - .16, h0 + .13, z * v * .96], [b, h1, z * v * .92]]; if (z < 0) q.reverse(); o(...q); } o([a, h0, v], [a, h0, -v], [a - .16, h0 + .13, -v * .96], [a - .16, h0 + .13, v * .96]); o([a - .16, h0 + .13, v * .96], [a - .16, h0 + .13, -v * .96], [b, h1, -v * .92], [b, h1, v * .92]);
  }
  /* tramwaj i pociąg: kon = 1 to człon z kabiną, 0 to środkowy; człon na końcu składu jest obrócony, więc ma drzwi po drugiej stronie i czerwone lampy */
  function szynowy(P, typ, kon) {
    const t = typ === 'tram', nz = kon ? 1 : 0, h = t ? 4.5 : 9.5, w = t ? 1.18 : 1.4, k1 = t ? 0xc8322b : 0x1f4e9c, k2 = t ? 0xf1ecdc : 0xe9ebec, yp = t ? 1 : 1.6, poch = t ? .24 : .36, F = [.985, 1, 1, 1, .994, .994, .988, .985, .97, .89, .6, 0];
    const Y = t ? [.3, .5, .98, 1.1, 2.06, 2.12, 2.42, 2.56, 2.8, 2.98, 3.1, 3.15] : [.75, .95, 1.5, 1.72, 2.72, 2.8, 3.06, 3.2, 3.5, 3.72, 3.86, 3.9], drzwi = t ? [[-3.1, -1.8], [1.1, 2.4]] : [[-6.3, -4.9], [4.1, 5.5]], kab = nz ? h - (t ? 1.35 : 2) : 99, konB = nz ? kab : h - .4, okna = [-h + .4, konB], strona = q => !t || q === (kon < 0 ? -1 : 1);
    const n = Math.round((konB + h - .4) / 1.6); for (let i = 1; i < n; i++) okna.push(+(-h + .4 + (konB + h - .4) * i / n).toFixed(3)); if (nz) okna.push(h - (t ? .62 : 1.05)); const wD = x => drzwi.find(d => x > d[0] && x < d[1]);
    karoseria(P, {
      x0: -h, x1: h, w, Y, F, osie: [], R: 0, k: 0, yp, poch, yd: t ? 2.7 : 3.3, nz, tz: 0, nosL: t ? 1 : 1.7, nosW: t ? .34 : .46, pochL: t ? 1.1 : 1.8, ciecia: [...okna.flatMap(x => [x - .045, x + .045]), ...drzwi.flatMap(([a, b]) => [a, a + .04, (a + b) / 2 - .03, (a + b) / 2 + .03, b - .04, b]), ...(nz ? [.55, .75, .95, 1.2, 1.45].map(e => h - e) : [])],
      kolor(x, j, s) {
        const d = strona(s) && wD(x); if (d && j > 0 && j < 6) return Math.min(x - d[0], d[1] - x, Math.abs(x - (d[0] + d[1]) / 2)) < .04 ? C : j < 3 ? (t ? 0x2b3034 : k2) : SZYBA;
        if (j === 0) return D; if (j < 3) return k1; if (j < 6) return Math.abs(x) > h - .355 && !(nz && x > 0) || okna.some(q => Math.abs(x - q) < .045) || j === 4 && x < konB ? C : SZYBA; return j === 6 ? (t ? k1 : C) : k2;
      },
      czolo: (j, s) => (s < 0 || !nz ? D : j === 0 ? D : j < 3 ? k1 : j < 7 ? SZYBA : k2)
    });
    const a = y => h - Math.max(0, y - yp) * poch + .008; if (nz) {
      for (const z of [-1, 1]) { const y = t ? .7 : 1.22, Z = z * (t ? .52 : .62); plat(P, h + .006, y - .1, Z, .42, .2, C, 1); for (const q of [-.1, .1]) walecX(P, h + .006, y, Z + q, .075, .02, kon < 0 ? 0xa3131a : 0xe9eef1); }
      if (kon > 0 && t) napis(P, a(2.3), 2.32, '12 CENTRUM', .024); const y0 = Y[3] + .03, y1 = Y[3] + .55; for (const z of t ? [0] : [-.3, .3]) kwadO(P, [a(y0), y0, z + .014], [a(y0), y0, z - .014], [a(y1), y1, z + .34], [a(y1), y1, z + .368], C);
      if (t) { pudloP(P, h - .05, .3, 0, .22, .16, 1.3, D); for (const z of [-1, 1]) { pudloP(P, h - .62, 2.2, z * 1.2, .05, .05, .3, C); pudloP(P, h - .56, 1.72, z * 1.32, .1, .5, .18, C); } } else { pudloP(P, h + .1, .86, 0, .3, .2, .24, D); for (const z of [-.72, .72]) walecX(P, h + .1, .98, z, .17, .16, 0x3a3e41); pudloP(P, h - .1, .3, 0, .1, .4, 2.1, 0x55595c); }
    }
    /* przeguby między członami i wózki z kołami */
    for (const x of nz ? [-h - .06] : [-h - .06, h + .06]) for (let i = -1; i < 2; i++) pudloP(P, x + i * .045, Y[1], 0, .03, Y[8] - Y[1], w * 2 - (i ? .3 : .22), 0x1a1c1e);
    for (const x of [-h * .6, h * .6]) { if (!t) for (const z of [-.86, .86]) pudloP(P, x, .42, z, 2.5, .2, .1, 0x33373a); for (const e of [-.8, .8]) for (const z of [-.72, .72]) walecP(P, x + e, .36, z, .36, .12, 0x2a2b2d, 14); }
    /* dach: klimatyzacja */
    for (const x of t ? [kon ? -.6 : -2.6] : [-4.6, 3.2]) { pudloP(P, x, Y[11] - .05, 0, 2.4, .26, 1.4, 0xb9bfc2); pudloP(P, x, Y[11] + .2, 0, 2.1, .02, 1.1, 0x6c7276); }
    /* pantograf: dwa ramiona i ślizg dotykający przewodu na wysokości 5,6 m */
    if (t && !kon) { const X = 1.9, y = Y[11], pret = (a, b, r, k) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).setPosition(A.addScaledVector(d, .5)); P.siatka(new THREE.CylinderGeometry(r, r, d.length(), 7), m, k); }, K = 0x7d2f2a, S = 0x8f979c;
      for (const [x, z] of [[-.5, -.45], [-.5, .45], [.5, -.45], [.5, .45]]) pret([X + x, y - .02, z], [X + x, y + .16, z], .05, 0x5b3a30); for (const z of [-.45, .45]) pudloP(P, X, y + .16, z, 1.15, .05, .05, K); for (const x of [-.5, .5]) pudloP(P, X + x, y + .16, 0, .05, .05, .95, K);
      pret([X + .42, y + .2, 0], [X - .95, y + 1.32, 0], .045, K); for (const z of [-1, 1]) pret([X - .95, y + 1.32, z * .06], [X + .3, y + 2.34, z * .42], .022, K); pret([X - .95, y + 1.32, -.08], [X - .95, y + 1.32, .08], .05, K);
      for (const x of [.17, .43]) { pudloP(P, X + x, y + 2.34, 0, .05, .04, 1.1, S); for (const z of [-1, 1]) pret([X + x, y + 2.36, z * .55], [X + x, y + 2.2, z * .84], .02, S); } for (const z of [-.42, .42]) pudloP(P, X + .3, y + 2.33, z, .3, .03, .03, K); }
  }
  return { autobus, ciezarowka, szynowy };
})();
