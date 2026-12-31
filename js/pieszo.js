/* ============================================================
   PIESZO — klawisz F: wysiadasz z auta i chodzisz po mieście.
   Auto zostaje tam, gdzie stoi, i czeka. Wsiadanie do innych aut:
   kolekcja.js. Zielone hulajnogi: hulajnogi.js.
   Gdy gracz idzie, gracz.x i gracz.z to miejsce człowieka, a nie auta,
   dzięki temu ruch uliczny, mapa i wczytywanie miasta działają same.
   ============================================================ */
'use strict';
const PIESZO = { r: .27, chod: 1.55, trucht: 3.1, sprint: 5.4, przysp: 6.5, skok: 3.5, dl: .5, sz: .56 }, _cz = new THREE.Vector3(), _ck = new THREE.Vector3(), OS_Y = new THREE.Vector3(0, 1, 0);
Object.assign(klaw, { szybko: false });
const pieszo = {
  P: null, A: null, stan: '', t: 0, ky: 0, kp: .16, od: 3.5, mysz: 9, vy: 0, h: 0, faza: 0, tS: 0, mrug: 2, hul: null, komT: 0,
  /* ---------- kiedy wolno ---------- */
  moze() { const L = gra.lekcja, g = gracz; return gra.stan === 'jazda' && !L.egzamin && !L.szalona && ['miasto', 'lodz', 'ulica'].includes(gra.typ) && !naPlacu() && !g.czolg && !g.heli && !g.tonie && !dzialo.roz && !czolg.goni && !czolg.zg && !czolg.film; },
  czemuNie() { const g = gracz, L = gra.lekcja; if (gra.stan !== 'jazda') return ''; if (g.czolg) return 'Z czołgu nie wysiądziesz. Zmień auto w pauzie.'; if (g.heli) return 'Z helikoptera nie wysiądziesz. Zmień auto w pauzie.'; if (g.bean && (sciana.S || bean.y > .3)) return 'Najpierw zjedź z budynku na ziemię.'; if (g.mgs && mgs.y > .2) return 'Najpierw wyląduj.'; if (L.egzamin) return 'Na egzaminie zostań w aucie.'; if (naPlacu() || L.szalona || !['miasto', 'lodz', 'ulica'].includes(gra.typ)) return 'Tutaj nie można wysiąść. Zrobisz to w jeździe po mieście.'; return ''; },
  /* plik z postacią jest duży, więc wczytuje się po cichu po ruszeniu w trasę */
  przygotuj() { if (this.P || this.czeka) return this.czeka || Promise.resolve(); return this.czeka = wczytajPostac().then(async () => { const P = new Bohater(); await Promise.all(P.W.obrazy); await P.stroj(this.ubior(gracz.G)).catch(() => {}); /* karta graficzna dostaje wszystko wcześniej, żeby gra nie przycięła się przy wysiadaniu */ for (const m of Object.values(P.W.mat)) for (const t of [m.map, m.normalMap]) if (t && render.initTexture) render.initTexture(t); scena.add(P.G); P.G.position.y = -50; render.compile(P.G, kamera); P.G.visible = false; this.P = P; }).finally(() => { this.czeka = null; }); },
  /* za kierownicą Porsche i auta elektrycznego jeździ się w garniturze, a w aucie Mr. Beana w jego marynarce */
  ubior: G => G && G.userData.bean ? 'bean' : G && G.userData.typ === 'aston' ? 'johnny' : G && G.userData.typ === 'radiowoz' ? 'policja' : drzwi.doGory(G) ? 'garnitur' : 'zwykly',
  /* ---------- klawisz F ---------- */
  klawiszF() {
    if (gra.stan !== 'jazda' || moceR.stoi()) return; const g = gracz; if (!g.pieszo) { this.wysiadz(); return; } if (this.stan === 'wysiada' || this.stan === 'wsiada' || this.stan === 'idzieDo' || this.stan === 'lot' || this.stan === 'lezy' || this.stan === 'spada') return; if (this.hul) { hulajnogi.zejdz(); return; }
    const T = kolekcja.przy(), d = T ? 99 : this.doDrzwi(), h = hulajnogi.przy(g.x, g.z); if (T && !(h && h.d < T.d)) { kolekcja.wsiadz(T); return; } if (h && h.d < d) { hulajnogi.wsiadz(h.h); return; } if (d < 5) { this.wroc(); return; } if (h) { hulajnogi.wsiadz(h.h); return; }
    ui.komunikat('Twoje auto stoi ' + Math.round(Math.hypot(this.A.x - g.x, this.A.z - g.z)) + ' m stąd. Podejdź do niego i naciśnij F.', '', 2800);
  },
  async wysiadz() {
    const g = gracz, nie = this.czemuNie(); if (nie) { ui.komunikat(nie, 'zle', 3000); return; } if (!this.moze()) return; if (Math.abs(g.v) > 1.6) { ui.komunikat('Najpierw zatrzymaj auto.', 'zle', 2200); return; }
    if (!this.P) { ui.komunikat('Chwila, odpinam pasy.', '', 1800); try { await this.przygotuj(); } catch (e) { ui.komunikat('Nie udało się wczytać postaci. Sprawdź internet.', 'zle', 3500); return; } if (!this.moze() || g.pieszo || Math.abs(g.v) > 1.6) return; }
    if (g.skala) mgs.malej(); const A = this.A = { x: g.x, z: g.z, k: g.k, kv: g.k, v: 0, dl: g.dl, sz: g.sz, wys: g.wys || 0, wy: g.wys || 0, G: g.G, moje: true, d: 0, dx: kolekcja.dxO(g.G), dy: kolekcja.dy(g.G) }; const wolna = [-1, 1].find(s => !this.zajete(...this.obok(s))); if (wolna === undefined) { this.A = null; ui.komunikat('Nie ma miejsca, żeby otworzyć drzwi. Podjedź kawałek.', 'zle', 3000); return; } A.str = wolna;
    this.zapis = { dl: g.dl, sz: g.sz, wysC: g.wysC, kamera: gra.kamera, manual: g.manual, trasa: gra.trasa }; this.wylaczSwiatla(g.G.userData); if (g.sport !== undefined && g.zm < 1) { g.zm = 1; g.pokaz(0); } Object.assign(g, { pieszo: true, duch: false, dl: PIESZO.dl, sz: PIESZO.sz, v: 0, kier: 0, awar: false, wysC: 1.75, om: 0, poslizg: 0, gaz: 0, ham: 0, uszkA: g.uszk });
    if (gra.kamera !== 'za') ustawKamere('za'); else kamera.userData.nowa = true; g.G.visible = true; this.ky = A.k + (A.str < 0 ? .5 : -.5); this.kp = .2; this.od = 3.6; this.mysz = 9; this.h = this.vy = 0; this.zacznij('wysiada'); g.zm = 1; g.G.scale.set(1, 1, 1); this.P.stroj(this.ubior(g.G)).catch(() => {}); this.P.G.visible = true; const F = this.fotel(); g.x = F[0]; g.z = F[1]; g.k = g.kv = A.k; drzwi.otworz(A.G, A.str); this.stuk0 = this.stuk1 = false; pozaP.jest = false; this.dodajAuto(); this.napis(); dzwiek.ton(150, .06, .12, 'triangle');
  },
  wylaczSwiatla(U) { for (const k of ['lewy', 'prawy', 'stop', 'wst']) if (U[k]) U[k].visible = false; },
  /* miejsce przy drzwiach: strona −1 lewa, 1 prawa; m = odległość od karoserii, x = wzdłuż auta */
  punkt(str, m, x) { const A = this.A, c = Math.cos(A.k), s = Math.sin(A.k), a = (x === undefined ? -.36 : x) + (A.dx || 0), b = str * (A.sz / 2 + m); return [A.x + c * a - s * b, A.z + s * a + c * b]; },
  /* miejsce, w którym stoi się przy otwieraniu drzwi */
  obok(str) { const [m, x] = drzwi.stan(this.A.G); return this.punkt(str, m, x - (this.A.dx || 0)); },
  fotel() { return this.punkt(this.A.str, .36 - this.A.sz / 2, -.2); },
  zajete(x, z) { return przeszkodyPrzy(x, z).some(q => !q.znak && wypchnij(q, x, z, .26, gracz.wys || 0)) || [...ruch.auta, ...ruch.goscie].some(q => q !== this.A && Math.abs(q.x - x) < 9 && Math.abs(q.z - z) < 9 && wProstokacie(q, x, z, .25)); },
  doDrzwi() { const A = this.A, g = gracz; if (!A || Math.abs((g.wys || 0) - A.wys) > 2) return 99; const [x, z] = this.punkt(-1, .5); return Math.min(Math.hypot(x - g.x, z - g.z), wProstokacie(A, g.x, g.z, 1.3) ? 1.4 : 99); },
  zacznij(s) { this.stan = s; this.t = 0; if (this.P) this.P.zapamietaj(); },
  dodajAuto() { if (this.A && gracz.pieszo && !ruch.goscie.includes(this.A)) ruch.goscie.push(this.A); }, zdejmijAuto() { ruch.goscie = ruch.goscie.filter(q => !q.moje || q.zostaje); },
  /* ---------- powrót do auta ---------- */
  wroc() {
    const A = this.A, g = gracz, S = [g.x, g.z], m = .42, w = przyAucie(A, ...S, m), R = w || S, pocz = w ? [w] : []; let naj = null;
    /* drzwi kierowcy są ważniejsze, ale gdy nie da się do nich dojść, zostają drzwi pasażera */
    for (const str of [-1, 1]) for (const kier of [1, -1]) { const E = this.obok(str), n = rogiAuta(A, R, E, m, kier); if (!n) continue; const l = [...pocz, ...n.l, E], c = n.d + this.tlok([S, ...l]) * 40 + (str > 0 ? 25 : 0); if (!naj || c < naj.c) naj = { c, l, str }; }
    if (!naj) naj = { l: [this.obok(-1)], str: -1 }; A.str = naj.str; this.droga = naj.l; this.zacznij('idzieDo');
  },
  /* ile razy na tej drodze stoi coś, przez co nie da się przejść */
  tlok(l) { let n = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / .3); for (let j = i === 1 ? 2 : 1; j <= k; j++) if (this.zajete(ax + (bx - ax) * j / k, az + (bz - az) * j / k)) n++; } return n; },
  /* oddaje graczowi auto; cicho = bez zmiany miejsca, bo zaraz ktoś je ustawi */
  koniec(cicho) {
    const g = gracz, A = this.A, Z = this.zapis; if (!g || !g.pieszo) return; if (this.hul) hulajnogi.oddaj(); drzwi.zamknij(); g.pieszo = false; this.A = null; this.stan = ''; this.zdejmijAuto(); if (this.P) this.P.G.visible = false; Object.assign(g, { dl: Z.dl, sz: Z.sz, wysC: Z.wysC, manual: Z.manual, v: 0, om: 0, skret: 0 }); if (!cicho) { Object.assign(g, { x: A.x, z: A.z, k: A.k, kv: A.k, wys: A.wys }); g.wsteczny = false; g.bieg = g.nowy = g.manual ? 0 : 1; if (g.manual) { g.galka = [...KULISA[0]]; g.galka0 = KULISA[0]; } }
    klaw.szybko = klaw.skok = false; if (document.pointerLockElement) { this.sam = true; document.exitPointerLock(); } if (gra.stan !== 'menu') { ustawKamere(Z.kamera); camK = g.k; } pozaP.jest = false; gra.radaT = gra.czas + 9; g.pokaz(0); if (!cicho && gra.mod === lodz) { lodz.P = null; lodz.sledz(); } sedzia.prevD = sedzia.wSkrz = sedzia.wlot = null; this.napis();
  },
  /* ---------- krok świata ---------- */
  krok(dt) {
    const g = gracz, M = gra.mod; gra.czas += dt; gra.pogP = true; gra.man = null; this.dodajAuto(); krokSwiata(dt); crash.krok(dt); pancer.krok(dt); ruch.zdarzenia.splice(0).forEach(z => { if (z.typ === 'dzwonek' && Math.hypot(z.x - g.x, z.z - g.z) < 60) dzwiek.dzwonek(); }); if (!g.pieszo) return; if (M === lodz) lodz.teren = 'chodnik'; sedzia.kolT -= dt; this.t += dt; const x0 = g.x, z0 = g.z; this['s_' + (this.stan || 'chodzi')](dt); if (!g.pieszo) return;
    if (this.stan === 'chodzi' || this.stan === 'lot' || this.stan === 'lezy') this.fizyka(dt, x0, z0); gra.dyst += Math.hypot(g.x - x0, g.z - z0); this.trabia(dt); hulajnogi.krok(dt);
    Object.assign(g, { gaz: 0, ham: 0, recz: false, wsteczny: false, bieg: 1, obroty: 0, poslizg: 0, a: 0, przech: 0, poch: 0, skret: 0, pochyl: 0, bokiem: 0, spad: 0 });
  },
  /* w którą stronę i jak szybko chce iść gracz; kierunek liczy się względem kamery */
  chce() { const f = st.gaz - st.ham, b = Math.abs(st.skret) > .05 && st.analog ? st.skret : (klaw.prawo || dotyk.prawo ? 1 : 0) - (klaw.lewo || dotyk.lewo ? 1 : 0), m = Math.min(1, Math.hypot(f, b)); return m < .12 ? null : { k: this.ky + Math.atan2(b, f), m }; },
  szybki() { return klaw.szybko || !!dotyk.recz && ui.dotyk(); },
  s_chodzi(dt) {
    if (this.hul) { hulajnogi.jedz(dt); return; } if (pistolet.celuje()) { pistolet.ruch(dt); return; } const g = gracz, C = this.chce(), oczami = gra.kamera === 'kabina', vm = this.szybki() ? PIESZO.sprint : PIESZO.trucht * (klaw.wolno ? .5 : 1); let vd = 0; if (C) { const dk = kat(C.k - (oczami ? g.kv : g.k)); vd = (C.m < .6 ? PIESZO.chod : vm) * kl(.35 + .65 * Math.cos(dk), .22, 1); const ob = lerp(11, 5.2, kl(g.v / 5, 0, 1)) * dt; if (oczami) { g.kv = kat(g.kv + kl(dk, -ob * 1.6, ob * 1.6)); g.k = kat(g.k + kl(kat(this.ky - g.k), -9 * dt, 9 * dt)); } else { this.om = lerp(this.om || 0, kl(dk * 9, -ob / dt, ob / dt), Math.min(1, dt * 14)); g.k = kat(g.k + this.om * dt); g.kv = g.k; } } else this.om = lerp(this.om || 0, 0, Math.min(1, dt * 10));
    if (this.h > .02) vd = g.v; g.v += kl(vd - g.v, -PIESZO.przysp * 1.5 * dt, PIESZO.przysp * dt); if (g.v < .02 && !C) g.v = 0; g.x += Math.cos(g.kv) * g.v * dt; g.z += Math.sin(g.kv) * g.v * dt; if ((klaw.recz && !this.trzymaS) && this.h < .02 && !this.vy) { this.vy = PIESZO.skok; this.tS = 0; dzwiek.krokB(.5, .8); } this.trzymaS = klaw.recz;
  },
  /* idzie do drzwi swojego auta */
  s_idzieDo(dt) {
    const g = gracz, p = this.droga[0]; if (!p) return; const dx = p[0] - g.x, dz = p[1] - g.z, d = Math.hypot(dx, dz), ost = this.droga.length === 1, A = this.A; if (d < (ost ? .06 : .25) || this.t > 7) { this.droga.shift(); if (this.t > 7 || !this.droga.length) { this.kS = kat(g.k - A.k); this.pS = [g.x, g.z]; g.v = 0; this.zacznij('wsiada'); this.stuk0 = this.stuk1 = false; drzwi.otworz(A.G, A.str); } return; }
    const vd = Math.min(ost ? Math.max(.5, d * 3) : 9, d > 3 || !ost ? PIESZO.trucht : 1.9); g.v += kl(vd - g.v, -9 * dt, 7 * dt); g.k = g.kv = kat(g.k + kl(kat(Math.atan2(dz, dx) - g.k), -10 * dt, 10 * dt)); const v = Math.min(g.v * dt, d); g.x += dx / d * v; g.z += dz / d * v; if (this.chce() && this.t > .6 && Math.cos(this.chce().k - Math.atan2(dz, dx)) < -.3) this.zacznij('chodzi');
  },
  /* wysiada: 0 drzwi, .45 obrót na fotelu, .95 wstaje, 1.75 odsuwa się i zamyka drzwi */
  s_wysiada() { const T = drzwi.gora ? 3.6 : 2.5; this.scena(this.t / T); if (this.t >= T) { this.scena(1); drzwi.zamknij(); this.zacznij('chodzi'); this.t = 9; this.P.s0 = null; ui.komunikat([ui.dotyk() ? 'Przyciski: idź i skręcaj' : 'WSAD: idź, Shift: biegnij, spacja: skok', gracz.johnny ? (ui.dotyk() ? 'Czerwony przycisk: celuj, a potem strzelaj' : 'P: celuj w najbliższą osobę, drugie P: strzał. F: wróć do auta') : ui.dotyk() ? 'Przeciągnij palcem, żeby się rozejrzeć' : 'Kliknij obraz, żeby rozglądać się myszą. F: wróć do auta'], '', 6000); } },
  s_wsiada() { if (this.t < .1 && this.P) this.P.stroj(this.ubior(this.A.G)).catch(() => {}); const T = drzwi.gora ? 3.8 : 3; this.scena(1 - this.t / T); if (this.t >= T) { this.koniec(); dzwiek.start(); kolekcja.wsiadl(); } },
  /* q od 0 (siedzi w aucie) do 1 (stoi obok) */
  scena(q) {
    q = kl(q, 0, 1); const g = gracz, A = this.A, s = A.str, wys = this.stan === 'wysiada', F = this.fotel(), P1 = this.punkt(s, -.2, -.26), P2 = this.punkt(s, .46, -.34), P3 = this.obok(s), m = (u, v, t) => [lerp(u[0], v[0], t), lerp(u[1], v[1], t)]; let a, b, c, k, D;
    if (wys) { a = gladko(.12, .4, q); b = gladko(.4, .66, q); c = gladko(.66, .8, q); k = A.k + s * (Math.PI / 2 * a - .75 * c); D = q < .5 ? gladko(0, .2, q) : 1 - gladko(.76, .97, q); }
    else { /* staje przodem do auta, otwiera drzwi, robi krok i obraca się, siada, wciąga nogi i zamyka drzwi */
      const t = 1 - q, o = gladko(0, .12, t), e = gladko(.23, .43, t); a = 1 - gladko(.62, .84, t); b = 1 - gladko(.42, .64, t); c = 1 - gladko(.24, .42, t); k = A.k + (t < .23 ? this.kS + kat(-s * Math.PI / 2 - this.kS) * o : s * Math.PI / 2 * (e < 1 ? 2 * e - 1 : a)); D = t < .6 ? gladko(.07, .25, t) : 1 - gladko(.84, .985, t); }
    let p = m(F, P1, a); p = m(p, P2, b); p = m(p, P3, c); if (!wys && q > .85) p = m(this.pS, p, gladko(0, .1, 1 - q)); const x0 = g.x, z0 = g.z; g.x = p[0]; g.z = p[1]; g.k = g.kv = kat(k); g.v = 0; this.krS = Math.hypot(g.x - x0, g.z - z0); this.sc = { a, b, c, q };
    drzwi.kat(D); if (D > .15 && !this.stuk0) { this.stuk0 = true; dzwiek.ton(110, .09, .1, 'triangle'); } if ((wys ? q > .95 : q < .03) && !this.stuk1) { this.stuk1 = true; dzwiek.stuk(.28); } this.D = D; g.wys = A.wys;
  },
  /* ---------- zderzenia, skok i podłoże ---------- */
  grunt(x, z) { return heli.teren(x, z)[0]; },
  fizyka(dt, x0, z0) {
    const g = gracz, r = this.hul ? .34 : PIESZO.r, wGorze = this.h > .75; let bum = null;
    for (let i = 0; i < 2; i++) { for (const q of przeszkodyPrzy(g.x, g.z)) { if (q.dom && q.dom.lek === 1 || wGorze && (q.niski || q.plot && !q.siatka) || Math.abs(q.x) > 5e4) continue; const e = q.krzak ? null : wypchnij(q, g.x, g.z, r, g.wys || 0); if (e) { g.x += e[0]; g.z += e[1]; bum = e; } } for (const L of [ruch.auta, ruch.goscie, pancer.lista]) for (const q of L) { if (!q.dl || Math.abs(q.x - g.x) > 9 || Math.abs(q.z - g.z) > 9 || q.vr || q.wy !== undefined && Math.abs(q.wy - (g.wys || 0)) > 2) continue; const e = wypchnij({ x: q.x, z: q.z, k: q.k, w: q.dl, d: q.sz }, g.x, g.z, r); if (!e) continue; if (this.uderzylo(q)) return; g.x += e[0]; g.z += e[1]; bum = e; } for (const T of ruch.tramy) for (const q of T.czl) if (q.dl && Math.abs(q.x - g.x) < 18 && Math.abs(q.z - g.z) < 18) { const e = wypchnij({ x: q.x, z: q.z, k: q.k, w: q.dl, d: q.sz }, g.x, g.z, r); if (e) { if (this.uderzylo(Object.assign({}, q, { v: T.v }))) return; g.x += e[0]; g.z += e[1]; bum = e; } } }
    if (bum) { const l = Math.hypot(...bum) || 1, w = -(Math.cos(g.kv) * bum[0] + Math.sin(g.kv) * bum[1]) / l; if (w > 0) { if (this.hul && Math.abs(g.v) > 4.2 && w > .75) { this.upadnij(bum[0] / l * 2.2, bum[1] / l * 2.2, 2); return; } g.v *= 1 - Math.min(1, w * w) * Math.min(1, dt * (this.hul ? 30 : 9)); } }
    /* przechodnie lekko się rozstępują */
    for (const p of ruch.piesi) if (p.jest && !p.upadek && p.x !== undefined) { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d < .5 && d > .01) { g.x += dx / d * (.5 - d) * .6; g.z += dz / d * (.5 - d) * .6; if (this.hul && Math.abs(g.v) > 3.4) { powalPieszego(p, Math.cos(g.k) * g.v * .7, Math.sin(g.k) * g.v * .7); g.v *= .4; dzwiek.stuk(.25); } else if (Math.abs(g.v) > 4.6 && !(this.komT > gra.czas)) { this.komT = gra.czas + 5; dzwiek.stuk(.1); g.v *= .5; } } }
    const [h, woda] = heli.teren(g.x, g.z); if (woda || heli.poza(g.x, g.z)) { g.x = x0; g.z = z0; g.v = 0; if (!(this.komT > gra.czas)) { this.komT = gra.czas + 5; ui.komunikat(woda ? 'Woda jest za głęboka.' : 'Tu kończy się mapa.', '', 2400); } }
    if (this.vy || this.h > 0) { this.vy -= 9.81 * dt; this.h += this.vy * dt; if (this.h <= 0) { if (this.stan === 'chodzi') dzwiek.krokB(.6, .9); this.h = this.vy = 0; this.lad = .22; } } const y = this.gY = this.gY === undefined || Math.abs(this.gY - h) > 1.2 ? h : lerp(this.gY, h, Math.min(1, dt * 14)); g.wys = y + this.h;
  },
  /* rozpędzone auto przewraca; po chwili postać sama wstaje */
  uderzylo(q) { const k = q.kv === undefined ? q.k : q.kv, vx = q.vx !== undefined && q.wrak ? q.vx : Math.cos(k) * (q.v || 0), vz = q.vz !== undefined && q.wrak ? q.vz : Math.sin(k) * (q.v || 0), V = Math.hypot(vx, vz), g = gracz, wz = (g.x - q.x) * vx + (g.z - q.z) * vz; if (q.moje || V < 2.6 || wz < 0) return false; this.upadnij(vx * .85, vz * .85, Math.min(5, 1.6 + V * .16)); return true; },
  upadnij(vx, vz, vy) { if (this.stan === 'lot' || this.stan === 'lezy') return; if (this.hul) hulajnogi.porzuc(vx, vz); const V = Math.hypot(vx, vz), g = gracz; this.vx = vx; this.vz = vz; this.vy = vy; this.h = Math.max(this.h, .03); this.kC = V > .5 ? Math.atan2(-vz, -vx) : g.k; g.v = 0; this.zacznij('lot'); dzwiek.stuk(Math.min(.7, .2 + V * .04)); gra.wstrzas = Math.min(.5, V / 20); gapie(g.x, g.z, null); },
  s_lot(dt) { const g = gracz, t = this.h > 0 ? .3 : 4.2, e = Math.exp(-dt * t); this.vx *= e; this.vz *= e; g.x += this.vx * dt; g.z += this.vz * dt; g.k = kat(g.k + kat(this.kC - g.k) * Math.min(1, dt * 9)); g.kv = g.k; if (this.h <= 0 && Math.hypot(this.vx, this.vz) < .35 && this.t > .8) { this.stan = 'lezy'; this.t = 0; } },
  s_spada(dt) { spadochron.krok(dt); },
  s_lezy() { gracz.v = 0; if (this.t > 3.9) { this.zacznij('chodzi'); if (!(this.komT > gra.czas)) { this.komT = gra.czas + 6; ui.komunikat(losEl(['Nic Ci nie jest. Uważaj na auta.', 'Uff, tylko siniak.', 'Rozglądaj się przed wejściem na jezdnię.']), '', 2800); } } },
  /* kierowca, któremu zastawiasz drogę, w końcu trąbi */
  trabia(dt) { this.trT = (this.trT || 0) - dt; if (this.trT > 0) return; for (const p of ruch.auta) if (p.zaGraczem && p.v < .4 && (p.czekal || 0) > 2.5 && Math.hypot(p.x - gracz.x, p.z - gracz.z) < 14) { this.trT = losuj(3, 6); dzwiek.klaks(8); return; } this.trT = .4; },
  /* ---------- poza postaci ---------- */
  pokaz(dt) {
    const g = gracz, P = this.P, G = P.G; G.visible = true; G.position.set(g.x, g.wys || 0, g.z); G.rotation.set(0, -g.k, 0, 'YXZ'); this.mrug -= dt; if (this.mrug < -.16) this.mrug = losuj(1.4, 5); const mr = this.mrug < 0 ? Math.sin(-this.mrug / .16 * Math.PI) : 0, T = gra.czas, V = Math.abs(g.v); let wS = 1;
    if (this.hul) { hulajnogi.poza(P, dt); wS = .5; }
    else if (this.stan === 'lot' || this.stan === 'lezy') { const w = this.stan === 'lot' ? 0 : gladko(.7, 3.9, this.t); P.nagranie('zziemi', this.stan === 'lot' ? 0 : w, 1, true); P.uloz(); if (this.stan === 'lot') { P.przejscie(kl(this.t / .4, 0, 1)); G.position.y += .25 * Math.sin(kl(this.t / .5, 0, 1) * Math.PI) * (this.h > 0 ? 1 : 0); } P.dlon('L', .3); P.dlon('R', .3); wS = 0; }
    else if (this.stan === 'spada') { spadochron.poza(P); wS = .5; }
    else if ((this.stan === 'wysiada' || this.stan === 'wsiada') && this.sc) this.pozaDrzwi(P, dt);
    else { this.chod(P, dt, V); P.przejscie(this.t / .28); if (this.lad > 0) this.lad -= dt; }
    /* głowa patrzy tam, gdzie kamera, a w bezruchu lekko się rozgląda */
    const K = P.K; if (wS) { const p = this.stan === 'chodzi' ? kl(kat(this.ky - g.k) - pistolet.tw, -1.15, 1.15) * (Math.abs(kat(this.ky - g.k)) > 2.2 ? .25 : 1) : 0, cel = p * wS + (V < .2 && this.stan === 'chodzi' ? .16 * Math.sin(T * .41) * Math.sin(T * .23 + 1) : 0); this.gl = lerp(this.gl || 0, cel, Math.min(1, dt * 5)); const pi = kl((.16 - this.kp) * .35, -.22, .3) * (this.stan === 'chodzi' ? 1 : 0); this.gp = lerp(this.gp || 0, pi, Math.min(1, dt * 5)); for (const [n, w] of [['spine01', .16], ['neck02', .3], ['head', .42]]) { _bq.setFromAxisAngle(OS_Y, -this.gl * w); K[n].quaternion.multiply(_bq); } _bq.setFromAxisAngle(_bv.set(0, 0, 1), this.gp); K.head.quaternion.multiply(_bq); }
    pistolet.poza(P, dt); P.oczy(Math.max(mr, this.stan === 'lezy' && this.t < .8 ? 1 : 0), 0, kl(-(this.gl || 0) * .12 + .05 * Math.sin(T * .7), -.2, .2)); if (this.hul) hulajnogi.dopasuj(P); if (gra.stan === 'jazda') this.slad(dt, V);
  },
  /* prawdziwe nagrania chodu, truchtu i biegu mieszane według prędkości, zawsze w tej samej fazie kroku */
  chod(P, dt, V) {
    const R = P.W.ruch, a = gladko(.1, 1.1, V), t = gladko(1.7, 2.9, V), b = gladko(3.3, 4.2, V), dlg = lerp(lerp(R.chod.v * R.chod.T, R.trucht.v * R.trucht.T, t), R.bieg.v * R.bieg.T, b) * (V < R.chod.v ? lerp(.62, 1, V / R.chod.v) : V > R.bieg.v ? Math.pow(V / R.bieg.v, .45) : 1); this.faza += (this.h > .05 ? .25 : 1) * (this === pieszo && pistolet.zn < 0 ? -1 : 1) * V * dt / dlg; const f = this.faza; let pierw = true; const daj = (n, x, w) => { if (w > .002) { P.nagranie(n, x, w, pierw); pierw = false; } };
    daj('stoi', gra.czas / R.stoi.T, 1 - a); daj('chod', f, a * (1 - t)); daj('trucht', f, a * t * (1 - b)); daj('bieg', f, a * b); P.uloz(); const K = P.K, w = gladko(0, .12, this.h);
    /* skok: nogi podkurczone, przy lądowaniu ugięte */
    if (w > 0) { P.zapamietaj(); P.nagranie('bieg', .1, 1, true); P.uloz(); P.przejscie(w * .8); } if (this.lad > 0) { const z = Math.sin(this.lad / .22 * Math.PI) * .1; K.root.position.y -= z; for (const s of 'LR') { K['upperleg01.' + s].rotateZ(z * 3.4); K['lowerleg01.' + s].rotateZ(-z * 6.4); K['foot.' + s].rotateZ(z * 3); } }
    /* w zakręcie ciało kładzie się do środka, a przy ruszaniu pochyla */
    const l = kl((this.om || 0) * V * .02, -.24, .24); this.pr = lerp(this.pr || 0, l, Math.min(1, dt * 7)); P.G.rotation.x = this.pr; this.vP = lerp(this.vP === undefined ? V : this.vP, V, Math.min(1, dt * 4)); P.G.rotation.z = -kl((V - this.vP) * .07, -.13, .16); const zc = lerp(.24, .5, t); P.dlon('L', zc); P.dlon('R', zc);
  },
  pozaDrzwi(P, dt) {
    const { a, b, c } = this.sc, n = this.stan === 'wsiada' ? 'siada' : 'wstaje', w = this.stan === 'wsiada' ? 1 - b : b, K = P.K, A = this.A; P.nagranie(n, w, 1 - c, true); if (c > 0) { const R = P.W.ruch, kr = kl(Math.sin(c * Math.PI) * 1.3, 0, 1); /* między drzwiami a autem robi prawdziwy krok */ this.faza += Math.min(.1, this.krS || 0) / (R.chod.v * R.chod.T * .7); P.nagranie('stoi', gra.czas / R.stoi.T, c * (1 - kr), false); if (kr > .01) P.nagranie('chod', this.faza, c * kr, false); } P.uloz(); /* w środku siedzi się niżej, a pod dachem trzeba schylić głowę */
    const nis = (1 - b) * (A.sz > 1.9 && TYPY.sport === A.G.userData.t ? .16 : .05), sch = Math.sin(kl(b * 1.25, 0, 1) * Math.PI) * .42 + (1 - b) * .06; P.G.position.y -= nis - (1 - b) * (A.dy || 0); for (const q of ['spine05', 'spine03', 'spine01']) K[q].rotateZ(-sch / 3); K.head.rotateZ(sch * .45); P.dlon('L', .3); P.dlon('R', .3); if (this.stan === 'wsiada') { if (this.t < .35) P.przejscie(this.t / .35); }
    /* dłoń popycha albo przyciąga drzwi */
    if (drzwi.Z) { const t = 1 - this.sc.q, u = this.stan === 'wysiada' ? gladko(.7, .78, this.sc.q) * (1 - gladko(.93, .99, this.sc.q)) : gladko(.02, .1, t) * (1 - gladko(.2, .27, t)); if (u > .01) { const B = drzwi.P; drzwi.Z.updateMatrixWorld(true); _cz.set(B.x0 - B.x1 + .12, A.G.userData.t.pas + .02, A.str * .02).applyMatrix4(drzwi.Z.matrixWorld); const s = A.str < 0 === (this.stan === 'wysiada') ? 'R' : 'L', kr = _ck.set(0, -1, 0).addScaledVector(_bv4.set(-Math.cos(gracz.k), 0, -Math.sin(gracz.k)), .5).clone(); P.siegnij(s, false, _cz.clone(), kr, u); P.dlon(s, .12); } }
  },
  /* odgłos stóp i kurz */
  slad(dt, V) { if (this.hul || this.h > .05 || V < .4 || this.stan !== 'chodzi' && this.stan !== 'idzieDo') { this.fK = Math.floor(this.faza * 2); return; } const n = Math.floor(this.faza * 2 + .1); if (n !== this.fK) { this.fK = n; dzwiek.krokB(kl(V / 6, .15, .9), losuj(.85, 1.15)); } },
  /* ---------- kamera za plecami ---------- */
  kat() { return gra.kamera === 'kabina' ? 72 : (kamera.aspect < .8 ? 66 : 55 + (this.hul ? 4 : 0)) - 6 * pistolet.a; },
  kamera(dt, n) {
    const g = gracz, P = this.P, obr = st.obejrz || 0; this.mysz += dt; if (this.stan === 'chodzi' && !n) { const V = Math.abs(g.v), d = kat(g.k - this.ky); if (this.mysz > (this.hul ? .9 : 1.6) && V > .5) { const w = this.hul ? 2.6 : Math.abs(d) > 2.3 ? 0 : 1.15 * kl(V / 3, .3, 1.2); this.ky = kat(this.ky + d * Math.min(1, dt * w)); this.kp = lerp(this.kp, this.hul ? .2 : .17, Math.min(1, dt * .9)); } }
    const ky = this.ky + obr * 1.6 + (st.wstecz ? Math.PI : 0), y0 = g.wys || 0, bl = gra.kamera === 'maska'; if (gra.kamera === 'kabina' && this.stan !== 'wysiada' && this.stan !== 'wsiada') { const h = _cz.setFromMatrixPosition(P.K.head.matrixWorld), c = Math.cos(ky), s = Math.sin(ky); kamera.position.set(h.x + c * .17, h.y + .1, h.z + s * .17); if (WYS.wl) kamera.position.y += WYS.d(kamera.position.x, kamera.position.z); kamera.lookAt(kamera.position.x + c * 10, kamera.position.y - Math.tan(this.kp - .16) * 10, kamera.position.z + s * 10); return; }
    if (gra.kamera === 'gora') { kamera.position.set(g.x, 17, g.z); kamera.up.set(Math.cos(ky), 0, Math.sin(ky)); kamera.lookAt(g.x, 0, g.z); return; }
    const V = Math.abs(g.v), D = (bl ? 1.9 : this.od) * (1 - .3 * pistolet.a) + kl(V * .11, 0, .8) + (this.hul ? .7 : 0), sc = this.stan === 'wysiada' || this.stan === 'wsiada' ? 1 : 0, wysH = (this.stan === 'lezy' || this.stan === 'lot' ? .9 : 1.42) + (sc ? -.1 : 0); this.wH = n || this.wH === undefined ? wysH : lerp(this.wH, wysH, Math.min(1, dt * 4)); this.oS = n || this.oS === undefined ? D : lerp(this.oS, D + sc * 1.1, Math.min(1, dt * 3)); const bok = ((bl ? .42 : .3) + .34 * pistolet.a) * (1 - sc) * (kamera.aspect < .8 ? .4 : 1), ck = Math.cos(ky), sk = Math.sin(ky), cp = Math.cos(this.kp), sp = Math.sin(this.kp);
    /* punkt, na który patrzy kamera, goni postać z lekkim opóźnieniem */
    const os = sc && this.A ? this.punkt(this.A.str, .1, -.1) : null, tx = os ? os[0] : g.x - sk * bok, tz = os ? os[1] : g.z + ck * bok, ty = y0 - this.h * .4 + this.wH - sc * .25; if (n || !this.cel || Math.hypot(this.cel.x - tx, this.cel.z - tz) > 4) this.cel = new THREE.Vector3(tx, ty, tz); const e = Math.min(1, dt * 16); this.cel.x += (tx - this.cel.x) * Math.min(1, dt * 26); this.cel.z += (tz - this.cel.z) * Math.min(1, dt * 26); this.cel.y += (ty - this.cel.y) * e; const C = this.cel;
    let w = 1; for (let t = .12; t <= 1.001; t += .08) { const X = C.x - ck * cp * this.oS * t, Z = C.z - sk * cp * this.oS * t, Y = C.y + sp * this.oS * t; if (this.zaslania(X, Y, Z)) { w = Math.max(.12, t - .1); break; } } this.kb = n ? w : lerp(this.kb === undefined ? 1 : this.kb, w, w < this.kb ? .45 : Math.min(1, dt * 2.4)); const d = this.oS * this.kb; let X = C.x - ck * cp * d, Z = C.z - sk * cp * d, Y = C.y + sp * d; const gr = this.grunt(X, Z), W = WYS.wl ? WYS.d(X, Z) : 0; Y = Math.max(Y + (WYS.wl ? WYS.nach(g.x, g.z, ky) * -d * .5 : 0), gr + W + .22); kamera.position.set(X, Y, Z); kamera.lookAt(C.x + ck * 2, C.y - sp * 2 + (WYS.wl ? WYS.nach(g.x, g.z, ky) * 1 : 0), C.z + sk * 2);
  },
  zaslania(x, y, z) { const D = heli.dach(x, z); if (D && D.h > y - .2) return true; for (const q of przeszkodyPrzy(x, z)) if (!q.r && !q.park && !q.znak && !q.krzak && !q.siatka && (q.d > 1 || q.w > 1) && heli.wysPrz(q) > y && wypchnij(q, x, z, .22)) return true; for (const L of [ruch.auta, ruch.goscie]) for (const p of L) if (p.dl && !(p.moje && this.stan !== 'chodzi' && this.stan !== 'lot' && this.stan !== 'lezy') && y < (p.wy || 0) + (p.sz > 2.2 ? 3 : 1.6) && Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9 && wProstokacie(p, x, z, .1)) return true; return false; },
  rozejrzyj(dx, dy, k) { this.mysz = 0; this.ky = kat(this.ky + dx * k); this.kp = kl(this.kp + dy * k, -.75, 1.25); },
  /* ---------- napisy ---------- */
  opis() {
    const g = gracz, A = this.A, dot = ui.dotyk(), F = dot ? 'dotknij F' : 'naciśnij F'; if (!A) return ['', '']; if (this.stan === 'spada') return ['Lecisz na spadochronie', dot ? 'Przyciskami wybierasz, gdzie wylądować' : 'WSAD: wybierz, gdzie wylądować']; const pi = pistolet.jest(); if (pistolet.celuje() && pistolet.cel.upadek) return ['Trafiony!', 'Za chwilę wstanie']; if (pistolet.celuje()) return ['Cel: ' + Math.max(1, Math.round(Math.hypot(pistolet.cel.x - g.x, pistolet.cel.z - g.z))) + ' m', dot ? 'Dotknij „Strzelaj”' : 'P: strzał, WSAD: idź']; const d = Math.hypot(A.x - g.x, A.z - g.z), ob = kat(Math.atan2(A.z - g.z, A.x - g.x) - this.ky); if (this.hul) return [d < 6 ? 'Twoje auto jest obok' : 'Do auta: ' + Math.round(d) + ' m', 'Hulajnoga: ' + (dot ? 'F' : 'klawisz F') + ', żeby zejść', 'prosto', ob]; if (this.stan === 'wysiada' || this.stan === 'wsiada' || this.stan === 'idzieDo') return [this.stan === 'wysiada' ? 'Wysiadasz' : 'Wsiadasz do auta', '']; const h = hulajnogi.przy(g.x, g.z), dd = this.doDrzwi(); const T = kolekcja.przy(); if (h && h.d < Math.min(dd, T ? T.d : 99)) return ['Zielona hulajnoga', F + ', żeby pojechać']; if (T) return kolekcja.czemuNie(T) ? ['Tu nie wsiądziesz', kolekcja.czemuNie(T)] : [kolekcja.nazwa(kolekcja.wpis(T)), F + ', żeby wsiąść']; if (dd < 5) return ['Twoje auto', F + ', żeby wsiąść']; return ['Do auta: ' + Math.round(d) + ' m', dot ? 'Kółko: bieg' : pi ? 'P: celuj, Shift: bieg' : 'Shift: bieg, spacja: skok', 'prosto', ob];
  },
  rady: ['Możesz wsiąść do każdego zaparkowanego auta. Podejdź i naciśnij F.', 'Zielone hulajnogi stoją przy chodnikach. Podejdź do jednej i naciśnij F.', 'Klawisz C zmienia kamerę, a kółko myszy ją przybliża.', 'Klawisz R przywołuje Twoje auto i sadza Cię za kierownicą.'],
  klawisze() { return `<div class="klaw">${[['W S A D', 'idź; kierunek zależy od kamery'], ['Shift', 'bieg, a na hulajnodze pełna prędkość'], ['Spacja', 'skok, a na hulajnodze hamulec'], ['F', 'wsiądź do auta obok albo na hulajnogę, zejdź z hulajnogi'], ['Mysz', 'rozglądanie się: kliknij obraz albo przeciągnij'], ...(gracz && gracz.johnny ? [['P', 'wyceluj w najbliższą osobę, a drugi raz: strzel']] : []), ['C', 'zmiana kamery'], ['R', 'auto przyjeżdża do Ciebie'], ['N', 'duża mapa'], ['Esc', 'pauza']].map(([a, b]) => `<span>${a.split(' ').map(q => `<kbd>${q}</kbd>`).join(' ')}</span><span>${b}</span>`).join('')}</div>`; },
  napis() { const H = ui.$('hud'), p = !!gracz.pieszo; H.classList.toggle('pieszo', p); H.classList.toggle('hulajnoga', p && !!this.hul); const b = ui.$('d-f'); if (b) b.textContent = p ? (this.hul ? 'Zejdź' : 'F') : 'Wysiądź'; const q = (d, a) => { const e = document.querySelector(`#d-ped [data-d=${d}]`); if (e) e.textContent = a; }; if (!gracz.heli && !gracz.czolg) { q('gaz', p ? 'Naprzód' : 'Gaz'); q('ham', p ? 'Do tyłu' : 'Hamulec'); } this.nap = p; },
  /* co klatkę */
  klatka() {
    const g = gracz; if (!g) return; if (gra.stan === 'jazda' && !g.pieszo && !this.P && !this.czeka && !gra.test && gra.czas > 3 && this.moze() && !(this.proba > 2)) { this.proba = (this.proba || 0) + 1; this.przygotuj().catch(() => { this.czeka = null; }); }
    const b = ui.$('d-f'), m = !!g.pieszo || this.moze(); if (b.hidden === m) b.hidden = !m;
    if (document.pointerLockElement && (gra.stan !== 'jazda' || !g.pieszo || duzaMapa.otw)) { this.sam = true; document.exitPointerLock(); } if (g.pieszo && this.stan === '') this.stan = 'chodzi';
  },
  /* inny gracz z multiplayera, który wysiadł z auta */
  goscG() { const G = new THREE.Group(); G.userData = { dl: PIESZO.dl, sz: PIESZO.sz, kola: [], czlowiek: true }; this.przygotuj().then(() => { const P = G.userData.P = new Bohater(); P.G.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); G.add(P.G); }).catch(() => {}); return G; },
  gosc(q, dt, hul, y) {
    const G = q.G, U = G.userData, P = U.P; G.position.set(q.x, y, q.z); G.rotation.set(0, -q.k, 0, 'YXZ'); if (!P) return; if (hul && !U.h) { hulajnogi.zbuduj(); U.h = new THREE.Mesh(hulajnogi.geo().cala, hulajnogi.mat); U.h.castShadow = true; G.add(U.h); } if (U.h) U.h.visible = hul; const V = Math.abs(q.v), R = P.W.ruch; P.G.position.y = hul ? HUL.skok : 0;
    if (hul) { P.nagranie('stoi', gra.czas / R.stoi.T, 1, true); P.uloz(); P.K.root.position.x = -.1; G.updateMatrixWorld(true); for (const s of 'LR') { const z = s === 'L' ? -1 : 1; P.siegnij(s, false, _cz.set(hulajnogi.uchX - .06, HUL.uch[1] + .04, z * HUL.uch[2]).applyMatrix4(G.matrixWorld).clone(), _ck.set(-.35, -1, z * .75).applyQuaternion(G.quaternion).clone(), 1); P.dlon(s, .6); } return; }
    const M = { faza: U.faza || 0, h: 0, lad: 0, om: 0, pr: 0, vP: V }; this.chod.call(M, P, dt, V); U.faza = M.faza; P.oczy(0, 0, 0);
  },
  naAuto() { if (!gracz.pieszo) return false; this.koniec(true); return true; }
};
dzwiek.krokB = function (s, t) { if (!this.ctx) return; const C = this.ctx, b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(), T = C.currentTime; b.buffer = this.szum; b.playbackRate.value = t || 1; f.type = 'lowpass'; f.frequency.value = 520 + s * 900; g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(.05 + s * .13, T + .008); g.gain.exponentialRampToValueAtTime(.0001, T + .11); b.connect(f); f.connect(g); g.connect(this.wy); b.start(T, Math.random() * 1.5, .16); };
/* ---------- klawisze i mysz ---------- */
addEventListener('keydown', e => { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') klaw.szybko = true; if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (gra.stan === 'jazda' && !duzaMapa.otw) { e.preventDefault(); pieszo.klawiszF(); } });
addEventListener('keyup', e => { if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') klaw.szybko = false; });
{
  const S = document.getElementById('scena'), W = new Map(), idzie = () => gra.stan === 'jazda' && gracz && gracz.pieszo && !duzaMapa.otw;
  S.addEventListener('pointerdown', e => { if (!idzie()) return; /* przy zablokowanej myszy lewy przycisk też strzela */ if (e.button === 0 && document.pointerLockElement === S && pistolet.celuje()) { pistolet.klik(); return; } W.set(e.pointerId, [e.clientX, e.clientY]); try { S.setPointerCapture(e.pointerId); } catch (x) { /* nieistotne */ } if (e.pointerType === 'mouse' && S.requestPointerLock && !gra.test) { try { const p = S.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) { /* bez blokady wystarczy przeciąganie */ } } });
  S.addEventListener('pointermove', e => { if (!idzie()) return; if (document.pointerLockElement === S) { pieszo.rozejrzyj(kl(e.movementX, -160, 160), kl(e.movementY, -160, 160), .0024); return; } const q = W.get(e.pointerId); if (!q) return; pieszo.rozejrzyj(e.clientX - q[0], e.clientY - q[1], e.pointerType === 'mouse' ? .005 : .0065); q[0] = e.clientX; q[1] = e.clientY; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) S.addEventListener(t, e => W.delete(e.pointerId)); S.addEventListener('wheel', e => { if (!idzie()) return; e.preventDefault(); pieszo.od = kl(pieszo.od * (e.deltaY > 0 ? 1.12 : .9), 1.7, 8); }, { passive: false });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { pieszo.sam = false; return; } if (!pieszo.sam && idzie()) pauza(); pieszo.sam = false; });
}
