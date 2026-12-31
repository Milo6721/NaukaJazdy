/* ============================================================
   PLAC MANEWROWY — sprawdzenie auta (maska, płyny, światła),
   wzniesienie i kolejne etapy egzaminu praktycznego.
   ============================================================ */
'use strict';
/* ---------- wzniesienie ---------- */
const GORKA = { z: -18, pol: 2.1, start: -24.4, od: -19, szczyt: -5, dol: 5, kon: 19, h: 1.4, meta: 23.6 };
/* wysokość podjazdu w punkcie placu (współrzędne względem środka placu) */
function profilGorki(x) { const G = GORKA, g = t => { t = kl(t, 0, 1); return t < .12 ? t * t / .24 : t > .88 ? .88 - (1 - t) * (1 - t) / .24 : t - .06; }; return x < G.dol ? G.h * g((x - G.od) / (G.szczyt - G.od)) / .88 : G.h * g((G.kon - x) / (G.kon - G.dol)) / .88; }
function budujGorke(x0, z0) {
  const G = GORKA, P = partia('droga', x0, z0 + G.z), M = partia('mur', x0, z0 + G.z), n = 76, z1 = z0 + G.z - G.pol, z2 = z0 + G.z + G.pol; P.b = P.b || [];
  for (let i = 0; i < n; i++) { const a = lerp(G.od, G.kon, i / n), b = lerp(G.od, G.kon, (i + 1) / n), ya = .032 + profilGorki(a), yb = .032 + profilGorki(b), A = x0 + a, B = x0 + b; P.czworokat([A, ya, z1], [A, ya, z2], [B, yb, z2], [B, yb, z1], 0xf2f0ec, [a / 8, 0, a / 8, .5, b / 8, .5, b / 8, 0]); for (let k = 0; k < 4; k++) P.b.push(0, -1);
    for (const [z, zn] of [[z1, -1], [z2, 1]]) { const e = zn * .16, g = .14, q = (h, zz) => [[A, h === 0 ? 0 : ya + g, zz], [B, h === 0 ? 0 : yb + g, zz]]; const [d0, d1] = q(0, z + e), [g0, g1] = q(1, z + e), i0 = [A, ya, z], i1 = [B, yb, z], w0 = [A, ya + g, z], w1 = [B, yb + g, z]; if (zn > 0) { M.czworokat(d0, d1, g1, g0, 0xb9b6ae); M.czworokat(w0, g0, g1, w1, 0xf3c72b); M.czworokat(i1, i0, w0, w1, 0xb9b6ae); } else { M.czworokat(d1, d0, g0, g1, 0xb9b6ae); M.czworokat(g0, w0, w1, g1, 0xf3c72b); M.czworokat(i0, i1, w1, w0, 0xb9b6ae); } } }
  /* linie: gdzie się zatrzymać i gdzie kończy się podjazd */
  const L = partia('linie', x0, z0 + G.z); for (const x of [-9.2, -2.2]) { const a = x - .1, b = x + .1; L.czworokat([x0 + a, .045 + profilGorki(a), z1 + .1], [x0 + a, .045 + profilGorki(a), z2 - .1], [x0 + b, .045 + profilGorki(b), z2 - .1], [x0 + b, .045 + profilGorki(b), z1 + .1], 0xf6f6ef); }
  for (const zn of [-1, 1]) dodajPrzeszkode({ x: x0 + (G.od + G.kon) / 2, z: z0 + G.z + zn * (G.pol + .1), k: 0, w: G.kon - G.od, d: .2, niski: 1, siatka: 1 });
}
const naPlacu = () => gra.typ === 'luk' || gra.typ === 'gorka' || gra.typ === 'kontrola' || gra.typ === 'garaz';
/* ustawia auto na nawierzchni placu: wysokość, pochylenie i siła ściągająca w dół */
function poPlacu(g) {
  const x = g.x - PLAC.x, z = g.z - PLAC.z, c = Math.cos(g.k), w = d => (Math.abs(z - GORKA.z) < GORKA.pol + .6 ? profilGorki(x + c * d) : 0), a = w(1.26), b = w(-1.22); g.wys = .03 + (a + b) / 2; g.pochyl = Math.atan2(a - b, 2.48); g.spad = Math.sin(g.pochyl);
}
const wzniesienie = {
  faza: 0, x0: 0, stoi: 0,
  ustaw() { this.faza = 0; this.stoi = 0; gracz.ustaw(PLAC.x + GORKA.start, PLAC.z + GORKA.z, 0); poPlacu(gracz); if (gracz.manual) { gracz.bieg = gracz.nowy = 0; gracz.galka = [...KULISA[0]]; gracz.galka0 = KULISA[0]; } znacznik.visible = false; },
  /* wystarczy zatrzymać się na podjeździe: ręczny zaciąga się sam i puszcza, gdy silnik pociągnie auto w górę */
  krok(dt) {
    const g = gracz, x = g.x - PLAC.x, V = Math.abs(g.v);
    if (this.faza === 0) {
      this.gdzie = g.spad > .03; if (x > GORKA.szczyt + 1) { this.faza = 9; sedzia.blad('gorkaMijana', null, .01); ui.komunikat('Za daleko. Zatrzymaj się jeszcze na podjeździe.', 'zle', 3500); this.odNowa(); return; }
      this.stoi = this.gdzie && V < .15 ? this.stoi + dt : 0; if (this.stoi > .35) { this.faza = 1; this.x0 = g.x; g.trzyma = true; g.v = 0; dzwiek.dobrze(); ui.komunikat('Stoisz, ręczny jest zaciągnięty. ' + (g.manual && g.nowy !== 1 ? 'Wrzuć jedynkę i dodaj gazu.' : 'Teraz dodaj gazu.'), 'ok', 6000); }
    } else if (this.faza === 1) {
      if (g.trzyma && g.gaz > .4 && !g.zgasl && (!g.manual || g.bieg === 1 && !g.zmiana)) { g.trzyma = false; dzwiek.stuk(.08); }
      if (g.x < this.x0 - .2) { this.faza = 9; sedzia.blad('cofniecie', null, .01); this.odNowa(); return; } if (g.zgasl) { this.faza = 9; sedzia.blad('zgasl', null, .01); this.odNowa(); return; }
      if (x > -1) { this.faza = 2; dzwiek.dobrze(); ui.komunikat('Udane ruszenie. Zjedź i zatrzymaj się w zielonym polu.', 'ok'); ustawZnacznik(PLAC.x + GORKA.meta, PLAC.z + GORKA.z, 0, 7, 3.4); }
    } else if (this.faza === 2) { this.stoi = V < .15 && x > GORKA.meta - 3 ? this.stoi + dt : 0; if (this.stoi > .4) { this.faza = 3; etapZaliczony(); } }
  },
  odNowa() { setTimeout(() => { if (gra.stan === 'jazda' && gra.typ === 'gorka' && this.faza === 9) { this.ustaw(); ui.komunikat('Spróbuj jeszcze raz.', '', 3000); } }, gra.test ? 0 : 1700); },
  opis() {
    const d = ui.dotyk(), g = gracz; if (this.faza === 0) return !this.gdzie ? ['Wjedź na podjazd', 'i zatrzymaj się na nim'] : ['Zatrzymaj się tutaj', d ? 'naciśnij Hamulec' : 'naciśnij S'];
    if (this.faza === 1) return g.trzyma ? (g.manual && g.nowy !== 1 ? ['Wrzuć jedynkę', d ? 'dźwignią na ekranie' : 'klawisz 1'] : ['Dodaj gazu', d ? 'przytrzymaj Gaz' : 'przytrzymaj W']) : ['Jedź w górę', 'nie puszczaj gazu']; return this.faza === 2 ? ['Zjedź na dół', 'stań w zielonym polu'] : ['Wzniesienie', '']; }
};

