/* ============================================================
   KOKPIT AUTA MGS — wnętrze widziane z miejsca kierowcy.
   Biała listwa biegnie jedną falą: z drzwi, pod ekranem i na drugie
   drzwi. Z zewnątrz przez szyby widać prostsze wnętrze z mgs-auto.js,
   a tutaj wszystko jest zamknięte: drzwi, słupki, podłoga i tył.
   ============================================================ */
'use strict';
const mgsKokpit = {
  G: null, wl: false,
  KOL: { biel: 0xd3d6d8, ciem: 0x24282e, mat: 0x464d56, tkan: 0x545c66, podl: 0x343a42, czar: 0x07090c, met: 0xb4bcc4 },
  /* jak bardzo deska wygina się do kierowcy; tak samo jak ekrany w mgs.js */
  wz: z => .10 * (z / .75) ** 2,
  /* wnętrze drzwi: jak daleko od środka auta jest ścianka */
  bok: x => .815 - .045 * (x / 1.1) ** 2,
  /* przekrój deski dla danego z: górna półka, obudowa ekranu, biała listwa, spód aż do podłogi */
  deska(z) {
    const w = this.wz(z), q = Math.min(1, Math.abs(z) / .8), h = -.018 * q * q;
    return { gora: [[1.42, .74 + h, z], [1.30, .826 + h, z], [1.14, .892 + h, z], [.99 - w * .5, .934 + h, z], [.895 - w, .962 + h * .3, z], [.848 - w, .972, z], [.822 - w, .972, z], [.810 - w, .966, z], [.812 - w, .959, z]], ekran: [[.818 - w, .961, z], [.742 - w, .792, z]], listwa: [[.745 - w, .794, z], [.722 - w, .789, z], [.660 - w, .785, z], [.622 - w, .780, z], [.602 - w, .771, z], [.592 - w, .756, z], [.594 - w, .738, z], [.606 - w, .725, z], [.626 - w, .718, z]], spod: [[.626 - w, .718, z], [.690 - w, .706, z], [.775 - w, .668, z], [.850 - w * .8, .595, z], [.905 - w * .5, .490, z], [.950, .370, z], [.985, .285, z]] };
  },
  /* przekrój drzwi: górny brzeg, tkanina, podłokietnik i dół; s = strona, a = wysunięcie podłokietnika */
  drzwi(x, s) {
    const b = this.bok(x), a = gladko(-1.02, -.70, x) * lerp(1, .42, gladko(.10, .66, x)), yA = .655 + .108 * gladko(.02, .60, x), P = l => l.map(([d, y]) => [x, y, s * (b - d)]);
    return { brzeg: P([[-.07, .79], [-.035, .862], [-.008, .874], [.018, .871], [.032, .856], [.034, .842]]), tkan: P([[.034, .842], [.026, .815], [.022, .785], [.024, yA + .050], [.030, yA + .032]]), listwa: P([[.030, yA + .032], [.030 + .045 * a, yA + .024], [.030 + .100 * a, yA + .019], [.030 + .135 * a, yA + .008], [.030 + .150 * a, yA - .010], [.030 + .143 * a, yA - .032], [.030 + .110 * a, yA - .048], [.034, yA - .062]]), dol: P([[.034, yA - .062], [.026, yA - .11], [.024, .46], [.034, .37], [.065, .315], [.12, .288]]) };
  },
  /* dolne części są w cieniu, a przy podłodze widać odblask niebieskich listew */
  cien(g) {
    const p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i)); let f = lerp(.62, 1, gladko(.29, .80, y)); if (y < .72) f *= lerp(1, .60, gladko(.62, .98, x)); if (z > .60 && y < .64) f *= .86; if (n.getY(i) < -.3) f *= .72; const b = gladko(.50, .30, y) * .020; c.setXYZ(i, c.getX(i) * f + b * .22, c.getY(i) * f + b * .62, c.getZ(i) * f + b); }
    return g;
  },
  szew(P, pkt, kol) { const C = new THREE.CatmullRomCurve3(pkt.map(q => new THREE.Vector3(...q))), n = Math.round(C.getLength() / .017), g = new THREE.CylinderGeometry(.0011, .0011, .0088, 5), o = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Vector3(1, 1, 1); for (let i = 0; i < n; i++) { const f = (i + .5) / n; q.setFromUnitVectors(o, C.getTangentAt(f)); P.siatka(g, new THREE.Matrix4().compose(C.getPointAt(f), q, e), kol); } },
  rura(P, pkt, r, kol, n) { P.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(q => new THREE.Vector3(...q))), n || 60, r, 7), new THREE.Matrix4(), kol === undefined ? 0xffffff : kol); },
  buduj() {
    const K = this.KOL, P = new Partia(), B = new Partia(), J = new Partia(), D = [], os = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
    for (const z of os(-.84, .84, 44)) D.push(this.deska(z)); const D2 = os(-.792, .792, 44).map(z => this.deska(z)); loft(P, D.map(d => d.gora), K.ciem, false, 50); loft(B, D.map(d => d.ekran), K.czar, false, 50); loft(P, D2.map(d => d.listwa), K.biel, false, 80); loft(P, D.map(d => d.spod), K.mat, false, 60);
    { const l = os(-.78, .78, 30), f = (z, x, y) => [x - this.wz(z), y, z]; this.rura(J, l.map(z => f(z, .6225, .7165)), .0032, undefined, 90); this.szew(P, l.map(z => f(z, .640, .7845)), 0x7d868e); this.szew(P, l.map(z => f(z, .860, .9715)), 0x59626b); this.rura(B, l.map(z => f(z, .8145, .9735)), .0026, K.met, 90); }
    /* nawiewy: wąska szczelina z listewkami w białej listwie po obu stronach konsoli */
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = s * (.335 + i * .030), w = this.wz(z); pudR(B, .5935 - w, .7475, z, .006, .017, .024, .003, 0x14171b); pudR(B, .5905 - w, .7475, z, .004, .003, .024, .0015, K.met); }
    for (const s of [-1, 1]) {
      const X = os(1.22, -1.16, 56), R = X.map(x => this.drzwi(x, s)); loft(P, R.map(r => r.brzeg), K.ciem, false, 60); loft(P, R.map(r => r.tkan), K.tkan, false, 60); loft(P, R.map(r => r.listwa), K.biel, false, 80); loft(P, R.map(r => r.dol), K.mat, false, 60);
      const L = os(.72, -.98, 34), pkt = (x, i, dz, dy) => { const q = this.drzwi(x, s), [a, b] = i; const v = q[a][b]; return [v[0], v[1] + (dy || 0), v[2] - s * (dz || 0)]; }; this.rura(J, L.map(x => pkt(x, ['listwa', 0], .003, .002)), .0030, undefined, 80); this.szew(P, L.map(x => pkt(x, ['listwa', 3], .001, .002)), 0x7d868e); this.szew(P, L.map(x => pkt(x, ['brzeg', 3], .002, .001)), 0x59626b);
      /* świetlny wiatr: trzy cienkie linie płyną po tkaninie od ekranu do tyłu */
      for (let e = 0; e < 3; e++) this.rura(J, os(.66 - e * .05, -.70 + e * .16, 26).map((x, i) => { const f = i / 26, y = .834 - e * .014 - (.012 + e * .004) * Math.sin(f * Math.PI * 1.5 + e * .5); return [x, y, s * (this.bok(x) - .0275)]; }), .0012, 0xffffff, 60);
      /* klamka, przyciski szyb i głośnik */
      { const x = .20, z = s * (this.bok(x) - .040); pudR(B, x, .806, z, .118, .020, .010, .005, K.met, [0, 0, -.05]); pudR(B, x - .004, .806, z + s * .008, .135, .032, .012, .006, 0x0c0e11, [0, 0, -.05]); } for (let i = 0; i < 4; i++) { const x = -.02 - i * .046, q = this.drzwi(x, s).listwa[2]; pudR(B, x, q[1] + .003, q[2] + s * .012, .034, .008, .030, .003, 0x15181c); pudR(J, x, q[1] + .0076, q[2] + s * .012, .014, .0012, .0022, .0004, 0x9fd4ff); }
      { const x = .42, z = s * (this.bok(x) - .030), k = new THREE.Matrix4().makeTranslation(x, .47, z); for (const [r, h, c] of [[.082, .0040, K.met], [.076, .012, 0x101317]]) P.siatka(new THREE.CylinderGeometry(r, r, h, 40).rotateX(Math.PI / 2), k, c); for (let r = .012; r < .070; r += .012) B.siatka(new THREE.TorusGeometry(r, .0016, 5, 34), new THREE.Matrix4().makeTranslation(x, .47, z - s * .007), 0x2b3138); J.siatka(new THREE.TorusGeometry(.0865, .0018, 6, 50), k, 0xffffff); }
      /* słupek przedni, krawędź dachu i słupek za fotelem */
      const tor = [[1.26, .800, .862, .043], [1.08, .915, .832, .041], [.84, 1.058, .792, .039], [.62, 1.182, .752, .038], [.44, 1.272, .720, .038], [.27, 1.332, .696, .041], [.08, 1.362, .682, .046], [-.5, 1.385, .672, .050], [-1.25, 1.350, .668, .050]], S = tor.map(([x, y, z, w], i) => { const a = tor[Math.max(0, i - 1)], b = tor[Math.min(tor.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), n = new THREE.Vector3(0, -s * .30, -s).cross(t).normalize().multiplyScalar(-s), m = new THREE.Vector3().crossVectors(t, n).normalize().multiplyScalar(s), q = []; for (let j = 0; j <= 10; j++) { const e = (j / 10 - .5) * Math.PI * 1.15; q.push([0, 1, 2].map(k => [x, y, s * z][k] + m.getComponent(k) * Math.sin(e) * w * .82 - (k === 2 ? s : k === 1 ? .35 : 0) * Math.cos(e) * w * .42)); } return q; }); loft(P, S, 0xaeb3b7, false, 70); pudR(P, -.86, 1.09, s * .742, .10, .68, .040, .019, 0xaeb3b7, [s * -.22, 0, .30]);
    }
    pudR(P, .13, 1.372, 0, .10, .035, 1.36, .016, 0xaeb3b7); /* dach za głową kierowcy */ { const D3 = []; for (const x of os(.10, -1.25, 10)) D3.push(os(-.69, .69, 14).map(z => [x, 1.396 - .030 * (z / .69) ** 2 - .05 * gladko(-.6, -1.25, x), z])); loft(P, D3, 0x8f959a, false, 70); }
    /* podłoga z dywanikiem i tylna ściana */
    { const F = []; for (const x of os(1.06, -1.12, 20)) F.push(os(-.80, .80, 18).map(z => [x, .284 + .012 * Math.abs(z / .8) ** 6, z])); loft(P, F, K.podl, false, 60); for (const s of [-1, 1]) { pudR(P, .50, .291, s * .455, .78, .014, .44, .007, 0x414951); this.rura(P, [[.86, .299, s * .25], [.86, .299, s * .66], [.14, .299, s * .66], [.14, .299, s * .25]].map((q, i, a) => q), .0015, 0x4a545e, 20); this.rura(J, os(.92, -.70, 18).map(x => [x, .322, s * (this.bok(x) - .078)]), .0030, undefined, 50); }
      const T = []; for (const z of os(-.80, .80, 20)) T.push([[-.90, .28, z], [-.955, .55, z], [-1.02, .80, z], [-1.06, .872, z], [-1.12, .882, z], [-1.30, .870, z]]); loft(P, T, K.mat, false, 50); }
    mgsAuto.konsola(P, J); mgsAuto.fotele(P, J, [.37]); return [this.cien(P.geometria()), B.geometria(), J.geometria()];
  },
  zrob() {
    if (this.G) return this.G; const [a, b, c] = this.buduj(), G = this.G = new THREE.Group(), st = o => { const m = doKabiny(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, envMap: MATP.lakier ? MATP.lakier.envMap : null }, o))), f = m.onBeforeCompile; /* przyciemniony dach: słońce kładzie się tu miękko, bez ostrych plam */ m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('float kS=kSlonce(vKab);', 'float kS=mix(.16,.42,kSlonce(vKab));'); }; m.customProgramCacheKey = () => 'kokpit'; return m; }, W = mgs.G.userData.mg.wnetrze;
    const m = new THREE.Mesh(a, st({ roughness: .68, metalness: 0, envMapIntensity: .55 })), n = new THREE.Mesh(b, st({ roughness: .22, metalness: .25, envMapIntensity: 1 })), l = new THREE.Mesh(c, W.userData.led); m.receiveShadow = true; for (const q of [m, n, l]) q.frustumCulled = false; G.add(m, n, l);
    /* znak marki świeci między mapą a kamerą cofania */
    const z = new THREE.Mesh(new THREE.PlaneGeometry(.086, .086), this.mZ = new THREE.MeshBasicMaterial({ map: mgsAuto.znak(), transparent: true, toneMapped: false, color: 0xbfe4ff })); z.position.set(.7685, .878, .145); z.rotation.set(0, -Math.PI / 2, 0); const R = new THREE.Group(); R.add(z); z.rotateX(-.467); G.add(R); G.visible = false; W.add(G); return G;
  },
  /* z blachy zostają tylko przednie błotniki, bo tylko je widać znad deski */
  blacha(g) { const u = g.userData; if (!u.ixK) { const I = g.index, p = g.attributes.position, n = g.attributes.normal, a = I ? I.array : Uint32Array.from({ length: p.count }, (_, i) => i), o = []; u.ix0 = I; for (let i = 0; i < a.length; i += 3) { let x = 9, y = 9, ny = 0; for (let j = 0; j < 3; j++) { x = Math.min(x, p.getX(a[i + j])); y = Math.min(y, p.getY(a[i + j])); ny += n.getY(a[i + j]) / 3; } if (x > 1.12 && y > .55 && ny > .1) o.push(a[i], a[i + 1], a[i + 2]); } u.ixK = new THREE.BufferAttribute(new a.constructor(o), 1); } if (g.index !== u.ixK) g.setIndex(u.ixK); },
  pokaz(tak) {
    if (!mgs.G || !tak && !this.wl) return; const M = mgs.G.userData.mg, W = M.wnetrze; if (tak) { this.zrob(); this.blacha(mgs.G.userData.nadwozie.geometry); } this.wl = tak; this.G.visible = tak; W.children[0].visible = W.children[1].visible = !tak; M.szyby.visible = M.pl.visible = M.sk.visible = !tak;
  }
};
