/* ============================================================
   RADIOWÓZ — najszybsze auto w grze, tylko dla administratora.
   Samo jedzie 490 km/h, a z nitro (spacja) prawie 580.
   1: światła i syrena, wszystkie auta zjeżdżają na bok.
   2: auto z celownika hamuje i staje przy krawędzi.
   3: pocisk, po którym inny gracz traci na minutę wszystkie moce,
      Mr. Bean traci swoje sztuczki, a zwykłe auto gubi koła.
   4: kolczatka. 5: dwa radiowozy jadą z przodu. 6: fotoradar.
   7: magnes, który ciągnie auto za sobą. 8: megafon.
   9: policyjny helikopter, który sam zatrzymuje auta.
   Auto jest wpisem w kolekcji (kolekcja.js), a nadwozie robi
   narzedzia/auta_sdf.py. Innym graczom moce wysyła wiadomość „r”.
   ============================================================ */
'use strict';
OSIAGI.radiowoz = { moc: 1100, gran: 17, mu: 2.3, prz: .46, ciag: .4, opor: .0004, zm: 2.5, trawa: .3 };
OSIAGI.radiowozNitro = { moc: 4200, gran: 35, mu: 5, prz: .46, ciag: .4, opor: .00036, zm: 2.5, trawa: .15 };
/* ile trwa moc i po ilu sekundach od użycia działa znowu; sygnały włącza się i wyłącza */
const RADIO_MOCE = [null, ['Sygnały', 0, .4], ['Stop', .8, 1.2], ['Pocisk', .8, 2.6], ['Kolczatka', .9, 5], ['Wsparcie', 25, 32], ['Fotoradar', 1, 4], ['Magnes', 12, 14], ['Megafon', 4, 6], ['Helikopter', 24, 32]];
const RADIO_NAZWY = ['', 'sygnaly', 'stop', 'pocisk', 'kolce', 'wsparcie', 'radar', 'magnes', 'megafon', 'smiglo'];
/* największa prędkość z nitro i bez niego w metrach na sekundę, a potem: na ile sekund tracą moce inny gracz i Mr. Bean */
const RADIO_MAX = 160, RADIO_BEZ = 136, BEZ_MOCY = 60, BEAN_BEZ_MOCY = 90, K_PAT = [.3, .55, 1], K_ELEK = [.75, .88, 1];

/* przechodnie podnoszą ręce, gdy usłyszą megafon */
GESTY.rece = t => ({ 5: -.03, 8: .04, 14: .06, 15: 2.55 + .04 * Math.sin(t * 5), 16: .28, 17: 0, 18: .42, 20: 2.55 - .04 * Math.sin(t * 5), 21: .28, 22: 0, 23: .42 });

