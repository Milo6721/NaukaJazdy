/* ============================================================
   MULTIPLAYER MODE — jedno wspólne miasto dla wszystkich.
   Nie ma pokoi ani startu: kto ma ten tryb włączony i jedzie, ten jest
   widoczny dla reszty. Każdy steruje tylko swoim autem; położenia lecą
   prosto między graczami, a gdy się nie da, przez /api/wyscig.
   Na egzaminie tryb sam się wyłącza.
   ============================================================ */
'use strict';
const FL = { ham: 1, wst: 2, awar: 4, sport: 8, klakson: 16, pauza: 32, plac: 64, czolg: 128, zgniot: 256, wrak: 512, bez: 1024, heli: 2048, porsche: 4096, pieszo: 8192, hulajnoga: 16384, bean: 32768, mgs: 65536, ukryty: 131072, sprint: 262144, laduje: 524288, stop: 1 << 20, tarcza: 1 << 21, konwoj: 1 << 22, disco: 1 << 23, turbo: 1 << 24, olej: 1 << 25, gigant: 1 << 26, sygnaly: 1 << 27, smiglo: 1 << 28, spada: 1 << 29 };
const razem = Object.assign(Object.create(online), {
  stan: 'wolny', zdarzenia: true, goscie: [], napisy: [], lacza: {}, przes: null, rtt: 1e9, id: '', token: '', nr: 0, blad: '', ile: 0, opisStanu: '', domy: [], odD: 0, nrD: 0,
  jest() { return this.stan === 'jest'; },
  /* gdzie jeżdżę: 0 miasto z lekcji, 1 droga ekspresowa, 2 Łódź, od 3 każda znana ulica osobno. Widać się tylko w tym samym miejscu */
  gdzie() { const m = gra.mod; return !m || !m.swiat ? 0 : m === lodz ? 2 : m === ulice ? 3 + Object.keys(ZNANE).indexOf(gra.lekcja.ulica) : 1; },
  /* jazda dowolna i zwykłe lekcje; egzamin, menu, garaż i wyścig nie */
  moze() { return !!zapis.ust.razem && !gra.lekcja.egzamin && !gra.lekcja.szalona && ['jazda', 'pauza', 'wypadek', 'koniec'].includes(gra.stan) && gra.typ !== 'kontrola' && !(gra.stan === 'pauza' && gra.wroc === 'wyscig'); },
  opisBledu(e) { return ({ brak: 'Multiplayer działa dopiero na Twojej stronie na Vercelu, po podłączeniu bazy. Tutaj jeździsz bez innych.', baza: 'Serwer działa, ale nie widzi bazy. Podłącz ją w panelu Vercela i wdróż stronę jeszcze raz.', tlok: 'W mieście jest teraz komplet. Spróbuj za chwilę.', polaczenie: 'Baza chwilowo nie odpowiada. Próbuję dalej.', limit: 'Multiplayer wykorzystał już swój limit na ten miesiąc. Wróci pierwszego dnia następnego miesiąca.' })[e.message || e] || 'Nie udało się połączyć. Próbuję dalej.'; },
  osob(n) { return n + (n === 1 ? ' osoba' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? ' osoby' : ' osób'); },
  /* ---------- łączenie ---------- */
  wejdz() { Object.assign(this, { odKiedy: Date.now(), stan: 'laczy', blad: '', id: '', token: '', lacza: {}, ile: 0, pierwszy: true, zlych: 0, domy: [] }); this.zerujDomy(); this.petla(++this.nr); },
  /* budynki zawalone czołgiem są wspólne: swoje dopisujemy do zwykłego pytania, a serwer oddaje te, których jeszcze nie znamy */
  zerujDomy() { this.odD = 0; this.nrD++; },
  async petla(nr) {
    while (nr === this.nr) {
      let czek; try {
        const tu = this.gdzie(); if (this.tuD !== tu) { this.tuD = tu; this.zerujDomy(); } const domy = this.domy.slice(0, 8), nrD = this.nrD, j = await this.api('jazda', { id: this.id, token: this.token, rej: mojaRej(), poz: this.paczka(), domy, odD: this.odD, ...berek.doSerwera() }); if (nr !== this.nr) { if (j.token) this.api('jazdaWyjdz', { id: j.id, token: j.token }).catch(() => {}); return; }
        this.domy = this.domy.filter(q => !domy.includes(q)); if (j.token || j.wrocil) this.domy = zawal.swoje(); if (nrD === this.nrD && tu === this.gdzie()) { this.odD = j.teraz || 0; const ja = nrGracza(j.id); for (const q of j.domy || []) zawal.poznaj(q, q[7] === ja ? 0 : q[7], true); if (j.pola) zawal.uzgodnij(new Set(j.pola), j.gracze.length < 24 ? new Set(j.gracze.filter(g => g.poz[10] === tu).map(g => nrGracza(g.id))) : null); }
        this.zlych = 0; this.blad = ''; this.id = j.id; if (j.token) { this.token = j.token; for (const id in this.lacza) this.rozlacz(id); } this.stan = 'jest'; await this.odbierz(j); czek = this.przerwa();
      } catch (e) { if (nr !== this.nr) return; this.zlych++; if (this.stan !== 'jest' || this.zlych > 5) { if (!this.blad && this.zlych < 9) ui.komunikat(this.opisBledu(e), 'zle', 6500); this.blad = this.opisBledu(e); this.stan = 'laczy'; this.sprzatnij(); } czek = e.message === 'limit' || e.message === 'baza' ? 600000 : Math.min(30000, 2500 * this.zlych); }
      await new Promise(r => setTimeout(r, czek));
    }
  },
  /* darmowa baza ma miesięczny limit pytań: sam w mieście i przy łączach bezpośrednich gra pyta rzadko, często tylko
     przez chwilę po wejściu, po dołączeniu kogoś nowego albo gdy ktoś jest blisko i nie ma z nim łącza bezpośredniego */
  przerwa() { if (document.hidden) return 8000; const bez = this.goscie.filter(q => !this.polaczony(q.id)); return !bez.length ? (Date.now() - this.odKiedy < 30000 ? 2000 : 6000) : bez.some(q => q.d < 300) ? 500 : bez.some(q => Date.now() - q.odkad < 20000) ? 1000 : 2000; },
  async odbierz(j) {
    this.ile = j.ile; berek.potw = !!j.adm; for (const g of j.gracze) {
      let r = this.goscie.find(q => q.id === g.id); const nowy = !r; if (nowy) { this.goscie.push(r = new Gosc(g.id)); r.odkad = Date.now(); } r.nazwij(g.rej); this.przyjmij(g.id, g.poz); berek.zSerwera(r, g); if (nowy && !this.pierwszy) this.powiedz(r.rej + ' dołącza do jazdy.');
    }
    for (const r of this.goscie.slice()) if (!j.gracze.some(g => g.id === r.id) && !(this.polaczony(r.id) && r.cisza < 3)) { this.usunGoscia(r); this.powiedz(r.rej + ' kończy jazdę.'); }
    if (this.pierwszy) { this.pierwszy = false; const l = this.goscie; this.powiedz(!l.length ? 'Multiplayer działa. Na razie nie ma tu nikogo więcej.' : 'W mieście ' + (l.length > 4 ? 'jest już ' + this.osob(l.length) + '.' : (l.length > 1 ? 'są już: ' : 'jest już ') + l.map(q => q.rej).join(', ') + '.'), 5000); this.zrobMiejsce(); }
    /* łącza bezpośrednie z ośmioma najbliższymi; zaczyna strona z mniejszym numerem */
    for (const g of j.gracze.slice(0, 8)) if (!this.lacza[g.id] && Object.keys(this.lacza).length < 12) this.polacz(g.id, this.id < g.id); for (const id in this.lacza) if (!this.goscie.some(q => q.id === id)) this.rozlacz(id); for (const s of j.sygnaly || []) if (this.goscie.some(q => q.id === s.od)) await this.sygnal(s.od, s.dane);
  },
  nadaj(id, d) { return this.api('jazdaSygnal', { id: this.id, token: this.token, do: id, dane: { type: d.type, sdp: d.sdp } }).catch(() => {}); },
  powiedz(t, ms) { if (gra.stan === 'jazda') ui.komunikat(t, 'ok', ms || 3500); },
  /* wszyscy zaczynają w tym samym miejscu, więc na starcie stajemy za tymi, którzy już tam są */
  zrobMiejsce() { const g = gracz; if (gra.stan !== 'jazda' || gra.mod || gra.typ !== 'miasto' || gra.czas > 9 || Math.abs(g.v) > .5) return; if (!this.goscie.some(q => q.pak && !(q.pak[7] & (FL.pauza | FL.plac)) && Math.hypot(q.pak[1] - g.x, q.pak[2] - g.z) < 7)) return; const s = ruch.goscie; ruch.goscie = this.goscie.map(q => ({ x: q.pak[1], z: q.pak[2] })); ustawNaPasie(); ruch.goscie = s; },
  usunGoscia(r) { this.rozlacz(r.id); r.zniknij(); const i = this.goscie.indexOf(r); if (i >= 0) this.goscie.splice(i, 1); ruch.goscie = ruch.goscie.filter(q => q !== r); },
  sprzatnij() { for (const id in this.lacza) this.rozlacz(id); while (this.goscie.length) this.usunGoscia(this.goscie[0]); ruch.goscie = []; },
  zamknij() { this.nr++; this.sprzatnij(); this.stan = 'wolny'; this.id = this.token = ''; this.ile = 0; this.blad = ''; zawal.uzgodnij(new Set(), new Set()); },
  wyjdz() { if (this.stan === 'wolny') return; if (this.id) { const d = JSON.stringify({ a: 'jazdaWyjdz', id: this.id, token: this.token }); try { if (!navigator.sendBeacon || !navigator.sendBeacon(this.adres, new Blob([d], { type: 'application/json' }))) throw 0; } catch (e) { fetch(this.adres, { method: 'POST', headers: { 'content-type': 'application/json' }, body: d, keepalive: true }).catch(() => {}); } } this.zamknij(); },
  /* ---------- moje położenie dla innych ---------- */
  paczka() {
    const g = gracz, z = (v, m) => Math.round((v || 0) * m) / m, stoi = gra.stan === 'pauza' || gra.stan === 'koniec' || document.hidden;
    return [Math.round(this.teraz()), z(g.x, 100), z(g.z, 100), z(g.k, 1e3), z(g.kv, 1e3), stoi ? 0 : z(sciana.S ? g.v * Math.cos(g.pochyl || 0) : g.v, 100), z(g.skret, 1e3), (g.ham > .08 ? FL.ham : 0) | (g.wsteczny ? FL.wst : 0) | (g.awar ? FL.awar : 0) | (g.sport && !g.pieszo ? FL.sport : 0) | (g.klakson && !stoi ? FL.klakson : 0) | (stoi ? FL.pauza : 0) | (naPlacu() ? FL.plac : 0) | (g.czolg ? FL.czolg : 0) | (czolg.zg && !czolg.stan ? FL.zgniot : 0) | (dzialo.roz ? FL.wrak : 0) | (gra.stan !== 'jazda' ? FL.bez : 0) | (g.heli ? FL.heli : 0) | (g.porsche && !g.pieszo ? FL.porsche : 0) | (g.bean && !g.pieszo ? FL.bean : 0) | (g.mgs && !g.pieszo ? FL.mgs | (mgs.ukryta() ? FL.ukryty : 0) | (mgs.sprint ? FL.sprint : 0) | (mgs.laduje ? FL.laduje : 0) : 0) | (g.pieszo ? FL.pieszo : 0) | (g.pieszo && pieszo.hul ? FL.hulajnoga : 0) | moceR.flagi(), g.kier || 0, z(g.wys, 100), this.gdzie(), ...(g.heli || (g.bean || g.mgs || g.johnny) && !g.pieszo ? heli.doPaczki() : g.czolg || dzialo.ost ? dzialo.doPaczki() : [])];
  },
  przyjmij(id, p) { if (Array.isArray(p) && p[0] === 't') { const q = this.goscie.find(e => e.id === id); if (q && q.adm) { q.berT = this.teraz(); berek.odbierz(q, p.slice(1)); } return; } if (Array.isArray(p) && p[0] === 'k') { kolekcja.odbierz(id, p); return; } if (Array.isArray(p) && p[0] === 'z') { moceR.fala(id, p); return; } if (Array.isArray(p) && p[0] === 'r') { radiowoz.odbierz(id, p); return; } if (Array.isArray(p) && typeof p[0] === 'string') { wspolny.odbierz(id, p); return; } if (!Array.isArray(p) || p.length !== 11 && p.length !== DL_PACZKI && p.length !== DL_HELI || !p.every(Number.isFinite) || Math.abs(p[1]) > 2e4 || Math.abs(p[2]) > 2e4) return; const r = this.goscie.find(q => q.id === id); if (r) r.dostal(p); },
  /* w kogo da się strzelić: helikopter w powietrzu nie jest przeszkodą na drodze, ale trafić go można */
  trafialni() { return this.goscie.filter(q => q.twardy || q.lata); },
  /* ---------- co klatkę ---------- */
  klatka(dt) {
    const m = this.moze(); if (m && this.stan === 'wolny') this.wejdz(); else if (!m && this.stan !== 'wolny') this.wyjdz(); berek.klatka(dt); this.pasek(); if (this.stan !== 'jest') return;
    const g = gracz; if (Math.hypot(g.x - this.ox, g.z - this.oz) > 6 + Math.abs(g.v) * dt * 3 || gra.stan === 'pauza') for (const r of this.goscie) r.osobno = false; this.ox = g.x; this.oz = g.z;
    for (const r of this.goscie) r.krok(dt); ruch.goscie = this.goscie.filter(q => q.twardy); pieszo.dodajAuto(); kolekcja.krok(); wsparcie.dopisz(); kolekcja.nadaj(dt);
    wspolny.krok(dt); /* gdy z kimś nie ma łącza bezpośredniego, ruch jest osobny: auto, w które ta osoba wjechała, znika */
    if (gra.stan === 'jazda') for (const q of ruch.goscie) if (!q.czolg && !q.moje && !wspolny.dzieli(q)) for (const p of ruch.auta.slice()) if (!p.wrak && !(gra.mod && gra.mod.tir === p) && Math.abs(p.x - q.x) < 9 && Math.abs(p.z - q.z) < 9) { const w = styk(p, q); if (w && Math.hypot(...w) > .3) usun(p); }
    this.krok(dt);
  },
  /* gdy ktoś jeździ w innym miejscu, nie ma go na mapce, więc pasek mówi o tym wprost */
  opisIle() { const n = this.ile || 1, tu = this.gdzie(), obcy = this.goscie.filter(q => q.pak && q.pak[10] !== tu).length ? n - 1 - this.goscie.filter(q => q.pak && q.pak[10] === tu).length : 0; return obcy > 0 ? 'Tu: ' + this.osob(n - obcy) + ', gdzie indziej: ' + obcy : 'W mieście: ' + this.osob(n); },
  pasek() { const e = ui.$('h-razem'), t = this.stan === 'wolny' ? '' : this.stan === 'jest' ? berek.opis() || this.opisIle() : this.blad ? 'Multiplayer: brak połączenia' : 'Multiplayer: łączę'; if (this.opisStanu === t) return; this.opisStanu = t; e.textContent = t; e.hidden = !t; },
  /* zderzenie z autem innego gracza: odbijamy się, ale bez punktów i bez policji, bo nie wiadomo, czyja to wina */
  zderzenia() {
    const g = gracz; for (const q of ruch.goscie) {
      if (q.wol && q.GR.cel === g) continue; /* ten radiowóz właśnie mnie taranuje, patrz taran.js */
      if (Math.abs(q.x - g.x) > 12 || Math.abs(q.z - g.z) > 12 || ciezki(q) !== ciezki(g) || bean.y && bean.nad(q)) continue; const tar = moceR.tarcza(q), B0 = tar ? { ...q, dl: q.dl + 1.5, sz: q.sz + 1.5 } : q; let w = styk(g, B0), p = .6; /* czołg nie odbija się od auta, tylko je zgniata: patrz jazda-czolg.js */
      /* kto uderza, zatrzymuje się u siebie już przy styku, więc uderzony liczy zderzenie odrobinę wcześniej, inaczej by go nie poczuł */
      if (!w) { const dx = g.x - q.x, dz = g.z - q.z, jego = (Math.cos(q.kv) * dx + Math.sin(q.kv) * dz) * q.v, moja = -(Math.cos(g.kv) * dx + Math.sin(g.kv) * dz) * g.v; if (jego <= 0 || jego <= moja) continue; w = styk(g, { ...q, dl: q.dl + .5, sz: q.sz + .24 }); if (!w) continue; p = 0; } const l = Math.hypot(...w) || 1, nx = w[0] / l, nz = w[1] / l, A = brylaGracza(g), B = { x: q.x, z: q.z, vx: Math.cos(q.kv) * q.v, vz: Math.sin(q.kv) * q.v, om: 0, m: tar ? 9e3 : 1150, I: bezwl(tar ? 9e3 : 1150, q.dl) }, [px, pz] = punktStyku(g, q); /* z tarczą to ta druga osoba się odbija, nie my */ if (mgs.oslona() && !tar) { if (!(q.stukT > 0)) { q.stukT = .6; mgs.uderzT(-nx, -nz); razem.powiedz('Tarcza odbija: ' + q.rej + '.'); } continue; } g.x += w[0] * p; g.z += w[1] * p;
      const si = odbij(A, B, px, pz, nx, nz, tar ? .9 : .18); if (si < .05) continue; g.nadaj(A.vx, A.vz, kl(A.om, -1.6, 1.6)); if (q.wsp && !(q.stukT > 0)) { q.odbij(B.vx, B.vz); if (si > 1.6) wgniec(q.G.userData, px, pz, -nx, -nz, q.x, q.z, q.k, si * .7); } if (si < .8 || q.stukT > 0) continue; q.stukT = .6; dzwiek.stuk(Math.min(1, si / 11)); gra.wstrzas = Math.min(.8, si / 11); if (q.moje && si > 1.6) wgniec(g.G.userData, px, pz, nx, nz, g.x, g.z, g.k, si); else if (si > 1.6) { iskry(px, .6, pz, nx, nz, Math.min(si, 9)); wgniec(g.G.userData, px, pz, nx, nz, g.x, g.z, g.k, si); wgniec(q.G.userData, px, pz, -nx, -nz, q.x, q.z, q.k, si); this.powiedz(tar ? q.rej + ' ma tarczę i Cię odbija.' : 'Stłuczka: Ty i ' + q.rej + '.'); }
    }
  },
  /* gracz na mapce: kropka z rejestracją. Kto jest poza mapką, ma kropkę na jej brzegu, po swojej stronie, i podpis z odległością.
     Na dole zostaje miejsce na pasek z liczbą osób; gdy auta są ciasno, podpis ma tylko najbliższe */
  kropka(g, x0, y0, W, H, Q, p) {
    const m = 8 * Q, x = kl(x0, m, W - m), y = kl(y0, m, H - 31 * Q - m), brzeg = x !== x0 || y !== y0, d = p.d, t = brzeg ? p.rej + ' ' + (d < 950 ? Math.max(10, Math.round(d / 10) * 10) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km') : p.rej;
    g.fillStyle = berek.kropka(p) || '#ff8a00'; g.strokeStyle = '#fff'; g.lineWidth = Q * 1.8; g.beginPath(); g.arc(x, y, Q * 6, 0, 7); g.stroke(); g.fill();
    g.font = `700 ${Math.round(Q * 12)}px 'Barlow Semi Condensed',Arial`; const w = g.measureText(t).width / 2 + Q * 3, dol = y0 > y, tx = kl(dol ? x + (x > W * .6 ? -1 : 1) * (w + 6 * Q) : x, w, W - w), ty = dol ? y + 4 * Q : y < 24 * Q ? y + 19 * Q : y - 10 * Q; if (this.napisy.some(e => Math.abs(e[0] - tx) < e[2] + w && Math.abs(e[1] - ty) < Q * 13)) return; this.napisy.push([tx, ty, w, t]); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Q * 3; g.strokeText(t, tx, ty); g.fillStyle = '#1b2733'; g.fillText(t, tx, ty);
  },
  /* kropki na mapce z własnym układem: T to przekształcenie, którym mapka rysuje drogi, x0 i z0 to jej początek */
  kropki(g, T, W, H, Q, x0, z0) { if (!this.goscie.length) return; g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]); for (const p of this.naMapce()) { const x = p.x - (x0 || 0), z = p.z - (z0 || 0); this.kropka(g, T.a * x + T.c * z + T.e, T.b * x + T.d * z + T.f, W, H, Q, p); } },
  /* wysokość strzałki gracza na mapce: przy innych graczach na dole jest jeszcze pasek z liczbą osób */
  srodekMapki() { return this.stan === 'wolny' ? .66 : ui.dotyk() ? .52 : .63; },
  naMapce() { this.napisy = []; return this.goscie.filter(p => p.widac && p.pak).sort((a, b) => a.d - b.d); },
  /* ---------- karta w ustawieniach ---------- */
  karta() {
    const w = zapis.ust.razem; return `<div class="razem-w ${w ? 'wl' : ''}"><button type="button" data-a="razem" aria-pressed="${w}"><b>Multiplayer mode</b><span>Jedno wspólne miasto. Jeździsz razem z każdym, kto też ma to włączone.</span><i aria-hidden="true"></i></button>${w ? `<p id="razem-st" role="status">${this.sprT || 'Sprawdzam połączenie.'}</p><p>Inni widzą Twoją rejestrację, więc wpisz ją niżej. Działa w jeździe dowolnej i w lekcjach. Na egzaminie jedziesz bez innych.</p>${admin.jest() ? '<p>Berek autami: klawisz T w czasie jazdy albo przycisk w pauzie. Widzą go tylko zalogowani administratorzy.</p>' : ''}<button type="button" class="przyc ziel" data-a="dowolna">Jedź</button>` : ''}</div>`;
  },
  async sprawdz() { if (!zapis.ust.razem) return; let t; try { const j = await this.api('jazdaIle', {}); t = 'Działa. ' + (j.ile ? 'Teraz w mieście: ' + this.osob(j.ile) + '.' : 'Teraz w mieście nie ma nikogo.'); } catch (e) { t = e.message === 'brak' || e.message === 'baza' ? this.opisBledu(e) : 'Nie udało się sprawdzić połączenia.'; } this.sprT = t; const e = ui.$('razem-st'); if (e) e.textContent = t; },
  przelacz() { zapis.ust.razem = !zapis.ust.razem; zapisz(); this.sprT = ''; const t = ui.$('tresc'), s = t.scrollTop; ui.karta('ust'); t.scrollTop = s; t.querySelector('[data-a=razem]').focus({ preventScroll: true }); }
});

