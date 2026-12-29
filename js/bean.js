/* ============================================================
   MR. BEAN MODE — administrator jeździ małym zielono-czarnym autem.
   1: z reflektorów wylatują rakiety w auto, na którym jest celownik,
   2: otwiera się maska i wyskakuje wielka bomba,
   3: dym spod auta wypycha je w górę i do przodu, nad autem, które jedzie z przodu.
   Auto, w które Mr. Bean wjedzie, robi salto i ląduje na dachu.
   Po pięciu sekundach wszystkie auta są znowu całe.
   ============================================================ */
'use strict';
OSIAGI.bean = { moc: 430, gran: 13, mu: 1.55, prz: .8, ciag: .4, opor: .0008, zm: 1.45, trawa: .4 };
TRYBY_AUT.push('bean');

/* ---------- auto wywrócone do góry kołami ---------- */
const fikolki = {
  l: [],
  /* wyrzuca auto w powietrze: vx, vz to prędkość po uderzeniu, bok to strona, na którą się przewraca */
  zrob(p, vx, vz, bok) {
    if (!p || p.szyn || p.m || p.fik || p.rozw || !p.G || wspolny.cudze(p, true, 0)) return false; if (p.vr) { przewrocRower(p, vx, vz, { x: p.x - vx, z: p.z - vz, k: 0, dl: 1, sz: 1, v: 0 }); return true; }
    if (p.obcy) wspolny.wez(p); if (!p.wrak) rozbij(p, { vx, vz, om: 0 }, 0, 0); const V = Math.hypot(vx, vz), duze = p.sz > 2.2, vy = (duze ? 4.6 : 6) + Math.min(3.4, V * .13), z = bok || (Math.random() < .5 ? -1 : 1), w = p.wrak;
    Object.assign(w, { vx, vz, om: z * losuj(.7, 1.9), lot: true, wraca: 0, zostaje: true, kier: true, rv: 0, t: 0 }); p.v = 0; p.off = p.offC = 0; p.kier = 0; p.fik = { t: 0, T: 2 * vy / 9.81, y: 0, vy, od: w.fi, do: z * Math.PI * (V > 11 && !duze ? 3 : 1), nos: rozrzut(.5) + .25, nap: NAPRAWA, etap: 'lot' }; this.l.push(p); return true;
  },
  /* auto a jadące w kierunku k zahacza o q */
  uderz(a, q, V, k) { const c = Math.cos(k), s = Math.sin(k), bo = -(q.x - a.x) * s + (q.z - a.z) * c, st0 = bo < 0 ? -1 : 1, b = st0 * (1.5 + V * .12), vx = c * V * .72 - s * b, vz = s * V * .72 + c * b; return this.zrob(q, vx, vz, Math.sign(-Math.sin(q.k) * vx + Math.cos(q.k) * vz) || 1); },
  /* po naprawie auto podskakuje i spada na koła */
  wstan(p) { const F = p.fik, w = p.wrak; wyklep(p.G.userData); const s = Math.sign(w.fi) || 1; w.fi = s * Math.PI; Object.assign(F, { t: 0, T: 2 * 4.4 / 9.81, y: 0, vy: 4.4, od: w.fi, do: s * TAU, nos: 0, etap: 'wstaje' }); w.lot = true; w.vx = w.vz = w.om = 0; },
  krok(dt) {
    for (let i = this.l.length - 1; i >= 0; i--) {
      const p = this.l[i], F = p.fik, w = p.wrak; if (!F || !w || p.usuniety || !p.G.parent || p.rozw || p.obcy) { p.fik = null; if (w) w.lot = false; this.l.splice(i, 1); continue; }
      if (F.etap === 'lezy') { if ((F.nap -= dt) <= 0) this.wstan(p); continue; } F.nap -= dt; F.t += dt; F.y += F.vy * dt; F.vy -= 9.81 * dt; const f = Math.min(1, F.t / F.T), e = f < .5 ? f * 1.08 : 1 - (1 - f) * .92, X = p.x + w.vx * dt, Z = p.z + w.vz * dt;
      if (przeszkodyPrzy(X, Z).some(q => !q.r && !q.park && (q.dom || jestMurem(q)) && wypchnij(q, X, Z, p.sz / 2))) { w.vx *= -.3; w.vz *= -.3; } else { p.x = X; p.z = Z; } p.k = kat(p.k + w.om * dt); w.fi = lerp(F.od, F.do, e); pokazWraka(p, dt); p.G.position.y += Math.max(0, F.y) + (p.wy || 0); p.G.rotation.z = Math.sin(f * Math.PI) * F.nos;
      if (F.y > 0 || F.vy > 0) continue; p.G.rotation.z = 0; const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), gl = kl(1 - d / 110, 0, 1), Y = p.G.position.y;
      if (F.vy < -3.4 && F.etap !== 'odbicie') { /* pierwsze uderzenie o jezdnię: huk, iskry, kurz i jeszcze jeden mały podskok */
        if (gl) { dzwiek.zgniot(gl * (F.etap === 'lot' ? .8 : .35)); gra.wstrzas = Math.max(gra.wstrzas || 0, (F.etap === 'lot' ? .5 : .15) * kl(1 - d / 45, 0, 1)); } if (F.etap === 'lot') { for (let j = 0; j < 14; j++) czastka(p.x + rozrzut(1.5), Y + .1, p.z + rozrzut(1.5), rozrzut(3.4) + w.vx * .2, losuj(.3, 1.7), rozrzut(3.4) + w.vz * .2, losuj(.7, 1.5), .4, 2, pogoda.rodzaj === 'snieg' ? K_SNIEG : K_KURZ, .28, 0, 1.6); for (let j = 0; j < 3; j++) iskry(p.x + rozrzut(1), Y + .15, p.z + rozrzut(1), w.vx * .06, w.vz * .06, 7); odpadaZAuta(p.G.userData, p, p.x, p.z, 0, 0, 7, w.vx, w.vz); }
        w.fi = kat(F.do); if (F.etap === 'lot') { Object.assign(F, { etap: 'odbicie', t: 0, T: .5, y: 0, vy: Math.min(2.4, -F.vy * .24), od: w.fi, do: w.fi, nos: .07 }); w.vx *= .75; w.vz *= .75; continue; } }
      w.lot = false; w.rv = 0; w.t = 0; if (F.etap === 'wstaje') { p.fik = null; this.l.splice(i, 1); Object.assign(w, { fi: 0, vx: 0, vz: 0, om: 0, zostaje: false, kier: false, sila: 0, t: 5.6, dal: true }); p.G.rotation.x = 0; } else { w.fi = Math.sign(kat(F.do) || 1) * Math.PI; F.etap = 'lezy'; }
    }
  },
  czysc() { for (const p of this.l) { p.fik = null; if (p.wrak) p.wrak.lot = false; } this.l = []; }
};

