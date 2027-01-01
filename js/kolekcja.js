/* ============================================================
   KOLEKCJA AUT — po wyjściu z auta (F) można wsiąść do innego:
   do stojącego na parkingu, zaparkowanego przy ulicy albo do auta,
   które zatrzymało się na drodze. Takie auto trafia do kolekcji
   i od tej pory można je wybrać w ustawieniach albo w pauzie.
   Elkę, Porsche, nowe modele (BMW X4, Hyundai i20 i inne) oraz zebrane auta ma każdy. Czołg, helikopter, auto
   Mr. Beana, auto Johnny'ego Englisha, radiowóz i niebieskie auto na trzech kołach ma tylko administrator.
   Auto w kolekcji to napis „typ|kolor|dodatek”, np. „mini|14240570|”.
   ============================================================ */
'use strict';
TRYBY_AUT.push('autoK');
const KOL_NAZWY = { hatch: 'Hatchback', sedan: 'Sedan', kombi: 'Kombi', suv: 'SUV', mini: 'Małe miejskie', elektryk: 'Elektryczne', limuzyna: 'Limuzyna', minivan: 'Minivan', terenowka: 'Terenówka', coupe: 'Coupé', pickup: 'Pickup', kometa: 'Sportowe', kabrio: 'Kabriolet', dostawczy: 'Dostawcze', porsche: 'Porsche', trzyk: 'Niebieskie na trzech kołach', bmwx4: 'BMW X4', i20: 'Hyundai i20', octavia: 'Skoda Octavia', fiat500: 'Fiat 500', mustang: 'Ford Mustang', aston: 'Auto Johnny\'ego Englisha', radiowoz: 'Radiowóz' }, KOL_TYPY = Object.keys(KOL_NAZWY), KOL_DOD = ['', 'taxi', 'kurier'];
/* jak bardzo auto jest sportowe (0 to zwykłe auto, 1 to superauto) i ile traci na trawie */
const KOL_OSIAGI = { hatch: [.04, .9], sedan: [.12, .9], kombi: [.08, .85], suv: [.14, .6], mini: [.06, .9], elektryk: [.8, .8], limuzyna: [.4, .9], minivan: [.02, .9], terenowka: [.12, .3], coupe: [.62, .9], pickup: [.16, .4], kometa: [.92, .9], kabrio: [.52, .9], dostawczy: [-.08, .9], trzyk: [-.12, 1.1], bmwx4: [.5, .6], i20: [.08, .9], octavia: [.2, .9], fiat500: [.02, .95], mustang: [.78, .8], aston: [1, .5], radiowoz: [1, .5] };
const KOL_MAX = 30, KOL_ELEKTRYK = 'elektryk|' + 0xe8e8e4 + '|', KOL_PORSCHE = 'porsche|' + SUV_KOLOR + '|', KOL_TRZYK = 'trzyk|' + TRZYK_KOL + '|', KOL_JOHNNY = 'aston|' + 0x3c434b + '|', KOL_RADIO = 'radiowoz|' + 0xdfe3e6 + '|';
/* prawdziwe modele, które każdy ma od razu */
const KOL_NOWE = [['bmwx4', 0xb3161c], ['i20', 0x2f6fb4], ['mustang', 0xe8a80f], ['octavia', 0x1f4a38], ['fiat500', 0xa9d3c4]].map(q => q.join('|') + '|');
if (zapis.ust.porsche) zapis.ust.autoK = KOL_PORSCHE; delete zapis.ust.porsche;
/* co umieją pojazdy administratora */
const KOL_OPIS = { czolg: 'Spacja odpala działo. Czołg zgniata auta, burzy budynki, płoty i latarnie, a przez rzekę przepływa.', heli: 'W i S to lot do przodu i do tyłu, A i D obrót, E w górę, Q w dół. Spacja strzela, a B zrzuca bombę.', bean: '1: rakiety z reflektorów. 2: wielka bomba spod maski. 3: dym wypycha auto nad auto z przodu. Auto, w które wjedziesz, robi salto.', mgs: 'Auto z przyszłości: pad zamiast kierownicy, jazda bokiem i po wodzie. Spacja: ultra sprint do 475 km/h. 1: lot. 2: pociski. 3: niewidzialność. 4: antygrawitacja. 5: tarcza. 6: zielona fala. 7: autopilot. 8: gigant. 9: konwój hologramów.', [KOL_RADIO]: 'Najszybsze auto w grze: 490 km/h, a z nitro (spacja) ponad 570. 1: światła i syrena, wszyscy zjeżdżają. 2: zatrzymaj auto z celownika. 3: pocisk, który zabiera moce. 4: kolczatka. 5: wsparcie, które taranuje auto z celownika. 6: fotoradar. 7: magnes. 8: megafon. 9: helikopter.', [KOL_JOHNNY]: 'Klasyczne auto agenta: ponad 430 km/h, a z turbo (spacja) 500. 1: rakiety. 2: olej na drodze. 3: czas stoi. 4: disco. 5: katapulta. Gdy wysiądziesz, masz pistolet: P celuje, a potem strzela.', [KOL_TRZYK]: 'Małe niebieskie auto na trzech kołach. Jest powolne, a w Łodzi szuka go Mr. Bean.', [KOL_PORSCHE]: 'Najszybsze auto, jakie ma każdy: ponad 300 km/h. Drzwi otwierają się do góry, a za kierownicą masz garnitur.', [KOL_NOWE[0]]: 'Czerwony SUV ze ściętym dachem. Mocny i dobrze trzyma się drogi.', [KOL_NOWE[1]]: 'Małe, zwinne auto do miasta.', [KOL_NOWE[2]]: 'Amerykańskie sportowe auto. Bardzo szybko rusza.', [KOL_NOWE[3]]: 'Duże, wygodne auto na dalekie trasy.', [KOL_NOWE[4]]: 'Najmniejsze z nowych aut. Zaparkujesz nim prawie wszędzie.' };
const kolekcja = {
  M: new Map(), zost: [], nowe: '', mini: new Map(), kolejka: [], tN: 0,
  /* ---------- zapis ---------- */
  czytaj(s) { const [t, k, d] = String(s || '').split('|'), kol = Math.round(+k); return KOL_TYPY.includes(t) && kol >= 0 && kol <= 0xffffff && KOL_DOD.includes(d || '') ? { t, kol, d: d || '' } : null; },
  lista() { const u = zapis.ust; if (!Array.isArray(u.kolekcja)) u.kolekcja = [KOL_ELEKTRYK]; return u.kolekcja.filter(s => this.czytaj(s)); },
  wybrane() { const s = zapis.ust.autoK; return s && this.czytaj(s) && this.wolno(s) && !this.naKod(s) ? s : ''; },
  /* czołg zostaje tam, gdzie choć raz zalogował się administrator, reszta tylko przy zalogowanym */
  wolno: s => s === 'czolg' ? !!zapis.ust.ukryte : s === 'heli' || s === 'bean' || s === 'mgs' || /^(trzyk|aston|radiowoz)/.test(s) ? admin.jest() : true,
  /* auto z przyszłości i radiowóz trzeba jeszcze odblokować kodem */
  doKodu: s => s === 'mgs' ? 'mgs' : String(s).startsWith('radiowoz') ? 'radiowoz' : '',
  naKod(s) { const a = this.doKodu(s); return !!a && !mgsKod.jest(a); },
  /* wszystko, co można teraz wybrać */
  wszystkie() { return [...new Set(['elka', KOL_PORSCHE, ...KOL_NOWE, KOL_RADIO, KOL_JOHNNY, 'mgs', 'bean', KOL_TRZYK, 'czolg', 'heli', ...this.lista()])].filter(s => this.wolno(s)); },
  wybor() { const u = zapis.ust; return ['heli', 'czolg', 'bean', 'mgs'].find(k => u[k] && this.wolno(k) && !this.naKod(k)) || this.wybrane() || 'elka'; },
  nazwa(s) { if (!s || s === 'elka') return 'Elka'; if (s === 'bean') return 'Auto Mr. Beana'; if (s === 'mgs') return 'MGS Vision'; if (s === 'czolg') return 'Czołg'; if (s === 'heli') return 'Helikopter'; const a = this.czytaj(s); return !a ? '' : a.d === 'taxi' ? 'Taksówka' : a.d === 'kurier' ? 'Auto kuriera' : KOL_NAZWY[a.t]; },
  /* z jakiego wpisu powstało auto stojące na ulicy */
  zG(G) { const U = G.userData; return U.typ && KOL_TYPY.includes(U.typ) ? U.typ + '|' + (U.kol || 0) + '|' + (KOL_DOD.includes(U.dod || '') ? U.dod || '' : '') : ''; },
  gdzie: () => { const L = gra.lekcja; return !!L && !L.egzamin && !L.szalona && !naPlacu() && !['gorka', 'kontrola', 'parking', 'zawracanie', 'garaz'].includes(gra.typ); },
  porsche() { return this.wybrane().startsWith('porsche') && this.gdzie(); },
  moze() { const s = this.wybrane(); return !!s && !s.startsWith('porsche') && this.gdzie() && !heli.moze() && !pancer.moze() && !prywatne.moze() && !bean.moze() && !mgs.moze(); },
  /* ---------- model, w którym siedzi gracz ---------- */
  buduj(s) { if (s === 'bean') return zrobAuto('bean', BEAN_KOL); if (s === 'mgs') return zrobAuto('mgs', MGS_KOL); if (s === 'czolg') return zrobWozCzolgu(gracz.zwykle); if (s === 'heli') return zrobHeli(gracz.zwykle); const a = this.czytaj(s), G = zrobAuto(a.t, a.kol, a.d || undefined); this.kola(G); return G; },
  /* auta z ulicy mają koła połączone osią; przednie muszą skręcać osobno */
  kola(G) {
    const U = G.userData, t = U.t; if (U.kola.some(w => w.q !== w.k)) return; for (const w of U.kola) G.remove(w.k); U.kola = []; const sr = t.sr || .2, g = geoKolo(t.kolo, sr, 0, FELGI[U.typ] || 0);
    for (const x of t.os) for (const z of [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(g, MATP.kolo); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, z * (t.sz / 2 - .035 - sr / 2)); G.add(q); U.kola.push({ q, k, przod: x > 0 }); }
  },
  model(s) {
    let G = this.M.get(s); if (G) return G; G = this.buduj(s); const U = G.userData, A = gracz.zwykle.userData, c = U.nadwozie; for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A[k]; c.geometry = c.geometry.clone(); c.geometry.userData = {}; U.kolekcja = s; G.visible = false; scena.add(G); this.M.set(s, G); return G;
  },
  osiagi(s) { if (this.czytaj(s).t === 'aston') return OSIAGI.johnny; if (this.czytaj(s).t === 'radiowoz') return OSIAGI.radiowoz; const [f, trawa] = KOL_OSIAGI[this.czytaj(s).t] || [0, .9], A = OSIAGI.zwykle, B = OSIAGI.sport, o = { gran: f > .3 ? lerp(8, 13, f) : 0, trawa }; for (const k of ['moc', 'mu', 'prz', 'ciag', 'opor', 'zm']) o[k] = lerp(A[k], B[k], f); return o; },
  /* wspólne wnętrze jest zrobione pod elkę: w innym aucie przesuwa się tak, żeby fotel był przy drzwiach, a deska pod szybą */
  dx(G) { const U = G.userData; return U.mgs ? mgs.X : (U.kolekcja || U.elka || U.porsche) && !U.t.trzy ? drzwi.pudlo(U).x0 + .42 : 0; }, /* gdzie siedzi człowiek przy otwartych drzwiach */ dxO(G) { return this.dx(G) + (G.userData.t.wnX || 0); }, dy(G) { const U = G.userData; return U.mgs ? mgs.Y : U.kolekcja || U.elka || U.porsche ? kl(U.t.pas - .93, -.1, .3) : 0; },
  maska() { const t = gracz.G.userData.t; return [t.kab[0] - .22, t.pas + .33]; },
  wystroj(s) {
    const a = s ? this.czytaj(s).t : '', M = kabina.M, k = { elektryk: [2.3, 2.3, 2.25], limuzyna: [2.1, 1.3, .75], kometa: [1.9, .5, .45], kabrio: [2, 1.35, .85], coupe: [.8, .8, .85] }[a] || [1, 1, 1]; M.skora.color.setRGB(...k); johnny.wystroj(a === 'aston'); radiowoz.wystroj(a === 'radiowoz'); if (!this.D) { if (!s) return; const D = this.D = new THREE.Mesh(new THREE.CircleGeometry(.0185, 32), new THREE.MeshStandardMaterial({ color: kolLin(0x1a1c1f), roughness: .45 })); D.position.set(0, .002, .0083); gracz.zwykle.userData.kierownica.add(D); } this.D.visible = !!s;
  },
  przesiadka(s) {
    const g = gracz; if ((g.kolek || '') === (s || '')) return; if (g.kolek) { const u = g.G.userData.nadwozie.geometry.userData; if (u.ixK) g.G.userData.nadwozie.geometry.setIndex(u.ix0); g.kolek = ''; g.zamien(g.zwykle, OSIAGI.zwykle); } if (s) { if (g.sport) g.tryb(false); g.kolek = s; g.zamien(this.model(s), this.osiagi(s)); } this.wystroj(s); johnny.przesiadka(String(s || '').startsWith('aston')); radiowoz.przesiadka(String(s || '').startsWith('radiowoz'));
  },
  /* na starcie jazdy i po wyborze innego auta w pauzie */
  ustaw(start) {
    const s = this.moze() ? this.wybrane() : '', byl = gracz.kolek || ''; this.przesiadka(s); if (byl === s || start) return; if (!gracz.czolg && !gracz.heli) gracz.manual = zapis.ust.skrzynia === 'man' && !gracz.johnny && !gracz.patrol; gracz.wsteczny = false; gracz.bieg = gracz.nowy = 1; gracz.G.visible = true; dymTrybu(gracz); ustawKamere(gra.kamera); if (s) { dzwiek.start(); if (gracz.johnny) { johnny.fanfara(); ui.komunikat(johnny.powitanie(), 'ok', 6500); } else if (gracz.patrol) ui.komunikat(radiowoz.powitanie(), 'ok', 7000); else ui.komunikat([this.nazwa(s), 'Miłej jazdy.'], 'ok', 3200); }
  },
  /* s: 'elka', 'bean', 'mgs', 'czolg', 'heli' albo wpis z kolekcji */
  zapamietaj(s) { const u = zapis.ust; if (!this.wolno(s) || this.naKod(s)) return; tylkoTryb('autoK'); u.autoK = this.czytaj(s) ? s : ''; if (TRYBY_AUT.includes(s)) u[s] = true; zapisz(); },
  teraz() { const g = gracz; return g.bean ? 'bean' : g.mgs ? 'mgs' : g.porsche ? KOL_PORSCHE : g.kolek || 'elka'; },
  /* ---------- wsiadanie do innego auta ---------- */
  odl(x, z, k, dl, sz) { const g = gracz, dx = g.x - x, dz = g.z - z, c = Math.cos(k), s = Math.sin(k); return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - dl / 2), Math.max(0, Math.abs(-dx * s + dz * c) - sz / 2)); },
  /* najbliższe auto w zasięgu ręki, poza tym, którym gracz przyjechał */
  przy() {
    const g = gracz; let n = null; const we = (d, T) => { if (d < 1.5 && (!n || d < n.d)) n = Object.assign(T, { d }); };
    for (const p of ruch.auta) if (!p.vr && p.dl && Math.abs(p.x - g.x) < 9 && Math.abs(p.z - g.z) < 9) we(this.odl(p.x, p.z, p.k, p.dl, p.sz), { p, G: p.G });
    for (const q of przeszkodyPrzy(g.x, g.z)) if (q.park) we(this.odl(q.x, q.z, q.k, q.w, q.d), { q }); for (const e of this.zost) we(this.odl(e.x, e.z, e.k, e.dl, e.sz), { e }); if (n && n.d > this.odlMoje()) return null; return n;
  },
  odlMoje() { const A = pieszo.A; return A ? this.odl(A.x, A.z, A.k, A.dl, A.sz) : 99; },
  /* model zaparkowanego auta da się poznać bez ruszania go z miejsca */
  wpisParkingu(q) { if (q.c && q.c.parking) { const e = q.c.parking.find(e => Math.abs(e[0] - q.x) < .02 && Math.abs(e[1] - q.z) < .02); if (!e) return ''; const i = LPtyp(e[0], e[1], e[4]); return i < L_TYPY.length ? L_TYPY[i] + '|' + LPkolor(e[0], e[1], e[4]) + '|' : 'word'; } const G = autaParking.find(a => Math.abs(a.position.x - q.x) < .02 && Math.abs(a.position.z - q.z) < .02); return G ? this.zG(G) : ''; },
  wpis(T) { return T.e ? T.e.s : T.q ? this.wpisParkingu(T.q) : this.zG(T.p.G); },
  czemuNie(T) {
    if (T.e) return this.naKod(T.e.s) ? 'To auto otwiera się tylko na kod.' : ''; if (T.p) { const p = T.p, r = p.rodzaj, w = RODZAJE_A[Math.floor((p.wyg || 0) / 1e6)]; if (p.wrak || p.rozw || p.zgZ || p.fik) return 'To auto jest rozbite.'; if (w === 'bean' || p.G.userData.bean) return 'Mr. Bean nikomu nie odda swojego auta.'; if (w === 'policja' || p.G.userData.dod === 'policja' || w === 'karetka' || r === 'karetka') return 'To auto służb. Nie można do niego wsiąść.'; if (!this.wolno(this.wpis(T))) return 'To auto jest zamknięte.'; if (!this.wpis(T)) return 'Na takie auto potrzebujesz innego prawa jazdy.'; if (p.scenka) return 'Ten kierowca nie otwiera drzwi.'; if (Math.abs(p.v) > 2) return 'Poczekaj, aż to auto się zatrzyma.'; return ''; }
    const s = this.wpis(T); return s === 'word' ? 'To auto egzaminacyjne. Jest zamknięte.' : s ? '' : 'To auto jest zamknięte.';
  },
  wsiadz(T) {
    const nie = this.czemuNie(T); if (nie) { ui.komunikat(nie, 'zle', 2600); dzwiek.ton(320, .07, .05, 'square'); return false; } const g = gracz, st0 = pieszo.A, s = this.wpis(T), sport = g.sport, sG = g.G, sS = this.teraz(); let x, z, k, wy;
    if (T.p) { const p = T.p; x = p.x; z = p.z; k = p.k; wy = p.wy || 0; if (p.obcy) wspolny.wez(p); usun(p); } else if (T.q) { const p = pancer.zParkingu(T.q); if (!p) return false; x = p.x; z = p.z; k = p.k; wy = p.y || 0; p.usuniety = true; scena.remove(p.G); pancer.lista.delete(p); } else { ({ x, z, k, wy } = T.e); this.usunZost(T.e); }
    if (sport) g.tryb(false); this.zapamietaj(s); bean.przesiadka(false); mgs.przesiadka(false); prywatne.przesiadka(false); this.przesiadka(''); if (s === 'bean') bean.przesiadka(true); else if (s === 'mgs') mgs.przesiadka(true); else if (s.startsWith('porsche')) prywatne.przesiadka(true); else if (s !== 'elka') this.przesiadka(s);
    const G = g.G, U = G.userData; for (const e of [...this.zost]) if (e.G === G) this.usunZost(e); g.zm = 1; g.dl = PIESZO.dl; g.sz = PIESZO.sz; G.scale.set(1, 1, 1); G.visible = true; G.position.set(x, wy, z); G.rotation.set(0, -k, 0, 'YXZ'); U.nadwozie.rotation.set(0, 0, 0); pieszo.wylaczSwiatla(U);
    /* auto, którym gracz przyjechał, zostaje tam, gdzie stało */
    ruch.goscie = ruch.goscie.filter(q => q !== st0); autoZyje.zostaw(st0); if (!sport && sG !== G) { sG.visible = true; this.zost.push(Object.assign({}, st0, { G: sG, s: sS, zostaje: true, rej: mojaRej() })); } pieszo.A = { x, z, k, kv: k, v: 0, dl: U.dl, sz: U.sz, wys: wy, wy, G, moje: true, d: 0, dx: this.dxO(G), dy: this.dy(G) }; Object.assign(pieszo.zapis, { dl: U.dl, sz: U.sz, wysC: 0, manual: zapis.ust.skrzynia === 'man' && !g.bean && !g.mgs && !g.johnny && !g.patrol });
    this.nowe = s; pieszo.dodajAuto(); pieszo.wroc(); autoZyje.przesiadka(pieszo.A); return true;
  },
  /* gracz usiadł za kierownicą */
  wsiadl() {
    const s = this.nowe; this.nowe = ''; if (!s) return; const a = this.czytaj(s), l = this.lista(); if (!a || this.wszystkie().includes(s)) { ui.komunikat([this.nazwa(s), 'To auto jest już w Twojej kolekcji.'], 'ok', 3000); return; } l.push(s); while (l.length > KOL_MAX) l.splice(l.findIndex(q => q !== s), 1); zapis.ust.kolekcja = l; zapisz(); ui.komunikat(['Nowe auto w kolekcji: ' + this.nazwa(s), 'Zmienisz auto w pauzie albo w ustawieniach.'], 'ok', 5200); dzwiek.ton(660, .1, .09, 'triangle'); setTimeout(() => dzwiek.ton(990, .16, .09, 'triangle'), 110);
  },
  usunZost(e) { const i = this.zost.indexOf(e); if (i >= 0) this.zost.splice(i, 1); ruch.goscie = ruch.goscie.filter(q => q !== e); if (e.G !== gracz.G) e.G.visible = false; },
  /* zostawione auta stoją jeszcze przez chwilę, a potem znikają, gdy nikt nie patrzy */
  krok() {
    if (!this.zost.length) return; const g = gracz; for (const e of [...this.zost]) { const dx = e.x - g.x, dz = e.z - g.z, d = Math.hypot(dx, dz); if (e.G === g.G || d > 170 || d > 90 && !g.pieszo && dx * Math.cos(g.k) + dz * Math.sin(g.k) < 0) this.usunZost(e); else if (!ruch.goscie.includes(e)) ruch.goscie.push(e); }
  },
  czysc() { for (const e of [...this.zost]) this.usunZost(e); this.nowe = ''; },
  /* ---------- wybór w menu ---------- */
  siatka() {
    const t = this.wybor(); return `<div class="kolek">${this.wszystkie().map(s => { const m = this.miniatura(s); return `<button type="button" data-ka="${s}" aria-pressed="${s === t}"><img alt="" width="240" height="140"${m ? ` src="${m}"` : ''}><span>${this.nazwa(s)}</span>${this.naKod(s) ? '<svg class="zamek" viewBox="0 0 24 24" role="img" aria-label="na kod"><path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v10h-13V10zm2.2 0h5.6V7.5a2.8 2.8 0 0 0-5.6 0z"/></svg>' : ''}</button>`; }).join('')}</div><p class="kolek-o" role="status">${this.opis(t)}</p>`;
  },
  opis: s => KOL_OPIS[s] || (s === KOL_ELEKTRYK ? 'Ciche i szybkie. Drzwi otwierają się do góry, a za kierownicą masz garnitur.' : s === 'elka' ? 'Zwykłe auto do nauki.' : 'Auto z Twojej kolekcji.'),
  karta() { return `<div class="kolek-w"><h2>Twoje auta</h2>${this.siatka()}<div class="rzad"><button type="button" class="przyc ziel" data-a="dowolna">Jedź</button></div><p class="cichy">Nowe auto dodasz w czasie jazdy: zatrzymaj się, naciśnij F, podejdź do innego auta i naciśnij F jeszcze raz. Na egzaminie i na placu zawsze jest elka.</p></div>`; },
  okno() { ui.okno(`<h2 id="okno-t">Twoje auta</h2>${this.siatka()}<div class="rzad"><button class="przyc" type="button" data-a="wznow">Jedź dalej</button><button class="przyc drugi" type="button" data-a="autaWroc">Wróć</button></div>`); },
  wybierz(s) {
    if (!this.wolno(s)) return; if (this.naKod(s)) { mgsKod.otworz(() => this.wybierz(s), this.doKodu(s)); return; } this.zapamietaj(s); if (gra.stan === 'pauza') { if (gracz.pieszo) pieszo.koniec(); ustalZasady(); pancer.ustaw(); crash.zmiana(); sedzia.vT = 0; } document.querySelectorAll('[data-ka]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ka === s)); document.querySelectorAll('.kolek-o').forEach(e => { e.textContent = this.opis(s); }); dzwiek.start(); dzwiek.bieg();
  },
  /* małe zdjęcia aut robi sama gra, po jednym na raz */
  miniatura(s) { const m = this.mini.get(s); if (m) return m; if (!this.kolejka.includes(s)) this.kolejka.push(s); if (!this.robi) { this.robi = true; setTimeout(() => this.zdjecia(), 30); } return ''; },
  zdjecia() { const s = this.kolejka.shift(); if (!s) { this.robi = false; return; } try { this.mini.set(s, this.zdjecie(s)); document.querySelectorAll('[data-ka]').forEach(b => { if (b.dataset.ka === s) b.querySelector('img').src = this.mini.get(s); }); } catch (e) { /* zostaje sama nazwa */ } setTimeout(() => this.zdjecia(), 12); },
  zdjecie(s, sk) {
    const W = Math.round(360 * (sk || 1)), H = Math.round(210 * (sk || 1)); if (!this.S) { const S = this.S = new THREE.Scene(); S.add(new THREE.HemisphereLight(0xffffff, 0x8a8f94, .75)); const l = new THREE.DirectionalLight(0xffffff, .9); l.position.set(4, 7, -5); S.add(l); this.K = new THREE.PerspectiveCamera(16, W / H, .5, 60); this.R = new THREE.WebGLRenderTarget(W, H); this.R.texture.encoding = render.outputEncoding; } this.R.setSize(W, H);
    const G = s === 'elka' ? zrobElke() : this.buduj(s), K = this.K, d = G.userData.dl; G.visible = true; if (G.userData.mg) G.userData.mg.po.visible = G.userData.mg.wi.visible = false; /* świetlnych smug nie da się zapisać na przezroczystym zdjęciu */ this.S.add(G); const wy = s === 'heli' ? 1.6 : s === 'czolg' ? 1 : .62, o = s === 'heli' || s === 'czolg' ? 1.2 : 1; K.position.set(d * 1.75 * o, d * .62 * o + .5, -d * 2.05 * o); K.lookAt(0, wy, 0); const B = new Uint8Array(W * H * 4), c = plotno(W, H), g = c.getContext('2d'), I = g.createImageData(W, H), sh = render.shadowMap.autoUpdate, kc = new THREE.Color(), al = render.getClearAlpha(); render.getClearColor(kc);
    WYS.ustaw(0, 0); render.shadowMap.autoUpdate = false; render.setClearColor(0x000000, 0); render.setRenderTarget(this.R); render.clear(); render.render(this.S, K); render.readRenderTargetPixels(this.R, 0, 0, W, H, B); render.setRenderTarget(null); render.setClearColor(kc, al); render.shadowMap.autoUpdate = sh; this.S.remove(G); for (let y = 0; y < H; y++) I.data.set(B.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); g.putImageData(I, 0, 0); return c.toDataURL('image/png');
  },
  /* ---------- multiplayer: inni widzą, jakim autem jedziesz ---------- */
  nadaj(dt) {
    if (razem.stan !== 'jest' || (this.tN -= dt) > 0) return; this.tN = 1.5; const a = gracz.kolek ? this.czytaj(gracz.kolek) : null, t = JSON.stringify(['k', a ? KOL_TYPY.indexOf(a.t) : -1, a ? a.kol : 0, a ? KOL_DOD.indexOf(a.d) : 0]); for (const id in razem.lacza) { const l = razem.lacza[id]; if (razem.polaczony(id) && l.kanal.bufferedAmount < 60000) try { l.kanal.send(t); } catch (e) { /* łącze właśnie się zamyka */ } }
  },
  odbierz(id, d) { const q = razem.goscie.find(e => e.id === id); if (!q || d.length !== 4 || !d.slice(1).every(Number.isInteger)) return; const s = d[1] < 0 ? '' : KOL_TYPY[d[1]] + '|' + d[2] + '|' + KOL_DOD[d[3]]; q.autoK = s && this.czytaj(s) ? s : ''; }
};
Object.assign(AKCJE, { auta: () => kolekcja.okno(), autaWroc: () => ui.pauza() });
document.addEventListener('click', e => { const b = e.target.closest('[data-ka]'); if (b) kolekcja.wybierz(b.dataset.ka); });
