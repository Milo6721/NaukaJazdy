/* ============================================================
   CRAZY LEKCJA — ten sam świat i te same przepisy, ale wszystko
   ustawione przeciwko kierowcy. Każdy poziom to trasa i lista scenek
   (PECH_POZIOMY na końcu pliku): każda scenka jest wredna, ale da się ją
   przejechać zgodnie z przepisami.
   ============================================================ */
'use strict';
/* polne zjazdy przy drodze: [skąd, dokąd, metr, strona (1 = prawa)] */
const ZJAZDY_POLNE = [...[80, 104, 128, 152, 176].map(s => ['O', 'E', s, -1]), ['E', 'Q', 98, 1]];

const szalony = {
  gra: false, ile: 0, sceny: [], kaczki: [], stada: [], trasa: [], L: null, pilka: null, zjazdy: null,
  jest() { return !!gra.lekcja.szalona && gra.typ === 'miasto'; },
  poziom(L) { return PECH_POZIOMY[(L || gra.lekcja).szalona] || PECH_POZIOMY[1]; },
  /* ile pechowych sytuacji ma wybrany poziom */
  razem(L) { return this.poziom(L).sceny.length; },

  /* ---------- narzędzia ---------- */
  odc(i) { const [a, b] = this.trasa[i]; return odcinekMiedzy(a, b); },
  /* postęp na trasie: numer odcinka i metr; na skrzyżowaniu zostaje ostatni znany */
  gdzie() { const P = ruch.graczPas; if (P) { const i = this.trasa.findIndex((q, n) => { const e = this.odc(n); return e.o === P.o && e.zw === P.zw; }); if (i >= 0) { this.nr = i; this.s = P.s; gra.przezNr = i - 1; } } return P; },
  na(i) { const P = ruch.graczPas; return P && this.nr === i && P.o === this.odc(i).o && P.zw === this.odc(i).zw ? P : null; },
  minal(i, s) { return this.nr > i || this.nr === i && this.s >= s; },
  sliskosc: () => (pogoda.rodzaj === 'snieg' ? .42 : pogoda.rodzaj === 'burza' ? .66 : pogoda.mokro ? .72 : 1),
  /* droga potrzebna na spokojne zatrzymanie, z czasem reakcji */
  stop(a) { const v = Math.abs(gracz.v); return v * v / (2 * (a || 2.8) * this.sliskosc()) + v * .9 + 4; },
  auto(a, b, s, op) {
    op = op || {}; const { o, zw } = odcinekMiedzy(a, b), t = pas(o, zw), c = new Pojazd(o, zw, kl(s - t.s0, 0, t.L - 1), op.rodzaj);
    if (op.typ) { scena.remove(c.G); c.G = op.typ === 'L' ? zrobElke() : zrobAuto(op.typ, op.kol); c.dl = c.G.userData.dl; c.sz = c.G.userData.sz; scena.add(c.G); }
    c.scenka = true; c.temper = op.temper || 1; c.v = op.v || 0; c.vm = op.vm; if (op.przez) { const n = [a, b, ...op.przez], w = t.doWezla; c.cele = []; for (let i = 2; i < n.length; i++) c.cele.push({ o: odcinekMiedzy(n[i - 1], n[i]).o }); const r = ramieOd(w, c.cele.shift().o); c.plan = lacznik(w, ramieOd(w, o), r); }
    c.polozenie(0); ruch.auta.push(c); indeksuj(); return c;
  },
  /* przypadkowe auta nie mogą popsuć scenki, więc te dalekie znikają z odcinka */
  wolne(i, od) { const { o } = this.odc(i); for (const p of ruch.auta.slice()) if (!p.scenka && p.naPasie && p.tor.o === o && Math.hypot(p.x - gracz.x, p.z - gracz.z) > (od || 60)) usun(p); },
  /* odstęp między zderzakiem gracza a autem na tym samym odcinku; dodatni = auto jest z przodu */
  przed(c, P) { return c.s + c.tor.s0 - P.s; },
  odstep(c, P) { const d = this.przed(c, P); return Math.abs(d) - (c.dl + gracz.dl) / 2; },
  /* ręczne prowadzenie auta w scence: metr drogi i odległość od osi */
  poloz(c, s, bok, dt) {
    const x = c.x, z = c.z, k = c.k, t = c.tor, q = punktDrogi(t.o, t.zw, s, bok); c.s = s - t.s0; c.off = c.offC = bok - t.o.u.pas; c.bok = bok; c.polozenie(dt); c.x = q.x; c.z = q.z;
    const dx = q.x - x, dz = q.z - z; c.k = Math.hypot(dx, dz) > .004 && dt ? kat(k + kat(Math.atan2(dz, dx) - k) * Math.min(1, dt * 14)) : k; c.G.position.x = c.x; c.G.position.z = c.z; c.G.rotation.y = -c.k;
  },
  /* przejazd po łuku zadanym punktami [metr, odległość od osi] */
  tor(c, pkt, v, dalej) {
    const l = new Lamana(rownyKrok(probkujKrzywa(pkt, .5), .5)); let d = 0; c.poza = false; c.winny = true; const p0 = l.at(0); this.poloz(c, p0.x, p0.z, 0);
    c.recznie = dt => { const cel = Math.min(v, Math.sqrt(2 * 2.4 * Math.max(0, l.L - d)) + (c.staje ? .15 : v)); c.a = kl((cel - c.v) / Math.max(dt, .01), -4, 2.6); c.v = Math.max(0, c.v + c.a * dt); d += c.v * dt; const q = l.at(d); this.poloz(c, q.x, q.z, dt); if (d >= l.L - .05) { c.recznie = null; c.winny = false; dalej(c); } };
  },
  /* auto, które już nie wróci na drogę: stoi obok i nikomu nie przeszkadza */
  postaw(c) { c.v = c.a = 0; c.poza = true; c.scenka = false; c.recznie = dt => { c.v = 0; c.a = 0; c.G.userData.stop.visible = false; }; },
  swiatla(w, g, my, inni) { w.wymus = g ? [inni, my] : [my, inni]; },
  pech(S, tyt, txt) { if (S.zal) return; S.zal = true; this.ile++; ui.$('komunikaty').innerHTML = ''; ui.komunikat(['Pech ' + this.ile + ' z ' + this.sceny.length + ': ' + tyt, txt], 'pech', 6200); dzwiek.pech(); },
  mow(t, ms) { ui.komunikat(t, 'pech', ms || 4200); },

  /* ---------- początek i koniec ---------- */
  ustaw() {
    this.schowaj(); this.nr = 0; this.s = 0; this.ile = 0; this.meta = 0; this.bmw = null; this.kontrolaT = 0; ruch.tramy.forEach(t => t.czl.forEach(c => scena.remove(c.m))); ruch.tramy.length = 0; ruch.pociag.czas = 1e9;
    const L = this.L = this.poziom(); this.trasa = L.trasa; this.stada = []; for (let i = 0; i < this.trasa.length; i++) this.wolne(i, 0); if (L.zjazdy) { this.budujZjazdy(); this.zjazdy.visible = true; } this.sceny = L.sceny.map(([f, a]) => ({ f, a: a || {}, faza: 0, t: 0 })); if (L.start) L.start(this); this.gra = true;
  },
  schowaj() { czolg.schowaj(); this.gra = false; this.sceny = []; if (this.zjazdy) this.zjazdy.visible = false; this.kaczki.forEach(k => scena.remove(k.G)); this.kaczki = []; this.stada = []; if (this.pilka) { scena.remove(this.pilka); this.pilka = null; } for (const w of swiat.sygnaly) w.wymus = null; if (ruch.pociag) ruch.pociag.cofa = false; ruch.zwierz = []; },
  krok(dt) {
    if (!this.gra) return; const P = this.gdzie(); ruch.cel = this.L.pusto.includes(this.nr) ? 0 : gra.lekcja.ruch;
    for (const S of this.sceny) if (!S.koniec) { S.t += dt; S.f(S, dt, P, this, S.a); }
    for (const s of this.stada) s.krok(dt); ruch.zwierz = this.stada.flatMap(s => s.naDrodze());
  },
  /* polne zjazdy: pas szutru prowadzący z jezdni w pole */
  budujZjazdy() {
    if (this.zjazdy) return; const zajety = ([a, b, s, str]) => { const { o, zw } = odcinekMiedzy(a, b); for (let d = o.u.pol + 1; d < 19; d += 1.5) { const q = punktDrogi(o, zw, s, str * d); if (przeszkodyPrzy(q.x, q.z).some(e => wypchnij(e, q.x, q.z, 1.7))) return true; } return false; };
    this.wolneZ = ZJAZDY_POLNE.filter(q => !zajety(q)); const p = new Partia(); for (const [a, b, s, str] of this.wolneZ) { const { o, zw } = odcinekMiedzy(a, b); let pop = null; for (let i = 0; i <= 9; i++) { const d = o.u.pol - .15 + i * 2.1, w = 2 + 2.6 * Math.exp(-i * 1.1), A = punktDrogi(o, zw, s - w, str * d), B = punktDrogi(o, zw, s + w, str * d), y = i ? -.05 : .015; const q = [[A.x, y, A.z], [B.x, y, B.z]]; if (pop) { const T = str > 0 ? [pop[0], pop[1], q[1], q[0]] : [pop[1], pop[0], q[0], q[1]]; p.czworokat(...T, i % 2 ? 0x9b8a6c : 0x938265); } pop = q; } }
    this.zjazdy = new THREE.Mesh(p.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.zjazdy.receiveShadow = true; scena.add(this.zjazdy);
  },
  /* pilot w testach pyta, co jeszcze stoi na drodze */
  przeszkody() { return this.kaczki.filter(k => !k.lot); }
};

/* ---------- scenki: S = stan scenki, P = gracz na drodze, R = reżyser, A = ustawienia z poziomu ---------- */
/* rogatki zamykają się przed samą maską, a pociąg jeszcze wraca */
function rogatki(S, dt, P, R, A) {
  const q = R.q || (R.q = PRZEJAZDY.find(e => e.o === R.odc(0).o)), T = ruch.pociag, { o, zw } = R.odc(0), e = (zw > 0 ? q.s : o.L - q.s) - 4.6 - R.s - gracz.dl / 2; if (R.nr > 0 || e < -1) { T.cofa = false; S.koniec = true; return; }
  if (S.faza === 0) { T.czas = 1e9; if (e < Math.max(17, R.stop(2.4) + 4) && gracz.v > 2) { Object.assign(T, { jedzie: true, kier: 1, cofa: false, s: q.sl - 225 }); S.faza = 1; S.t = 0; R.pech(S, 'rogatki', 'Zamykają się dokładnie wtedy, gdy dojeżdżasz. Stań przed linią i czekaj.'); } }
  else if (S.faza === 1) { if (S.t > 4 && !q.zamkniety) { S.faza = 2; S.t = 0; } }
  else if (S.faza === 2) { if (S.t > .5) { if (e > .2 && Math.abs(gracz.v) < 2) { T.jedzie = true; T.cofa = true; T.s = Math.min(q.sl + 260, KOLEJ.L + 60); q.zamkniety = true; S.faza = 3; S.t = 0; R.mow('Pociąg wraca. Zapomniał pasażerów.'); } else S.koniec = true; } }
  else if (S.faza === 3 && S.t > 4 && !q.zamkniety) { dzwiek.klaks(8); R.mow('Droga wolna, a auto z tyłu już trąbi.'); S.koniec = true; }
}
/* czarny sedan wyprzedza i zajeżdża drogę */
function zajezdza(S, dt, P, R, A) {
  const c = R.bmw; P = R.na(1); if (R.nr > 1 || R.nr === 1 && (!S.faza && R.s > 72 || S.faza === 1 && R.s > 128)) { S.koniec = true; if (c && c.recznie && !c.poza) c.recznie = null; return; } if (!P) return;
  if (S.faza === 0) { if (P.s < 30) return; if (!c || c.wrak || !ruch.auta.includes(c) || c.tor.o !== P.o || c.tor.zw !== P.zw || R.przed(c, P) > 0 || R.odstep(c, P) > 24) { if (P.s < 44) return; if (c && ruch.auta.includes(c) && !c.wrak && R.przed(c, P) > -60) usun(c); R.bmw = R.auto('A', 'B', 24, { typ: 'sedan', kol: 0x23262a, przez: ['M'], v: Math.max(4, gracz.v) }); } S.faza = 1; const b = R.bmw; b.winny = true; let bok = P.o.u.pas, s = b.s + b.tor.s0;
    b.recznie = dt => {
      const G = R.na(1), sg = G ? G.s : R.s, za = s - sg, vg = Math.max(0, gracz.v), dl = (b.dl + gracz.dl) / 2; let cel = kl(vg + 9, 10, 23), cb = 1.35; if (G && G.bok < 3.4 && za < 0) { cel = vg; cb = bok; } if (za > dl + 4.6) cb = P.o.u.pas; if (za < -dl - 1 && za > -dl - 5 && bok > 2.6) cel = Math.min(cel, vg);
      let l = 99; for (const q of ruch.naTorze.get(b.tor.id) || []) if (q !== b && q.s > b.s) l = Math.min(l, q.s - b.s - (q.dl + b.dl) / 2); if (cb > 3 || l < 16) cel = Math.min(cel, Math.sqrt(2 * 3 * Math.max(0, l - (cb > 3 ? 3 : 7)))); if (cb > 3 && bok > 4.3) cel = Math.min(cel, Math.max(5, vg - 3));
      b.a = kl((cel - b.v) * 3, -3.4, 5.5); b.v = Math.max(0, b.v + b.a * dt); s += b.v * dt; bok += kl(cb - bok, -3 * dt, 3 * dt) * Math.min(1, b.v / 3); R.poloz(b, s, bok, dt); b.kier = 0;
      if (cb > 3 && bok > 4.3 && S.faza === 1) { S.faza = 2; dzwiek.klaks(12); R.pech(S, 'zajechana droga', 'Wyprzedził bez kierunkowskazu i zahamował Ci przed maską. Odzyskaj odstęp.'); }
      if (cb > 3 && Math.abs(bok - P.o.u.pas) < .03 && (S.w = (S.w || 0) + dt) > .8 || s > b.tor.s0 + b.tor.L - 6) { b.recznie = null; b.winny = false; b.offC = 0; S.faza = 2; }
    }; }
}
/* kurier na środku pasa: rusza dopiero, gdy zaczynasz go omijać */
function kurier(S, dt, P, R, A) {
  if (R.nr > A.i) { if (S.c) S.c.vm = undefined; S.koniec = true; return; } if (S.faza === 0) { if (!R.minal(A.i - 1, 60)) return; R.wolne(A.i); S.c = R.auto(...R.trasa[A.i], A.m, { typ: 'dostawczy', kol: 0xe8e8e4, vm: 0, przez: A.przez }); S.c.awar = true; S.faza = 1; }
  P = R.na(A.i); const c = S.c; if (!P || S.faza !== 1) return; if (R.przed(c, P) < 0 && c.vm === 0) { R.pech(S, 'kurier', 'Udało się go minąć, zanim ruszył. Prawie mu przykro.'); c.awar = false; c.vm = undefined; S.koniec = true; return; }
  const d = R.odstep(c, P); S.st = d < 22 && Math.abs(gracz.v) < 1 ? (S.st || 0) + dt : 0; if (d < 13 && P.bok < 3.5 || S.st > 5) { c.awar = false; c.vm = undefined; S.faza = 2; S.koniec = true; R.pech(S, 'kurier', 'Stał na środku pasa „tylko na minutkę”. Rusza akurat wtedy, gdy chcesz go ominąć.'); } else if (d < 34 && !S.p) { S.p = true; R.mow('Kurier stanął na Twoim pasie. Sprawdź lusterko i omiń go albo poczekaj.'); }
}
/* pieszy zawraca na środku przejścia */
function pieszy(S, dt, P, R, A) {
  if (R.nr > A.i) { S.koniec = true; if (S.p) S.p.rez = false; return; } const { o, zw } = R.odc(A.i), z = ramieOd(wezelKonca(o, zw), o).z; if (S.faza === 0) { if (!R.minal(A.i - 1, 40)) return; const p = ruch.piesi.find(q => !q.rez && q.stan !== 'przystanek') || ruch.piesi.find(q => !q.rez); if (!p) { S.koniec = true; return; } przystanki.zajmij(p); p.upadek = null; ubierz(p.i, { wiek: 'senior' }); Object.assign(p, { o, s: z.s, str: zw, bok: zw * (o.u.pol + .55), od: 1.4, kier: 1, zebra: z, stan: 'czeka', czas: 0, cierp: 1e9, tempo: 1.25, jest: true, rez: true, strach: 0 }); z.osoby.add(p); S.p = p; S.faza = 1; }
  const p = S.p; if (p.upadek || p.stan === 'idzie') { p.rez = false; S.koniec = true; return; } p.czas = Math.min(p.czas, 40); P = R.na(A.i); if (S.faza === 1) { if (!P) { p.czas = 0; return; } const d = (zw > 0 ? z.s : o.L - z.s) - P.s - gracz.dl / 2 - 2; if (d < Math.max(16, R.stop(2.4)) ) { S.faza = 2; p.stan = 'przechodzi'; p.dok = -p.str; p.czas = 0; } return; }
  const b = p.bok * p.str; if (S.faza === 2 && b < -.4) { p.dok *= -1; S.faza = 3; R.pech(S, 'niezdecydowany pieszy', 'Był już za połową, ale zapomniał telefonu. Ma pierwszeństwo, więc czekasz.'); } else if (S.faza === 3 && b > 2.6) { p.dok *= -1; S.faza = 4; R.mow('Telefon był w kieszeni. Idzie jeszcze raz.'); }
}
/* kolega z kursu gasi silnik; na trudniejszych poziomach cała kolumna elek */
function elka(S, dt, P, R, A) {
  const n = A.n || 1; if (S.faza === 0) { if (!R.minal(A.i - 1, 95)) return; R.wolne(A.i); S.auta = Array.from({ length: n }, (_, i) => R.auto(...R.trasa[A.i], A.m - i * 8, { typ: 'L', vm: 0, przez: A.przez })); S.faza = 1; S.n = 0; }
  const c = S.auta[0], l = S.auta[n - 1], awar = z => S.auta.forEach(q => { q.awar = z; }), pusc = v => S.auta.forEach(q => { q.vm = v; }); if (R.nr > A.i || S.auta.some(q => q.wrak) || !c.naPasie) { awar(false); pusc(undefined); S.koniec = true; return; } P = R.na(A.i); if (!P) return;
  if (S.faza === 1 && (R.odstep(l, P) < 26 || R.przed(l, P) < 0)) { S.faza = 2; S.t = 0; if (n > 1) R.pech(S, 'zlot elek', 'Cztery auta z literą L, jedno za drugim. Pierwszemu właśnie zgasł silnik.'.replace('Cztery auta', n === 4 ? 'Cztery auta' : 'Trzy auta')); else R.pech(S, 'kolega z kursu', 'Też ma dziś jazdy. Właśnie zgasł mu silnik.'); c.awar = true; }
  else if (S.faza === 2 && S.t > 2.6) { awar(false); pusc(n > 1 ? 7 : undefined); c.vm = 5.5; S.faza = 3; S.t = 0; } else if (S.faza === 3 && S.t > 3.4) { if (++S.n > 2 || c.s > c.tor.L - 28) { pusc(n > 1 ? undefined : 9); c.vm = 9; S.koniec = true; } else { c.vm = 0; c.awar = true; S.faza = 2; S.t = 0; R.mow(S.n === 1 ? 'Znowu mu zgasł. Każdy kiedyś zaczynał.' : 'I jeszcze raz. Zachowaj odstęp, on może się stoczyć.'); } }
}
/* niedzielny kierowca: wolno, a z przeciwka za każdym razem pędzi ciężarówka */
function wolny(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(4, 70)) return; R.wolne(5); S.c = R.auto('N', 'O', 66, { typ: 'hatch', kol: 0xc9b99a, vm: 0, przez: ['T'] }); S.n = 0; S.faza = 1; } const c = S.c; if (R.nr > 5) { c.vm = undefined; S.koniec = true; return; } P = R.na(5); if (!P) return; R.wolne(5, 75); if (c.wrak || !c.naPasie) { if (c.wrak) S.koniec = true; return; }
  const d = R.przed(c, P), od = R.odstep(c, P); if (S.faza === 1 && (d < 60 || P.s > 20)) { c.vm = 7.6; S.faza = 2; } if (S.faza < 2) return;
  const T = S.tir, minieta = !T || !ruch.auta.includes(T) || T.wrak || T.tor.o !== P.o || T.tor.L - T.s + T.tor.s0 < P.s - 6; if (minieta && S.n < 2 && d > 0 && od < 32 && P.s < P.o.L - 175) { S.n++; S.tir = R.auto('O', 'N', 24, { rodzaj: 'ciezarowka', v: 25, vm: 27, temper: 1.3, przez: ['G'] }); if (S.n === 1) R.pech(S, 'niedzielny kierowca', 'Jedzie 27 km/h, a wolno 90. Gdy chcesz wyprzedzać, z przeciwka pędzi ciężarówka.'); else R.mow('Droga wolna? Nie, kolejna ciężarówka. Poczekaj, aż naprawdę będzie pusto.'); }
  /* gdy już go wyprzedzasz, on nagle przyspiesza */
  const obok = P.bok < .4 && d < 14 && d > -9 && gracz.v > c.v; if (obok) { if (S.n >= 2 && minieta && !S.szyb) { S.szyb = true; R.mow('Przez całą drogę 27 km/h, a teraz przyspiesza. Oczywiście.'); } c.vm = 11.5; } else c.vm = 7.6;
}
/* auto skręca w lewo dokładnie wtedy, gdy chcesz je wyprzedzić */
function lewo(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(5, 235)) return; R.wolne(6); S.c = R.auto('O', 'E', 44, { typ: 'kombi', kol: 0x2f6f8f, vm: 0, przez: ['Q'] }); S.faza = 1; } const c = S.c; if (R.nr > 6) { if (!c.poza) c.vm = undefined; S.koniec = true; return; } P = R.na(6); if (!P || c.wrak) return; R.wolne(6, 70);
  const d = R.przed(c, P), od = R.odstep(c, P), s = c.s + c.tor.s0; if (S.faza === 1) { if (d < 48) { c.vm = 11.5; S.faza = 2; } return; }
  if (S.faza === 2) { const z = R.wolneZ.filter(q => q[0] === 'O').map(q => q[2]).find(m => m - s > drogaHam(c.v, 3.2) + 5); if (!z) { c.vm = undefined; S.koniec = true; return; } const chce = P.bok < .95 && od > 5.5 && od < 34 && d > 0 && z - s < 47; if (chce || z > 160 && z - s < 36) { S.z = z; S.chce = chce; S.faza = 3; c.kierS = -1; R.pech(S, 'skręt w lewo', chce ? 'Chcesz go wyprzedzić, a on akurat skręca w lewo. Zostań za nim.' : 'Cały czas jechał prosto, a kierunkowskaz włączył w ostatniej chwili.'); } }
  else if (S.faza === 3) { const r = S.z - 8.5 - s; if (d > -9 && od < 4.5 && P.bok < .4) { c.vm = 11.5; if (r < 3) { S.faza = 2; c.kierS = 0; } return; } c.vm = Math.max(3.4, Math.sqrt(3.4 * 3.4 + 2 * 2.6 * Math.max(0, r))); if (r <= 0) { S.faza = 4; c.staje = true; R.tor(c, [[s, 2], [s + 4, 1.6], [S.z - 1.2, -2.6], [S.z, -8], [S.z, -14.5]], 4.6, a => { a.kierS = 0; R.postaw(a); }); S.koniec = true; } }
}
/* ciężarówka wyjeżdża z pola prosto przed maskę */
function zPola(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(A.i - 1, 60)) return; R.wolne(A.i); const c = S.c = R.auto('E', 'Q', 98, { rodzaj: 'ciezarowka', przez: ['U'] }); c.poza = true; c.k = kat(odcinekMiedzy('E', 'Q').o.os.at(98).k - Math.PI / 2); R.poloz(c, 98, 15, 0); c.recznie = () => { c.v = 0; }; S.faza = 1; } const c = S.c; if (R.nr > A.i) { c.scenka = false; S.koniec = true; return; } if (c.wrak || S.faza !== 1) return; R.wolne(A.i, 70);
  const d = 90 - gracz.dl / 2 - R.s + (R.nr === A.i - 1 ? R.odc(A.i - 1).o.L : 0); if (d < Math.max(34, R.stop(2.4) + 9)) { S.faza = 2; if (d < R.stop(4)) { R.pech(S, 'wyjazd z pola', 'Kierowca ciężarówki tym razem Cię przepuścił. Aż dziwne.'); S.koniec = true; return; } c.kierS = -1; R.tor(c, [[98, 15], [98, 10.5], [98.8, 7], [102.5, 3.6], [109, 2.2], [116, 2]], 5, a => { a.off = a.offC = 0; a.kierS = 0; a.vm = 6.4; a.zaplanuj2 = 0; }); dzwiek.klaks(30); R.pech(S, 'wyjazd z pola', 'Nikogo za Tobą nie ma, ale ciężarówka musiała wyjechać właśnie teraz.'); }
}
/* auta krążą po rondzie, bo nikt nie zna zjazdu */
function rondo(S, dt, P, R, A) {
  if (R.nr > A.i) { S.auta && S.auta.forEach(c => { c.krazy = false; }); S.koniec = true; return; } const w = wezly.R; if (S.faza === 0) { if (!R.minal(A.i, 70)) return; for (const p of ruch.auta.slice()) if (!p.scenka && Math.hypot(p.x - w.x, p.z - w.z) < 60 && Math.hypot(p.x - gracz.x, p.z - gracz.z) > 45) usun(p); const a = A.z.map(b => { const { o } = odcinekMiedzy('R', b), we = ramieOd(w, o); return { we, b }; }); S.auta = a.map(({ we, b }, i) => { const wy = w.ramiona.filter(r => r !== we && r.o !== R.odc(A.i).o), t = wy.map(r => lacznik(w, we, r)).sort((x, y) => y.luk - x.luk)[0], c = R.auto(b, 'R', 60, { typ: i ? 'suv' : 'hatch', kol: i ? 0x3c4a3e : 0xd8912b }); c.tor = t; c.plan = null; c.s = t.wejscie + 2; c.v = 5.5; c.wjazd = ++ruch.licznik; c.krazy = c.kolo = true; c.polozenie(0); return c; }); indeksuj(); S.faza = 1; S.st = 0; }
  for (const c of S.auta) if (c.krazy && !c.wrak && c.tor.we && c.tor.wyjscie - c.s < 7) { const p = c.tor.at(c.s); let naj = null; for (const we of w.ramiona) for (const wy of w.ramiona) { if (we === wy || !wolnoJechac(wy.o, wy.zw)) continue; const t = lacznik(w, we, wy); for (let s = t.wejscie + 1; s < t.wyjscie - 8; s += .5) { const q = t.at(s), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < .5 && (!naj || t.wyjscie - s > naj.z + 4)) naj = { t, s, z: t.wyjscie - s }; } } if (naj) { c.tor = naj.t; c.s = naj.s; } }
  P = R.na(A.i); if (P && P.d < 16) { S.st += dt; if (S.st > .5) R.pech(S, 'rondo', 'Krążą w kółko, bo nikt nie wie, który to był zjazd. Pierwszeństwo mają oni.'); if (S.st > 9 && S.faza === 1) { S.faza = 2; S.auta[0].krazy = false; } if (S.st > 12 && S.faza === 2) { S.faza = 3; S.auta[1].krazy = false; R.mow('Znaleźli zjazd. Teraz Ty.'); } }
}
/* ktoś zajmuje miejsce tuż przed metą */
function meta(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(A.i - 1, 110)) return; R.wolne(A.i); S.c = R.auto(...R.trasa[A.i].slice().reverse(), 24, { typ: 'sedan', kol: 0x23262a, vm: 0 }); S.faza = 1; } P = R.na(A.i); const c = S.c; if (!P || c.wrak || S.faza !== 1) return; R.wolne(A.i, 45); const L = P.o.L, m = L - A.m[0]; c.vm = 0; if (A.m[0] - P.s > 58) return;
  S.faza = 2; if (A.m[0] - P.s < 30) { S.koniec = true; return; } const s = c.s + c.tor.s0; c.staje = true; c.v = 9; c.kierS = -1; R.tor(c, [[m - 34, 2], [m - 20, 1.7], [m - 11, -1.2], [m - 5, -3.5], [m + 1, -4.15], [m + 3, -4.15]], 11, a => { a.kierS = 0; a.awar = true; R.postaw(a); });
  R.pech(S, 'zajęte miejsce', 'Czarny sedan staje na Twojej mecie, i to pod prąd. Zatrzymaj się kawałek dalej.'); gra.cele = [[...R.trasa[A.i], A.m[1]]]; gra.celNr = 0; nastepnyCel(); dzwiek.klaks(20); S.koniec = true;
}

