/* ============================================================
   RACING MODE — osobny świat z superautami: garaż, wyścig z botami
   i online, okrążenia, wyniki. Do autoszkoły wraca się z garażu.
   ============================================================ */
'use strict';
Object.assign(zapis.ust, { wyscig: Object.assign({ auto: 'sokol', kolor: 0xc9141a, tor: 'dolina', okr: 3, rywale: 5, poziom: 'sredni', nick: '' }, zapis.ust.wyscig) });
if (!zapis.rekordy) zapis.rekordy = {};
const POZIOMY = { latwy: ['Łatwy', .74], sredni: ['Średni', .86], trudny: ['Trudny', .97] };
const IMIONA = ['Kuba', 'Zosia', 'Antek', 'Maja', 'Bartek', 'Ola', 'Franek', 'Lena', 'Igor', 'Hania'];
const wyscig = {
  T: null, faza: '', rywale: [], t: 0, online: false, wu: zapis.ust.wyscig,
  get tor() { return TORY.find(q => q.id === this.wu.tor) || TORY[0]; },
  /* ---------- wejście, garaż, wyjście ---------- */
  otworz() {
    const Z = document.getElementById('przejscie'); Z.hidden = false; void Z.offsetWidth; Z.className = 'idzie'; dzwiek.start(); dzwiek.wlacz(true); dzwiek.sport();
    setTimeout(() => { this.wejdz(); Z.className = 'schodzi'; setTimeout(() => { Z.hidden = true; Z.className = ''; }, ui.spokojnie ? 0 : 520); }, ui.spokojnie || gra.test ? 0 : 520);
  },
  wejdz() { zatrzymajRuch(); ui.$('menu').hidden = true; ui.$('okno').hidden = true; ui.$('hud').hidden = true; gra.stan = 'garaz'; gra.lekcja = JAZDA_DOWOLNA; gra.typ = ''; gra.duch = false; gra.trasa = []; gra.cicho = true; strzalki.visible = znacznik.visible = false; swiat.miasto.visible = false; this.garaz(); },
  wyjdz() {
    if (this.online) online.wyjdz(); this.sprzataj(); for (const T of TORY) if (T.G) T.G.visible = false; swiat.miasto.visible = true; this.T = null; this.faza = ''; ui.$('racing').hidden = true; document.body.classList.remove('noc-ui'); ui.$('okno-w').className = ''; ui.$('hud').hidden = true; ui.$('hud').classList.remove('tor'); gracz.duch = true; gracz.tryb(false); ustawKamere('za'); ustawPogode(zapis.ust.pogoda, zapis.ust.noc); gra.wroc = null; doMenu(); ui.karta('ust');
  },
  sprzataj() { for (const r of this.rywale) scena.remove(r.G); this.rywale = []; if (gracz) wyklep(gracz.G.userData); czyscEfekty(); },
  pokazTor(id) {
    const T = TORY.find(q => q.id === id) || TORY[0]; for (const q of TORY) if (q.G) q.G.visible = q === T; if (!T.G) budujTor(T); if (this.T === T && pogoda.wlasna === T.id) return; this.T = T; ustawPogode('slonce', T.noc, T.niebo); pogoda.wlasna = T.id; T.lampy.forEach(l => l.material.color.setRGB(.16, .03, .03));
  },
  /* auto gracza: model buduje się raz na typ i kolor */
  wezAuto() {
    const w = this.wu, A = superauto(w.auto), k = w.auto + w.kolor; this.modele = this.modele || {}; let G = this.modele[k]; if (!G) { G = this.modele[k] = zrobSuper(A.id, w.kolor, gracz.zwykle); G.visible = false; scena.add(G); } bean.przesiadka(false); mgs.przesiadka(false); prywatne.przesiadka(false); kolekcja.przesiadka(''); pancer.przesiadka(false); gracz.G.visible = true; gracz.sport = true; gracz.zamien(G, A.os); gracz.G.visible = true; gracz.zm = 1; gracz.duch = false;
  },
  garaz(k) {
    if (this.online && k !== 'online') { online.wyjdz(); this.online = false; } this.sprzataj(); gra.stan = 'garaz'; this.faza = 'garaz'; this.pokazTor(this.wu.tor); this.wezAuto(); if (gra.kamera === 'kabina') ustawKamere('za'); const q = this.T.petla.punkt(this.T.start - 26, 0); gracz.ustaw(q.x, q.z, q.k, true); gracz.wys = 0; gracz.pokaz(0); if (menuPrzes) { kamera.clearViewOffset(); menuPrzes = false; } kamera.near = .3; ui.$('hud').hidden = true; ui.$('okno').hidden = true; dzwiek.wlacz(false); racingUI.garaz(k);
  },
  kameraGarazu(dt) {
    this.kg = (this.kg === undefined ? .7 : this.kg) + (ui.spokojnie ? 0 : dt * .16); const g = gracz, W = innerWidth, H = innerHeight, szer = W > 820 || W >= 560 && H <= 520, r = szer ? 6.6 : 8.4; g.pokaz(0); g.G.userData.snop.visible = false; kamera.up.set(0, 1, 0); kamera.position.set(g.x + Math.cos(this.kg) * r, 1.75, g.z + Math.sin(this.kg) * r); kamera.lookAt(g.x, .62, g.z); if (Math.abs(kamera.fov - 42) > .01) { kamera.fov = 42; }
    if (szer) kamera.setViewOffset(W, H, Math.min(218, W * .17), 0, W, H); else kamera.setViewOffset(W, H, 0, H * .27, W, H); menuPrzes = true;
  },
  /* ---------- start wyścigu ---------- */
  start(rywale, numer, zaIle) {
    this.sprzataj(); this.pokazTor(this.online ? online.tor : this.wu.tor); this.wezAuto(); const T = this.T, P = T.petla; this.okr = this.online ? online.okr : this.wu.okr; this.t = 0; this.czasOkr = 0; this.okrazenia = []; this.wynik = null; this.zleT = 0; this.kolT = 0; this.rekord = zapis.rekordy[T.id] || 0; if (menuPrzes) { kamera.clearViewOffset(); menuPrzes = false; }
    const q = T.pole(numer), p = P.punkt(q.s, q.b); gracz.ustaw(p.x, p.z, p.k, true); gracz.wys = 0; gracz.awar = false; gracz.trzyma = false; gracz.bezWst = false; gracz.manual = zapis.ust.skrzynia === 'man'; if (gracz.manual) { gracz.bieg = gracz.nowy = 1; gracz.galka = [...KULISA[1]]; gracz.galka0 = KULISA[1]; } gracz.s = P.mod(q.s); gracz.post = q.s - T.start; gracz.bok = q.b; this.rywale = rywale; this.odl = zaIle === undefined ? 3.9 : zaIle; this.faza = 'odliczanie'; this.liczba = null; gra.stan = 'wyscig'; gra.wroc = 'wyscig'; gra.luzT = 0; gra.uszk = 0; ustawKamere(gra.kamera === 'gora' ? 'za' : gra.kamera); racingUI.jazda(); dzwiek.wlacz(true); ostT = performance.now();
  },
  zBotami() {
    this.online = false; const w = this.wu, T = TORY.find(q => q.id === w.tor) || TORY[0]; this.pokazTor(T.id); const n = w.rywale, f = POZIOMY[w.poziom][1], imiona = IMIONA.slice().sort(() => Math.random() - .5), auta = []; for (let i = 0; i < n; i++) auta.push(new Bot(T, i, imiona[i], f * (1 - i * .012))); this.start(auta, n);
  },
  odNowa() { if (this.online) return; this.zBotami(); },
  /* ---------- krok wyścigu ---------- */
  krok(dt) {
    const g = gracz, T = this.T, P = T.petla; if (gra.pilot) gra.pilot(); else czytajSterowanie(); if (this.online) online.krok(dt); if (this.menu || this.faza === 'meta') Object.assign(st, { gaz: 0, ham: this.faza === 'meta' ? .35 : .5, skret: this.faza === 'meta' ? this.prowadz() : 0, recz: false });
    if (this.faza === 'odliczanie') {
      this.odl = this.online ? online.zostalo() : this.odl - dt; const l = Math.ceil(this.odl); if (this.odl <= 3 && l !== this.liczba) { this.liczba = l; if (l > 0) { dzwiek.ton(520, .22, .16, 'triangle'); T.lampy.forEach((q, i) => { if (i < 4 - l) q.material.color.setRGB(2.4, .1, .06); }); racingUI.licznik(l); } } if (this.odl > 0) { const gaz = st.gaz; g.gaz += (gaz - g.gaz) * Math.min(1, dt * 6); g.obroty += (900 + g.gaz * 4600 - g.obroty) * Math.min(1, dt * 5); if (g.manual) g.krokSkrzyni(dt); this.kroki(dt, true); return; }
      this.faza = 'jazda'; this.t = Math.max(0, -this.odl); this.czasOkr = this.t; dzwiek.ton(1040, .5, .18, 'triangle'); T.lampy.forEach(q => q.material.color.setRGB(.1, 2.2, .3)); racingUI.licznik(0); setTimeout(() => T.lampy.forEach(q => q.material.color.setRGB(.16, .03, .03)), 2500);
    }
    if (this.faza === 'jazda' || this.faza === 'meta') this.t += dt; const poza = Math.abs(g.bok) > TOR_TARKA; g.krok(dt, st, poza); this.mury(g); this.kroki(dt); this.zderzenia(dt); this.postep(g); gra.dyst += Math.abs(g.v) * dt; efektyJazdy(g, dt, poza); pilnujSkrzyni(dt); this.kolT -= dt;
    if (this.faza === 'jazda') { this.czasOkr += dt; const o = Math.floor(g.post / P.L); if (o > this.okrazenia.length && g.post > 0) this.okrazenie(); const zle = Math.cos(g.k - P.at(g.s).k) < -.35 && g.v > 4; this.zleT = zle ? this.zleT + dt : 0; if (this.zleT > 1.1) { this.zleT = -4; ui.komunikat('Jedziesz pod prąd. Zawróć.', 'zle', 2600); } }
  },
  kroki(dt, stoi) { for (const r of this.rywale) r.krok(dt, stoi); },
  prowadz() { const g = gracz, q = this.T.petla.punkt(g.s + 10 + Math.abs(g.v) * .5, 0); return kl(kat(Math.atan2(q.z - g.z, q.x - g.x) - g.k) * 2.4, -1, 1); },
  postep(g) { const P = this.T.petla, r = P.rzut(g.x, g.z, g.s); let d = r.s - g.s; if (d > P.L / 2) d -= P.L; if (d < -P.L / 2) d += P.L; g.s = r.s; g.bok = r.bok; g.post += d; },
  okrazenie() {
    const t = this.czasOkr; this.okrazenia.push(t); this.czasOkr = 0; const T = this.T, rek = t > 5 && (!this.rekord || t < this.rekord); if (rek) { this.rekord = t; zapis.rekordy[T.id] = t; zapisz(); } const n = this.okrazenia.length; if (n >= this.okr) { this.koniec(); return; } dzwiek.ton(880, .16, .12); ui.komunikat((n + 1 === this.okr ? 'Ostatnie okrążenie. ' : 'Okrążenie ' + n + ': ' + czasT(t) + '. ') + (rek ? 'Nowy rekord toru!' : ''), rek ? 'ok' : '', 3000);
  },
  koniec() { this.faza = 'meta'; this.wynik = this.t; this.miejsce = this.kolejnosc().findIndex(q => q.ja) + 1; dzwiek.dobrze(); if (this.online) online.meta(this.t); racingUI.wyniki(); },
  /* lista od pierwszego do ostatniego; kto skończył, ten jest wyżej */
  kolejnosc() {
    const L = this.T.petla.L, l = [{ ja: true, imie: this.online ? online.nick : 'Ty', post: gracz.post, wynik: this.wynik, auto: this.wu.auto, kolor: this.wu.kolor }, ...this.rywale.map(r => ({ imie: r.imie, post: r.post, wynik: r.wynik, auto: r.typ, kolor: r.kolor, r, poza: r.poza }))]; l.forEach(q => { q.okr = Math.max(0, Math.floor(q.post / L)); }); return l.sort((a, b) => (a.wynik && b.wynik ? a.wynik - b.wynik : a.wynik ? -1 : b.wynik ? 1 : (a.poza ? 1 : 0) - (b.poza ? 1 : 0) || b.post - a.post));
  },
  /* mur liczymy z krzywej toru, więc nie da się go przeskoczyć */
  mury(g) {
    const P = this.T.petla; for (const [x, z, r] of kola3(g)) { const q = P.rzut(x, z, g.s), m = Math.abs(q.bok) + r * .94 - TOR_MUR; if (m <= 0) continue; const zn = Math.sign(q.bok), nx = Math.sin(q.k) * zn, nz = -Math.cos(q.k) * zn; g.x += nx * m; g.z += nz * m; const A = brylaGracza(g), si = odbij(A, null, x - nx * r, z - nz * r, nx, nz, .12); if (si < .05) continue; g.nadaj(A.vx, A.vz, kl(A.om, -1.5, 1.5)); g.v *= 1 - Math.min(.08, si * .012); this.huk(si, x - nx * r, z - nz * r, nx, nz); }
  },
  huk(si, x, z, nx, nz) { if (si < .8) return; if (this.kolT <= 0) { this.kolT = .25; dzwiek.stuk(Math.min(1, si / 13)); gra.wstrzas = Math.min(.8, si / 14); if (si > 5) wgniec(gracz.G.userData, x, z, nx, nz, gracz.x, gracz.z, gracz.k, si * .6); } if (si > 1.4) iskry(x, .5, z, nx, nz, Math.min(si, 9)); },
  zderzenia() {
    const g = gracz; for (const q of this.rywale) { if (q.poza || Math.abs(q.x - g.x) > 8 || Math.abs(q.z - g.z) > 8) continue; const w = styk(g, q); if (!w) continue; const l = Math.hypot(...w) || 1, nx = w[0] / l, nz = w[1] / l, A = brylaGracza(g), B = { x: q.x, z: q.z, vx: Math.cos(q.k) * q.v - Math.sin(q.k) * (q.vb || 0), vz: Math.sin(q.k) * q.v + Math.cos(q.k) * (q.vb || 0), om: 0, m: 1250, I: bezwl(1250, q.dl) }, [px, pz] = punktStyku(g, q); g.x += w[0] * .6; g.z += w[1] * .6; const si = odbij(A, B, px, pz, nx, nz, .15); if (q.uderz) q.uderz(B, w, si); else { g.x += w[0] * .4; g.z += w[1] * .4; } if (si < .05) continue; g.nadaj(A.vx, A.vz, kl(A.om, -1.2, 1.2)); this.huk(si, px, pz, nx, nz); }
  },
  /* klawisz R: z powrotem na środek toru, przodem do kierunku jazdy */
  naTor() { if (this.faza !== 'jazda') return; const g = gracz, q = this.T.petla.punkt(g.s, 0), u = g.uszk; g.ustaw(q.x, q.z, q.k, true); g.uszk = u; kamera.userData.nowa = true; }
};
const czasT = t => { if (!t) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2).replace('.', ','); };

