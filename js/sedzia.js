/* ============================================================
   SĘDZIA — sprawdza jazdę według przepisów: prędkość, światła,
   STOP, pierwszeństwo, piesi, kierunkowskazy, przejazdy, kolizje.
   ============================================================ */
'use strict';
/* taryfikator: przekroczenie prędkości o … km/h → [mandat zł, punkty karne] */
const MANDATY_V = [[10, 50, 1], [15, 100, 2], [20, 200, 3], [25, 300, 5], [30, 400, 7], [40, 800, 9], [50, 1000, 11], [60, 1500, 13], [70, 2000, 14], [999, 2500, 15]];
const mandatV = o => { const t = MANDATY_V.find(q => o <= q[0]); return [t[1], t[2]]; };
/* kod → [nazwa, utrata punktów, krytyczny, mandat, punkty karne, wyjaśnienie] */
const BLEDY = {
  predkosc:   ['Przekroczenie prędkości', 8, 0, 0, 0, 'Prędkość dopasuj do ostatniego znaku ograniczenia i do warunków na drodze.'],
  predkosc2:  ['Duże przekroczenie prędkości', 20, 1, 0, 0, 'Przy takiej prędkości droga hamowania rośnie kilkukrotnie — to na egzaminie koniec jazdy.'],
  czerwone:   ['Przejazd na czerwonym świetle', 30, 1, 500, 15, 'Przy sygnale czerwonym oraz czerwonym z żółtym stoisz przed linią zatrzymania.'],
  zolte:      ['Wjazd na żółtym świetle', 8, 0, 0, 0, 'Żółte oznacza zakaz wjazdu, chyba że zatrzymanie wymagałoby gwałtownego hamowania.'],
  stop:       ['Brak zatrzymania przed znakiem STOP', 30, 1, 300, 0, 'Znak B-20 wymaga całkowitego zatrzymania — prędkościomierz musi pokazać 0.'],
  wymuszenie: ['Wymuszenie pierwszeństwa', 30, 1, 0, 0, 'Inny kierujący musiał przez Ciebie gwałtownie hamować.'],
  pieszy:     ['Nieustąpienie pierwszeństwa pieszemu', 30, 1, 1500, 15, 'Pieszy na przejściu i wchodzący na nie ma pierwszeństwo.'],
  woda: ['Wjazd do rzeki', 60, 1, 0, 0, 'Przy wodzie zwolnij wcześniej i patrz, dokąd prowadzi droga. Za poboczem jest stroma skarpa.'],
  potracenie: ['Potrącenie pieszego', 60, 1, 0, 0, 'Przed przejściem zawsze zdejmij nogę z gazu i patrz na oba chodniki.'],
  kolizja:    ['Kolizja z Twojej winy', 40, 1, 0, 0, 'Utrzymuj odstęp co najmniej 2 sekund i upewnij się, że masz wolną drogę.'],
  przeszkoda: ['Uderzenie w przeszkodę', 25, 1, 0, 0, 'Zwolnij przed zakrętem — auto jadące zbyt szybko wypada na zewnątrz łuku.'],
  kierunek:   ['Brak kierunkowskazu', 5, 0, 0, 0, 'Zamiar skrętu sygnalizuj zawczasu, zanim zaczniesz hamować przed skrzyżowaniem.'],
  kierunekR:  ['Zjazd z ronda bez kierunkowskazu', 5, 0, 0, 0, 'Prawy kierunkowskaz włącz po minięciu zjazdu poprzedzającego Twój.'],
  kierunekZ:  ['Kierunkowskaz niezgodny z manewrem', 5, 0, 0, 0, 'Mylny sygnał jest groźniejszy niż jego brak, bo inni na nim polegają.'],
  zakaz:      ['Skręt wbrew znakowi zakazu', 20, 1, 0, 0, 'Znaki B-21 i B-22 obowiązują na najbliższym skrzyżowaniu.'],
  podprad:    ['Jazda pod prąd ulicą jednokierunkową', 30, 1, 0, 0, 'Znak B-2 zabrania wjazdu — ulicą jedzie się tylko od strony znaku D-3.'],
  lewa:       ['Jazda lewą stroną jezdni', 10, 0, 0, 0, 'W Polsce jedziemy prawą stroną, możliwie blisko prawej krawędzi.'],
  ciagla:     ['Przekroczenie linii podwójnej ciągłej', 15, 0, 0, 0, 'Linii P-4 nie wolno przekraczać ani najeżdżać na nią.'],
  chodnik:    ['Wjazd na chodnik', 10, 0, 0, 0, 'Chodnik jest dla pieszych. Trzymaj koła na jezdni.'],
  pobocze:    ['Zjechanie z jezdni', 8, 0, 0, 0, 'Na poboczu przyczepność jest dużo mniejsza. Wracaj na jezdnię powoli.'],
  tory:       ['Wjazd na przejazd przy zamkniętych rogatkach', 60, 1, 2000, 15, 'Migające czerwone światło albo opuszczane zapory oznaczają bezwzględny zakaz wjazdu.'],
  toryStop:   ['Brak zatrzymania przed przejazdem ze znakiem STOP', 30, 1, 300, 0, 'Przed tym przejazdem trzeba stanąć, rozejrzeć się i dopiero jechać.'],
  karetka:    ['Nieułatwienie przejazdu karetce', 15, 0, 0, 0, 'Zjedź do prawej krawędzi i zwolnij albo stań, aż pojazd uprzywilejowany przejedzie.'],
  tamowanie:  ['Stanie na zielonym świetle', 5, 0, 0, 0, 'Gdy masz zielone i wolną drogę, ruszaj bez zwłoki.'],
  odstep:     ['Zbyt mały odstęp', 6, 0, 0, 0, 'Zostaw co najmniej 2 sekundy do auta z przodu, a na śliskiej drodze dwa razy więcej.'],
  plyn:       ['Błąd przy sprawdzaniu płynów', 8, 0, 0, 0, 'Naucz się, gdzie pod maską są zbiorniki i jak czytać poziom.'],
  swiatlo:    ['Włączenie niewłaściwych świateł', 8, 0, 0, 0, 'Przed egzaminem poznaj przełączniki świateł w aucie, którym jedziesz.'],
  przygotowanie: ['Niepełne przygotowanie do jazdy', 8, 0, 0, 0, 'Fotel, zagłówek, lusterka, pas, drzwi i światła sprawdzasz przed ruszeniem.'],
  cofniecie:  ['Auto cofnęło się na wzniesieniu', 20, 0, 0, 0, 'Najpierw dodaj gazu, a dopiero potem puść hamulec ręczny. Wolno cofnąć się najwyżej o 20 cm.'],
  zgasl:      ['Zgaszenie silnika na wzniesieniu', 20, 0, 0, 0, 'Ruszaj z jedynki i dodaj więcej gazu niż na płaskim.'],
  gorkaMijana: ['Brak zatrzymania na wzniesieniu', 20, 0, 0, 0, 'Zatrzymaj się na podjeździe przed białą linią i zaciągnij hamulec ręczny.'],
  kaczki:     ['Wjazd w rodzinę kaczek', 10, 0, 0, 0, 'Gdy zwierzęta są na jezdni, zatrzymaj się i poczekaj, aż zejdą.'],
  linia:      ['Najechanie na linię lub pachołek', 20, 0, 0, 0, 'Na placu manewrowym auto musi zmieścić się między liniami.']
};
Object.assign(BLEDY, BLEDY_R);
/* dokładny styk dwóch obróconych prostokątów (rozdzielające osie): wektor wypchnięcia auta a albo null.
   Zderzenie liczy się dopiero, gdy karoserie naprawdę się dotkną. */