/* ---------- auto innego gracza w mieście ---------- */
const matZj = new Map();
/* auto, które na razie nie może się z nami zderzyć, jest półprzezroczyste */
function zjawa(G, tak) {
  const U = G.userData; if (!!U.zj === tak) return; U.zj = tak; const Z = m => { let k = matZj.get(m); if (!k) { k = m.clone(); k.transparent = true; k.opacity = .42; matZj.set(m, k); } return k; };
  G.traverse(o => { if (!o.isMesh || U.rej && U.rej.includes(o)) return; if (tak) { const m = o.material; if (m.isMeshBasicMaterial) return; o.userData.mo = m; o.material = Array.isArray(m) ? m.map(Z) : Z(m); } else if (o.userData.mo) { o.material = o.userData.mo; o.userData.mo = null; } });
}
class Gosc {
  constructor(id) { Object.assign(this, { id, rej: '', x: 0, z: 0, k: 0, kv: 0, v: 0, sk: 0, d: 1e9, cisza: 0, pak: null, osobno: false, twardy: false, widac: false, stukT: 0, auta: {} }); this.wez('l'); }
  wez(k) { const sport = k === 's'; pancer.odgnij(this); if (this.G) { this.G.visible = false; this.G.scale.set(1, 1, 1); } this.rosT = 0; this.skala = 1; this.wielki = false; if (!this.auta[k]) { const G = this.auta[k] = k === 'n' ? pieszo.goscG() : k === 'h' ? zrobHeli() : k === 'c' ? zrobWozCzolgu() : k === 'p' ? zrobAuto('porsche', SUV_KOLOR) : k === 'b' ? zrobAuto('bean', BEAN_KOL) : k === 'm' ? zrobAuto('mgs', MGS_KOL) : k[0] === 'k' ? kolekcja.buduj(k.slice(2)) : sport ? zrobAuto('sport', 0xc9141a, 'sport') : zrobElke(); G.visible = false; scena.add(G); } this.G = this.auta[k]; this.rodz = k; this.sport = sport; this.czolg = k === 'c'; this.heli = k === 'h'; this.lata = false; this.wysC = this.czolg ? 1.55 : this.heli ? 1.4 : 0; this.dl = this.G.userData.dl; this.sz = this.G.userData.sz; if (this.rej) { tablice(this.G, this.rej); if (this.heli) helNapis(this.G, this.rej); this.G.add(this.napis); } }
  nazwij(t) {
    const r = czystaRej(t) || 'NAUKA'; if (r === this.rej) return; this.rej = r; tablice(this.G, r); if (this.heli) helNapis(this.G, r); if (this.napis) { this.napis.parent.remove(this.napis); this.napis.material.map.dispose(); this.napis.material.dispose(); }
    const p = plotno(8, 8).getContext('2d'), cz = "700 44px 'Barlow Semi Condensed',Arial"; p.font = cz; const w = Math.ceil(p.measureText(r).width) + 40, c = plotno(w, 64), g = c.getContext('2d'); g.fillStyle = '#101a24e0'; g.beginPath(); g.moveTo(14, 0); g.arcTo(w, 0, w, 64, 14); g.arcTo(w, 64, 0, 64, 14); g.arcTo(0, 64, 0, 0, 14); g.arcTo(0, 0, w, 0, 14); g.fill(); g.fillStyle = '#fff'; g.font = cz; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r, w / 2, 34);
    const s = this.napis = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.userData.b = w / 64; s.renderOrder = 6; this.G.add(s);
  }
  dostal(p) { if (this.pak && p[0] <= this.pak[0]) return; const f = p[7], k = f & FL.heli && p.length === DL_HELI ? 'h' : f & FL.czolg ? 'c' : f & FL.pieszo ? 'n' : f & FL.porsche ? 'p' : f & FL.bean ? 'b' : f & FL.mgs ? 'm' : f & FL.sport ? 's' : this.autoK ? 'k:' + this.autoK : 'l'; if (k !== this.rodz) this.wez(k); this.zgn = !!(f & FL.zgniot); this.wrakF = !!(f & FL.wrak); this.pak = p; this.cisza = 0; if (p.length === DL_HELI) heli.odGoscia(this, p); else if (p.length === DL_PACZKI) dzialo.odGoscia(this, p); }
  krok(dt) {
    this.cisza += dt; this.stukT -= dt; const p = this.pak, G = this.G, U = G.userData; if (!p) return; const f = p[7], cicho = this.cisza > 2.5, w = kl((razem.teraz() - p[0]) / 1000, 0, 1.3), v = kl(p[5], -20, 115), ob = Math.abs(v) > 2 ? kl(v * Math.tan(kl(p[6], -.6, .6)) / 2.48, -1.5, 1.5) : 0;
    /* między paczkami auto jedzie dalej po łuku, który wynika z prędkości i skrętu kół */
    const kk = p[4] + ob * w / 2, x = p[1] + Math.cos(kk) * v * w, z = p[2] + Math.sin(kk) * v * w, sk = Math.hypot(x - this.x, z - this.z) > 14; if (sk) { this.x = x; this.z = z; this.k = p[3]; this.osobno = false; } else { const e = Math.min(1, dt * 8); this.x += Math.cos(this.kv) * this.v * dt; this.z += Math.sin(this.kv) * this.v * dt; this.x += (x - this.x) * e; this.z += (z - this.z) * e; this.k = kat(this.k + kat(p[3] + ob * w - this.k) * Math.min(1, dt * 10)); }
    this.kv = p[4] + ob * w; this.v = cicho ? 0 : v; this.sk = p[6]; this.hamuje = !!(f & FL.ham); const g = gracz; this.d = Math.hypot(this.x - g.x, this.z - g.z); this.widac = p[10] === razem.gdzie() && this.cisza < 13 && !(f & FL.ukryty); G.visible = this.widac && this.d < 500;
    if (this.widac && !this.osobno && !styk(g, this)) this.osobno = true; this.twardy = this.widac && this.osobno && !cicho && !(f & (FL.pauza | FL.plac | FL.pieszo)) && !naPlacu(); if (this.heli || this.rodz === 'b' || this.rodz === 'm') { this.lata = this.twardy && p[9] > 3 && (this.heli || Math.abs(p[9] - (g.wys || 0)) > 2.4); if (this.lata) this.twardy = false; } if (!G.visible) return; if (this.rodz === 'n') pieszo.gosc(this, dt, !!(f & FL.hulajnoga), kl(p[9], -15, f & FL.spada ? 70 : 25)); else { zjawa(G, !this.twardy && !this.lata && !U.zw);
    pokazRywala(this, dt, this.sk); G.position.y = gra.mod === lodz ? kl(p[9], -15, 25) : kl(p[9], 0, 3); if (this.heli) { const y = kl(p[9] + p[28] * Math.min(w, .6), -5, 140), e = Math.min(1, dt * 6); this.yC = this.yC === undefined || Math.abs(this.yC - y) > 20 ? y : this.yC + (cicho ? 0 : p[28] * dt) + (y - this.yC) * e; G.position.y = this.yC; G.rotation.order = 'YXZ'; G.rotation.z += (kl(p[25], -.7, .7) - G.rotation.z) * e; G.rotation.x += (kl(p[26], -.7, .7) - G.rotation.x) * e; ruszajHeli(U, kl(p[27], 0, 1), dt, pogoda.noc); U.snop.visible = false; } if (U.mg) mgsAuto.anim(G, dt, { v, ham: !!(f & FL.ham) && Math.abs(v) > 1, sprint: !!(f & FL.sprint), laduje: !!(f & FL.laduje), klapy: this.klapT > 0 && (this.klapT -= dt) > 0 }); if ((this.rodz === 'b' || this.rodz === 'm') && p.length === DL_HELI) { /* auto Mr. Beana na ścianie albo na dachu domu, a MGS w locie */ const e = Math.min(1, dt * 9); this.yC = lerp(this.yC === undefined ? p[9] : this.yC, kl(p[9], -15, 90), e); this.nC = lerp(this.nC || 0, kl(p[25] || 0, -1.6, 1.6), e); G.position.y = this.yC; G.rotation.order = 'YXZ'; G.rotation.z = this.nC; } if (this.czolg) { this.yC = lerp(this.yC === undefined ? p[9] : this.yC, kl(p[9], -3, 60), Math.min(1, dt * 7)); G.position.y = this.yC; ruszajCzolg(U.cz, this.v * dt); U.cz.W.rotation.y = lerp(U.cz.W.rotation.y, this.wzL === undefined ? -this.sk * .55 : U.cz.W.rotation.y + kat(this.wzL - U.cz.W.rotation.y), Math.min(1, dt * 7)); } const m = performance.now() % 760 < 400, a = f & FL.awar; U.lewy.visible = m && !!(a || p[8] < 0); U.prawy.visible = m && !!(a || p[8] > 0); U.wst.visible = !!(f & FL.wst); if (U.tablica) U.tablica.rotation.copy(U.nadwozie.rotation); }
    const n = this.napis; if (n) { const q = kl(this.d / 15, 1, 6), h = .55 * q; n.visible = this.d < (this.heli ? 420 : 220) && this.d > 1; { const e = this.skala || 1; n.scale.set(h * n.userData.b / e, h / e, 1); } n.position.set(0, (this.heli ? 4.1 : this.czolg ? 3.2 : this.sport ? 1.55 : 2.1) + h * .6, 0); }
    if (f & FL.klakson && this.d < 60) { if ((this.klT = (this.klT || 0) - dt) <= 0) { this.klT = 1.1; dzwiek.klaks(this.d); } } else this.klT = 0;
  }
  zniknij() { moceR.usun(this); for (const k in this.auta) { if (k !== 'n') wyklep(this.auta[k].userData); scena.remove(this.auta[k]); } if (this.napis) { this.napis.material.map.dispose(); this.napis.material.dispose(); } }
}
addEventListener('pagehide', () => razem.wyjdz());
