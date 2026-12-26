/* ============================================================
   MANEWRY — zawracanie na trzy razy i wjazd tyłem do garażu.
   Każdy ma własne podpowiedzi i własną ocenę.
   ============================================================ */
'use strict';
Object.assign(BLEDY, {
  wlaczanieE: ['Zbyt wolne włączenie się do ruchu', 15, 0, 0, 0, 'Pas rozbiegowy służy do rozpędzenia się. Włączaj się z prędkością zbliżoną do innych, około 90 km/h.'],
  pasRozb: ['Zatrzymanie na pasie rozbiegowym', 15, 0, 0, 0, 'Bez rozpędu nie włączysz się bezpiecznie. Szukaj luki w czasie jazdy.'],
  awaryjny: ['Jazda pasem awaryjnym', 10, 0, 0, 0, 'Pas awaryjny jest dla aut, które się zepsuły, i dla służb ratunkowych.'],
  lewyPas: ['Niepotrzebna jazda lewym pasem', 8, 0, 0, 0, 'Lewy pas służy do wyprzedzania. Gdy prawy jest wolny, wracasz na prawy.'],
  odstepE: ['Zbyt mały odstęp', 10, 0, 0, 0, 'Na drodze ekspresowej odstęp w metrach to co najmniej połowa prędkości: przy 100 km/h jest to 50 m.'],
  hamowanieE: ['Hamowanie na pasie głównym przed zjazdem', 8, 0, 0, 0, 'Najpierw zjedź na pas wyłączania, a dopiero tam zwalniaj.'],
  zjazdE: ['Minięcie zjazdu', 10, 0, 0, 0, 'Prawy pas zajmij wcześniej, najpóźniej przy tablicy 500 m. Po minięciu zjazdu jedziesz do następnego, nigdy nie cofasz.'],
  kierunekP: ['Zmiana pasa bez kierunkowskazu', 5, 0, 0, 0, 'Najpierw lusterko i kierunkowskaz, a dopiero potem ruch w bok.'],
  kraweznik: ['Najechanie na krawężnik', 15, 0, 0, 0, 'Zatrzymaj się około pół metra przed krawężnikiem i dopiero zmień kierunek.'],
  ruchy: ['Zbyt wiele ruchów przy zawracaniu', 8, 0, 0, 0, 'Skręcaj kierownicą do oporu. Wystarczą trzy ruchy: przód, tył, przód.'],
  garaz: ['Otarcie o garaż', 20, 0, 0, 0, 'Jedź tyłem bardzo wolno i patrz na oba boki. Gdy robi się ciasno, podjedź do przodu i popraw.']
});
const naroza = g => { const c = Math.cos(g.k), s = Math.sin(g.k), t = []; for (const a of [-1, 1]) for (const b of [-1, 1]) t.push([g.x + c * a * g.dl / 2 - s * b * g.sz / 2, g.z + s * a * g.dl / 2 + c * b * g.sz / 2, a]); return t; };
/* cały obrys auta w prostokącie celu */
const calyWPolu = (g, x, z, k, dl, sz) => { const C = Math.cos(k), S = Math.sin(k); return naroza(g).every(([a, b]) => Math.abs((a - x) * C + (b - z) * S) < dl / 2 && Math.abs(-(a - x) * S + (b - z) * C) < sz / 2); };
/* liczy ruchy: przód, tył, przód… */
function liczRuchy(M, v) { const zn = v > .35 ? 1 : v < -.35 ? -1 : 0; if (zn && zn !== M.ostZ) { M.ostZ = zn; M.n++; } }

