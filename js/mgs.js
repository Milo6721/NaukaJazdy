/* ============================================================
   MGS VISION — auto z przyszłości dla administratora.
   Nie ma kierownicy ani pedałów, jest pad pod dłonią: do przodu,
   do tyłu, w bok. Na postoju auto przesuwa się bokiem.
   Spacja: ultra sprint. 1: skok i pięć sekund lotu. 2: mini pociski
   z klapek. 3: niewidzialność, także na mapie. 4: antygrawitacja,
   auta dookoła unoszą się w powietrze. 5: przeskok do przodu,
   nawet przez budynek. Moce 6–0 są w pliku mgs-moce.js.
   Na postoju bateria się ładuje, a opony świecą na zielono i drżą.
   ============================================================ */
'use strict';
OSIAGI.mgs = { moc: 900, gran: 16, mu: 2.2, prz: .6, ciag: .4, opor: .0007, zm: 1.9, trawa: .3 };
OSIAGI.mgsSprint = { moc: 3800, gran: 34, mu: 4.8, prz: .5, ciag: .4, opor: .0004, zm: 2.8, trawa: .1 };
TRYBY_AUT.push('mgs');
/* ile trwa moc i po ilu sekundach od użycia działa znowu */
const MGS_MOCE = [null, ['Lot', 5, 9], ['Pociski', .8, 3], ['Znikanie', 5, 10], ['Unoszenie', 5, 12], ['Przeskok', .5, 3], ['Tarcza', 8, 14], ['Konwój', 10, 14], ['Zielone', 12, 16], ['Autopilot', 0, .5], ['Kolor', .3, .5]], MGS_MAX = 132;

/* ---------- antygrawitacja: auta wiszą w powietrzu, a potem łagodnie opadają na koła ---------- */
const lewitacja = {
  l: [], T: 5,
  zrob(p, op) {
    if (!p || p.szyn || p.m || p.vr || p.bean || p.fik || p.rozw || p.zgZ || !p.G || !p.dl || p.wrak && (p.wrak.zgn || p.wrak.lot) || wspolny.cudze(p, true, 0)) return false; if (p.obcy) wspolny.wez(p); const v = p.v || 0, k = p.k; rozbij(p, { vx: 0, vz: 0, om: 0 }, 0, 0);
    Object.assign(p.wrak, { vx: Math.cos(k) * v * .16, vz: Math.sin(k) * v * .16, om: rozrzut(.35), lot: true, wraca: 0, zostaje: true, kier: true, rv: 0, t: 0, fi: 0 }); p.v = 0; p.off = p.offC = 0; p.kier = 0; p.fik = { etap: 'wisi', t: -op, h: losuj(3.4, 5.6), f: Math.random() * TAU, y: 0 }; this.l.push(p); return true;
  },
  krok(dt) {
    for (let i = this.l.length - 1; i >= 0; i--) {
      const p = this.l[i], F = p.fik, w = p.wrak; if (!F || F.etap !== 'wisi' || !w || p.usuniety || !p.G.parent || p.rozw || p.obcy) { p.yF = 0; if (F && F.etap === 'wisi') p.fik = null; if (w && !p.rozw) w.lot = false; this.l.splice(i, 1); continue; }
      /* nikt nie opadnie graczowi na dach: auto czeka w górze, aż będzie pod nim pusto */
      const T = this.T; if (F.t < T || F.y < 1.2 || !styk({ x: gracz.x, z: gracz.z, k: gracz.k, dl: gracz.dl + 1.4, sz: gracz.sz + .5 }, p) || mgs.y > 1) F.t += dt; const u = F.t <= 0 ? 0 : F.t < 1.1 ? gladko(0, 1.1, F.t) : F.t < T ? 1 : 1 - gladko(T, T + 1.5, F.t), t = F.t + F.f;
      const X = p.x + w.vx * dt * u, Z = p.z + w.vz * dt * u; if (u < .9 || !przeszkodyPrzy(X, Z).some(q => !q.park && wypchnij(q, X, Z, p.sz * .6))) { p.x = X; p.z = Z; } else { w.vx *= -.5; w.vz *= -.5; } p.k = kat(p.k + w.om * dt * u); w.fi = Math.sin(t * 1.15) * .17 * u; const vy = F.y; F.y = u * (F.h + Math.sin(t * 1.9) * .22); F.vy = dt ? (F.y - vy) / dt : 0;
      pokazWraka(p, dt); p.G.position.y += F.y + (p.wy || 0); p.G.rotation.z = Math.sin(t * .9 + 1) * .13 * u; p.yF = F.y; if (u > .2 && Math.random() < dt * 9) czastka(p.x + rozrzut(1.2), p.G.position.y - .1, p.z + rozrzut(.8), rozrzut(.3), losuj(-1.6, -.5), rozrzut(.3), losuj(.4, .8), .10, .02, K_MGS, .9, 0, .6);
      if (F.t < T + 1.5) continue; const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), gl = kl(.45 - d / 130, 0, .3); if (gl) dzwiek.stuk(gl); p.yF = 0; p.fik = null; this.l.splice(i, 1); p.G.rotation.z = p.G.rotation.x = 0; Object.assign(w, { fi: 0, vx: 0, vz: 0, om: 0, rv: 0, lot: false, zostaje: false, kier: false, sila: 0, t: 5.6, dal: true });
    }
  },
  czysc() { for (const p of this.l) { p.yF = 0; if (p.fik && p.fik.etap === 'wisi') p.fik = null; if (p.wrak) p.wrak.lot = false; } this.l = []; }
};