function styk(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z; let naj = null, m = 1e9; const h = .04;
  for (const k of [a.k, a.k + Math.PI / 2, b.k, b.k + Math.PI / 2]) { const c = Math.cos(k), s = Math.sin(k), pr = q => (q.dl / 2 - h) * Math.abs(Math.cos(q.k - k)) + (q.sz / 2 - h) * Math.abs(Math.sin(q.k - k)), d = dx * c + dz * s, z = pr(a) + pr(b) - Math.abs(d); if (z <= 0) return null; if (z < m) { m = z; const zn = d < 0 ? -1 : 1; naj = [c * z * zn, s * z * zn]; } }
  return naj;
}
/* trwa wyprzedzanie: po prawej stronie, blisko, jedzie w tę samą stronę ktoś nie szybszy */
const wyprzedza = (g, V) => ruch.auta.some(q => { const dx = q.x - g.x, dz = q.z - g.z, wz = dx * Math.cos(g.k) + dz * Math.sin(g.k), bo = -dx * Math.sin(g.k) + dz * Math.cos(g.k); return q.v < V + 1.5 && wz > -16 && wz < 26 && bo > 1 && bo < 6 && Math.cos(kat(q.k - g.k)) > .7; });
const sedzia = {
  zerowanie() { Object.assign(this, { ost: {}, lista: [], pkt: 100, vT: 0, vZgl: false, vEp: 0, lewaT: 0, chT: 0, wlot: null, wSkrz: null, minV: 99, kierB: 0, karT: 0, zielT: 0, odT: 0, toryMin: 99, prevD: null, prevO: null, kolT: 0, jazda: true, zebraB: null, prawyR: false }); },
  /* zapisuje błąd; ten sam rodzaj najwyżej raz na kilka sekund */
  blad(kod, dod, przerwa) {
    const t = gra.czas, B = BLEDY[kod]; if (czolg.goni || czolg.film || mgs.bezkarne() || johnny.bezkarne() || radiowoz.bezkarne() || poscig.wolno(kod)) return false; /* przed czołgiem wolno uciekać, jak się da */ if (gra.cicho) { const j = this.ost[kod] === undefined || t - this.ost[kod] >= 1.2; if (j) this.ost[kod] = t; return j; } if (gra.duch || (this.ost[kod] !== undefined && t - this.ost[kod] < (przerwa || 6))) return false; this.ost[kod] = t;
    const e = { kod, nazwa: B[0] + (dod && dod.opis ? ' ' + dod.opis : ''), pkt: B[1], kryt: !!B[2], mandat: dod && dod.mandat !== undefined ? dod.mandat : B[3], karne: dod && dod.karne !== undefined ? dod.karne : B[4], rada: B[5], czas: t }; this.lista.push(e); this.pkt = Math.max(0, this.pkt - e.pkt); gra.poBledzie(e); return true;
  },
  krok(dt) {
    const g = gracz, V = Math.abs(g.v), kmh = V * 3.6, P = ruch.graczPas, w = _wg; this.kolT -= dt; if (gra.typ === 'luk') return this.luk(dt); if (gra.typ === 'gorka') return this.zderzenia(dt); if (gra.mod) return gra.mod.sedz(dt);
    /* ---- dojazd do skrzyżowania i linia zatrzymania ---- */
    if (P) {
      const o = P.o, u = o.u; if (this.prevO !== o) { this.prevD = null; this.prevO = o; }
      if (P.wezel) { const we = ramieOd(P.wezel, o); if (P.d < 30 && P.d > -1) { if (g.kier) this.kierB = g.kier; if (P.d < 4.5) this.minV = Math.min(this.minV, V); } else if (P.d >= 30) { this.minV = 99; this.kierB = 0; }
        if (this.prevD !== null && this.prevD > -.35 && P.d <= -.35 && g.v > .3 && P.bok > -u.pol) this.naLinii(P.wezel, we, V); this.prevD = P.d;
        const zi = P.wezel.stan && P.wezel.stan[we.grupa] === 'zielone' && V < .3 && P.d < 6 && P.d > -1 && ![...ruch.goscie, ...ruch.auta].some(q => wProstokacie(q, g.x + Math.cos(g.k) * 7, g.z + Math.sin(g.k) * 7, 2)) && !(we.z && pieszyNa(we.z)) && planGracza() && !mozeWjechac({ plan: planGracza(), rodzaj: 'auto', czekal: 0, v: 0, dl: g.dl, sz: g.sz, nr: 0 }, 1) && !(ruch.wezel.get(P.wezel.id) || []).length; this.zielT = zi ? this.zielT + dt : 0; if (this.zielT > 9) { this.zielT = 0; this.blad('tamowanie', null, 20); } }
      if (this.wSkrz) this.poSkrzyzowaniu(P);
      /* ---- prędkość ---- */
      const lim = u.limit, nad = kmh - lim; if (nad > 4) { this.vT += dt; this.vEp = Math.max(this.vEp, nad); if (this.vT > 1.6 && !this.vZgl) { this.vZgl = true; const m = mandatV(Math.round(nad)); this.blad(nad > 30 ? 'predkosc2' : 'predkosc', { opis: 'o ' + Math.round(nad) + ' km/h', mandat: m[0], karne: m[1] }, 8); } else if (this.vZgl && nad > 32 && this.ost.predkosc2 === undefined) { const m = mandatV(Math.round(nad)); this.blad('predkosc2', { opis: 'o ' + Math.round(nad) + ' km/h', mandat: m[0], karne: m[1] }); } } else if (nad < 1) { this.vT = 0; this.vZgl = false; }
      /* ---- tor jazdy ---- */
      const zat = swiat.miejsca.some(m => Math.hypot(m.x - g.x, m.z - g.z) < 7), rob = o === ZWEZENIE.o && P.sOs > ZWEZENIE.od - 24 && P.sOs < ZWEZENIE.do + 24, stoi = [...ruch.goscie, ...ruch.auta].some(q => (q.v < 1 || q.rodzaj === 'rower') && Math.hypot(q.x - g.x, q.z - g.z) < 14) || wyprzedza(g, V);
      if (!u.jedno && P.bok < -.55 && V > 1 && !rob && !stoi && P.d > 1 && !g.wsteczny) { this.lewaT += dt; if (this.lewaT > 2.4) { this.lewaT = 0; this.blad('lewa', null, 9); } if (u.las && this.lewaT > .5 && Math.abs(kat(o.os.at(P.sOs + 10).k - o.os.at(P.sOs - 4).k)) > .22) this.blad('ciagla', null, 12); } else this.lewaT = 0;
      if (u.jedno && P.zw < 0 && V > 1 && g.v > 0 && P.s > 6) this.blad('podprad', null, 20);
      const pz = P.odl - u.pol, dop = zat ? 7 : .2; if (pz > dop && V > .8) { this.chT += dt; if (this.chT > .35) { this.chT = 0; this.blad(u.chodnik ? 'chodnik' : 'pobocze', null, 9); } } else this.chT = 0;
      /* ---- przejazd kolejowy ---- */
      for (const q of PRZEJAZDY) if (q.o === o) { const d = (P.zw > 0 ? q.s : o.L - q.s) - P.s - g.dl / 2 - 4.4; if (d > -.5 && d < 8) this.toryMin = Math.min(this.toryMin, V); if (this.prevT !== undefined && this.prevT > 0 && d <= 0 && g.v > .3) { if (q.zamkniety) this.blad('tory', null, 15); else if (!q.zapory && this.toryMin > .35) this.blad('toryStop', null, 15); this.toryMin = 99; } this.prevT = d; }
      /* ---- odstęp ---- */
      let od = 99; for (const q of ruch.auta) { const dx = q.x - g.x, dz = q.z - g.z, wz = dx * Math.cos(g.k) + dz * Math.sin(g.k), pop = Math.abs(-dx * Math.sin(g.k) + dz * Math.cos(g.k)); if (wz > 0 && pop < 1.4 && Math.cos(kat(q.k - g.k)) > .7) od = Math.min(od, wz - (g.dl + q.dl) / 2); } if (V > 8 && od < V * .65) { this.odT += dt; if (this.odT > 2.2) { this.odT = 0; this.blad('odstep', null, 25); } } else this.odT = 0;
      /* ---- karetka ---- */
      const k = ruch.karetka; if (k) { const dx = k.x - g.x, dz = k.z - g.z, wz = dx * Math.cos(g.k) + dz * Math.sin(g.k); if (wz < 0 && wz > -34 && Math.cos(kat(k.k - g.k)) > .6 && Math.abs(-dx * Math.sin(g.k) + dz * Math.cos(g.k)) < 6 && P.bok < u.pol - 1.75 && V > 4) { this.karT += dt; if (this.karT > 5) { this.karT = 0; this.blad('karetka', null, 60); } } } else this.karT = 0;
    } else if (w) {
      if (!this.wSkrz) this.wSkrz = { w, we: null, t: gra.czas, kier: this.kierB, wjV: V }; if (w.rodzaj === 'r' && g.kier > 0) this.prawyR = true; if (g.kier) this.wSkrz.kierT = g.kier;
      const r = this.wlot && this.wlot.w === w ? this.wlot : null;
      if (r && gra.czas - r.t < 9) for (const p of ruch.auta) if (p.zaGraczem && p.a < (p.kolo ? -5.8 : -3.6) && p.v > 2.5 && Math.hypot(p.x - g.x, p.z - g.z) < 26 && (p.tor.we || p.tor.o !== r.we.o)) { const pl = p.tor.we ? p.tor : p.plan; if (!pl || pl.w !== w || pl.we === r.we) continue; if (r.we.regula === 'glowna' && this.kierB >= 0) continue; if (w.stan && this.kierB >= 0 && r.zielone) continue; this.blad('wymuszenie', null, 10); }
    }
    ocenRowery(g, V); this.piesi(V); this.zderzenia(dt);
  },
  naLinii(w, we, V) {
    this.wlot = { w, we, t: gra.czas }; this.wSkrz = { w, we, t: gra.czas, kier: this.kierB }; this.prawyR = false; const s = w.stan && w.stan[we.grupa];
    if (we.regula === 'swiatla') { this.wlot.zielone = s === 'zielone'; const q = w.skok, nieDalo = q && gra.czas - q.t < 5 && q.d < q.v * q.v / (7.5 * szalony.sliskosc()) + q.v * .7; if ((s === 'czerwone' || s === 'czerwonezolte') && !nieDalo) this.blad('czerwone', null, 6); else if (s === 'zolte' && (w.faza + (we.grupa ? 22 : 0)) % 44 - 16 > V / 4.2 + .8) this.blad('zolte', null, 6); }
    if (we.regula === 'stop' && this.minV > .35) this.blad('stop', null, 6); gra.przezSkrzyzowanie = (gra.przezSkrzyzowanie || 0) + 1;
  },
  poSkrzyzowaniu(P) {
    const S = this.wSkrz; if (!S.we || P.o === S.we.o) { if (S.we && P.o === S.we.o && P.s > ramieOd(S.w, P.o).S + 8) this.wSkrz = null; else if (!S.we) this.wSkrz = null; return; }
    const wy = S.w.ramiona.find(r => r.o === P.o); this.wSkrz = null; if (!wy) return; const typ = rodzajSkretu(S.we, wy), k = S.kier || 0;
    if (S.w.rodzaj === 'r') { if (!this.prawyR) this.blad('kierunekR'); }
    else { if (typ === 'prawo' || typ === 'lewo') { const ch = typ === 'prawo' ? 1 : -1, b = k || S.kierT || 0; if (!b) this.blad('kierunek'); else if (b !== ch) this.blad('kierunekZ'); } const kon = S.w.rodzaj === 'z' && S.we.regula === 'glowna'; if (typ === 'prosto' && k && !kon) this.blad('kierunekZ'); }
    if (zakazSkretu(S.w, S.we, wy) && !(wy.o.u.jedno && wy.zw < 0)) this.blad('zakaz'); if (P.o.u.jedno && P.zw < 0) this.blad('podprad', null, 20); this.kierB = 0; this.minV = 99; gra.wylaczKierunek && gra.wylaczKierunek();
  },
  piesi(V) {
    const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k); let hit = null; if (bean.y > 1.7) return; for (const p of ruch.piesi) { if (!p.jest || g.duch) continue; if (p.upadek) { if (ciezki(g)) continue; if (V > 2.2 && Math.abs(p.x - g.x) < 6 && Math.abs(p.z - g.z) < 6 && tracLezacego(p, g, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v)) { g.v *= .96; gra.wstrzas = Math.max(gra.wstrzas || 0, .25); } continue; } const dx = p.x - g.x, dz = p.z - g.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const wz = dx * c + dz * s, bo = -dx * s + dz * c;
      if (Math.abs(wz) < g.dl / 2 + .22 && Math.abs(bo) < g.sz / 2 + .2 && V > .7) { powalPieszego(p, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v); g.v *= .93; dzwiek.stuk(Math.min(.6, .14 + V * .028)); gra.wstrzas = Math.min(.6, V / 18); hit = p; continue; }
      if (p.stan === 'przechodzi' && V > 1.6 && wz * Math.sign(g.v) > 0 && Math.abs(wz) < g.dl / 2 + 1.8 && Math.abs(bo) < 3.1) { const ku = p.dok * Math.sign(Math.sin(p.zebra ? kat(p.o.os.at(p.s).k + Math.PI / 2 - g.k) : 1)); if (Math.abs(bo) < 1.7 || bo * ku < 0) this.blad('pieszy', null, 9); } }
    if (hit) { gapie(hit.x, hit.z, hit); this.blad('potracenie', null, 8); gra.wypadek({ typ: 'pieszy', wina: true }); }
  },
  /* fizyczne zderzenia: przeszkody stałe i pojazdy */
  zderzenia(dt) {
    if (sciana.S || mgs.y > 3.4) return; const g = gracz, V = Math.abs(g.v);
    /* przy dużej prędkości sprawdzamy też drogę między klatkami, żeby nie przelecieć przez ścianę */
    if (V * dt > .45 && !g.duch) { const n = Math.ceil(V * dt / .4), dx = Math.cos(g.kv) * g.v * dt, dz = Math.sin(g.kv) * g.v * dt; szuk: for (let i = n - 1; i > 0; i--) { const f = i / n, e = { x: g.x - dx * f, z: g.z - dz * f, k: g.k, dl: g.dl, sz: g.sz }; for (const [x, z, r] of kola3(e)) for (const q of przeszkodyPrzy(x, z)) if (!q.znak && !q.plot && !(q.park && bean.y > 1.35) && !pancer.miekki(q) && wypchnij(q, x, z, r * .94, g.wys || 0)) { g.x = e.x; g.z = e.z; break szuk; } } }
    for (const [x, z, r] of kola3(g)) for (const q of przeszkodyPrzy(x, z)) {
      if (bean.y > 1.35 && (q.park || q.znak || q.plot || pancer.miekki(q))) continue;
      const mur = jestMurem(q), mk = pancer.miekki(q), p = wypchnij(q, x, z, r * .94 + (mk ? pancer.korona(q) : 0) - (mur && skutki.mury.length ? skutki.gleb(x, z) : 0), g.wys || 0); if (!p) continue; if (q.dom && g.bean && sciana.wjedz(q)) return; if (mk) { pancer.taranuj(q, x, z); if (!ciezki(g) && !gra.crash && this.kolT <= 0) { this.kolT = .5; this.blad('przeszkoda', { opis: '— drzewko' }, 5); } continue; } const l = Math.hypot(...p) || 1, nx = p[0] / l, nz = p[1] / l;
      if (q.znak && V > (ciezki(g) ? .3 : q.znak.plot ? 4.5 : 2.6)) { const pl = q.znak.plot; if (pl) deski(q.x, q.z, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v, pl === 3); przewrocZnak(q.znak, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v); g.v *= g.wielki ? 1 : ciezki(g) ? .99 : pl ? .8 : .86; gra.wstrzas = Math.min(.6, V / 18); this.kolT = .5; this.blad('przeszkoda', { opis: pl ? '— ogrodzenie' : '— znak drogowy' }, 5); continue; }
      if (mur) { /* ściana się wgniata i pochłania uderzenie, auto nie odskakuje jak piłka */
        const A = brylaGracza(g), vn = -(A.vx * nx + A.vz * nz), gl0 = skutki.gleb(x, z), gl = vn > 1.2 ? skutki.mur(q, x - nx * r * .94, z - nz * r * .94, nx, nz, ciezki(g) ? vn * 2 + 4 : vn, g.G.userData.kol) : 0, luz = Math.max(0, gl - gl0), cof = Math.max(0, Math.hypot(...p) - luz); g.x += nx * cof; g.z += nz * cof; const wn = odbij(A, null, x - nx * r, z - nz * r, nx, nz, luz > .05 ? -.22 : .02); if (wn < .05) continue; const vt = -A.vx * nz + A.vz * nx, tr = Math.sign(vt) * Math.min(Math.abs(vt), wn * .45); A.vx += tr * nz; A.vz -= tr * nx; A.om *= .6; g.nadaj(A.vx, A.vz, A.om);
        if (wn > .8 && this.kolT <= 0) { this.kolT = .35; dzwiek.stuk(Math.min(1, wn / 9)); gra.wstrzas = Math.min(1.1, wn / 8); if (wn > 1.6) { iskry(x - nx * r, .6, z - nz * r, nx, nz, wn * .7); wgniec(g.G.userData, x - nx * r, z - nz * r, nx, nz, g.x, g.z, g.k, wn * 1.35); odpadaZAuta(g.G.userData, g, x - nx * r, z - nz * r, nx, nz, wn, 0, 0); if (wn > 8) peknijSzyba(g.G.userData, rozrzut(.7), wn > 13); g.uszk = (g.uszk || 0) + wn * .9; } if (wn > 2.2) this.blad('przeszkoda', { opis: '— budynek' }, 5); if (wn > 9) gra.wypadek({ typ: 'przeszkoda', wina: true, v: wn }); } continue; }
      g.x += p[0]; g.z += p[1]; const A = brylaGracza(g), wn = odbij(A, null, x - nx * r, z - nz * r, nx, nz, V > 3 ? .16 : 0); if (wn < .05) continue; g.nadaj(A.vx, A.vz, A.om);
      if (wn > .8 && this.kolT <= 0) { this.kolT = .5; dzwiek.stuk(Math.min(1, wn / 11)); gra.wstrzas = Math.min(1, wn / 9); if (q.drzewo && wn > 3) liscie(q.x, q.z, wn); if (wn > 2.2) { iskry(x - nx * r, .6, z - nz * r, nx, nz, wn); wgniec(g.G.userData, x - nx * r, z - nz * r, nx, nz, g.x, g.z, g.k, wn); g.uszk = (g.uszk || 0) + wn * .7; this.blad('przeszkoda', null, 5); if (wn > 9) gra.wypadek({ typ: 'przeszkoda', wina: true, v: wn }); } }
    }
    const lista = ruch.auta.filter(q => q.rodzaj !== 'rower'); for (const t of ruch.tramy) lista.push(...t.czl); if (ruch.pociag) lista.push(...ruch.pociag.czl);
    for (const q of lista) {
      if (ciezki(g) && (q.zgZ || doZgniecenia(q)) && !(g.wielki && V <= .5 && q.bean && !q.wrak)) continue;
      if (bean.y && bean.nad(q) || q.yF > 1.45) continue; if (Math.abs(q.x - g.x) > 14 || Math.abs(q.z - g.z) > 14 || q.wy !== undefined && Math.abs(q.wy - (g.wys || 0) + bean.y) > 2.4) continue; const naj = styk(g, q); if (!naj) continue; if ((g.bean || johnny.bezkarne()) && q.tor) { if (q.fik && q.fik.etap !== 'lezy') continue; if (!q.fik && Math.abs(g.v) > 2.5 && bean.staranuj(q)) continue; } const l = Math.hypot(...naj) || 1, nx = naj[0] / l, nz = naj[1] / l, A = brylaGracza(g), B = brylaPojazdu(q), b0 = [B.vx, B.vz], [px, pz] = punktStyku(g, q); const vg = Math.abs(g.v), przed = (q.x - g.x) * Math.cos(g.k) + (q.z - g.z) * Math.sin(g.k); g.x += naj[0]; g.z += naj[1];
      const sila = odbij(A, B, px, pz, nx, nz, .18); if (sila < .05) continue; g.nadaj(A.vx, A.vz, A.om); if (sila < .6) continue; if (q.bean && q.tor && !q.wrak && g.mgs && sila > 5) beanRuch.zmiazdz(q, B, B.vx - b0[0], B.vz - b0[1], px, pz, -nx, -nz, sila); else if (q.bean && q.tor && !q.wrak) { if (sila > 1) { beanRuch.oberwal(q, B, B.vx - b0[0], B.vz - b0[1], sila); wgniec(q.G.userData, px, pz, -nx, -nz, q.x, q.z, q.k, sila * .6); } } else if (q.tor && (sila > 1.4 || q.wrak)) { rozbij(q, B, B.vx - b0[0], B.vz - b0[1]); wgniec(q.G.userData, px, pz, -nx, -nz, q.x, q.z, q.k, sila); } else if (q.tor) { q.v *= .3; q.a = -4; }
      if (this.kolT > 0) continue; if (g.bean && q.tor) { this.kolT = .3; dzwiek.stuk(Math.min(1, sila / 11)); continue; } this.kolT = .6; dzwiek.stuk(Math.min(1, sila / 11)); gra.wstrzas = Math.min(1, sila / 9); if (sila > 6) { odpadaZAuta(g.G.userData, g, px, pz, nx, nz, sila, A.vx, A.vz); if (q.G) odpadaZAuta(q.G.userData, q, px, pz, -nx, -nz, sila, B.vx, B.vz); if (sila > 9) { if (przed > 0) peknijSzyba(g.G.userData, rozrzut(.7), sila > 15); if (q.G) peknijSzyba(q.G.userData, rozrzut(.7), sila > 15); } } if (gra.crash) crash.uderzenie(q, sila, px, pz); if (sila > 1.4) { iskry(px, .65, pz, nx, nz, sila); wgniec(g.G.userData, px, pz, nx, nz, g.x, g.z, g.k, sila); g.uszk = (g.uszk || 0) + sila * .7; if (q.tor && Math.hypot(q.x - g.x, q.z - g.z) < 30) setTimeout(() => { if (gra.stan !== 'menu') dzwiek.klaks(8); }, 900); }
      const wTyl = przed < -g.dl * .3 && Math.cos(kat(q.k - g.k)) > .6, szyn = q.m, wina = szyn || !(wTyl || vg < .4 || q.winny); if (wina) this.blad('kolizja', { opis: szyn ? '— pojazd szynowy' : '' }, 6); gra.wypadek({ typ: szyn ? 'szynowy' : wTyl ? 'tyl' : vg < .4 ? 'postoj' : 'auto', wina, v: sila, zpierw: this.wlot && gra.czas - this.wlot.t < 6 ? this.wlot.we.regula : null });
    }
    razem.zderzenia(dt);
  },
  luk(dt) {
    const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k), T = PLAC.tor; let zle = false; for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = g.x + c * a * (g.dl / 2 - .12) - s * b * (g.sz / 2 - .05), z = g.z + s * a * (g.dl / 2 - .12) + c * b * (g.sz / 2 - .05); let m = 1e9; for (let i = 0; i < T.L; i += .8) { const p = T.at(i), d = Math.hypot(p.x - x, p.z - z); if (d < m) m = d; } if (m > PLAC.pol + .12) zle = true; } if (zle) this.blad('linia', null, 5); this.zderzenia(dt);
  }
};
