/* ============================================================
   NOWE AUTA — czerwone BMW X4, Hyundai i20 i inne prawdziwe modele.
   Gładkie nadwozia pochodzą z siatek w js/auta/, które robi
   narzedzia/auta_sdf.py. Koła, światła i znaczki powstają tutaj.
   Te auta ma każdy: są w „Twoje auta” i jeżdżą po ulicach.
   ============================================================ */
'use strict';
Object.assign(TYPY, {
  bmwx4: { dl: 4.752, sz: 1.92, os: [-1.369, 1.495], kolo: .372, sr: .27, kab: [1.05, .25, -1.75, -2.2, 1.62], pas: 1.115, lus: .67, felga: 'dwojne', prof: [[-2.37, .4, .9, .8], [-2.2, .3, 1.12, .9], [-1.36, .28, 1.17, .96], [0, .28, 1.12, .9], [1, .28, 1.11, .9], [1.5, .27, 1.07, .945], [2.12, .28, .97, .88], [2.37, .36, .7, .76]], tabl: [[2.374, .47, 1], [-2.306, .80, -1]] },
  i20: { dl: 4.04, sz: 1.775, os: [-1.39, 1.19], kolo: .312, sr: .215, kab: [.9, .12, -1.35, -1.9, 1.45], pas: 1.0, lus: .53, felga: 'turbina', prof: [[-2.02, .36, .8, .74], [-1.85, .28, 1.03, .84], [-1.39, .26, 1.05, .885], [0, .26, .995, .84], [.85, .26, .99, .84], [1.19, .25, .95, .87], [1.75, .24, .84, .82], [2.01, .32, .62, .7]], tabl: [[2.012, .455, 1], [-2.020, .43, -1]] },
  octavia: { dl: 4.69, sz: 1.83, os: [-1.246, 1.44], kolo: .325, sr: .225, kab: [1.05, .2, -1.2, -2.1, 1.47], pas: 1.0, lus: .65, felga: 'cienkie', prof: [[-2.34, .36, .75, .76], [-2.2, .28, 1.02, .85], [-1.25, .26, 1.03, .90], [0, .26, 1, .868], [1.05, .26, .985, .868], [1.44, .25, .945, .895], [2.1, .24, .84, .84], [2.34, .32, .6, .72]], tabl: [[2.342, .43, 1], [-2.266, .74, -1]] },
  fiat500: { dl: 3.57, sz: 1.63, os: [-1.195, 1.105], kolo: .292, sr: .195, kab: [.93, .27, -1.08, -1.65, 1.49], pas: .985, lus: .47, felga: 'retro', prof: [[-1.77, .34, .7, .66], [-1.6, .27, .97, .75], [-1.2, .25, 1.01, .805], [0, .25, .98, .77], [.9, .25, .96, .77], [1.1, .25, .93, .80], [1.55, .25, .79, .74], [1.77, .34, .58, .6]], tabl: [[1.776, .47, 1], [-1.732, .62, -1]] },
  mustang: { dl: 4.79, sz: 1.916, os: [-1.17, 1.55], kolo: .35, sr: .26, kab: [.9, .1, -.8, -2.05, 1.38], pas: .96, lus: .54, felga: 'pary', kolFelgi: 0x3a3e42, prof: [[-2.39, .34, .72, .8], [-2.2, .27, .98, .88], [-1.17, .25, .99, .945], [0, .25, .955, .885], [1, .25, .95, .89], [1.55, .24, .9, .925], [2.15, .24, .79, .87], [2.39, .32, .58, .77]], tabl: [[2.390, .36, 1], [-2.374, .53, -1]] }
});
const NOWE_PAL = [0, SZYBA, 0x101113, 0x33373a, 0x8a0c14, 0xf4f8fa, 0xb9bdc0, 0x0b0b0c, 0x060607, 0xaeb3b7, 0, 0x1e6fc0];
const noweAuta = {
  D: {}, G: {}, sw: {}, kl: {},
  jest: typ => !!(window.AUTA_DANE && window.AUTA_DANE[typ]),
  dane(typ) { return this.D[typ] || (this.D[typ] = [suv.czesc(AUTA_DANE[typ].a, true), ...(AUTA_DANE[typ].b ? [suv.czesc(AUTA_DANE[typ].b, false)] : [])]); },
  geo(typ, kol) {
    const C = this.dane(typ), n = C.reduce((a, c) => a + c.k.length, 0), p = new Float32Array(n * 3), q = new Float32Array(n * 3), w = new Float32Array(n * 3), I = [], pal = NOWE_PAL.map((e, i) => rgb(i ? e : kol)), kl2 = rgb(SUV_KLOSZ); let o = 0;
    for (const c of C) { p.set(c.p, o * 3); q.set(c.q, o * 3); for (let i = 0; i < c.k.length; i++) w.set(c.k[i] === 5 && c.p[i * 3] < 0 ? kl2 : pal[c.k[i]], (o + i) * 3); for (const i of c.t) I.push(i + o); o += c.k.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  },
  nakladka(typ, f, e) { const c = this.dane(typ)[0], p = []; for (let i = 0; i < c.t.length; i += 3) { const v = [c.t[i], c.t[i + 1], c.t[i + 2]]; if (!f(c.k[v[0]], c.p[v[0] * 3], c.p[v[0] * 3 + 1], c.p[v[0] * 3 + 2])) continue; for (const j of v) for (let m = 0; m < 3; m++) p.push(c.p[j * 3 + m] + c.q[j * 3 + m] * e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; },
  /* opona z obłym bokiem i rowkami, obręcz z rantem, tarcza hamulca i ramiona według wzoru */
  kolo(typ, zn) {
    const t = TYPY[typ], id = typ + zn; if (this.kl[id]) return this.kl[id]; const P = new Partia(), R = t.kolo, w = t.sr / 2, F = (t.obr || .69) * R, O = new THREE.Matrix4().makeRotationX(Math.PI / 2), lat = (pr, kol, n) => P.siatka(new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(q[0], q[1])), n || 48), O, kol), m = (a, b) => [F + (R - F) * a, w * b];
    lat([m(.02, -.9), m(.06, -.97), m(.28, -1), m(.58, -.99), m(.82, -.92), m(.95, -.8), m(1, -.64), m(1, -.39), m(.93, -.38), m(.93, -.32), m(1, -.31), m(1, -.035), m(.93, -.03), m(.93, .03), m(1, .035), m(1, .31), m(.93, .32), m(.93, .38), m(1, .39), m(1, .64), m(.95, .8), m(.82, .92), m(.58, .99), m(.28, 1), m(.06, .97), m(.02, .9)], 0x17181a, 52);
    lat([[F - .006, -w * .84], [F - .018, -w * .7], [F - .022, 0], [F - .018, w * .7], [F - .010, w * .9]], 0x101113, 44); lat([[F - .022, w * .72], [F - .006, w * .915], [F + .0025, w * .96], [F + .0065, w * .93], [F, w * .88]], t.rant || 0xa4a9ad, 52);
    lat([[0, .045], [F * .66, .045], [F * .66, .03], [0, .03]], 0x26282a, 36); lat([[0, .052], [.09, .052], [.094, .045]], 0x141517, 24); this.ramiona(P, O, t, F - .010, w); const g = P.geometria(); if (zn < 0) g.rotateY(Math.PI); return (this.kl[id] = g);
  },
  ramiona(P, O, t, F, w) {
    const ex = (pts, y0, gr, kol, f) => { const S = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))); P.siatka(new THREE.ExtrudeGeometry(S, { depth: gr, bevelEnabled: f > 0, bevelSize: f, bevelThickness: f, bevelSegments: 1, curveSegments: 4 }), new THREE.Matrix4().makeTranslation(0, 0, y0), kol); }, bg = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    const kr = (a, b, w0, w1) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; return [[a[0] - nx * w0, a[1] - ny * w0], [b[0] - nx * w1, b[1] - ny * w1], [b[0] + nx * w1, b[1] + ny * w1], [a[0] + nx * w0, a[1] + ny * w0]]; }, zz = w * .62, C = 0x17191b, J = 0x9da2a6, el = (a, b, w0, w1, k1, k2) => { ex(kr(a, b, w0 * 1.3, w1 * 1.3), zz - .034, .036, k2 || C, 0); ex(kr(a, b, w0, w1), zz, .012, k1 || J, .0016); };
    const s = (r, y0, y1, k) => P.siatka(new THREE.CylinderGeometry(r, r, y1 - y0, 26), O.clone().setPosition(0, 0, (y0 + y1) / 2), k), f = t.felga;
    if (f === 'dwojne') for (let i = 0; i < 5; i++) { const m = i / 5 * TAU + .3; for (const e of [-1, 1]) { const v = bg(F * .56, m + e * .10); el(bg(.035, m + e * .5), v, .0135, .0105); el(v, bg(F, m + e * .10 - .10), .0088, .0074); el(v, bg(F, m + e * .10 + .12), .0088, .0074); } }
    else if (f === 'turbina') for (let i = 0; i < 5; i++) { const m = i / 5 * TAU + .2, a = bg(.03, m), b = bg(F, m - .20), c = bg(F, m + .16), d = bg(F * .55, m + .10); ex([bg(.045, m - .7), bg(F * .55, m - .13), b, bg(F, m - .06), bg(F * .5, m + .02), bg(.045, m + .1)], zz - .026, .036, J, .002); el(bg(.045, m + .4), c, .012, .008, 0x2a2d30); void a; void d; }
    else if (f === 'cienkie') for (let i = 0; i < 10; i++) { const m = i / 10 * TAU; el(bg(.035, m), bg(F, m), .0105, .0078, t.kolFelgi || J); }
    else if (f === 'retro') { for (let i = 0; i < 8; i++) { const m = i / 8 * TAU; el(bg(.04, m), bg(F * .98, m), .016, .024, 0xd9dcdd, 0x9a9fa3); } lamR(F * .62, .012); }
    else for (let i = 0; i < 5; i++) { const m = i / 5 * TAU; for (const e of [-1, 1]) el(bg(.04, m + e * .4), bg(F, m + e * .13), .0125, .0095, t.kolFelgi || J); }
    function lamR(r, d) { P.siatka(new THREE.TorusGeometry(r, d, 8, 36), new THREE.Matrix4().makeTranslation(0, 0, zz), 0xc4c8ca); }
    s(.050, zz - .03, zz + .014, t.kolFelgi || 0x9ea3a7); s(.030, zz, zz + .018, t.dekiel || 0x1a1c1e); s(.024, zz, zz + .0186, 0x8d9195); s(.019, zz, zz + .0191, t.dekiel2 || 0x202326); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; P.siatka(new THREE.CylinderGeometry(.0075, .0075, .012, 6), O.clone().setPosition(Math.cos(a) * .040, Math.sin(a) * .040, zz + .012), 0x55595d); }
  },
  zrob(typ, kol) {
    const t = TYPY[typ], G = new THREE.Group(); suv.materialy(); const c = new THREE.Mesh(geoAuta(typ, kol), MATP.lakierM), U = G.userData = { t, dl: t.dl, sz: t.sz, kola: [], nadwozie: c, kol, nowe: true }; c.castShadow = c.receiveShadow = true; G.add(c); if (!t.S) t.S = ksztalt(t);
    for (const x of t.os) for (const s of [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(this.kolo(typ, s), MATP.felga); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, s * (t.sz / 2 - .012 - t.sr / 2)); G.add(q); U.kola.push({ q, k, przod: x > 0 }); }
    const N = (f, e) => this.nakladka(typ, f, e), W = this.sw[typ] || (this.sw[typ] = { stop: N((k, x) => k === 4 && x < 0, .003), refl: N((k, x) => k === 5 && x > 0, .0015), wst: N((k, x, y, z) => k === 5 && x < 0 && z > 0, .002), lewy: N((k, x, y, z) => (k === 5 || k === 4) && z < 0 && Math.abs(z) > (x > 0 ? .0 : t.sz * .3), .003), prawy: N((k, x, y, z) => (k === 5 || k === 4) && z > 0 && Math.abs(z) > (x > 0 ? .0 : t.sz * .3), .003) });
    for (const [n, m] of [['stop', MATP.stop], ['wst', MATP.wst], ['lewy', MATP.kier], ['prawy', MATP.kier], ['refl', MATP.reflektor]]) { const s = U[n] = new THREE.Mesh(W[n], m); s.visible = false; G.add(s); }
    const s = new THREE.Mesh(geoLamp.snop || (geoLamp.snop = new THREE.PlaneGeometry(11, 26)), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(t.dl / 2 + 12.6, .05, .6); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(s); tablice(G, t.rej || 'NAUKA 20'); lzejsze.dodaj(G); return G;
  }
};
