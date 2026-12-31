/* ============================================================
   HELIKOPTER — wygląd śmigłowca z helikopter mode.
   Kadłub to gładka bryła rozpięta na przekrojach, a szyby to jej pola,
   więc leżą dokładnie na niej. Płozy stoją na wysokości zero.
   Osie: x = przód, y = góra, z = prawa strona.
   ============================================================ */
'use strict';
const HEL = { dl: 7.6, sz: 2.7, wirnik: 5.35, os: [.15, 3.62], ogon: [-7.12, 3.32, .2], dzialo: [3.35, .62, 0], bomba: [.1, .98, 1.72] };
/* przekroje kadłuba: [x, dół, góra, połowa szerokości, jak bardzo kanciasty] */
const HEL_KADLUB = [[4.28, 1.16, 1.3, .06, 2], [4.12, .96, 1.56, .4, 2.1], [3.75, .8, 1.86, .68, 2.3], [3.2, .7, 2.22, .88, 2.5], [2.4, .63, 2.56, 1, 2.8], [1.3, .6, 2.68, 1.05, 3.2], [-.3, .6, 2.68, 1.05, 3.2], [-1.4, .74, 2.62, .97, 2.8], [-2.2, 1.06, 2.5, .72, 2.4], [-3, 1.46, 2.36, .43, 2.1], [-4.5, 1.7, 2.26, .27, 2], [-6.3, 1.88, 2.22, .18, 2], [-7.3, 1.96, 2.14, .06, 2]];
const HEL_SILNIK = [[1.5, 2.5, 2.62, .3, 2.4], [1.25, 2.5, 2.98, .52, 2.6], [.6, 2.5, 3.2, .62, 3], [-.9, 2.5, 3.18, .6, 3], [-1.8, 2.4, 2.98, .48, 2.6], [-2.7, 2.3, 2.6, .24, 2.2]];