/* ---------- etapy: samo zadanie albo cały egzamin ---------- */
function etapyLekcji(L) { return L.typ === 'pelny' ? ['kontrola', 'luk', 'gorka', 'miasto'] : L.typ === 'plac' ? ['kontrola', 'luk', 'gorka'] : [L.typ === 'tylem' ? 'luk' : L.typ || 'miasto']; }
const NAZWY_ETAPOW = { kontrola: 'Sprawdzenie auta', luk: 'Jazda pasem ruchu do przodu i tyłem', gorka: 'Ruszanie na wzniesieniu', miasto: 'Jazda w ruchu drogowym' };
function etapZaliczony() {
  if (gra.etap + 1 >= gra.etapy.length) { zakoncz(true); return; } gra.etap++; dzwiek.dobrze(); ustawEtap(); const n = NAZWY_ETAPOW[gra.typ]; ui.jazda(gra.lekcja, 'Zadanie zaliczone. Teraz: ' + n[0].toLowerCase() + n.slice(1) + '.'); dzwiek.powiedz('Zadanie zaliczone. ' + n + '.');
}

/* ---------- co się sprawdza ---------- */
const PLYNY = {
  olej: { n: 'poziom oleju w silniku', m: [1.66, .82, .16], nazwa: 'Bagnet oleju', opis: 'Auto stoi poziomo, a silnik jest wyłączony od kilku minut. Wyciągasz bagnet, wycierasz go, wkładasz do końca i wyciągasz jeszcze raz. Ślad oleju ma być między MIN a MAX.', kol: '#c98a1b' },
  chlodzacy: { n: 'poziom płynu chłodzącego', m: [1.6, .82, -.5], nazwa: 'Zbiornik wyrównawczy płynu chłodzącego', opis: 'Patrzysz na zbiornik z boku, na zimnym silniku. Nie odkręcaj korka, gdy silnik jest gorący, bo płyn jest pod ciśnieniem i poparzy.', kol: '#e0508f' },
  hamulcowy: { n: 'poziom płynu hamulcowego', m: [1.1, .86, -.42], nazwa: 'Zbiornik płynu hamulcowego', opis: 'Mały zbiornik przy szybie, po stronie kierowcy. Szybki ubytek płynu oznacza wyciek albo zużyte klocki. Z takim autem nie jedziesz dalej, tylko do warsztatu.', kol: '#d9c04a' },
  spryskiwacze: { n: 'poziom płynu w spryskiwaczach', m: [1.7, .82, .52], nazwa: 'Wlew płynu do spryskiwaczy', opis: 'Szukasz korka z symbolem szyby i kropel. Płyn dolewasz tędy, a zimą używasz płynu, który nie zamarza.', kol: '#3b8be0' }
};
const INNE_POD_MASKA = { akumulator: { m: [1.28, .84, .5], nazwa: 'Akumulator' }, wlew: { m: [1.36, .82, -.08], nazwa: 'Korek wlewu oleju. Poziom sprawdza się bagnetem' } };
const SWIATLA_K = {
  pozycyjne: { n: 'światła pozycyjne', w: 'przod', opis: 'Świecą słabo z przodu na biało, a z tyłu na czerwono. Oświetlają też tablicę rejestracyjną.' },
  mijania: { n: 'światła mijania', w: 'przod', opis: 'Używasz ich na co dzień. Oświetlają drogę na około 40 metrów i nie oślepiają innych.' },
  drogowe: { n: 'światła drogowe', w: 'przod', opis: 'Oświetlają drogę na co najmniej 100 metrów. Na desce świeci się niebieska kontrolka. Wyłączasz je, gdy ktoś nadjeżdża.' },
  kierunkowskazy: { n: 'kierunkowskazy', w: 'przod', opis: 'Obchodzisz auto i patrzysz, czy migają z przodu, z boku i z tyłu, po obu stronach.' },
  stop: { n: 'światła hamowania STOP', w: 'tyl', opis: 'Zapalają się po naciśnięciu hamulca. Możesz poprosić egzaminatora o pomoc albo spojrzeć na odbicie w szybie.' },
  cofania: { n: 'światła cofania', w: 'tyl', opis: 'Zapalają się na biało, gdy włączysz zapłon i wrzucisz bieg wsteczny.' },
  przeciwmgielne: { n: 'tylne światła przeciwmgłowe', w: 'tyl', opis: 'Wolno ich używać, gdy widoczność spada poniżej 50 metrów. Na desce świeci się pomarańczowa kontrolka.' }
};
const PRZELACZNIKI = [['pozycyjne', 'Pozycyjne'], ['mijania', 'Mijania'], ['drogowe', 'Drogowe'], ['kierunkowskazy', 'Kierunkowskazy'], ['przeciwmgielne', 'Przeciwmgłowe tylne'], ['stop', 'Naciśnij hamulec'], ['cofania', 'Wrzuć wsteczny']];
const PRZYGOTOWANIE = [['fotel', 'Fotel', 'Wciskasz sprzęgło do końca i noga jest lekko ugięta. Nadgarstki sięgają szczytu kierownicy.'], ['zaglowek', 'Zagłówek', 'Jego środek jest na wysokości oczu albo wyżej.'], ['lusterka', 'Lusterka', 'W środkowym widzisz całą tylną szybę, a w bocznych wąski pasek własnego auta.'], ['pas', 'Pas bezpieczeństwa', 'Leży płasko na biodrach i środku barku.'], ['drzwi', 'Drzwi', 'Żadna kontrolka otwartych drzwi się nie świeci.'], ['swiatla', 'Światła do jazdy', 'Przed wyjazdem włączasz światła mijania.']];