const K_MGS = [.35, .72, 1];
const mgs = {
  MOCE: MGS_MOCE, X: -.10, Y: -.10, bat: 1, ch: Array(11).fill(0), tr: Array(11).fill(0), y: 0, vy: 0, lotT: -1, bokV: 0, klT: 0, stoi: 0, sprint: false, laduje: false, n: 0, salwa: [], pr: [], mowil: {},
  moze() { const L = gra.lekcja; return !!(zapis.ust.mgs && mgsKod.jest()) && !heli.moze() && !pancer.moze() && !prywatne.moze() && !bean.moze() && !L.egzamin && !L.szalona && !naPlacu() && !['gorka', 'kontrola', 'parking', 'zawracanie', 'garaz'].includes(gra.typ); },
  model() {
    if (this.G) return this.G; const G = this.G = zrobAuto('mgs', MGS_KOL), U = G.userData, A = gracz.zwykle.userData; for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A[k]; const c = U.nadwozie; c.geometry = c.geometry.clone(); c.geometry.userData = {}; G.visible = false; scena.add(G); return G;
  },

  /* ---------- wnętrze: bez kierownicy, z ekranem na całą deskę ---------- */
  wystroj(tak) {
    const W = kabina.W; if (!this.E) { if (!tak) return; this.ekrany(); } const ra = [kabina.L.g, kabina.P.g]; if (tak && !this.ukr) { this.ukr = W.children.filter(c => !ra.includes(c)).map(c => [c, c.visible]); for (const [c] of this.ukr) c.visible = false; kabina.P.idz('pad', .01); } else if (!tak && this.ukr) { for (const [c, v] of this.ukr) c.visible = v; this.ukr = null; ra[0].visible = true; kabina.lt = null; kabina.zeruj(); }
  },
  /* trzy obrazy na jednej łagodnej fali: prędkość i moce, mapa, kamera cofania */
  ekrany() {
    const G = this.E = new THREE.Group(), wz = z => .10 * (z / .75) ** 2, pas = (z0, z1, y0, y1, e) => { const n = 14, g = new THREE.BufferGeometry(), p = [], u = [], I = []; for (let i = 0; i <= n; i++) { const f = i / n, z = lerp(z0, z1, f); for (const [y, v] of [[y0, 0], [y1, 1]]) { p.push(.735 + (y - .800) * .50 - wz(z) - (e || 0) * .88, y + (e || 0) * .47, z); u.push(f, v); } if (i) { const k = i * 2; I.push(k - 2, k, k - 1, k - 1, k, k + 1); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
    const tlo = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: .18, metalness: .2, side: THREE.DoubleSide }), t = new THREE.Mesh(pas(-.735, .735, .795, .958, 0), tlo), L = new THREE.Mesh(pas(-.735, .735, .9575, .9605, .001), this.mL = new THREE.MeshBasicMaterial({ color: kolLin(MGS_NIEB), side: THREE.DoubleSide, toneMapped: false })); G.add(t, L);
    this.cP = plotno(1152, 368); this.tP = tekstura(this.cP, false); this.tP.generateMipmaps = false; this.tP.minFilter = THREE.LinearFilter; const M = m => new THREE.MeshBasicMaterial({ map: m, toneMapped: false, side: THREE.DoubleSide }); this.mP = M(this.tP); this.mN = M(kabina.tE); const lu = pas(.235, .705, .806, .946, .002), q = lu.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, 1 - q.getX(i));
    G.add(new THREE.Mesh(pas(-.715, -.235, .803, .950, .002), this.mP), new THREE.Mesh(pas(-.205, .055, .801, .952, .002), this.mN), new THREE.Mesh(lu, M(gracz.zwykle.userData.lustroRT.texture))); this.G.userData.mg.wnetrze.add(G);
  },
  rysujPanel() {
    const c = this.cP, g = c.getContext('2d'), F = (s, w) => { g.font = `${w || 700} ${s}px 'Barlow Semi Condensed',Arial`; }, v = Math.round(Math.abs(gracz.v) * 3.6), lim = ui.lim || 50, k = this.laduje ? '#4dff8e' : this.sprint ? '#c79bff' : this.kH || '#6cc6ff', m = performance.now() % 760 < 400; g.fillStyle = '#05080c'; g.fillRect(0, 0, 1152, 368); g.textBaseline = 'middle'; g.lineCap = 'round';
    /* prędkość w świetlnym łuku */
    const r = 150, x0 = 190, y0 = 190; g.lineWidth = 12; g.strokeStyle = '#13212e'; g.beginPath(); g.arc(x0, y0, r, 2.5, 6.92); g.stroke(); const f = kl(v / (MGS_MAX * 3.6), 0, 1); if (f > .004) { g.strokeStyle = k; g.beginPath(); g.arc(x0, y0, r, 2.5, 2.5 + 4.42 * f); g.stroke(); } g.textAlign = 'center'; g.fillStyle = lim && v > lim + 4 && !this.ukryta() ? '#ff9a8f' : '#fff'; F(140); g.fillText(v, x0, y0 - 2); F(34, 600); g.fillStyle = '#8fa4b5'; g.fillText('km/h', x0, y0 + 82); F(46); g.fillStyle = k; g.fillText(gracz.wsteczny ? 'R' : 'D', x0, y0 + 134);
    if (m && gracz.kier) { g.fillStyle = '#35e070'; const s = gracz.kier, x = x0 + s * 150; g.beginPath(); g.moveTo(x + s * 34, 40); g.lineTo(x, 12); g.lineTo(x, 68); g.closePath(); g.fill(); }
    if (lim) { g.fillStyle = '#fff'; g.beginPath(); g.arc(424, 74, 52, 0, 7); g.fill(); g.lineWidth = 13; g.strokeStyle = '#d3141c'; g.beginPath(); g.arc(424, 74, 45, 0, 7); g.stroke(); g.fillStyle = '#111'; F(lim > 99 ? 42 : 52); g.fillText(lim, 424, 78); }
    /* bateria i napis, co teraz robi auto */
    g.textAlign = 'left'; F(50); g.fillStyle = k; g.fillText(this.laduje ? 'Ładowanie' : this.sprint ? 'Ultra sprint' : this.lotT >= 0 ? 'Lot' : this.ukryta() ? 'Niewidzialność' : mgsPilot.wl ? 'Autopilot' : this.oslona() ? 'Tarcza' : this.tr[8] > 0 ? 'Zielona fala' : 'Bateria', 510, 48); g.textAlign = 'right'; g.fillStyle = '#fff'; g.fillText(Math.round(this.bat * 100) + '%', 1120, 48); g.fillStyle = '#13212e'; g.fillRect(510, 88, 610, 20); g.fillStyle = this.bat < .15 ? '#ff6a5e' : k; g.fillRect(510, 88, 610 * this.bat, 20);
    /* moce pod cyframi: wypełniają się, gdy znowu są gotowe */
    for (let i = 1; i < 11; i++) { const [n, , cz] = MGS_MOCE[i], x = 384 + (i - 1) % 5 * 150, y = i < 6 ? 146 : 248, go = this.ch[i] <= 0, u = go ? 1 : 1 - this.ch[i] / cz, w = this.tr[i] > 0; g.fillStyle = w ? k : '#101c27'; g.fillRect(x, y, 140, 94); if (!w) { g.fillStyle = go ? '#1b4a6c' : '#173247'; g.fillRect(x, y + 94 * (1 - u), 140, 94 * u); } g.textAlign = 'center'; g.fillStyle = w ? '#04121d' : go ? '#fff' : '#6f8496'; F(54); g.fillText(i % 10, x + 70, y + 33); F(28, 600); g.fillText(n, x + 70, y + 74, 134); }
    this.tP.needsUpdate = true;
  },
  /* ---- dłoń na padzie: auto czyta z niej, dokąd jechać ---- */
  chwyt() {
    if (this.C) return this.C; const r = .108, p = { z: [[.14, .22, .12, .12], [.11, .22, .12, .035], [.13, .24, .12, -.05], [.17, .26, .12, -.13]], k: [.62, .35, -.55, .10, .15] }, B = brylaDloni(kosciDloni(p)), C = [.058, -.22, -.002]; while (B.palma(...C) - r > -.0012) C[1] += .0004; chwyc(p, (x, y, z) => Math.hypot(x - C[0], y - C[1], z - C[2]) - r, [.55, .85, .5]); return (this.C = { poza: p, C: new THREE.Vector3(...C), r });
  },
  /* miejsce dłoni w układzie prawej ręki; pad przechyla się razem z nią */
  dlon(p, q) { const H = this.chwyt(), pad = this.G.userData.mg.wnetrze.userData.pad, a = pad.rotation; q.setFromEuler(_ke.set(a.x * .9 + .03, -.24, a.z * .9 + .02, 'YZX')); p.copy(H.C).applyQuaternion(q).negate(); p.x += pad.position.x - this.X - .028; p.y += pad.position.y + .064 - H.r - this.Y; p.z += pad.position.z - KAB.zk - .012; return p; },
  /* zastępuje w tym aucie ruch kierownicy, dźwigni i wskazówek */
  kabinaK(dt) { if (!mgsKokpit.wl) mgsKokpit.pokaz(true); const P = kabina.P; kabina.L.g.visible = false; P.g.visible = true; if (P.tryb !== 'pad') P.idz('pad', .01); P.klatka(dt, 0, gracz.G.userData.lewarek); if (kabina.kn++ % 6 === 0) kabina.rysujEkran(); if (this.n % 5 === 0) this.rysujPanel(); const n = pogoda.noc ? .78 : 1.05; this.mP.color.setScalar(n); this.mN.color.setScalar(n); },

  /* ---------- wsiadanie ---------- */
  przesiadka(tak) {
    const g = gracz; if (!!g.mgs === tak) return; if (tak) { if (g.sport) g.tryb(false); g.mgs = true; g.manual = false; g.wsteczny = false; g.zamien(this.model(), OSIAGI.mgs); this.zeruj(); this.bat = 1; } else { this.duch(false); this.zeruj(); g.mgs = false; g.zamien(g.zwykle, OSIAGI.zwykle); if (bean.C) bean.C.visible = false; bean.cel = null; } this.wystroj(tak);
  },
  ustaw(start) {
    const m = this.moze(), byl = !!gracz.mgs; this.przesiadka(m); if (m) gracz.manual = false; if (byl === m) return; if (!start) { if (!m && !gracz.czolg && !gracz.heli) gracz.manual = zapis.ust.skrzynia === 'man'; gracz.wsteczny = false; gracz.bieg = gracz.nowy = 1; gracz.G.visible = true; dymTrybu(gracz); ustawKamere(gra.kamera); if (m) { this.dzwonek(); ui.komunikat(this.powitanie(), 'ok', 6500); } }
  },
  powitanie: () => ['MGS Vision', ui.dotyk() ? 'Przyciski to moce, a strzałka obok nich pokazuje następne pięć.' : 'Spacja: ultra sprint, 1–9 i 0: moce. Stań i trzymaj ← albo →, a auto pojedzie bokiem.'],
  dzwonek() { [523, 784, 1047, 1568].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .28, .05, 'sine'), i * 90)); },
  raz(k, t) { if (this.mowil[k]) return; this.mowil[k] = true; ui.komunikat(t, 'ok', 3600); },

  /* ---------- moce ---------- */
  gotowe() { return gracz.mgs && !gracz.pieszo && gra.stan === 'jazda' && !dzialo.roz && !czolg.zg && !gracz.tonie && !moceR.stoi(); },
  ukryta() { return gracz.mgs && this.tr[3] > 0; },
  /* w powietrzu i pod niewidzialnością nikt nie wystawi mandatu */
  bezkarne() { return !!gracz.mgs && (this.y > 1 || this.tr[3] > 0 || this.tr[6] > 0); },
  moc(n) {
    if (!this.gotowe() || !MGS_MOCE[n]) return false; if (this.ch[n] > 0) { dzwiek.ton(210, .07, .05, 'sine'); return false; } if (this[['', 'skok', 'pociski', 'znikaj', 'fala', 'przeskok', 'tarcza', 'konwoj', 'zielona', 'autopilot', 'kolor'][n]]() === false) return false; this.ch[n] = MGS_MOCE[n][2]; this.tr[n] = MGS_MOCE[n][1]; return true;
  },
  /* 1: koła kładą się poziomo i auto leci */
  skok() { this.lotT = 0; this.vy = 12.5; this.y = Math.max(this.y, .02); dzwiek.rakieta(.6); [196, 294, 440].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .5, .05, 'sine'), i * 110)); this.pierscien(gracz.x, gracz.wys || 0, gracz.z, 5); this.iskierki(26, 5); gra.wstrzas = Math.max(gra.wstrzas || 0, .3); },
  /* 2: klapki się otwierają i z każdej strony wylatują małe pociski w cel */
  pociski() { this.klT = 1.5; const L = mgsAuto.klapki(), k = [5, 10, 14, 1, 20, 24, 28, 31]; this.salwa = k.map((i, j) => ({ t: .24 + j * .075, f: L[i], j })); this.salwaKonwoju(); dzwiek.stuk(.15); },
  wystrzel(S) {
    const z2 = v => Math.round(v * 100) / 100, T = bean.namierz(), P = S.H ? { x: S.H.x + Math.cos(S.H.k) * S.f.x - Math.sin(S.H.k) * S.f.z, y: S.H.y + S.f.h + .10, z: S.H.z + Math.sin(S.H.k) * S.f.x + Math.cos(S.H.k) * S.f.z } : bean.punkt(S.f.x, S.f.h + .10, S.f.z), V = Math.max(0, gracz.v); bean.cel = T; Object.assign(P, { heli: true, bean: true, mini: true, moj: true, t: 0, k: gracz.k + kl(S.f.z * .5, -.3, .3), vh: 20 + V, vy: 6.5, g: .01, cel: T, m: dzialo.model() }); P.m.scale.setScalar(.45);
    if (!S.j) { dzialo.nr = dzialo.nr % 9999 + 1; P.nr = dzialo.nr; dzialo.ost = [P.nr, Math.round(razem.teraz()), z2(P.x), z2(P.y), z2(P.z), Math.round(Math.atan2(T.z - P.z, T.x - P.x) * 1e4) / 1e4, z2((T.y - P.y) / Math.max(4, T.d) * 60), 0, 0, 0, 0, 0]; heli.ostV = 60; } else P.nr = -1; P.m.position.set(P.x, P.y, P.z); dzialo.pociski.push(P); if (S.j % 2) dzialo.blask(P.x, P.y, P.z, .9, 7); else heli.blysk(P, .22); gra.wstrzas = Math.max(gra.wstrzas || 0, .12);
  },
  /* 3: auto znika, także z mapy */
  znikaj() { this.blT = 1; [1320, 990, 660, 440].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .2, .04, 'sine'), i * 70)); this.iskierki(20, 3); this.raz(3, ['Niewidzialność', 'Przez 5 sekund nikt Cię nie widzi, także na mapie.']); },
  /* 4: fala antygrawitacji */
  fala() {
    const g = gracz; let ile = 0; for (const p of ruch.auta.slice()) { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < 62 && lewitacja.zrob(p, .15 + d * .013)) ile++; } this.pierscien(g.x, g.wys || 0, g.z, 60, 1.1); this.pierscien(g.x, g.wys || 0, g.z, 34, .8); dzwiek.ton(82, 1.4, .16, 'sine'); [165, 247, 330, 494].forEach((f, i) => setTimeout(() => dzwiek.ton(f, 1.1, .05, 'sine'), 120 + i * 130)); gra.wstrzas = Math.max(gra.wstrzas || 0, .45); this.uniesione = ile; if (ile) this.raz(4, ['Antygrawitacja', 'Auta wiszą przez 5 sekund. Przejedź pod nimi.']);
  },
  /* 5: przeskok w pierwsze wolne miejsce przed autem */
  wolne(x, z, k) { const e = { x, z, k, dl: gracz.dl + .3, sz: gracz.sz + .3 }; if (gra.mod === lodz && lodz.komorka(x, z) === undefined) return false; for (const [X, Z, r] of kola3(e)) { if (heli.dach(X, Z) || heli.teren(X, Z)[1] || przeszkodyPrzy(X, Z).some(q => !q.znak && wypchnij(q, X, Z, r, gracz.wys || 0))) return false; } for (const L of [ruch.auta, ruch.goscie, ruch.tramy.flatMap(t => t.czl)]) for (const p of L) if (p.dl && Math.abs(p.x - x) < 16 && Math.abs(p.z - z) < 16 && !(p.yF > 1.5) && styk(e, p)) return false; return true; },
  przeskok() {
    const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k); let cel = null; for (let i = 0; i < 56 && !cel; i++) { const d = i < 40 ? 60 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2.5 : 110 + (i - 39) * 4; if (d < 14) continue; for (const o of [0, 1.6, -1.6, 3.2, -3.2, 5.5, -5.5, 8, -8]) { const x = g.x + c * d - s * o, z = g.z + s * d + c * o; if (this.wolne(x, z, g.k)) { cel = { x, z, d }; break; } } }
    if (!cel) { ui.komunikat('Z przodu nie ma wolnego miejsca na przeskok.', 'zle', 2200); return false; } const x0 = g.x, z0 = g.z; this.pierscien(x0, g.wys || 0, z0, 6, .5); this.iskierki(24, 6); g.x = cel.x; g.z = cel.z; g.wys = heli.teren(cel.x, cel.z)[0] + this.y; pozaP.jest = false; sedzia.prevD = sedzia.prevO = sedzia.wSkrz = sedzia.wlot = null; this.skokKam = 1; this.pierscien(g.x, g.wys || 0, g.z, 7, .7); this.iskierki(30, 5); for (let i = 1; i < 12; i++) { const f = i / 12; for (let j = 0; j < 3; j++) czastka(lerp(x0, g.x, f) + rozrzut(.8), (g.wys || 0) + losuj(.3, 1.4), lerp(z0, g.z, f) + rozrzut(.8), c * 9, rozrzut(.4), s * 9, losuj(.25, .55), .16, .02, K_MGS, .9, 0, .6); }
    dzwiek.ton(180, .22, .12, 'sawtooth'); setTimeout(() => dzwiek.ton(1400, .25, .06, 'sine'), 60); setTimeout(() => dzwiek.ton(2100, .3, .04, 'sine'), 130); kamera.fov = Math.min(120, kamera.fov + 26); kamera.updateProjectionMatrix(); this.przesk = cel.d; if (Math.abs(g.v) < 4) g.v = 4; return true;
  },
  iskierki(n, v) { const g = gracz; for (let i = 0; i < n; i++) { const a = i / n * TAU; czastka(g.x + Math.cos(a) * 1.6, (g.wys || 0) + losuj(.1, .7), g.z + Math.sin(a) * 1.6, Math.cos(g.kv) * g.v * .5 + Math.cos(a) * v, losuj(.2, 2), Math.sin(g.kv) * g.v * .5 + Math.sin(a) * v, losuj(.4, .9), .13, .02, K_MGS, .95, .4, 1.2); } },
  /* świetlny pierścień, który rozchodzi się po ziemi */
  pierscien(x, y, z, r, T, kol) {
    let P = this.pr.find(q => q.t >= 1); if (!P) { if (!this.tR) { const c = plotno(256, 256), g = c.getContext('2d'), t = g.createRadialGradient(128, 128, 60, 128, 128, 127); t.addColorStop(0, '#000'); t.addColorStop(.62, '#262626'); t.addColorStop(.86, '#d8d8d8'); t.addColorStop(.91, '#ffffff'); t.addColorStop(1, '#000'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = t; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); this.tR = tekstura(c, false); } P = { m: new THREE.Mesh(this.gR || (this.gR = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: this.tR, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })) }; P.m.renderOrder = 4; P.m.frustumCulled = false; scena.add(P.m); this.pr.push(P); }
    Object.assign(P, { t: 0, r, T: T || .6 }); /* w aucie MGS ma kolor jego świateł */ if (kol) P.m.material.color.copy(kolLin(kol)); else if (gracz.mgs) P.m.material.color.setRGB(...K_MGS); else P.m.material.color.setHex(0x8fd6ff); P.m.position.set(x, y + .25, z); P.m.visible = true;
  },

  /* ---------- jazda ---------- */
  /* przed ruchem auta: sprint, hamowanie klapkami, bateria */
  przed(dt) {
    const g = gracz; if (!g.mgs || g.pieszo) return; if (mgsPilot.wl) mgsPilot.krok(dt); const V = Math.abs(g.v), chce = !!st.recz && this.gotowe(); st.recz = false; if (chce && this.bat <= .005 && !this.sprint && !(this.pusT > gra.czas)) { this.pusT = gra.czas + 5; ui.komunikat(['Bateria jest pusta', 'Zatrzymaj się na chwilę, żeby ją naładować.'], 'zle', 2600); }
    const byl = this.sprint; this.sprint = chce && this.bat > (byl ? .002 : .06) && st.ham < .3 && !g.wsteczny; if (this.sprint) { st.gaz = 1; this.bat = Math.max(0, this.bat - dt * .045); if (!byl) { dzwiek.rakieta(.7); dzwiek.ton(140, .5, .08, 'sawtooth'); this.iskierki(18, 4); this.pierscien(g.x, g.wys || 0, g.z, 4, .35); kamera.fov += 5; } } g.os = this.sprint ? OSIAGI.mgsSprint : OSIAGI.mgs;
    /* na postoju bateria się ładuje, a w czasie jazdy powoli ubywa */
    this.stoi = V < .25 && Math.abs(this.bokV) < .1 && st.gaz < .1 && this.y <= 0 ? this.stoi + dt : 0; const lad = this.stoi > .9 && this.bat < 1; if (lad && !this.laduje) [330, 440, 660].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .22, .04, 'sine'), i * 120)); this.laduje = lad; if (lad) { this.bat = Math.min(1, this.bat + dt * .24); if (this.bat === 1) { dzwiek.ton(880, .3, .05, 'sine'); this.laduje = false; } } else if (V > 5 && st.ham > .3) this.bat = Math.min(1, this.bat + dt * .06); /* hamowanie oddaje energię */ else if (V > 1) this.bat = Math.max(0, this.bat - dt * .003);
  },
  /* po ruchu auta: jazda bokiem i hamulec aerodynamiczny */
  po(dt) {
    const g = gracz; if (!g.mgs || g.pieszo) return; const V = Math.abs(g.v); if (V > MGS_MAX) g.v = Math.sign(g.v) * MGS_MAX; if (g.ham > .3 && V > 5) g.v -= Math.sign(g.v) * Math.min(V, g.ham * (3 + V * .16) * dt); else if (!this.sprint && V > 92) g.v -= Math.sign(g.v) * 9 * dt; this.bariera(dt);
    const f = st.gaz < .1 && st.ham < .1 && !mgsPilot.wl ? 1 - gladko(1.6, 5, V) : 0, cel = f * st.skret * 5.4; this.bokV += (cel - this.bokV) * Math.min(1, dt * (Math.abs(cel) > Math.abs(this.bokV) ? 4.5 : 8)); if (Math.abs(this.bokV) < .02 && !cel) this.bokV = 0; if (this.bokV) { g.x -= Math.sin(g.k) * this.bokV * dt; g.z += Math.cos(g.k) * this.bokV * dt; gra.dyst += Math.abs(this.bokV) * dt; if (f > .5) { g.v *= Math.exp(-dt * 3 * f); g.skret *= Math.exp(-dt * 9); } }
  },
  /* najwyższa rzecz, nad którą auto zaraz przeleci */
  pulap() {
    const g = gracz, V = Math.max(4, Math.abs(g.v)), zw = g.v < 0 ? Math.PI : 0, c = Math.cos(g.kv + zw), s = Math.sin(g.kv + zw); let h = 9; for (const t of [0, .12, .25, .45, .7, 1, 1.35]) for (const b of [-1.1, 1.1]) { const X = g.x + c * V * t - s * b, Z = g.z + s * V * t + c * b, D = heli.dach(X, Z); if (D) h = Math.max(h, D.h + 2.4); else if (t < 1 && przeszkodyPrzy(X, Z).some(q => q.drzewo && Math.hypot(q.x - X, q.z - Z) < 3.5)) h = Math.max(h, 14); } return h;
  },
  lot(dt) {
    if (this.lotT < 0) return; const g = gracz, t = this.lotT += dt, gr = g.wys || 0, koniec = t > MGS_MOCE[1][1] && (this.y < 1.5 || this.wolne(g.x, g.z, g.k)), H = koniec ? 0 : this.pulap(); this.koniecL = koniec; if (!koniec && t > MGS_MOCE[1][1] && Math.abs(g.v) < 9) g.v = Math.min(9, g.v + 14 * dt);
    /* dach bliżej niż metr pod kołami: auto najpierw się wznosi, a dopiero potem leci dalej */
    const D = heli.dach(g.x, g.z); if (D && D.h > this.y + gr + .4) { if (this.xz && Math.hypot(this.xz[0] - g.x, this.xz[1] - g.z) < 6) { g.x = this.xz[0]; g.z = this.xz[1]; g.v *= .82; } this.vy = Math.max(this.vy, 16); } else this.xz = [g.x, g.z];
    const cv = koniec ? -kl(.9 + this.y * .75, 0, 7.5) : kl((H - this.y) * 2.6, -5, H > 10 ? 34 : 13); this.vy += (cv - this.vy) * Math.min(1, dt * (koniec ? 3.2 : t < .5 ? 1.2 : 7)); let y = this.y + this.vy * dt; if (Math.random() < dt * 55) { const w = [[1.5, .85], [1.5, -.85], [-1.43, .85], [-1.43, -.85]][Math.floor(Math.random() * 4)], P = bean.punkt(w[0], .15, w[1]); czastka(P.x, P.y, P.z, Math.cos(g.kv) * g.v * .6 + rozrzut(.5), losuj(-5, -2.5), Math.sin(g.kv) * g.v * .6 + rozrzut(.5), losuj(.3, .6), .17, .02, K_MGS, .9, 0, .4); }
    if (y <= 0) { this.y = 0; this.vy = 0; this.lotT = -1; this.tr[1] = 0; dzwiek.stuk(.18); dzwiek.ton(110, .35, .08, 'sine'); this.pierscien(g.x, gr, g.z, 4.5, .5); this.iskierki(16, 3); return; } this.y = y; const n = kl(this.vy * .011, -.08, .14) * kl(y, 0, 1); pancer.dy += y; pancer.dn += n; g.wys = gr + y; g.pochyl = (g.pochyl || 0) + n;
  },
  laduj() { this.y = this.vy = 0; this.lotT = -1; this.tr[1] = 0; bean.y = 0; this.bokV = 0; this.xz = null; },
  /* ---- co krok ruchu ---- */
  krok(dt) {
    lewitacja.krok(dt); const g = gracz; if (!g.mgs) return; for (let i = 1; i < 11; i++) { this.ch[i] = Math.max(0, this.ch[i] - dt); if (i === 9) this.tr[9] = mgsPilot.wl ? 1 : 0; else if (i !== 1 || this.lotT < 0) this.tr[i] = Math.max(0, this.tr[i] - dt); else this.tr[1] = Math.max(.01, MGS_MOCE[1][1] - this.lotT); } this.klT = Math.max(0, this.klT - dt); this.krokMocy(dt); if (g.pieszo) { bean.y = 0; return; }
    this.lot(dt); bean.y = this.y; bean.prowadz(dt); for (let i = this.salwa.length - 1; i >= 0; i--) if ((this.salwa[i].t -= dt) <= 0) { const S = this.salwa[i]; this.salwa.splice(i, 1); if (this.gotowe()) this.wystrzel(S); }
  },

  /* ---------- co klatkę ---------- */
  /* niewidzialne auto: zostaje tylko migotliwy zarys, który widzi sam kierowca */
  duch(tak) {
    const G = this.G; if (!G || !!this.dL === tak) return; const U = G.userData, R = U.mg; if (tak) { if (!this.mD) this.mD = new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uM: { value: 1 }, uK: { value: kolLin(MGS_NIEB) } }, WYS.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vN,vV; varying float vY; void main(){ vec3 transformed=position; vY=position.y+position.x*.35;\n#include <project_vertex>\nvN=normalize(normalMatrix*normal); vV=normalize(-mvPosition.xyz); }', fragmentShader: 'varying vec3 vN,vV; varying float vY; uniform float uT,uM; uniform vec3 uK; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.6); float s=.5+.5*sin(vY*46.-uT*8.); float b=smoothstep(.965,1.,sin(vY*2.2-uT*3.1)); gl_FragColor=vec4(uK*(f*.62+.018*s+b*.16)*uM,1.); }' });
      const d = []; const wn = new Set(); U.wnetrze.traverse(o => wn.add(o)); R.wnetrze.traverse(o => wn.add(o)); const kola = new Set(U.kola.map(w => w.k)); G.traverse(o => { if (!o.isMesh || wn.has(o)) return; if (o === U.nadwozie || kola.has(o)) { d.push([o, o.material, o.castShadow]); o.material = this.mD; o.castShadow = false; } else d.push([o, null, o.visible]); }); this.dL = d; } else { for (const [o, m, w] of this.dL) if (m) { o.material = m; o.castShadow = w; } else o.visible = w; this.dL = null; R.wnetrze.visible = true; }
  },
  klatka(dt) {
    const g = gracz, jest = g.pieszo ? '' : g.mgs ? 'mgs' : g.johnny ? 'johnny' : ''; if (this.hudB !== jest) this.pasek(jest); for (const P of this.pr) if (P.t < 1) { P.t = Math.min(1, P.t + dt / P.T); const e = 1 - (1 - P.t) ** 2.2, r = lerp(1, P.r, e); P.m.scale.set(r, 1, r); P.m.material.opacity = (1 - P.t) ** 1.2; if (P.t >= 1) P.m.visible = false; }
    if (!g.mgs) return; this.n++; if (this.skokKam) { this.skokKam = 0; kamera.userData.nowa = true; } const G = this.G, U = G.userData, R = U.mg, A = pieszo.A && g.pieszo; /* gdy kierowca wysiada, auto zaczyna się ładować */ if (A) { this.sprint = false; this.laduje = this.bat < 1; if (dt) this.bat = Math.min(1, this.bat + dt * .06); }
    const V = g.pieszo ? 0 : g.v, wl = this.lotT >= 0 && !this.koniecL; mgsAuto.anim(G, dt, { v: Math.max(Math.abs(V), Math.abs(this.bokV)), ham: !g.pieszo && g.ham > .12 && Math.abs(V) > .8, sprint: this.sprint, laduje: this.laduje, klapy: this.klT > 0, led: this.led(), kab: gra.kamera === 'kabina' && !g.pieszo });
    /* koła: tylne skręcają odwrotnie, przy jeździe bokiem wszystkie stają w poprzek, a w locie kładą się poziomo */
    const e = dt ? Math.min(1, dt * 7) : 0; this.pop = lerp(this.pop || 0, Math.abs(this.bokV) > .25 ? 1 : 0, Math.min(1, e * 1.4)); this.poz = lerp(this.poz || 0, wl ? 1 : 0, e * .8); const sk = g.pieszo ? 0 : g.skret; for (const w of U.kola) { const s = Math.sign(w.z0), b = w.przod ? -sk : sk * .55 * (1 - gladko(9, 20, Math.abs(V))); w.q.rotation.order = 'ZYX'; w.q.rotation.y = lerp(b, -Math.PI / 2, this.pop); w.q.rotation.x = -s * Math.PI / 2 * this.poz * .92; w.k.rotation.z -= (this.bokV / .43 * this.pop + this.poz * 16) * (dt || 0); w.q.position.y = U.t.kolo + this.poz * .10; }
    /* pad idzie za dłonią */
    const pad = R.wnetrze.userData.pad, gz = g.pieszo ? 0 : (g.gaz - g.ham) * (g.wsteczny ? -1 : 1), bo = g.pieszo ? 0 : Math.abs(this.bokV) > .2 ? this.bokV / 5.4 : kl(sk * 2.2, -1, 1), a = dt ? Math.min(1, dt * 9) : 1; pad.rotation.z += (-gz * .20 - pad.rotation.z) * a; pad.rotation.x += (bo * .24 - pad.rotation.x) * a; pad.position.x = mgsAuto.PAD[0] + gz * .010; pad.position.z = mgsAuto.PAD[2] + bo * .012; if (this.mL) this.mL.color.copy(R.wnetrze.userData.led.color);
    this.klatkaMocy(dt || 0); if (g.pieszo) { this.duch(false); bean.celownik(dt); return; } U.nadwozie.rotation.x += this.poz * kl(st.skret, -1, 1) * -.10 + (this.pop || 0) * kl(this.bokV * .008, -.05, .05);
    /* światła zawsze należą do auta z przyszłości: w lotnym trybie snop reflektorów gaśnie */
    if (this.y > 2) U.snop.visible = false; const uk = this.ukryta(); this.duch(uk); if (uk) { const t = this.tr[3], M = this.mD.uniforms; M.uK.value.copy(this.led()); M.uT.value = gra.czas; M.uM.value = (t < 1 ? .6 + .7 * Math.abs(Math.sin(t * 9)) : 1) * (pogoda.noc ? .8 : 1.15) + (this.blT = Math.max(0, (this.blT || 0) - dt * 2)) * 3; const k = gra.kamera === 'kabina'; for (const [o, m] of this.dL) if (!m) o.visible = false; R.wnetrze.visible = k; }
    bean.celownik(dt); this.hudM();
  },
  /* małe cyfry mocy obok licznika */
  /* ten sam pasek mocy ma auto MGS i auto Johnny'ego */
  pasek(k) { this.hudB = k; const H = ui.$('hud'), P = ui.$('m-moce'); H.classList.toggle('mgs', !!k); P.classList.toggle('johnny', k === 'johnny'); P.classList.toggle('dwa', k === 'mgs'); P.classList.remove('str2'); P.hidden = !k; if (k) for (const b of P.querySelectorAll('[data-m]')) { const o = (k === 'mgs' ? MGS_MOCE : JOHNNY_MOCE)[+b.dataset.m]; b.dataset.s = ''; b.hidden = !o; if (o) b.lastChild.textContent = o[0]; } ui.$('m-bat').dataset.w = ''; },
  hudM() {
    if (this.n % 4) return; const E = this.hE || (this.hE = [...document.querySelectorAll('#m-moce [data-m]')]); for (const b of E) { if (b.hidden) continue; const i = +b.dataset.m, u = this.ch[i] > 0 ? 1 - this.ch[i] / this.MOCE[i][2] : 1, s = (this.tr[i] > 0 ? 'w' : u < 1 ? 'c' : 'g') + Math.round(u * 20); if (b.dataset.s === s) continue; b.dataset.s = s; b.className = this.tr[i] > 0 ? 'wl' : u < 1 ? 'czeka' : ''; b.style.setProperty('--u', Math.round(u * 100) + '%'); } const B = this.hB || (this.hB = ui.$('m-bat')), w = Math.round(this.bat * 100); if (B.dataset.w !== '' + w + this.laduje) { B.dataset.w = '' + w + this.laduje; B.firstChild.style.width = w + '%'; B.className = this.laduje ? 'lad' : w < 15 ? 'malo' : ''; B.setAttribute('aria-label', 'Bateria ' + w + '%'); }
  },
  zeruj() { this.ch.fill(0); this.tr.fill(0); this.laduj(); this.klT = this.stoi = 0; this.sprint = this.laduje = false; this.salwa = []; this.zerujMoce(); this.pop = this.poz = 0; if (this.G) this.duch(false); },
  czysc() { lewitacja.czysc(); this.zeruj(); this.bat = 1; for (const P of this.pr) { P.t = 1; P.m.visible = false; } }
};
document.addEventListener('click', e => { if (!e.target.closest) return; const b = e.target.closest('[data-m]'); if (b && gracz) (gracz.johnny ? johnny : mgs).moc(+b.dataset.m); /* telefon: pięć mocy naraz, a strzałka pokazuje drugie pięć */ if (e.target.closest('#m-wiec')) ui.$('m-moce').classList.toggle('str2'); });