/* ---------- światła ---------- */
/* zielone, dopóki jadą inni; dla gracza od razu czerwone, bez żółtego. Zawsze zostaje droga na spokojne zatrzymanie.
   pom = przed graczem jadą dwa auta, które jeszcze zdążą */
function pechSwiatlo(S, dt, P, R, A) {
  const i = A.i, { o, zw } = R.odc(i), w = wezelKonca(o, zw), g = ramieOd(w, o).grupa, tu = R.na(i), pom = A.pom; if (R.nr > i) { w.wymus = null; S.koniec = true; return; }
  if (S.faza === 0) { if (!R.minal(i - 1, pom ? 92 : 120)) return; if (pom) { R.wolne(i); S.auta = pom.m.map((s, n) => R.auto(...R.trasa[i], s, { typ: n ? 'suv' : 'hatch', kol: n ? 0xa31f24 : 0x1d4e89, przez: pom.przez })); R.swiatla(w, g, 'czerwone', 'zielone'); } else R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 1; }
  if (!tu) return;
  if (S.faza === 1) { if (pom && w.wymus[1 - g] === 'zielone') { R.swiatla(w, g, 'czerwonezolte', 'czerwone'); S.t = 0; return; } if (pom && S.t < 1) return; R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 2; }
  if (S.faza === 2) { const t = tu.o, l = ruch.naTorze.get(pas(t, tu.zw).id) || [], z = l.some(q => q.s + q.tor.s0 > tu.s && !q.poza); if (z || tu.d > Math.max(8, R.stop(2.9))) return; w.skok = { t: gra.czas, d: tu.d, v: Math.abs(gracz.v) }; R.swiatla(w, g, 'czerwone', 'czerwone'); S.faza = 3; S.t = 0; if (A.fala) R.pech(S, 'czerwona fala', 'Miała być zielona fala. Tutaj też czerwone dokładnie dla Ciebie.'); else R.pech(S, 'czerwone tylko dla Ciebie', (pom ? 'Wszyscy przed Tobą zdążyli. ' : '') + 'Dla Ciebie światło zmienia się od razu na czerwone, bez żółtego.'); }
  else if (S.faza === 3) { if (S.t > 2.5) R.swiatla(w, g, 'czerwone', 'zielone'); if (S.t > (pom ? 11 : 9)) { R.swiatla(w, g, 'czerwone', 'zolte'); S.faza = 4; S.t = 0; } }
  else if (S.faza === 4) { if (S.t > 2) R.swiatla(w, g, 'czerwone', 'czerwone'); if (S.t > 3.6) { R.swiatla(w, g, 'czerwonezolte', 'czerwone'); S.faza = 5; S.t = 0; } }
  else if (S.faza === 5 && S.t > 1) { R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 6; dzwiek.klaks(6); R.mow(pom ? 'Zielone świeci od dziesiątej części sekundy, a ktoś z tyłu już trąbi.' : 'Zielone. I znowu ktoś trąbi, zanim zdążysz ruszyć.'); }
}

