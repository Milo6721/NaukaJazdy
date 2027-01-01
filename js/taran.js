/* ============================================================
   TARAN — co robi wsparcie z autem z celownika.
   Gdy radiowozy je dogonią, zjeżdżają ze swojego pasa: rozpędzają
   się, uderzają, cofają i uderzają znowu. Każde uderzenie przesuwa
   auto, gniecie mu blachę i odrywa części. Po dziesiątym gubi koła,
   dymi i dalej nie pojedzie, a radiowozy wracają na drogę i znikają.
   Celem może być też auto innego gracza: u niego wszystko liczy się
   na jego komputerze, więc naprawdę czuje uderzenia.
   ============================================================ */
'use strict';
const TARAN = { ILE: 10, BLISKO: 21, V: 10.5, COFA: 7.5, R: 5.2, DYM: 16 };

/* ---------- radiowóz, który jedzie swobodnie, a nie po pasie ---------- */
Object.assign(RadiowozW.prototype, {
  /* zjeżdża z pasa i rusza do taranowania */
  zjedz() { this.wol = { f: 'atak', t: 0, uzb: true }; this.T = null; this.b = this.vb = this.kat = 0; this.od = null; this.stT = this.zgub = this.dalT = 0; },
  /* prędkość auta po uderzeniu albo jadącego zwyczajnie */
  pred(V) { const w = V.wrak; if (w) return [w.vx || 0, w.vz || 0]; const k = V.kv === undefined ? V.k : V.kv, v = V.v || 0; return [Math.cos(k) * v, Math.sin(k) * v]; },
  /* Uderzają na zmianę. f: 'atak' rozpędza się na cel, 'cofa' wraca tyłem na swoje miejsce za autem,
     'czeka' stoi tam, aż uderzy drugi, a 'odpuszcza' zostaje chwilę z tyłu za autem, które ucieka */
  swobodnie(dt, V, G) {
    const W = this.wol, [ux, uz] = this.pred(V), u = Math.hypot(ux, uz), d = Math.hypot(V.x - this.x, V.z - this.z), tt = Math.min(1.1, d / Math.max(9, Math.abs(this.v) + 3)); let a = kat(Math.atan2(V.z + uz * tt - this.z, V.x + ux * tt - this.x) - this.k), vc; W.t += dt; this.zyje += dt; if (this.stukT > 0) this.stukT -= dt;
    if (W.f === 'atak') {
      vc = Math.min(u + TARAN.V + Math.max(0, d - 12) * .6, gra.mod === ekspres ? 70 : 34); if (Math.abs(a) > .8) vc = Math.min(vc, 5.5); if (Math.abs(a) > 1.2 && d < 12 || W.t > 7) this.cofnij(); else if (u < 4 && G.kolej !== this.nr && d < 17) { const M = this.stanowisko(V, G); if (Math.hypot(M[0] - this.x, M[1] - this.z) < 3.5 || d < 9) this.cofnij(); else { a = kat(Math.atan2(M[1] - this.z, M[0] - this.x) - this.k); vc = 5; if (Math.abs(a) > 1.2) this.cofnij(); } }
    } else if (W.f === 'cofa') { const M = this.stanowisko(V, G), dx = this.x - M[0], dz = this.z - M[1], e = Math.hypot(dx, dz), za = dx * Math.cos(this.k) + dz * Math.sin(this.k); if (e > 2.4) a = kat(Math.atan2(dz, dx) - this.k); vc = -Math.min(TARAN.COFA, 1.5 + e * 1.5); if (e < 1.6 || za < 0 && W.t > .7 || W.t > 3 || W.mur || u > 6) { if (d < (V.dl + this.dl) / 2 + 2) W.zak = (W.zak || 0) + 1; W.f = u > 6 ? 'atak' : 'czeka'; W.t = 0; W.uzb = true; W.mur = false; } } else if (W.f === 'czeka') { vc = 0; if (u > 6 || G.kolej === this.nr && Math.abs(this.v) < 2) { W.f = 'atak'; W.t = 0; W.uzb = true; } } else { vc = Math.max(0, u - 5); if (W.t > .9) { W.f = 'atak'; W.t = 0; W.uzb = true; } }
    if (G.stan === 'koniec') vc = W.f === 'cofa' ? vc : 0; /* ktoś stoi tuż przed maską: czeka, aż odejdzie */ if (vc > 0) { const c = Math.cos(this.k), s = Math.sin(this.k); W.lu = Math.max(0, (W.lu || 0) - dt * .5); for (const p of ruch.piesi) { if (!p.jest || p.x === undefined || p.upadek) continue; const dx = p.x - this.x, dz = p.z - this.z, l = dx * c + dz * s; if (l > 0 && l < 3.1 + this.v * .45 && Math.abs(-dx * s + dz * c) < 1.35) { W.lu += dt * 1.5; taran.odejdz(p, this); if (W.lu < 2.5) vc = 0; break; } } }
    const v0 = this.v; this.v += kl(vc - this.v, -(this.v > 0 ? 15 : 9) * dt, (this.v < 0 ? 15 : 9.5) * dt); const mx = Math.min(2.1, Math.abs(this.v) / TARAN.R), om = kl(a * 3.4, -mx, mx); W.om = lerp(W.om || 0, om, Math.min(1, dt * 9)); this.k = kat(this.k + W.om * dt); this.kv = this.k; this.x += Math.cos(this.k) * this.v * dt; this.z += Math.sin(this.k) * this.v * dt; this.a = dt ? lerp(this.a, kl((this.v - v0) / dt, -12, 9), Math.min(1, dt * 10)) : 0;
    this.sciany(); this.omin(G, V); const n = styk(this, V); if (n && Math.abs((V.wy === undefined ? V.wys || 0 : V.wy) - this.wy) < 2.4) this.dotknij(V, n, ux, uz, G); this.ustawW(dt, V);
  },
  cofnij() { const W = this.wol; W.f = 'cofa'; W.t = 0; W.mur = false; },
  /* miejsce na rozbieg: kilka metrów za autem, każdy radiowóz po swojej stronie, a na wąskiej ulicy bliżej środka */
  stanowisko(V, G) { const k = G.kG + Math.PI, c = Math.cos(k), s = Math.sin(k), zn = this.nr ? 1 : -1; for (const b of [4.6, 2.6, .9]) { const x = V.x + c * 10.5 - s * b * zn, z = V.z + s * 10.5 + c * b * zn; if (b < 1 || !przeszkodyPrzy(x, z).some(q => !q.krzak && !q.znak && wypchnij(q, x, z, 1.2, this.wy))) return [x, z]; } },
  /* ściany, drzewa i słupy; na ekspresówce też bariery */
  sciany() {
    if (gra.mod === ekspres) { taran.bariera(this); return; }
    for (const [x, z, r] of kola3(this)) for (const q of przeszkodyPrzy(x, z)) { if (q.krzak) continue; const e = wypchnij(q, x, z, r * .94, this.wy); if (!e) continue; if (q.znak && Math.abs(this.v) > 2.5) { przewrocZnak(q.znak, Math.cos(this.k) * this.v, Math.sin(this.k) * this.v); continue; } const l = Math.hypot(...e) || 1, w = -(e[0] * Math.cos(this.k) + e[1] * Math.sin(this.k)) / l * Math.sign(this.v); this.x += e[0]; this.z += e[1]; if (w > .5) { this.v *= -.15; if (this.wol.f === 'atak') this.cofnij(); else this.wol.mur = true; } }
  },
  /* nie wjeżdża w inne auta, w drugi radiowóz ani w szefa */
  omin(G, V) { const inne = [...ruch.auta, G.l[1 - this.nr], gracz]; for (const p of inne) { if (p === V || p === this || p.vr || p.ma === false || p === gracz && (gracz.duch || gracz.heli) || Math.abs(p.x - this.x) > 11 || Math.abs(p.z - this.z) > 11 || Math.abs((p.wy === undefined ? p.wys || 0 : p.wy) - this.wy) > 2.4) continue; const n = styk(this, p); if (!n) continue; this.x += n[0]; this.z += n[1]; const c = (n[0] * Math.cos(this.k) + n[1] * Math.sin(this.k)) * Math.sign(this.v); if (c < 0) this.v *= .8; if (this.wol.f === 'cofa' && c < 0) this.wol.mur = true; else if (this.wol.f === 'atak' && c < 0 && this.wol.t > 2.5) this.cofnij(); } },
  /* karoserie się stykają: prawdziwe uderzenie albo tylko lekkie dotknięcie */
  dotknij(V, n, ux, uz, G) {
    const l = Math.hypot(...n) || 1, nx = n[0] / l, nz = n[1] / l, c = Math.cos(this.k), s = Math.sin(this.k); let zbl = -((c * this.v - ux) * nx + (s * this.v - uz) * nz), W = this.wol;
    /* z tyłu stoi inne auto i nie ma skąd się rozpędzić: popycha go z całej siły */ if (W.zak > 1 && W.f === 'atak' && W.uzb) { this.v = Math.max(this.v, 6.5); zbl = Math.max(zbl, 6); } const A = { x: this.x, z: this.z, vx: c * this.v, vz: s * this.v, om: 0, m: 1900, I: bezwl(1900, this.dl) }; this.x += n[0]; this.z += n[1]; if (W.f !== 'atak' || !W.uzb || zbl < 2.2) { if (zbl > 0) { this.v *= .7; if (W.f === 'atak' && W.t > 1.2) this.cofnij(); else if (W.f === 'cofa') W.mur = true; } return; }
    const ja = V === gracz, B = ja ? brylaGracza(V) : V.tor ? brylaPojazdu(V) : { x: V.x, z: V.z, vx: ux, vz: uz, om: 0, m: 1300, I: bezwl(1300, V.dl) }, b0 = [B.vx, B.vz], [px, pz] = punktStyku(this, V), si = odbij(A, B, px, pz, nx, nz, .22); W.uzb = false; W.zak = 0; this.v = kl(A.vx * c + A.vz * s, -2, 6); if (ux * c + uz * s > 6) { W.f = 'odpuszcza'; W.t = 0; } else this.cofnij(); G.uderzenie(this, V, B, B.vx - b0[0], B.vz - b0[1], px, pz, nx, nz, Math.max(si, 4));
  },
  ustawW(dt, V) {
    const U = this.G.userData, W = this.wol, y = V && V.wy !== undefined ? V.wy : V && V.wys || 0; if (V && Math.hypot(V.x - this.x, V.z - this.z) < 30) this.wy = lerp(this.wy, gra.mod === lodz ? y : 0, Math.min(1, dt * 3)); this.obr += (kl(Math.atan((W.om || 0) * 2.7 / (Math.abs(this.v) < 1 ? Math.sign(this.v) || 1 : this.v)), -.6, .6) - this.obr) * Math.min(1, dt * 9); this.G.position.set(this.x, this.wy, this.z); this.G.rotation.set(0, -this.k, 0, 'YXZ'); W.nurk = (W.nurk || 0) * Math.exp(-dt * 5); U.nadwozie.rotation.set(kl((W.om || 0) * this.v * .004, -.05, .05), 0, kl(this.a * .0045, -.05, .045) - W.nurk); this.hamuje = this.v > .3 && this.a < -2; for (const w of U.kola) { w.k.rotation.z -= this.v * dt / U.t.kolo; if (w.przod) w.q.rotation.y = -this.obr; } U.stop.visible = this.hamuje; U.wst.visible = this.v < -.3; U.refl.visible = true; if (U.snop) U.snop.visible = pogoda.noc;
  },
  /* koniec roboty, a rozbite auto stoi tuż przed maską: cofa skosem, żeby mieć miejsce na zawrócenie */
  wycofuje(dt, V) {
    const W = this.wol; W.t += dt; this.zyje += dt; const d = Math.hypot(V.x - this.x, V.z - this.z), v0 = this.v, ob = W.obr || 0; this.v += kl(-5.5 - this.v, -9 * dt, 15 * dt); W.om = lerp(W.om || 0, this.v < -.4 ? -Math.abs(this.v) / TARAN.R : 0, Math.min(1, dt * 6)); if (ob > 1.35) W.om = 0; W.obr = ob + Math.abs(W.om) * dt; this.k = kat(this.k + W.om * dt); this.kv = this.k; this.x += Math.cos(this.k) * this.v * dt; this.z += Math.sin(this.k) * this.v * dt; this.a = dt ? lerp(this.a, kl((this.v - v0) / dt, -12, 9), Math.min(1, dt * 10)) : 0; this.sciany(); this.omin(this.GR, V); this.ustawW(dt, V); if (W.mur && W.t > .5 || W.t > 3.2 || ob > 1.3 && d > 7) { this.v = 0; if (!this.wroc(true)) W.f = 'szuka'; }
  },
  /* koniec: łagodnym łukiem wraca na najbliższy pas */
  wroc(nazad) {
    const D = this.GR.D, m = D.gdzie(this.x, this.z, this.k, this.wy); if (!m) return false; if (nazad && !D.jedno(m.o)) { m.zw = -m.zw; m.s = m.o.L - m.s; } const l = this.GR.dalsze(m).l, [o, zw] = l[0], s = Math.min(Math.max(m.s, D.od(o, zw)) + 13, D.kon(o, zw) - .5); this.T = new SciezkaW(D, l, s, this.krzywa(D, o, zw, s)); Object.assign(this, { S: 0, b: 0, vb: 0, off: 0, klucz: 'w', planT: 0, wol: null, v: Math.max(0, this.v), obr: 0 }); this.G.userData.wst.visible = false; return true;
  }
});