/* ---------- model auta rywala ---------- */
function pokazRywala(r, dt, skret) { const G = r.G, U = G.userData; G.position.set(r.x, 0, r.z); G.rotation.y = -r.k; for (const w of U.kola) { w.k.rotation.z -= r.v * dt / U.t.kolo; if (w.przod) w.q.rotation.y = -(skret || 0); } U.stop.visible = !!r.hamuje; U.refl.visible = true; U.snop.visible = pogoda.noc; U.nadwozie.rotation.x = lerp(U.nadwozie.rotation.x, kl((skret || 0) * r.v * .006, -.04, .04), Math.min(1, dt * 5)); }
/* ---------- bot: jedzie linią wyścigową, wyprzedza i broni miejsca na torze ---------- */
class Bot {
  constructor(T, nr, imie, f) {
    const A = SUPERAUTA[(nr + Math.floor(Math.random() * 5)) % 5]; this.T = T; this.imie = imie; this.typ = A.id; this.os = A.os; this.kolor = LAKIERY[(nr * 3 + 1) % LAKIERY.length]; this.f = f; this.G = zrobSuper(A.id, this.kolor); tablice(this.G, czystaRej(imie)); scena.add(this.G); this.dl = this.G.userData.dl; this.sz = this.G.userData.sz; this.vp = profilWyscigu(T.petla, T.linia, A.os, f * f); const q = T.pole(nr); this.s = T.petla.mod(q.s); this.post = q.s - T.start; this.bok = q.b; this.v = 0; this.vb = 0; this.om = 0; this.dk = 0; this.linia = 0; this.reakcja = losuj(.12, .4); this.wynik = null; this.bledy = losuj(18, 50); this.krok(0, true);
  }
  krok(dt, stoi) {
    const T = this.T, P = T.petla, L = T.linia, i = Math.floor(this.s / P.ds) % P.n, V = this.v; if (!stoi && (this.reakcja -= dt) > 0) stoi = true;
    let cel = L.off[(i + Math.round(1 + V * .06)) % P.n], vz = stoi ? 0 : this.vp[(i + 1) % P.n]; this.linia = stoi ? 0 : Math.min(1, this.linia + dt * .35); cel = lerp(this.bok, cel, this.linia);
    /* raz na jakiś czas drobny błąd: późniejsze hamowanie albo ostrożność */
    if ((this.bledy -= dt) < 0) { this.blad = 1.6; this.bledy = losuj(16, 45); } if (this.blad > 0) { this.blad -= dt; vz *= .93; } if (this.wynik) vz = Math.min(vz, 30);
    /* auta z przodu: szukamy wolnej strony, a gdy jej nie ma, trzymamy odstęp */
    const inni = [gracz, ...wyscig.rywale]; for (const q of inni) { if (q === this || q.poza) continue; let d = q.post - this.post; d -= Math.round(d / P.L) * P.L; const g = d - (q.dl + this.dl) / 2, b = q.bok - this.bok; if (d > 0 && g < 5 + Math.max(0, V - q.v) * 1.6 + V * .12 && Math.abs(q.bok - cel) < 2.5) { const lewo = q.bok - 2.75, prawo = q.bok + 2.75, wL = lewo > -TOR_POL + 1.2, wP = prawo < TOR_POL - 1.2; cel = wL && (!wP || Math.abs(lewo - this.bok) < Math.abs(prawo - this.bok)) ? lewo : wP ? prawo : cel; if (g < 2.2 + Math.max(0, V - q.v) * .5 && Math.abs(b) < 2) vz = Math.min(vz, Math.max(0, q.v - .5 + g * .5)); } else if (Math.abs(d) < (q.dl + this.dl) / 2 + .8 && Math.abs(b) < 2.9 && Math.abs(q.bok - cel) < 2.6) cel = this.bok + (b > 0 ? -1 : 1) * .9; }
    cel = kl(cel, -TOR_POL + 1.1, TOR_POL - 1.1); const os = this.os, a = V < vz ? Math.min(os.gran, os.moc * this.f / Math.max(V, 3), 12) * .97 - .12 - os.opor * V * V : -Math.min(11.5, (V - vz) * 6); this.hamuje = a < -2.5; this.v = kl(V + a * dt, 0, V < vz ? vz : 200);
    const mx = Math.min(4.6, .4 + V * .22), chce = kl((cel - this.bok) * 1.7, -mx, mx); this.vb += (chce - this.vb) * Math.min(1, dt * 5); this.bok += this.vb * dt; if (Math.abs(this.bok) > TOR_MUR - 1.1) { this.bok = Math.sign(this.bok) * (TOR_MUR - 1.1); this.vb *= -.3; } if (Math.abs(this.bok) > TOR_TARKA) this.v *= 1 - dt * .5;
    const kr = P.kr[i], ds = this.v * dt / Math.max(.4, 1 - kr * this.bok); this.s = P.mod(this.s + ds); this.post += ds; this.dk += this.om * dt; this.om *= Math.exp(-dt * 3); this.dk *= Math.exp(-dt * 2.6); const q = P.punkt(this.s, this.bok); this.x = q.x; this.z = q.z; this.k = kat(q.k + Math.atan2(this.vb, Math.max(6, this.v)) + this.dk);
    if (!this.wynik && wyscig.faza !== 'odliczanie' && this.post >= wyscig.okr * P.L) this.wynik = wyscig.t; pokazRywala(this, dt, Math.atan(2.6 * kr) + this.vb * .02);
  }
  uderz(B, w, si) { const c = Math.cos(this.k), s = Math.sin(this.k); this.v = Math.max(0, B.vx * c + B.vz * s); this.vb = kl(-B.vx * s + B.vz * c, -7, 7); const q = this.T.petla.at(this.s); this.bok -= (-w[0] * Math.sin(q.k) + w[1] * Math.cos(q.k)) * .4; const d = -(w[0] * Math.cos(q.k) + w[1] * Math.sin(q.k)) * .4; this.s = this.T.petla.mod(this.s + d); this.post += d; if (si > 1) this.om = kl(B.om, -1.6, 1.6); }
}