/* ---------- auto gracza i jego broń ---------- */
const bean = {
  Y: -.01, lid: 0, lidC: 0, lamp: 0, lampC: 0, prze: 0, przB: 0, bombaT: -1, cel: null, n: 0, trafione: 0, nap: '',
  moze() { const L = gra.lekcja; return !!(zapis.ust.bean && admin.jest()) && !heli.moze() && !pancer.moze() && !prywatne.moze() && !L.egzamin && !L.szalona && !naPlacu() && !['gorka', 'kontrola', 'parking', 'zawracanie', 'garaz'].includes(gra.typ); },
  model() {
    if (this.G) return this.G; const G = this.G = zrobAuto('bean', BEAN_KOL), U = G.userData, A = gracz.zwykle.userData, c = U.nadwozie; for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A[k];
    /* pod maską jest prawdziwy otwór, a w nim wyrzutnia */
    const B = { x0: .97, x1: 1.6, y0: .7, y1: 1.2, z1: .45 }, [wn, resz] = rozetnij(c.geometry, null, B), [, b] = rozetnij(wn, new THREE.Matrix4().makeScale(1, 1, -1), B), P = new Partia(); P.siatka(resz, new THREE.Matrix4()); P.siatka(b, new THREE.Matrix4()); c.geometry = P.geometria();
    const K = new Partia(), sc = 0x222528; { const x0 = .965, x1 = 1.605, z = .455, d = .42, g = .84; kwadO(K, [x0, d, z], [x1, d, z], [x1, d, -z], [x0, d, -z], 0x141517); kwadO(K, [x0, d, -z], [x0, g, -z], [x0, g, z], [x0, d, z], sc); kwadO(K, [x1, d, z], [x1, g - .08, z], [x1, g - .08, -z], [x1, d, -z], sc); kwadO(K, [x0, d, z], [x0, g, z], [x1, g - .07, z], [x1, d, z], sc); kwadO(K, [x0, d, -z], [x1, d, -z], [x1, g - .07, -z], [x0, g, -z], sc); for (const s of [-1, 1]) { pudloP(K, 1.28, .5, s * .24, .52, .05, .05, 0x8d9398); walecP(K, 1.06, .55, s * .36, .05, .1, 0xb03020, 14); pudloP(K, 1.45, .47, s * .35, .12, .12, .1, 0x3c4146); } }
    const ma = new THREE.Mesh(K.geometria(), MATP.kolo); ma.material.side === THREE.DoubleSide || (ma.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); c.add(ma); const H = this.H = new THREE.Group(), m = U.maska, hx = .915, hy = U.t.S.g(hx) + .03; H.position.set(hx, hy, 0); m.position.set(-hx, -hy, 0); m.material = MATP.lakier.clone(); m.material.onBeforeCompile = MATP.lakier.onBeforeCompile; m.material.side = THREE.DoubleSide; c.remove(m); H.add(m); c.add(H);
    this.B = new THREE.Mesh(helCzesci().bomba, helCzesci().stal); this.B.scale.setScalar(.62); this.B.position.set(1.28, .6, 0); c.add(this.B);
    /* rury wyrzutni za reflektorami */
    const R = new Partia(), D = beanAuta.lampy.bean; for (const s of [-1, 1]) { const M = new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(D.x + .004, D.y, s * D.z); R.siatka(new THREE.LatheGeometry([[.098, -.03], [.1, .012], [.08, .012], [.076, -.02], [0, -.02]].map(q => new THREE.Vector2(...q)).reverse(), 24), M, 0x2b2e31); R.siatka(new THREE.ConeGeometry(.05, .07, 16), new THREE.Matrix4().makeRotationZ(-Math.PI / 2).setPosition(D.x - .005, D.y, s * D.z), 0xc22a1c); } const ru = new THREE.Mesh(R.geometria(), MATP.lakier); c.add(ru); this.lamp = this.lampC = this.lid = this.lidC = 0; G.visible = false; scena.add(G); return G;
  },
  /* ---- wnętrze: brązowa skóra, drewniana kierownica, miś na desce i zielony ekranik ---- */
  wystroj(tak) {
    const W = gracz.zwykle.userData.wnetrze, M = kabina.M; if (!this.W) { if (!tak) return; this.zbuduj(W); } this.W.visible = tak; this.kap.visible = tak; kabina.E.position.z = tak ? .165 : .08; M.miekki.color.setRGB(...(tak ? [1.22, .92, .62] : [1, 1, 1])); M.skora.color.setRGB(...(tak ? [2.6, 1.25, .5] : [1, 1, 1])); M.polysk.color.setRGB(...(tak ? [1.12, 1.02, .86] : [1, 1, 1]));
  },
  zbuduj(W) {
    const G = this.W = new THREE.Group(), M = kabina.M, St = (o, n) => doKabiny(new THREE.MeshStandardMaterial(Object.assign({ metalness: 0, envMapIntensity: .5, vertexColors: true }, o)), n), fu = St({ roughness: .96, envMapIntensity: .2 }), P = new Partia();
    /* pluszowy miś siedzi na desce po stronie pasażera */
    const br = 0x7b4f28, ja = 0xa87a48, cz = 0x15110e, kula = (x, y, z, a, b, c, k, n) => P.siatka(new THREE.SphereGeometry(1, n || 20, 14), new THREE.Matrix4().makeScale(a, b, c).setPosition(x, y, z), k), X = 0, Y = 0; kula(X, Y + .048, 0, .036, .046, .038, br); kula(X - .012, Y + .045, 0, .028, .034, .028, ja); kula(X - .004, Y + .115, 0, .036, .034, .038, br); kula(X - .034, Y + .106, 0, .016, .013, .017, ja); kula(X - .049, Y + .111, 0, .005, .004, .006, cz, 10); for (const s of [-1, 1]) { kula(X + .002, Y + .145, s * .029, .008, .013, .013, br); kula(X - .004, Y + .145, s * .029, .006, .009, .009, ja); kula(X - .035, Y + .125, s * .0145, .0045, .0045, .0045, 0x1a1a1c, 10); kula(X - .012, Y + .062, s * .042, .013, .03, .013, br); kula(X - .034, Y + .016, s * .026, .034, .0145, .0155, br); kula(X - .066, Y + .018, s * .027, .007, .017, .016, ja); } const mis = this.mis = new THREE.Mesh(P.geometria(), fu); mis.position.set(.70, .948, .76); mis.rotation.y = .72; G.add(mis);
    /* mały ekranik w drewnianej ramce, nad zegarami po prawej stronie kierownicy */
    this.cE = plotno(320, 200); this.tE = tekstura(this.cE, false); this.tE.generateMipmaps = false; this.tE.minFilter = THREE.LinearFilter; const E = new THREE.Group(), Q = new Partia(), w = .125, h = .078; pudR(Q, 0, 0, -.012, w + .022, h + .022, .03, .009, 0x6b3b1a); pudR(Q, 0, 0, .0025, w + .007, h + .007, .003, .004, 0x101211); for (const s of [-1, 1]) Q.siatka(new THREE.CylinderGeometry(.0045, .0045, .008, 14), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * .061, -.046, .004), 0xc9a24a); pudR(Q, 0, -.07, -.016, .03, .06, .02, .006, 0x2a2d30); E.add(new THREE.Mesh(Q.geometria(), M.polysk)); this.mE = new THREE.MeshBasicMaterial({ map: this.tE, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mE); e.position.z = .0046; E.add(e); E.position.set(.495, 1.043, -.122); E.lookAt(-.45, 1.225, -.34); G.add(E); this.E = E; W.add(G); this.ekranik();
    /* czarny dekielek z zielonym paskiem zamiast znaku nauki jazdy */
    { const K = this.kap = new THREE.Group(), D = new Partia(); D.siatka(new THREE.CylinderGeometry(.0205, .0205, .0035, 36).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(0, .002, .0082), 0x17181a); D.siatka(new THREE.TorusGeometry(.0172, .0012, 8, 40), new THREE.Matrix4().makeTranslation(0, .002, .0098), BEAN_KOL); K.add(new THREE.Mesh(D.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 }))); gracz.zwykle.userData.kierownica.add(K); }
  },
  ekranik() {
    const c = this.cE, g = c.getContext('2d'), F = (s, w) => { g.font = `${w || 700} ${s}px 'Barlow Semi Condensed',Arial`; }, z = '#8dff6a', ci = '#2f7a2a', T = this.cel, m = gra.czas % .5 < .28; g.fillStyle = '#06170a'; g.fillRect(0, 0, 320, 200); g.strokeStyle = '#0f3314'; g.lineWidth = 1; for (let i = 0; i < 200; i += 5) { g.beginPath(); g.moveTo(0, i); g.lineTo(320, i); g.stroke(); }
    /* po lewej radar z autami przed maską, po prawej stan broni */
    const x0 = 78, y0 = 156, R = 66; g.strokeStyle = ci; g.lineWidth = 2; for (const r of [.5, 1]) { g.beginPath(); g.arc(x0, y0, R * r * 2, -Math.PI / 2 - .55, -Math.PI / 2 + .55); g.stroke(); } g.beginPath(); g.moveTo(x0 - 69, y0 - 112); g.lineTo(x0, y0); g.lineTo(x0 + 69, y0 - 112); g.stroke(); g.fillStyle = z; g.fillRect(x0 - 5, y0, 10, 14); const C = Math.cos(gracz.k), S = Math.sin(gracz.k); for (const p of ruch.auta) { if (p.vr) continue; const dx = p.x - gracz.x, dz = p.z - gracz.z, a = dx * C + dz * S, b = -dx * S + dz * C; if (a < 0 || a > 130 || Math.abs(b) > a * .62 + 3) continue; const q = T && T.q === p; g.fillStyle = q ? '#ff5b3a' : z; const r = q ? (m ? 7 : 5) : 4; g.fillRect(x0 + b - r / 2, y0 - a - r / 2, r, r); }
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const lin = (y, k, n, t) => { g.fillStyle = t > 0 ? ci : z; g.fillRect(162, y - 24, 28, 30); g.fillStyle = '#06170a'; F(28); g.textAlign = 'center'; g.fillText(k, 176, y); g.textAlign = 'left'; g.fillStyle = t > 0 ? ci : z; F(25, 600); g.fillText(n, 200, y); if (t > 0) { g.fillRect(200, y + 6, 104 * (1 - Math.min(1, t)), 3); } }; lin(32, '1', 'Rakiety', this.prze / 1.1); lin(75, '2', 'Bomba', this.przB / 3); lin(118, '3', 'Odrzut', this.przS / 3.2); g.fillStyle = T && T.q ? '#ff7a50' : ci; F(30); g.fillText(T && T.q ? 'Cel ' + Math.round(T.d) + ' m' : 'Brak celu', 164, 164); F(15, 600); g.fillStyle = ci; g.fillText('BEAN-O-MATIC', 164, 188); this.tE.needsUpdate = true;
  },
  /* ---- wsiadanie ---- */
  przesiadka(tak) {
    const g = gracz; if (!!g.bean === tak) return; if (tak) { if (g.sport) g.tryb(false); g.bean = true; g.manual = false; g.wsteczny = false; g.zamien(this.model(), OSIAGI.bean); this.prze = this.przB = this.przS = this.y = this.vy = 0; this.skokT = this.bombaT = -1; this.lid = this.lidC = this.lamp = this.lampC = 0; } else { const u = this.G.userData.nadwozie.geometry.userData; if (u.ixK) this.G.userData.nadwozie.geometry.setIndex(u.ix0); g.bean = false; g.zamien(g.zwykle, OSIAGI.zwykle); if (this.C) this.C.visible = false; } this.wystroj(tak);
  },
  ustaw(start) {
    const m = this.moze(), byl = !!gracz.bean; this.przesiadka(m); if (m) gracz.manual = false; if (byl === m) return; if (!start) { if (!m && !gracz.czolg && !gracz.heli) gracz.manual = zapis.ust.skrzynia === 'man'; gracz.wsteczny = false; gracz.bieg = gracz.nowy = 1; gracz.G.visible = true; dymTrybu(gracz); ustawKamere(gra.kamera); if (m) { dzwiek.sport(); ui.komunikat(this.powitanie(), 'ok', 5500); } }
  },
  powitanie: () => ['Mr. Bean mode', ui.dotyk() ? 'Przyciski: rakiety, bomba i odrzut.' : '1 rakiety, 2 wielka bomba, 3 dym wypycha auto nad innymi.'],
  karta() { if (!admin.jest()) return ''; const w = !!zapis.ust.bean; return `<div class="czolg-w bean-w ${w ? 'wl' : ''}"><button type="button" data-a="bean" aria-pressed="${w}"><b>Mr. Bean mode</b><span>${w ? 'Włączony. Jeździsz małym zielono-czarnym autem.' : 'Przesuń dźwignię, a wsiądziesz do zielono-czarnego auta Mr. Beana.'}</span><i aria-hidden="true"><em></em></i></button>${w ? '<p>Klawisz 1: z reflektorów wylatują rakiety w auto, na którym jest celownik. Klawisz 2: otwiera się maska i wyskakuje wielka bomba. Klawisz 3: dym wypycha auto w górę i przelatujesz nad autem z przodu. Auto, w które wjedziesz, robi salto i ląduje na dachu. Po 5 sekundach wszystko jest naprawione. Skrzynia zawsze jest automatyczna. Na egzaminie i na placu wraca elka.</p><button type="button" class="przyc ziel" data-a="dowolna">Jedź</button>' : ''}</div>`; },
  przelacz() { const u = zapis.ust; u.bean = !u.bean; if (u.bean) tylkoTryb('bean'); zapisz(); const t = ui.$('tresc'), s = t.scrollTop; ui.karta('ust'); t.scrollTop = s; const b = t.querySelector('[data-a=bean]'); if (b) b.focus({ preventScroll: true }); if (u.bean) dzwiek.start(); dzwiek.bieg(); },
  /* ---- celownik: trzyma się auta, które jest najbardziej na wprost ---- */
  widac(x, y, z) { const g = gracz, d = Math.hypot(x - g.x, z - g.z), n = Math.ceil(d / 3), y0 = (g.wys || 0) + .9; for (let i = 1; i < n; i++) { const f = i / n, D = heli.dach(lerp(g.x, x, f), lerp(g.z, z, f)); if (D && D.h > lerp(y0, y, f)) return false; } return true; },
  namierz() {
    const g = gracz, l = [], pr = (q, y) => { const dx = q.x - g.x, dz = q.z - g.z, d = Math.hypot(dx, dz); if (d < 5 || d > 140) return; const a = Math.abs(kat(Math.atan2(dz, dx) - g.k)); if (a > .3 + 1.6 / d) return; l.push([a * 62 + d * .22 - (this.cel && this.cel.q === q ? 7 : 0), { q, y, x: q.x, z: q.z, d }]); };
    for (const q of razem.trafialni()) if (!q.wrakF && !(q.rozT > 0)) pr(q, q.G.position.y + .9); for (const p of ruch.auta) if (!p.vr && !p.rozw) pr(p, p.G.position.y + (p.fik && p.fik.etap !== 'lezy' ? 0 : p.sz > 2.2 ? 1.3 : .7)); l.sort((a, b) => a[0] - b[0]); for (const [, T] of l.slice(0, 4)) if (this.widac(T.x, T.y, T.z)) return T;
    const D = 42, x = g.x + Math.cos(g.k) * D, z = g.z + Math.sin(g.k) * D; return { q: null, x, z, y: heli.teren(x, z)[0] + .5, d: D };
  },
  sprajt() {
    if (this.C) return this.C; const c = plotno(256, 256), g = c.getContext('2d'), r = (w, s) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.arc(128, 128, 84, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, C = Math.cos(a), S = Math.sin(a); g.beginPath(); g.moveTo(128 + C * 118, 128 + S * 118); g.lineTo(128 + C * 46, 128 + S * 46); g.stroke(); } }; g.lineCap = 'round'; r(24, '#000b'); r(13, '#fff'); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill();
    this.C = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); this.C.renderOrder = 7; scena.add(this.C); return this.C;
  },
  /* ---- strzały ---- */
  punkt(x, y, z) { const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k); return { x: g.x + c * x - s * z, y: (g.wys || 0) + y + x * Math.tan(g.pochyl || 0), z: g.z + s * x + c * z }; },
  gotowe() { return gracz.bean && !gracz.pieszo && gra.stan === 'jazda' && !dzialo.roz && !czolg.zg && !gracz.tonie; },
  strzal(n) { if (!this.gotowe()) return false; if (n === 3) return this.skok(); if (n === 1) { if (this.prze > 0 || this.lampC > .01 && this.rakT > 0) return false; this.prze = 1.1; this.lampC = 1; this.rakT = .16; dzwiek.stuk(.12); return true; } if (this.przB > 0 || this.bombaT >= 0) return false; this.przB = 3; this.bombaT = 0; this.lidC = 1; dzwiek.stuk(.2); return true; },
  /* odrzut: chmura dymu podrzuca auto i pcha je do przodu, tak że przelatuje nad cudzym autem */
  y: 0, vy: 0, przS: 0, skokT: -1, wisi: 0,
  skok() {
    if (this.przS > 0 || this.y > 0) return false; const g = gracz; this.przS = 3.2; this.vy = 10.4; this.y = .02; this.skokT = 0; this.wisi = 0; dzwiek.rakieta(.9); dzwiek.stuk(.35); gra.wstrzas = Math.max(gra.wstrzas || 0, .4);
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, r = losuj(2, 6.5); czastka(g.x + Math.cos(a) * .9, (g.wys || 0) + .2, g.z + Math.sin(a) * .7, Math.cos(g.kv) * g.v * .35 + Math.cos(a) * r, losuj(.2, 1.8), Math.sin(g.kv) * g.v * .35 + Math.sin(a) * r, losuj(.7, 1.5), .5, 2.6, K_DYM, .5, -.15, 2); } return true;
  },
  /* czy gracz przelatuje teraz nad tym pojazdem; po torach jeżdżą za wysokie */
  nad(q) { return this.y > (q.m || q.szyn ? 99 : q.vr ? 1.75 : q.sz > 2.2 ? 3.05 : 1.35); },
  lot(dt) {
    this.przS -= dt; if (this.skokT < 0) return; const g = gracz, t = this.skokT += dt; if (t < .55 && g.v > -1) g.v = Math.max(g.v, Math.min(48, g.v + 21 * dt)); this.vy -= 14.5 * dt; let y = this.y + this.vy * dt;
    /* nad dachem dym podtrzymuje auto jeszcze przez chwilę, żeby nie spadło komuś na głowę */
    if (this.vy < 0 && this.wisi < 1.4 && y < 3.3) for (const q of [...ruch.auta, ...razem.goscie]) if (!q.m && !q.fik && Math.abs(q.x - g.x) < 12 && Math.abs(q.z - g.z) < 12) { const h = q.sz > 2.2 ? 3.2 : q.vr ? 1.9 : 1.6; if (y < h && this.y > h - .6 && styk({ x: g.x, z: g.z, k: g.k, dl: g.dl + 1.6, sz: g.sz + .3 }, q)) { y = h; this.vy = 0; this.wisi += dt; g.v = Math.min(48, Math.max(g.v, Math.abs(q.v || 0) + 7)); break; } }
    if (t < .5 || this.wisi && !this.vy) for (let i = 0; i < 3; i++) { const P = this.punkt(-.9 + rozrzut(.5), 0, rozrzut(.6)); czastka(P.x, P.y + .15, P.z, Math.cos(g.kv) * g.v * .4 + rozrzut(1.2), losuj(-5, -2), Math.sin(g.kv) * g.v * .4 + rozrzut(1.2), losuj(.5, 1.1), .35, 2.1, K_DYM, .5, -.1, 1.8); }
    if (y <= 0) { this.y = 0; this.skokT = -1; const s = kl(-this.vy / 11, .2, 1); this.vy = 0; dzwiek.stuk(s * .6); gra.wstrzas = Math.max(gra.wstrzas || 0, s * .42); g.poch -= .05 * s; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; czastka(g.x + Math.cos(a) * 1.3, (g.wys || 0) + .15, g.z + Math.sin(a) * 1.1, Math.cos(g.kv) * g.v * .5 + Math.cos(a) * 3, losuj(.2, 1), Math.sin(g.kv) * g.v * .5 + Math.sin(a) * 3, losuj(.3, .8), .3, 1.4, K_DYM, .34, 0, 2.4); } return; }
    this.y = y; const n = kl(this.vy * .013, -.09, .13) * kl(y, 0, 1); pancer.dy += y; pancer.dn += n; g.wys = (g.wys || 0) + y; g.pochyl = (g.pochyl || 0) + n;
  },
  rakiety() {
    const D = beanAuta.lampy.bean, T = this.namierz(), z2 = v => Math.round(v * 100) / 100, V = Math.max(0, gracz.v); this.cel = T; for (const s of [-1, 1]) {
      const P = this.punkt(D.x + .25, D.y, s * D.z); Object.assign(P, { heli: true, bean: true, moj: true, t: 0, k: gracz.k + s * .16, vh: 26 + V, vy: 1.6, g: .01, cel: T, m: dzialo.model() }); P.m.scale.setScalar(.45); if (s < 0) { dzialo.nr = dzialo.nr % 9999 + 1; P.nr = dzialo.nr; dzialo.ost = [P.nr, Math.round(razem.teraz()), z2(P.x), z2(P.y), z2(P.z), Math.round(Math.atan2(T.z - P.z, T.x - P.x) * 1e4) / 1e4, z2((T.y - P.y) / Math.max(4, T.d) * 60), 0, 0, 0, 0, 0]; heli.ostV = 60; } else P.nr = -1; P.m.position.set(P.x, P.y, P.z); dzialo.pociski.push(P); heli.blysk(P, s < 0 ? .9 : .5); }
    gra.wstrzas = Math.max(gra.wstrzas || 0, .28);
  },
  bomba() {
    const T = this.namierz(), z2 = v => Math.round(v * 100) / 100, P = this.punkt(1.3, 1.25, 0), q = T.q, v = q ? (q.wrak ? Math.hypot(q.wrak.vx || 0, q.wrak.vz || 0) : q.v || 0) : 0, kq = q ? (q.wrak ? Math.atan2(q.wrak.vz, q.wrak.vx) : q.kv === undefined ? q.k : q.kv) : 0; let t = kl(T.d / 30, .75, 2.4); const X = T.x + Math.cos(kq) * v * t, Z = T.z + Math.sin(kq) * v * t, d = Math.hypot(X - P.x, Z - P.z), m = new THREE.Mesh(helCzesci().bomba, helCzesci().stal); m.castShadow = true; m.frustumCulled = false; m.scale.setScalar(.95); m.rotation.order = 'YXZ'; scena.add(m); m.position.set(P.x, P.y, P.z);
    heli.nrB = heli.nrB % 9999 + 1; const k = Math.atan2(Z - P.z, X - P.x); Object.assign(P, { heli: true, bean: true, moj: true, bomba: true, nr: heli.nrB, t: 0, k, k0: k, vh: d / t, vy: (T.y - P.y) / t + 9.81 * t / 2, g: 9.81, m, cel: T, T: t }); dzialo.pociski.push(P); heli.ostB = [P.nr, Math.round(razem.teraz()), z2(P.x), z2(P.y), z2(P.z), Math.round(k * 1e4) / 1e4, z2(P.vy), 0, 0, 0, 0, z2(P.vh)]; dzwiek.rakieta(.7); dzwiek.gwizd(t); dzialo.blask(P.x, P.y, P.z, 2.4, 8); gra.wstrzas = Math.max(gra.wstrzas || 0, .5); for (let i = 0; i < 16; i++) { const a = Math.random() * TAU; czastka(P.x, P.y - .2, P.z, Math.cos(a) * losuj(1, 4), losuj(.5, 3.4), Math.sin(a) * losuj(1, 4), losuj(.5, 1.2), .4, 2, K_DYM, .3, -.1, 2.2); }
  },
  /* pociski same skręcają za uciekającym autem */
  prowadz(dt) {
    for (const P of dzialo.pociski) { if (!P.bean || !P.cel) continue; const T = P.cel, q = T.q, x = q ? q.x : T.x, z = q ? q.z : T.z, y = q ? q.G.position.y + (q.wrak && Math.cos(q.wrak.fi || 0) < 0 ? -.6 : .7) : T.y, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
      if (P.bomba) { const zo = Math.max(.12, P.T - P.t); if (q && zo > .15) { P.k = Math.atan2(dz, dx); P.vh = Math.min(70, d / zo); P.vy = (y - P.y) / zo + P.g * zo / 2; } continue; }
      P.vh = Math.min(74, P.vh + 62 * dt); if (P.t < .12) continue; const o = kat(Math.atan2(dz, dx) - P.k), r = (d < 14 ? 14 : 5.5) * dt; if (Math.abs(o) > 1.9) { P.cel = null; continue; } P.k = kat(P.k + kl(o, -r, r)); const vy = (y - P.y) / Math.max(.05, d / P.vh); P.vy += kl(vy - P.vy, -46 * dt, 46 * dt); }
  },
  /* po trafieniu bombą z auta nie zostaje wiele */
  poBombie(p) { if (!p) return; if (p.zgZ) dzialo.gniec(p.zgZ, .34); for (const L of dzialo.loty) if (L.p === p) { L.vy *= 1.45; L.T = 2 * L.vy / 9.81; L.om *= 2; } for (let i = 0; i < 3; i++) odpadaZAuta(p.G.userData, p, p.x + rozrzut(1), p.z + rozrzut(1), rozrzut(1), rozrzut(1), 16, rozrzut(9), rozrzut(9)); },
  /* całe auto z powrotem: w ruchu wraca na swój pas, z parkingu na swoje miejsce */
  odbuduj(p) {
    if (p.usuniety || !p.G.parent) return; if (!ruch.auta.includes(p) || razem.trafialni().length || p.obcy) { dzialo.zabierz(p); return; } const i = dzialo.wraki.indexOf(p); if (i >= 0) dzialo.wraki.splice(i, 1); dzialo.loty = dzialo.loty.filter(L => L.p !== p); zweglony(p.G, false); if (p.zgZ) { p.zgZ.napraw(); p.zgZ = null; } wyklep(p.G.userData); p.rozw = p.plonie = false; p.fik = null; p.wrak = { vx: 0, vz: 0, om: 0, fi: 0, rv: 0, t: 5.6, wraca: 0, sila: 0, dal: true }; p.G.rotation.x = p.G.rotation.z = 0; pokazWraka(p, 0); p.G.position.y += p.wy || 0; const gl = kl(1 - Math.hypot(p.x - gracz.x, p.z - gracz.z) / 60, 0, 1); if (gl) dzwiek.stuk(gl * .3); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; czastka(p.x + Math.cos(a) * 1.6, p.G.position.y + .3, p.z + Math.sin(a) * 1.6, Math.cos(a) * 1.6, losuj(.6, 2), Math.sin(a) * 1.6, losuj(.5, 1), .3, 1.8, K_DYM, .26, -.1, 2); }
  },
  /* uderzone auto wylatuje w powietrze i ląduje na dachu */
  staranuj(q) {
    const g = gracz, V = Math.abs(g.v), c = Math.cos(g.kv), s = Math.sin(g.kv), px = (q.x + g.x) / 2, pz = (q.z + g.z) / 2; if (!fikolki.uderz(g, q, V, g.v < 0 ? g.kv + Math.PI : g.kv)) return false;
    wgniec(q.G.userData, px, pz, c, s, q.x, q.z, q.k, V); g.v *= .9; this.trafione++; dzwiek.stuk(kl(V / 13, .25, 1)); dzwiek.klaks(6); gra.wstrzas = Math.max(gra.wstrzas || 0, kl(V / 26, .15, .7)); iskry(px, .6, pz, c, s, 6 + V * .4); return true;
  },
  /* ---- co krok ruchu ---- */
  krok(dt) {
    fikolki.krok(dt); for (const p of [...dzialo.wraki]) if (p.napT > 0 && (p.napT -= dt) <= 0) this.odbuduj(p); if (!gracz.bean) { if (this.C) this.C.visible = false; return; }
    this.prze -= dt; this.przB -= dt; this.lot(dt); this.prowadz(dt); if (this.rakT > 0 && (this.rakT -= dt) <= 0) { if (this.gotowe()) this.rakiety(); this.lampZ = .55; } if (this.lampZ > 0 && (this.lampZ -= dt) <= 0) this.lampC = 0;
    if (this.bombaT >= 0) { const a = this.bombaT; this.bombaT += dt; if (a < .5 && this.bombaT >= .5) { if (this.gotowe()) this.bomba(); this.pusta = true; } if (this.bombaT > 1.25) this.lidC = 0; if (this.bombaT > 2) { this.bombaT = -1; this.pusta = false; } }
    this.lid += kl(this.lidC - this.lid, -dt * 2.6, dt * 4.2); this.lamp += kl(this.lampC - this.lamp, -dt * 4, dt * 9);
  },
  /* ---- co klatkę ---- */
  klatka(dt) {
    const g = gracz, H = ui.$('hud'), jest = !!g.bean && !g.pieszo; if (this.hudB !== jest) { this.hudB = jest; H.classList.toggle('bean', jest); } if (!g.bean) return; const e = this.lid * this.lid * (3 - 2 * this.lid), b = this.bombaT; if (this.H) { this.H.rotation.z = e * 1.02; this.B.visible = !this.pusta && (e > .01); this.B.position.y = .56 + kl(b < 0 ? 0 : (b - .2) / .3, 0, 1) ** 2 * .5; this.B.rotation.z = kl(b < 0 ? 0 : (b - .2) / .3, 0, 1) * .5; } for (const l of g.G.userData.lampyB) l.rotation.z = this.lamp * 1.5; if (this.lamp > .05) g.G.userData.refl.visible = false;
    if (gra.kamera === 'kabina' && this.W && this.W.visible) { if (this.n % 8 === 0) this.ekranik(); if (this.mis) this.mis.rotation.z = -(g.poch || 0) * 1.5 + Math.sin(gra.czas * 3) * .006; this.mE.color.setScalar(pogoda.noc ? .8 : 1.1); }
    const C = this.sprajt(), w = this.gotowe(); this.n++; C.visible = w; if (!w) { this.cel = null; return; } if (this.n % 4 === 1 || !this.cel) { const T = this.namierz(), no = !this.cel || this.cel.q !== T.q; if (no) this.blT = 1; if (no && T.q && gra.czas - (this.pisk || 0) > .6) { this.pisk = gra.czas; dzwiek.stuk(.05); } this.cel = T; } const T = this.cel, q = T.q, Y = q ? q.G.position.y + (q.wrak && Math.cos(q.wrak.fi || 0) < 0 ? -.7 : q.sz > 2.2 ? 1.3 : .7) : T.y, x = q ? q.x : T.x, z = q ? q.z : T.z, f = Math.min(1, (dt || 0) * (q ? 14 : 9) + (this.cel0 ? 0 : 1)); this.cel0 = true; this.blT = Math.max(0, (this.blT || 0) - (dt || 0) * 3.2); const p = C.position; p.x += (x - p.x) * f; p.z += (z - p.z) * f; p.y += (Y - p.y) * f; if (Math.hypot(x - p.x, z - p.z) > 60) p.set(x, Y, z);
    const r = kl(kamera.position.distanceTo(p) * .062, .8, 9) * (1 + this.blT * .7); C.scale.set(r, r, 1); C.material.rotation = q ? this.blT * 1.6 + gra.czas * .5 : 0; C.material.color.setHex(q ? 0xff4a2e : 0xa8f03c); C.material.opacity = q ? .95 : .55;
  },
  czysc() { fikolki.czysc(); this.cel = null; this.y = this.vy = this.przS = 0; this.skokT = -1; this.bombaT = -1; this.pusta = false; this.rakT = this.lampZ = 0; this.lid = this.lidC = this.lamp = this.lampC = 0; if (this.C) this.C.visible = false; }
};
AKCJE.bean = () => bean.przelacz();