/* ---------- ptaki: matka prowadzi, reszta idzie gęsiego ---------- */
class Stado {
  constructor(R, i, m, typy) {
    const { o, zw } = R.odc(i); Object.assign(this, { R, i, o, zw, m, pol: o.u.pol, idzie: false, stop: 0, czas: 0, l: [] }); let b = this.pol + .7;
    typy.forEach((t, n) => { const mala = t === 'kaczatko', ges = t === 'ges'; if (n) b += (mala ? .4 : ges ? .95 : .68) + (typy[n - 1] === 'ges' ? .3 : typy[n - 1] === 'kaczatko' ? 0 : .16); const k = { G: zrobPtaka(t), typ: t, b, i: n, v: 0, dl: mala ? .3 : ges ? .95 : .62, sz: mala ? .25 : ges ? .55 : .42, tempo: ges ? .95 : .85, los: Math.random() * 6 }; this.l.push(k); R.kaczki.push(k); });
    let kon = -this.pol - .8; for (let n = typy.length - 1; n >= 0; n--) { this.l[n].kon = kon; kon -= typy[n] === 'ges' ? 1.1 : .62; } R.stada.push(this); this.krok(0);
  }
  /* poza jezdnią stado ustawia się wzdłuż pobocza, żeby nie wchodzić w płoty */
  gdzie(k) { const g = this.pol + 1.5, w = Math.sin(k.b * 1.4 + k.los) * .07, e = Math.max(0, Math.abs(k.b) - g); return punktDrogi(this.o, this.zw, this.m + w + e, kl(k.b, -g, g)); }
  krok(dt) {
    this.czas += dt; if (this.stop > 0) this.stop -= dt; const cicho = 1e9;
    this.l.forEach((k, n) => {
      if (!k.lot) { const p = this.l.slice(0, n).reverse().find(q => !q.lot); k.v = this.idzie && k.b > k.kon && !(this.stop > 0 && n === 0) ? k.tempo : 0; if (p && k.b - p.b < (k.dl + p.dl) / 2 + .1) k.v = 0; k.b -= k.v * dt; }
      const x = k.x, z = k.z, q = this.gdzie(k), r = k.k; k.x = q.x; k.z = q.z; const dx = q.x - x, dz = q.z - z, cel = k.v && Math.hypot(dx, dz) > 1e-5 ? Math.atan2(dz, dx) : kat(punktDrogi(this.o, this.zw, this.m, 0).k - Math.PI / 2); k.k = r === undefined ? cel : kat(r + kat(cel - r) * Math.min(1, dt * 6));
      if (!k.lot && Math.abs(gracz.v) > 1.2 && wProstokacie(gracz, k.x, k.z, .3)) { this.l.forEach(q => { if (!q.lot && Math.hypot(q.x - gracz.x, q.z - gracz.z) < 7) q.lot = .01 + Math.random() * .1; }); dzwiek.ptak(k.typ, 2); if (!this.bl) { this.bl = true; sedzia.blad('kaczki'); this.R.mow('Ptaki odleciały. Są obrażone, ale całe.'); } }
      /* auto stoi im na drodze: ptak przefruwa nad nim, zamiast wejść do środka */ if (!k.lot && !gracz.duch && wProstokacie(gracz, k.x, k.z, .15)) { k.lot = .01; dzwiek.ptak(k.typ, 1); }
      if (k.lot) k.lot += dt; const l = k.lot || 0, lk = k.k + (k.los - 3) * .25, y = (Math.abs(k.b) > this.pol && this.o.u.chodnik ? .14 : .01) + (l ? l * l * 1.5 + l * 1.4 : 0); k.G.position.set(k.x + l * 3.4 * Math.cos(lk), y, k.z + l * 3.4 * Math.sin(lk)); k.G.rotation.y = -(l ? lk : k.k); k.G.visible = !(l > 6) && Math.hypot(k.x - gracz.x, k.z - gracz.z) < 190; if (k.G.visible) krokPtaka(k.G, dt, k.v, l);
    });
    if (this.idzie && !(this.czas < (this.kwa || 0)) && Math.hypot(this.l[0].x - gracz.x, this.l[0].z - gracz.z) < 45) { this.kwa = this.czas + losuj(.9, 2.6); dzwiek.ptak(losEl(this.l).typ, 1); }
  }
  naDrodze() { return this.idzie ? this.l.filter(k => !k.lot && Math.abs(k.b) < this.pol + .3) : []; }
  koniec() { return this.l.every(k => k.lot || k.b < -this.pol - .3); }
  usun() { this.l.forEach(k => { scena.remove(k.G); }); this.R.kaczki = this.R.kaczki.filter(k => !this.l.includes(k)); this.R.stada = this.R.stada.filter(q => q !== this); }
}
/* A.typy = kolejność ptaków, A.liczy = matka staje na środku i liczy dzieci, A.klakson = gęsi stoją, dopóki nie zatrąbisz */
function stado(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(A.i - 1, 60)) return; S.s = new Stado(R, A.i, A.m, A.typy); S.faza = 1; } const s = S.s; if (R.nr > A.i + 1 || R.nr === A.i + 1 && R.s > 90) { s.usun(); S.koniec = true; return; } P = R.na(A.i);
  if (S.faza === 1 && P && A.m - P.s - gracz.dl / 2 < Math.max(24, R.stop(2.4) + 3)) { S.faza = 2; s.idzie = true; R.pech(S, A.tyt, A.txt); }
  if (S.faza !== 2 || S.st) { if (S.st === 1) { S.kl = (S.kl || 0) + dt; const trabi = A.klakson && gracz.klakson && P && A.m - P.s < 45; if (trabi || S.kl > (A.klakson ? 15 : A.stoi || 2.6)) { s.stop = 0; S.st = 2; if (A.klakson) { dzwiek.ptak('ges', 4); R.mow(trabi ? 'Odtrąbiły Ci i poszły. Tu, poza miastem, klakson jest dozwolony.' : 'Znudziły się i poszły same.'); } } } return; }
  if ((A.liczy || A.klakson || A.stoi) && s.l[0].b < .3) { S.st = 1; s.stop = 1e9; R.mow(A.klakson ? 'Stanęły na środku i patrzą na Ciebie. Zatrąb: poza miastem wolno.' : A.stoi ? 'Stanęły na środku. W mieście nie trąb, tylko spokojnie poczekaj.' : 'Mama kaczka liczy dzieci. Od początku.'); }
}