/* ---------- ekrany trybu wyścigowego ---------- */
const racingUI = {
  tryb: 'boty',
  garaz(k) { if (k) this.tryb = k; document.body.classList.add('noc-ui'); ui.$('racing').hidden = false; this.rysuj(); },
  rysuj() {
    const w = wyscig.wu, A = superauto(w.auto), R = ui.$('racing'), T = wyscig.tor, wyb = (n, t, akt) => `<div class="r-wyb" role="group" aria-label="${n}">${t.map(([v, o]) => `<button type="button" data-rw="${n}:${v}" aria-pressed="${String(akt) === String(v)}">${o}</button>`).join('')}</div>`, pas = (n, v) => `<div class="r-pas"><span>${n}</span><i><u style="width:${v}%"></u></i></div>`;
    const prz = R.querySelector('.r-pan') ? R.querySelector('.r-pan').scrollTop : 0;
    R.innerHTML = `<header class="r-gora"><button type="button" class="r-wroc" data-a="racingWyjdz">Wróć do autoszkoły</button><h2>Racing mode</h2></header>
    <div class="r-auto"><button type="button" data-rauto="-1" aria-label="Poprzednie auto"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8"/></svg></button><div><b>${A.nazwa}</b><p>${A.opis}</p></div><button type="button" data-rauto="1" aria-label="Następne auto"><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div>
    <section class="r-pan"><div class="r-paski">${pas('Moc', A.p)}${pas('Prędkość', A.v)}${pas('Zakręty', A.t)}</div>
    <div class="r-lak" role="group" aria-label="Lakier">${LAKIERY.map(k => `<button type="button" data-rlak="${k}" aria-pressed="${w.kolor === k}" aria-label="Lakier ${['czerwony', 'żółty', 'niebieski', 'biały', 'zielony', 'pomarańczowy', 'fioletowy', 'czarny'][LAKIERY.indexOf(k)]}" style="--k:#${k.toString(16).padStart(6, '0')}"></button>`).join('')}</div>
    <h3>Skrzynia</h3>${wyb('skrzynia', [['auto', 'Automatyczna'], ['man', 'Manualna']], zapis.ust.skrzynia)}${zapis.ust.skrzynia === 'man' ? '<p class="r-m">Biegi 1–6 zmieniasz klawiszami albo dźwignią. Bez sprzęgła.</p>' : ''}
    <div class="r-tryb" role="tablist"><button type="button" role="tab" data-rt="boty" aria-selected="${this.tryb === 'boty'}">Z botami</button><button type="button" role="tab" data-rt="online" aria-selected="${this.tryb === 'online'}">Online</button></div>
    ${this.tryb === 'boty' ? `<h3>Tor</h3>${wyb('tor', TORY.map(t => [t.id, t.nazwa]), T.id)}<p class="r-m">${T.opis}. Rekord: ${czasT(zapis.rekordy[T.id])}</p><div class="r-dwa"><div><h3>Rywale</h3>${wyb('rywale', [1, 3, 5].map(q => [q, q]), w.rywale)}</div><div><h3>Okrążenia</h3>${wyb('okr', [1, 3, 5].map(q => [q, q]), w.okr)}</div></div><h3>Poziom</h3>${wyb('poziom', Object.entries(POZIOMY).map(([a, [n]]) => [a, n]), w.poziom)}<button type="button" class="r-start" data-a="racingStart">Start</button>` : online.panel()}</section>`; const p = R.querySelector('.r-pan'); if (p) p.scrollTop = prz;
  },
  klik(d) {
    const w = wyscig.wu, ost = d.rauto ? `[data-rauto="${d.rauto}"]` : d.rlak ? `[data-rlak="${d.rlak}"]` : d.rw ? `[data-rw="${d.rw}"]` : `[data-rt="${d.rt}"]`;
    if (d.rt) { if (d.rt === 'boty' && online.stan !== 'wolny') { online.wyjdz(); } this.tryb = d.rt; } else if (d.rlak) w.kolor = +d.rlak; else if (d.rauto) { const i = SUPERAUTA.findIndex(q => q.id === w.auto); w.auto = SUPERAUTA[(i + +d.rauto + 5) % 5].id; w.kolor = superauto(w.auto).kol; } else { const [n, v] = d.rw.split(':'); if (n === 'skrzynia') zapis.ust.skrzynia = v; else w[n] = isNaN(v) ? v : +v; if (n === 'tor') { if (wyscig.online) online.tor = v; wyscig.pokazTor(v); const q = wyscig.T.petla.punkt(wyscig.T.start - 26, 0); gracz.ustaw(q.x, q.z, q.k, true); } if (n === 'okr' && wyscig.online) online.okr = +v; }
    if (d.rlak || d.rauto) { const g = gracz, x = [g.x, g.z, g.k]; wyscig.wezAuto(); gracz.ustaw(...x, true); } online.dane = true; zapisz(); this.rysuj(); const q = ui.$('racing').querySelector(ost); if (q) q.focus({ preventScroll: true });
  },
  jazda() {
    document.body.classList.add('noc-ui'); ui.$('racing').hidden = true; ui.$('okno').hidden = true; const H = ui.$('hud'); H.hidden = false; H.classList.add('tor'); H.classList.toggle('dotykowo', ui.dotyk()); H.classList.toggle('reczna', gracz.manual); H.classList.remove('gorka'); ui.$('komunikaty').innerHTML = ''; ui.$('skrzynia').hidden = !gracz.manual; if (gracz.manual) ui.kulisa(); ui.mW = 0; dopasujObraz(); this.tlo = null; this.k = 0; this.hud();
  },
  licznik(l) { const e = ui.$('licznik'); e.textContent = l || 'START'; e.className = ''; void e.offsetWidth; e.className = l ? 'gra' : 'gra start'; },
  hud() {
    const g = gracz, w = wyscig, T = (id, t) => { const e = ui.$(id); if (e.textContent !== String(t)) e.textContent = t; }; const v = Math.round(Math.abs(g.v) * 3.6); if (ui.ov !== v) { ui.ov = v; ui.$('kmh').firstChild.textContent = v; } ui.$('kmh').classList.remove('za'); ui.$('zegar').classList.remove('sport'); T('bieg', g.manual ? NAZWA_B(g.nowy) : g.wsteczny ? 'R' : 'D' + g.bieg); if (g.manual) ui.dzwignia(); ui.$('w-obr').firstChild.style.transform = `scaleX(${kl(g.obroty / 6700, 0, 1).toFixed(3)})`; ui.$('w-obr').classList.toggle('duzo', g.obroty > 5700);
    if (this.k++ % 6) return; const l = w.kolejnosc(), m = l.findIndex(q => q.ja) + 1; if (w.faza === 'meta' && l.filter(q => q.wynik || q.poza).length !== this.ileW) this.wyniki(true); const L = w.T.petla.L; T('w-poz', w.faza === 'meta' ? w.miejsce : m); T('w-ile', '/' + l.length); T('w-okr', 'Okrążenie ' + kl(w.okrazenia.length + 1, 1, w.okr) + '/' + w.okr); T('w-czas', czasT(w.wynik || w.t || .001)); T('w-rek', 'Rekord ' + czasT(w.rekord)); const ja = l[m - 1].post, gl = Math.max(12, Math.abs(g.v)); ui.$('w-lista').innerHTML = l.slice(0, 6).map((q, i) => `<li class="${q.ja ? 'ja' : ''}"><i style="background:#${q.kolor.toString(16).padStart(6, '0')}"></i><span>${i + 1}. ${esc(q.imie)}</span><b>${q.ja ? '' : q.poza ? 'rozłączony' : q.wynik ? 'meta' : (q.post > ja ? '−' : '+') + (Math.abs(q.post - ja) / gl).toFixed(1).replace('.', ',')}</b></li>`).join(''); this.mapa();
  },
  mapa() {
    const c = ui.$('mapa'), g = c.getContext('2d'), P = wyscig.T.petla; if (!ui.mW) { const q = Math.min(2, devicePixelRatio || 1) > 1 ? 2 : 1.5; ui.mW = c.width = Math.round((c.clientWidth || 240) * q); c.height = Math.round((c.clientHeight || 200) * q); } const W = c.width, H = c.height;
    if (!this.tlo || this.tlo.T !== wyscig.T || this.tlo.width !== W) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const [x, z] of P.p) { a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, z); e = Math.max(e, z); } const m = W * .07, S = Math.min((W - 2 * m) / (b - a), (H - 2 * m) / (e - d)); const t = this.tlo = plotno(W, H), q = t.getContext('2d'); t.T = wyscig.T; t.X = x => W / 2 + (x - (a + b) / 2) * S; t.Z = z => H / 2 + (z - (d + e) / 2) * S; q.lineJoin = 'round'; for (const [w, k] of [[W * .036, '#ffffff30'], [W * .02, '#eef2f6']]) { q.strokeStyle = k; q.lineWidth = w; q.beginPath(); P.p.forEach(([x, z], i) => (i ? q.lineTo(t.X(x), t.Z(z)) : q.moveTo(t.X(x), t.Z(z)))); q.closePath(); q.stroke(); } const s = P.at(wyscig.T.start); q.save(); q.translate(t.X(s.x), t.Z(s.z)); q.rotate(s.k); q.fillStyle = '#ff3b30'; q.fillRect(-2, -W * .028, 4, W * .056); q.restore(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(this.tlo, 0, 0); const kr = (o, k, r) => { g.fillStyle = k; g.strokeStyle = '#0d1116'; g.lineWidth = W * .008; g.beginPath(); g.arc(this.tlo.X(o.x), this.tlo.Z(o.z), r, 0, 7); g.fill(); g.stroke(); }; for (const r of wyscig.rywale) if (!r.poza) kr(r, '#' + r.kolor.toString(16).padStart(6, '0'), W * .02); kr(gracz, '#ff3b30', W * .03);
  },
  wyniki(odsw) {
    const w = wyscig, l = w.kolejnosc(), naj = w.okrazenia.length ? Math.min(...w.okrazenia) : 0, m = l.findIndex(q => q.ja) + 1, P = w.T.petla; /* kto jeszcze jedzie, dostaje czas szacowany */
    const cz = q => (q.wynik ? czasT(q.wynik) : q.poza ? 'nie dojechał' : w.online ? 'jedzie' : '~' + czasT(w.t + (w.okr * P.L - q.post) / 42)); const lista = l.map(q => `<li class="${q.ja ? 'ja' : ''}"><i style="background:#${q.kolor.toString(16).padStart(6, '0')}"></i><span>${esc(q.imie)}</span><em>${superauto(q.auto).nazwa}</em><b>${cz(q)}</b></li>`).join(''); this.ileW = l.filter(q => q.wynik || q.poza).length; if (odsw) { const o = document.querySelector('.r-wyniki'), h = document.getElementById('okno-t'); if (o) o.innerHTML = lista; if (h) h.textContent = m === 1 ? 'Wygrana!' : m + '. miejsce'; return; } ui.$('licznik').className = ''; ui.$('okno-w').className = 'ciemne'; ui.okno(`<h2 id="okno-t">${m === 1 ? 'Wygrana!' : m + '. miejsce'}</h2><p class="r-m">${w.T.nazwa}, ${w.okr === 1 ? '1 okrążenie' : w.okr + (w.okr < 5 ? ' okrążenia' : ' okrążeń')}. Najlepsze okrążenie: ${czasT(naj)}</p><ol class="r-wyniki">${lista}</ol><div class="rzad">${w.online ? '<button class="przyc" type="button" data-a="racingLobby">Wróć do pokoju</button>' : '<button class="przyc" type="button" data-a="racingStart">Jeszcze raz</button>'}<button class="przyc drugi" type="button" data-a="racingGaraz">Garaż</button></div>`);
  },
  pauza() { ui.$('okno-w').className = 'ciemne'; ui.okno(`<h2 id="okno-t">${wyscig.online ? 'Menu wyścigu' : 'Pauza'}</h2>${wyscig.online ? '<p class="r-m">Wyścig online trwa dalej.</p>' : ''}<div class="klaw">${[['W S A D', 'gaz, hamulec, kierownica'], ['1–6', 'biegi w skrzyni manualnej'], ['Spacja', 'hamulec ręczny'], ['C', 'zmiana kamery'], ['V', 'widok do tyłu'], ['R', 'z powrotem na tor']].map(([a, b]) => `<span>${a.split(' ').map(q => `<kbd>${q}</kbd>`).join(' ')}</span><span>${b}</span>`).join('')}</div><div class="rzad"><button class="przyc" type="button" data-a="racingDalej">Jedź dalej</button>${wyscig.online ? '' : '<button class="przyc drugi" type="button" data-a="racingStart">Od nowa</button>'}<button class="przyc drugi" type="button" data-a="racingGaraz">${wyscig.online ? 'Wyjdź z wyścigu' : 'Garaż'}</button></div>`); }
};
wyscig.pauza = function () { if (this.faza === 'meta') return; if (this.online) this.menu = true; else { gra.stan = 'pauza'; dzwiek.wlacz(false); } racingUI.pauza(); };
wyscig.dalej = function () { this.menu = false; ui.$('okno').hidden = true; if (gra.stan === 'pauza') { gra.stan = 'wyscig'; ostT = performance.now(); dzwiek.wlacz(true); } };