/* ---------- model: maska i komora silnika ---------- */
let modelK = null;
function przygotujKomore() {
  if (modelK) return modelK; const U = gracz.G.userData, src = (g => (g.index ? g.toNonIndexed() : g))(U.nadwozie.geometry), A = src.attributes, OB = U.t.maska, X0 = OB[0][0], X1 = OB[OB.length - 1][0], nT = A.position.count / 3, NZ = ['position', 'normal', 'color', 'uv'], bez = [], mas = [];
  /* maska wycięta dokładnie wzdłuż szczeliny: każdy trójkąt przycina się kolejno do krawędzi obrysu */
  const brzeg = [...OB.map(([x, z]) => [x, -z]), ...[...OB].reverse().slice(1).map(q => [...q])], KR = brzeg.map((a, i) => { const b = brzeg[(i + 1) % brzeg.length]; return [a[0], a[1], -(b[1] - a[1]), b[0] - a[0]]; }), wachlarz = (cel, w) => { for (let i = 2; i < w.length; i++) cel.push(w[0], w[i - 1], w[i]); };
  for (let t = 0; t < nT; t++) {
    let w = [0, 1, 2].map(k => NZ.flatMap(n => { const q = A[n], o = (t * 3 + k) * q.itemSize; return Array.from(q.array.subarray(o, o + q.itemSize)); })); if (w[0][4] + w[1][4] + w[2][4] < 1.4 || Math.max(w[0][0], w[1][0], w[2][0]) < X0 || Math.min(w[0][1], w[1][1], w[2][1]) < .7) { wachlarz(bez, w); continue; }
    for (const [x, z, nx, nz] of KR) { const wew = [], zew = [], d = w.map(v => (v[0] - x) * nx + (v[2] - z) * nz); w.forEach((v, i) => { const j = (i + 1) % w.length; (d[i] >= 0 ? wew : zew).push(v); if (d[i] >= 0 !== d[j] >= 0) { const f = d[i] / (d[i] - d[j]), m = v.map((q, k) => lerp(q, w[j][k], f)); wew.push(m); zew.push(m); } }); if (zew.length > 2) wachlarz(bez, zew); w = wew; if (w.length < 3) break; } if (w.length > 2) wachlarz(mas, w);
  }
  const wytnij = l => { const g = new THREE.BufferGeometry(); let o = 0; for (const n of NZ) { const s = A[n].itemSize, f = new Float32Array(l.length * s); l.forEach((v, j) => { for (let k = 0; k < s; k++) f[j * s + k] = v[o + k]; }); g.setAttribute(n, new THREE.BufferAttribute(f, s)); o += s; } return g; };
  /* wysokość maski nad danym miejscem */
  const wys = (x, z) => { let naj = 9, y = .9; for (const v of mas) { const d = (v[0] - x) ** 2 + (v[2] - z) ** 2; if (d < naj) { naj = d; y = v[1]; } } return y; }, H0 = wys(X0, 0);
  const gm = wytnij(mas); gm.translate(-X0, -H0, 0); const mm = U.nadwozie.material.clone(); mm.onBeforeCompile = U.nadwozie.material.onBeforeCompile; mm.customProgramCacheKey = U.nadwozie.material.customProgramCacheKey; mm.side = THREE.DoubleSide; const maska = new THREE.Group(), pl = new THREE.Mesh(gm, mm); pl.castShadow = true; maska.add(pl); maska.position.set(X0, H0, 0);
  const K = new THREE.Group(), P = new Partia(), D = 0x26292d, ob = []; OB.forEach((q, i) => { if (i) for (let j = 0; j < 4; j++) ob.push([lerp(OB[i - 1][0], q[0], j / 4), lerp(OB[i - 1][1], q[1], j / 4)]); }); ob.push(OB[OB.length - 1]);
  /* ściany, błotniki, dno */
  for (const zn of [-1, 1]) for (let i = 0; i < ob.length - 1; i++) { const [a, za] = ob[i], [b, zb] = ob[i + 1], y = .665, w = ([x, z]) => [Math.min(x, 1.80 - .02 * (z / .7)), Math.max(0, Math.min(z - .07, .61))], [ai, zai] = w(ob[i]), [bi, zbi] = w(ob[i + 1]), Z = z => z * zn; const q = [[[a, wys(a, Z(za)) - .006, Z(za)], [b, wys(b, Z(zb)) - .006, Z(zb)], [b, y, Z(zb)], [a, y, Z(za)], 0xcfd1cf], [[a, y, Z(za)], [b, y, Z(zb)], [bi, y, Z(zbi)], [ai, y, Z(zai)], 0xd9dbd9], [[ai, y, Z(zai)], [bi, y, Z(zbi)], [bi, .38, Z(zbi)], [ai, .38, Z(zai)], 0x3a3e43]]; q.forEach(([p1, p2, p3, p4, k]) => P.czworokat(p1, p2, p3, p4, k)); }
  P.czworokat([X0, H0 - .03, -OB[0][1]], [X0, H0 - .03, OB[0][1]], [X0, .38, OB[0][1]], [X0, .38, -OB[0][1]], 0x2f3338); void X1; P.czworokat([1, .38, -.62], [1.85, .38, -.62], [1.85, .38, .62], [1, .38, .62], 0x131517);
  const pud = (x, y, z, w, h, d, k) => pudloP(P, x, y, z, w, h, d, k), wal = (x, y, z, r, h, k, n) => P.siatka(new THREE.CylinderGeometry(r, r, h, n || 18), new THREE.Matrix4().makeTranslation(x, y + h / 2, z), k), rura = (p, r, k) => P.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), 20, r, 8), new THREE.Matrix4(), k);
  pud(1.38, .42, .0, .42, .26, .62, 0x6d7378); pud(1.38, .665, .0, .38, .045, .54, 0x1c1e21); pud(1.38, .71, .1, .3, .006, .24, 0x2b2e33); pud(1.3, .712, .1, .02, .008, .2, 0xb9bec2); for (let i = 0; i < 4; i++) pud(1.47, .7, -.18 + i * .12, .09, .022, .045, 0x33373c);
  wal(1.36, .71, -.08, .042, .03, 0x17191b); wal(1.36, .738, -.08, .034, .012, 0xe8b21c);                             /* korek wlewu */
  pud(1.78, .44, .0, .06, .27, .96, 0x2b2f33); for (let i = 0; i < 9; i++) pud(1.745, .47, -.4 + i * .1, .008, .2, .07, 0x3d4247);     /* chłodnica */
  pud(1.26, .5, .5, .26, .19, .19, 0x15171a); pud(1.26, .69, .5, .25, .008, .18, 0x2b4d8a); wal(1.19, .695, .44, .016, .03, 0xc9ccd0); wal(1.33, .695, .44, .016, .03, 0xc9ccd0); pud(1.33, .715, .44, .06, .028, .055, 0xc4161c); rura([[1.33, .73, .44], [1.4, .76, .36], [1.44, .72, .26]], .011, 0xb3151b); rura([[1.19, .72, .44], [1.12, .75, .3], [1.1, .6, .2]], .011, 0x111315);
  pud(1.6, .47, -.5, .2, .06, .19, 0x2a2d30); wal(1.6, .755, -.5, .036, .035, 0x1f2326); wal(1.6, .787, -.5, .03, .006, 0xe0508f); rura([[1.6, .52, -.4], [1.66, .6, -.28], [1.76, .66, -.2]], .017, 0x101214); rura([[1.52, .66, -.3], [1.62, .7, -.16], [1.76, .68, -.05]], .021, 0x101214); /* obieg chłodzenia */
  pud(1.1, .6, -.42, .13, .085, .15, 0xe9e2c4); wal(1.1, .765, -.42, .032, .026, 0xf0c419); pud(1.1, .56, -.42, .1, .045, .1, 0x8b9196); P.siatka(new THREE.CylinderGeometry(.11, .11, .06, 22), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(1.035, .62, -.42), 0x202327); /* pompa hamulcowa */
  rura([[1.7, .55, .52], [1.7, .68, .52]], .024, 0xdfe5ea); wal(1.7, .7, .52, .042, .03, 0x1f6fd0); wal(1.7, .729, .52, .02, .006, 0xffffff); /* spryskiwacze */
  pud(1.12, .56, .05, .14, .15, .32, 0x1a1c1f); rura([[1.12, .66, .16], [1.2, .75, .26], [1.36, .73, .26], [1.44, .68, .2]], .028, 0x141619); /* filtr powietrza */
  wal(1.66, .5, .16, .013, .2, 0x8b9196);
  const mk = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .1, side: THREE.DoubleSide }), ko = new THREE.Mesh(P.geometria(), mk); ko.receiveShadow = ko.castShadow = true; K.add(ko);
  /* płyn chłodzący i hamulcowy w przezroczystych zbiornikach, wyciągany bagnet */
  const zb = (x, y, z, w, h, d, kol) => { const c = new THREE.Mesh(new THREE.BoxGeometry(w * .9, 1, d * .9), new THREE.MeshStandardMaterial({ color: kolLin(kol), roughness: .3 })); c.position.set(x, y, z); const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .34, roughness: .15, depthWrite: false })); s.position.set(x, y + h / 2, z); K.add(c, s); c.scale.y = h * .6; c.position.y = y + h * .3; return p => { c.scale.y = h * p; c.position.y = y + h * p / 2; }; };
  const poziomy = { chlodzacy: zb(1.6, .53, -.5, .2, .22, .19, 0xe0508f), hamulcowy: zb(1.1, .685, -.42, .13, .08, .15, 0xd9b93a) };
  const bg = new THREE.Group(), bp = new Partia(); bp.siatka(new THREE.CylinderGeometry(.004, .004, .3, 8), new THREE.Matrix4().makeTranslation(0, -.15, 0), 0xc9ccd0); bp.siatka(new THREE.CylinderGeometry(.0065, .0065, .06, 8), new THREE.Matrix4().makeTranslation(0, -.265, 0), 0xc98a1b); bp.siatka(new THREE.TorusGeometry(.026, .008, 8, 20), new THREE.Matrix4().makeTranslation(0, .03, 0), 0xf5c518); bg.add(new THREE.Mesh(bp.geometria(), mk)); bg.position.set(1.66, .71, .16); K.add(bg);
  /* dodatkowe lampy i poświaty */
  const [lx, ly, lz] = U.t.lampaP, [tx0, ty, tz] = U.t.lampaT, la = (f, m) => { const p = new Partia(); f(p); const s = new THREE.Mesh(p.geometria(), m); s.visible = false; gracz.G.add(s); return s; }, czer = new THREE.MeshBasicMaterial({ color: kolLin(0xe0170f) }), biel = new THREE.MeshBasicMaterial({ color: kolLin(0xfff6e0) });
  const nak = (f, m) => { const s = new THREE.Mesh(noweAuta.nakladka('hatch', f, .004), m); s.visible = false; gracz.G.add(s); return s; }, poz = nak((k, x) => k === 4 && x < 0, czer), pozP = nak(k => k === 12, biel), mg = la(p => pudloP(p, -U.dl / 2 + .012, .34, -.42, .03, .06, .17, 0xffffff), MATP.stop);
  const c = plotno(64), cx = c.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); const tx = tekstura(c, false), po = (x, y, z, kol, r) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: kolLin(kol), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); s.scale.set(r, r, 1); s.position.set(x, y, z); s.visible = false; gracz.G.add(s); return s; }, para = (x, y, z, k, r) => [po(x, y, -z, k, r), po(x, y, z, k, r)];
  const L = U.dl / 2, bl = { mijania: para(lx, ly, lz, 0xfff0d0, .55), drogowe: para(lx + .03, ly, lz, 0xe8f1ff, 1.15), pozycyjne: [...para(lx - .02, ly + .03, lz + .03, 0xfff0d0, .22), ...para(tx0, ty, tz, 0xff2010, .3)], stop: para(tx0, ty, tz, 0xff2010, .7), cofania: para(tx0, ty - .04, tz, 0xffffff, .5), przeciwmgielne: [po(-L - .08, .4, -.42, 0xff2010, .7)] };
  K.add(maska); K.visible = false; gracz.G.add(K); return (modelK = { K, maska, geoBez: wytnij(bez), bagnet: bg, poziomy, poz, pozP, mg, bl });
}

