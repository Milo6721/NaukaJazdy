/* ============================================================
   DWA ZABAWNE AUTA — mały zielono-czarny samochód z epoki mini
   z kłódką na drzwiach i niebieski dostawczak na trzech kołach.
   Oba narysowane od zera, bez znaków firmowych.
   ============================================================ */
'use strict';
const BEAN_KOL = 0xa3c614, TRZYK_KOL = 0x2c93d9, BEAN_CZARNY = 0x1b1c1e;
Object.assign(TYPY, {
  bean: { dl: 3.38, sz: 1.6, os: [-1.1, 1.13], kolo: .275, sr: .17, kab: [.83, .46, -1.06, -1.36, 1.46], tylL: [.012, .15, .66, .1], tablP: [1.8, .262], pas: .9, drzwi: 2, drzwi2: [.7, -.34], lampa: 'okragla', atrapa: 0, wb: .93, wt: .78, rog: .09, lus: .53, lusZ: .9, linia: [[.94, .85], [.83, 1.0], [.69, 1.2], [.56, 1.38], [.42, 1.445], [-.3, 1.468], [-.94, 1.452], [-1.12, 1.4], [-1.24, 1.2], [-1.35, .99], [-1.41, .87]], xp: .52, xt: -1.09, xk: -1.35, okno: [.84, -1.12], sl: [-.31], slSz: .055, slKol: 1, prof: [[-1.69, .36, .74, .7], [-1.61, .25, .85, .77], [-1.42, .22, .888, .79], [-1.2, .2, .9, .795], [0, .19, .9, .8], [.8, .19, .885, .795], [1.2, .2, .845, .785], [1.56, .24, .79, .755], [1.69, .34, .69, .69]] },
  trzyk: { dl: 3.5, sz: 1.52, os: [-1.08, 1.2], luki: [-1.08], trzy: 1, kolo: .285, sr: .16, kab: [.72, .3, -1.6, -1.74, 1.52], pas: .92, drzwi: 2, drzwi2: [.62, -.36], lampa: 'okragla', atrapa: 0, tablP: [1.85, .345], wb: .95, wt: .82, rog: .1, linia: [[.84, .86], [.7, 1.04], [.52, 1.28], [.38, 1.44], [.2, 1.51], [-.3, 1.535], [-1.3, 1.53], [-1.56, 1.5], [-1.66, 1.3], [-1.71, 1.05], [-1.73, .88]], xp: .36, xt: -1.57, xk: -1.7, okno: [.72, -.34], sl: [], prof: [[-1.75, .36, .85, .7], [-1.68, .27, .9, .745], [-1.1, .23, .925, .755], [0, .22, .925, .76], [.4, .24, .915, .755], [.72, .32, .885, .74], [1.05, .41, .85, .72], [1.45, .43, .79, .7], [1.66, .44, .755, .69], [1.75, .45, .73, .685]] }
});
Object.assign(FELGI, { bean: 5, trzyk: 5 });
/* okrągły reflektor w chromowanej obręczy; środek w punkcie 0, świeci w stronę +x */
function lampaOkragla(P, x, y, z, r, nakl, kol) {
  const M = new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x, y, z), L = (pts, k, n) => P.siatka(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0] * r, q[1])), n || 28), M, k);
  if (nakl) { L([[0, .031], [.5, .027], [.8, .016]].reverse(), 0xffffff); return; }
  L([[.8, -.2], [1.02, -.1], [1.05, -.02]], kol); L([[1.05, -.02], [1.11, -.01], [1.12, .004], [1.06, .017], [.93, .012]], 0x8f969b); L([[.93, .008], [.8, .016]], 0x4d555b); L([[.8, .016], [.62, .022], [.34, .0285]], 0x8c999f); L([[.34, .0285], [.2, .03], [0, .031]], 0xc9d3d8, 16);
}
/* prostokąt na nosie auta i wytłoczony prostokąt na masce */
function plaskieK(P, x, y, z, w, h, kol) { kwadO(P, [x, y, z + w / 2], [x, y, z - w / 2], [x, y + h, z - w / 2], [x, y + h, z + w / 2], kol); }
function kwadG(P, x0, x1, z, w, S, kol) { const y = (x, q) => { const W = S.w(x), G = S.g(x), a = Math.abs(q); return (a > W * .5 ? lerp(G + .024, G, (a - W * .5) / (W * .42)) : lerp(G + .032, G + .024, a / (W * .5))) + .004; }, n = 10; for (const e of [-w, w]) for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), q = z + e; kwadO(P, [a, y(a, q - .005), q - .005], [a, y(a, q + .005), q + .005], [b, y(b, q + .005), q + .005], [b, y(b, q - .005), q - .005], kol); } }
const beanAuta = {
  lampy: { bean: { x: 1.655, y: .69, z: .6, r: .1 }, trzyk: { x: 1.712, y: .625, z: .545, r: .088 } },
  /* drobiazgi, po których poznaje się dany samochód */
  detale(P, t, S) {
    const L = S.L, c = 0x17191b, chr = 0xa7adb2, X = L + .02;
    if (t === TYPY.bean) {
      /* atrapa: chromowana ramka jak wąs i poziome listwy */
      const w = y => y < .52 ? lerp(.34, .47, (y - .44) / .08) : lerp(.47, .4, (y - .52) / .2), r = (y0, y1, x, m, k) => { const a = w(y0) + m, b = w(y1) + m; kwadO(P, [x, y0, a], [x, y0, -a], [x, y1, -b], [x, y1, b], k); }; for (const [y0, y1] of [[.425, .47], [.47, .52], [.52, .62], [.62, .735]]) r(y0, y1, X + .004, .03, chr); for (const [y0, y1] of [[.448, .48], [.48, .52], [.52, .62], [.62, .712]]) r(y0, y1, X + .009, 0, c); for (let i = 0; i < 9; i++) { const y = .468 + i * .027; pudloP(P, X + .012, y, 0, .01, .007, w(y) * 1.96, 0x5c6166); }
      /* cienkie zderzaki z kłami */
      for (const s of [1, -1]) { for (let i = -7; i < 7; i++) { const a = i / 7, b = (i + 1) / 7, x = q => s * (L + .075 - .16 * q ** 6), z = q => q * .735; const A = [x(a), z(a)], B = [x(b), z(b)], q = (p, y, d) => [p[0] + s * d, y, p[1]]; const f = [[q(A, .33, 0), q(B, .33, 0), q(B, .365, .028), q(A, .365, .028)], [q(A, .365, .028), q(B, .365, .028), q(B, .4, 0), q(A, .4, 0)], [q(A, .4, 0), q(B, .4, 0), q(B, .4, -.03), q(A, .4, -.03)]]; for (const e of f) { if (s > 0) e.reverse(); kwadO(P, ...e, chr); } } for (const z of [-.36, .36]) pudloP(P, s * (L + .105), .31, z, .035, .15, .045, chr); }
      for (const z of [-1, 1]) { /* czarne poszerzenia nad kołami, listwa progu, zawiasy na wierzchu, małe kierunkowskazy */
        for (const o of t.os) for (let i = 0; i < 14; i++) { const R = t.kolo + .065, a = i / 14 * Math.PI, b = (i + 1) / 14 * Math.PI, f = (q, e, d) => { const x = o + Math.cos(q) * (R + e), y = t.kolo + Math.sin(q) * (R + e); return [x, y, z * (S.bok(kl(x, -L + .02, L - .02), Math.max(.3, y)) + d)]; }, q = [f(a, -.02, .03), f(b, -.02, .03), f(b, .042, .006), f(a, .042, .006)]; if (z > 0) q.reverse(); kwadO(P, ...q, c); }
        latka(P, S, -.76, .78, x => S.d(x) + .012, x => S.d(x) + .045, z, .012, chr); for (const y of [.46, .74]) pudloP(P, .725, y, z * (S.bok(.72, y) + .012), .06, .035, .03, BEAN_KOL); walecX(P, L - .035, .5, z * .6, .034, .04, 0xe07a12); latka(P, S, -1.02, .95, .872, .884, z, .008, chr);
      }
      walecP(P, -1.42, .72, -(S.bok(-1.42, .72) + .012), .042, .03, chr, 18); /* korek wlewu */ pudloP(P, -L - .012, .62, 0, .02, .03, .34, chr); for (const z of [-.2, .22]) { const a = [.88, .915, z], b = [.62, 1.245, z + .3]; kwadO(P, [a[0], a[1], a[2] - .008], [a[0], a[1], a[2] + .008], [b[0], b[1], b[2] + .008], [b[0], b[1], b[2] - .008], c); kwadO(P, [a[0], a[1], a[2] + .008], [a[0], a[1], a[2] - .008], [b[0], b[1], b[2] - .008], [b[0], b[1], b[2] + .008], c); }
      /* skobel i mosiężna kłódka na drzwiach kierowcy */
      { const x = -.27, y = .66, z = -(S.bok(x, y) + .012); pudloP(P, x - .01, y, z, .17, .035, .012, 0x8d9398); pudloP(P, x + .03, y - .012, z - .012, .05, .06, .016, 0x6d7276); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI, p = q => [x - .02 + Math.cos(q) * .026, y - .035 + Math.sin(q) * .04]; const [ax, ay] = p(a), [bx, by] = p(b); pudloP(P, (ax + bx) / 2, (ay + by) / 2 - .007, z - .03, .014, .016, .012, 0xd5dadd); } pudloP(P, x - .02, y - .098, z - .03, .078, .064, .03, 0xc79a2e); pudloP(P, x - .02, y - .077, z - .0465, .012, .02, .004, 0x2a2113); }
      return; }
    /* trzykołowiec: szeroki, płaski nos z dwiema niskimi kratkami, a pod nim jedno koło pośrodku */
    const B = TRZYK_KOL, cb = 0x1c6fa8; for (const z of [-1, 1]) {
      plaskieK(P, X - .005, .505, z * .235, .33, .062, c); for (let i = 0; i < 13; i++) pudloP(P, X + .002, .536, z * .235 - .15 + i * .025, .012, .056, .011, 0xc3c8cc); pudloP(P, X + .002, .57, z * .235, .014, .008, .34, 0xc3c8cc); pudloP(P, X + .002, .502, z * .235, .014, .008, .34, 0xc3c8cc);
      walecX(P, L - .055, .5, z * .565, .043, .06, 0x8f969b); walecX(P, L - .05, .5, z * .565, .034, .075, 0xe8780c);
      latka(P, S, -1.66, 1.2, .712, .72, z, .006, cb); latka(P, S, -1.6, -.46, .955, .962, z, .004, cb);
      /* klamki i zawiasy drzwi */ pudloP(P, -.24, .79, z * (S.bok(-.24, .79) + .014), .12, .024, .022, chr); for (const y of [.42, .8]) pudloP(P, .635, y, z * (S.bok(.63, y) + .008), .03, .05, .018, B);
      /* płaskie przetłoczenie na masce */ kwadG(P, .92, 1.62, z * .3, .19, S, cb);
    }
    walecX(P, L + .004, .655, 0, .03, .02, chr);
    /* półka zderzaka: zawija się z nosa na boki i ginie przed drzwiami */
    { const T = [], n = 30; for (let i = -n; i <= n; i++) { const a = Math.abs(i) / n, sg = i < 0 ? -1 : 1; let x, z, w; if (a < .4) { const u = a / .4, R = S.w(L) + .02; x = L + .075 - .05 * u ** 5; z = R * u; w = 1; } else { const u = (a - .4) / .6; x = lerp(L - .02, .42, u); w = 1 - u ** 1.6; z = S.bok(Math.min(x, L - .03), .47) + .075 * w - (a < .46 ? .012 : 0); } T.push([x, z * sg, w]); }
      for (let i = 0; i < T.length - 1; i++) { const p = q => { const t = T[q], [x, z, w] = t, dn = Math.abs(z) < S.w(L) ? 1 : 0, ix = dn ? L - .06 : x, iz = dn ? z * .97 : Math.sign(z) * (Math.abs(z) - .085 * w - .02); return [[ix, .455 + .02 * w, iz], [x, .435, z], [x - (dn ? .01 : 0), .385 + .03 * (1 - w), z * (dn ? 1 : .995)], [ix, .33 + .06 * (1 - w), iz]]; }, a = p(i), b = p(i + 1); for (let k = 0; k < 3; k++) for (const e of [[a[k], a[k + 1], b[k + 1], b[k]], [b[k], b[k + 1], a[k + 1], a[k]]]) kwadO(P, ...e, B); } }
    pudloP(P, -L - .03, .36, 0, .05, .06, 1.36, chr); pudloP(P, -L - .02, .62, 0, .014, .46, .012, c); pudloP(P, -L - .03, .8, .07, .03, .02, .09, chr); for (const z of [-.24, .2]) { const a = [.8, .925, z], b = [.55, 1.22, z + .27]; for (const q of [.008, -.008]) kwadO(P, [a[0], a[1], a[2] - q], [a[0], a[1], a[2] + q], [b[0], b[1], b[2] + q], [b[0], b[1], b[2] - q], c); }
  },
  geo(typ, kol) {
    return rysujAuto(typ, kol, 'fun', kol);
  },
  /* czarna maska to osobna blacha leżąca na nadwoziu, węższa od błotników i lekko zwężona ku przodowi */
  maska(t) {
    if (this.mG) return this.mG; const S = t.S, P = new Partia(), X0 = .915, X1 = 1.635, n = 14, sz = x => lerp(.62, .47, (x - X0) / (X1 - X0)), y = (x, z) => { const W = S.w(x), G = S.g(x), a = Math.abs(z); return (a > W * .5 ? lerp(G + .024, G, (a - W * .5) / (W * .42)) : lerp(G + .032, G + .024, a / (W * .5))) + .008; }, zs = [-1, -.72, -.4, 0, .4, .72, 1];
    for (let i = 0; i < n; i++) { const a = lerp(X0, X1, i / n), b = lerp(X0, X1, (i + 1) / n), A = sz(a), B = sz(b), p = (x, w, f) => [x, y(x, w * f), w * f]; for (let j = 0; j < 6; j++) kwadO(P, p(a, A, zs[j]), p(a, A, zs[j + 1]), p(b, B, zs[j + 1]), p(b, B, zs[j]), BEAN_CZARNY); for (const s of [-1, 1]) { const q = [p(a, A, s), p(b, B, s)], e = [q[0], q[0].map((v, i) => (i === 1 ? v - .016 : v)), q[1].map((v, i) => (i === 1 ? v - .016 : v)), q[1]]; if (s < 0) e.reverse(); kwadO(P, ...e, BEAN_CZARNY); } }
    { const B = sz(X1); for (let j = 0; j < 6; j++) { const a = [X1, y(X1, B * zs[j]), B * zs[j]], b = [X1, y(X1, B * zs[j + 1]), B * zs[j + 1]]; kwadO(P, [a[0], a[1] - .02, a[2]], a, b, [b[0], b[1] - .02, b[2]], BEAN_CZARNY); } }
    pudloP(P, 1.59, y(1.59, 0) + .002, 0, .05, .012, .05, 0xa7adb2); pudloP(P, 1.25, y(1.25, 0) + .001, 0, .62, .006, .045, 0x232427); return (this.mG = zZagieciami(P.geometria(), 28));
  },
  zrob(typ, kol) {
    const t = TYPY[typ], G = new THREE.Group(), h = t.sz / 2, L = t.dl / 2, c = new THREE.Mesh(geoAuta(typ, kol), MATP.lakier), U = G.userData = { t, dl: t.dl, sz: t.sz, kola: [], nadwozie: c, kol, [typ]: true }; c.castShadow = c.receiveShadow = true; G.add(c);
    for (const x of t.os) for (const z of t.trzy && x > 0 ? [0] : [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(geoKolo(t.kolo, t.sr, 0, 5), MATP.kolo); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, z * (h - .115)); G.add(q); U.kola.push({ q, k, przod: x > 0 }); }
    /* każda lampa wisi na zawiasie u góry, bo za nimi mogą być wyrzutnie */
    const D = this.lampy[typ]; if (!D.g) { const P = new Partia(); lampaOkragla(P, 0, -D.r, 0, D.r, 0, kol); D.g = P.geometria(); } U.lampyB = [-1, 1].map(s => { const m = new THREE.Mesh(D.g, MATP.lakier); m.position.set(D.x, D.y + D.r, s * D.z); c.add(m); return m; });
    if (typ === 'bean') { const m = U.maska = new THREE.Mesh(this.maska(t), MATP.lakier); m.castShadow = true; c.add(m); }
    dodajSwiatla(G, L, h, 0, 0, t); tablice(G, typ === 'bean' ? 'MR BEAN' : 'NAUKA 03'); return G;
  }
};