/* ---------- zawracanie na trzy razy ---------- */
const zawracanie = {
  lim: () => 50,
  ustaw() { const { o, zw } = odcinekMiedzy(...gra.start), s = gra.start[2], q = punktDrogi(o, zw, s, o.u.pol - 1.35), c = punktDrogi(o, -zw, o.L - s + 20, o.u.pas); Object.assign(this, { o, zw, s, k0: q.k, cel: c, n: 0, ostZ: 0, stoi: 0, mig: false, bylo: false, n5: false }); this.naPas(); ustawZnacznik(c.x, c.z, c.k, 11, 2.5); },
  naPas() { const q = punktDrogi(this.o, this.zw, this.s, this.o.u.pol - 1.35); gracz.ustaw(q.x, q.z, q.k); gracz.wys = 0; this.n = 0; this.ostZ = 0; this.mig = false; kamera.userData.nowa = true; },
  gdzie() { const g = gracz; let l = 9, p = 9; const O = this.o.os, r = najblizszaDroga(g.x, g.z, undefined, 30); if (!r || r.o !== this.o) return null; const q = O.at(r.s); for (const [x, z] of naroza(g)) { const b = (-(x - q.x) * Math.sin(q.k) + (z - q.z) * Math.cos(q.k)) * this.zw; l = Math.min(l, this.o.u.pol + b); p = Math.min(p, this.o.u.pol - b); } return { lewo: l, prawo: p, ob: Math.abs(kat(g.k - this.k0)) }; },
  sedz(dt) {
    const g = gracz, G = this.G = this.gdzie(); if (g.kier < 0) this.mig = true; if (!this.bylo && G && G.ob > .35) { this.bylo = true; if (!this.mig) sedzia.blad('kierunek', { opis: 'przed zawracaniem' }, 9); g.kier = 0; } if (G && Math.min(G.lewo, G.prawo) < -.12 && Math.abs(g.v) > .05) sedzia.blad('kraweznik', null, 6); liczRuchy(this, g.v); if (this.n > 5 && !this.n5) { this.n5 = true; sedzia.blad('ruchy', null, 9); } sedzia.kolT -= dt; sedzia.piesi(Math.abs(g.v)); sedzia.zderzenia(dt);
  },
  krok(dt) { const g = gracz, c = this.cel, w = calyWPolu(g, c.x, c.z, c.k, 12, 4.6) && Math.cos(g.k - c.k) > .85; this.stoi = w && Math.abs(g.v) < .12 ? this.stoi + dt : 0; if (this.stoi > .6) { zakoncz(true); return; } const q = punktDrogi(this.o, this.zw, this.s, 0); if (Math.hypot(g.x - q.x, g.z - q.z) > 62) { ui.komunikat('Wracamy na miejsce zawracania.'); this.naPas(); this.bylo = false; } },
  opis() {
    const G = this.G, g = gracz, d = ui.dotyk(), tyl = g.manual ? (d ? 'wrzuć R' : 'wrzuć R (klawisz B)') : 'przytrzymaj hamulec, włączy się R', prz = g.manual ? 'wrzuć 1' : 'dodaj gazu'; if (!G) return ['Wróć na ulicę', '']; if (G.ob > 2.15) return Math.abs(g.v) < .3 && g.nowy < 0 ? ['Teraz do przodu', prz + ' i skręć w lewo', 'prosto'] : ['Jedź prosto', 'i stań w zielonym polu', 'cel'];
    if (!g.v && this.n === 0 && g.kier >= 0) return ['Lewy kierunkowskaz', d ? 'strzałka na ekranie' : 'klawisz Q', 'lewo']; if (this.ostZ >= 0) return G.ob > .5 && G.lewo < 1.1 ? ['Stój', tyl, 'cel'] : ['Skręć w lewo do oporu', 'powoli, do krawężnika naprzeciwko', 'lewo']; return G.prawo < .9 ? ['Stój', prz + ' i skręć w lewo', 'cel'] : ['Cofaj', 'ze skrętem w prawo do oporu', 'zawracanie'];
  }
};