const radiowoz = {
  bat: 1, laduje: false, ch: Array(10).fill(0), tr: Array(10).fill(0), n: 0, turbo: false, syg: false, mowil: {}, MOCE: RADIO_MOCE, kule: [], pasy: [], toczy: [], napisy: [], bezKol: [], hol: null, holA: 0, esk: null, blyski: [], bezT: 0, mStop: 0, kapT: 0, gasT: 0, zatrzymane: 0, mandaty: 0,

  /* ---------- wsiadanie ---------- */
  przesiadka(tak) { const g = gracz; if (!!g.patrol === tak) return; g.patrol = tak; if (tak) { g.manual = false; g.wsteczny = false; this.bat = 1; } this.zeruj(); if (!tak) { if (bean.C) bean.C.visible = false; bean.cel = null; } },
  powitanie: () => ['Radiowóz', ui.dotyk() ? 'Nitro i przyciski 1–9 to moce policji.' : '1: światła i wszyscy zjeżdżają, 2: zatrzymaj auto z celownika, 3: zabierz mu moce. Spacja: nitro.'],
  raz(k, t) { if (this.mowil[k]) return; this.mowil[k] = true; ui.komunikat(t, 'ok', 3600); },
  gotowe() { return !!gracz.patrol && !gracz.pieszo && gra.stan === 'jazda' && !dzialo.roz && !czolg.zg && !gracz.tonie && !poscig.lot && !moceR.stoi() && !this.rozbrojony(); },
  /* na sygnale policji wolno jechać szybciej i na czerwonym */
  bezkarne: () => !!gracz && !!gracz.patrol && radiowoz.syg,
  moc(n) {
    if (this.rozbrojony()) { this.bezMocyNapis(); return false; } if (!this.gotowe() || !RADIO_MOCE[n]) return false; /* drugie 7 puszcza auto z magnesu */ if (n === 7 && this.hol) { this.pusc(); this.tr[7] = 0; return true; } if (this.ch[n] > 0) { dzwiek.ton(210, .07, .05, 'sine'); return false; } if (this[RADIO_NAZWY[n]]() === false) return false; this.ch[n] = RADIO_MOCE[n][2]; this.tr[n] = RADIO_MOCE[n][1]; return true;
  },
  /* jak nazwać auto, w które się celuje */
  imie(q) { if (!q) return ''; if (razem.goscie.includes(q)) return q.rej; if (q.typ === 'w') return 'Wyścigówka'; if (q.bean) return 'Mr. Bean'; const U = q.G.userData; return KOL_NAZWY[U.typ] || { autobus: 'Autobus', ciezarowka: 'Ciężarówka', plug: 'Pług', karetka: 'Karetka' }[q.rodzaj] || 'Auto'; },
  /* celownik odświeża się co chwilę, więc auto, które właśnie zniknęło, nie może zostać celem */
  naCelu() { const T = bean.cel; return T && T.q && T.q.G && T.q.G.parent ? T : bean.namierz(); },
  cel(nie) { const T = this.naCelu(), q = T && T.q; if (!q && nie) { ui.komunikat(['Nie ma kogo ' + nie, 'Ustaw auto przodem do celu, aż celownik zrobi się czerwony.'], 'zle', 2400); return null; } return q; },

  /* ---------- 1: światła i syrena ---------- */
  sygnaly() { this.syg = !this.syg; dzwiek.ton(this.syg ? 880 : 520, .1, .05, 'square'); if (this.syg) this.raz(1, ['Sygnały włączone', 'Wszystkie auta zjeżdżają Ci z drogi. Na sygnale wolno jechać szybko i na czerwonym.']); return true; },
  /* kto jedzie teraz na sygnale: ja albo inni gracze w radiowozach */
  zrodla() { const l = []; if (this.syg && gracz.patrol) { const g = gracz.pieszo && pieszo.A || gracz; l.push({ x: g.x, z: g.z, k: g.k, v: Math.abs(g.v || 0), wy: g.wys || 0 }); } for (const q of razem.goscie) if (moceR.bity(q) & FL.sygnaly && this.toRadiowoz(q)) l.push({ x: q.x, z: q.z, k: q.k, v: Math.abs(q.v || 0), wy: q.G.position.y }); return l; },
  toRadiowoz: q => String(q.rodz || '').startsWith('k:radiowoz'),
  /* każde auto dostaje polecenie: patV to największa prędkość, a patO miejsce, na które ma zjechać */
  kazania() {
    const Z = this.zrodla(), t = gra.czas; let byly = false; if (!Z.length && !this.byly && !(this.stopDo > t)) return; for (const p of ruch.auta) {
      const stop = p.stopR > t; let blisko = stop, l0 = 0; if (p.bean || p.wrak || p.vr || p.m || p.obcy || p.rodzaj === 'karetka') { if (!p.bean) p.patV = p.patO = undefined; continue; }
      if (!stop) for (const z of Z) { const dx = p.x - z.x, dz = p.z - z.z; if (Math.abs(dx) > 260 || Math.abs(dz) > 260 || Math.abs((p.wy || 0) - z.wy) > 5) continue; const c = Math.cos(z.k), s = Math.sin(z.k), l = dx * c + dz * s, b = Math.abs(-dx * s + dz * c); if (l > -13 && l < kl(75 + z.v * 1.5, 75, 240) && b < 15 + Math.max(0, l) * .55) { blisko = true; l0 = l; break; } }
      if (!blisko) { p.patV = p.patO = undefined; continue; } byly = true; this.poleceZjazd(p, stop, l0);
    }
    this.byly = byly;
  },
  poleceZjazd(p, stop) {
    if (gra.mod === ekspres) { const m = Math.min(...[0, 20, 40, 60].map(d => TOR_E.pob(p.s + d))); p.patO = p.pasN ? Math.max(TOR_E.lewa(p.s), -m - 9) : m; p.patV = stop ? 0 : 22; return; }
    if (gra.mod === lodz) {
      if (p.tor.luk) { p.patO = p.off; p.patV = undefined; return; } const e = p.tor.e, szybka = e.lim >= 80; if ((p.patT || 0) < gra.czas || p.patE !== p.tor.id) { p.patT = gra.czas + .3; p.patE = p.tor.id; p.patO = this.krawedz(p); }
      p.patV = stop ? 0 : szybka ? 18 : Math.abs(p.patO - p.off) < .25 ? 0 : 4.5; return;
    }
    if (gra.mod === ulice) { p.patO = .5; p.patV = stop ? 0 : Math.abs((p.odS || 0) - .5) < .1 ? 0 : 3.5; return; }
    if (!p.naPasie) { p.patV = p.patO = undefined; return; } p.patO = p.tor.o.u.tram ? .75 : .95; p.patV = stop || Math.abs(p.off - p.patO) < .2 ? 0 : 4.5;
  },
  /* w Łodzi: jak najbliżej krawędzi, a na wąskiej ulicy także na pobocze, byle środkiem dało się przejechać. Omija drzewa, latarnie i zaparkowane auta */
  krawedz(p) {
    const t = p.tor, e = t.e, b = Lpas(e, t.pas), sr = p.sz / 2, zn = b < -.1 ? -1 : 1; if (e.rondo) return 0; const srodek = e.jedno && !e.dwa ? -e.w + 2.5 + sr : 1.3 + sr, c = kl(srodek, e.w - sr - .1, Math.max(e.w + .9 - sr, e.w - sr - .1)); let o = zn * c - b;
    for (let i = 0; i < 6 && zn * o > .1; i++, o -= zn * .3) { let wolne = true; for (const d of [0, 3.5, 7]) { const q = t.at(Math.min(t.L, p.s + d)), x = q.x - Math.sin(q.k) * o, z = q.z + Math.cos(q.k) * o; if (przeszkodyPrzy(x, z).some(k => !k.krzak && Math.abs(k.x) < 5e4 && wypchnij(k, x, z, sr + .1))) { wolne = false; break; } } if (wolne) return o; } return zn * Math.max(0, zn * o);
  },

  /* ---------- 2: zatrzymaj auto z celownika ---------- */
  stop() {
    const q = this.cel('zatrzymać'); if (!q) return false; if (razem.goscie.includes(q)) { if (!this.wyslij(q, 'stop')) { ui.komunikat('Nie ma teraz połączenia z tym graczem.', 'zle', 2400); return false; } this.podpis(q, 'STOP', '#ffffff', '#1546b8', 3.5); } else if (q.typ === 'w') poscig.lap(); else if (!this.zatrzymaj(q, 14)) { ui.komunikat('To auto już stoi.', '', 1800); return false; }
    this.zatrzymane++; dzwiek.powiedz('Policja! Proszę się zatrzymać.'); dzwiek.ton(980, .1, .06, 'square'); setTimeout(() => dzwiek.ton(740, .16, .06, 'square'), 120); ui.komunikat([this.imie(q) + ': zatrzymane', q.bean ? 'Mr. Bean stoi i czeka na kontrolę.' : 'Auto zjeżdża na bok i staje.'], 'ok', 2600); return true;
  },
  /* auto z ruchu hamuje, zjeżdża do krawędzi i stoi przez T sekund */
  zatrzymaj(p, T, cicho) {
    if (!p || p.m || p.vr || p.wrak || p.rozw || p.zgZ || p.fik || !p.G || !p.tor) return false; if (p.obcy) wspolny.wez(p); p.stopR = gra.czas + T; this.stopDo = Math.max(this.stopDo || 0, p.stopR + .5); if (p.bean) { p.osz = 0; if (p.fig && p.fig.typ === 'skok') p.fig = null; } if (!cicho) this.podpis(p, 'STOP', '#ffffff', '#1546b8', Math.min(T, 4)); return true;
  },

  /* ---------- 3: pocisk, który odbiera moce ---------- */
  pocisk() {
    const T = this.naCelu(), P = bean.punkt(2.5, .52, 0), q = T.q; this.kula({ x: P.x, y: P.y, z: P.z, v: 58 + Math.max(0, gracz.v), q, X: T.x, Y: T.y, Z: T.z, moj: true }); dzwiek.elektro(1); gra.wstrzas = Math.max(gra.wstrzas || 0, .22);
    const l = this.wszyscy(), z2 = v => Math.round(v * 100) / 100; for (const o of l) this.wyslij(o, 'pocisk', [z2(P.x), z2(P.y), z2(P.z), q && razem.goscie.includes(q) ? nrGracza(q.id) : 0, z2(T.x), z2(T.y), z2(T.z)]); return true;
  },
  /* poświata pocisku i błysków */
  poswiata() {
    if (!this.tK) { const c = plotno(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(190,225,255,.95)'); q.addColorStop(.45, 'rgba(50,120,255,.5)'); q.addColorStop(1, 'rgba(20,60,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); this.tK = tekstura(c, false); this.mP = new THREE.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, depthWrite: false, fog: false, toneMapped: false }); } return this.tK;
  },
  /* niebieski albo biały błysk, który szybko gaśnie */
  blysk(x, y, z, r, tempo, kol) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.poswiata(), color: kol || 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); m.position.set(x, y, z); m.scale.setScalar(r * 2); m.renderOrder = 6; scena.add(m); this.blyski.push({ m, t: 0, r, tempo }); },
  gasBlyski(dt) { for (let i = this.blyski.length - 1; i >= 0; i--) { const e = this.blyski[i]; e.t += dt * e.tempo; if (e.t > 1) { scena.remove(e.m); e.m.material.dispose(); this.blyski.splice(i, 1); continue; } e.m.material.opacity = (1 - e.t) ** 1.5; e.m.scale.setScalar(e.r * (2 + e.t * 1.2)); } },
  /* świecąca kula z niebieskimi piorunami */
  modelKuli() {
    this.poswiata(); const G = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tK, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.scale.setScalar(2.1); s.renderOrder = 6; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(7 * 4 * 2 * 3), 3)); const l = new THREE.LineSegments(g, this.mP); l.frustumCulled = false; l.renderOrder = 7; G.add(s, l); G.userData = { s, l }; scena.add(G); return G;
  },
  /* pioruny skaczą losowo dookoła środka */
  pioruny(L, r, h) { const A = L.geometry.attributes.position, a = A.array; let i = 0; for (let b = 0; b < 7; b++) { const k = Math.random() * TAU, e = losuj(-1, 1); let x = 0, y = 0, z = 0; for (let j = 1; j <= 4; j++) { const d = r * j / 4, X = Math.cos(k) * d + rozrzut(r * .2), Y = e * (h || r) * j / 4 + rozrzut(r * .2), Z = Math.sin(k) * d + rozrzut(r * .2); a[i++] = x; a[i++] = y; a[i++] = z; a[i++] = x = X; a[i++] = y = Y; a[i++] = z = Z; } } A.needsUpdate = true; },
  kula(K) { K.t = 0; K.m = this.modelKuli(); K.m.position.set(K.x, K.y, K.z); this.kule.push(K); this.blysk(K.x, K.y, K.z, 1.6, 7); return K; },
  krokKul(dt) {
    for (let i = this.kule.length - 1; i >= 0; i--) {
      const K = this.kule[i], q = K.q; K.t += dt; K.v = Math.min(210, K.v + 60 * dt); const jest = q && q.G && q.G.parent, x = jest ? q.x : K.X, z = jest ? q.z : K.Z, y = jest ? q.G.position.y + .65 : K.Y, dx = x - K.x, dy = y - K.y, dz = z - K.z, d = Math.hypot(dx, dy, dz), kr = K.v * dt;
      if (d < kr + 1.3 || K.t > 5) { K.x = x; K.y = y; K.z = z; scena.remove(K.m); K.m.userData.s.material.dispose(); K.m.userData.l.geometry.dispose(); this.kule.splice(i, 1); this.trafil(K); continue; }
      K.x += dx / d * kr; K.y += dy / d * kr; K.z += dz / d * kr; K.m.position.set(K.x, K.y, K.z); this.pioruny(K.m.userData.l, .95); K.m.userData.s.scale.setScalar(losuj(1.8, 2.5)); if (Math.random() < dt * 70) czastka(K.x, K.y, K.z, rozrzut(1.4), rozrzut(1), rozrzut(1.4), losuj(.25, .5), .1, .02, K_PAT, .95, 0, .8);
    }
  },
  trafil(K) {
    const q = K.q, d = Math.hypot(K.x - gracz.x, K.z - gracz.z); mgs.pierscien(K.x, K.y - .6, K.z, 5.5, .55); this.blysk(K.x, K.y + .3, K.z, 4.2, 3.2); if (d < 160) dzwiek.elektro(kl(1 - d / 160, 0, .9)); for (let i = 0; i < 26; i++) czastka(K.x + rozrzut(.8), K.y + rozrzut(.4), K.z + rozrzut(.8), rozrzut(5), losuj(0, 4), rozrzut(5), losuj(.3, .8), .08, .02, i % 2 ? K_PAT : K_ELEK, 1, 5, .7); if (q && q.G) this.iskrzy(q, 2.6);
    if (q === gracz) { this.dostaje(K.od || 'Policja'); return; } if (!K.moj || !q) return;
    if (razem.goscie.includes(q)) { this.podpis(q, 'BEZ MOCY', '#ffffff', '#c4161c', 5); ui.komunikat([q.rej + ' trafiony!', 'Przez ' + BEZ_MOCY + ' sekund nie użyje żadnej mocy.'], 'ok', 4200); return; }
    if (q.typ === 'w') { this.gubiKola(q); poscig.lap(); ui.komunikat(['Wyścigówka trafiona!', 'Bez kół daleko nie ucieknie.'], 'ok', 3600); return; }
    if (q.bean) { if (q.obcy) wspolny.wez(q); q.bezMocy = gra.czas + BEAN_BEZ_MOCY; q.osz = 0; if (q.fig && q.fig.typ === 'skok') q.fig = null; this.stopDo = Math.max(this.stopDo || 0, q.bezMocy); this.podpis(q, 'BEZ SZTUCZEK', '#ffffff', '#c4161c', 5); ui.komunikat(['Mr. Bean traci wszystkie sztuczki!', 'Teraz musi jechać przepisowo, tak jak inni.'], 'ok', 4600); return; }
    if (this.gubiKola(q)) { this.zatrzymaj(q, 10, true); this.raz(3, ['To auto nie miało mocy, więc zgubiło koła!', 'Za chwilę dostanie nowe.']); }
  },
  /* małe pioruny na trafionym aucie */
  iskrzy(q, T) { q.iskT = gra.czas + T; if (!this.iskry) this.iskry = new Set(); this.iskry.add(q); },
  krokIskier(dt) { if (!this.iskry) return; for (const q of this.iskry) { if (!(q.iskT > gra.czas) || !q.G) { this.iskry.delete(q); continue; } if (Math.random() < dt * 34) { const c = Math.cos(q.k), s = Math.sin(q.k), a = rozrzut((q.dl || 4) * .5), b = rozrzut((q.sz || 1.8) * .5); czastka(q.x + c * a - s * b, q.G.position.y + losuj(.4, 1.4), q.z + s * a + c * b, rozrzut(1.6), losuj(.5, 2.4), rozrzut(1.6), losuj(.2, .5), .07, .02, Math.random() < .5 ? K_PAT : K_ELEK, 1, 4, .6); } } },

  /* ---------- auto bez kół ---------- */
  gubiKola(p) {
    const U = p.G && p.G.userData; if (!U || !U.kola || !U.kola.length || this.bezKol.some(e => e.p === p) || p.rozw || p.zgZ) return false; lzejsze.pelny(U); p.G.updateMatrixWorld(true); const r = U.t && U.t.kolo || .45, v = p.v || 0, c = Math.cos(p.k), s = Math.sin(p.k);
    U.kola.forEach((w, i) => { const m = w.k.clone(); w.k.matrixWorld.decompose(m.position, m.quaternion, m.scale); scena.add(m); const pr = i % 2 ? 1 : -1, bok = pr * losuj(.6, 2.4), V = v * losuj(.85, 1.25) + losuj(1.5, 4); this.toczy.push({ m, r, x: m.position.x, z: m.position.z, y: m.position.y, vy: losuj(1.5, 3.4), vx: c * V - s * bok, vz: s * V + c * bok, t: 0, o: m.rotation.z, f: 0, zn: pr }); w.k.visible = false; });
    this.bezKol.push({ p, U, t: 0, T: 9, h: -r * .62, w: U.kola.map(q => q.k) }); dzwiek.zgniot(.7); return true;
  },
  krokKol(dt) {
    for (let i = this.toczy.length - 1; i >= 0; i--) { const e = this.toczy[i]; e.t += dt; if (e.t > 7) { scena.remove(e.m); this.toczy.splice(i, 1); continue; } const y0 = heli.teren(e.x, e.z)[0] + e.r; e.x += e.vx * dt; e.z += e.vz * dt; e.vy -= 9.81 * dt; e.y += e.vy * dt; if (e.y < y0) { e.y = y0; e.vy = e.vy < -1 ? -e.vy * .45 : 0; } const h = Math.exp(-.35 * dt); e.vx *= h; e.vz *= h; const V = Math.hypot(e.vx, e.vz); e.o -= V / e.r * dt; /* na końcu koło się kładzie */ e.f = gladko(4.2, 5, e.t); e.m.position.set(e.x, e.y - e.f * (e.r - .13), e.z); e.m.rotation.set(e.zn * e.f * Math.PI / 2, -Math.atan2(e.vz, e.vx), e.o, 'YXZ'); if (e.t > 6.4) e.m.scale.setScalar(Math.max(.01, (7 - e.t) / .6)); }
    for (let i = this.bezKol.length - 1; i >= 0; i--) { const e = this.bezKol[i], p = e.p, N = e.U.nadwozie; e.t += dt; if (e.t < e.T && p.G.parent && !p.rozw && !p.zgZ) { N.position.y = Math.max(e.h, -e.t * 3.2) + (Math.abs(p.v || 0) > 1 ? Math.random() * .025 : 0); if ((p.v || 0) > 1.2 && e.t > .12) for (let j = 0; j < 2; j++) if (Math.random() < dt * 40) czastka(p.x + rozrzut(1.6), p.G.position.y + .08, p.z + rozrzut(.9), Math.cos(p.k) * p.v * .5 + rozrzut(2), losuj(.5, 2.5), Math.sin(p.k) * p.v * .5 + rozrzut(2), losuj(.2, .6), .06, .02, [1, .72, .3], 1, 7, .4); continue; }
      N.position.y = 0; for (const k of e.w) k.visible = true; this.bezKol.splice(i, 1); if (!p.G.parent || p.rozw) continue; p.stopR = Math.min(p.stopR || 0, gra.czas + .8); const d = Math.hypot(p.x - gracz.x, p.z - gracz.z); if (d < 90) dzwiek.stuk(.3 * (1 - d / 90)); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; czastka(p.x + Math.cos(a) * 1.7, p.G.position.y + .2, p.z + Math.sin(a) * 1.4, Math.cos(a) * 1.8, losuj(.3, 1.2), Math.sin(a) * 1.8, losuj(.4, .9), .3, 1.5, K_DYM, .34, -.1, 2); } }
  },

  /* ---------- 4: kolczatka ---------- */
  kolce() { const P = bean.punkt(-3.3, 0, 0), y = gracz.wys || 0; this.pas(P.x, y, P.z, gracz.k, ''); dzwiek.stuk(.3); const z2 = v => Math.round(v * 100) / 100; for (const q of this.wszyscy()) this.wyslij(q, 'kolce', [z2(P.x), z2(y), z2(P.z), z2(gracz.k)]); this.raz(4, ['Kolczatka leży na drodze', 'Kto na nią wjedzie, złapie gumę.']); return true; },
  geoPasa() {
    if (this.gP) return this.gP; const P = new Partia(), n = 26, D = 5.6; for (let i = 0; i < 14; i++) { const z = (i + .5) / 14 * D - D / 2; pudR(P, 0, .022, z, .34, .036, D / 14 - .015, .01, i % 2 ? 0xe8c020 : 0x17181a); } for (let i = 0; i < n; i++) for (const x of [-.09, .09]) { const z = (i + .5) / n * D - D / 2; P.siatka(new THREE.ConeGeometry(.016, .085, 6), new THREE.Matrix4().makeRotationZ(x * 3).setPosition(x + (i % 2 ? .03 : -.03), .078, z), 0xc9ced2); } return (this.gP = P.geometria());
  },
  pas(x, y, z, k, od) { while (this.pasy.length > 3) scena.remove(this.pasy.shift().m); const m = new THREE.Mesh(this.geoPasa(), this.mPasa || (this.mPasa = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35, envMap: MATP.lakier.envMap, envMapIntensity: .6 }))); m.castShadow = m.receiveShadow = true; m.position.set(x, y + .01, z); m.rotation.y = -k; m.scale.z = .05; scena.add(m); const P = { m, x, y, z, k, od, t: 0, byl: new Set() }; this.pasy.push(P); return P; },
  krokPasow(dt) {
    for (let i = this.pasy.length - 1; i >= 0; i--) {
      const P = this.pasy[i]; P.t += dt; P.m.scale.z = gladko(0, .45, P.t) * (1 - gladko(23.5, 24, P.t)) + .001; if (P.t > 24) { scena.remove(P.m); this.pasy.splice(i, 1); continue; } if (P.t < .3) continue; const c = Math.cos(P.k), s = Math.sin(P.k), na = q => { const dx = q.x - P.x, dz = q.z - P.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || Math.abs((q.wy === undefined ? q.wys || 0 : q.wy) - P.y) > 1.5) return false; const d = Math.abs(Math.cos(q.k) * c + Math.sin(q.k) * s), wz = q.dl / 2 * d + q.sz / 2 * Math.sqrt(Math.max(0, 1 - d * d)) + .1, po = q.dl / 2 * Math.sqrt(Math.max(0, 1 - d * d)) + q.sz / 2 * d + 2.7; return Math.abs(dx * c + dz * s) < wz && Math.abs(-dx * s + dz * c) < po; };
      if (P.od) { const g = gracz; if (!P.moj && !g.pieszo && !g.heli && !g.czolg && !(bean.y > .4) && !(mgs.y > .4) && Math.abs(g.v) > 1.5 && na(g)) { P.moj = true; this.kapT = gra.czas + 7; dzwiek.stuk(.8); dzwiek.syk(1); gra.wstrzas = Math.max(gra.wstrzas || 0, .6); ui.komunikat(['Kolczatka! Przebite opony', P.od + ' rozkłada ją na drodze. Nowe opony za 7 sekund.'], 'stop', 5200); } continue; }
      for (const p of ruch.auta) { if (P.byl.has(p) || p.vr || p.m || p.wrak || p.obcy || p.fik || p.rozw || p.zgZ || !p.dl || Math.abs(p.v) < .8 || !na(p)) continue; P.byl.add(p); this.kapec(p); }
    }
  },
  kapec(p) {
    const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), c = Math.cos(p.k), s = Math.sin(p.k); this.kapcie = (this.kapcie || 0) + 1; this.zatrzymaj(p, 11, true); p.kapecT = gra.czas + 11; this.podpis(p, 'KAPEĆ', '#101418', '#ffd21f', 4); if (d < 120) { dzwiek.stuk(.8 * (1 - d / 120)); dzwiek.syk(1 - d / 120); dzwiek.pisnij(.7 * (1 - d / 120)); }
    for (const z of [-1, 1]) for (let i = 0; i < 9; i++) czastka(p.x + c * p.dl * .3 - s * z * p.sz * .45, p.G.position.y + .2, p.z + s * p.dl * .3 + c * z * p.sz * .45, rozrzut(2.4), losuj(.3, 2.6), rozrzut(2.4), losuj(.4, .9), .12, .6, i % 3 ? K_DYM : [.05, .05, .05], .6, 1, 1.6);
  },

  /* ---------- 5: wsparcie, dwa radiowozy otwierają drogę ---------- */
  MIEJSCA: [[10.5, -1.75], [18.5, 1.75]],
  wsparcie() { this.eskT = 0; this.syg = true; dzwiek.powiedz('Tu patrol. Jedziemy z tobą.'); this.raz(5, ['Wsparcie jedzie!', 'Dwa radiowozy otwierają Ci drogę.']); return true; },
  zbudujEskorte() { return this.MIEJSCA.map((_, i) => { const G = zrobAuto('sedan', 0xd9dadb, 'policja'); poscig.lampy(G); G.visible = false; scena.add(G); return { G, nr: i, k: 0, y: 0 }; }); },
  /* dojeżdżają od tyłu i ustawiają się przed autem g */
  ustawEskorte(l, g, a, t, dt) {
    for (const E of l) { const U = E.G.userData, [L0, B] = this.MIEJSCA[E.nr], nowy = !E.G.visible, L = lerp(-34 - E.nr * 9, L0 + kl(Math.abs(g.v) * .05, 0, 6), a); E.G.visible = true; E.k = nowy ? g.k : E.k + kat(g.kv - E.k) * Math.min(1, dt * 4); const c = Math.cos(E.k), s = Math.sin(E.k), b = B + (1 - a) * (B > 0 ? 1.7 : -1.7), x = g.x + c * L - s * b, z = g.z + s * L + c * b, h = heli.teren(x, z)[0], y = Math.abs(h - g.y0) < 3 ? h : g.y0; E.y = nowy ? y : lerp(E.y, y, Math.min(1, dt * 9)); E.x = x; E.z = z; E.G.position.set(x, E.y, z); E.G.rotation.set(0, -E.k, 0, 'YXZ'); for (const w of U.kola) w.k.rotation.z -= (g.v + (1 - a) * 9) * dt / U.t.kolo; U.refl.visible = true; if (U.snop) U.snop.visible = pogoda.noc; U.stop.visible = !!g.ham; poscig.mruga(E); }
  },

  /* ---------- 6: fotoradar ---------- */
  limit(p) { return gra.mod === lodz ? LRlim(p.tor.luk ? p.tor.do[0] : p.tor.e, p.x, p.z) : gra.mod === ekspres ? 120 : gra.mod === ulice ? gra.mod.U.lim : p.naPasie ? p.tor.o.u.limit : 50; },
  radar() {
    const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k), l = []; for (const p of [...razem.trafialni(), ...ruch.auta, ...(poscig.stan === 'jedzie' ? [poscig.l[0]] : [])]) { if (p.vr || p.m || p.wrak) continue; const dx = p.x - g.x, dz = p.z - g.z, w = dx * c + dz * s; if (w < 3 || w > 115 || Math.abs(-dx * s + dz * c) > w * .4 + 4) continue; l.push([w, p]); } l.sort((a, b) => a[0] - b[0]); const F = bean.punkt(1.2, 1.3, 0); this.blysk(F.x, F.y, F.z, 5, 6, 0xffffff); dzwiek.migawka(); let m = 0;
    for (const [, p] of l.slice(0, 7)) { const v = Math.round(Math.abs(p.v) * 3.6), gosc = razem.goscie.includes(p), lim = gosc || p.typ === 'w' ? ui.lim || 50 : this.limit(p), zle = v > lim + 5; this.blysk(p.x, p.G.position.y + 1, p.z, 2.4, 5); this.podpis(p, v + ' km/h', zle ? '#ffffff' : '#101418', zle ? '#c4161c' : '#ffffff', 5); if (zle) { m++; if (gosc) this.wyslij(p, 'foto', [v, lim]); else p.grzT = gra.czas + 15; } }
    this.mandaty += m; const ja = Math.round(Math.abs(g.v) * 3.6); ui.komunikat(!l.length ? ['Fotoradar: nikogo na zdjęciu', 'Zrób zdjęcie, gdy auto jest przed Tobą.'] : ['Fotoradar: ' + (m ? m === 1 ? '1 mandat' : m + (m < 5 ? ' mandaty' : ' mandatów') : 'wszyscy jadą przepisowo'), ja > (ui.lim || 50) + 5 ? 'Ty jedziesz ' + ja + ' km/h, ale policji wolno.' : 'Prędkości widać nad autami.'], 'ok', 3400); return true;
  },

  /* ---------- 7: magnes ciągnie auto za radiowozem ---------- */
  magnes() {
    const p = this.cel('złapać magnesem'); if (!p) return false; if (razem.goscie.includes(p) || p.typ === 'w' || p.bean) { ui.komunikat([this.imie(p) + ' wyrywa się z magnesu', 'Spróbuj 2 albo 3.'], 'zle', 2600); return false; } if (p.m || p.szyn || p.vr || p.fik || p.rozw || p.zgZ || !p.tor || p.wrak && (p.wrak.zgn || p.wrak.lot)) return false; if (p.obcy) wspolny.wez(p); this.pusc(); rozbij(p, { vx: 0, vz: 0, om: 0 }, 0, 0);
    Object.assign(p.wrak, { vx: 0, vz: 0, om: 0, lot: true, wraca: 0, zostaje: true, kier: true, rv: 0, t: 0, fi: 0 }); p.v = 0; p.off = p.offC = 0; p.kier = 0; p.stopR = 0; p.fik = { etap: 'hol', t: 0, y: 0 }; this.hol = p; dzwiek.elektro(.7); [220, 330, 440].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .3, .06, 'sawtooth'), i * 90)); this.raz(7, ['Magnes złapał: ' + this.imie(p), 'Auto przelatuje nad dachem i jedzie za Tobą.']); return true;
  },
  /* koniec holowania: auto opada na drogę i wraca na swój pas */
  pusc() { const p = this.hol; this.hol = null; if (this.wiazka) this.wiazka.visible = false; if (!p) return; p.yF = 0; if (p.fik && p.fik.etap === 'hol') p.fik = null; if (p.wrak && p.G.parent) { p.G.rotation.x = p.G.rotation.z = 0; Object.assign(p.wrak, { fi: 0, vx: 0, vz: 0, om: 0, rv: 0, lot: false, zostaje: false, kier: false, sila: 0, t: 4.6, dal: true }); dzwiek.stuk(.35); } },
  krokHol(dt) {
    const p = this.hol, g = gracz; if (!p) return; const F = p.fik, w = p.wrak; if (this.tr[7] <= 0 || !g.patrol || !F || F.etap !== 'hol' || !w || p.usuniety || !p.G.parent || p.rozw || p.obcy) { this.pusc(); return; } F.t += dt; const A = g.pieszo && pieszo.A || g, c = Math.cos(A.k), s = Math.sin(A.k), L = -(A.dl / 2 + p.dl / 2 + 1.7), X = A.x + c * L, Z = A.z + s * L, e = Math.min(1, dt * lerp(1.6, 11, gladko(.1, 2.2, F.t))); p.x += (g.pieszo ? 0 : c * g.v * dt) ; p.z += (g.pieszo ? 0 : s * g.v * dt); p.x += (X - p.x) * e; p.z += (Z - p.z) * e; p.k = kat(p.k + kat(A.k - p.k) * Math.min(1, dt * 5));
    const wz = (p.x - A.x) * c + (p.z - A.z) * s, cel = wz > L + 1.6 ? 2.9 : .32 + .05 * Math.sin(F.t * 3), y0 = F.y; F.y += (cel - F.y) * Math.min(1, dt * (cel > F.y ? 7 : 3.4)); F.vy = dt ? (F.y - y0) / dt : 0; p.wy = lerp(p.wy || 0, (A.wys || 0), Math.min(1, dt * 8)); w.fi = Math.sin(F.t * 2.1) * .05; pokazWraka(p, dt); p.G.position.y += F.y + (p.wy || 0); p.yF = 2; p.v = 0;
    if (Math.random() < dt * 26) czastka(p.x + rozrzut(1.6), p.G.position.y + losuj(0, 1.2), p.z + rozrzut(1), rozrzut(.8), rozrzut(.8), rozrzut(.8), losuj(.2, .5), .07, .02, K_PAT, 1, 0, .5);
  },
  /* niebieska wiązka między autami */
  pokazWiazke() {
    const p = this.hol; if (!p) return; if (!this.wiazka) { const g = new THREE.CylinderGeometry(.10, .55, 1, 16, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5); this.wiazka = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2f7cff, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); this.wiazka.frustumCulled = false; this.wiazka.renderOrder = 6; scena.add(this.wiazka); }
    const W = this.wiazka, A = gracz.pieszo && pieszo.A || gracz, c = Math.cos(A.k), s = Math.sin(A.k), x = A.x - c * 1.9, y = (A.wys || 0) + .85, z = A.z - s * 1.9; W.visible = true; W.position.set(x, y, z); _cel.set(p.x, p.G.position.y + .55, p.z); const d = Math.hypot(p.x - x, p.G.position.y + .55 - y, p.z - z); W.lookAt(_cel); W.scale.set(losuj(.85, 1.15), losuj(.85, 1.15), Math.max(.3, d - .8)); W.material.opacity = losuj(.12, .24);
  },

  /* ---------- 8: megafon ---------- */
  megafon() {
    dzwiek.megafon(); dzwiek.powiedz('Tu policja! Ręce do góry!'); mgs.pierscien(gracz.x, gracz.wys || 0, gracz.z, 45, .9); const n = this.rece(gracz, 5.5); for (const q of this.wszyscy()) if (q.d < 90) this.wyslij(q, 'mega'); ui.komunikat(['„Tu policja! Ręce do góry!”', n ? n === 1 ? '1 osoba podnosi ręce.' : 'Ręce podnosi osób: ' + n + '.' : 'Podjedź tam, gdzie są ludzie.'], 'ok', 3200); return true;
  },
  rece(g, T) { let n = 0; for (const p of ruch.piesi) { if (!p.jest || p.upadek || p.x === undefined || p.stan === 'przechodzi' || Math.hypot(p.x - g.x, p.z - g.z) > 55) continue; n++; p.rea = { typ: 'gapi', x: g.x, z: g.z, g: 'rece', t: T + losuj(0, .8), op: losuj(0, .4) }; } return n; },

  /* ---------- 9: policyjny helikopter ---------- */
  smiglo() { this.hT = 0; this.lotnia(); dzwiek.powiedz('Helikopter w powietrzu.'); this.raz(9, ['Helikopter policji leci z Tobą', 'Świeci na auta i sam je zatrzymuje. Najpierw szuka Mr. Beana.']); return true; },
  /* ten sam śmigłowiec co dla administratora, ale granatowy, bez uzbrojenia i z napisem */
  zbudujHeli() {
    const K = helCzesci(), G = zrobHeli(null), U = G.userData; if (!this.mH) { this.mH = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x24489c, roughness: .34, metalness: .25, envMap: MATP.lakier.envMap, envMapIntensity: .8, side: THREE.DoubleSide }); } G.traverse(o => { if (o.material === K.moro) o.material = this.mH; if (o.material === K.szach) o.visible = false; }); for (const b of U.bomby) b.visible = false; helNapis(G, 'POLICJA'); G.visible = false; scena.add(G);
    const st = new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0), q = st.attributes.position, k = new Float32Array(q.count * 4); for (let i = 0; i < q.count; i++) k.set([1, 1, 1, q.getY(i) > -.1 ? .5 : .04], i * 4); st.setAttribute('color', new THREE.BufferAttribute(k, 4)); const S = new THREE.Mesh(st, new THREE.MeshBasicMaterial({ color: 0xdfeaff, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); S.frustumCulled = false; S.renderOrder = 5; S.visible = false;
    const P = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ alphaMap: johnny.kolko(), color: 0xeef4ff, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); P.renderOrder = 4; P.frustumCulled = false; P.visible = false; scena.add(S, P); return { G, S, P, x: 0, y: 0, z: 0, k: 0, sx: 0, sz: 0, nowy: true };
  },
  lotnia() { return this.H || (this.H = this.zbudujHeli()); },
  /* kogo śledzi: Mr. Beana, wyścigówkę, kogoś, kto jedzie za szybko, a potem najbliższe auto przed radiowozem */
  ofiara() {
    const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k); let naj = null, m = 1e9; for (const p of ruch.auta) { if (p.vr || p.m || p.wrak || p.fik || p.rozw || p.zgZ || !p.tor || p.stopR > gra.czas || Math.abs(p.v) < 1.2) continue; const dx = p.x - g.x, dz = p.z - g.z, w = dx * c + dz * s, d = Math.hypot(dx, dz); if (d > 130 || !p.bean && w < 4) continue; const e = d - (p.bean ? 400 : 0) - (Math.abs(p.v) * 3.6 > this.limit(p) + 8 ? 90 : 0); if (e < m) { m = e; naj = p; } } return naj;
  },
  krokHeli(dt) {
    if (this.tr[9] <= 0 || !gracz.patrol) return; this.hT = (this.hT || 0) + dt; const V = this.V; if (V && (!ruch.auta.includes(V) || V.wrak || Math.hypot(V.x - gracz.x, V.z - gracz.z) > 170)) this.V = null; if ((this.vT = (this.vT || 0) - dt) < 0 && this.hT > 2.2) { this.vT = 3.2; const p = this.ofiara(); if (p) { this.V = p; this.vZ = .9; } } if (this.V && this.vZ > 0 && (this.vZ -= dt) <= 0 && this.zatrzymaj(this.V, 9)) { this.zatrzymane++; dzwiek.megafon(); }
  },
  /* lot: nad autem g, trochę z boku, ze snopem światła na celu */
  lec(H, g, a, V, dt, r) {
    const G = H.G, U = G.userData, c = Math.cos(g.k), s = Math.sin(g.k), prz = 23 + kl(Math.abs(g.v) * .12, 0, 10), bok = 6.5 * Math.sin((r || 0) * .35 + 1), X = g.x + c * prz - s * bok, Z = g.z + s * prz + c * bok, Y = Math.max(g.y0, heli.teren(X, Z)[0]) + 11.8 + (1 - a) * 55; if (H.nowy) { H.x = X - c * 70; H.z = Z - s * 70; H.y = Y + 20; H.k = g.k; H.nowy = false; H.sx = g.x + c * 14; H.sz = g.z + s * 14; } const e = Math.min(1, dt * 2.2), D = heli.dach(H.x, H.z), vx = Math.cos(g.kv === undefined ? g.k : g.kv) * g.v, vz = Math.sin(g.kv === undefined ? g.k : g.kv) * g.v;
    H.x += vx * dt + (X - H.x - vx * dt) * e; H.z += vz * dt + (Z - H.z - vz * dt) * e; H.y += (Math.max(Y, D ? D.h + 6 : 0) - H.y) * Math.min(1, dt * 1.8); H.k = kat(H.k + kat(g.k - H.k) * Math.min(1, dt * 1.6)); G.visible = true; G.position.set(H.x, H.y, H.z); G.rotation.set(Math.sin((r || 0) * 1.1) * .05, -H.k, -.05 - kl(Math.abs(g.v) * .003, 0, .16), 'YXZ'); ruszajHeli(U, 1, dt, true); U.snop.visible = false;
    const cx = V ? V.x : g.x + c * (13 + Math.sin((r || 0) * .9) * 5), cz = V ? V.z : g.z + s * (13 + Math.sin((r || 0) * .9) * 5) + 3 * Math.sin((r || 0) * .7), f = Math.min(1, dt * (V ? 8 : 5)); H.sx += vx * dt + (cx - H.sx - vx * dt) * f; H.sz += vz * dt + (cz - H.sz - vz * dt) * f; const gy = heli.teren(H.sx, H.sz)[0], ck = Math.cos(H.k), sk = Math.sin(H.k), nx = H.x + ck * 3, ny = H.y + .3, nz = H.z + sk * 3, L = Math.hypot(H.sx - nx, gy - ny, H.sz - nz), R = 2.9; H.S.visible = H.P.visible = a > .35; H.S.position.set(nx, ny, nz); H.S.quaternion.setFromUnitVectors(_heD, _heC.set((H.sx - nx) / L, (gy - ny) / L, (H.sz - nz) / L)); H.S.scale.set(R, L, R); H.S.material.opacity = pogoda.noc ? .62 : .34; H.P.position.set(H.sx, gy + .07, H.sz); H.P.scale.set(R, 1, R); H.P.material.opacity = pogoda.noc ? .6 : .42;
  },
  schowajHeli(H) { if (!H) return; H.G.visible = H.S.visible = H.P.visible = false; H.nowy = true; },

  /* ---------- gdy inny radiowóz użyje mocy na mnie ---------- */
  rozbrojony() { return gra.czas < this.bezT; },
  maMoce() { const g = gracz; return !!(g.bean || g.mgs || g.johnny || g.patrol || g.czolg || g.heli); },
  bezMocyNapis() { if (this.bnT > gra.czas) return; this.bnT = gra.czas + 1.5; ui.komunikat('Twoje moce wrócą za ' + Math.ceil(this.bezT - gra.czas) + ' s.', 'zle', 1500); },
  dostaje(rej) {
    const g = gracz; gra.wstrzas = Math.max(gra.wstrzas || 0, .5); if (!this.maMoce()) { this.gasT = gra.czas + 5; ui.komunikat([rej + ' trafia Cię pociskiem!', 'Nie masz mocy, więc silnik gaśnie na 5 sekund.'], 'stop', 4600); return; } const T = this.syg; if (g.mgs) mgs.zeruj(); if (g.johnny) johnny.zeruj(); if (g.patrol) this.zeruj(); if (g.bean) { bean.bombaT = -1; bean.lidC = bean.lampC = 0; } this.syg = T && !!g.patrol; this.bezT = gra.czas + BEZ_MOCY; this.bezByl = true; ui.$('hud').classList.add('bezmocy'); ui.komunikat([rej + ' zabiera Ci wszystkie moce!', 'Wrócą za ' + BEZ_MOCY + ' sekund.'], 'stop', 6000); [660, 440, 220].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .25, .07, 'sawtooth'), i * 120));
  },
  /* zatrzymanie, przebite opony i zgaszony silnik działają na sterowanie */
  skutki(dt) {
    const g = gracz, t = gra.czas; if (this.bezByl && t >= this.bezT) { this.bezByl = false; ui.$('hud').classList.remove('bezmocy'); ui.komunikat('Twoje moce wróciły!', 'ok', 2600); [440, 660, 880].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .16, .06, 'triangle'), i * 90)); } const V = Math.abs(g.v), zn = Math.sign(g.v); if (g.pieszo) return;
    if (t < this.mStop) { st.gaz = 0; st.ham = V > 1 ? 1 : 0; st.recz = V <= 1; g.v -= zn * Math.min(V, 24 * dt); if (g.os && V > 30) g.v -= zn * Math.min(V, V * 1.2 * dt); } if (t < this.gasT) { st.gaz = 0; if (Math.random() < dt * 12) { const P = bean.punkt(1.6, .9, rozrzut(.5)); czastka(P.x, P.y, P.z, rozrzut(.5), losuj(.5, 1.5), rozrzut(.5), losuj(.6, 1.4), .25, 1.4, K_DYM, .4, -.2, 1); } } if (t < this.kapT) { if (V > 8) g.v -= zn * Math.min(V - 8, 20 * dt); st.skret = kl((st.skret || 0) + Math.sin(t * 13) * .14 * Math.min(1, V / 5), -1, 1); if (V > 2 && Math.random() < dt * 16) czastka(g.x + rozrzut(1.4), (g.wys || 0) + .1, g.z + rozrzut(.9), rozrzut(1), losuj(.2, 1), rozrzut(1), .5, .1, .5, K_DYM, .4, 0, 1.4); }
  },

  /* ---------- wiadomości między graczami ---------- */
  wszyscy() { return razem.stan === 'jest' ? razem.goscie.filter(q => moceR.jest(q) && razem.polaczony(q.id)) : []; },
  wyslij(q, co, d) { if (razem.stan !== 'jest' || !razem.polaczony(q.id)) return false; try { razem.lacza[q.id].kanal.send(JSON.stringify(['r', razem.gdzie(), co, ...(d || [])])); return true; } catch (e) { return false; /* łącze właśnie się zamyka */ } },
  odbierz(id, w) {
    const q = razem.goscie.find(e => e.id === id), [, tu, co, ...d] = w; if (!q || w.length > 12 || tu !== razem.gdzie() || typeof co !== 'string' || !d.every(Number.isFinite) || gra.stan !== 'jazda' || !moceR.jest(q) || !this.toRadiowoz(q)) return; const R = q.patR || (q.patR = {}), ile = { stop: 1, pocisk: 2, kolce: 4, foto: 3, mega: 4 }[co]; if (!ile || R[co] > gra.czas) return; R[co] = gra.czas + ile; const g = gracz, blisko = (x, z, m) => Math.hypot(x - g.x, z - g.z) < m;
    if (co === 'stop') { if (g.pieszo || g.heli || naPlacu()) return; this.mStop = gra.czas + 4.5; ui.komunikat(['Policja! ' + q.rej + ' zatrzymuje Cię', 'Pojedziesz dalej za chwilę.'], 'stop', 4300); dzwiek.megafon(); dzwiek.powiedz('Policja! Proszę się zatrzymać.'); }
    else if (co === 'pocisk') { const [x, y, z, nr, X, Y, Z] = d; if (d.length !== 7 || !blisko(x, z, 600) || Math.hypot(X - x, Z - z) > 260 || Math.abs(y) > 200 || Math.abs(Y) > 200) return; const ja = nr && nr === nrGracza(razem.id), o = ja ? g : nr ? razem.goscie.find(e => nrGracza(e.id) === nr) : null; if (ja && (g.pieszo || naPlacu())) return; this.kula({ x, y, z, v: 58 + Math.abs(q.v || 0), q: o || null, X, Y, Z, od: q.rej }); dzwiek.elektro(kl(1 - q.d / 160, 0, 1)); }
    else if (co === 'kolce') { const [x, y, z, k] = d; if (d.length === 4 && blisko(x, z, 600) && Math.abs(y) < 200) this.pas(x, y, z, k, q.rej); }
    else if (co === 'foto') { if (d.length !== 2 || g.pieszo) return; dzwiek.migawka(); ui.komunikat(['Fotoradar! ' + Math.round(kl(d[0], 0, 999)) + ' km/h', q.rej + ' wysyła Ci mandat. Limit to ' + Math.round(kl(d[1], 0, 200)) + '.'], 'stop', 4200); this.mandatyMoje = (this.mandatyMoje || 0) + 1; }
    else if (co === 'mega') { dzwiek.megafon(); dzwiek.powiedz('Tu policja! Ręce do góry!'); this.rece(q, 5.5); ui.komunikat(q.rej + ': „Tu policja! Ręce do góry!”', '', 3000); }
  },
  /* światła, nitro, wsparcie i helikopter przy radiowozie innego gracza */
  gosc(q, f, dt) {
    const G = q.G, wid = !!G && G.visible, R = this.toRadiowoz(q); if (!R && !q.patE && !q.patH) return; if (R && G) { this.mrugaj(G, wid && !!(f & FL.sygnaly), dt); this.plomienie(G, wid && f & FL.turbo ? 1 : 0, dt); } const g = { x: q.x, z: q.z, k: q.k, kv: q.kv, v: q.v || 0, y0: G ? G.position.y : 0, ham: q.hamuje };
    q.eskA = kl((q.eskA || 0) + (R && wid && f & FL.konwoj ? dt : -dt) / 1.6, 0, 1); if (q.eskA > 0) this.ustawEskorte(q.patE || (q.patE = this.zbudujEskorte()), g, gladko(0, 1, q.eskA), 0, dt); else if (q.patE) for (const E of q.patE) E.G.visible = false;
    q.heliA = kl((q.heliA || 0) + (R && wid && f & FL.smiglo ? dt : -dt) / 2, 0, 1); if (q.heliA > 0) this.lec(q.patH || (q.patH = this.zbudujHeli()), g, gladko(0, 1, q.heliA), null, dt, gra.czas); else if (q.patH && q.patH.G.visible) this.schowajHeli(q.patH);
  },
  usun(q) { for (const E of q.patE || []) scena.remove(E.G); if (q.patH) scena.remove(q.patH.G, q.patH.S, q.patH.P); q.patE = q.patH = null; },

  /* ---------- jazda ---------- */
  przed(dt) {
    const g = gracz; if (g.patrol && !g.pieszo) {
      const V = Math.abs(g.v), chce = !!st.recz && this.gotowe(), byl = this.turbo; st.recz = false; if (chce && this.bat <= .005 && !byl && !(this.pusT > gra.czas)) { this.pusT = gra.czas + 5; ui.komunikat(['Nitro się skończyło', 'Za chwilę samo się napełni.'], 'zle', 2400); }
      this.turbo = chce && this.bat > (byl ? .002 : .08) && st.ham < .3 && !g.wsteczny; if (this.turbo) { st.gaz = 1; this.bat = Math.max(0, this.bat - dt * .065); if (!byl) { dzwiek.rakieta(1); dzwiek.ton(95, .7, .12, 'sawtooth'); kamera.fov += 6; gra.wstrzas = Math.max(gra.wstrzas || 0, .3); for (let i = 0; i < 26; i++) { const P = bean.punkt(-2.4, .3, rozrzut(.6)); czastka(P.x, P.y, P.z, -Math.cos(g.k) * losuj(3, 9) + rozrzut(1.5), losuj(.2, 1.4), -Math.sin(g.k) * losuj(3, 9) + rozrzut(1.5), losuj(.4, .9), .2, 1.4, i % 2 ? K_PAT : K_DYM, .4, -.1, 1.8); } } } else this.bat = Math.min(1, this.bat + dt * .06); this.laduje = !this.turbo && this.bat < 1; g.os = this.turbo ? OSIAGI.radiowozNitro : OSIAGI.radiowoz; if (V < .3 && this.turbo) g.v += .4;
    }
    this.skutki(dt);
  },
  po(dt) { const g = gracz; if (!g.patrol || g.pieszo) return; const V = Math.abs(g.v); if (V > RADIO_MAX) g.v = Math.sign(g.v) * RADIO_MAX; if (g.ham > .3 && V > 5) g.v -= Math.sign(g.v) * Math.min(V, g.ham * (3 + V * .19) * dt); else if (!this.turbo && V > RADIO_BEZ) g.v -= Math.sign(g.v) * 8 * dt; },
  krok(dt) {
    this.kazania(); this.krokKul(dt); this.krokKol(dt); this.krokPasow(dt); this.krokIskier(dt); this.krokHol(dt); const g = gracz; if (!g.patrol) return; for (let i = 1; i < 10; i++) { this.ch[i] = Math.max(0, this.ch[i] - dt); if (i > 1) this.tr[i] = Math.max(0, this.tr[i] - dt); } this.tr[1] = this.syg ? 1 : 0; this.krokHeli(dt); if (g.pieszo) { this.turbo = false; this.bat = Math.min(1, this.bat + dt * .06); }
  },

  /* ---------- wygląd ---------- */
  /* niska belka na dachu: niebieskie klosze, czerwony środek, a do tego błyski w atrapie i na szybie z tyłu */
  belka(G) {
    const U = G.userData, N = U.nadwozie, P = new Partia(), y = 1.232, X = -.24, n = 9, kr = z => y - z * z * .085; if (!this.mB) { const nm = (k, i) => new THREE.MeshBasicMaterial({ color: kolLin(k).multiplyScalar(i), toneMapped: false }); this.mB = { kl: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .1, envMap: MATP.lakier.envMap, envMapIntensity: 1.1 }), n: nm(0x2f74ff, 2.6), c: nm(0xff2a2a, 2.2) }; }
    pudR(P, X, y + .018, 0, .21, .03, .98, .012, 0x111316); for (const z of [-.40, .40]) pudR(P, X, kr(.4) + .012, z, .1, .06, .05, .01, 0x15181b); const kl0 = [], we = (z, w, k) => { pudR(P, X, y + .058, z, .185, .056, w - .008, .02, k); kl0.push([z, w]); }; for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * .106; we(z, .106, Math.abs(i - 4) < 1 ? 0x6b1016 : 0x12348c); } const B = new THREE.Mesh(P.geometria(), this.mB.kl); B.castShadow = true; N.add(B);
    /* świecące wkładki, trochę większe od kloszy */
    const sw = (l, m) => { const Q = new Partia(); for (const i of l) pudR(Q, X, y + .059, (i - 4) * .106, .19, .060, .100, .02, 0xffffff); const s = new THREE.Mesh(Q.geometria(), m); s.visible = false; N.add(s); return s; }, at = z => { const Q = new Partia(); pudR(Q, 2.285, .50, z, .03, .028, .13, .008, 0xffffff); pudR(Q, -2.02, .985, z * .8, .03, .022, .16, .008, 0xffffff); const s = new THREE.Mesh(Q.geometria(), this.mB.n); s.visible = false; N.add(s); return s; };
    if (!poscig.tPos) { const q = new THREE.Group(); q.userData = { t: { kab: [0, 0, 0, 0, 1] } }; poscig.lampy(q); } const bl = (x, Y, z, s) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: poscig.tPos, depthWrite: false, fog: false, transparent: true })); q.position.set(x, Y, z); q.scale.setScalar(s); q.visible = false; q.userData.s = s; N.add(q); return q; }, zi = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: poscig.tPos, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3 })); zi.position.y = .05; zi.renderOrder = 2; zi.visible = false; G.add(zi);
    U.pat = { a: [sw([0, 1, 2], this.mB.n), at(-.33), bl(X, y + .08, -.34, 1.9), bl(2.34, .5, -.33, .7), bl(-2.1, .98, -.27, .6)], b: [sw([6, 7, 8], this.mB.n), at(.33), bl(X, y + .08, .34, 1.9), bl(2.34, .5, .33, .7), bl(-2.1, .98, .27, .6)], c: [sw([3, 4, 5], this.mB.c)], zi, t: Math.random(), wl: false };
  },
  /* podwójne błyski na zmianę: lewa strona, prawa strona, środek */
  mrugaj(G, wl, dt) {
    const L = G.userData.pat; if (!L || !wl && !L.wl) return; L.wl = wl; L.t += dt || 0; const f = L.t * 2.9 % 1, a = wl && (f < .16 || f > .24 && f < .4), b = wl && (f > .5 && f < .66 || f > .74 && f < .9), n = pogoda.noc ? 1.5 : 1, kab = G === gracz.G && gra.kamera === 'kabina' && !gracz.pieszo; const u = (l, w) => { for (const o of l) { o.visible = w && !(kab && o.isSprite && o.position.y > 1); if (o.isSprite) o.scale.setScalar(o.userData.s * n); } }; u(L.a, a); u(L.b, b); u(L.c, wl && !a && !b); L.zi.visible = a || b; L.zi.material.opacity = pogoda.noc ? .75 : .3;
  },
  /* niebieski ogień z czterech końcówek wydechu */
  plomienie(G, sila, dt) { const O = this.O || (this.O = Object.assign(Object.create(johnny), { gO: null, mO: null, RURY: [[-2.33, .42, .205], [-2.33, .42, .085], [-2.33, .42, -.085], [-2.33, .42, -.205]] })); O.plomienie(G, sila, dt); if (O.mO && !O.nieb) { O.nieb = true; O.mO.color.setRGB(.10, .36, 1.7); } },
  /* tabliczka nad autem: prędkość, STOP albo KAPEĆ */
  podpis(q, t, kol, tlo, T) {
    for (const e of [...this.napisy]) if (e.q === q) this.zdejmij(e); const c = plotno(320, 88), g = c.getContext('2d'); g.font = "700 60px 'Barlow Semi Condensed',Arial"; const w = Math.min(312, g.measureText(t).width + 44), x = (320 - w) / 2; g.fillStyle = tlo; g.beginPath(); g.moveTo(x + 14, 4); g.arcTo(x + w, 4, x + w, 84, 14); g.arcTo(x + w, 84, x, 84, 14); g.arcTo(x, 84, x, 4, 14); g.arcTo(x, 4, x + w, 4, 14); g.fill(); g.fillStyle = kol; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 160, 47, w - 20); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); m.renderOrder = 8; scena.add(m); this.napisy.push({ q, m, t: 0, T });
  },
  zdejmij(e) { scena.remove(e.m); e.m.material.map.dispose(); e.m.material.dispose(); const i = this.napisy.indexOf(e); if (i >= 0) this.napisy.splice(i, 1); },
  klatkaNapisow(dt) { for (const e of [...this.napisy]) { e.t += dt; if (e.t > e.T || !e.q.G || !e.q.G.parent) { this.zdejmij(e); continue; } const q = e.q, y = q.G.position.y + (q.sz > 2.2 ? 3.7 : 2.15) + (razem.goscie.includes(q) ? 1.3 : 0), d = Math.hypot(kamera.position.x - q.x, kamera.position.y - y, kamera.position.z - q.z), h = kl(d * .034, .34, 4) * gladko(0, .18, e.t) * (1 - gladko(e.T - .3, e.T, e.t)) + .001; e.m.position.set(q.x, y + h * .5, q.z); e.m.scale.set(h * 320 / 88, h, 1); } },

  /* ---------- co klatkę ---------- */
  klatka(dt) {
    const g = gracz; this.n++; /* gdy magnes ciągnie auto, kamera się oddala, żeby było je widać */ this.holA = kl((this.holA || 0) + (this.hol && !g.pieszo ? dt || 0 : -(dt || 0)) / .9, 0, 1); this.gasBlyski(dt || 0); this.klatkaNapisow(dt || 0); if (this.hol) this.pokazWiazke(); else if (this.wiazka) this.wiazka.visible = false; if (!g.patrol) { if (this.H && this.H.G.visible) { this.schowajHeli(this.H); dzwiek.heli(0, 0, 0); } if (this.esk) for (const E of this.esk) E.G.visible = false; return; }
    const G = g.G, A = g.pieszo && pieszo.A || g, ja = { x: A.x, z: A.z, k: A.k, kv: A.kv === undefined ? A.k : A.kv, v: g.pieszo ? 0 : g.v, y0: A.wys || 0, ham: g.ham > .1 && !g.pieszo }; this.mrugaj(G, this.syg && gra.stan !== 'menu', dt || 0); const zry = !g.pieszo && g.ham < .1 && g.gaz > .8 && Math.abs(g.v) < 26 ? .2 : 0; this.plomienie(G, this.turbo ? 1 : zry, dt);
    const e = this.tr[5] > 0 ? 1 : 0; this.eskA = kl((this.eskA || 0) + (e ? dt || 0 : -(dt || 0)) / 1.8, 0, 1); if (this.eskA > 0) this.ustawEskorte(this.esk || (this.esk = this.zbudujEskorte()), ja, gladko(0, 1, this.eskA), 0, dt || 0); else if (this.esk) for (const E of this.esk) E.G.visible = false;
    this.heliA = kl((this.heliA || 0) + (this.tr[9] > 0 ? dt || 0 : -(dt || 0)) / 2.2, 0, 1); if (this.heliA > 0) { this.lec(this.lotnia(), ja, gladko(0, 1, this.heliA), this.tr[9] > 0 ? this.V : null, dt || 0, this.hT || 0); dzwiek.heli(gra.stan === 'jazda' ? .3 * this.heliA : 0, 0, 1); } else if (this.H && this.H.G.visible) { this.schowajHeli(this.H); this.V = null; dzwiek.heli(0, 0, 0); }
    bean.celownik(dt); if (g.pieszo) return; mgs.hudM.call(this); if (gra.kamera === 'kabina' && this.W && this.n % 6 === 0) this.ekranik();
  },
  /* syrena: moja gra cicho i równo, a cudza zależy od odległości. Dźwięk faluje jak w prawdziwym radiowozie */
  syrena(t) { let v = this.syg && gracz.patrol && !gracz.pieszo ? .055 : 0; for (const q of razem.goscie) if (moceR.bity(q) & FL.sygnaly && this.toRadiowoz(q)) v = Math.max(v, kl(1 - q.d / 330, 0, 1) ** 2 * .16); if (!v) return null; const f = t * .62 % 1, w = f < .5 ? f * 2 : 2 - f * 2; return { v, f: 610 + 640 * w * w * (3 - 2 * w) }; },
  zeruj() {
    this.ch.fill(0); this.tr.fill(0); this.turbo = this.laduje = this.syg = false; this.pusc(); this.V = null; this.eskA = this.heliA = 0; if (this.esk) for (const E of this.esk) E.G.visible = false; if (this.H && this.H.G.visible) { this.schowajHeli(this.H); dzwiek.heli(0, 0, 0); } if (gracz && gracz.G && gracz.G.userData.pat) this.mrugaj(gracz.G, false, 0); for (const p of ruch.piesi || []) if (p.rea && p.rea.g === 'rece') p.rea = null;
  },
  czysc() {
    this.zeruj(); this.bat = 1; this.bezT = this.mStop = this.kapT = this.gasT = this.stopDo = this.bnT = this.pusT = 0; this.byly = false; if (this.bezByl) { this.bezByl = false; ui.$('hud').classList.remove('bezmocy'); } for (const K of this.kule) scena.remove(K.m); for (const P of this.pasy) scena.remove(P.m); for (const e of this.toczy) scena.remove(e.m); for (const e of this.bezKol) { e.U.nadwozie.position.y = 0; for (const k of e.w) k.visible = true; } for (const e of [...this.napisy]) this.zdejmij(e); for (const e of this.blyski) scena.remove(e.m); this.blyski = []; this.holA = 0; this.kule = []; this.pasy = []; this.toczy = []; this.bezKol = []; if (this.iskry) this.iskry.clear(); for (const q of razem.goscie) q.patR = null; for (const p of ruch.auta || []) { p.stopR = 0; p.patV = p.patO = undefined; }
  },

  /* ---------- wnętrze: grafitowa deska i policyjny komputer ---------- */
  wystroj(tak) {
    const M = kabina.M; if (!tak) { if (this.W && this.W.visible) { this.W.visible = false; if (!johnny.W || !johnny.W.visible) { kabina.E.position.z = .08; M.miekki.color.setRGB(1, 1, 1); M.polysk.color.setRGB(1, 1, 1); } } return; } if (!this.W) this.zbuduj(gracz.zwykle.userData.wnetrze); this.W.visible = true; kabina.E.position.z = .165; M.miekki.color.setRGB(.62, .66, .74); M.skora.color.setRGB(.62, .72, 1.05); M.polysk.color.setRGB(.8, .9, 1.15);
  },
  zbuduj(W) {
    const G = this.W = new THREE.Group(), M = kabina.M; this.cE = plotno(384, 240); this.tE = tekstura(this.cE, false); this.tE.generateMipmaps = false; this.tE.minFilter = THREE.LinearFilter; const E = new THREE.Group(), Q = new Partia(), w = .138, h = .086; pudR(Q, 0, 0, -.010, w + .018, h + .018, .022, .008, 0x1b1f24); pudR(Q, 0, 0, .0025, w + .005, h + .005, .003, .003, 0x07090b); for (const s of [-1, 1]) pudR(Q, s * (w / 2 + .006), 0, .002, .004, .05, .008, .002, 0x1546b8); pudR(Q, 0, -.074, -.014, .03, .06, .018, .006, 0x2a2d30); E.add(new THREE.Mesh(Q.geometria(), M.polysk)); this.mE = new THREE.MeshBasicMaterial({ map: this.tE, toneMapped: false }); const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mE); e.position.z = .0046; E.add(e); E.position.set(.495, 1.046, -.125); E.lookAt(-.45, 1.225, -.34); G.add(E); W.add(G); this.ekranik();
  },
  ekranik() {
    const c = this.cE, g = c.getContext('2d'), F = (s, w) => { g.font = `${w || 700} ${s}px 'Barlow Semi Condensed',Arial`; }, T = bean.cel, q = T && T.q, m = performance.now() % 500 < 250; g.fillStyle = '#071226'; g.fillRect(0, 0, 384, 240); g.fillStyle = this.syg ? m ? '#1f5cff' : '#c4161c' : '#1546b8'; g.fillRect(0, 0, 384, 44); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; F(30); g.fillText('POLICJA', 14, 23); g.textAlign = 'right'; F(24, 600); g.fillText(this.syg ? 'SYGNAŁ' : 'PATROL', 370, 23);
    g.textAlign = 'left'; if (q) { const v = Math.round(Math.abs(q.v || 0) * 3.6), stoi = q.stopR > gra.czas; F(34); g.fillStyle = '#fff'; g.fillText(this.imie(q), 14, 76, 356); F(66); g.fillStyle = stoi ? '#58e08a' : '#ffd21f'; g.fillText('' + v, 14, 134); const w = g.measureText('' + v).width; F(26, 600); g.fillText('km/h', 24 + w, 146); g.textAlign = 'right'; g.fillStyle = '#9fc0ff'; g.fillText(Math.round(T.d) + ' m', 370, 146); g.textAlign = 'left'; F(26, 600); g.fillStyle = stoi ? '#58e08a' : '#9fc0ff'; g.fillText(stoi ? 'Zatrzymane' : q.bezMocy > gra.czas ? 'Bez sztuczek' : '2 zatrzymaj, 3 pocisk', 14, 190, 356); } else { F(34); g.fillStyle = '#9fc0ff'; g.fillText('Brak celu', 14, 84); F(26, 600); g.fillStyle = '#6d8fce'; g.fillText('Podjedź za auto', 14, 122); }
    F(22, 600); g.fillStyle = '#6d8fce'; g.fillText('Zatrzymane: ' + this.zatrzymane + '    Mandaty: ' + this.mandaty, 14, 222); this.tE.needsUpdate = true;
  }
};
const _heD = new THREE.Vector3(0, -1, 0), _heC = new THREE.Vector3();

