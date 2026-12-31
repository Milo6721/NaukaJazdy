/* ============================================================
   MGS VISION, druga piątka mocy i dodatki do jazdy.
   6: tarcza energetyczna, auta się od niej odbijają. 7: konwój
   z trzech hologramów, które strzelają razem z autem. 8: zielona
   fala, światła na drodze zmieniają się na zielone, a auta robią
   miejsce. 9: autopilot, auto samo jedzie przepisowo do celu
   z mapy. 0: kolor wszystkich świateł.
   Do tego przebicie 400 km/h ze stożkiem mgły i jazda po wodzie.
   ============================================================ */
'use strict';
/* czerwony świeci przy hamowaniu, a zielony przy ładowaniu, więc tu ich nie ma; ostatni zmienia barwy sam */
const MGS_LED = [['Niebieski', 0x1f9dff], ['Turkusowy', 0x10e0d0], ['Fioletowy', 0x9a4dff], ['Różowy', 0xff3fa8], ['Pomarańczowy', 0xff7a1c], ['Złoty', 0xffc21a], ['Biały', 0xd4e6ff], ['Tęcza', 0]];
const BARIERA = 400 / 3.6;

/* ---------- zielona fala: światła przed autem ---------- */
const zielonaFala = {
  M: new Map(), S: new Map(), t: 0, n: 0,
  /* co pokazuje sygnalizator w Łodzi, gdy trzyma go fala; pusty napis: chodzi sam */
  stan(G, g) { const q = this.M.get(G); return !q || q.do < gra.czas ? '' : q.g === g ? 'zielone' : 'czerwone'; },
  trzyma(G) { const q = this.M.get(G); return !!q && q.do >= gra.czas; },
  /* następna ulica: ta z trasy, a bez celu ta na wprost */
  dalejL(e, zw) { const T = lodz.trasa, i = T ? T.findIndex(q => q.e === e && q.zw === zw) : -1; if (i >= 0) return i + 1 < T.length ? [T[i + 1].e, T[i + 1].zw] : null; const k = LSjazda(e, zw, e.L).k; let m = 1, o = null; for (const [f, zf] of LSwyj(LSkoniec(e, zw), e)) { if (!Ljezdna(f)) continue; const d = Math.abs(kat(LSjazda(f, zf, 0).k - k)); if (d < m) { m = d; o = [f, zf]; } } return o; },
  dalejM(o, zw) { const T = gra.trasa || [], i = T.findIndex(q => q.o === o && q.zw === zw); if (i >= 0) return i + 1 < T.length ? [T[i + 1].o, T[i + 1].zw] : null; const w = wezelKonca(o, zw), a = ramieOd(w, o); let m = .7, n = null; for (const r of w.ramiona) { if (r.o === o) continue; if (!wolnoJechac(r.o, r.zw)) continue; const d = Math.abs(kat(r.kat - a.kat - Math.PI)); if (d < m) { m = d; n = [r.o, r.zw]; } } return n; },
  ustaw() {
    const kon = gra.czas + 4; let d = 0; if (gra.mod === lodz) { const P = lodz.P; if (!P) return; let e = P.e, zw = P.zw; d = P.d; for (let i = 0; i < 40 && d < 520; i++) { const sy = LsygS(e, zw); if (sy) this.M.set(sy.G, { g: sy.g, do: kon }); const n = this.dalejL(e, zw); if (!n) break; [e, zw] = n; d += e.L; } return; }
    const P = ruch.graczPas; if (gra.mod || !P) return; let o = P.o, zw = P.zw; d = P.o.L - P.s; for (let i = 0; i < 12 && d < 520; i++) { const w = wezelKonca(o, zw); if (w && w.stan && (!w.wymus || this.S.has(w))) { const g = ramieOd(w, o).grupa; w.wymus = g ? ['czerwone', 'zielone'] : ['zielone', 'czerwone']; this.S.set(w, kon); } const n = this.dalejM(o, zw); if (!n) break; [o, zw] = n; d += o.L; }
  },
  /* auta z przodu, które jadą w tę samą stronę, zwalniają i zjeżdżają do krawędzi */
  miejsce(tak, kto) { const g = kto || gracz, c = Math.cos(g.k), s = Math.sin(g.k); for (const p of ruch.auta) { const dx = p.x - g.x, dz = p.z - g.z, l = dx * c + dz * s; p.ustZ = tak && !p.bean && l > -4 && l < 75 && Math.abs(-dx * s + dz * c) < 5 && Math.cos(p.k - g.k) > .75 ? .95 : 0; } },
  krok(dt, wl) {
    if (wl) { this.n = 1; if ((this.t -= dt) <= 0) { this.t = .25; this.ustaw(); } this.miejsce(true); return; } if (!this.n) return; this.miejsce(false); for (const [w, t] of this.S) if (t < gra.czas) { w.wymus = null; this.S.delete(w); } for (const [G, q] of this.M) if (q.do < gra.czas) this.M.delete(G); if (!this.M.size && !this.S.size) this.n = 0;
  },
  czysc() { for (const w of this.S.keys()) w.wymus = null; this.S.clear(); this.M.clear(); this.t = this.n = 0; for (const p of ruch.auta) p.ustZ = 0; }
};