/* ---------- garaż na placu ---------- */
const GARAZ = { x: 2, z: 18.1, w: 3.3, d: 5.6, start: [-9, 8.4] };
function budujGaraz(x0, z0) {
  const G = GARAZ, R = new Rama(x0 + G.x, 0, z0 + G.z, 0), m = .25, W = G.w / 2 + m / 2; for (const x of [-W, W]) R.pudlo('mur', 0xb8694a, x, 0, 0, m, 2.6, G.d, {}); R.pudlo('mur', 0xa85c40, 0, 0, G.d / 2 - m / 2, G.w, 2.6, m, {}); R.pudlo('mur', 0x5a5f64, 0, 2.6, 0, G.w + m * 2 + .3, .2, G.d + .3, {}); R.pudlo('mur', 0xf3c72b, 0, 2.32, -G.d / 2 + .06, G.w, .28, .14, {}); for (const x of [-W, W]) R.pudlo('mur', 0xf3c72b, x, 0, -G.d / 2 - .02, m + .02, 1.2, .06, {}); R.pudlo('mur', 0xd9dadb, 0, 2.18, -G.d / 2 + .7, G.w, .08, 1.3, {}); wstega(partia('linie', x0, z0), [[x0 + G.x - G.w / 2, z0 + G.z - G.d / 2], [x0 + G.x + G.w / 2, z0 + G.z - G.d / 2]], () => [-.06, .06], .046, 0xf1f1ea, 9);
  for (const x of [-W, W]) dodajPrzeszkode({ x: x0 + G.x + x, z: z0 + G.z, k: 0, w: m, d: G.d, garaz: 1 }); dodajPrzeszkode({ x: x0 + G.x, z: z0 + G.z + G.d / 2 - m / 2, k: 0, w: G.w, d: m, garaz: 1 });
}
const garaz = {
  lim: () => 20,
  ustaw() { Object.assign(this, { n: 0, ostZ: 0, stoi: 0, przod: false }); this.naPas(); const q = GARAZ; ustawZnacznik(PLAC.x + q.x, PLAC.z + q.z - .15, Math.PI / 2, q.d - .5, q.w - .3); },
  naPas() { const q = GARAZ; gracz.ustaw(PLAC.x + q.start[0], PLAC.z + q.start[1], 0); poPlacu(gracz); this.n = 0; this.ostZ = 0; kamera.userData.nowa = true; },
  sedz(dt) { const g = gracz; liczRuchy(this, g.v); if (Math.abs(g.v) > .05) for (const [x, z, r] of kola3(g)) for (const q of przeszkodyPrzy(x, z)) if (q.garaz && wypchnij(q, x, z, r * .94)) sedzia.blad('garaz', null, 6); sedzia.kolT -= dt; sedzia.zderzenia(dt); },
  krok(dt) { const g = gracz, q = GARAZ, w = calyWPolu(g, PLAC.x + q.x, PLAC.z + q.z - .1, Math.PI / 2, q.d + .3, q.w + .2), tylem = Math.sin(g.k) < -.9; this.w = w; if (w && !tylem && !this.przod && Math.abs(g.v) < .2) { this.przod = true; ui.komunikat('Wjedź do garażu tyłem. Wyjedź i spróbuj od nowa.', 'zle', 4500); } if (!w) this.przod = false; this.stoi = w && tylem && Math.abs(g.v) < .12 ? this.stoi + dt : 0; if (this.stoi > .7) zakoncz(true); },
  opis() {
    const g = gracz, d = ui.dotyk(), x = g.x - PLAC.x - GARAZ.x, tyl = g.manual ? (d ? 'wrzuć R' : 'wrzuć R (klawisz B)') : 'przytrzymaj hamulec, włączy się R', ob = Math.abs(kat(g.k + Math.PI / 2)); if (this.w) return ['Stój', 'auto jest w garażu', 'cel']; if (this.ostZ < 0) return ob < .2 ? ['Prostuj koła', 'i cofaj powoli do końca', 'zawracanie'] : ['Cofaj', 'ze skrętem w prawo, tył idzie do garażu', 'zawracanie']; return x < 3.4 ? ['Miń garaż', 'jedź prosto i lekko w lewo', 'prosto'] : ['Stój', tyl, 'cel'];
  }
};
/* lekcje z własnym prowadzeniem; ekspres.js dopisuje się sam */
const MODULY = { zawracanie, garaz };
