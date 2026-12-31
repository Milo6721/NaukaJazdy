/* ============================================================
   MOCE W MULTIPLAYERZE — co inni gracze widzą i czują, gdy ktoś
   używa mocy auta MGS, auta Johnny'ego albo radiowozu.
   Każda moc to jeden bit w zwykłej paczce z położeniem auta, więc
   działa też wtedy, gdy nie ma łącza bezpośredniego. Tylko lista
   świateł zielonej fali leci osobno, łączem bezpośrednim.
   Stop-czas zatrzymuje wszystkich w pobliżu: auto stoi, świat szarzeje,
   a napis mówi, kto zatrzymał czas i ile to jeszcze potrwa.
   ============================================================ */
'use strict';
const moceR = {
  /* tyle metrów dookoła stoi czas i nie dłużej niż tyle sekund z rzędu */
  ZASIEG: 600, NAJDLUZEJ: 6, kto: null, v: 0, x: 0, z: 0, falT: 0,
  jest(q) { return !!q.pak && q.cisza < 2.5 && q.pak[10] === razem.gdzie(); },
  bity(q) { return this.jest(q) ? q.pak[7] : 0; },
  tarcza(q) { return !!(this.bity(q) & FL.tarcza); },

  /* ---------- moje moce dla innych ---------- */
  flagi() {
    const g = gracz; let f = 0; if (g.johnny) f |= (johnny.tr[3] > 0 ? FL.stop : 0) | (johnny.tr[4] > 0 ? FL.disco : 0) | (g.pieszo ? 0 : (johnny.turbo ? FL.turbo : 0) | (johnny.lej > 0 ? FL.olej : 0));
    if (g.patrol) f |= (radiowoz.syg ? FL.sygnaly : 0) | (radiowoz.tr[5] > 0 ? FL.konwoj : 0) | (radiowoz.tr[9] > 0 ? FL.smiglo : 0) | (radiowoz.turbo && !g.pieszo ? FL.turbo : 0); if (g.mgs && !g.pieszo) f |= (mgs.oslona() ? FL.tarcza : 0) | (mgs.tr[MGS_NR.konwoj] > 0 ? FL.konwoj : 0) | (mgs.tr[MGS_NR.gigant] > 0 ? FL.gigant : 0); if (g.pieszo && pieszo.stan === 'spada') f |= FL.spada; return f;
  },
  /* kogo obejmie mój stop-czas */
  wZasiegu() { return razem.goscie.filter(q => this.jest(q) && q.d < this.ZASIEG && !(q.pak[7] & (FL.pauza | FL.plac))); },
  oglosStop() { const l = this.wZasiegu(); if (!l.length) return false; ui.komunikat(['Czas stoi', (l.length > 3 ? 'Razem z Tobą zatrzymany świat i ' + razem.osob(l.length) : 'Nie ruszą się też: ' + l.map(q => q.rej).join(', ')) + '.'], 'ok', 4200); return true; },

  /* ---------- stop-czas u zatrzymanego gracza ---------- */
  stoi() { return !!this.kto; },
  start(q) {
    const g = gracz; Object.assign(this, { kto: q, v: g.v, x: g.x, z: g.z, sek: 0 }); g.v = 0; g.gaz = 0; [880, 660, 440, 220, 110].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .32, .06, 'sine'), i * 85)); mgs.pierscien(q.x, q.pak[9] || 0, q.z, 50, .9); gra.wstrzas = Math.max(gra.wstrzas || 0, .2);
    ui.komunikat([q.rej + ' zatrzymuje czas!', 'Nie możesz się ruszyć.'], 'stop', this.NAJDLUZEJ * 1000); this.napis = ui.$('komunikaty').firstChild; johnny.szaro(true); ui.$('hud').classList.add('stoi');
  },
  /* auto rusza z tą samą prędkością, z jaką stanęło */
  koniec() {
    const g = gracz, N = this.napis; this.kto = this.napis = null; ui.$('hud').classList.remove('stoi'); if (N) N.remove(); johnny.szaro(johnny.bezkarne()); if (gra.stan !== 'jazda') return; if (!dzialo.roz && !g.tonie && Math.abs(g.v) < .01 && Math.hypot(g.x - this.x, g.z - this.z) < .5) g.v = this.v; [220, 440, 880].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .2, .05, 'sine'), i * 80)); ui.komunikat('Czas znowu płynie.', 'ok', 1500);
  },
  /* zamiast zwykłego kroku gry: nic się nie rusza */
  krokStop() { gracz.v = 0; gracz.gaz = 0; },

  /* ---------- co klatkę ---------- */
  klatka(dt) {
    let kto = null; for (const q of razem.goscie) {
      const f = this.bity(q); /* limit chroni przed kimś, kto trzymałby czas bez końca */ if (f & FL.stop) { q.stopT = (q.stopT || 0) + dt; q.stopP = 4; if (q.stopT < this.NAJDLUZEJ && q.d < this.ZASIEG && !kto) kto = q; } else if (q.stopT && (q.stopP -= dt) <= 0) q.stopT = 0;
      this.gigant(q, f, dt); this.efekty(q, f, dt);
    }
    if (kto && this.kto && gra.stan === 'pauza') return; if (kto && gra.stan === 'jazda' && !johnny.bezkarne() && !naPlacu() && !tunel.T) { if (!this.kto) this.start(kto); johnny.szaro(true); const s = Math.max(1, Math.ceil(JOHNNY_MOCE[3][1] - kto.stopT)); if (this.napis && this.sek !== s) { this.sek = s; this.napis.lastChild.textContent = 'Nie możesz się ruszyć jeszcze ' + s + ' s.'; } } else if (this.kto) this.koniec();
    if (zielonaFala.n && !gracz.mgs) zielonaFala.krok(dt, false);
  },

  /* ---------- wygląd mocy przy autach innych ---------- */
  /* auto innego gracza rośnie i maleje tak samo jak u niego */
  gigant(q, f, dt) {
    const chce = q.rodz === 'm' && !!(f & FL.gigant); if (!chce && !q.rosT) return; q.rosT = kl((q.rosT || 0) + (chce ? dt : -dt) / GIGANT.rosnie, 0, 1); const s = q.skala = 1 + (GIGANT.razy - 1) * gladko(0, 1, q.rosT), U = q.G.userData; q.G.scale.set(s, s, s); q.dl = U.dl * s; q.sz = U.sz * s; q.wielki = s > 1.35 && !q.lata;
  },
  efekty(q, f, dt) {
    const G = q.G, wid = !!G && G.visible, m = wid && q.rodz === 'm', kol = m ? mgs.led() : null, sk = q.skala || 1, noc = pogoda.noc;
    /* tarcza */
    if (m && f & FL.tarcza) { const K = q.kop || (q.kop = mgs.kopula()), u = K.material.uniforms; q.kopT = K.visible && q.kopT !== undefined ? q.kopT + dt : 0; K.visible = true; K.position.set(q.x, G.position.y + .45 * sk, q.z); K.scale.set(2.95 * sk, 1.62 * sk, 1.72 * sk); K.rotation.copy(G.rotation); u.uT.value = q.kopT; u.uU.value = 9; u.uW.value = Math.min(gladko(0, .55, q.kopT), 1); u.uK.value.copy(kol); u.uJ.value = noc ? .85 : 1.25; } else if (q.kop) { q.kop.visible = false; q.kopT = undefined; }
    /* konwój hologramów */
    q.konA = m ? kl((q.konA || 0) + (f & FL.konwoj ? dt : -dt) / .8, 0, 1) : 0; if (q.konA > 0) { q.konT = (q.konT || 0) + dt; mgs.ustawHol(q.hol || (q.hol = mgs.POZ.map(() => mgs.hologram(G))), { x: q.x, z: q.z, k: q.k, kv: q.kv, v: q.v, y0: G.position.y, lata: q.lata, sk }, gladko(0, 1, q.konA), q.konT, dt, kol); } else if (q.hol) for (const H of q.hol) H.visible = false;
    /* disco: kula nad autem, muzyka w pobliżu, a przechodnie tańczą także tutaj */
    if (wid && f & FL.disco) { if (!q.jo) q.jo = Object.assign(Object.create(johnny), { D: null, kula: null, snopy: null }); if (!(q.dW > 0)) { q.dT = q.dZ = 0; q.jo.zbudujDisco().visible = true; if (q.d < 110) dzwiek.disco(JOHNNY_MOCE[4][1]); } q.dW = .6; if ((q.dZ -= dt) <= 0 && gra.stan === 'jazda') { q.dZ = .35; johnny.zapros(q, 1.2); } } else if (q.dW > 0) q.dW -= dt;
    if (q.jo && q.jo.D.visible) { if (q.dW > 0 && wid) { q.dT += dt; q.jo.swiec({ x: q.x, z: q.z, wys: G.position.y }, q.dT, q.dW); } else { q.jo.D.visible = false; for (const s of q.jo.snopy) s.pl.visible = false; } }
    /* ogień z turbo i olej na drodze */
    const J = wid && q.rodz === 'k:' + KOL_JOHNNY; if (J) johnny.plomienie(G, f & FL.turbo ? 1 : 0, dt); if (J && f & FL.olej && gra.stan === 'jazda') { q.olD = (q.olD || 0) - Math.max(4, Math.abs(q.v)) * dt; if (q.olD <= 0) { q.olD = 2.3; johnny.plama(q.x - Math.cos(q.k) * 2.75, G.position.y, q.z - Math.sin(q.k) * 2.75, losuj(1.7, 2.4)).od = q.rej; } }
    radiowoz.gosc(q, f, dt);
    /* spadochron po katapulcie */
    if (wid && f & FL.spada) { const T = q.spad || (q.spad = spadochron.buda().clone()); if (!T.parent) scena.add(T); T.visible = true; q.spO = T.visible ? Math.min(1, (q.spO || 0) + dt) : 0; const o = gladko(.4, 1, q.spO); T.position.set(q.x, G.position.y + 1.25, q.z); T.rotation.set(0, -q.k, 0); T.scale.set(lerp(.12, 1, o), lerp(.5, 1, o), lerp(.12, 1, o)); } else if (q.spad) { q.spad.visible = false; q.spO = 0; }
    /* ta osoba jedzie na zielonej fali: moje auta też robią jej miejsce */
    if (q.falaT > 0) { q.falaT -= dt; zielonaFala.miejsce(wid && q.falaT > 0, q); }
  },
  /* salwa z klapek: paczka niesie jeden pocisk, a reszta to sam obraz bez skutków */
  salwa(q, P) {
    if (q.rodz !== 'm') return; const c = Math.cos(P.k), s = Math.sin(P.k), dod = (x, y, z, k, op) => setTimeout(() => { if (!razem.goscie.includes(q) || gra.stan !== 'jazda') return; const R = { x, y, z, k, k0: k, vh: P.vh * losuj(.92, 1.06), vy: P.vy, t: 0, nr: -1, q, heli: true, bomba: false, m: dzialo.model() }; R.m.scale.setScalar(.45); R.m.position.set(x, y, z); dzialo.pociski.push(R); }, op);
    [-.6, .6, -.35, .35, -.8].forEach((b, i) => dod(P.x - s * b, P.y, P.z + c * b, P.k + b * .05, 70 + i * 75)); if (q.konA > 0 && q.hol) q.hol.forEach((H, i) => { for (const b of [-.4, .4]) dod(H.position.x - s * b, H.position.y + 1, H.position.z + c * b, P.k + b * .05, 120 + i * 60); });
  },
  usun(q) {
    radiowoz.usun(q);
    for (const o of [q.kop, q.spad, ...(q.hol || [])]) if (o) scena.remove(o); if (q.jo && q.jo.D) { scena.remove(q.jo.D); for (const s of q.jo.snopy) scena.remove(s.pl); } if (q.falaT > 0) zielonaFala.miejsce(false); if (this.kto === q) this.koniec();
  },

  /* ---------- olej innego gracza pod moimi kołami ---------- */
  olej(plamy) {
    const g = gracz, V = Math.abs(g.v); if (V < 4 || g.pieszo || g.heli || g.czolg || g.tonie || dzialo.roz || mgs.oslona() || mgs.y > .3 || bean.y > .15 || Math.abs((g.olT === undefined ? -99 : g.olT) - gra.czas) < 7) return; const P = plamy.find(q => q.od && Math.hypot(q.x - g.x, q.z - g.z) < q.r * .8 + g.dl * .32 && Math.abs(q.y - (g.wys || 0)) < 1.5); if (!P) return; g.olT = gra.czas;
    const z = Math.random() < .5 ? -1 : 1, v = g.v * .9; g.nadaj(Math.cos(g.k) * v - Math.sin(g.k) * z * 2.2, Math.sin(g.k) * v + Math.cos(g.k) * z * 2.2, z * losuj(2.4, 3.2)); g.poslizg = 1; dzwiek.pisnij(1); ui.komunikat(['Olej na drodze!', P.od + ' wprawia Cię w poślizg.'], 'stop', 2800);
  },

  /* ---------- zielona fala: te same światła u wszystkich ---------- */
  nadajFale(dt) {
    if ((this.falT -= dt) > 0 || razem.stan !== 'jest') return; this.falT = 1; const l = [], w = Object.keys(wezly); for (const [G, q] of zielonaFala.M) if (q.do >= gra.czas) l.push(G.nr, q.g ? 1 : 0); for (const q of zielonaFala.S.keys()) l.push(w.indexOf(q.id), q.wymus[0] === 'zielone' ? 0 : 1); const t = JSON.stringify(['z', razem.gdzie(), ...l.slice(0, 80)]);
    for (const q of razem.goscie) if (this.jest(q) && razem.polaczony(q.id)) try { razem.lacza[q.id].kanal.send(t); } catch (e) { /* łącze właśnie się zamyka */ }
  },
  fala(id, d) {
    const q = razem.goscie.find(e => e.id === id), P = d.slice(1); if (!q || P[0] !== razem.gdzie() || P.length > 81 || !P.every(v => Number.isInteger(v) && v >= 0) || gra.stan !== 'jazda') return; q.falaT = 1.6; const kon = gra.czas + 2.5, w = Object.keys(wezly);
    for (let i = 1; i + 1 < P.length; i += 2) { const g = P[i + 1] ? 1 : 0; if (P[0] === 2) { const G = LS.grupy[P[i]]; const s = G && G.w.find(e => !!e.g === !!g); if (s) zielonaFala.M.set(G, { g: s.g, do: kon }); } else if (!P[0]) { const s = wezly[w[P[i]]]; if (s && s.stan) { s.wymus = g ? ['czerwone', 'zielone'] : ['zielone', 'czerwone']; zielonaFala.S.set(s, kon); } } } if (P.length > 1) zielonaFala.n = 1;
  }
};