/* ---------- autopilot: te same wejścia co człowiek, czyli gaz, hamulec i skręt ---------- */
const mgsPilot = {
  wl: false, wolne: false, bezP: 0, kon: 0, F: null, pkt: null,
  mozna: () => gra.mod === lodz || !gra.mod && !naPlacu(),
  wlacz() {
    if (!this.mozna()) { ui.komunikat('Tutaj autopilot nie działa. Włącz go w mieście albo w Łodzi.', 'zle', 2800); return false; } const L = gra.mod === lodz; if (L ? !lodz.P : !(ruch.graczPas || pasGracza())) { ui.komunikat('Autopilot rusza z ulicy. Wróć na jezdnię albo naciśnij R.', 'zle', 2800); return false; } let ul = ''; if (!gra.celP && !(ul = L ? this.celL() : this.celM())) { ui.komunikat('Wybierz cel na dużej mapie (klawisz N).', 'zle', 2800); return false; }
    Object.assign(this, { wl: true, wolne: false, bezP: 0, kon: 0, stal: 0, pkt: null, klucz: '', przepust: null, uda: null, tory: null, F: { tor: null, s: 0, v: 0, plan: null, czekal: 0, dl: gracz.dl, sz: gracz.sz, nr: 1e9 } }); [392, 523, 659].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .2, .05, 'sine'), i * 90)); ui.komunikat(['Autopilot', (ul ? 'Jedziemy na przejażdżkę: ' + ul + '. ' : 'Auto samo jedzie do celu. ') + 'Gaz, hamulec albo skręt oddaje Ci sterowanie.'], 'ok', 4600); return true;
  },
  wylacz(t, k) { if (!this.wl) return; this.wl = false; mgs.tr[9] = 0; if (t) { [659, 440].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .2, .05, 'sine'), i * 110)); ui.komunikat(t, k || '', 2800); } },
  /* bez celu auto samo wybiera niedaleką ulicę */
  celL() { const g = gracz, E = LS.E.filter(e => { if (e.n < 0 || !LS.nazwy[e.n] || e.kl > 5 || e.kl < 1 || e.rondo || e.L < 45 || e.h) return false; const q = e.p[e.p.length >> 1], d = Math.hypot(q[0] - g.x, q[1] - g.z); return d > 500 && d < 1500; }); for (let i = 0; i < 14 && E.length; i++) { const e = E[Math.floor(Math.random() * E.length)], C = lodz.punktC(e, 1, e.L / 2), T = LStrasa(lodz.P, C); if (T && lodz.dlTrasy(lodz.P, T, C) < 3600) { lodz.prowadz(C, T); return LSn(e); } } return ''; },
  celM() { const g = gracz, P = ruch.graczPas || pasGracza(), O = odcinki.filter(o => { const q = o.os.at(o.L / 2), d = Math.hypot(q.x - g.x, q.z - g.z); return o.L > 70 && d > 220; }); for (let i = 0; i < 14 && O.length; i++) { const o = O[Math.floor(Math.random() * O.length)], C = duzaMapa.punkt(o, 1, o.L / 2); if (!wolnoJechac(o, 1)) continue; const T = trasaDo(P, C); if (T.length) { gra.celP = C; gra.trasa = T; gra.podp = {}; ustawZnacznik(C.x, C.z, C.k, 11, 2.5); return o.u.nazwa; } } return ''; },
  krok(dt) {
    const reka = st.gaz > .12 || st.ham > .12 || Math.abs(st.skret) > .18 || st.recz; if (!reka) this.wolne = true; else if (this.wolne) { this.wylacz('Autopilot wyłączony. Teraz prowadzisz Ty.'); return; } if (gra.stan !== 'jazda' || !this.mozna()) { this.wylacz(); return; }
    Object.assign(st, { gaz: 0, ham: 0, skret: 0, recz: false, analog: true }); if (!gra.celP) { st.ham = 1; this.kon += dt; if (Math.abs(gracz.v) < .1 || this.kon > 6) this.wylacz('Autopilot dojechał do celu.', 'ok'); return; } if (mgs.y > 0) { st.gaz = .2; return; }
    const ok = gra.mod === lodz ? this.lodz(dt) : this.miasto(dt); if (ok) this.bezP = 0; else { st.ham = .5; if ((this.bezP += dt) > 2.5) this.wylacz('Autopilot zgubił ulicę. Wróć na jezdnię i włącz go jeszcze raz.', 'zle'); }
  },
  /* łagodna praca pedałów: do prędkości vC, a przed linią do zera */
  pedaly(vC, stop) { const V = Math.abs(gracz.v); if (stop < 900) vC = Math.min(vC, Math.sqrt(4 * Math.max(0, stop - .6))); if (V > vC + .3) st.ham = kl((V - vC) * .3, .1, .9); else if (V < vC - .2) st.gaz = kl((vC - V) * .16, .08, .45); if (stop < 1 && V < 1) { st.gaz = 0; st.ham = 1; } },
  /* ---- Łódź ---- */
  lodz(dt) {
    const g = gracz, P = lodz.P, T = lodz.trasa, F = this.F; if (!P || !T || !lodz.celP) return false; const i = T.findIndex(q => q.e === P.e && q.zw === P.zw); if (i < 0) { this.szukaj = (this.szukaj || 0) - dt; if (this.szukaj <= 0) { this.szukaj = .6; const N = LStrasa(P, lodz.celP); if (N) lodz.prowadz(lodz.celP, N); } this.pedaly(5, 999); return true; }
    const pt = d => { let j = i, s = P.s + d; for (;;) { const q = T[j], k = LdoS(q.e, q.zw), ost = j === T.length - 1; if (ost || s <= k) return LSjazda(q.e, q.zw, Math.max(s, j > i ? LodS(q.e, q.zw) : s), ost && lodz.celP.s - s < 25 ? q.e.w - 1.2 : Lpas(q.e, 0)); const n = T[j + 1], l = Lluk(q.e, q.zw, 0, n.e, n.zw, 0); if (s - k < l.L) return l.at(s - k); s = s - k - l.L + LodS(n.e, n.zw); j++; } };
    const V = Math.abs(g.v), q = pt(3.2 + V * .55), a = kat(Math.atan2(q.z - g.z, q.x - g.x) - g.k); st.skret = kl(a * 2.4, -1, 1); let vC = LRlim(P.e, g.x, g.z) / 3.6 * .95, stop = 999; for (let d = 4; d < V * V / 4 + 14; d += 4) { const A = pt(d), B = pt(d + 7), dk = Math.abs(kat(A.k - B.k)); if (dk > .1) { const vm = Math.max(2.8, Math.sqrt(2.4 * 7 / dk)); vC = Math.min(vC, Math.sqrt(vm * vm + 3.6 * Math.max(0, d - 3))); } }
    const w = LSkoniec(P.e, P.zw), n = T[i + 1], sy = LsygS(P.e, P.zw), k = LdoS(P.e, P.zw); if (sy) { const d = sy.s - P.s - g.dl / 2 - 1.4, s = LSstan(sy.G, sy.g, ruch.t); if (d > -1.8 && (s === 'czerwone' || s === 'czerwonezolte' || s === 'zolte' && d > V * V / 7)) stop = Math.min(stop, d); }
    if (n) { const l = Lluk(P.e, P.zw, 0, n.e, n.zw, 0); F.tor = { e: P.e, zw: P.zw, luk: false }; F.plan = l; F.s = P.s; F.v = V; const d = k - P.s - g.dl / 2 - .6, pr = P.e.pr[P.zw > 0 ? 1 : 0]; if (w.st.length > 2 && d > -1 && d < V * V / 4 + 10) { let z = false; if (pr === 3 && !sy && F.st !== P.e.nr) { z = true; if (d < 2 && V < .15) F.st = P.e.nr; } const P0 = lodz.P; lodz.P = null; if (!z && d < 14 && !mgs.oslona() && lodz.ustap(F, w)) z = true; lodz.P = P0; /* po długim czekaniu rusza ostrożnie */ F.cz = z && V < .3 ? (F.cz || 0) + dt : z ? F.cz || 0 : 0; if (F.cz > 14) { F.smial = gra.czas + 5; F.cz = 0; } if (z && !(F.smial > gra.czas)) stop = Math.min(stop, Math.max(0, d)); }
      const m = lodz.man; g.kier = m && m.d < 45 && (m.typ === 'prawo' || m.typ === 'lewo') && !(m.zj && m.d > 30) ? (m.typ === 'prawo' ? 1 : -1) : m && m.d < 45 && m.typ === 'zawracanie' ? -1 : 0; } else { stop = Math.min(stop, lodz.celP.s - P.s); g.kier = lodz.celP.s - P.s < 40 ? 1 : 0; }
    for (const z of P.e.zeb) { const d = (P.zw > 0 ? z.s : P.e.L - z.s) - P.s - g.dl / 2 - 3; if (d > -2 && d < V * V / 4 + 12 && [...z.osoby].some(o => o.stan === 'przechodzi' || !z.G && !Lprzerwa(z) && d > V * V / 5)) stop = Math.min(stop, Math.max(0, d)); }
    const OB = [...ruch.auta, ...ruch.goscie, ...ruch.tramy.flatMap(t => t.czl), ...ruch.piesi.filter(p => p.stan === 'przechodzi').map(p => ({ x: p.x, z: p.z, k: 0, dl: 1.2, sz: 1.2, v: 0 }))]; for (let d = g.dl / 2 + .5; d < V * V / 6 + V + 6; d += 1.5) { const e = pt(d), o = OB.find(o => Math.abs((o.wy || 0) - (g.wys || 0)) < 2.4 && wProstokacie(o, e.x, e.z, 1)); if (o) { stop = Math.min(stop, Math.max(0, d - g.dl / 2 - 2) + Math.max(0, o.v || 0) ** 2 / 9); break; } }
    stop = Math.min(stop, this.tramwaj(d => pt(d))); this.pedaly(vC, stop); return true;
  },
  /* tramwaj ma długą drogę hamowania: auto sprawdza, czy się z nim nie spotka, i czeka przed torami */
  tramwaj(pt) {
    const g = gracz, V = Math.abs(g.v); for (const T of ruch.tramy) for (const c of T.czl) { const v = Math.abs(c.v === undefined ? T.v || 0 : c.v); if (Math.hypot(c.x - g.x, c.z - g.z) > 25 + v * 5 || Math.abs((c.wy || 0) - (g.wys || 0)) > 2.4) continue; const ck = Math.cos(c.k), sk = Math.sin(c.k); for (let t = 0; t < 5; t += .4) { const X = c.x + ck * v * t, Z = c.z + sk * v * t, e = { x: X, z: Z, k: c.k, dl: c.dl + 3, sz: c.sz }; for (let d = g.dl / 2 + 1; d < V * t + 1.2 * t * t + g.dl / 2 + 4 && d < 45; d += 1.5) { const q = pt(d); if (!wProstokacie(e, q.x, q.z, 1.3)) continue; const D = d - g.dl / 2 - 2.4; if (D > -.6) return Math.max(0, D); break; } } } return 999;
  },
  /* ---- zwykłe miasto: ścieżka po pasach i łukach co metr ---- */
  sciezka() {
    const P = ruch.graczPas, T = gra.trasa, i0 = T.findIndex(q => q.o === P.o && q.zw === P.zw), Z = ZWEZENIE, t = []; if (i0 < 0) return false;
    for (let i = i0; i < T.length; i++) {
      const { o, zw } = T[i], ost = i === T.length - 1, we = i > i0 ? ramieOd(wezelPoczatku(o, zw), o).S : P.s - 2, w = wezelKonca(o, zw), kon = ost ? gra.celP.s + 5 : o.L - ramieOd(w, o).S;
      for (let s = we; s < kon; s++) { let b = o.u.pas; if (ost) b = lerp(b, o.u.pol - 1.25, kl((s - gra.celP.s + 32) / 20, 0, 1)); if (o === Z.o && zw === Z.zw) { const so = zw > 0 ? s : o.L - s, a = zw > 0 ? so - Z.od : Z.do - so, e = zw > 0 ? Z.do - so : so - Z.od; b = lerp(b, -1.55, kl(Math.min(a + 13, e + 13) / 11, 0, 1)); } const p = punktDrogi(o, zw, s, b); t.push({ x: p.x, z: p.z, o, zw, s }); }
      if (!ost) { const n = T[i + 1], l = lacznik(w, ramieOd(w, o), ramieOd(w, n.o)); for (let d = 0; d < l.L; d++) { const p = l.at(d); t.push({ x: p.x, z: p.z, l, d }); } }
    }
    for (let i = 0; i < t.length; i++) { const a = t[Math.max(0, i - 4)], b = t[i], c = t[Math.min(t.length - 1, i + 4)], k = Math.abs(kat(Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x))) / 4; b.v = Math.min(b.l ? 99 : b.o.u.limit / 3.6 - .8, Math.sqrt((pogoda.rodzaj === 'snieg' ? 1.1 : pogoda.rodzaj === 'deszcz' ? 1.9 : 2.7) / Math.max(k, .002))); } this.pkt = t; this.i = 0; return true;
  },
  miasto(dt) {
    const g = gracz, P = ruch.graczPas, kl0 = gra.celNr + '|' + gra.celP.s + '|' + gra.trasa.map(q => q.o.id).join(); if ((!this.pkt || this.klucz !== kl0) && P && gra.trasa.length && this.sciezka()) this.klucz = kl0; const t = this.pkt; if (!t || !t.length) return false; let m = 1e9, bi = this.i; for (let i = this.i; i < Math.min(t.length, this.i + 14); i++) { const d = Math.hypot(t[i].x - g.x, t[i].z - g.z); if (d < m) { m = d; bi = i; } } this.i = bi; if (m > 9) { this.pkt = null; return false; }
    const V = Math.abs(g.v), sl = pogoda.rodzaj === 'snieg' ? 1.3 : pogoda.rodzaj === 'deszcz' ? 2.1 : 3; let cel = 40; const stan = d => { cel = Math.min(cel, d < .4 ? 0 : Math.sqrt(1.6 * sl * Math.max(0, d - .3))); }, hamD = d => V < 1.5 || d > V * V / 14 - 1.5; for (let i = bi; i < Math.min(t.length, bi + 110); i++) cel = Math.min(cel, Math.sqrt(t[i].v ** 2 + 1.4 * sl * Math.max(0, i - bi - 2))); stan(t.length - 6.1 - bi);
    let linia = -1; for (let i = bi; i < Math.min(t.length, bi + 75); i++) if (t[i].l && (!i || !t[i - 1].l)) { linia = i; break; }
    if (linia >= 0) { const L = t[linia].l, w = L.w, d = linia - bi - g.dl / 2 - .3; if (this.przepust !== L) { if (!this.uda || this.uda.L !== L) this.uda = { L, plan: L, czekal: 0, rodzaj: 'auto', v: V, dl: g.dl, sz: g.sz, nr: 0, zatrzymal: false }; const q = this.uda; q.v = V; if (V < .1 && d < 3 && d > -1) { q.czekal += dt; if ((this.stal += dt) > .9) q.zatrzymal = true; } else this.stal = 0; if (mozeWjechac(q, Math.max(0, d))) stan(d - .3); else if (d < 1.5) this.przepust = L; } if (d < 38) g.kier = w.rodzaj === 'r' ? 0 : L.typ === 'prawo' ? 1 : L.typ === 'lewo' ? -1 : 0; else g.kier = 0; }
    const tu = t[bi]; if (tu.l && tu.l.w.rodzaj === 'r') g.kier = tu.l.L - tu.d < 13 ? 1 : 0; if (tu.l && tu.l.w.stan && tu.l.typ === 'lewo' && tu.d < tu.l.L * .45) { const n = nadjezdzaZPrzeciwka(g, tu.l); if (n && n[0] - tu.d - g.dl / 2 - .5 > -1.5) stan(n[0] - tu.d - g.dl / 2 - .5); }
    for (const p of ruch.piesi) { if (!p.jest || p.stan !== 'przechodzi' && p.stan !== 'czeka' || Math.hypot(p.x - g.x, p.z - g.z) > 45 || p.stan === 'czeka' && p.zebra && p.zebra.w && p.zebra.w.stan) continue; let mi = -1, md = 9e9; for (let i = bi + 1; i < Math.min(t.length, bi + 42); i++) { const e = Math.hypot(t[i].x - p.x, t[i].z - p.z); if (e < md) { md = e; mi = i; } } const d = mi - bi - g.dl / 2 - 2.6; if (md < (p.stan === 'czeka' ? 5 : 4.4) && mi - bi > g.dl / 2 && hamD(d)) stan(d); }
    for (const q of [...ruch.auta, ...ruch.zwierz, ...ruch.goscie, ...ruch.tramy.flatMap(e => e.czl)]) { if (Math.hypot(q.x - g.x, q.z - g.z) > 60) continue; for (let i = bi + 2; i < Math.min(t.length, bi + 55); i++) if (wProstokacie(q, t[i].x, t[i].z, q.vr ? 1.8 : .95)) { const d = i - bi - g.dl / 2 - 2.2; if (Math.cos(kat(q.k - g.k)) > .3 && q.v > 1) cel = Math.min(cel, Math.max(0, q.v + (d - q.v * 1.5) * .35)); else stan(d); break; } }
    const na = (o, s) => { for (let i = bi; i < Math.min(t.length, bi + 70); i++) if (t[i].o === o && Math.abs(t[i].s - (t[i].zw > 0 ? s : o.L - s)) < .6) return [i - bi, t[i].zw]; return null; }; for (const q of PRZEJAZDY) { const n = na(q.o, q.s); if (!n) { if (this.tory === q) this.tory = null; continue; } const d = n[0] - 6.6 - g.dl / 2; if (d < -1.2) continue; if (q.zamkniety) stan(d); else if (!q.zapory && this.tory !== q) { stan(d); if (d < 1.8 && V < .1 && (this.tt = (this.tt || 0) + dt) > .8) { this.tory = q; this.tt = 0; } } } for (const e of PRZEJAZDY_R) { const n = na(e.o, e.s); if (!n) continue; const d = n[0] - g.dl / 2 - 2.6; if (d > -.8 && kolidujeR(e, n[1]) && hamD(d)) stan(d); }
    const Z = ZWEZENIE; if (P && P.o === Z.o && P.zw === Z.zw) { const d = (P.zw > 0 ? Z.od : Z.o.L - Z.do) - 18 - P.s; if (d > -1 && d < 60 && [...Z.w].some(q => q !== g && q.tor && q.tor.zw !== P.zw) || d > -1 && d < 40 && ruch.auta.some(q => q.tor.o === Z.o && q.tor.zw !== P.zw && Math.hypot(q.x - g.x, q.z - g.z) < 75 && (q.x - g.x) * Math.cos(g.k) + (q.z - g.z) * Math.sin(g.k) > 0)) stan(d); }
    { const k = ruch.karetka; if (k && Math.hypot(k.x - g.x, k.z - g.z) < 40 && (k.x - g.x) * Math.cos(g.k) + (k.z - g.z) * Math.sin(g.k) < 2 && Math.cos(kat(k.k - g.k)) > .5) cel = Math.min(cel, 2.5); }
    const c = t[Math.min(t.length - 1, bi + Math.round(kl(3 + V * .55, 3.5, 14)))], al = kat(Math.atan2(c.z - g.z, c.x - g.x) - g.k), de = Math.atan2(4.96 * Math.sin(al), Math.max(3, Math.hypot(c.x - g.x, c.z - g.z))), mx = Math.min(lerp(.6, .085, Math.pow(kl(V / 30, 0, 1), .62)), Math.atan(g.przyczepnosc(false) * 9.81 * (pogoda.sucho ? .94 : 1.12) * 2.48 / Math.max(4, V * V))); st.skret = kl(de / mx, -1, 1);
    stan(this.tramwaj(d => t[Math.min(t.length - 1, bi + Math.round(d))])); const r = cel - V; st.gaz = r > .15 ? kl(r * .16, .08, .45) : 0; st.ham = r < -.25 ? kl(-r * .5, .1, 1) : cel < .3 && V < 1 ? .5 : 0; if (cel < .3 && V < .35) { st.gaz = 0; st.ham = .5; } return true;
  }
};

