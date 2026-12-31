/* ============================================================
   MALOWANIE AUT — pasy i napisy elki, taksówki, kuriera i karetki.
   Tak jak w radiowozie wycina się je prosto w blasze, więc nic
   nie odstaje i nie miga. Do tego kogut taksówki i światła karetki.
   ============================================================ */
'use strict';
const malowanie = {
  M: new Map(), kog: {},
  /* litery, których nie ma w napisie POLICJA; z wypukłych kawałków w kwadracie o wysokości 1 */
  litera(z) {
    const t = .2, W = .62, c = .12, R = (a, b, d, e) => [[a, b], [d, b], [d, e], [a, e]], P = (a, b) => [[W - t, a], [W - c, a], [W, a + c], [W, b - c], [W - c, b], [W - t, b]], L = (a, b) => P(a, b).map(([x, y]) => [W - x, y]).reverse(), sk = (a, b, d, e, w) => [[a, b], [a + w, b], [d + w, e], [d, e]], g = .16;
    return { N: [R(0, 0, t, 1), R(W - t, 0, W, 1), [[t, .62], [t, 1], [t, 1], [W - t, .38], [W - t, 0], [W - t, 0]].filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1])], U: [R(0, c, t, 1), R(W - t, c, W, 1), [[0, c], [c, 0], [W - c, 0], [W, c], [W, t], [0, t]]], K: [R(0, 0, t, 1), [[t, .36], [t, .64], [W - t, 1], [W + .03, 1]], [[t + .10, .50], [t + .22, .64], [W + .05, 0], [W - t + .02, 0]]], Z: [R(0, 0, W, g), R(0, 1 - g, W, 1), sk(0, g, W - .24, 1 - g, .24)], D: [R(0, 0, t, 1), P(0, 1), R(t, 0, W - t, g), R(t, 1 - g, W - t, 1)], Y: [R(W / 2 - t / 2, 0, W / 2 + t / 2, .46), [[W / 2 - t / 2, .40], [W / 2 + .02, .46], [.22, 1], [0, 1]], [[W / 2 - .02, .46], [W / 2 + t / 2, .40], [W, 1], [W - .22, 1]]],
      T: [R(0, 1 - g, W, 1), R(W / 2 - t / 2, 0, W / 2 + t / 2, 1 - g)], X: [sk(0, 0, W - .23, 1, .23), sk(W - .23, 0, 0, 1, .23)], R: [R(0, 0, t, 1), R(t, 1 - g, W - t, 1), R(t, .38, W - t, .38 + g), P(.38, 1), [[t + .06, .38], [t + .28, .38], [W + .03, 0], [W - .20, 0]]], E: [R(0, 0, t, 1), R(t, 0, W - .04, g), R(t, .42, W - .1, .42 + g), R(t, 1 - g, W - .04, 1)], S: [L(.42, 1), P(0, .58), R(t, 1 - g, W, 1), R(0, 0, W - t, g), R(t, .42, W - t, .42 + g)], M: [R(0, 0, .18, 1), R(.60, 0, .78, 1), [[.18, .66], [.18, 1], [.45, .5], [.39, .28]], [[.39, .28], [.33, .5], [.60, 1], [.60, .66]]], B: [R(0, 0, t, 1), P(0, .56), P(.44, 1), R(t, 0, W - t, g), R(t, .42, W - t, .42 + g), R(t, 1 - g, W - t, 1)] }[z] || policja.litera(z);
  },
  /* napis ustawiony wokół środka: h = wysokość liter, sx = szerokość, pochył = kursywa */
  napis(tekst, h, sx, poch) { const K = [], sz = { I: .2, A: .71, L: .56, M: .78, K: .66, R: .65, ' ': .3 }; let x = 0; for (const z of tekst) { if (z !== ' ') for (const p of this.litera(z)) K.push(p.map(([a, b]) => [(x + a + b * (poch || 0)) * h * sx, (b - .5) * h])); x += (sz[z] || .62) + .15; } const s = (x - .15) * h * sx / 2; return K.map(p => p.map(([a, b]) => [a - s, b])); },
  /* kolor firmy kurierskiej zależy od lakieru, żeby każdy gracz widział to samo */
  nrFirmy: kol => Math.abs(Math.round((kol >> 3) + kol)) % 4,
  firma(kol) { return [[0xffcc00, 0x1b1c1e], [0x5a2a86, 0xffffff], [0xd4141b, 0xffffff], [0x1f7a3a, 0xffffff]][this.nrFirmy(kol)]; },
  wzory(typ, dod, kol) {
    const id = typ + dod + (dod === 'kurier' ? this.nrFirmy(kol) : ''); if (this.M.has(id)) return this.M.get(id); const W = [], t = TYPY[typ], zb = t.sz / 2 * .62, dodaj = (P, f, w, k) => { for (const p of P) W.push(policja.wzor(p, f, w, k)); };
    for (const s of [-1, 1]) { const f = (x, y) => [s * x, y], bok = (x, y, z, nx, ny, nz) => z * s > zb && nz * s > .25, X = P => P.map(p => p.map(([a, b]) => [s * a, b])), N = (n, h, sx, x, y, k, poch) => dodaj(this.napis(n, h, sx, poch).map(p => p.map(([a, b]) => [a + s * x, b + y])), f, bok, k);
      if (dod === 'L') { const [a, b] = [t.os[0] + t.kolo + .085, t.os[1] - t.kolo - .085]; dodaj(X([[[a, .560], [b, .545], [b, .690], [a, .705]]]), f, bok, 0x0d4fa3); N('NAUKA JAZDY', .078, 1.25, (a + b) / 2, .626, 0xf6f8f9); }
      else if (dod === 'taxi') { const y0 = t.pas - .345; for (let i = 0; i < 26; i++) for (const j of [0, 1]) if ((i + j) % 2) { const x = -.86 + i * .066; dodaj(X([[[x, y0 + j * .042], [x + .066, y0 + j * .042], [x + .066, y0 + .042 + j * .042], [x, y0 + .042 + j * .042]]]), f, bok, 0x15171a); } N('TAXI', .125, 1.35, .32, y0 - .10, 0x15171a); }
      else if (dod === 'kurier') { const [k, lt] = this.firma(kol); dodaj(X([[[-2.60, .70], [-1.02, .70], [-.46, 2.02], [-2.60, 2.02]], [[-.92, .70], [-.80, .70], [-.24, 2.02], [-.36, 2.02]]]), f, bok, k); N('KURIER', .25, 1.18, -1.62, 1.52, lt, .16); N('EKSPRES', .10, 1.25, -1.72, 1.27, lt, .16); }
      else if (dod === 'karetka') { dodaj(X([[[-2.60, .86], [1.18, .86], [1.18, 1.03], [-2.60, 1.03]], [[1.18, .86], [2.30, .80], [2.30, .90], [1.18, 1.03]]]), f, bok, 0xd01a1e); dodaj(X([[[-2.60, 1.05], [1.18, 1.05], [1.18, 1.085], [-2.60, 1.085]]]), f, bok, 0xcdf000); N('AMBULANS', .235, 1.2, -1.02, 1.56, 0xd01a1e); }
    }
    if (dod === 'karetka') { const tyl = (x, y, z, nx) => x < -2.3 && nx < -.35; dodaj([[[-.95, .93], [.95, .93], [.95, 1.03], [-.95, 1.03]]], (x, y, z) => [z, y], tyl, 0xd01a1e); }
    if (dod === 'kurier') { const [k] = this.firma(kol), tyl = (x, y, z, nx) => x < -2.3 && nx < -.35; dodaj([[[-.95, .98], [.95, .98], [.95, 1.24], [-.95, 1.24]]], (x, y, z) => [z, y], tyl, k); }
    this.M.set(id, W); return W;
  },
  ma: dod => dod === 'L' || dod === 'taxi' || dod === 'kurier' || dod === 'karetka',
  /* to, co stoi na dachu */
  dach(G, typ, dod) {
    const t = TYPY[typ], U = G.userData; if (dod === 'taxi') {
      if (!this.kog.taxi) { const c = plotno(256, 80), g = c.getContext('2d'); g.fillStyle = '#f7f3e2'; g.fillRect(0, 0, 256, 80); g.fillStyle = '#15171a'; g.font = "800 62px 'Barlow Semi Condensed',Arial"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 128, 43, 220); const x = tekstura(c, false), m = new THREE.MeshLambertMaterial({ map: x, emissive: 0x6a6656, emissiveMap: x }), b = new THREE.MeshLambertMaterial({ color: kolLin(0xf2eedd) }), p = new THREE.Shape([[-.085, 0], [.085, 0], [.052, .135], [-.052, .135]].map(q => new THREE.Vector2(...q))), bryla = new THREE.ExtrudeGeometry(p, { depth: .46, bevelEnabled: true, bevelSize: .010, bevelThickness: .012, bevelSegments: 2 }); bryla.translate(0, 0, -.23); const pl = new THREE.PlaneGeometry(.40, .105), a = Math.atan2(.033, .135), q1 = pl.clone(), q2 = pl; q1.rotateX(-a); q1.rotateY(Math.PI / 2); q1.translate(.081, .068, 0); q2.rotateX(-a); q2.rotateY(-Math.PI / 2); q2.translate(-.081, .068, 0); const st = new THREE.BoxGeometry(.20, .028, .50); this.kog.taxi = [[bryla, b], [q1, m], [q2, m], [st, new THREE.MeshLambertMaterial({ color: kolLin(0x1a1c1e) })]]; }
      const K = new THREE.Group(); for (const [g, m] of this.kog.taxi) { const s = new THREE.Mesh(g, m); s.castShadow = true; K.add(s); } K.position.set(-.28, t.kab[4] + .006, 0); U.nadwozie.add(K); U.taxi = K; }
    if (dod === 'karetka') { const P = new Partia(), y = t.kab[4]; pudloP(P, .72, y - .02, 0, .34, .07, 1.34, 0x202326); pudloP(P, .72, y + .05, 0, .16, .10, .34, 0xeef1f2); const b = new THREE.Mesh(P.geometria(), MATP.lakier); b.castShadow = true; U.nadwozie.add(b); const s = new THREE.Mesh(this.kog.sz || (this.kog.sz = (() => { const Q = new Partia(); for (const z of [-.42, .42]) pudloP(Q, .72, y + .05, z, .28, .125, .48, 0xffffff); for (const z of [-.62, .62]) pudloP(Q, -2.40, y - .03, z, .16, .10, .22, 0xffffff); return Q.geometria(); })()), this.kog.m || (this.kog.m = new THREE.MeshStandardMaterial({ color: kolLin(0x2a63d6), roughness: .25, transparent: true, opacity: .82 }))); U.nadwozie.add(s); U.kog = new THREE.Mesh(this.kog.sz, MATP.niebieskie); U.kog.scale.set(1.002, 1.002, 1.002); U.kog.visible = false; G.add(U.kog); }
  }
};
