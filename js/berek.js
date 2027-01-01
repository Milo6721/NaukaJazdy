/* ============================================================
   BEREK AUTAMI — zabawa w multiplayerze tylko dla administratorów.
   Jedna osoba goni, a kogo dotknie autem, ten goni dalej. Po pięciu
   minutach wygrywa ten, kto gonił najkrócej.
   O tym, kto jest administratorem, decyduje serwer. Zwykły gracz nie
   dostaje ani listy administratorów, ani żadnej wiadomości o berku,
   więc nie widzi niczego. Stan gry leci łączem bezpośrednim, a gdy go
   nie ma, przy okazji zwykłego pytania do serwera.
   ============================================================ */
'use strict';
const BEREK = { czas: 300000, start: 4000, ochrona: 3000, brak: 8 };
const berek = {
  /* S: gra = kiedy się zaczęła, wer = numer zmiany, kto = numer goniącego, od = od kiedy goni, kon = koniec (0: czekamy na drugą osobę) */
  S: null, gram: false, potw: false, moj: 0, tu: -1, pusto: 0, brakT: 0, nadT: 0, stara: 0, zap: 0,
  /* ---------- kto może ---------- */
  moze() { return admin.jest() && razem.jest() && this.potw; },
  ja() { return nrGracza(razem.id); },
  trwa(s) { return !!s && s.gra !== this.stara && (!s.kon || s.kon > razem.teraz()); },
  admini() { const tu = razem.gdzie(); return razem.goscie.filter(q => q.adm && q.pak && q.pak[10] === tu && q.cisza < BEREK.brak); },
  graja() { return this.S ? this.admini().filter(q => q.ber && q.ber.w && q.ber.gra === this.S.gra) : []; },
  czym() { const g = gracz; return g.heli || g.czolg ? 'Do berka wybierz zwykłe auto, a nie ' + (g.heli ? 'helikopter.' : 'czołg.') : naPlacu() ? 'Na placu manewrowym nie ma berka.' : ''; },
  rej(nr) { if (nr === this.ja()) return 'Ty'; const q = razem.goscie.find(e => nrGracza(e.id) === nr); return q ? q.rej : 'ktoś'; },
  /* ---------- wiadomości ---------- */
  paczka() { const s = this.S; return s ? [s.gra, s.wer, s.kto, s.od, s.kon, this.gram ? 1 : 0, Math.round(this.moj)] : null; },
  doSerwera() { const t = admin.jest() && zapis.admin.token; if (!t) { this.potw = false; return {}; } const b = this.paczka(); return { admin: t, ...(b ? { berek: b } : {}) }; },
  /* g.adm i g.ber przychodzą z serwera wyłącznie do administratora */
  zSerwera(q, g) { q.adm = !!g.adm; if (!q.adm) { q.ber = null; return; } /* świeża wiadomość z łącza bezpośredniego jest ważniejsza */ if (q.berT && razem.teraz() - q.berT < 3000) return; q.ber = null; if (g.ber) this.odbierz(q, g.ber); },
  odbierz(q, b) {
    if (!q || !q.adm || !admin.jest() || !Array.isArray(b) || b.length !== 7 || !b.every(v => Number.isFinite(v) && v >= 0) || Math.abs(b[0] - razem.teraz()) > 2 * BEREK.czas || b[4] > razem.teraz() + 2 * BEREK.czas) return;
    const n = { gra: b[0], wer: b[1], kto: b[2], od: b[3], kon: b[4], w: !!b[5], sek: b[6] }, s = q.ber; if (!s || n.gra > s.gra || n.gra === s.gra && n.wer >= s.wer) q.ber = n;
  },
  wyslij() { const b = this.paczka(); if (!b) return; const t = JSON.stringify(['t', ...b]); for (const q of this.admini()) if (razem.polaczony(q.id)) try { razem.lacza[q.id].kanal.send(t); } catch (e) { /* łącze właśnie się zamyka */ } this.nadT = .5; },
  /* ---------- klawisz T i przycisk w pauzie ---------- */
  przycisk() { return this.moze() ? `<button class="przyc drugi" type="button" data-a="berek">${this.gram ? 'Berek: wyjdź' : this.trwa(this.S) ? 'Berek: dołącz' : 'Berek autami'}</button>` : ''; },
  klik() {
    if (!admin.jest() || !razem.jest()) return; if (!this.potw) { ui.komunikat('Berek potrzebuje serwera. Zaloguj się na administratora jeszcze raz.', 'zle', 4000); return; }
    if (this.gram) { this.gram = false; this.wyslij(); ui.komunikat('Wychodzisz z berka.', '', 2500); return; } const nie = this.czym(); if (nie) { ui.komunikat(nie, 'zle', 3500); return; }
    if (this.trwa(this.S)) { this.dolacz(); ui.komunikat(['Grasz w berka!', this.S.kon ? 'Goni: ' + this.rej(this.S.kto) + '.' : 'Zaraz losujemy, kto goni.'], 'ok', 3500); return; }
    if (!this.admini().length) { ui.komunikat('Nie ma tu drugiego administratora. Berek rusza od dwóch osób w tym samym miejscu.', 'zle', 4500); return; }
    const t = Math.round(razem.teraz()); this.S = { gra: t, wer: 1, kto: 0, od: t, kon: 0 }; this.dolacz(); ui.komunikat(['Berek autami!', 'Czekamy, aż ktoś dołączy.'], 'ok', 4000);
  },
  dolacz() { this.gram = true; this.moj = 0; this.tu = razem.gdzie(); this.pusto = this.brakT = 0; this.zap = this.S.gra; this.wyslij(); },
  zeruj() { this.S = null; this.gram = false; this.moj = 0; if (this.znak) this.znak.visible = false; },
  /* ---------- przebieg ---------- */
  nowszy(n, s) { return n.wer > s.wer || n.wer === s.wer && (n.od < s.od || n.od === s.od && n.kto < s.kto); },
  przyjmij(n) {
    const s = this.S; if (!this.trwa(s)) { this.S = { gra: n.gra, wer: n.wer, kto: n.kto, od: n.od, kon: n.kon }; this.gram = false; return; }
    /* dwie osoby zaczęły naraz: liczy się gra, która ruszyła wcześniej */
    if (n.gra !== s.gra) { if (n.gra < s.gra || !this.gram && !this.graja().length) { this.S = { gra: n.gra, wer: n.wer, kto: n.kto, od: n.od, kon: n.kon }; if (this.gram) this.dolacz(); } return; }
    if (this.nowszy(n, s)) this.zmien(n.kto, n.od, n.kon, n.wer);
  },
  zmien(kto, od, kon, wer) {
    const s = this.S, byl = s.kto; Object.assign(s, { kto, od, kon, wer: wer || s.wer + 1 }); if (!this.gram || byl === kto) return;
    if (kto === this.ja()) { dzwiek.ton(660, .16, .09, 'square'); setTimeout(() => dzwiek.ton(440, .3, .09, 'square'), 160); ui.komunikat(['Gonisz!', 'Za 3 sekundy możesz kogoś dotknąć autem.'], 'stop', 3500); } else { dzwiek.ton(880, .12, .06); ui.komunikat([byl === this.ja() ? 'Masz go!' : 'Uciekaj!', 'Teraz goni ' + this.rej(kto) + '.'], 'ok', 3200); }
  },
  klatka(dt) {
    if (!this.moze()) { if (this.S) this.zeruj(); return; } const t = razem.teraz(), g = gracz;
    for (const q of this.admini()) if (q.ber && q.ber.w && this.trwa(q.ber)) this.przyjmij(q.ber);
    const s = this.S; if (s && s.kon && t > s.kon) { this.koniec(); return; } if (!this.trwa(s)) { this.zeruj(); return; }
    const L = this.graja(); if (!this.gram) { if (!L.length) { this.zeruj(); return; } if (this.zap !== s.gra && gra.stan === 'jazda') { this.zap = s.gra; dzwiek.dobrze(); ui.komunikat([L[0].rej + ' zaprasza do berka autami', ui.dotyk() ? 'Dołączysz w pauzie.' : 'Naciśnij T, żeby dołączyć.'], 'ok', 7000); } this.pokaz(dt, L); return; }
    if (razem.gdzie() !== this.tu || this.czym()) { this.gram = false; this.wyslij(); ui.komunikat(this.czym() || 'Inne miejsce, więc wychodzisz z berka.', '', 3500); return; }
    if ((this.nadT -= dt) <= 0) this.wyslij();
    const ja = this.ja(), nry = [ja, ...L.map(q => nrGracza(q.id))], szef = Math.min(...nry) === ja;
    if (!s.kon) { if (szef && L.length && t - s.gra > BEREK.start) { const r = Math.round(t); this.zmien(nry[Math.floor(Math.random() * nry.length)], r, r + BEREK.czas); this.wyslij(); } this.pokaz(dt, L); return; }
    if (!L.length) { if ((this.pusto += dt) > BEREK.brak) { this.stara = s.gra; this.zeruj(); ui.komunikat('Koniec berka. Nie ma już z kim grać.', '', 3500); } return; } this.pusto = 0;
    /* goniący wyszedł albo stoi w pauzie: po chwili goni ktoś inny */
    const B = L.find(q => nrGracza(q.id) === s.kto); if (s.kto !== ja && (!B || B.pak[7] & FL.pauza)) { if ((this.brakT += dt) > BEREK.brak && szef) { const N = nry.filter(n => n !== s.kto); this.zmien(N[Math.floor(Math.random() * N.length)], Math.round(t), s.kon); this.wyslij(); } } else this.brakT = 0;
    if (s.kto === ja) { this.moj += dt; if (t - s.od > BEREK.ochrona && gra.stan === 'jazda' && !g.pieszo) for (const q of L) if (this.dotyk(q)) { this.zmien(nrGracza(q.id), Math.round(t), s.kon); this.wyslij(); break; } } this.pokaz(dt, L);
  },
  /* dotknięcie: zderzaki prawie się stykają; kto stoi w pauzie albo leci, jest bezpieczny */
  dotyk(q) { const g = gracz, f = q.pak[7]; return !(f & (FL.pauza | FL.plac | FL.heli)) && Math.abs(q.x - g.x) < 14 && Math.abs(q.z - g.z) < 14 && Math.abs((q.pak[9] || 0) - (g.wys || 0)) < 2.2 && !!styk(g, { x: q.x, z: q.z, k: q.k, dl: q.dl + 1.6, sz: q.sz + 1.2 }); },
  koniec() {
    const s = this.S, L = [['Ty', Math.round(this.moj), 1], ...this.graja().map(q => [q.rej, q.ber.sek, 0])].sort((a, b) => a[1] - b[1]); this.stara = s.gra; if (this.gram) { dzwiek.dobrze(); ui.komunikat([L[0][2] ? 'Wygrywasz berka!' : 'Berka wygrywa ' + L[0][0], 'Czas gonienia: ' + L.slice(0, 5).map(q => q[0] + ' ' + q[1] + ' s').join(', ') + '.'], 'ok', 9000); } this.zeruj();
  },
  /* ---------- co widać ---------- */
  cel(L) { const s = this.S; if (!this.gram || !s || !s.kon) return null; return s.kto === this.ja() ? L.filter(q => q.widac).sort((a, b) => a.d - b.d)[0] || null : L.find(q => nrGracza(q.id) === s.kto) || null; },
  pokaz(dt, L) {
    const q = this.cel(L), jest = !!q && q.widac && q.d < 500; if (!jest) { if (this.znak) this.znak.visible = false; return; }
    if (!this.znak) { const m = this.znak = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.1, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false })); scena.add(m); } const Z = this.znak, k = kl(q.d / 22, .7, 5); this.obr = (this.obr || 0) + dt * 2; Z.visible = true; Z.material.color.set(this.S.kto === this.ja() ? 0xffc400 : 0xff2a1f); Z.scale.setScalar(k); Z.rotation.y = this.obr; Z.position.set(q.x, q.G.position.y + 3.1 + k * .9 + Math.sin(this.obr * 1.6) * .12 * k, q.z);
  },
  kropka(p) { return this.gram && this.S && this.S.kon && nrGracza(p.id) === this.S.kto ? '#ff2a1f' : ''; },
  opis() {
    const s = this.S; if (!this.trwa(s) || !this.moze()) return ''; if (!this.gram) return ui.dotyk() ? 'Berek trwa. Dołącz w pauzie' : 'Berek trwa. T: dołącz'; if (!s.kon) return this.graja().length ? 'Berek: zaraz losowanie' : 'Berek: czekamy na drugą osobę'; const r = Math.max(0, Math.ceil((s.kon - razem.teraz()) / 1000)), q = this.cel(this.graja()), m = q ? ' ' + (q.d < 30 ? Math.round(q.d) : Math.round(q.d / 10) * 10) + ' m' : ''; return (s.kto === this.ja() ? 'Gonisz! ' + (q ? q.rej + m : '') : 'Goni ' + this.rej(s.kto) + m) + ' · ' + Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0');
  }
};
Object.assign(AKCJE, { berek: () => { wznow(); berek.klik(); } });
addEventListener('keydown', e => { if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || gra.stan !== 'jazda' || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return; berek.klik(); });