/* ---------- moce 6–0 i dodatki ---------- */
Object.assign(mgs, {
  /* ---- kolor świateł ---- */
  ledNr() { return kl(Math.round(+zapis.ust.mgsLed || 0), 0, MGS_LED.length - 1); },
  led() { const n = this.ledNr(), c = this.kL || (this.kL = kolLin(MGS_NIEB)); if (!MGS_LED[n][1]) c.setHSL((performance.now() / 9000) % 1, 1, .52).convertSRGBToLinear(); else if (this.kN !== n) c.copy(kolLin(MGS_LED[n][1])); this.kN = n; return c; },
  /* iskry mają ten sam odcień, tylko jaśniejszy */
  iskraKol() { const c = this.led(); K_MGS[0] = lerp(c.r, 1, .3); K_MGS[1] = lerp(c.g, 1, .3); K_MGS[2] = lerp(c.b, 1, .3); if (!MGS_LED[this.ledNr()][1] || this.kH === undefined || this.kHn !== this.ledNr()) { this.kHn = this.ledNr(); this.kH = '#' + c.clone().lerp(_mgBialy, .22).convertLinearToSRGB().getHexString(); } },
  kolor() { const n = zapis.ust.mgsLed = (this.ledNr() + 1) % MGS_LED.length; zapisz(); this.iskraKol(); this.pierscien(gracz.x, (gracz.wys || 0) + this.y, gracz.z, 5, .6); this.iskierki(18, 3); [523, 659, 784, 880, 988, 1047, 1175, 1319].slice(n, n + 1).forEach(f => dzwiek.ton(f, .3, .05, 'sine')); ui.komunikat('Światła: ' + MGS_LED[n][0].toLowerCase(), 'ok', 1500); },

  /* ---- 6: tarcza ---- */
  oslona() { return !!gracz.mgs && !gracz.pieszo && this.tr[6] > 0; },
  tarcza() { this.tarT = 0; this.odb = 0; [220, 330, 495].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .6, .06, 'sine'), i * 80)); dzwiek.ton(70, .9, .12, 'sine'); this.pierscien(gracz.x, gracz.wys || 0, gracz.z, 7, .6); this.raz(6, ['Tarcza', 'Przez 8 sekund auta i pociski odbijają się od Twojego auta.']); },
  krokTarczy() {
    if (!this.oslona()) return; const g = gracz; dzialo.oslona = Math.max(dzialo.oslona || 0, .25); const vx = Math.cos(g.kv) * g.v, vz = Math.sin(g.kv) * g.v, e = { x: g.x, z: g.z, k: g.k, dl: g.dl + 1.5, sz: g.sz + 1.5 };
    for (const q of ruch.auta.slice()) { const dx = q.x - g.x, dz = q.z - g.z; if (q.vr || q.fik || q.yF > 1.5 || Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs((q.wy || 0) - (g.wys || 0) - this.y) > 2.4 || !styk(e, q)) continue; const l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, w = q.v || 0, zb = (vx - Math.cos(q.k) * w) * nx + (vz - Math.sin(q.k) * w) * nz; if (zb < 1.2) continue; const F = Math.min(30, 5 + zb * .6), X = nx * F + vx * .3, Z = nz * F + vz * .3; if (!fikolki.zrob(q, X, Z, Math.sign(-Math.sin(q.k) * X + Math.cos(q.k) * Z) || 1)) continue; this.odb++; g.v *= .97; this.uderzT(nx, nz); }
  },
  /* fala na kopule w miejscu uderzenia */
  uderzT(nx, nz) { const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k); if (this.mT) this.mT.uniforms.uP.value.set(nx * c + nz * s, .15, -nx * s + nz * c).normalize(); this.udT = 0; dzwiek.ton(140, .3, .16, 'sine'); dzwiek.ton(900, .16, .05, 'triangle'); gra.wstrzas = Math.max(gra.wstrzas || 0, .22); for (let i = 0; i < 14; i++) czastka(g.x + nx * 2.4 + rozrzut(.5), (g.wys || 0) + this.y + losuj(.3, 1.4), g.z + nz * 2.4 + rozrzut(.5), nx * losuj(1, 5) + rozrzut(2), losuj(.5, 3), nz * losuj(1, 5) + rozrzut(2), losuj(.3, .7), .12, .02, K_MGS, .95, 2, 1); },
  kopula() {
    const g = new THREE.IcosahedronGeometry(1, 3), n = g.attributes.position.count, b = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { b[i * 3 + i % 3] = 1; r[i] = (Math.floor(i / 3) * .618034) % 1; } g.setAttribute('aB', new THREE.BufferAttribute(b, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
    const mT = new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uJ: { value: 1 }, uW: { value: 0 }, uU: { value: 9 }, uP: { value: new THREE.Vector3(1, 0, 0) }, uK: { value: kolLin(MGS_NIEB) } }, WYS.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec3 aB; attribute float aR; varying vec3 vB,vN,vV,vO; varying float vR; void main(){ vec3 transformed=position; vB=aB; vR=aR; vO=normalize(position);\n#include <project_vertex>\nvN=normalize(normalMatrix*normalize(position)); vV=normalize(-mvPosition.xyz); }',
      fragmentShader: 'varying vec3 vB,vN,vV,vO; varying float vR; uniform float uT,uJ,uW,uU; uniform vec3 uK,uP; void main(){ float r=vO.y*.5+.5; if(r>uW*1.05) discard; float d=min(vB.x,min(vB.y,vB.z)); float l=smoothstep(.055,.0,d); float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); float p=.5+.5*sin(uT*1.7+vR*6.283); float a=acos(clamp(dot(vO,uP),-1.,1.)); float w=smoothstep(.34,0.,abs(a-uU*2.6))*max(0.,1.-uU*1.1); float b=smoothstep(.10,0.,abs(r-uW*1.05))*step(uW,.99); gl_FragColor=vec4(uK*(f*.62+l*(.10+.42*f)+.035*p+w*(.9+l*2.)+b*1.6)*uJ,1.); }' });
    const K = new THREE.Mesh(g, mT); K.scale.set(2.95, 1.62, 1.72); K.renderOrder = 5; K.frustumCulled = false; K.visible = false; scena.add(K); return K;
  },
  pokazTarcze(dt) {
    const wl = this.oslona(); if (!wl && !(this.gT && this.gT.visible)) return; if (!this.gT) { this.gT = this.kopula(); this.mT = this.gT.material; } const G = this.gT, u = this.mT.uniforms, t = this.tr[6], kab = gra.kamera === 'kabina'; G.visible = wl; if (!wl) return; this.tarT = (this.tarT || 0) + dt; this.udT = (this.udT === undefined ? 9 : this.udT) + dt; G.position.set(this.G.position.x, this.G.position.y + .45, this.G.position.z); G.rotation.copy(this.G.rotation); u.uT.value = this.tarT; u.uU.value = this.udT; u.uW.value = Math.min(gladko(0, .55, this.tarT), 1); u.uK.value.copy(this.led()); u.uJ.value = (kab ? .22 : 1) * (pogoda.noc ? .85 : 1.25) * gladko(0, 1, t);
  },

  /* ---- 7: konwój hologramów ---- */
  POZ: [[6.4, -3.1], [6.4, 3.1], [15, 0]],
  konwoj() { this.konT = 0; [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .25, .04, 'sine'), i * 80)); this.pierscien(gracz.x, (gracz.wys || 0) + this.y, gracz.z, 9, .8); this.iskierki(24, 5); this.raz(7, ['Konwój', 'Trzy hologramy jadą z Tobą. Naciśnij 2, a wystrzelą razem z Tobą.']); },
  hologram(G) {
    const U = (G || this.G).userData, q = U.nadwozie.geometry, g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, q.attributes[n]); g.setIndex(q.userData.ix0 || q.index);
    const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uM: { value: 1 }, uK: { value: kolLin(MGS_NIEB) } }, WYS.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec3 vN,vV; varying float vY; void main(){ vec3 transformed=position; vY=position.y;\n#include <project_vertex>\nvN=normalize(normalMatrix*normal); vV=normalize(-mvPosition.xyz); }', fragmentShader: 'varying vec3 vN,vV; varying float vY; uniform float uT,uM; uniform vec3 uK; void main(){ float c=abs(dot(normalize(vN),normalize(vV))), f=pow(1.-c,1.8), s=.62+.38*step(.35,fract(vY*26.-uT*1.6)), b=smoothstep(.94,1.,sin(vY*2.6-uT*2.6)); gl_FragColor=vec4(uK*(f*.85+.13+.10*c+b*.35)*s*uM,1.); }' });
    const H = new THREE.Group(), B = new THREE.Mesh(g, m); B.frustumCulled = false; H.add(B); const kola = U.kola.map(w => { const k = new THREE.Mesh(mgsAuto.kolo(), m); k.position.set(w.x0, U.t.kolo, w.z0); k.frustumCulled = false; H.add(k); return k; }); H.userData = { m, kola }; H.visible = false; scena.add(H); return H;
  },
  /* każdy hologram jest trochę spóźniony za autem, więc konwój wije się w zakrętach */
  pokazKonwoj(dt) {
    const g = gracz, wl = g.mgs && !g.pieszo && this.tr[7] > 0; if (!wl) { if (this.hol) for (const H of this.hol) H.visible = false; return; } if (!this.hol) this.hol = this.POZ.map(() => this.hologram()); this.konT = (this.konT || 0) + dt; this.ustawHol(this.hol, { x: g.x, z: g.z, k: g.k, kv: g.kv, v: g.v, y0: this.G.position.y, lata: this.y > .3, bokiem: g.bokiem, pochyl: g.pochyl, kab: gra.kamera === 'kabina' }, gladko(0, .9, this.konT) * gladko(0, .7, this.tr[7]), this.konT, dt, this.led());
  },
  /* g to auto, za którym jadą: moje albo innego gracza */
  ustawHol(hol, g, a, t, dt, c0) {
    const y0 = g.y0; hol.forEach((H, i) => { const U = H.userData, nowy = !H.visible; H.visible = true; U.k = nowy ? g.k : U.k + kat(g.kv - U.k) * Math.min(1, dt * (4 - i * .6)); const [l, b] = this.POZ[i], c = Math.cos(U.k), s = Math.sin(U.k), L = l * a, D = b * a, x = g.x + c * L - s * D, z = g.z + s * L + c * D, h = heli.teren(x, z)[0], y = g.lata ? y0 : lerp(y0, Math.abs(h - y0) < 2.5 ? h : y0, a); U.y = nowy ? y : lerp(U.y, y, Math.min(1, dt * 9)); U.x = x; U.z = z; H.position.set(x, U.y, z); H.rotation.set(g.bokiem || 0, -U.k, g.pochyl || 0, 'YXZ'); for (const k of U.kola) k.rotation.z -= g.v * dt / .43; const u = U.m.uniforms; u.uT.value = t + i * 1.7; u.uM.value = a * (pogoda.noc ? .75 : 1.15) * (i === 2 && g.kab ? .6 : 1); u.uK.value.copy(c0); });
  },
  /* salwa z każdego hologramu */
  salwaKonwoju() { if (!(this.tr[7] > .3) || !this.hol) return; const L = mgsAuto.klapki(); this.hol.forEach((H, i) => [10, 14, 20, 24].forEach((n, j) => this.salwa.push({ t: .30 + j * .09 + i * .05, f: L[n], j: 2 + j, H: H.userData }))); },

  /* ---- 8: zielona fala ---- */
  zielona() { if (gra.mod && gra.mod !== lodz) { ui.komunikat('Tutaj nie ma świateł do zmiany.', 'zle', 2200); return false; } zielonaFala.t = 0; this.falT = 0; [440, 554, 659, 880].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .22, .05, 'triangle'), i * 100)); this.raz(8, ['Zielona fala', 'Światła na Twojej drodze są zielone, a auta robią Ci miejsce.']); },

  /* ---- 9: autopilot ---- */
  autopilot() { if (mgsPilot.wl) { mgsPilot.wylacz('Autopilot wyłączony. Teraz prowadzisz Ty.'); return; } return mgsPilot.wlacz(); },

  /* ---- przebicie 400 km/h: stożek mgły, huk i pierścień ---- */
  stozek() {
    if (!this.gS) { const c = plotno(256, 64), q = c.getContext('2d'), t = q.createLinearGradient(0, 0, 0, 64); t.addColorStop(0, '#000'); t.addColorStop(.25, '#b9d6e8'); t.addColorStop(.5, '#6d8796'); t.addColorStop(1, '#000'); q.fillStyle = t; q.fillRect(0, 0, 256, 64); q.globalCompositeOperation = 'multiply'; for (let i = 0; i < 90; i++) { const w = 90 + Math.random() * 165; q.fillStyle = `rgb(${w},${w},${w})`; q.fillRect(Math.random() * 256, 0, 1 + Math.random() * 3, 64); } const g = new THREE.CylinderGeometry(3.4, .9, 2.6, 48, 1, true); g.rotateZ(Math.PI / 2); this.gS = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); this.gS.renderOrder = 5; this.gS.frustumCulled = false; scena.add(this.gS); } this.stoT = 0; this.gS.visible = true;
  },
  bariera(dt) {
    const g = gracz, V = Math.abs(g.v); if (!this.ponad && V > BARIERA) { this.ponad = true; this.przebite = (this.przebite || 0) + 1; this.stozek(); dzwiek.huk(.8, 25); this.pierscien(g.x, (g.wys || 0) + this.y, g.z, 26, .9); this.iskierki(34, 11); gra.wstrzas = Math.max(gra.wstrzas || 0, .8); kamera.fov = Math.min(118, kamera.fov + 14); kamera.updateProjectionMatrix(); this.raz(11, ['Ponad 400 km/h', 'Auto przebiło ścianę powietrza.']); } else if (this.ponad && V < BARIERA - 16) this.ponad = false;
  },
  pokazStozek(dt) { const S = this.gS; if (!S || !S.visible) return; this.stoT += dt; const u = this.stoT / .75; if (u >= 1 || !gracz.mgs) { S.visible = false; return; } const e = 1 - (1 - u) ** 2; S.position.set(this.G.position.x, this.G.position.y + .7, this.G.position.z); S.rotation.set(0, -gracz.kv, 0); S.scale.set(1 + e * .9, .8 + e * .8, .8 + e * .8); S.position.x -= Math.cos(gracz.kv) * e * 2.4; S.position.z -= Math.sin(gracz.kv) * e * 2.4; S.material.opacity = (1 - u) ** 1.3 * (gra.kamera === 'kabina' ? .3 : pogoda.noc ? .45 : .85); },

  /* ---- woda: auto sunie po powierzchni na poduszce powietrznej ---- */
  poWodzie(dt, y) {
    const g = gracz, V = Math.abs(g.v), c = Math.cos(g.k), s = Math.sin(g.k); if (!g.mokre) { g.mokre = 1; dzwiek.plusk(.6); this.pierscien(g.x, y, g.z, 6, .7); this.raz(12, ['Po wodzie też można', 'Auto sunie nad powierzchnią na poduszce powietrznej.']); } this.naW = .3; if (Math.random() < dt * (14 + V * 5)) for (const b of [-1, 1]) czastka(g.x - c * 1.7 - s * b * 1.1 + rozrzut(.3), y + .06, g.z - s * 1.7 + c * b * 1.1 + rozrzut(.3), -s * b * losuj(1, 2.6) + c * g.v * .3, losuj(.4, 1.2 + V * .05), c * b * losuj(1, 2.6) + s * g.v * .3, losuj(.6, 1.4), .16, losuj(.5, 1.1), K_SNIEG, .42, 4, .8, y);
  },

  /* ---- wspólne: co krok ruchu i co klatkę ---- */
  krokMocy(dt) { this.krokTarczy(); zielonaFala.krok(dt, !gracz.pieszo && this.tr[8] > 0); if (this.tr[8] > 0 && !gracz.pieszo) moceR.nadajFale(dt); this.naW = Math.max(0, (this.naW || 0) - dt); if (gracz.pieszo) mgsPilot.wylacz(); },
  klatkaMocy(dt) { this.iskraKol(); this.pokazTarcze(dt); this.pokazKonwoj(dt); this.pokazStozek(dt); if (this.tr[8] > 0 && !gracz.pieszo && (this.falT = (this.falT || 0) - dt) <= 0) { this.falT = .8; this.pierscien(gracz.x, (gracz.wys || 0) + this.y, gracz.z, 11, 1, MGS_ZIEL); } },
  zerujMoce() { mgsPilot.wylacz(); zielonaFala.czysc(); this.ponad = false; this.naW = 0; for (const G of [this.gT, this.gS, ...(this.hol || [])]) if (G) G.visible = false; }
});
const _mgBialy = new THREE.Color(1, 1, 1);
