/* ============================================================
   ADMINISTRATOR — logowanie na dole ustawień i panel z wejściami.
   Gra zgłasza serwerowi wejście, raz na minutę „nadal tu jestem”
   i wyjście. Hasło sprawdza serwer, a panel dostaje dane tylko z ważną
   sesją. Na kopii gry bez serwera logowanie włącza same ukryte tryby.
   ============================================================ */
'use strict';
const admin = {
  adres: '/api/admin', wizyta: null, dane: null, blad: '', dni: 7, T: 0, nr: 0,
  bezSerwera: location.protocol === 'file:' || /^(localhost$|127\.|\[::1)|claude|anthropic/.test(location.hostname),
  /* ---------- rozmowa z serwerem ---------- */
  async api(a, d) { let r, j; try { r = await fetch(this.adres, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...d }) }); j = await r.json(); } catch (e) { throw new Error('brak'); } if (!r.ok || !j.ok) throw new Error(j.kod || 'brak'); return j; },
  /* ---------- dziennik wejść ---------- */
  urz() { const u = navigator.userAgent, s = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'Chromebook' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Inne', p = /Edg/.test(u) ? 'Edge' : /OPR/.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : ''; return s + (p ? ', ' + p : ''); },
  co() { const s = gra.stan; if (s === 'wyscig') return wyscig.online ? 'Wyścig online' : 'Wyścig z botami'; if (s === 'garaz') return 'Garaż wyścigów'; if (s === 'menu' || s === 'nauka') return test.tryb ? 'Test teoretyczny' : 'Menu'; return gra.lekcja.nazwa + (gracz && gracz.heli ? ', helikopter' : gracz && gracz.czolg ? ', czołg' : gracz && gracz.porsche ? ', Porsche' : gracz && gracz.bean ? ', auto Mr. Beana' : gracz && gracz.mgs ? ', MGS Vision' : gracz && gracz.johnny ? ', auto Johnny\'ego Englisha' : gracz && gracz.patrol ? ', radiowóz' : '') + (s === 'pauza' ? ', pauza' : ''); },
  slad() { return { rej: czystaRej(zapis.ust.rejestracja), co: this.co(), razem: razem.jest() }; },
  async wejdz() {
    if (this.bezSerwera) return; try { this.wizyta = JSON.parse(sessionStorage.getItem('autoszkola_wizyta')); } catch (e) { /* nowa wizyta */ }
    try { if (this.wizyta) await this.api('jestem', { ...this.wizyta, ...this.slad() }); } catch (e) { this.wizyta = null; } if (!this.wizyta) try { const { id, dzien, token } = await this.api('wejscie', { urz: this.urz(), ...this.slad() }); this.wizyta = { id, dzien, token }; try { sessionStorage.setItem('autoszkola_wizyta', JSON.stringify(this.wizyta)); } catch (e) { /* bez zapisu */ } } catch (e) { return; }
    this.ost = Date.now(); let zle = 0; const z = async () => { if (document.hidden || zle > 3 || Date.now() - this.ost < 50000) return; this.ost = Date.now(); try { await this.api('jestem', { ...this.wizyta, ...this.slad() }); zle = 0; } catch (e) { zle += e.message === 'brak' || e.message === 'polaczenie' ? 1 : 9; } }; setInterval(z, 60000); document.addEventListener('visibilitychange', z); addEventListener('pageshow', e => { if (e.persisted) { this.ost = 0; z(); } });
    addEventListener('pagehide', () => { try { navigator.sendBeacon(this.adres, new Blob([JSON.stringify({ a: 'koniec', ...this.wizyta, ...this.slad() })], { type: 'application/json' })); } catch (e) { /* wpis zostanie z ostatnią minutą */ } });
  },
  /* ---------- logowanie ---------- */
  jest() { return !!zapis.admin && zapis.admin.do > Date.now(); },
  opisBledu(e) { return ({ haslo: 'Zły login albo hasło.', 'za-duzo': 'Za dużo prób. Spróbuj za kwadrans.', brak: 'Nie ma połączenia z serwerem.', baza: 'Serwer nie widzi bazy. Podłącz ją w panelu Vercela i wdróż stronę jeszcze raz.', polaczenie: 'Baza chwilowo nie odpowiada. Spróbuj jeszcze raz.', limit: 'Baza wykorzystała limit na ten miesiąc.' })[e.message || e] || 'Coś poszło nie tak. Spróbuj jeszcze raz.'; },
  /* bez serwera porównujemy tylko skrót hasła; to wystarcza do ukrytych trybów, a danych tu i tak nie ma */
  async tutaj(l, h) { const E = new TextEncoder(), k = await crypto.subtle.importKey('raw', E.encode(l.trim().toLowerCase() + '\n' + h.trim()), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: E.encode('080adce6dadecfaa9433d666'), iterations: 210000 }, k, 256); return [...new Uint8Array(b)].map(q => q.toString(16).padStart(2, '0')).join('') === '4a1c124103170c98d93d26f16ad991866b0c7ac59d6ed4c8b87adc57e130ed37'; },
  async zaloguj(f) {
    const l = f.login.value, h = f.haslo.value, s = ui.$('adm-st'), b = f.querySelector('button'); if (!l.trim() || !h.trim()) { s.textContent = 'Wpisz login i hasło.'; return; } b.disabled = true; s.textContent = 'Sprawdzam.'; let token = '', bl = '';
    try { token = (await this.api('zaloguj', { login: l, haslo: h })).token; } catch (e) { bl = e.message; if (['brak', 'baza'].includes(bl)) try { bl = await this.tutaj(l, h) ? '' : 'haslo'; } catch (x) { /* zostaje opis braku połączenia */ } }
    b.disabled = false; if (bl) { s.textContent = this.opisBledu(bl); f.haslo.value = ''; f.haslo.focus(); return; } zapis.admin = { token, do: token ? +token.split('.')[0] : Date.now() + 6048e5 }; zapis.ust.ukryte = true; zapisz(); dzwiek.start(); dzwiek.dobrze(); this.odswiezUst();
  },
  wyloguj() { zapis.admin = null; mgsKod.zapomnij(); this.dane = null; heli.wylacz(); zapis.ust.bean = zapis.ust.mgs = false; zapisz(); if (ui.k === 'admin') ui.karta('ust'); else this.odswiezUst(); },
  odswiezUst() { ui.karta('ust'); const e = ui.$('adm'); if (e) { e.scrollIntoView({ block: 'end' }); const b = e.querySelector('button,input'); if (b) b.focus({ preventScroll: true }); } },
  karta() {
    const j = this.jest(), i = this.bezSerwera ? '' : '<p class="cichy">Gra zapisuje wejścia na stronę: godzinę, urządzenie i rejestrację, a gdy jej nie ma, adres IP. Widzi to tylko administrator, a wpisy znikają po 30 dniach.</p>';
    return `<section id="adm" class="adm"><h2>Administrator</h2>${j ? `<p>Zalogowano. Na górze ustawień jest teraz Racing mode, a w „Twoje auta” są czołg, helikopter, auto Mr. Beana, niebieskie auto na trzech kołach i auto MGS na kod.</p><div class="rzad"><button class="przyc" type="button" data-a="admPanel">Panel administratora</button><button class="przyc drugi" type="button" data-a="admWyloguj">Wyloguj</button></div>` : `<form id="adm-f"><label>Login<input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="60"></label><label>Hasło<input name="haslo" type="password" autocomplete="current-password" maxlength="200"></label><button class="przyc" type="submit">Zaloguj</button></form><p id="adm-st" class="kod-st" role="status"></p>`}${i}</section>`;
  },
  /* ---------- panel ---------- */
  otworz() { this.blad = ''; ui.karta('admin'); this.pobierz(); clearInterval(this.T); this.T = setInterval(() => { if (ui.k !== 'admin' || ui.$('menu').hidden) { clearInterval(this.T); return; } if (!document.hidden && !this.blad) this.pobierz(2); }, 30000); },
  async pobierz(dni) {
    if (!zapis.admin || !zapis.admin.token) { this.blad = 'Panel działa na Twojej stronie na Vercelu. Zaloguj się tam, a tutaj masz tylko ukryte tryby.'; this.rysuj(); return; } const nr = ++this.nr;
    try { const j = await this.api('panel', { token: zapis.admin.token, dni: dni || this.dni }); if (nr !== this.nr) return; if (dni && this.dane) { const ma = new Set(j.wejscia.map(w => w.id)); j.wejscia.push(...this.dane.wejscia.filter(w => !ma.has(w.id)).map(w => ({ ...w, jest: false }))); } this.blad = ''; this.dane = j; } catch (e) { if (nr !== this.nr) return; if (e.message === 'zaloguj') { this.wyloguj(); ui.$('adm-st').textContent = 'Sesja wygasła. Zaloguj się jeszcze raz.'; return; } this.blad = this.opisBledu(e); } this.rysuj();
  },
  rysuj() { if (ui.k !== 'admin') return; const t = ui.$('tresc'), s = t.scrollTop, a = document.activeElement && document.activeElement.dataset.a; t.innerHTML = this.widok(); t.scrollTop = s; if (a) { const b = t.querySelector(`[data-a=${a}]`); if (b) b.focus({ preventScroll: true }); } },
  kiedy(t) { const d = new Date(t), g = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }), D = q => new Date(q).toDateString(); return (D(t) === D(Date.now()) ? 'dziś' : D(t) === D(Date.now() - 864e5) ? 'wczoraj' : d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })) + ' ' + g; },
  ileCzasu(ms) { const m = Math.round(ms / 60000); return m < 1 ? 'chwilę' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + m % 60 + ' min'; },
  ktoTo(w) { return (w.rej ? `<b class="adm-rej">${esc(w.rej)}</b>` : `<span class="adm-ip">IP ${esc(w.ip)}</span>`) + (w.kraj && w.kraj !== 'PL' ? ` ${esc(w.kraj)}` : '') + (this.wizyta && this.wizyta.id === w.id ? ' (Ty)' : ''); },
  gdzie(p) { const n = p[10], f = p[7], v = Math.round(Math.abs(p[5]) * 3.6); return [n === 0 ? 'miasto' : n === 1 ? 'droga ekspresowa' : n === 2 ? 'Łódź' : Object.values(ZNANE)[n - 3] ? Object.values(ZNANE)[n - 3].nazwa || Object.keys(ZNANE)[n - 3] : 'inne miejsce', f & FL.heli ? 'helikopter' : f & FL.czolg ? 'czołg' : f & FL.porsche ? 'Porsche' : f & FL.bean ? 'auto Mr. Beana' : f & FL.mgs ? 'MGS Vision' : f & FL.sport ? 'sportowe auto' : 'elka', f & FL.pauza ? 'pauza' : v + ' km/h']; },
  widok() {
    const D = this.dane, gora = `<h2>Panel administratora</h2><div class="rzad"><button class="przyc" type="button" data-a="admOdswiez">Odśwież</button><button class="przyc drugi" type="button" data-a="admUst">Ustawienia</button><button class="przyc drugi" type="button" data-a="admWyloguj">Wyloguj</button></div>${this.blad ? `<p class="kod-st" role="status">${esc(this.blad)}</p>` : ''}`; if (!D) return gora + (this.blad ? '' : '<p role="status">Pobieram dane.</p>');
    const tu = D.wejscia.filter(w => w.jest), dzis = new Date().toDateString(), W = D.wejscia.filter(w => new Date(w.od).toDateString() === dzis).length, L = (n, t) => `<div><b>${n.toLocaleString('pl-PL')}</b><span>${t}</span></div>`, tab = (h, w, pusto) => (w.length ? `<div class="tab"><table><tr>${h.map(q => `<th>${q}</th>`).join('')}</tr>${w.map(r => `<tr>${r.map(q => `<td>${q}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p class="cichy adm-pusto">${pusto}</p>`);
    return gora + `<div class="adm-liczby">${L(tu.length, 'teraz w grze')}${L(D.gracze.length, 'w multiplayerze')}${L(W, 'wejść dzisiaj')}${L(D.wejscia.length, 'wejść w ' + this.dni + ' dni')}</div>
    <h3>Teraz w grze</h3>${tab(['Kto', 'Co robi', 'Od kiedy', 'Urządzenie'], tu.map(w => [this.ktoTo(w), esc(w.co) + (w.razem ? ', multiplayer' : ''), this.kiedy(w.od), esc(w.urz)]), 'Teraz nikt nie gra.')}
    <h3>W multiplayerze</h3>${tab(['Rejestracja', 'Gdzie', 'Czym', 'Prędkość'], D.gracze.map(g => [`<b class="adm-rej">${esc(g.rej)}</b>`, ...this.gdzie(g.poz).map(esc)]), 'Nikt nie ma teraz włączonego multiplayera.')}
    <h3>Wszystkie wejścia</h3>${tab(['Kto', 'Weszło', 'Czas w grze', 'Ostatnio', 'Urządzenie'], D.wejscia.slice(0, 400).map(w => [this.ktoTo(w), this.kiedy(w.od), this.ileCzasu(w.do - w.od), esc(w.co), esc(w.urz)]), 'Nie ma jeszcze żadnych wejść.')}
    ${this.dni < 30 ? '<div class="rzad"><button class="przyc drugi" type="button" data-a="admDni">Pokaż 30 dni</button></div>' : ''}
    <p class="cichy">Baza w tym miesiącu: ${D.zuzyto.toLocaleString('pl-PL')} z ${D.limit.toLocaleString('pl-PL')} poleceń. Lista odświeża się co 30 sekund, a wpisy znikają po 30 dniach.</p>`;
  }
};
ui.w_admin = () => admin.widok();
Object.assign(AKCJE, { admPanel: () => admin.otworz(), admWyloguj: () => admin.wyloguj(), admOdswiez: () => admin.pobierz(), admUst: () => admin.odswiezUst(), admDni: () => { admin.dni = 30; admin.pobierz(); } });
document.addEventListener('submit', e => { if (e.target.id === 'adm-f') { e.preventDefault(); admin.zaloguj(e.target); } });