/* ---------- dźwięki ---------- */
Object.assign(dzwiek, {
  /* trzask wyładowania */
  elektro(s) { if (!this.ctx || s <= .02) return; const C = this.ctx, t = C.currentTime, o = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(), g = C.createGain(), f = C.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(120, t + .42); l.type = 'square'; l.frequency.value = 63; lg.gain.value = 420; l.connect(lg); lg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .7; g.gain.setValueAtTime(.16 * s, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(f); f.connect(g); g.connect(this.wy); for (const q of [o, l]) { q.start(t); q.stop(t + .52); } },
  /* powietrze uchodzące z opony */
  syk(s) { if (!this.ctx || s <= .02) return; const C = this.ctx, t = C.currentTime, b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; b.loop = true; f.type = 'highpass'; f.frequency.setValueAtTime(3800, t); f.frequency.linearRampToValueAtTime(2200, t + 1); g.gain.setValueAtTime(.34 * s, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t, Math.random()); b.stop(t + 1.15); },
  migawka() { this.ton(2400, .03, .07, 'square'); setTimeout(() => this.ton(1500, .05, .06, 'square'), 70); },
  /* sprzężenie megafonu przed komunikatem */
  megafon() { this.ton(1250, .12, .05, 'sawtooth'); setTimeout(() => this.ton(1780, .09, .035, 'sine'), 110); }
});