/* ---------- przebieg sprawdzenia ---------- */
const kontrola = {
  zad: [], nr: 0, faza: '', wl: {}, kat: 0, katCel: 0, wid: 'bok', czas: 0, start: false, zrob: {},
  $: id => document.getElementById(id),
  zacznij(L) {
    const U = gracz.G.userData; gracz.ustaw(PLAC.x + 5, PLAC.z + 4, 0); gracz.wys = .03; gracz.pochyl = 0; gracz.pokaz(0); const M = przygotujKomore(); this.M = M; this.geo = U.nadwozie.geometry; U.nadwozie.geometry = M.geoBez; M.K.visible = true; this.kat = this.katCel = 0; this.kam = gra.kamera; this.trwa = true;
    const los = t => losEl(Object.keys(t)), eg = L.egzamin, p = eg ? [losEl([...Object.keys(PLYNY), 'klakson'])] : [...Object.keys(PLYNY), 'klakson'], s = eg ? [los(SWIATLA_K)] : Object.keys(SWIATLA_K); this.zad = [...p.map(k => (k === 'klakson' ? ['klakson'] : ['plyn', k])), ...s.map(k => ['swiatlo', k]), ['przygotowanie']]; this.nr = -1; this.wl = {}; this.limit = eg ? 300 : 0; this.t = 0; this.znane = new Set(); gra.stan = 'kontrola'; this.$('hud').hidden = true; this.$('menu').hidden = true; this.$('okno').hidden = true; this.$('kontrola').hidden = false; znacznik.visible = strzalki.visible = false; dzwiek.wlacz(false); this.poprz = null; this.dalej();
  },
  sprzataj() { if (!this.trwa) return; this.trwa = false; const U = gracz.G.userData, M = this.M; U.nadwozie.geometry = this.geo; M.K.visible = false; for (const q of [M.poz, M.pozP, M.mg, ...Object.values(M.bl).flat()]) q.visible = false; this.$('kontrola').hidden = true; this.$('punkty').innerHTML = ''; if (gra.kamera !== this.kam) ustawKamere(this.kam); },
  dalej() {
    this.nr++; const z = this.zad[this.nr]; this.wl = {}; this.uwaga = ''; if (!z) { this.sprzataj(); gra.stan = 'jazda'; etapZaliczony(); return; } this.zrob = {};
    if (z[0] === 'plyn') { this.faza = this.katCel ? 'szukaj' : 'maska'; this.widok(this.katCel ? 'maska' : 'bok'); const m = Math.random() < .65; this.dobry = m; this.poziom = m ? losuj(.42, .8) : losuj(.06, .16); if (this.M.poziomy[z[1]]) this.M.poziomy[z[1]](this.poziom); }
    else if (z[0] === 'klakson') { this.faza = 'klakson'; this.katCel = 0; this.widok('kabina'); } else if (z[0] === 'swiatlo') { this.faza = 'wlacz'; this.katCel = 0; this.widok(SWIATLA_K[z[1]].w); } else { this.faza = 'przyg'; this.katCel = 0; this.widok('kabina'); }
    this.rysuj();
  },
  widok(w) { this.wid = w; const k = w === 'kabina' ? 'kabina' : 'za'; if (gra.kamera !== k) { ustawKamere(k); this.poprz = null; } this.punkty(); },
  /* błąd: na egzaminie drugi taki sam kończy zadanie */
  zle(kod, t) { this.uwaga = t; sedzia.blad(kod, null, .01); this.rysuj(); },
  klik(a, w) {
    if (gra.stan !== 'kontrola') return; const z = this.zad[this.nr];
    if (a === 'maska') { if (this.faza !== 'maska') return; this.katCel = .98; dzwiek.stuk(.12); this.faza = 'szukaj'; this.uwaga = ''; this.widok('maska'); this.rysuj(); }
    else if (a === 'punkt' && this.faza === 'szukaj') { this.znane.add(w); if (w === z[1]) { this.faza = 'poziom'; this.uwaga = ''; dzwiek.dobrze(); } else { const n = (PLYNY[w] || INNE_POD_MASKA[w]).nazwa; this.zle('plyn', 'To jest: ' + n[0].toLowerCase() + n.slice(1) + '. Szukaj dalej.'); } this.punkty(); this.rysuj(); }
    else if (a === 'poziom') { if ((w === 'ok') === this.dobry) { this.faza = 'wynik'; this.uwaga = ''; dzwiek.dobrze(); this.rysuj(); } else this.zle('plyn', this.dobry ? 'Spójrz jeszcze raz: poziom jest między MIN a MAX.' : 'Spójrz jeszcze raz: poziom jest poniżej MIN.'); }
    else if (a === 'klakson') { dzwiek.klaks(3); this.faza = 'wynik'; this.uwaga = ''; this.rysuj(); }
    else if (a === 'swiatlo') { this.wl = { [w]: true }; if (this.faza !== 'wlacz') return; if (w === z[1]) { this.faza = 'dziala'; this.uwaga = ''; } else { this.widok(SWIATLA_K[w].w); this.zle('swiatlo', 'Świecą się teraz ' + SWIATLA_K[w].n + ', a nie ' + SWIATLA_K[z[1]].n + '.'); return; } this.widok(SWIATLA_K[z[1]].w); this.rysuj(); }
    else if (a === 'obejdz') { this.widok(this.wid === 'przod' ? 'tyl' : 'przod'); } else if (a === 'dziala') { this.faza = 'wynik'; dzwiek.dobrze(); this.rysuj(); }
    else if (a === 'przyg') { this.zrob[w] = !this.zrob[w]; this.rysuj(); } else if (a === 'gotowe') { const br = PRZYGOTOWANIE.filter(q => !this.zrob[q[0]]); if (br.length) this.zle('przygotowanie', 'Brakuje jeszcze: ' + br.map(q => q[1].toLowerCase()).join(', ') + '.'); else this.dalej(); }
    else if (a === 'dalej') this.dalej(); else if (a === 'wyjdz') doMenu();
  },
  rysuj() {
    const z = this.zad[this.nr], K = this.$('kontrola-k'), b = (a, t, k, d) => `<button type="button" class="przyc ${k || ''}" data-kon="${a}" ${d ? `data-w="${d}"` : ''}>${t}</button>`; let h = '', t = '';
    if (z[0] === 'plyn') { const p = PLYNY[z[1]]; t = 'Pokaż ' + p.n; if (this.faza === 'maska') h = `<p>Zacznij od otwarcia maski.</p>${b('maska', 'Otwórz maskę')}`; else if (this.faza === 'szukaj') h = '<p>Wybierz właściwe miejsce w komorze silnika.</p>'; else if (this.faza === 'poziom') h = `<p><b>${p.nazwa}.</b> Czy poziom jest w normie?</p>${this.miarka(p.kol)}<div class="rzad">${b('poziom', 'W normie', '', 'ok')}${b('poziom', 'Za niski', 'drugi', 'zle')}</div>`; else h = `${this.miarka(p.kol)}<p>${this.dobry ? 'Tak, poziom jest w normie.' : 'Tak, brakuje płynu. Przed jazdą trzeba go uzupełnić.'} ${p.opis}</p>${b('dalej', 'Dalej')}`; }
    else if (z[0] === 'klakson') { t = 'Sprawdź sygnał dźwiękowy'; h = this.faza === 'klakson' ? '<p>Naciśnij środek kierownicy.</p>' : `<p>Sygnał działa. W obszarze zabudowanym używasz go tylko wtedy, gdy grozi bezpośrednie niebezpieczeństwo.</p>${b('dalej', 'Dalej')}`; }
    else if (z[0] === 'swiatlo') { const s = SWIATLA_K[z[1]]; t = 'Sprawdź ' + s.n; if (this.faza === 'wynik') h = `<p>${s.opis}</p>${b('dalej', 'Dalej')}`; else h = `<div class="przel-k">${PRZELACZNIKI.map(([k, n]) => `<button type="button" data-kon="swiatlo" data-w="${k}" aria-pressed="${!!this.wl[k]}">${n}</button>`).join('')}</div>${this.faza === 'dziala' ? `<p>Świecą się. Obejrzyj je i potwierdź.</p><div class="rzad">${b('dziala', 'Działają')}${b('obejdz', 'Obejdź auto', 'drugi')}</div>` : '<p>Włącz właściwe światła.</p>'}`; }
    else { t = 'Przygotuj się do jazdy'; h = `<p>Zaznacz wszystko, co ustawiasz przed ruszeniem.</p><div class="przyg">${PRZYGOTOWANIE.map(([k, n, o]) => `<button type="button" data-kon="przyg" data-w="${k}" aria-pressed="${!!this.zrob[k]}"><b>${n}</b>${this.zrob[k] ? `<span>${o}</span>` : ''}</button>`).join('')}</div>${b('gotowe', 'Gotowe')}`; }
    K.innerHTML = `<div class="kon-g"><span>Zadanie ${this.nr + 1} z ${this.zad.length}</span><span id="kon-t"></span></div><h2>${t}</h2>${this.uwaga ? `<p class="uw" role="alert">${this.uwaga}</p>` : ''}${h}<button type="button" class="kon-w" data-kon="wyjdz">Wróć do menu</button>`; this.punkty();
  },
  miarka(kol) { const y = q => 92 - q * 84; return `<svg class="miarka" viewBox="0 0 200 100" role="img" aria-label="${this.dobry ? 'Poziom między MIN a MAX' : 'Poziom poniżej MIN'}"><rect x="62" y="6" width="58" height="88" rx="9" fill="#fff" stroke="#7b8792" stroke-width="2.5"/><path d="M65 ${y(this.poziom).toFixed(1)}h52V85a7 7 0 0 1-7 7H72a7 7 0 0 1-7-7z" fill="${kol}"/><path d="M54 ${y(.9)}h74M54 ${y(.28)}h74" stroke="#17212b" stroke-width="2.5"/><text x="136" y="${y(.9) + 5}">MAX</text><text x="136" y="${y(.28) + 5}">MIN</text></svg>`; },
  /* klikalne punkty zaczepione w modelu 3D */
  punkty() {
    const W = this.$('punkty'), z = this.zad[this.nr]; let t = []; if (z && this.wid === 'maska' && (this.faza === 'szukaj' || this.faza === 'poziom')) t = Object.entries({ ...PLYNY, ...INNE_POD_MASKA }).filter(([k]) => this.faza === 'szukaj' || k === z[1]).map(([k, q]) => [k, q.m, this.znane.has(k) ? q.nazwa.split('.')[0] : '']); else if (z && this.faza === 'klakson') { const W = gracz.G.userData.wnetrze.position; t = [['klakson', [KAB.kier[0] + W.x, KAB.kier[1] + W.y + .01, KAB.zk], 'Klakson']]; }
    const id = t.map(q => q[0] + q[2]).join(); if (this.pid === id && W.children.length === t.length) return; this.pid = id; this.pkt = t; W.innerHTML = t.map(([k, , n], i) => `<button type="button" data-kon="${k === 'klakson' ? 'klakson' : 'punkt'}" data-w="${k}" aria-label="${n || 'Miejsce ' + (i + 1)}"><i>${i + 1}</i>${n ? `<span>${n}</span>` : ''}</button>`).join(''); this.rozstaw();
  },
  /* ustawia przyciski nad częściami silnika */
  rozstaw() { const g = gracz, w = innerWidth, h = innerHeight, v = _cel, D = this.$('punkty').children; (this.pkt || []).forEach(([, m], i) => { const e = D[i]; if (!e) return; v.set(g.x + m[0], g.wys + m[1], g.z + m[2]).project(kamera); e.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; }); },
  krok(dt) {
    const g = gracz, U = g.G.userData, M = this.M; gra.czas += dt; this.t += dt; if (this.limit) { const e = this.$('kon-t'), s = Math.max(0, Math.ceil(this.limit - this.t)); if (e) e.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (this.t > this.limit) { this.sprzataj(); zakoncz(false, 'Minęło 5 minut na sprawdzenie auta.'); return; } }
    this.kat += (this.katCel - this.kat) * Math.min(1, dt * 4.5); M.maska.rotation.z = this.kat; const z = this.zad[this.nr], bw = z && z[1] === 'olej' && (this.faza === 'poziom' || this.faza === 'wynik'); M.bagnet.position.y += ((bw ? 1.02 : .71) - M.bagnet.position.y) * Math.min(1, dt * 4);
    g.ham = this.wl.stop ? 1 : 0; g.wsteczny = !!this.wl.cofania; g.awar = !!this.wl.kierunkowskazy; g.kier = 0; g.pokaz(0); U.refl.visible = !!(this.wl.mijania || this.wl.drogowe); U.snop.visible = U.refl.visible && pogoda.noc; M.poz.visible = !!(this.wl.pozycyjne || this.wl.mijania || this.wl.drogowe || this.wl.przeciwmgielne); M.pozP.visible = M.poz.visible; M.mg.visible = !!this.wl.przeciwmgielne; for (const k in M.bl) M.bl[k].forEach(s => { s.visible = !!this.wl[k] || k === 'pozycyjne' && M.poz.visible; });
    /* kamera obchodzi auto łagodnym łukiem */
    const pion = innerHeight > innerWidth * 1.05, r = pion ? 1.45 : 1, W = { bok: [[4.6, 1.75, -3.3], [.7, .7, 0]], maska: [[2.95, 2.05, -.12], [1.42, .66, 0]], przod: [[5, 1.25, -2.5], [1.2, .62, 0]], tyl: [[-5, 1.35, -2.6], [-1.2, .62, 0]] }[this.wid];
    if (this.wid === 'kabina') { kamera.up.set(0, 1, 0); const O = U.wnetrze.position; kamera.position.set(g.x + KAB.oko[0] + O.x, KAB.oko[1] + O.y, g.z + KAB.zk); kamera.lookAt(g.x + 2 + O.x, .80 + O.y, g.z - .22); lusterko(); } else { const [p, c] = W, q = p.map((v, i) => c[i] + (v - c[i]) * (this.wid === 'maska' ? (pion ? 1.95 : 1) : r)); if (!this.poprz) this.poprz = { p: [...q], c: [...c] }; const s = ui.spokojnie ? 1 : Math.min(1, dt * 3.2), A = this.poprz; const a0 = Math.atan2(A.p[2], A.p[0]), a1 = Math.atan2(q[2], q[0]), r0 = Math.hypot(A.p[0], A.p[2]), r1 = Math.hypot(q[0], q[2]), a = a0 + kat(a1 - a0) * s, rr = lerp(r0, r1, s); A.p = [Math.cos(a) * rr, lerp(A.p[1], q[1], s), Math.sin(a) * rr]; A.c = A.c.map((v, i) => lerp(v, c[i], s)); kamera.up.set(0, 1, 0); kamera.position.set(g.x + A.p[0], A.p[1], g.z + A.p[2]); kamera.lookAt(g.x + A.c[0], A.c[1], g.z + A.c[2]); }
    const fov = this.wid === 'kabina' ? 62 : 46; if (Math.abs(kamera.fov - fov) > .1) { kamera.fov = fov; } const w = innerWidth, h = innerHeight, ob = this.$('kontrola-k').getBoundingClientRect(), szer = ob.width < w * .7; kamera.setViewOffset(w, h, szer ? ob.width / 2 : 0, szer ? 0 : ob.height / 2, w, h); menuPrzes = true; kamera.updateMatrixWorld();
    this.rozstaw();
  }
};