/* ---------- tłum: długi rząd ludzi, który wchodzi na przejście akurat przed graczem ---------- */
/* wypożycza pieszych, którzy są daleko i nikomu nie znikną z oczu */
/* najpierw zwykli przechodnie, a ludzie z przystanku dopiero, gdy innych brakuje */
function wezPieszych(n, x, z) { return ruch.piesi.filter(p => !p.rez && !p.upadek && !(Math.hypot(p.x - gracz.x, p.z - gracz.z) < 45) || !p.rez && Math.hypot(p.x - x, p.z - z) < 24).sort((a, b) => (a.stan === 'przystanek') - (b.stan === 'przystanek')).slice(0, n); }
function oddajPieszego(p) { if (p.zebra) p.zebra.osoby.delete(p); p.zebra = null; p.wlasny = null; p.tlum = null; p.rez = false; p.kolejka = null; p.kol = 0; p.str0 = 1; if (!p.upadek) { p.stan = 'idzie'; p.od = kl(Math.abs(p.bok) - p.o.u.pol, .8, 2.4); p.str = p.bok < 0 ? -1 : 1; } }
/* czy jadące auto trafiłoby w to miejsce */
const autoNa = (x, z) => { for (const p of [gracz, ...ruch.auta]) if (Math.abs(p.v) > .4 && Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9 && wProstokacie(p, x, z, .5)) return true; return false; };
class Tlum {
  /* z = przejście, strony = z ilu stron idą, fale = ile razy zaczynają od nowa, kto = wiek osób */
  constructor(z, zw, n, strony, fale, kto, tempo) {
    this.z = z; this.o = z.o; this.fala = 0; this.t = 0; this.kto = kto; this.dir = -zw; const pol = this.o.u.pol, L = wezPieszych(n, z.x, z.z), rz = strony > 1 ? 2 : 4; this.l = L; const na = Math.ceil(L.length / strony / fale);
    /* zwykli przechodnie ustępują miejsca */
    for (const p of ruch.piesi) if (!p.rez && !L.includes(p) && p.o === this.o && Math.abs(p.s - z.s) < 26) p.wylosuj();
    L.forEach((p, i) => { const str = i % strony ? -zw : zw, nr = Math.floor(i / strony), f = Math.floor(nr / na), q = nr % rz, r = Math.floor(nr / rz); przystanki.zajmij(p); Object.assign(p, { zebra: null, o: this.o, rez: true, tlum: this, jest: true, upadek: null, stan: 'idzie', strach: 0, str0: str, fala: f, rzad: r, kol: q, tempo: tempo * (1 + (q - 1) * .01), v: 0, b0: pol + .5 + q * .62 + Math.random() * .08, lin: z.s + this.dir * ((strony > 1 ? (str === zw ? 1.25 : -.15) : 1.35) - q * .74 + (Math.random() - .5) * .16), odst: undefined, k: undefined, ob: null, px: undefined, nx: undefined }); delete p.odst; p.u = p.b0 - pol - .42 - r * .84 - f * .5; p.ub = false; p.wlasny = dt => this.osoba(p, dt); });
    this.kolejki = {}; for (const p of L) (this.kolejki[p.str0 + '|' + p.kol] ||= []).push(p); for (const k in this.kolejki) this.kolejki[k].sort((a, b) => a.rzad - b.rzad); for (const p of L) this.miejsce(p);
  }
  /* u = droga od zakrętu na przejście: ujemna to kolejka na chodniku, potem jezdnia, potem chodnik po drugiej stronie */
  miejsce(p) {
    const pol = this.o.u.pol, W = 2 * pol + .9 + p.b0 - pol; if (p.u < 0) { p.s = p.lin - this.dir * p.u; p.bok = p.str0 * p.b0; p.kk = this.dir > 0 ? Math.PI : 0; } else if (p.u < W + (this.l.length && this.dwie() ? 1.5 : .2) + p.kol * .45) { p.s = p.lin; p.bok = p.str0 * (p.b0 - p.u); p.kk = -p.str0 * Math.PI / 2; } else { const e = p.u - (W + (this.dwie() ? 1.5 : .2) + p.kol * .45); p.s = p.lin + this.dir * e; p.kk = this.dir > 0 ? 0 : Math.PI; p.daleko = e; }
    const q = p.miejsce(p.bok); p.x = q.x; p.z = q.z;
  }
  dwie() { return this._d === undefined ? (this._d = this.l.some(p => p.str0 !== this.l[0].str0)) : this._d; }
  osoba(p, dt) {
    if (p.upadek) { oddajPieszego(p); return; } const pol = this.o.u.pol, kr = p.b0 - pol - .4, K = this.kolejki[p.str0 + '|' + p.kol], n = K.indexOf(p), l = K[n - 1]; let v = this.fala && (p.rzad > 0 ? this.t > p.rzad * .08 : 1) ? p.tempo : 0;
    if (this.fala <= p.fala && p.u + v * dt > kr && p.u <= kr + .05) v = 0; if (l && l.tlum === this && l.u - p.u < .74) v = Math.min(v, l.v * .9); const naJ = Math.abs(p.bok) < pol + .3 && p.u > 0;
    if (v && p.u > kr - .6 && p.bok * p.str0 > -pol) { const q = p.miejsce(p.bok - p.str0 * 1.4); if (autoNa(q.x, q.z)) v = 0; } p.u += v * dt; this.miejsce(p); p.v = v;
    const st = naJ ? 'przechodzi' : this.widzi && p.u <= kr + .05 && p.u > kr - .8 ? 'czeka' : 'idzie'; if (st !== p.stan) { p.stan = st; p.czas = 0; p.dok = -p.str0; if (st === 'idzie') { this.z.osoby.delete(p); p.zebra = null; } else { p.zebra = this.z; this.z.osoby.add(p); } } p.czas += dt;
    const k = this.o.os.at(p.s).k + p.kk; p.k = p.k === undefined ? k : kat(p.k + kat(k - p.k) * Math.min(1, dt * 6)); p.faza += v * dt * 4.1; postawPieszego(p, v, .14); if (p.daleko > 9 + p.kol) oddajPieszego(p);
  }
  krok(dt) { this.t += dt; const p = this.l.find(q => !q.ub); if (p) { p.ub = true; const w = this.kto && this.kto(p, this.l.indexOf(p), this.l.length); if (w) ubierz(p.i, { wiek: w }); } }
  przeszli(f) { const pol = this.o.u.pol; return this.l.every(p => p.fala >= f || p.tlum !== this || p.bok * p.str0 < -pol - .2); }
  rusz() { this.fala++; this.t = 0; }
  koniec() { this.l.forEach(p => { if (p.tlum === this) oddajPieszego(p); }); }
}
const KTO = { dzieci: (p, i, n) => (i < 2 || i > n - 3 || i % 9 === 4 ? 'dorosly' : 'dziecko'), seniorzy: () => 'senior' };
/* A: i = odcinek (przejście na jego końcu), n = ile osób, strony, fale, kto, tempo, kaczki = kto idzie za ludźmi */
function tlum(S, dt, P, R, A) {
  const { o, zw } = R.odc(A.i), z = ramieOd(wezelKonca(o, zw), o).z, zs = zw > 0 ? z.s : o.L - z.s, fale = A.fale || 1; if (S.faza === 0) { if (!R.minal(A.i - 1, 50)) return; S.T = new Tlum(z, zw, A.n, A.strony || 1, fale, KTO[A.kto], A.tempo || 1.3); if (A.kaczki) S.s = new Stado(R, A.i, zs + 1.7, A.kaczki); S.faza = 1; }
  const T = S.T; T.krok(dt); if (R.nr > A.i + 1 || R.nr === A.i + 1 && R.s > 70) { T.koniec(); if (S.s) S.s.usun(); S.koniec = true; return; } P = R.na(A.i); const d = P ? zs - P.s - gracz.dl / 2 - 2 : 99; T.widzi = d < 45 && d > -4;
  if (S.faza === 1 && d < Math.max(18, R.stop(2.4) + 3)) { S.faza = 2; T.rusz(); R.pech(S, A.tyt, A.txt); }
  else if (S.faza === 2 && T.przeszli(T.fala)) { S.w = (S.w || 0) + dt; if (S.w < 1.5 || P && d < R.stop(3) && Math.abs(gracz.v) > 1.5 && d > 0) return; S.w = 0; if (T.fala < fale) { T.rusz(); R.mow('Myślisz, że to koniec? Idzie druga połowa.'); } else if (S.s && !S.s.idzie) { S.s.idzie = true; R.mow('Ludzie przeszli. Teraz kaczki, bo one też mają tu przejście.'); S.faza = 3; } else S.faza = 3; }
}