/* ---------- grupa: liczy uderzenia ---------- */
Object.assign(GrupaW.prototype, {
  /* radiowóz uderzył: auto odskakuje, gnie się i gubi części */
  uderzenie(E, V, B, dvx, dvz, px, pz, nx, nz, sila) {
    const ost = this.ud + 1 >= TARAN.ILE, ja = V === gracz, gosc = razem.goscie.includes(V), d = Math.hypot(px - gracz.x, pz - gracz.z), gl = kl(1 - d / 120, 0, 1), U = V.G.userData; this.bezT = this.kolT = 0; this.kolej = 1 - E.nr; if (this.stan !== 'taran') return; if (ja && mgs.oslona()) { mgs.uderzT(nx, nz); dzwiek.stuk(.6); return; } this.ud++; const mo = Math.max(sila, 6.5 + this.ud * .35);
    if (ruch.auta.includes(V)) { U.taran = true; if (ost) { B.vx += dvx * .5; B.vz += dvz * .5; } rozbij(V, B, dvx, dvz); const w = V.wrak; if (w) { w.zostaje = true; w.sila = Math.max(w.sila || 0, 4 + this.ud * .9); w.stawia = undefined; delete w.stawia; if (Math.cos(w.fi || 0) > .8) w.rv = kl(w.rv, -1.3, 1.3); } } else if (ja) { if (!V.czolg) V.nadaj(B.vx, B.vz, kl(B.om, -1.9, 1.9)); gra.wstrzas = Math.max(gra.wstrzas || 0, .8); }
    if (!(ja && V.czolg)) { U.taran = true; wgniec(U, px, pz, -nx, -nz, V.x, V.z, V.k, mo); odpadaZAuta(U, V, px, pz, -nx, -nz, mo + this.ud * .9, -nx * 5, -nz * 5); } if (this.ud % 3 === 1) wgniec(E.G.userData, px, pz, nx, nz, E.x, E.z, E.k, 4); E.wol.nurk = .05; iskry(px, .6, pz, -nx, -nz, 7); for (let i = 0; i < 9; i++) czastka(px + rozrzut(.5), losuj(.3, 1), pz + rozrzut(.5), rozrzut(2.2), losuj(.4, 2), rozrzut(2.2), losuj(.5, 1.1), .25, 1.2, K_KURZ, .3, -.05, 1.8);
    if (gl) { dzwiek.stuk(kl(.35 + gl * .65, 0, 1)); dzwiek.zgniot(gl * .55); if (!ja) gra.wstrzas = Math.max(gra.wstrzas || 0, .35 * kl(1 - d / 45, 0, 1)); } if (!ja) radiowoz.podpis(V, this.ud + ' / ' + TARAN.ILE, '#ffffff', ost ? '#c4161c' : '#1546b8', ost ? 5 : 3.2); else if (!ost) ui.komunikat(['Radiowóz uderza w Twoje auto: ' + this.ud + ' z ' + TARAN.ILE, this.ud < 4 ? 'Uciekaj!' : 'Jeszcze trochę i będzie po aucie.'], 'zle', 1900);
    if (ost) this.rozwalone(V, ja, gosc);
  },
  /* dziesiąte uderzenie: koła odpadają, z maski leci dym, radiowozy jadą do domu */
  rozwalone(V, ja, gosc) {
    if (ja) { if (!V.czolg) { dzialo.trafiony(null, ['Policja rozbiła Ci auto!', 'Naprawa potrwa 5 sekund.']); } } else if (!gosc) { const U = V.G.userData; if (radiowoz.gubiKola(V)) radiowoz.bezKol[radiowoz.bezKol.length - 1].T = 1e9; else if (U.nadwozie && !U.duzy) U.nadwozie.position.y = -.1; if (V.wrak) V.wrak.sila = 13; taran.dym.push({ p: V, t: 0 }); }
    this.cisT = 0; this.stan = 'koniec'; if (this.moj()) { radiowoz.zatrzymane++; dzwiek.powiedz('Dalej już nie pojedzie. Wracamy na patrol.'); ui.komunikat([radiowoz.imie(V) + ': auto rozbite', 'Dziesięć uderzeń wystarczyło. Radiowozy odjeżdżają, a kierowcy nic się nie stało.'], 'ok', 4800); }
  },
  /* pogoń i taranowanie */
  lapia(dt, C) {
    const V = this.cel, W = V.typ === 'w', wolne = this.l.filter(E => E.ma && E.wol), odl = Math.min(...this.l.map(E => (E.ma ? Math.hypot(E.x - V.x, E.z - V.z) : 999)));
    if (this.stan === 'koniec') { this.cisT += dt; if (this.cisT > 1.1) this.odjedz(); return; } if (W) { /* wyścigówkę z pościgu radiowozy zmuszają do zjazdu */ if (odl < 60) { this.przyT += dt; if (odl < 24) poscig.lap(); if (this.przyT > 6) this.scigaj(null); } return; }
    if (V.rozw || V.zgZ) { if (this.moj()) ui.komunikat(['Wsparcie: tu już nie ma czego rozbijać', 'Radiowozy wracają na patrol.'], '', 2800); this.odjedz(); return; } if (V.bean) { V.bezMocy = gra.czas + 3; V.osz = 0; }
    if (this.stan === 'taran' && (this.ludT = (this.ludT || 0) - dt) < 0) { this.ludT = .4; taran.rozgon(V); } if (gra.mod === ekspres && V.wrak) taran.bariera(V); const nieda = V === gracz && (gracz.heli || gracz.pieszo); this.gonT += dt; this.bezT += dt; for (const E of this.l) if (E.ma && !E.wol && !nieda && Math.hypot(E.x - V.x, E.z - V.z) < TARAN.BLISKO + C.v * .45 && Math.abs(E.wy - (V.wy === undefined ? V.wys || 0 : V.wy)) < 2.4) { E.zjedz(); if (this.stan === 'goni') { this.stan = 'taran'; this.bezT = this.kolT = 0; this.kolej = E.nr; this.kG = E.k; } }
    /* drugi jeszcze nie dojechał albo nie może się dostać: uderza ten, kto jest gotowy */ { const A = this.l[this.kolej], B = this.l[1 - this.kolej]; this.kolT += dt; if (this.stan === 'taran' && B.wol && B.wol.f === 'czeka' && (!A.ma || !A.wol || this.kolT > 4.5)) { this.kolej = B.nr; this.kolT = 0; } if (V.v > 5 && !V.wrak) this.kG = V.kv === undefined ? V.k : V.kv; }
    /* kto jedzie za szybko, tego najpierw trzeba przyhamować */ if (odl < 45 && this.bezT > 9 && ruch.auta.includes(V) && !V.wrak && !(V.stopR > gra.czas + 3)) radiowoz.zatrzymaj(V, 20, true);
    for (const E of wolne) if (Math.hypot(E.x - V.x, E.z - V.z) > 75 && E.wroc()) E.drT = 0; if (this.bezT > (this.stan === 'taran' ? 32 : 85)) { if (this.moj()) ui.komunikat(['Wsparcie: nie damy rady go dosięgnąć', 'Radiowozy wracają na patrol.'], 'zle', 3200); this.odjedz(); }
  },
  odjedz() { const V = this.cel; if (V && ruch.auta.includes(V) && V.stopR) V.stopR = Math.min(V.stopR, gra.czas + 2); this.cel = null; this.stan = 'odjazd'; this.odT = 0; for (const E of this.l) if (E.wol) { const W = E.wol, c = Math.cos(E.k), s = Math.sin(E.k); W.nie = W.t = 0; W.mur = false; /* gdy rozbite auto zagradza drogę, zawraca */ if (V && gra.mod !== ekspres && (V.x - E.x) * c + (V.z - E.z) * s > 0 && Math.hypot(V.x - E.x, V.z - E.z) < 18) { W.f = 'wycofuje'; W.V = V; } else if (!E.wroc()) W.f = 'szuka'; } }
});

