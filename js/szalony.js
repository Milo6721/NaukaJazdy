/* ============================================================
   CRAZY LEKCJA — ten sam świat i te same przepisy, ale wszystko
   ustawione przeciwko kierowcy. Reżyser pilnuje trzynastu scenek:
   każda jest wredna, ale da się ją przejechać zgodnie z przepisami.
   ============================================================ */
'use strict';
/* trasa lekcji: kolejne odcinki od startu do mety */
const PECH_TRASA = [['W', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'G'], ['G', 'N'], ['N', 'O'], ['O', 'E'], ['E', 'Q'], ['Q', 'P'], ['P', 'R'], ['R', 'S']];
const PECH_ILE = 13, PECH_META = [102, 138];
/* polne zjazdy przy drodze: [skąd, dokąd, metr, strona (1 = prawa)] */
const ZJAZDY_POLNE = [...[80, 104, 128, 152, 176].map(s => ['O', 'E', s, -1]), ['E', 'Q', 98, 1]];

const szalony = {
  gra: false, ile: 0, sceny: [], kaczki: [], zjazdy: null,
  jest() { return !!gra.lekcja.szalona && gra.typ === 'miasto'; },

  /* ---------- narzędzia ---------- */
  odc(i) { const [a, b] = PECH_TRASA[i]; return odcinekMiedzy(a, b); },
  /* postęp na trasie: numer odcinka i metr; na skrzyżowaniu zostaje ostatni znany */
  gdzie() { const P = ruch.graczPas; if (P) { const i = PECH_TRASA.findIndex((q, n) => { const e = this.odc(n); return e.o === P.o && e.zw === P.zw; }); if (i >= 0) { this.nr = i; this.s = P.s; gra.przezNr = i - 1; } } return P; },
  na(i) { const P = ruch.graczPas; return P && this.nr === i && P.o === this.odc(i).o && P.zw === this.odc(i).zw ? P : null; },
  minal(i, s) { return this.nr > i || this.nr === i && this.s >= s; },
  sliskosc: () => (pogoda.rodzaj === 'snieg' ? .42 : pogoda.rodzaj === 'deszcz' ? .72 : 1),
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
  pech(S, tyt, txt) { if (S.zal) return; S.zal = true; this.ile++; ui.$('komunikaty').innerHTML = ''; ui.komunikat(['Pech ' + this.ile + ' z ' + PECH_ILE + ': ' + tyt, txt], 'pech', 6200); dzwiek.pech(); },
  mow(t, ms) { ui.komunikat(t, 'pech', ms || 4200); },

  /* ---------- początek i koniec ---------- */
  ustaw() {
    this.schowaj(); this.nr = 0; this.s = 0; this.ile = 0; this.meta = 0; this.bmw = null; this.kontrolaT = 0; ruch.tramy.forEach(t => t.czl.forEach(c => scena.remove(c.m))); ruch.tramy.length = 0; ruch.pociag.czas = 1e9;
    for (let i = 0; i < PECH_TRASA.length; i++) this.wolne(i, 0); this.budujZjazdy(); this.zjazdy.visible = true; this.sceny = SCENKI.map(f => ({ f, faza: 0, t: 0 })); this.bmw = this.auto('W', 'A', 26, { typ: 'sedan', kol: 0x23262a, przez: ['B', 'M'] }); this.gra = true;
  },
  schowaj() { this.gra = false; this.sceny = []; if (this.zjazdy) this.zjazdy.visible = false; this.kaczki.forEach(k => scena.remove(k.G)); this.kaczki = []; for (const w of swiat.sygnaly) w.wymus = null; if (ruch.pociag) ruch.pociag.cofa = false; ruch.zwierz = []; },
  krok(dt) {
    if (!this.gra) return; const P = this.gdzie(); ruch.cel = this.nr >= 4 && this.nr <= 7 || this.nr >= 9 ? 0 : gra.lekcja.ruch;
    for (const S of this.sceny) if (!S.koniec) { S.t += dt; S.f(S, dt, P, this); }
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

/* ---------- kaczka: korpus, szyja, głowa i dziób ---------- */
let geoKaczki = null;
function zrobKaczke(mala) {
  if (!geoKaczki) { const kula = (r, x, y, z, sx, sy, sz) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }, ogon = new THREE.ConeGeometry(.07, .2, 8); ogon.rotateZ(1.25); ogon.translate(-.25, .27, 0); const dziob = new THREE.SphereGeometry(.045, 10, 8); dziob.scale(1.5, .45, .9); dziob.translate(.34, .44, 0); const szyja = new THREE.CylinderGeometry(.045, .07, .2, 10); szyja.rotateZ(-.25); szyja.translate(.18, .34, 0); const noga = new THREE.CylinderGeometry(.012, .012, .13, 6); geoKaczki = { cialo: kula(.17, 0, .22, 0, 1.35, .82, .92), skrz: [1, -1].map(z => kula(.13, -.04, .245, z * .125, 1.35, .7, .35)), glowa: kula(.082, .235, .455, 0, 1.08, 1, .92), oko: [1, -1].map(z => kula(.013, .275, .475, z * .066, 1, 1, 1)), ogon, dziob, szyja, noga }; }
  const G = new THREE.Group(), M = (g, k) => { const m = new THREE.Mesh(g, k); m.castShadow = true; G.add(m); return m; }, L = c => (L[c] || (L[c] = new THREE.MeshLambertMaterial({ color: kolLin(c) }))), k = geoKaczki, c = mala ? 0xf0cf52 : 0x8a6a48, d = mala ? 0xe3bd3d : 0x6d5236;
  M(k.cialo, L(c)); k.skrz.forEach(g => M(g, L(d))); M(k.ogon, L(d)); M(k.szyja, L(c)); M(k.glowa, L(mala ? 0xf4d763 : 0x77593b)); k.oko.forEach(g => M(g, L(0x121212))); M(k.dziob, L(0xe58a1f)); G.userData.nogi = [.055, -.055].map(z => { const n = M(k.noga, L(0xe58a1f)); n.position.set(.01, .07, z); return n; }); G.scale.setScalar(mala ? .62 : 1.25); scena.add(G); return G;
}

/* ---------- scenki, w kolejności na trasie ---------- */
const SCENKI = [
  /* 1. rogatki zamykają się przed samą maską, a pociąg jeszcze wraca */
  function rogatki(S, dt, P, R) {
    const q = R.q || (R.q = PRZEJAZDY.find(e => e.o === R.odc(0).o)), T = ruch.pociag, { o, zw } = R.odc(0), e = (zw > 0 ? q.s : o.L - q.s) - 4.6 - R.s - gracz.dl / 2; if (R.nr > 0 || e < -1) { T.cofa = false; S.koniec = true; return; }
    if (S.faza === 0) { T.czas = 1e9; if (e < Math.max(17, R.stop(2.4) + 4) && gracz.v > 2) { Object.assign(T, { jedzie: true, kier: 1, cofa: false, s: q.sl - 225 }); S.faza = 1; S.t = 0; R.pech(S, 'rogatki', 'Zamykają się dokładnie wtedy, gdy dojeżdżasz. Stań przed linią i czekaj.'); } }
    else if (S.faza === 1) { if (S.t > 4 && !q.zamkniety) { S.faza = 2; S.t = 0; } }
    else if (S.faza === 2) { if (S.t > .5) { if (e > .2 && Math.abs(gracz.v) < 2) { T.jedzie = true; T.cofa = true; T.s = Math.min(q.sl + 260, KOLEJ.L + 60); q.zamkniety = true; S.faza = 3; S.t = 0; R.mow('Pociąg wraca. Zapomniał pasażerów.'); } else S.koniec = true; } }
    else if (S.faza === 3 && S.t > 4 && !q.zamkniety) { dzwiek.klaks(8); R.mow('Droga wolna, a auto z tyłu już trąbi.'); S.koniec = true; }
  },
  /* 2. czarny sedan wyprzedza i zajeżdża drogę */
  function zajezdza(S, dt, P, R) {
    const c = R.bmw; P = R.na(1); if (R.nr > 1 || R.nr === 1 && (!S.faza && R.s > 72 || S.faza === 1 && R.s > 128)) { S.koniec = true; if (c && c.recznie && !c.poza) c.recznie = null; return; } if (!P) return;
    if (S.faza === 0) { if (P.s < 30) return; if (!c || c.wrak || !ruch.auta.includes(c) || c.tor.o !== P.o || c.tor.zw !== P.zw || R.przed(c, P) > 0 || R.odstep(c, P) > 24) { if (P.s < 44) return; if (c && ruch.auta.includes(c) && !c.wrak && R.przed(c, P) > -60) usun(c); R.bmw = R.auto('A', 'B', 24, { typ: 'sedan', kol: 0x23262a, przez: ['M'], v: Math.max(4, gracz.v) }); } S.faza = 1; const b = R.bmw; b.winny = true; let bok = P.o.u.pas, s = b.s + b.tor.s0;
      b.recznie = dt => {
        const G = R.na(1), sg = G ? G.s : R.s, za = s - sg, vg = Math.max(0, gracz.v), dl = (b.dl + gracz.dl) / 2; let cel = kl(vg + 9, 10, 23), cb = 1.35; if (G && G.bok < 3.4 && za < 0) { cel = vg; cb = bok; } if (za > dl + 4.6) cb = P.o.u.pas; if (za < -dl - 1 && za > -dl - 5 && bok > 2.6) cel = Math.min(cel, vg);
        let l = 99; for (const q of ruch.naTorze.get(b.tor.id) || []) if (q !== b && q.s > b.s) l = Math.min(l, q.s - b.s - (q.dl + b.dl) / 2); if (cb > 3 || l < 16) cel = Math.min(cel, Math.sqrt(2 * 3 * Math.max(0, l - (cb > 3 ? 3 : 7)))); if (cb > 3 && bok > 4.3) cel = Math.min(cel, Math.max(5, vg - 3));
        b.a = kl((cel - b.v) * 3, -3.4, 5.5); b.v = Math.max(0, b.v + b.a * dt); s += b.v * dt; bok += kl(cb - bok, -3 * dt, 3 * dt) * Math.min(1, b.v / 3); R.poloz(b, s, bok, dt); b.kier = 0;
        if (cb > 3 && bok > 4.3 && S.faza === 1) { S.faza = 2; dzwiek.klaks(12); R.pech(S, 'zajechana droga', 'Wyprzedził bez kierunkowskazu i zahamował Ci przed maską. Odzyskaj odstęp.'); }
        if (cb > 3 && Math.abs(bok - P.o.u.pas) < .03 && (S.w = (S.w || 0) + dt) > .8 || s > b.tor.s0 + b.tor.L - 6) { b.recznie = null; b.winny = false; b.offC = 0; S.faza = 2; }
      }; }
  },
  /* 3. wszyscy zdążyli na zielonym, a dla gracza od razu robi się czerwone */
  function swiatloB(S, dt, P, R) { pechoweSwiatlo(S, P, R, 1, 'B', 1); },
  /* 4. kurier na środku pasa: rusza dopiero, gdy zaczynasz go omijać */
  function kurier(S, dt, P, R) {
    if (R.nr > 2) { if (S.c) S.c.vm = undefined; S.koniec = true; return; } if (S.faza === 0) { if (!R.minal(1, 60)) return; R.wolne(2); S.c = R.auto('B', 'C', 84, { typ: 'dostawczy', kol: 0xe8e8e4, vm: 0, przez: ['D'] }); S.c.awar = true; S.faza = 1; }
    P = R.na(2); const c = S.c; if (!P || S.faza !== 1) return; if (R.przed(c, P) < 0 && c.vm === 0) { R.pech(S, 'kurier', 'Udało się go minąć, zanim ruszył. Prawie mu przykro.'); c.awar = false; c.vm = undefined; S.koniec = true; return; }
    const d = R.odstep(c, P); S.st = d < 22 && Math.abs(gracz.v) < 1 ? (S.st || 0) + dt : 0; if (d < 13 && P.bok < 3.5 || S.st > 5) { c.awar = false; c.vm = undefined; S.faza = 2; S.koniec = true; R.pech(S, 'kurier', 'Stał na środku pasa „tylko na minutkę”. Rusza akurat wtedy, gdy chcesz go ominąć.'); } else if (d < 34 && !S.p) { S.p = true; R.mow('Kurier stanął na Twoim pasie. Sprawdź lusterko i omiń go albo poczekaj.'); }
  },
  /* 5. czerwona fala */
  function swiatloC(S, dt, P, R) { pechoweSwiatlo(S, P, R, 2, 'C', 0); },
  /* 6. pieszy zawraca na środku przejścia */
  function pieszy(S, dt, P, R) {
    if (R.nr > 3) { S.koniec = true; if (S.p) S.p.rez = false; return; } const { o, zw } = R.odc(3), z = ramieOd(wezelKonca(o, zw), o).z; if (S.faza === 0) { if (!R.minal(2, 40)) return; const p = ruch.piesi[0]; if (!p) { S.koniec = true; return; } if (p.zebra) p.zebra.osoby.delete(p); p.upadek = null; ubierz(0, { wiek: 'senior' }); Object.assign(p, { o, s: z.s, str: zw, bok: zw * (o.u.pol + .55), od: 1.4, kier: 1, zebra: z, stan: 'czeka', czas: 0, cierp: 1e9, tempo: 1.25, jest: true, rez: true, strach: 0 }); z.osoby.add(p); S.p = p; S.faza = 1; }
    const p = S.p; if (p.upadek || p.stan === 'idzie') { p.rez = false; S.koniec = true; return; } p.czas = Math.min(p.czas, 40); P = R.na(3); if (S.faza === 1) { if (!P) { p.czas = 0; return; } const d = (zw > 0 ? z.s : o.L - z.s) - P.s - gracz.dl / 2 - 2; if (d < Math.max(16, R.stop(2.4)) ) { S.faza = 2; p.stan = 'przechodzi'; p.dok = -p.str; p.czas = 0; } return; }
    const b = p.bok * p.str; if (S.faza === 2 && b < -.4) { p.dok *= -1; S.faza = 3; R.pech(S, 'niezdecydowany pieszy', 'Był już za połową, ale zapomniał telefonu. Ma pierwszeństwo, więc czekasz.'); } else if (S.faza === 3 && b > 2.6) { p.dok *= -1; S.faza = 4; R.mow('Telefon był w kieszeni. Idzie jeszcze raz.'); }
  },
  /* 7. kolega z kursu gasi silnik */
  function elka(S, dt, P, R) {
    if (S.faza === 0) { if (!R.minal(3, 95)) return; R.wolne(4); S.c = R.auto('G', 'N', 52, { typ: 'L', vm: 0, przez: ['L'] }); S.faza = 1; S.n = 0; } const c = S.c; if (R.nr > 4 || c.wrak || !c.naPasie) { c.awar = false; c.vm = undefined; S.koniec = true; return; } P = R.na(4); if (!P) return;
    if (S.faza === 1 && (R.odstep(c, P) < 26 || R.przed(c, P) < 0)) { S.faza = 2; S.t = 0; R.pech(S, 'kolega z kursu', 'Też ma dziś jazdy. Właśnie zgasł mu silnik.'); c.awar = true; }
    else if (S.faza === 2 && S.t > 2.6) { c.awar = false; c.vm = 5.5; S.faza = 3; S.t = 0; } else if (S.faza === 3 && S.t > 3.4) { if (++S.n > 2 || c.s > c.tor.L - 28) { c.vm = 9; S.koniec = true; } else { c.vm = 0; c.awar = true; S.faza = 2; S.t = 0; R.mow(S.n === 1 ? 'Znowu mu zgasł. Każdy kiedyś zaczynał.' : 'I jeszcze raz. Zachowaj odstęp, on może się stoczyć.'); } }
  },
  /* 8. niedzielny kierowca: wolno, a z przeciwka za każdym razem pędzi ciężarówka */
  function wolny(S, dt, P, R) {
    if (S.faza === 0) { if (!R.minal(4, 70)) return; R.wolne(5); S.c = R.auto('N', 'O', 66, { typ: 'hatch', kol: 0xc9b99a, vm: 0, przez: ['T'] }); S.n = 0; S.faza = 1; } const c = S.c; if (R.nr > 5) { c.vm = undefined; S.koniec = true; return; } P = R.na(5); if (!P) return; R.wolne(5, 75); if (c.wrak || !c.naPasie) { if (c.wrak) S.koniec = true; return; }
    const d = R.przed(c, P), od = R.odstep(c, P); if (S.faza === 1 && (d < 60 || P.s > 20)) { c.vm = 7.6; S.faza = 2; } if (S.faza < 2) return;
    const T = S.tir, minieta = !T || !ruch.auta.includes(T) || T.wrak || T.tor.o !== P.o || T.tor.L - T.s + T.tor.s0 < P.s - 6; if (minieta && S.n < 2 && d > 0 && od < 32 && P.s < P.o.L - 175) { S.n++; S.tir = R.auto('O', 'N', 24, { rodzaj: 'ciezarowka', v: 25, vm: 27, temper: 1.3, przez: ['G'] }); if (S.n === 1) R.pech(S, 'niedzielny kierowca', 'Jedzie 27 km/h, a wolno 90. Gdy chcesz wyprzedzać, z przeciwka pędzi ciężarówka.'); else R.mow('Droga wolna? Nie, kolejna ciężarówka. Poczekaj, aż naprawdę będzie pusto.'); }
    /* gdy już go wyprzedzasz, on nagle przyspiesza */
    const obok = P.bok < .4 && d < 14 && d > -9 && gracz.v > c.v; if (obok) { if (S.n >= 2 && minieta && !S.szyb) { S.szyb = true; R.mow('Przez całą drogę 27 km/h, a teraz przyspiesza. Oczywiście.'); } c.vm = 11.5; } else c.vm = 7.6;
  },
  /* 9. auto skręca w lewo dokładnie wtedy, gdy chcesz je wyprzedzić */
  function lewo(S, dt, P, R) {
    if (S.faza === 0) { if (!R.minal(5, 235)) return; R.wolne(6); S.c = R.auto('O', 'E', 44, { typ: 'kombi', kol: 0x2f6f8f, vm: 0, przez: ['Q'] }); S.faza = 1; } const c = S.c; if (R.nr > 6) { if (!c.poza) c.vm = undefined; S.koniec = true; return; } P = R.na(6); if (!P || c.wrak) return; R.wolne(6, 70);
    const d = R.przed(c, P), od = R.odstep(c, P), s = c.s + c.tor.s0; if (S.faza === 1) { if (d < 48) { c.vm = 11.5; S.faza = 2; } return; }
    if (S.faza === 2) { const z = R.wolneZ.filter(q => q[0] === 'O').map(q => q[2]).find(m => m - s > drogaHam(c.v, 3.2) + 5); if (!z) { c.vm = undefined; S.koniec = true; return; } const chce = P.bok < .95 && od > 5.5 && od < 34 && d > 0 && z - s < 47; if (chce || z > 160 && z - s < 36) { S.z = z; S.chce = chce; S.faza = 3; c.kierS = -1; R.pech(S, 'skręt w lewo', chce ? 'Chcesz go wyprzedzić, a on akurat skręca w lewo. Zostań za nim.' : 'Cały czas jechał prosto, a kierunkowskaz włączył w ostatniej chwili.'); } }
    else if (S.faza === 3) { const r = S.z - 8.5 - s; if (d > -9 && od < 4.5 && P.bok < .4) { c.vm = 11.5; if (r < 3) { S.faza = 2; c.kierS = 0; } return; } c.vm = Math.max(3.4, Math.sqrt(3.4 * 3.4 + 2 * 2.6 * Math.max(0, r))); if (r <= 0) { S.faza = 4; c.staje = true; R.tor(c, [[s, 2], [s + 4, 1.6], [S.z - 1.2, -2.6], [S.z, -8], [S.z, -14.5]], 4.6, a => { a.kierS = 0; R.postaw(a); }); S.koniec = true; } }
  },
  /* 10. ciężarówka wyjeżdża z pola prosto przed maskę */
  function zPola(S, dt, P, R) {
    if (S.faza === 0) { if (!R.minal(6, 60)) return; R.wolne(7); const c = S.c = R.auto('E', 'Q', 98, { rodzaj: 'ciezarowka', przez: ['U'] }); c.poza = true; c.k = kat(odcinekMiedzy('E', 'Q').o.os.at(98).k - Math.PI / 2); R.poloz(c, 98, 15, 0); c.recznie = () => { c.v = 0; }; S.faza = 1; } const c = S.c; if (R.nr > 7) { c.scenka = false; S.koniec = true; return; } if (c.wrak || S.faza !== 1) return; R.wolne(7, 70);
    const d = 90 - gracz.dl / 2 - R.s + (R.nr === 6 ? R.odc(6).o.L : 0); if (d < Math.max(34, R.stop(2.4) + 9)) { S.faza = 2; if (d < R.stop(4)) { R.pech(S, 'wyjazd z pola', 'Kierowca ciężarówki tym razem Cię przepuścił. Aż dziwne.'); S.koniec = true; return; } c.kierS = -1; R.tor(c, [[98, 15], [98, 10.5], [98.8, 7], [102.5, 3.6], [109, 2.2], [116, 2]], 5, a => { a.off = a.offC = 0; a.kierS = 0; a.vm = 6.4; a.zaplanuj2 = 0; }); dzwiek.klaks(30); R.pech(S, 'wyjazd z pola', 'Nikogo za Tobą nie ma, ale ciężarówka musiała wyjechać właśnie teraz.'); }
  },
  /* 11. kacza rodzina */
  function kacza(S, dt, P, R) {
    const { o, zw } = R.odc(8), pol = o.u.pol; if (S.faza === 0) { if (!R.minal(7, 60)) return; for (let i = 0; i < 7; i++) R.kaczki.push({ G: zrobKaczke(i > 0), b: pol + .7 + i * (i > 1 ? .5 : .62), i, v: 0, dl: .7, sz: .6, f: i, r: 0 }); S.faza = 1; }
    P = R.na(8); const s0 = 78; if (S.faza === 1 && P && s0 - P.s - gracz.dl / 2 < Math.max(24, R.stop(2.4) + 3)) { S.faza = 2; S.t = 0; R.pech(S, 'kacza rodzina', 'Mama i sześć kaczątek. Przechodzą powoli i dokładnie przed Tobą.'); }
    let konc = 0; for (const k of R.kaczki) {
      if (S.faza === 2 && !k.lot) { const mama = k.i ? 0 : S.stop > 0 ? 1 : 0; k.v = k.b < -pol - 2.4 - k.i * .1 ? 0 : mama ? 0 : .85; const pop = R.kaczki[k.i - 1]; if (pop && !pop.lot && k.b - pop.b < (k.i > 1 ? .42 : .56)) k.v = 0; k.b -= k.v * dt; }
      const q = punktDrogi(o, zw, s0 + Math.sin(k.b * 1.4 + k.i) * .09, k.b); k.x = q.x; k.z = q.z; k.k = kat(q.k - Math.PI / 2); if (k.b < -pol - .2) konc++;
      if (!k.lot && Math.abs(gracz.v) > 1.2 && wProstokacie(gracz, k.x, k.z, .35)) { k.lot = .01; if (!S.bl) { S.bl = true; sedzia.blad('kaczki'); R.mow('Kaczki odleciały. Są obrażone, ale całe.'); } }
      if (k.lot) { k.lot += dt; konc += k.b < -pol - .2 ? 0 : 1; } const y = (Math.abs(k.b) > pol ? .13 : .01) + (k.lot ? k.lot * k.lot * 2.2 + k.lot : 0); k.f += (k.lot ? 30 : k.v * 14) * dt; k.G.position.set(k.x + (k.lot || 0) * 3 * Math.cos(k.k + k.i), y, k.z + (k.lot || 0) * 3 * Math.sin(k.k + k.i)); k.G.rotation.set(Math.sin(k.f) * (k.v || k.lot ? .1 : 0), -k.k, 0); k.G.visible = !(k.lot > 5); k.G.userData.nogi.forEach((n, j) => { n.rotation.z = k.v ? Math.sin(k.f + j * Math.PI) * .6 : 0; }); }
    if (S.faza === 2 && !S.st0 && R.kaczki[0].b < .3) { S.st0 = 1; S.stop = 2.6; R.mow('Mama kaczka liczy dzieci. Od początku.'); } if (S.stop > 0) S.stop -= dt;
    ruch.zwierz = S.faza === 2 && konc < R.kaczki.length ? R.kaczki.filter(k => !k.lot && Math.abs(k.b) < pol + .3) : []; if (R.nr > 9 || R.nr === 9 && R.s > 90) { R.kaczki.forEach(k => scena.remove(k.G)); R.kaczki = []; ruch.zwierz = []; S.koniec = true; }
  },
  /* 12. auta krążą po rondzie, bo nikt nie zna zjazdu */
  function rondo(S, dt, P, R) {
    if (R.nr > 9) { S.auta && S.auta.forEach(c => { c.krazy = false; }); S.koniec = true; return; } const w = wezly.R; if (S.faza === 0) { if (!R.minal(9, 70)) return; for (const p of ruch.auta.slice()) if (!p.scenka && Math.hypot(p.x - w.x, p.z - w.z) < 60 && Math.hypot(p.x - gracz.x, p.z - gracz.z) > 45) usun(p); const a = ['C', 'S'].map(b => { const { o } = odcinekMiedzy('R', b), we = ramieOd(w, o); return { we, b }; }); S.auta = a.map(({ we, b }, i) => { const wy = w.ramiona.filter(r => r !== we && r.o !== odcinekMiedzy('P', 'R').o), t = wy.map(r => lacznik(w, we, r)).sort((x, y) => y.luk - x.luk)[0], c = R.auto(b, 'R', 60, { typ: i ? 'suv' : 'hatch', kol: i ? 0x3c4a3e : 0xd8912b }); c.tor = t; c.plan = null; c.s = t.wejscie + 2; c.v = 5.5; c.wjazd = ++ruch.licznik; c.krazy = true; c.polozenie(0); return c; }); indeksuj(); S.faza = 1; S.st = 0; }
    for (const c of S.auta) if (c.krazy && !c.wrak && c.tor.we && c.tor.wyjscie - c.s < 7) { const p = c.tor.at(c.s); let naj = null; for (const we of w.ramiona) for (const wy of w.ramiona) { if (we === wy || !wolnoJechac(wy.o, wy.zw)) continue; const t = lacznik(w, we, wy); for (let s = t.wejscie + 1; s < t.wyjscie - 8; s += .5) { const q = t.at(s), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < .5 && (!naj || t.wyjscie - s > naj.z + 4)) naj = { t, s, z: t.wyjscie - s }; } } if (naj) { c.tor = naj.t; c.s = naj.s; } }
    P = R.na(9); if (P && P.d < 16) { S.st += dt; if (S.st > .5) R.pech(S, 'rondo', 'Krążą w kółko, bo nikt nie wie, który to był zjazd. Pierwszeństwo mają oni.'); if (S.st > 13 && S.faza === 1) { S.faza = 2; S.auta[0].krazy = false; } if (S.st > 17 && S.faza === 2) { S.faza = 3; S.auta[1].krazy = false; R.mow('Znaleźli zjazd. Teraz Ty.'); } }
  },
  /* 13. ktoś zajmuje miejsce tuż przed metą */
  function meta(S, dt, P, R) {
    if (S.faza === 0) { if (!R.minal(9, 110)) return; R.wolne(10); S.c = R.auto('S', 'R', 24, { typ: 'sedan', kol: 0x23262a, vm: 0 }); S.faza = 1; } P = R.na(10); const c = S.c; if (!P || c.wrak || S.faza !== 1) return; R.wolne(10, 45); const L = P.o.L, m = L - PECH_META[0]; c.vm = 0; if (PECH_META[0] - P.s > 58) return;
    S.faza = 2; if (PECH_META[0] - P.s < 30) { S.koniec = true; return; } const s = c.s + c.tor.s0; c.staje = true; c.v = 9; c.kierS = -1; R.tor(c, [[m - 34, 2], [m - 20, 1.7], [m - 11, -1.2], [m - 5, -3.5], [m + 1, -4.15], [m + 3, -4.15]], 11, a => { a.kierS = 0; a.awar = true; R.postaw(a); });
    R.pech(S, 'zajęte miejsce', 'Ten sam czarny sedan staje na Twojej mecie, i to pod prąd. Zatrzymaj się kawałek dalej.'); gra.cele = [['R', 'S', PECH_META[1]]]; gra.celNr = 0; nastepnyCel(); dzwiek.klaks(20); S.koniec = true;
  }
];
/* zielone, dopóki jadą inni; dla gracza od razu czerwone, bez żółtego. Zawsze zostaje droga na spokojne zatrzymanie */
function pechoweSwiatlo(S, P, R, i, id, g) {
  const w = wezly[id], tu = R.na(i); if (R.nr > i) { w.wymus = null; S.koniec = true; return; }
  if (S.faza === 0) { if (i === 1 ? !R.minal(0, 92) : !R.minal(1, 120)) return; if (i === 1) { R.wolne(1); S.auta = [131, 139].map((s, n) => R.auto('A', 'B', s, { typ: n ? 'suv' : 'hatch', kol: n ? 0xa31f24 : 0x1d4e89, przez: ['M'] })); R.swiatla(w, g, 'czerwone', 'zielone'); } else R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 1; }
  if (!tu) return;
  if (S.faza === 1) { if (i === 1 && w.wymus[1 - g] === 'zielone') { R.swiatla(w, g, 'czerwonezolte', 'czerwone'); S.t = 0; return; } if (i === 1 && S.t < 1) return; R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 2; }
  if (S.faza === 2) { const t = tu.o, l = ruch.naTorze.get(pas(t, tu.zw).id) || [], z = l.some(q => q.s + q.tor.s0 > tu.s && !q.poza); if (z || tu.d > Math.max(8, R.stop(2.9))) return; w.skok = { t: gra.czas, d: tu.d, v: Math.abs(gracz.v) }; R.swiatla(w, g, 'czerwone', 'czerwone'); S.faza = 3; S.t = 0; if (i === 1) R.pech(S, 'czerwone tylko dla Ciebie', 'Wszyscy przed Tobą zdążyli. Dla Ciebie światło zmienia się od razu na czerwone, bez żółtego.'); else R.pech(S, 'czerwona fala', 'Miała być zielona fala. Tutaj też czerwone dokładnie dla Ciebie.'); }
  else if (S.faza === 3) { if (S.t > 2.5) R.swiatla(w, g, 'czerwone', 'zielone'); if (S.t > (i === 1 ? 11 : 9)) { R.swiatla(w, g, 'czerwone', 'zolte'); S.faza = 4; S.t = 0; } }
  else if (S.faza === 4) { if (S.t > 2) R.swiatla(w, g, 'czerwone', 'czerwone'); if (S.t > 3.6) { R.swiatla(w, g, 'czerwonezolte', 'czerwone'); S.faza = 5; S.t = 0; } }
  else if (S.faza === 5 && S.t > 1) { R.swiatla(w, g, 'zielone', 'czerwone'); S.faza = 6; dzwiek.klaks(6); R.mow(i === 1 ? 'Zielone świeci od dziesiątej części sekundy, a ktoś z tyłu już trąbi.' : 'Zielone. I znowu ktoś trąbi, zanim zdążysz ruszyć.'); }
}