/* ---------- piłka, a za piłką dziecko ---------- */
function zrobPilke() { const G = new THREE.Group(), c = [0xd8342c, 0xf4f1e8, 0x2458a8, 0xf4f1e8, 0xe8b52c, 0xf4f1e8]; c.forEach((k, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 6, 14, i / 6 * TAU, TAU / 6), new THREE.MeshStandardMaterial({ color: kolLin(k), roughness: .45, envMapIntensity: .5 })); m.castShadow = true; G.add(m); }); scena.add(G); return G; }
function pilka(S, dt, P, R, A) {
  const { o, zw } = R.odc(A.i), pol = o.u.pol; if (S.faza === 0) { if (!R.minal(A.i - 1, 50)) return; const q = punktDrogi(o, zw, A.m, 0), p = wezPieszych(1, q.x, q.z)[0]; if (!p) { S.koniec = true; return; } przystanki.zajmij(p); ubierz(p.i, { wiek: 'dziecko' }); Object.assign(p, { o, s: zw > 0 ? A.m : o.L - A.m, bok: zw * (pol + 2), rez: true, jest: true, zebra: null, stan: 'idzie', upadek: null, strach: 0, v: 0, k: undefined, dok: -zw }); S.p = p; S.b = pol + 1.4; S.vb = 0; S.G = R.pilka = zrobPilke(); S.y = 0; S.vy = 0; S.o = 0; S.faza = 1;
    p.wlasny = d => { if (p.upadek) { oddajPieszego(p); return; } const b = p.bok * zw; let v = S.biegnie ? 2.5 : 0; if (v && b < pol + .6 && b > -pol) { const e = p.miejsce(p.bok - zw * 1.6); if (autoNa(e.x, e.z)) v = 0; } if (b <= S.b + .34 && S.b < -pol) { v = 0; S.ma = true; } p.v = v; p.bok -= zw * v * d; const e = p.miejsce(p.bok); p.x = e.x; p.z = e.z; const k = o.os.at(p.s).k - zw * Math.PI / 2; p.k = p.k === undefined ? k : p.k; p.stan = S.biegnie && Math.abs(p.bok) < pol + .2 ? 'przechodzi' : 'idzie'; p.faza += v * d * 3.6; postawPieszego(p, v, .14); if (S.ma) { oddajPieszego(p); p.kier = -zw; } }; }
  const p = S.p; if (R.nr > A.i) { if (p.rez) oddajPieszego(p); scena.remove(S.G); R.pilka = null; S.koniec = true; return; } P = R.na(A.i); const d = P ? A.m - P.s - gracz.dl / 2 : 99;
  if (S.faza === 1 && P && d < Math.max(22, R.stop(2.4) + 6)) { if (d < R.stop(4)) { S.koniec = true; return; } S.faza = 2; S.t = 0; S.vb = 5.2; S.vy = 2.6; R.pech(S, 'piłka na jezdni', 'Za piłką zawsze biegnie dziecko. Hamuj od razu, zanim je zobaczysz.'); }
  if (S.faza === 2) { if (S.t > .75) S.biegnie = true; S.vb = Math.max(S.b > -pol - 1 ? 1.6 : 0, S.vb - dt * 1.5); S.b -= S.vb * dt; S.o += S.vb * dt / .13; S.vy -= 9.81 * dt; S.y += S.vy * dt; if (S.y < 0) { S.y = 0; S.vy = S.vy < -.9 ? -S.vy * .62 : 0; } if (S.ma) { S.faza = 3; R.mow('Dziecko ma piłkę i jest na chodniku. Możesz jechać.'); } }
  if (S.faza < 4) { const q = punktDrogi(o, zw, A.m, S.b), k = q.k; S.G.position.set(q.x, S.y + .13 + (Math.abs(S.b) > pol ? .14 : .01), q.z); S.G.rotation.set(0, -k, 0); S.G.rotateX(-S.o); }
}