/* ---------- dym z rozbitych aut ---------- */
const taran = {
  dym: [],
  /* ekspresówka: nikt nie przelatuje przez barierę, tylko się od niej odbija */
  bariera(q) { const e = EKS.os.rzut(q.x, q.z, q.s), b = kl(e.bok, -5.3, 7.6), w = q.wrak; q.s = e.s; q.bok = b; if (b === e.bok) return; const p = EKS.os.punkt(e.s, b), dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1; q.x = p.x; q.z = p.z; if (w) { const v = (w.vx * dx + w.vz * dz) / l; if (v < 0) { w.vx -= 1.3 * v * dx / l; w.vz -= 1.3 * v * dz / l; if (v < -1.5) { iskry(q.x - dx / l, .6, q.z - dz / l, dx / l, dz / l, -v); dzwiek.stuk(Math.min(.6, -v / 12)); } } } },
  /* człowiek szybko odchodzi od miejsca q, a potem patrzy z daleka */
  odejdz(p, q) { if (p.upadek || p.rea && p.rea.typ === 'unik') return; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1; p.rea = { typ: 'unik', t: losuj(1, 1.5), zn: 1, c: dz / d, s: -dx / d, zw: losuj(.02, .25) }; },
  /* wokół taranowanego auta robi się pusto */
  rozgon(V) { for (const p of ruch.piesi) if (p.jest && p.x !== undefined && Math.hypot(p.x - V.x, p.z - V.z) < 9) this.odejdz(p, V); },
  krok(dt) { for (let i = this.dym.length - 1; i >= 0; i--) { const D = this.dym[i], p = D.p; D.t += dt; if (D.t > TARAN.DYM || !p.G.parent || p.rozw || !p.wrak) { this.dym.splice(i, 1); continue; } const c = Math.cos(p.k), s = Math.sin(p.k), x = p.x + c * p.dl * .36 + rozrzut(.5), z = p.z + s * p.dl * .36 + rozrzut(.5), y = p.G.position.y + .9; if (Math.random() < dt * 22) czastka(x, y, z, rozrzut(.5) + .3, losuj(1, 2.1), rozrzut(.5), losuj(1.4, 2.8), .3, 2.2, D.t < 7 ? K_DYM : losEl(K_SADZA), .3, -.3, .5); if (D.t > 1.5 && D.t < 9 && Math.random() < dt * 14) ogien.plomien(x, y - .25, z, .42, .3); } },
  /* inny gracz wysłał radiowozy za kimś: nr gracza, za którym jadą */
  odbierz(q, nr) { const ja = nr === nrGracza(razem.id), V = ja ? gracz : razem.goscie.find(e => nrGracza(e.id) === nr); if (!V || V === q || naPlacu()) return; wsparcie.gosc(q, true); const G = wsparcie.inni.get(q); if (!G || !G.stan || G.cel === V || !G.wezwij(V)) return; if (ja) { ui.komunikat([q.rej + ' wysyła za Tobą dwa radiowozy!', 'Uciekaj, bo będą uderzać w Twoje auto.'], 'stop', 5000); dzwiek.powiedz('Uwaga, policja jedzie za tobą.'); } }
};
