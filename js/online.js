/* ============================================================
   WYŚCIG ONLINE — pokoje trzyma baza (przez /api/wyscig), a pozycje
   aut lecą prosto między graczami (WebRTC). Gdy bezpośrednie łącze
   się nie uda, pozycje idą przez serwer, tylko rzadziej.
   ============================================================ */
'use strict';
const online = {
  adres: '/api/wyscig', stan: 'wolny', gracze: [], lacza: {}, poz: {}, kod: '', id: '', token: '', okr: 3, tor: 'dolina', przes: null, rtt: 1e9, blad: '', nr: 0,
  get nick() { return zapis.ust.wyscig.nick || 'Kierowca'; },
  /* ---------- rozmowa z serwerem ---------- */
  async api(a, d) {
    const t0 = Date.now(); let r, j; try { r = await fetch(this.adres, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...d }) }); } catch (e) { throw new Error('brak'); } const t1 = Date.now(); try { j = await r.json(); } catch (e) { throw new Error('brak'); } if (!r.ok || !j.ok) throw new Error(j.kod || 'brak');
    if (j.teraz && t1 - t0 < this.rtt * 1.15) { this.rtt = Math.min(this.rtt, t1 - t0); this.przes = j.teraz - (t0 + t1) / 2; } return j;
  },
  teraz() { return Date.now() + (this.przes || 0); },
  opisBledu(e) { return ({ brak: 'Gra online działa dopiero na Twojej stronie na Vercelu, po podłączeniu bazy. Tutaj możesz ścigać się z botami.', baza: 'Serwer działa, ale nie widzi bazy. Podłącz ją w panelu Vercela i wdróż stronę jeszcze raz.', 'nie-ma': 'Nie ma pokoju z takim kodem.', pelny: 'Ten pokój jest pełny.', trwa: 'W tym pokoju wyścig już trwa. Spróbuj za chwilę.', wyrzucony: 'Połączenie z pokojem wygasło.', tlok: 'Za dużo pokoi naraz. Spróbuj za chwilę.', nick: 'Wpisz nick, od 2 do 16 znaków.', polaczenie: 'Baza chwilowo nie odpowiada. Spróbuj jeszcze raz.', limit: 'Gra online wykorzystała już swój limit na ten miesiąc. Wróci pierwszego dnia następnego miesiąca.' })[e.message || e] || 'Coś poszło nie tak. Spróbuj jeszcze raz.'; },
  async wejdz(a, d) {
    const w = zapis.ust.wyscig; if ((w.nick || '').trim().length < 2) { this.blad = this.opisBledu('nick'); racingUI.rysuj(); return; } if (this.stan === 'laczy') return; this.blad = ''; this.stan = 'laczy'; racingUI.rysuj(); const nr = ++this.nr;
    try { const j = await this.api(a, { nick: w.nick, rej: czystaRej(zapis.ust.rejestracja) || w.nick, auto: w.auto, kolor: w.kolor, tor: w.tor, okr: w.okr, ...d }); if (nr !== this.nr) { this.api('wyjdz', { kod: j.pokoj, id: j.id, token: j.token }).catch(() => {}); return; } Object.assign(this, { stan: 'pokoj', kod: j.pokoj, id: j.id, token: j.token, gracze: [], lacza: {}, poz: {}, widziane: new Set(), startNr: 0, bledySieci: 0 }); wyscig.online = true; this.petla(nr); } catch (e) { if (nr !== this.nr) return; this.stan = 'wolny'; this.blad = this.opisBledu(e); racingUI.rysuj(); }
  },
  /* odpytuje serwer: w pokoju co 2 s, w wyścigu rzadko, a bez łączy bezpośrednich często */
  async petla(nr) {
    while (nr === this.nr && this.stan !== 'wolny') {
      const bez = this.stan === 'wyscig' && this.gracze.some(g => g.id !== this.id && !this.polaczony(g.id)), d = { kod: this.kod, id: this.id, token: this.token }; if (bez && wyscig.T) d.poz = this.paczka(); if (this.dane) { const w = wyscig.wu; Object.assign(d, { auto: w.auto, kolor: w.kolor }); if (this.gospodarz) Object.assign(d, { tor: w.tor, okr: w.okr }); }
      try { const j = await this.api('stan', d); if (nr !== this.nr) return; this.bledySieci = 0; this.dane = false; await this.odbierz(j); } catch (e) { if (nr !== this.nr) return; if (e.message === 'wyrzucony' || e.message === 'nie-ma' || ++this.bledySieci > 8) { this.blad = this.opisBledu(e.message === 'brak' ? 'wyrzucony' : e); this.zamknij(); if (gra.stan === 'wyscig' || gra.stan === 'garaz') wyscig.garaz('online'); return; } }
      await new Promise(r => setTimeout(r, this.stan === 'pokoj' ? 2000 : bez ? 350 : 5000));
    }
  },
  async odbierz(j) {
    const byl = JSON.stringify([this.gracze, this.gospodarz, this.tor, this.okr, this.startZa]); this.gracze = j.gracze; this.gospodarz = j.gospodarz === this.id; this.okr = j.okr; this.tor = j.tor; this.publiczny = j.publiczny; this.startZa = j.startZa;
    for (const g of j.gracze) if (g.id !== this.id) { if (!this.lacza[g.id]) this.polacz(g.id, this.id < g.id); if (g.poz && !this.polaczony(g.id)) this.przyjmij(g.id, g.poz); if (g.wynik) { const r = wyscig.rywale.find(q => q.id === g.id); if (r && !r.wynik) r.wynik = g.wynik; } } for (const id in this.lacza) if (!j.gracze.some(g => g.id === id)) { this.rozlacz(id); const r = wyscig.rywale.find(q => q.id === id); if (r) { r.poza = true; r.G.visible = false; } }
    for (const s of j.sygnaly || []) await this.sygnal(s.od, s.dane); if (j.start && j.startNr > this.startNr && this.teraz() < j.start + 4000) { this.startNr = j.startNr; this.startO = j.start; this.rusz(); } if (gra.stan === 'garaz' && racingUI.tryb === 'online' && byl !== JSON.stringify([this.gracze, this.gospodarz, this.tor, this.okr, this.startZa])) { if (wyscig.T && wyscig.T.id !== this.tor) { wyscig.wu.tor = this.tor; const q = ui.$('racing').contains(document.activeElement); wyscig.garaz('online'); if (!q) document.activeElement.blur(); } else racingUI.rysuj(); }
  },
  zostalo() { return (this.startO - this.teraz()) / 1000; },
  rusz() { this.stan = 'wyscig'; wyscig.menu = false; const l = this.gracze.slice().sort((a, b) => a.nr - b.nr), T = TORY.find(q => q.id === this.tor) || TORY[0]; wyscig.pokazTor(T.id); const rywale = l.map((g, i) => [g, i]).filter(([g]) => g.id !== this.id).map(([g, i]) => new Zdalny(T, i, g)); wyscig.start(rywale, l.findIndex(g => g.id === this.id), this.zostalo()); },
  async zacznij() { try { await this.api('start', { kod: this.kod, id: this.id, token: this.token }); } catch (e) { this.blad = this.opisBledu(e); racingUI.rysuj(); } },
  meta(t) { this.wynikWyslany = t; this.api('wynik', { kod: this.kod, id: this.id, token: this.token, wynik: Math.round(t * 1000) / 1000 }).catch(() => {}); this.rozeslij(); },
  /* ---------- wymiana pozycji ---------- */
  paczka() { const g = gracz, z = (v, m) => Math.round(v * m) / m; return [Math.round(this.teraz()), z(g.x, 100), z(g.z, 100), z(g.k, 1e3), z(g.kv, 1e3), z(g.v, 100), z(g.skret, 1e3), z(g.post, 10), g.ham > .1 ? 1 : 0, wyscig.wynik ? z(wyscig.wynik, 1e3) : 0, this.startNr]; },
  przyjmij(id, p) { if (!Array.isArray(p) || p.length !== 11 || !p.every(Number.isFinite) || p[10] !== this.startNr) return; const r = wyscig.rywale.find(q => q.id === id); if (r) r.dostal(p); },
  krok(dt) { this.tW = (this.tW || 0) - dt; if (this.tW > 0) return; this.tW = .05; this.rozeslij(); },
  rozeslij() { let t; for (const id in this.lacza) { const k = this.lacza[id].kanal; if (k && k.readyState === 'open' && k.bufferedAmount < 4000) try { k.send(t || (t = JSON.stringify(this.paczka()))); } catch (e) { /* łącze właśnie się zamyka */ } } },
  /* ---------- łącza bezpośrednie ---------- */
  polaczony(id) { const l = this.lacza[id]; return !!(l && l.kanal && l.kanal.readyState === 'open'); },
  polacz(id, zaczynam) {
    const l = this.lacza[id] = {}; if (!window.RTCPeerConnection) return; let p; try { p = l.p = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); } catch (e) { return; } const kanal = k => { l.kanal = k; k.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > (e.data[1] === '"' ? 6000 : 400)) return; try { this.przyjmij(id, JSON.parse(e.data)); } catch (x) { /* uszkodzona paczka */ } }; k.onopen = k.onclose = () => { if (gra.stan === 'garaz' && racingUI.tryb === 'online') racingUI.rysuj(); }; }; const drugiKanal = k => { kanal(k); l.kanal = l.k1; l.zd = k; }; p.ondatachannel = e => { if (e.channel.label === 'autoszkola-zd') { l.k1 = l.kanal; drugiKanal(e.channel); } else { kanal(e.channel); l.k1 = e.channel; } };
    if (zaczynam) { kanal(p.createDataChannel('autoszkola', { ordered: false, maxRetransmits: 0 })); /* zdarzenia, które muszą dojść: zderzenia i wybuchy aut z miasta */ l.k1 = l.kanal; if (this.zdarzenia) drugiKanal(p.createDataChannel('autoszkola-zd')); (async () => { try { await p.setLocalDescription(await p.createOffer()); await this.kandydaci(p); this.nadaj(id, p.localDescription); } catch (e) { /* zostaje droga przez serwer */ } })(); }
  },
  /* czekamy na adresy sieciowe, żeby wysłać wszystko jedną wiadomością */
  kandydaci(p) { return p.iceGatheringState === 'complete' ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, 1800); p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); },
  nadaj(id, d) { return this.api('sygnal', { kod: this.kod, id: this.id, token: this.token, do: id, dane: { type: d.type, sdp: d.sdp } }).catch(() => {}); },
  async sygnal(od, d) { if (!d || (d.type !== 'offer' && d.type !== 'answer') || typeof d.sdp !== 'string') return; if (!this.lacza[od]) this.polacz(od, false); const p = this.lacza[od].p; if (!p) return; try { await p.setRemoteDescription({ type: d.type, sdp: d.sdp }); if (d.type === 'offer') { await p.setLocalDescription(await p.createAnswer()); await this.kandydaci(p); await this.nadaj(od, p.localDescription); } } catch (e) { /* zostaje droga przez serwer */ } },
  rozlacz(id) { const l = this.lacza[id]; delete this.lacza[id]; if (l && l.p) try { l.p.close(); } catch (e) { /* już zamknięte */ } },
  zamknij() { this.nr++; for (const id in this.lacza) this.rozlacz(id); this.stan = 'wolny'; this.gracze = []; this.kod = ''; wyscig.online = false; wyscig.menu = false; },
  wyjdz() { if (this.stan === 'wolny') return; if (this.kod) { const d = JSON.stringify({ a: 'wyjdz', kod: this.kod, id: this.id, token: this.token }); try { if (!navigator.sendBeacon || !navigator.sendBeacon(this.adres, new Blob([d], { type: 'application/json' }))) throw 0; } catch (e) { fetch(this.adres, { method: 'POST', headers: { 'content-type': 'application/json' }, body: d, keepalive: true }).catch(() => {}); } } this.zamknij(); },
  lobby() { this.stan = 'pokoj'; this.dane = true; wyscig.garaz('online'); },
  /* ---------- panel w garażu ---------- */
  panel() {
    const w = wyscig.wu, B = this.blad ? `<p class="r-blad" role="alert">${esc(this.blad)}</p>` : '', wyb = (n, t, akt) => `<div class="r-wyb" role="group" aria-label="${n}">${t.map(([v, o]) => `<button type="button" data-rw="${n}:${v}" aria-pressed="${String(akt) === String(v)}">${o}</button>`).join('')}</div>`;
    if (this.stan === 'pokoj' && this.kod) { const T = TORY.find(t => t.id === this.tor) || TORY[0], g = this.gracze, sam = g.length < 2;
      return `<h3>${this.publiczny ? 'Szybki wyścig' : 'Kod pokoju'}</h3>${this.publiczny ? '' : `<p class="r-kod">${this.kod}</p><p class="r-m">Podaj ten kod znajomym. Wpisują go w „Dołącz do pokoju”.</p>`}<ul class="r-gracze">${g.map(q => `<li><i style="background:#${(+q.kolor || 0).toString(16).padStart(6, '0')}"></i><span>${esc(q.nick)}${q.id === this.id ? ' (Ty)' : ''}</span><em>${superauto(q.auto).nazwa}</em></li>`).join('')}</ul>${this.gospodarz && !this.publiczny ? `<h3>Tor</h3>${wyb('tor', TORY.map(t => [t.id, t.nazwa]), this.tor)}<h3>Okrążenia</h3>${wyb('okr', [1, 3, 5].map(q => [q, q]), this.okr)}` : `<p class="r-m">${T.nazwa}, okrążenia: ${this.okr}</p>`}${B}${sam ? '<p class="r-m">Czekamy na drugiego gracza.</p>' : this.publiczny ? `<p class="r-m">Start za ${Math.max(0, Math.ceil((this.startZa || 0) / 1000))} s</p>` : this.gospodarz ? '<button type="button" class="r-start" data-a="onlineStart">Start</button>' : '<p class="r-m">Wyścig zaczyna osoba, która założyła pokój.</p>'}<button type="button" class="r-drugi" data-a="onlineWyjdz">Wyjdź z pokoju</button>`; }
    const l = this.stan === 'laczy'; return `<label class="r-pole"><span>Twój nick</span><input id="r-nick" maxlength="16" autocomplete="off" value="${esc(w.nick)}" placeholder="np. Szybki Lis"></label>${B}<button type="button" class="r-start" data-a="onlineSzybki" ${l ? 'disabled' : ''}>${l ? 'Łączę…' : 'Szybki wyścig'}</button><p class="r-m">Dołączasz do gracza, który już czeka, albo czekasz na pierwszego.</p><h3>Wyścig ze znajomymi</h3><div class="r-dol"><input id="r-kod" maxlength="4" autocomplete="off" autocapitalize="characters" aria-label="Kod pokoju" placeholder="KOD"><button type="button" class="r-drugi" data-a="onlineDolacz" ${l ? 'disabled' : ''}>Dołącz do pokoju</button></div><button type="button" class="r-drugi" data-a="onlineNowy" ${l ? 'disabled' : ''}>Załóż pokój</button>`;
  }
};
/* ---------- auto innego gracza: między paczkami jedzie dalej przewidywanym torem ---------- */
class Zdalny {
  constructor(T, nr, g) { this.T = T; this.id = g.id; this.imie = g.nick; this.typ = superauto(g.auto).id; this.kolor = +g.kolor || 0; this.G = zrobSuper(this.typ, this.kolor); tablice(this.G, czystaRej(g.rej || g.nick)); scena.add(this.G); this.dl = this.G.userData.dl; this.sz = this.G.userData.sz; const q = T.pole(nr), p = T.petla.punkt(q.s, q.b); Object.assign(this, { x: p.x, z: p.z, k: p.k, v: 0, kv: p.k, s: T.petla.mod(q.s), bok: q.b, post: q.s - T.start, skret: 0, wynik: null, cisza: 0, sk: 0 }); this.krok(0, true); }
  dostal(p) { if (this.pak && p[0] <= this.pak[0]) return; this.pak = p; this.cisza = 0; this.hamuje = !!p[8]; this.post = p[7]; if (p[9] > 0) this.wynik = p[9]; }
  krok(dt, stoi) {
    this.cisza += dt; const p = this.pak; if (p && !stoi) { const w = kl((online.teraz() - p[0]) / 1000, 0, .6), v = kl(p[5], -20, 110), x = p[1] + Math.cos(p[4]) * v * w, z = p[2] + Math.sin(p[4]) * v * w, ob = Math.abs(v) > 3 ? v * Math.tan(kl(p[6], -.6, .6)) / 2.48 : 0, d = Math.hypot(x - this.x, z - this.z), f = d > 14 ? 1 : Math.min(1, dt * 9); this.x += Math.cos(this.kv) * this.v * dt; this.z += Math.sin(this.kv) * this.v * dt; this.x += (x - this.x) * f; this.z += (z - this.z) * f; this.k = kat(this.k + kat(p[3] + kl(ob, -1.5, 1.5) * w - this.k) * Math.min(1, dt * 10)); this.kv = p[4]; this.v = this.cisza > 1.5 ? 0 : v; this.sk = p[6]; const r = this.T.petla.rzut(this.x, this.z, d > 14 ? undefined : this.s); this.s = r.s; this.bok = r.bok; } pokazRywala(this, dt, this.sk);
  }
}
addEventListener('pagehide', () => { if (online.stan !== 'wolny') online.wyjdz(); });