/* ---------- auto rusza spod krawężnika bez patrzenia w lusterko ---------- */
function rusza(S, dt, P, R, A) {
  const { o, zw } = R.odc(A.i), pol = o.u.pol; if (S.faza === 0) { if (!R.minal(A.i - 1, 40)) return; R.wolne(A.i, 40); const c = S.c = R.auto(...R.trasa[A.i], A.m, { typ: 'suv', kol: 0x6b2f3a, przez: A.przez }); c.poza = true; R.poloz(c, A.m, pol - .95, 0); c.recznie = () => { c.v = 0; }; S.faza = 1; } const c = S.c; if (R.nr > A.i) { c.scenka = false; S.koniec = true; return; } if (c.wrak || S.faza !== 1) return; P = R.na(A.i); if (!P) return; const d = A.m - c.dl / 2 - P.s - gracz.dl / 2;
  if (d < Math.max(24, R.stop(2.4) + 7)) { S.faza = 2; if (d < R.stop(4)) { R.pech(S, 'włączanie się do ruchu', 'Tym razem kierowca spojrzał w lusterko. Cud.'); S.koniec = true; return; } R.tor(c, [[A.m, pol - .95], [A.m + 3, pol - 1.15], [A.m + 8, o.u.pas + .25], [A.m + 14, o.u.pas], [A.m + 20, o.u.pas]], 5, a => { a.off = a.offC = 0; a.vm = 7; a.zaplanuj2 = 0; }); R.pech(S, 'włączanie się do ruchu', 'Stał przy krawężniku godzinę. Rusza teraz, bez kierunkowskazu i bez patrzenia.'); S.koniec = true; }
}
/* ---------- pługosolarka w środku lata ---------- */
function plug(S, dt, P, R, A) {
  if (S.faza === 0) { if (!R.minal(A.i - 1, 60)) return; R.wolne(A.i); S.c = R.auto(...R.trasa[A.i], A.m, { rodzaj: 'plug', vm: 0, przez: A.przez }); S.faza = 1; } const c = S.c; if (R.nr > A.i || c.wrak) { c.vm = undefined; S.koniec = true; return; } P = R.na(A.i); if (!P || S.faza !== 1) return; R.wolne(A.i, 80);
  if (R.odstep(c, P) < 45) { c.vm = 7.5; S.faza = 2; R.pech(S, 'pług śnieżny', pogoda.rodzaj === 'snieg' ? 'Jedzie 27 km/h i sypie solą na Ciebie. Trzymaj się z tyłu.' : 'Śniegu nie ma, ale pług jedzie na wszelki wypadek. Wolno i całą szerokością.'); }
}
/* ---------- karetka w najgorszym momencie ---------- */
function karetka(S, dt, P, R, A) {
  const K = ruch.karetka; if (R.nr > A.i) { if (!K) { S.koniec = true; return; } const a = (K.x - gracz.x) * Math.cos(gracz.k) + (K.z - gracz.z) * Math.sin(gracz.k); if (a > 6) S.koniec = true; else if (R.nr > A.i + 1 && a < -12) { usun(K); S.koniec = true; } return; } P = R.na(A.i); if (!P || P.s < A.m) return; if (S.faza === 0) { if (!ruch.karetka) wezwijKaretke(); if (ruch.karetka) { S.faza = 1; ruch.karCzas = 1e9; R.pech(S, 'karetka', 'Syrena za Tobą. Zjedź do prawej krawędzi, zwolnij i zrób korytarz.'); } } else if (S.faza === 1 && !ruch.karetka) { S.koniec = true; }
}

