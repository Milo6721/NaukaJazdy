/* ============================================================
   DETALE AUT — zderzaki z krwi i kości, klapa bagażnika, wycieraczka,
   światła odblaskowe, wydech, wlew paliwa i spojler na dachu.
   Dzięki nim auto z tyłu i z przodu nie wygląda jak gładki klocek.
   ============================================================ */
'use strict';
const detaleAut = (() => {
  const C = 0x141618, G = 0x1d2023, CHROM = 0xb4babe;
  /* obrys karoserii na wysokości y: od boku przez narożnik; lista punktów [x, z] po jednej stronie, zn = 1 przód, -1 tył */
  function obrys(S, y, e, zn, dl) { const L = S.L, r = []; for (const u of [dl, dl * .72, dl * .46, .26, .19, .13, .08, .04, .012, 0]) { if (u > dl) continue; const x = zn * (L - u), w = S.bok(x, Math.max(y, S.d(x) + .01)); r.push([x + zn * e * (1 - Math.min(1, u / .3)), w + e]); } r[r.length - 1][0] += zn * .014; return r; }
  /* opaska dookoła przodu albo tyłu: od y0 do y1, wystaje o e; z półką u góry i podcięciem u dołu */
  function opaska(P, S, zn, dl, y0, y1, e, kol, polka) {
    const n = Math.max(1, Math.ceil((y1 - y0) / .07)), Y = []; for (let i = 0; i <= n; i++) Y.push(lerp(y0, y1, i / n)); const R = Y.map((y, i) => obrys(S, y, e * (i === 0 ? .72 : i === n ? .86 : 1), zn, dl)), sr = R.map(r => r[r.length - 1]);
    const p = [], q = (a, b, c, d, z) => { const l = [a, b, c, d]; if (zn * z > 0) l.reverse(); const [A, B, C1, D1] = l; p.push(...A, ...B, ...C1, ...A, ...C1, ...D1); };
    for (const z of [-1, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < R[0].length - 1; i++) { const a = R[j][i], b = R[j][i + 1], c = R[j + 1][i + 1], d = R[j + 1][i]; q([b[0], Y[j], z * b[1]], [a[0], Y[j], z * a[1]], [d[0], Y[j + 1], z * d[1]], [c[0], Y[j + 1], z * c[1]], z); }
    for (let j = 0; j < n; j++) { const a = sr[j], b = sr[j + 1]; for (let i = 0; i < 8; i++) { const u = i / 4 - 1, v = (i + 1) / 4 - 1; q([a[0], Y[j], u * a[1]], [a[0], Y[j], v * a[1]], [b[0], Y[j + 1], v * b[1]], [b[0], Y[j + 1], u * b[1]], 1); } }
    if (polka) { const r = R[n], y = y1, w = obrys(S, y1, -.012, zn, dl); for (const z of [-1, 1]) for (let i = 0; i < r.length - 1; i++) q([r[i + 1][0], y, z * r[i + 1][1]], [r[i][0], y, z * r[i][1]], [w[i][0], y + .012, z * w[i][1]], [w[i + 1][0], y + .012, z * w[i + 1][1]], z); const a = r[r.length - 1], b = w[w.length - 1]; for (let i = 0; i < 8; i++) { const u = i / 4 - 1, v = (i + 1) / 4 - 1; q([a[0], y, u * a[1]], [a[0], y, v * a[1]], [b[0] - zn * .03, y + .012, v * b[1]], [b[0] - zn * .03, y + .012, u * b[1]], 1); } }
    /* narożniki cieniowane gładko, krawędzie zostają ostre */
    const g = new THREE.BufferGeometry(), k = rgb(kol), c = []; for (let i = 0; i < p.length; i += 3) c.push(...k); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); P.siatka(zZagieciami(g, 40), new THREE.Matrix4());
  }
  /* tylna szyba kanciastej kabiny: czarna ramka, wycieraczka, druciki ogrzewania i trzecie światło stop */
  function szyba(P, t) {
    const [, , x3, x4, h] = t.kab, y = t.pas - .02, wb = t.sz / 2 * .93, wt = t.sz / 2 * .74, dy = h - .04 - y, dx = x3 - x4, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, f = (u, v, e) => [lerp(x4, x3, v) + nx * e, y + dy * v + ny * e, lerp(wb, wt, v) * u], pas = (u0, u1, v0, v1, e, k) => kwadO(P, f(u0, v0, e), f(u1, v0, e), f(u1, v1, e), f(u0, v1, e), k);
    pas(-.93, .93, .02, .965, .006, 0x0c0d0f); if (t.kab[2] - t.kab[3] > .62) return; for (let i = 0; i < 6; i++) pas(-.74, .74, .24 + i * .095, .244 + i * .095, .0145, 0x33363a);
    const w = (a, b, g) => { const n = 7; for (let i = 0; i < n; i++) { const A = lerp(a[0], b[0], i / n), B = lerp(a[0], b[0], (i + 1) / n), va = lerp(a[1], b[1], i / n), vb = lerp(a[1], b[1], (i + 1) / n); kwadO(P, f(A, va, .03), f(B, vb, .03), f(B, vb + g, .03), f(A, va + g, .03), C); kwadO(P, f(A, va + g, .03), f(B, vb + g, .03), f(B, vb + g, .012), f(A, va + g, .012), C); } }; w([-.06, .115], [.6, .15], .028); walecX(P, ...[0, 1].map(i => f(-.03, .11, .02)[i]), f(-.03, .11, .02)[2], .026, .05, C);
    /* spojler na końcu dachu i trzecie światło stop */
    const X = x3 + .02, Y = h - .012, W = wt * .93; for (const [a, b, c, d, k] of [[[X, Y, -W], [X, Y, W], [X - .17, Y - .03, W * .96], [X - .17, Y - .03, -W * .96], P.lak], [[X - .17, Y - .055, -W * .96], [X - .17, Y - .055, W * .96], [X, Y - .06, W], [X, Y - .06, -W], C], [[X - .17, Y - .03, -W * .96], [X - .17, Y - .03, W * .96], [X - .17, Y - .055, W * .96], [X - .17, Y - .055, -W * .96], P.lak]]) kwadO(P, a, b, c, d, k); plaskie(P, X - .174, Y - .05, .3, .015, 0x6d0f12, -1); for (const z of [-1, 1]) kwadO(P, ...(z > 0 ? [[X, Y, W], [X, Y - .06, W], [X - .17, Y - .055, W * .96], [X - .17, Y - .03, W * .96]] : [[X, Y - .06, -W], [X, Y, -W], [X - .17, Y - .03, -W * .96], [X - .17, Y - .055, -W * .96]]), P.lak);
  }
  function rysuj(P, t, S, kol, dod, Q) {
    if (t.trzy || t === TYPY.bean || dod === 'fun') return; const L = S.L, [, , by, bh] = Q.t, d = S.d(-L), szp = by - bh - .035, wy = S.w(-L) * 2, kLT = t.os[0] - t.kolo - .075 + L, kLP = L - t.os[t.os.length - 1] - t.kolo - .075; P.lak = kol;
    /* tylny zderzak w kolorze auta, czarny dół z odblaskami i wydechem */
    const y1 = Math.min(szp, d + .34), yc = d + .125; opaska(P, S, -1, Math.max(.2, kLT), d + .012, yc, .012, C); opaska(P, S, -1, Math.max(.2, kLT), yc, y1, .022, t.teren || t.skrzynia ? 0x1b1d1f : kol, 1);
    for (const z of [-1, 1]) { plaskieZ(P, -L - .04, d + .045, z * wy * .42, .15, .03, 0x8e1216); }
    if (t !== TYPY.elektryk && t !== TYPY.kometa && t !== TYPY.coupe && !t.buda) for (const z of t.chrom ? [-1, 1] : [1]) { walecX(P, -L - .035, d + .03, z * wy * .3, .032, .09, 0x8d9296); walecX(P, -L - .078, d + .03, z * wy * .3, .023, .01, 0x0b0b0c); }
    /* klapa: szczeliny po bokach, uchwyt z lampkami nad tablicą */
    if (!t.buda && !t.skrzynia) { const g = S.g(-L) - .03; for (const z of [-1, 1]) plaskieZ(P, -L - .021, y1 + .012, z * wy * .488, .008, Math.max(.02, g - y1), C); }
    const uy = Math.min(by + bh * .2, S.g(-L) - .07); plaskie(P, -L - .029, uy - .012, .56, .034, t.teren ? C : kol === 0xf4f5f4 ? G : CHROM, -1); for (const z of [-1, 1]) plaskieZ(P, -L - .031, uy - .009, z * .19, .06, .009, 0xe9e6d8);
    /* przód: niższy zderzak z kratką i światłami przeciwmgłowymi */
    const D = S.d(L); if (t.lampa !== 'pas' && t !== TYPY.kometa && !t.teren) { opaska(P, S, 1, Math.max(.2, kLP), D + .008, D + .055, .02, C); for (const z of [-1, 1]) { latka(P, S, L - .2, L - .035, D + .135, D + .225, z, .006, C); latka(P, S, L - .15, L - .08, D + .15, D + .21, z, .012, 0xcfd6da); } for (let i = 0; i < 3; i++) plaskie(P, L + .0265, D + .045 + i * .03, S.w(L) * 1.16, .006, 0x3a3e42, 1); }
    /* wlew paliwa po prawej stronie, płetwa anteny, krawędź błotników */
    if (!t.buda && t !== TYPY.elektryk) { const x = t.os[0] + .02, y = Math.max(S.luk(x) + .1, S.g(x) - .2), a = .075, b = .068; for (const [x0, x1, u, v] of [[x - a, x + a, y - b, y - b + .006], [x - a, x + a, y + b - .006, y + b], [x - a, x - a + .006, y - b, y + b], [x + a - .006, x + a, y - b, y + b]]) latka(P, S, x0, x1, u, v, 1, .005, C, 1); }
    if (t.kab && !t.buda && !t.tylDach && !t.skrzynia) { const x = t.kab[2] + .2, y = t.linia ? t.kab[4] - .012 : t.kab[4]; for (const z of [-1, 1]) P.trojkat(...(z > 0 ? [[x + .1, y, 0], [x - .07, y, .02], [x - .075, y + .055, 0]] : [[x - .07, y, -.02], [x + .1, y, 0], [x - .075, y + .055, 0]]), C); }
    nadkola(P, t, S, t.teren ? C : kol);
    if (!t.linia && !t.buda) szyba(P, t);
  }
  /* wywinięta krawędź błotników */
  function nadkola(P, t, S, kol) {
    for (const z of [-1, 1]) for (const o of t.os) { const R = t.kolo + .062, f = (a, r, e) => { const x = o - Math.cos(a) * r, y = t.kolo + Math.sin(a) * r; return [x, y, z * (S.bok(x, y) + e)]; }; for (let i = 1; i < 13; i++) { const a = i / 14 * Math.PI, b = (i + 1) / 14 * Math.PI, q = [f(a, R, .012), f(b, R, .012), f(b, R + .03, .004), f(a, R + .03, .004)]; if (z < 0) q.reverse(); kwadO(P, ...q, kol); } }
  }
  /* mały prostokąt na tylnej ścianie, przesunięty w bok o z */
  function plaskieZ(P, x, y, z, w, h, kol) { kwadO(P, [x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2], kol); }
  return { rysuj, nadkola };
})();