/* gładka powłoka między przekrojami; pole(x, kat) mówi, do której partii trafia dany kawałek */
function helPowloka(S, nX, nK, pole) {
  const L = S.length, sr = (i, j, t) => { const q = k => S[Math.max(0, Math.min(L - 1, k))][j], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
  const X = []; for (let i = 0; i < L - 1; i++) { const n = Math.max(1, Math.round(Math.abs(S[i][0] - S[i + 1][0]) / nX)); for (let j = 0; j < n; j++) { const t = j / n; X.push([lerp(S[i][0], S[i + 1][0], t), sr(i, 1, t), sr(i, 2, t), Math.max(.02, sr(i, 3, t)), lerp(S[i][4], S[i + 1][4], t)]); } } X.push(S[L - 1]);
  const moc = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e), P = X.map(([x, d, g, w, e]) => Array.from({ length: nK + 1 }, (_, k) => { const a = k / nK * TAU; return [x, (d + g) / 2 + moc(Math.cos(a), e) * (g - d) / 2, moc(Math.sin(a), e) * w]; }));
  const N = P.map((r, i) => r.map((p, k) => { const a = P[Math.min(P.length - 1, i + 1)][k], b = P[Math.max(0, i - 1)][k], c = r[(k + 1) % nK], d = r[(k - 1 + nK) % nK], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1; return n.map(q => -q / l); }));
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < nK; k++) { const [Q, kol] = pole((X[i][0] + X[i + 1][0]) / 2, (k + .5) / nK * 360), b = Q.p.length / 3, r = rgb(kol); for (const [a, c] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]) { Q.p.push(...P[a][c]); Q.n.push(...N[a][c]); Q.u.push(P[a][c][0] / 3.4, (P[a][c][1] + P[a][c][2] * .6) / 3.4); Q.c.push(...r); } Q.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
}
/* bomba: gruby korpus, żółty pas i stateczniki */
function helBomba(P, x, y, z, s) {
  const r = q => q * s, C = 0x4a5138; ruraC(P, [x - r(.62), y, z], [x + r(.35), y, z], r(.2), r(.21), C, 18); ruraC(P, [x + r(.35), y, z], [x + r(.68), y, z], r(.21), r(.13), C, 18); ruraC(P, [x + r(.68), y, z], [x + r(.86), y, z], r(.13), r(.03), 0x2a2c26, 18); ruraC(P, [x + r(.3), y, z], [x + r(.36), y, z], r(.216), r(.216), 0xd9a915, 18); ruraC(P, [x - r(.62), y, z], [x - r(1.12), y, z], r(.2), r(.07), C, 18);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; pudC(P, x - r(1.02), y + Math.sin(a) * r(.17), z + Math.cos(a) * r(.17), r(.34), r(.22), r(.018), 0x3a4030, -a + Math.PI / 2); } ruraC(P, [x - r(1.04), y, z], [x - r(1.2), y, z], r(.215), r(.215), 0x3a4030, 18);
}
const helGeo = {};
/* wspólne bryły i materiały: drugi helikopter w multiplayerze nic już nie liczy */
function helCzesci() {
  if (helGeo.gotowe) return helGeo; const F = 0xffffff, C = 0x23251f, M = 0x5b5e56, SZ = 0x18222b, env = MATP.lakier.envMap; let P = new Partia(), Q = new Partia(); const S = new Partia(), siatka = (n, p, uv) => { const g = p.geometria(); if (uv) uvZBoku(g, 3.4); helGeo[n] = g; };
  helGeo.moro = new THREE.MeshStandardMaterial({ vertexColors: true, map: texMoro(), roughness: .72, metalness: .12, envMap: env, envMapIntensity: .45, side: THREE.DoubleSide }); helGeo.stal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .55, envMap: env, envMapIntensity: .7, side: THREE.DoubleSide });
  /* kadłub i szyby: kat 0 to góra, 90 prawa burta, 180 spód */
  helPowloka(HEL_KADLUB, .11, 72, (x, a) => { const b = a > 180 ? 360 - a : a, przod = x > 2.3 && x < 3.86, sz = przod ? b > 7 + kl(3.1 - x, 0, 1) * 9 && b < 84 - kl(x - 3.3, 0, 1) * 34 && !(Math.abs(x - 2.98) < .055 && b > 30) : x > 1.25 && x < 2.18 ? b > 47 && b < 88 : x > -.75 && x < 1 ? b > 52 && b < 84 && !(Math.abs(x - .12) < .055) : x > 3.35 && x < 3.95 && b > 112 && b < 152; const dol = x > 3.15 && x < 3.8 && b > 108 && b < 150; return sz || dol ? [S, SZ] : [P, F]; });
  helPowloka(HEL_SILNIK, .13, 40, () => [P, 0xf4f4ec]);
  /* ramy szyb, linie drzwi i klamki */
  for (const s of [-1, 1]) {
    for (const x of [1.12, -.88]) pudC(Q, x, 1.62, s * 1.052, .022, 1.62, .012, C); pudC(Q, .12, .84, s * 1.035, 2, .022, .012, C); pudC(Q, .12, 2.42, s * .985, 2.05, .045, .03, C); pudC(Q, .86, 1.5, s * 1.065, .16, .035, .03, M);
    /* wloty silnika, wydechy z rozgrzaną końcówką, kratki */
    ruraC(Q, [1.3, 2.86, s * .36], [1.42, 2.84, s * .36], .17, .19, C, 20); ruraC(Q, [1.36, 2.85, s * .36], [1.425, 2.84, s * .36], .15, .15, 0x050505, 20); ruraC(Q, [-1.3, 2.86, s * .5], [-1.95, 2.96, s * .86], .17, .19, 0x3c352e, 20); ruraC(Q, [-1.9, 2.952, s * .832], [-1.962, 2.962, s * .866], .16, .165, 0x0a0705, 20); for (let i = 0; i < 6; i++) pudC(Q, .3 - i * .16, 2.98, s * .615, .1, .035, .02, C);
    /* płozy: rury z podgiętym przodem i łukowe wsporniki */
    ruraC(Q, [-1.75, .055, s * 1.2], [2.35, .055, s * 1.2], .055, .055, C, 12); ruraC(Q, [2.35, .055, s * 1.2], [2.78, .16, s * 1.2], .055, .05, C, 12); ruraC(Q, [2.78, .16, s * 1.2], [3, .36, s * 1.2], .05, .035, C, 12); for (const x of [1.65, -.95]) { ruraC(Q, [x, .06, s * 1.2], [x, .34, s * 1.12], .045, .045, C, 10); ruraC(Q, [x, .34, s * 1.12], [x, .6, s * .8], .045, .045, C, 10); ruraC(Q, [x, .6, s * .8], [x, .7, s * .4], .045, .045, C, 10); pudC(Q, x, .06, s * 1.2, .5, .02, .16, M); }
    pudC(Q, 1.55, .4, s * 1.16, .62, .03, .2, M);
    /* krótkie skrzydło z wyrzutnią rakiet i zaczepem na bombę */
    pudC(P, .1, 1.36, s * 1.45, .72, .09, 1.1, 0xf0f0e8, s * .08); pudC(Q, .1, 1.24, s * 1.36, .5, .16, .07, C); pudC(Q, .1, 1.22, s * HEL.bomba[2], .5, .14, .07, C); ruraC(P, [-.62, 1.02, s * 1.36], [.72, 1.02, s * 1.36], .16, .16, 0xe4e4da, 20); ruraC(Q, [.72, 1.02, s * 1.36], [.76, 1.02, s * 1.36], .165, .165, C, 20); ruraC(Q, [-.7, 1.02, s * 1.36], [-.62, 1.02, s * 1.36], .11, .16, C, 20);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 6, r = i === 6 ? 0 : .1; ruraC(Q, [.74, 1.02 + Math.sin(a) * r, s * 1.36 + Math.cos(a) * r], [.772, 1.02 + Math.sin(a) * r, s * 1.36 + Math.cos(a) * r], .036, .036, 0x060606, 10); ruraC(Q, [.7, 1.02 + Math.sin(a) * r, s * 1.36 + Math.cos(a) * r], [.785, 1.02 + Math.sin(a) * r, s * 1.36 + Math.cos(a) * r], .02, .004, 0x9b2c1c, 8); }
    /* statecznik poziomy z małymi płetwami */
    pudC(P, -5.35, 2.06, s * .82, .62, .06, 1.3, 0xeeeee6); pudC(P, -5.42, 2.14, s * 1.47, .7, .52, .05, 0xeeeee6, 0, 0, -.12); ruraC(Q, [2.9, .84, s * .72], [2.98, .82, s * .74], .09, .09, C, 14);
  }
  pudC(Q, 3.05, 2.27, 0, 1.45, .05, .06, C, 0, 0, -.42);
  /* statecznik pionowy, ogon i czerwone końcówki */
  wytlocz(P, [[-6.05, 2.12], [-6.75, 3.7], [-7.42, 3.86], [-7.5, 3.66], [-7.12, 2.1]], -.055, .055, 0xf0f0e8); wytlocz(P, [[-6.35, 1.98], [-6.95, 1.36], [-7.3, 1.34], [-7.2, 2.06]], -.045, .045, 0xf0f0e8); ruraC(Q, [-7.12, 3.32, -.08], [-7.12, 3.32, .2], .12, .1, M, 16); ruraC(Q, [-6.92, 1.4, 0], [-7.42, 1.22, 0], .03, .02, C, 8); for (let i = 0; i < 4; i++) ruraC(Q, [-2.9 - i * .85, 2.36 - i * .045, 0], [-2.98 - i * .85, 2.36 - i * .045, 0], .06, .06, C, 8);
  /* maszt, tarcza sterująca, piasta */
  ruraC(Q, [.15, 3.1, 0], [.15, 3.64, 0], .1, .075, M, 18); ruraC(Q, [.15, 3.24, 0], [.15, 3.3, 0], .27, .27, C, 24); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; ruraC(Q, [.15 + Math.cos(a) * .22, 3.28, Math.sin(a) * .22], [.15 + Math.cos(a) * .16, 3.6, Math.sin(a) * .16], .018, .018, M, 8); }
  /* działko pod nosem, kamera, anteny, przewód nad szybą */
  P.siatka(new THREE.SphereGeometry(.25, 20, 14), new THREE.Matrix4().setPosition(3.35, .7, 0), 0xdadad0); for (const z of [-.06, .06]) { ruraC(Q, [3.45, .62, z], [4.35, .52, z], .034, .026, C, 12); ruraC(Q, [4.3, .525, z], [4.42, .512, z], .038, .038, 0x111210, 12); } ruraC(Q, [3.92, .93, 0], [4.02, .86, 0], .13, .13, C, 18); ruraC(S, [4.02, .86, 0], [4.03, .853, 0], .1, .1, SZ, 18);
  pudC(Q, -2.2, 2.62, 0, .34, .24, .03, C, 0, 0, .3); ruraC(Q, [2.2, .62, 0], [2.02, .28, 0], .014, .006, C, 6); ruraC(Q, [-3.3, 1.44, 0], [-3.7, 1.02, 0], .014, .006, C, 6); ruraC(Q, [3.62, 1.98, 0], [3.95, 2.22, 0], .02, .008, C, 6);
  siatka('kadlub', P, false); siatka('osprzet', Q); siatka('szyby', S);
  /* łopaty: lekki skręt i opadanie, końce żółte */
  P = new Partia(); for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationY(i * Math.PI / 2), l = (x, w, h, kol, y, rx) => { const g = new THREE.BoxGeometry(w, h, .3); P.siatka(g, m.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, -.012)).setPosition(x, y, 0)), kol); }; l(.42, .62, .09, M, .01, 0); l(2.72, 4.1, .035, 0x24261f, -.025, .06); l(5.02, .5, .034, 0xd0a21a, -.055, .04); l(5.31, .08, .034, 0x24261f, -.06, .04); } ruraC(P, [0, -.1, 0], [0, .1, 0], .2, .17, C, 20); ruraC(P, [0, .1, 0], [0, .17, 0], .12, .06, M, 16); siatka('wirnik', P);
  P = new Partia(); for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationZ(i * Math.PI / 2), l = (y, h, kol) => P.siatka(new THREE.BoxGeometry(.17, h, .025), m.clone().multiply(new THREE.Matrix4().setPosition(0, y, 0)), kol); l(.45, .66, 0x24261f); l(.86, .16, 0xd9d9d2); l(.98, .1, 0xc4161c); } ruraC(P, [0, 0, -.08], [0, 0, .07], .1, .08, M, 14); siatka('smiglo', P);
  P = new Partia(); helBomba(P, 0, 0, 0, 1); siatka('bomba', P);
  /* rozmyta tarcza wirnika przy pełnych obrotach */
  { const n = 256, c = plotno(n), g = c.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, n * .04, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(24,26,22,.5)'); q.addColorStop(.12, 'rgba(24,26,22,.24)'); q.addColorStop(.86, 'rgba(24,26,22,.15)'); q.addColorStop(.885, 'rgba(205,165,40,.3)'); q.addColorStop(.975, 'rgba(205,165,40,.26)'); q.addColorStop(1, 'rgba(24,26,22,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); helGeo.tarcza = new THREE.MeshBasicMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, side: THREE.DoubleSide }); helGeo.plyta = new THREE.PlaneGeometry(2, 2); }
  /* szachownica lotnicza */
  { const c = plotno(128), g = c.getContext('2d'); g.fillStyle = '#c4161c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.fillRect(8, 8, 56, 56); g.fillStyle = '#c4161c'; g.fillRect(64, 8, 56, 56); g.fillRect(8, 64, 56, 56); g.fillStyle = '#fff'; g.fillRect(64, 64, 56, 56); g.fillRect(0, 0, 128, 8); g.fillStyle = '#c4161c'; g.fillRect(0, 0, 72, 8); helGeo.szach = new THREE.MeshLambertMaterial({ map: tekstura(c), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); }
  helGeo.gotowe = true; return helGeo;
}
/* rejestracja namalowana na belce ogonowej z obu stron */
function helNapis(G, t) {
  const U = G.userData; if (U.rejH === t) return; U.rejH = t; const c = plotno(512, 96), g = c.getContext('2d'); g.font = "700 84px 'Barlow Semi Condensed',Arial"; g.fillStyle = '#f1efe2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 52, 500); const m = new THREE.MeshLambertMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); if (U.napH) { for (const p of U.napH) { p.material.map.dispose(); p.material.dispose(); p.material = m; } return; }
  U.napH = [-1, 1].map(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.75, .33), m); p.position.set(-4.35, 2, s * .315); p.rotation.y = (s > 0 ? 0 : Math.PI) + .062; U.nadwozie.add(p); return p; });
}
/* cały śmigłowiec z tymi samymi polami co auto z zrobAuto, ale blacha się nie gnie */
function zrobHeli(A) {
  const K = helCzesci(), G = new THREE.Group(), g0 = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g0.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
  const N = new THREE.Mesh(g0, MATP.lakier), U = G.userData = { t: { kolo: .34, dl: HEL.dl, sz: HEL.sz }, dl: HEL.dl, sz: HEL.sz, kola: [], nadwozie: N, kol: 0x5c6345, pancerny: true, heli: true, obr: 0, kr: 0 }, dodaj = (g, m, cien) => { const q = new THREE.Mesh(g, m); q.castShadow = cien !== false; q.receiveShadow = cien !== false; N.add(q); return q; }; G.add(N);
  dodaj(K.kadlub, K.moro); dodaj(K.osprzet, K.stal); dodaj(K.szyby, MATP.lakier); const W = U.W = dodaj(K.wirnik, K.stal); W.position.set(HEL.os[0], HEL.os[1], 0); const O = U.O = dodaj(K.smiglo, K.stal); O.position.set(...HEL.ogon); U.bomby = [-1, 1].map(s => { const b = dodaj(K.bomba, K.stal); b.position.set(HEL.bomba[0], HEL.bomba[1] - .06, s * HEL.bomba[2]); b.scale.setScalar(.8); return b; });
  const T = U.T = dodaj(K.plyta, K.tarcza, false); T.rotation.x = -Math.PI / 2; T.position.set(HEL.os[0], HEL.os[1] - .03, 0); T.scale.setScalar(HEL.wirnik); T.renderOrder = 5; const t = U.To = dodaj(K.plyta, K.tarcza, false); t.position.set(HEL.ogon[0], HEL.ogon[1], HEL.ogon[2] + .01); t.renderOrder = 5; T.visible = t.visible = false;
  for (const s of [-1, 1]) { const q = dodaj(K.plyta, K.szach, false); q.scale.setScalar(.2); q.position.set(-2.55, 1.94, s * .6); q.rotation.y = (s > 0 ? 0 : Math.PI) + .4; }
  /* światła: lewe czerwone, prawe zielone, białe z tyłu i migające czerwone pod spodem */
  const sw = (m, l) => { const s = swiatlo(m, l); N.add(s); return s; }; U.poz = [sw(helKol(0xff2416), [[.42, 1.36, -2.01, .1, .07, .05]]), sw(helKol(0x1fe05a), [[.42, 1.36, 2.01, .1, .07, .05]]), sw(MATP.reflektor, [[-7.52, 3.76, 0, .06, .08, .06]])]; U.blysk = sw(helKol(0xff2416), [[-.4, .56, 0, .16, .1, .16], [-.55, 3.22, 0, .14, .1, .14]]); U.refl = sw(MATP.reflektor, [[2.985, .82, -.74, .02, .13, .13], [2.985, .82, .74, .02, .13, .13]]); for (const n of ['stop', 'wst', 'lewy', 'prawy']) { U[n] = new THREE.Object3D(); U[n].visible = false; }
  const s = new THREE.Mesh(new THREE.PlaneGeometry(16, 30), MATP.snopH || (MATP.snopH = MATP.snop.clone())); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(18, .05, 0); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(s); if (A) for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A.userData[k]; G.visible = false; return G;
}
const helKolory = {}, helKol = k => { if (!helKolory[k]) { const c = kolLin(k); c.multiplyScalar(2.4); helKolory[k] = new THREE.MeshBasicMaterial({ color: c }); } return helKolory[k]; };
/* obroty 0..1: wirniki kręcą się prawdziwie szybko, a przy pełnych obrotach widać rozmytą tarczę */
function ruszajHeli(U, obr, dt, noc) {
  U.obr = obr; U.kr += obr * 27 * dt; U.W.rotation.y = -U.kr; U.O.rotation.z = -U.kr * 4.7; const w = kl((obr - .45) / .4, 0, 1); U.T.visible = U.To.visible = w > .02; U.O.visible = w < .9; const t = performance.now() % 1300; U.blysk.visible = obr > .1 && t < 110; for (const p of U.poz) p.visible = noc || pogoda.rodzaj === 'mgla' || pogoda.rodzaj === 'burza'; U.refl.visible = obr > .1;
}