/* ---------- poziomy ---------- */
const RODZINA = ['kaczka', ...Array(6).fill('kaczatko')];
/* ---------- czołg: stoi na końcu ulicy, a potem rusza. A.gdzie = na których odcinkach może się pojawić ---------- */
function czolgScena(S, dt, P, R, A) {
  if (S.i === undefined) S.i = losEl(A.gdzie); const ost = PECH_POZIOMY[5].trasa.length - 1; if (S.faza < 2 && S.i !== ost && R.na(ost)) { S.i = ost; S.faza = 0; } /* kto ominął czołg, spotka go na ostatniej ulicy */ const i = S.i, { o, zw } = R.odc(i); if (S.faza === 0) { if (!R.minal(i - 1, 30) && !(i === ost && R.na(i))) return; R.wolne(i, 40); czolg.stoj(o, zw, o.L - 30, .6); S.faza = 1; S.w = 0; } P = R.na(i);
  if (S.faza === 1 && P) { S.w += dt; if (P.s > 34 && (czolg.s - P.s < 108 || S.w > 16)) { S.faza = 2; czolg.rusz(); R.pech(S, 'czołg', 'Jedzie prosto na Ciebie. Możesz uciekać, ale on jest szybszy.'); dzwiek.powiedz('Uwaga, czołg!'); } } czolg.krok(dt, P);
}
const PECH_POZIOMY = {
  1: { trasa: [['W', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'G'], ['G', 'N'], ['N', 'O'], ['O', 'E'], ['E', 'Q'], ['Q', 'P'], ['P', 'R'], ['R', 'S']], pusto: [4, 5, 6, 7, 9, 10], zjazdy: 1, start(R) { R.bmw = R.auto('W', 'A', 26, { typ: 'sedan', kol: 0x23262a, przez: ['B', 'M'] }); },
    sceny: [[rogatki], [zajezdza], [pechSwiatlo, { i: 1, pom: { m: [131, 139], przez: ['M'] } }], [kurier, { i: 2, m: 84, przez: ['D'] }], [pechSwiatlo, { i: 2, fala: 1 }], [pieszy, { i: 3 }], [elka, { i: 4, m: 52, przez: ['L'] }], [wolny], [lewo], [zPola, { i: 7 }], [stado, { i: 8, m: 78, typy: RODZINA, liczy: 1, tyt: 'kacza rodzina', txt: 'Mama i sześć kaczątek. Przechodzą powoli i dokładnie przed Tobą.' }], [rondo, { i: 9, z: ['C', 'S'] }], [meta, { i: 10, m: [102, 138] }]] },
  2: { trasa: [['A', 'H'], ['H', 'J'], ['J', 'G'], ['G', 'T'], ['T', 'D'], ['D', 'C'], ['C', 'R'], ['R', 'M'], ['M', 'K']], pusto: [3, 6, 7, 8],
    sceny: [[tlum, { i: 0, n: 36, tyt: 'koniec koncertu', txt: 'Cały koncert wychodzi jednym rzędem i to właśnie przed Tobą. Stań i przepuść wszystkich.' }], [pilka, { i: 1, m: 96 }], [tlum, { i: 2, n: 26, kto: 'dzieci', tempo: 1.15, tyt: 'szkolna wycieczka', txt: 'Idą parami i trzymają się za ręce. Pani jeszcze raz liczy, czy są wszyscy.' }], [stado, { i: 3, m: 86, typy: [...RODZINA, 'kaczatko', 'kaczor'], liczy: 1, tyt: 'kacza rodzina', txt: 'Mama, siedem kaczątek i tata na końcu. Nigdzie im się nie spieszy.' }], [tlum, { i: 4, n: 14, kto: 'seniorzy', tempo: .85, tyt: 'klub seniora', txt: 'Czternaście osób i ani jednej minuty pośpiechu. Mają pierwszeństwo.' }], [pechSwiatlo, { i: 5 }], [rondo, { i: 6, z: ['P', 'S'] }], [tlum, { i: 7, n: 44, strony: 2, fale: 2, kaczki: RODZINA, tyt: 'tłum z obu stron', txt: 'Czterdzieści osób z lewej i z prawej. Czekaj, aż przejdzie ostatnia.' }], [stado, { i: 8, m: 62, typy: Array(5).fill('ges'), stoi: 7, tyt: 'gęsi', txt: 'Pięć gęsi. One się nie boją aut, to auta boją się ich.' }]] },
  3: { trasa: [['L', 'H'], ['H', 'J'], ['J', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'Q'], ['Q', 'P'], ['P', 'R'], ['R', 'S']], pusto: [1, 6, 8, 9], zjazdy: 1,
    sceny: [[rusza, { i: 0, m: 100, przez: ['A'] }], [elka, { i: 1, m: 92, n: 4, przez: ['G'] }], [pechSwiatlo, { i: 2 }], [kurier, { i: 3, m: 84, przez: ['G'] }], [pechSwiatlo, { i: 3, fala: 1 }], [karetka, { i: 4, m: 90 }], [tlum, { i: 5, n: 40, strony: 2, tyt: 'koniec zmiany w fabryce', txt: 'Czterdzieści osób chce zdążyć na ten sam autobus. Idą z obu stron.' }], [zPola, { i: 6 }], [tlum, { i: 7, n: 28, kto: 'dzieci', tempo: 1.1, tyt: 'dwie klasy naraz', txt: 'Cała szkoła idzie do kina i wybrała to przejście. Poczekaj na ostatnią parę.' }], [rondo, { i: 8, z: ['C', 'S'] }], [meta, { i: 9, m: [102, 138] }]] },
  4: { trasa: [['O', 'T'], ['T', 'G'], ['G', 'N'], ['N', 'L'], ['L', 'H'], ['H', 'A'], ['A', 'K'], ['K', 'M'], ['M', 'B'], ['B', 'C'], ['C', 'R'], ['R', 'S']], pusto: [1, 2, 3, 6, 10, 11],
    sceny: [[pilka, { i: 0, m: 98 }], [tlum, { i: 1, n: 44, strony: 2, fale: 2, kaczki: ['kaczor', ...RODZINA], tyt: 'mecz się skończył', txt: 'Kibice obu drużyn przechodzą naraz, w deszczu i po ciemku. Stań i czekaj.' }], [stado, { i: 2, m: 86, typy: [...RODZINA, 'kaczka', 'kaczatko', 'kaczatko', 'kaczatko', 'kaczor', 'kaczor'], liczy: 1, tyt: 'kacza parada', txt: 'Trzynaście kaczek w jednym rzędzie. Prawie ich nie widać, więc jedź uważnie.' }], [stado, { i: 3, m: 140, typy: Array(6).fill('ges'), klakson: 1, tyt: 'gęsi w lesie', txt: 'Sześć gęsi na środku ciemnej drogi. Zwolnij i stań przed nimi.' }], [plug, { i: 3, m: 300, przez: ['W'] }], [rusza, { i: 4, m: 100, przez: ['J'] }], [tlum, { i: 5, n: 30, kto: 'dzieci', tempo: 1.1, tyt: 'nocna wycieczka', txt: 'Trzydzieści osób idzie parami z latarkami, ale bez baterii. Przepuść wszystkich.' }], [elka, { i: 6, m: 78, n: 3, przez: ['S'] }], [pieszy, { i: 7 }], [pilka, { i: 8, m: 96 }], [pechSwiatlo, { i: 8 }], [kurier, { i: 9, m: 84, przez: ['D'] }], [pechSwiatlo, { i: 9, fala: 1 }], [stado, { i: 10, m: 84, typy: ['kaczor', 'kaczka', 'kaczka', 'ges', 'ges'], liczy: 0, tyt: 'ptasi patrol', txt: 'Trzy kaczki, a za nimi dwie gęsi jako ochrona.' }], [rondo, { i: 10, z: ['P', 'M'] }], [meta, { i: 11, m: [102, 138] }]] },
  5: { trasa: [['S', 'R'], ['R', 'M'], ['M', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'O'], ['O', 'N'], ['N', 'G'], ['G', 'C']], pusto: [2, 5, 6, 7, 8, 9],
    sceny: [[rusza, { i: 0, m: 100, przez: ['M'] }], [elka, { i: 2, m: 110, n: 3, przez: ['A'] }], [pechSwiatlo, { i: 3 }], [tlum, { i: 4, n: 40, strony: 2, tyt: 'wszyscy naraz', txt: 'Czterdzieści osób idzie zobaczyć czołg. Tak, dobrze czytasz.' }], [stado, { i: 5, m: 92, typy: [...RODZINA, 'ges', 'ges'], liczy: 1, tyt: 'uciekające kaczki', txt: 'Kaczki i gęsi idą w drugą stronę niż Ty. One już coś wiedzą.' }], [czolgScena, { gdzie: [6, 7, 8] }]] }
};
