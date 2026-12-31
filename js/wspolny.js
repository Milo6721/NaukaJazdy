/* ============================================================
   WSPÓLNY RUCH — w multiplayerze wszyscy widzą te same auta z miasta.
   Każde auto liczy tylko jeden gracz, jego „właściciel”. Pozostali dostają
   kilka razy na sekundę, na jakim jest pasie, dokąd skręci i jak szybko
   jedzie, a między wiadomościami prowadzą je sami po tym samym pasie.
   Kto w auto wjedzie albo je trafi, przejmuje je, dlatego wrak jest u
   wszystkich ten sam. Gdy właściciel odjeżdża, robi pauzę albo wychodzi,
   auto przejmuje najbliższy gracz, a wraki po kimś, kto wyszedł, znikają.
   Wiadomości lecą tylko łączem bezpośrednim, nigdy przez bazę.
   Dotyczy miasta z lekcji i Łodzi; piesi i tramwaje są u każdego własne.
   ============================================================ */
'use strict';
/* wygląd auta zapisany jedną liczbą: rodzaj, model i kolor */
const RODZAJE_A = ['auto', 'policja', 'autobus', 'ciezarowka', 'karetka', 'plug', 'rower', 'porsche', 'bean', 'trzykolowe'], K_CIEZ = [0x1d4e89, 0xa31f24, 0x3f6f4a], _k3 = () => Math.floor(Math.random() * 1000);
function losWyglad(rodzaj, policja) { const n = rodzaj ? RODZAJE_A.indexOf(rodzaj) : Math.random() < policja ? 1 : suv.brak() ? 7 : beanRuch.brakTrzyk() ? 9 : 0; return n * 1e6 + _k3() * 1000 + _k3(); }
function zrobWyglad(w) {
  const r = RODZAJE_A[Math.floor(w / 1e6)], a = Math.floor(w / 1000) % 1000 / 1000, b = w % 1000 / 1000;
  return r === 'porsche' ? zrobAuto('porsche', SUV_KOLOR) : r === 'bean' ? zrobAuto('bean', BEAN_KOL) : r === 'trzykolowe' ? zrobAuto('trzyk', TRZYK_KOL) : r === 'rower' ? zrobRower() : r === 'plug' ? zrobDuzy('plug', 0xf07d16) : r === 'karetka' ? zrobAuto('dostawczy', 0xf3f3ee, 'karetka') : r === 'autobus' ? zrobDuzy('autobus', 0xc8322b) : r === 'ciezarowka' ? zrobDuzy('ciezarowka', K_CIEZ[Math.floor(b * K_CIEZ.length)]) : r === 'policja' ? zrobAuto('octavia', POL_KOL, 'policja') : losAuto(a, b);
}
const rodzajZ = w => { const r = RODZAJE_A[Math.floor(w / 1e6)]; return r === 'auto' || r === 'policja' || r === 'porsche' || r === 'bean' || r === 'trzykolowe' ? undefined : r; };

/* tory w mieście z lekcji: numer pasa to numer odcinka i kierunek */
const TORY_M = {
  id: t => t.id, od: () => 0, kon: t => t.L, nr: (o, zw) => o.id * 2 + (zw < 0 ? 1 : 0), po: t => pas(t.wy.o, t.wy.zw), luk: t => !!t.we,
  kod(p) { const t = p.tor, L = t.we ? t : p.plan; return [t.we ? this.nr(t.we.o, -t.we.zw) : this.nr(t.o, t.zw), L ? this.nr(L.wy.o, L.wy.zw) : -1, t.we ? 1 : 0, 0]; },
  czytaj(a, b, luk) { const o = odcinki[a >> 1], o2 = b < 0 ? null : odcinki[b >> 1]; if (!o || b >= 0 && !o2) return null; const t = pas(o, a & 1 ? -1 : 1), w = t.doWezla; let L = null; if (o2) { const we = w.ramiona.find(r => r.o === o && r.zw === -t.zw), wy = w.ramiona.find(r => r.o === o2 && r.zw === (b & 1 ? -1 : 1)); if (!we || !wy) return null; L = lacznik(w, we, wy); } return luk ? L && { tor: L, plan: null } : { tor: t, plan: L }; },
  zrob(R, w) { const t = R.tor.we ? this.po(R.tor) : R.tor, p = new Pojazd(t.o, t.zw, 1, rodzajZ(w), w); ruch.auta.push(p); if (p.rodzaj === 'karetka' && !ruch.karetka) ruch.karetka = p; return p; },
  staw(p, dt) { p.polozenie(dt); }, plan(p) { if (!p.tor.we && !p.plan) p.zaplanuj(); }
};
/* tory w Łodzi: dochodzi pas na jezdniach jednokierunkowych */
const TORY_L = {
  id: t => (t.luk ? 'L' + t.we[0].nr + (t.we[1] > 0 ? 'a' : 'b') + t.do[0].nr + (t.do[1] > 0 ? 'a' : 'b') : 'E' + t.e.nr + (t.zw > 0 ? 'a' : 'b')), od: t => (t.luk ? 0 : LodS(t.e, t.zw)), kon: t => (t.luk ? t.L : LdoS(t.e, t.zw)), nr: (e, zw, p) => e.nr * 4 + (zw < 0 ? 2 : 0) + (p ? 1 : 0), po: t => Ltor(...t.do), luk: t => !!t.luk,
  kod(p) { const t = p.tor, L = t.luk ? t : p.plan; return [t.luk ? this.nr(t.we[0], t.we[1], t.pasOd) : this.nr(t.e, t.zw, t.pas), L ? this.nr(...L.do) : -1, t.luk ? 1 : 0, L ? L.pasOd : 0]; },
  czytaj(a, b, luk, pc) { const e = LS.E[a >> 2], f = b < 0 ? null : LS.E[b >> 2], zw = a & 2 ? -1 : 1, zf = b & 2 ? -1 : 1; if (!e || b >= 0 && (!f || LSkoniec(e, zw) !== LSpocz(f, zf))) return null; const L = f ? Lluk(e, zw, luk ? a & 1 : pc, f, zf, b & 1) : null; return luk ? L && { tor: L, plan: null } : { tor: Ltor(e, zw, a & 1), plan: L, pasC: pc }; },
  zrob(R, w) { const t = R.tor.luk ? this.po(R.tor) : R.tor; return lodz.auto(t.e, t.zw, LodS(t.e, t.zw), t.pas, rodzajZ(w), w); },
  staw(p, dt) { lodz.stawAuto(p, dt); }, plan(p) { if (!p.tor.luk && !p.plan) lodz.zaplanuj(p); }
};
const WF = { luk: 1, wrak: 2, zgn: 4, rozw: 8, plonie: 16, upadek: 32, pasC: 64, trzyma: 128, miejsce: 256, swiatla: 512, pieszy: 1024, wraca: 2048, unosi: 4096 }, WN = 18, WBLOK = ['miejsce', 'swiatla', 'pieszy'];

const wspolny = {
  mapa: new Map(), kasowane: new Map(), nowe: new Set(), t: 0, tS: 0, start: 0, bylo: 0, miejsceNr: -1, cicho: false, ogT: 0,
  /* 0 = miasto z lekcji, 2 = Łódź; droga ekspresowa i znane ulice mają ruch ustawiony pod jednego kierowcę */
  gdzie() { return this.konczy ? this.miejsceNr : razem.gdzie(); }, tu() { const g = this.gdzie(); return g === 2 || g === 0 && (this.konczy || !naPlacu()) ? g : -1; },
  czynny() { return razem.stan === 'jest' && this.tu() >= 0; },
  ja() { return nrGracza(razem.id); }, S() { return this.gdzie() === 2 ? TORY_L : TORY_M; },
  /* gracze w tym samym miejscu, z którymi mamy wspólne auta */
  tam(q) { return !!q.pak && q.pak[10] === this.gdzie() && !(q.pak[7] & FL.plac) && razem.polaczony(q.id); },
  dzieli(q) { return this.czynny() && this.tam(q) && Date.now() - (q.ruchT || 0) < 6000; },
  zywy(q) { return this.dzieli(q) && !(q.pak[7] & (FL.pauza | FL.bez)) && q.cisza < 2.5 && Date.now() - q.ruchT < 2500; },
  gosc(nr) { return razem.goscie.find(q => nrGracza(q.id) === nr); },
  /* skutek dla auta z miasta liczy tylko ten, kto strzelał albo zgniatał */
  cudze(p, moj, kto) { if (moj || !kto || !p.tor) return false; const q = this.gosc(kto); return !!q && this.dzieli(q); },
  /* nowe auto nie może wyskoczyć nikomu przed maską */
  zajete(x, z, m) { return razem.stan === 'jest' && razem.goscie.some(q => q.widac && Math.hypot(q.x - x, q.z - z) < (this.dzieli(q) ? 75 : m)); },

  /* ---------- wysyłanie ---------- */
  klucz(p) { if (!p.klucz) { p.lok = Math.floor(p.nr); p.tw = this.ja(); p.wer = 0; p.klucz = p.tw + ':' + p.lok; p.nr = p.lok + p.tw / 2 ** 33; this.mapa.set(p.klucz, p); } return p.klucz; },
  zapis(p) {
    this.klucz(p); const z = (v, m) => Math.round((v || 0) * m) / m, S = this.S(), [a, b, luk, pc] = S.kod(p), w = p.wrak, i = WBLOK.indexOf(p.blok); return [p.lok, p.tw === this.ja() ? 0 : p.tw, p.wer, p.wyg || 0, (luk ? WF.luk : 0) | (w ? WF.wrak : 0) | (w && w.zgn ? WF.zgn : 0) | (p.rozw ? WF.rozw : 0) | (p.plonie ? WF.plonie : 0) | (p.upadek ? WF.upadek : 0) | (pc ? WF.pasC : 0) | (p.trzyma ? WF.trzyma : 0) | (i >= 0 ? WF.miejsce << i : 0) | (w && w.wraca ? WF.wraca : 0) | (p.fik && p.fik.etap === 'wisi' ? WF.unosi : 0), a, b, z(p.s, 10), z(moceR.stoi() || johnny.bezkarne() ? 0 : p.v, 100), z(p.a, 10), p.kier || 0, z(S === TORY_M ? p.offC : p.off, 10), ...(w ? [z(p.x, 100), z(p.z, 100), z(p.k, 1e3), z(w.fi, 100), p.od || 0, z(w.sila, 10)] : [0, 0, 0, 0, 0, 0])];
  },
  wyslij(d, pewne, jeden) { const t = JSON.stringify(d); for (const q of razem.goscie) { if (jeden && q !== jeden || !this.tam(q) || q.d > 1100) continue; const l = razem.lacza[q.id], k = pewne && l.zd && l.zd.readyState === 'open' ? l.zd : l.kanal; if (k.bufferedAmount < 60000) try { k.send(t); } catch (e) { /* łącze właśnie się zamyka */ } } },
  naglowek(typ) { return [typ, this.miejsceNr, Math.round(razem.teraz())]; },
  rozglos(l, pewne) { for (let i = 0; i < Math.max(1, l.length); i += 12) this.wyslij([...this.naglowek('r'), this.start, ...l.slice(i, i + 12).flatMap(p => this.zapis(p))], pewne); },

  /* ---------- co klatkę ---------- */
  krok(dt) {
    if (!this.czynny()) { if (this.mapa.size && razem.stan !== 'jest') this.sam(); return; } const tu = razem.gdzie(), ja = this.ja(); if (tu !== this.miejsceNr) { this.miejsceNr = tu; this.start = 0; } if (!this.start) this.start = Math.round(razem.teraz());
    if (this.bylo !== ja) { if (this.bylo) for (const p of ruch.auta) if (p.klucz && !p.obcy) p.wer++; this.bylo = ja; } const moje = ruch.auta.filter(p => !p.obcy && p.tor);
    if (this.nowe.size) { const l = [...this.nowe].filter(p => !p.obcy && ruch.auta.includes(p)); this.nowe.clear(); if (l.length) this.rozglos(l, true); }
    for (const p of moje) { const U = p.G.userData; if (U.wgNr && U.wgNr !== p.wgW) { p.wgW = U.wgNr; if (p.wrak && !p.wrak.zgn) this.wyslij([...this.naglowek('g'), p.lok || 0, p.tw || 0, ...U.wgL.map(v => Math.round(v * 100) / 100)], true); } }
    if ((this.t -= dt) <= 0) { this.t = .2; if (razem.goscie.some(q => this.tam(q))) this.rozglos(moje.filter(p => !p.scenka)); }
    this.ogT -= dt; if (gra.stan !== 'jazda') return; if (this.ogT <= 0) { this.ogT = .075; for (const p of this.mapa.values()) if (p.obcy && p.plonie && !p.rozw && p.dal < 200) ogien.plomien(p.x, p.G.position.y + .85, p.z, 1.1, 1); }
    if ((this.tS -= dt) <= 0) { this.tS = .5; this.sieroty(); this.tlok(); }
  },
  /* nikogo już nie ma albo łącze padło: wszystkie całe auta są moje */
  sam() { for (const p of [...this.mapa.values()]) if (p.obcy) { if (p.wrak || p.upadek) this.upusc(p); else { p.obcy = 0; p.wer++; this.S().plan(p); } } if (!razem.goscie.length) { this.kasowane.clear(); this.start = 0; } },
  /* auta po kimś, kto wyszedł, pojechał gdzie indziej albo zrobił pauzę */
  sieroty() {
    for (const p of [...this.mapa.values()]) { if (!p.obcy) continue; const q = this.gosc(p.obcy); if (q && this.zywy(q)) continue; if (p.wrak || p.upadek) { if (!q || q.pak && q.pak[10] !== razem.gdzie()) this.upusc(p); continue; }
      let m = Math.hypot(p.x - gracz.x, p.z - gracz.z), ja = true; for (const o of razem.goscie) if (this.zywy(o) && Math.hypot(o.x - p.x, o.z - p.z) < m) { m = Math.hypot(o.x - p.x, o.z - p.z); ja = false; } if (ja) this.wez(p); else if (p.cisza > 4) this.upusc(p); }
  },
  /* po spotkaniu dwóch graczy aut byłoby dwa razy za dużo: ten, kto wszedł później, po cichu zabiera swoje, te dalekie albo za plecami */
  tlok() {
    if (!razem.goscie.some(q => this.zywy(q) && q.d < 330 && q.ruchS < this.start)) return; const g = gracz, bl = ruch.auta.filter(p => !p.wrak && !p.vr && Math.hypot(p.x - g.x, p.z - g.z) < 240); if (bl.length <= ruch.celTu() + 3) return; let naj = null, m = 60; for (const p of bl) { if (p.obcy || p.scenka || razem.goscie.some(q => q.widac && Math.hypot(q.x - p.x, q.z - p.z) < 60)) continue; const d = Math.hypot(p.x - g.x, p.z - g.z), tyl = (p.x - g.x) * Math.cos(g.k) + (p.z - g.z) * Math.sin(g.k) < 0; if (d + (tyl ? 60 : -30) > m) { m = d + (tyl ? 60 : -30); naj = p; } } if (naj) usun(naj);
  },
  /* sygnalizacja w Łodzi chodzi według wspólnego zegara */
  zegar() { if (razem.stan !== 'jest' || razem.przes === null) return; let d = (razem.teraz() / 1000 - ruch.t) % LCYKL; if (d < 0) d += LCYKL; if (d > LCYKL / 2) d -= LCYKL; if (d > .4) ruch.t += d; else if (d < -.4) ruch.t += d + LCYKL; else ruch.t += d * .05; },

  /* ---------- własność ---------- */
  wez(p) { if (!p.obcy) return; p.obcy = 0; p.wer++; p.cel = null; p.wgW = p.G.userData.wgNr; if (!p.wrak) this.S().plan(p); this.nowe.add(p); },
  /* auto jest daleko ode mnie, ale blisko kogoś innego: oddaję mu je zamiast usuwać */
  oddaj(p) {
    if (!this.czynny()) return false; let q = null, m = 250; for (const o of razem.goscie) if (this.zywy(o)) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < m) { m = d; q = o; } } if (!q) return false; if (p.wrak || p.upadek) return true; this.klucz(p); p.wer++; p.obcy = nrGracza(q.id); p.cel = this.celZ(p); p.cisza = 0; this.wyslij([...this.naglowek('o'), p.lok, p.tw, p.wer, p.obcy], true); return true;
  },
  celZ(p) { return { tor: p.tor, plan: p.plan, pasC: p.pasC, s: p.s, v: p.v, a: 0, kier: p.kier || 0, off: p.offC || 0, t: razem.teraz() }; },
  upusc(p) { p.cichy = true; usun(p); },
  /* woła to usun() z ruch.js */
  usuwa(p) { this.mapa.delete(p.klucz); this.nowe.delete(p); if (p.cichy || this.cicho) return; const w = p.wer + (p.obcy ? 1 : 0); this.kasowane.set(p.klucz, w); if (this.kasowane.size > 600) this.kasowane.delete(this.kasowane.keys().next().value); if (razem.stan === 'jest') this.wyslij([...this.naglowek('u'), p.lok, p.tw, w], true); },
  /* koniec jazdy w tym miejscu: całe auta oddaję innym, a wraki znikają razem ze mną */
  koniec() { if (razem.stan === 'jest' && this.mapa.size) { const u = []; this.konczy = true; for (const p of ruch.auta) if (p.klucz && !p.obcy && (p.wrak || p.upadek || !this.oddaj(p))) u.push(p.lok, p.tw, p.wer); for (let i = 0; i < u.length; i += 60) this.wyslij([...this.naglowek('u'), ...u.slice(i, i + 60)], true); this.konczy = false; } this.mapa.clear(); this.nowe.clear(); this.start = 0; },

  /* ---------- odbieranie ---------- */
  odbierz(id, d) {
    const q = razem.goscie.find(e => e.id === id), typ = d[0], P = d.slice(1), od = nrGracza(id); if (!q || !this.czynny() || !ludzie || P[0] !== razem.gdzie() || P.length > 400 || !P.every(Number.isFinite)) return; const t = P[1];
    if (typ === 'r') { q.ruchT = Date.now(); q.ruchS = P[2]; for (let i = 3; i + WN <= P.length; i += WN) this.auto(q, od, t, P.slice(i, i + WN)); return; }
    if (typ === 'u') { for (let i = 2; i + 3 <= P.length; i += 3) { const k = (P[i + 1] || od) + ':' + P[i], p = this.mapa.get(k), w = P[i + 2]; if (p && w < p.wer) continue; this.kasowane.set(k, w); if (p) this.upusc(p); } return; } const p = this.mapa.get((P[3] || od) + ':' + P[2]); if (!p) return;
    if (typ === 'o') { if (P[4] <= p.wer) return; p.wer = P[4]; if (P[5] === this.ja()) { if (p.obcy) { p.obcy = 0; p.cel = null; this.S().plan(p); this.nowe.add(p); } } else { if (!p.obcy) p.cel = this.celZ(p); p.obcy = P[5]; p.cisza = 0; } }
    else if (typ === 'g') { if (p.obcy !== od || p.rozw || p.wrak && p.wrak.zgn || P.length < 9) return; const [lx, lz, dx, dz, si] = P.slice(4), c = Math.cos(p.k), s = Math.sin(p.k); wgniec(p.G.userData, p.x + c * lx - s * lz, p.z + s * lx + c * lz, dx * c - dz * s, dx * s + dz * c, p.x, p.z, p.k, kl(si, 0, 20)); }
    else if (typ === 'b') { if (P[4] < p.wer || P.length < 11) return; p.wer = P[4]; p.obcy = od; p.cel = p.cel || this.celZ(p); p.cisza = 0; this.rozwal(p, od, P[5], P[6], P[7], P[8], !!P[9], P[10]); }
  },
  auto(q, od, t, r) {
    const [lok, tw0, wer, wyg, fl, a, b, s, v, ac, kier, off, x, z, k, fi, odN, sila] = r, tw = tw0 || od, kl0 = tw + ':' + lok, ja = this.ja(); if (this.kasowane.has(kl0) && this.kasowane.get(kl0) >= wer || !RODZAJE_A[Math.floor(wyg / 1e6)] || wyg < 0) return; let p = this.mapa.get(kl0);
    if (p && !p.obcy) { if (!(wer > p.wer || wer === p.wer && od < ja)) return; p.obcy = od; p.cel = null; this.nowe.delete(p); } else if (p && p.obcy !== od) { if (!(wer > p.wer || wer === p.wer && od < p.obcy)) return; p.obcy = od; p.cel = null; } if (p && p.cel && p.odP === od && p.tP >= t) return;
    const S = this.S(), kod = a + '|' + b + '|' + (fl & (WF.luk | WF.pasC)); let R = p && p.cel && p.kodC === kod ? p.cel : null; if (!R) { R = S.czytaj(a, b, fl & WF.luk, fl & WF.pasC ? 1 : 0); if (!R) return; } R = { tor: R.tor, plan: R.plan, pasC: R.pasC, s: kl(s, 0, R.tor.L), v: kl(v, 0, 45), a: kl(ac, -9, 3), kier: Math.sign(kier), off: kl(off, -5, 5), t, x, z, k, fi }; const wr = !!(fl & WF.wrak);
    if (!p) {
      const e = wr ? { x, z } : R.tor.at(R.s), d = Math.hypot(e.x - gracz.x, e.z - gracz.z); if (d > 300) return; p = S.zrob(R, wyg); if (!p) return; Object.assign(p, { klucz: kl0, lok, tw, wer, obcy: od, tor: R.tor, plan: R.plan, s: R.s, v: R.v, off: S === TORY_M ? R.off : 0, offC: R.off, nr: lok + tw / 2 ** 33, wgW: 0 }); this.mapa.set(kl0, p); if (R.pasC !== undefined) p.pasC = R.pasC; S.staw(p, 0); if (wr) { p.x = x; p.z = z; p.k = k; p.swiezy = true; }
      /* dwa auta w jednym miejscu: znika to od gracza, który wszedł później */
      if (q.ruchS < this.start || q.ruchS === this.start && od < ja) for (const o of ruch.auta.slice()) if (!o.obcy && !o.wrak && !o.scenka && o !== p && Math.hypot(o.x - p.x, o.z - p.z) < (o.dl + p.dl) / 2 + 1.5) usun(o);
    }
    Object.assign(p, { wer, cel: R, tP: t, odP: od, kodC: kod, cisza: 0, trzyma: !!(fl & WF.trzyma), unosi: !!(fl & WF.unosi), blok: WBLOK.find((n, i) => fl & (WF.miejsce << i)) || null, plonie: !!(fl & WF.plonie) });
    if (wr) this.naWrak(p, fl, odN || od, sila); else if (p.wrak) { Object.assign(p, { wrak: null, v: R.v, off: 0, offC: R.off, tor: R.tor, plan: R.plan, s: R.s }); if (R.pasC !== undefined) p.pasC = R.pasC; p.G.rotation.x = 0; S.staw(p, 0); }
    if (fl & WF.upadek && !p.upadek && p.vr && !p.lezal) { p.lezal = true; const c = Math.cos(p.k), sn = Math.sin(p.k); this.zSieci = true; przewrocRower(p, -sn * 4 + c * 2, c * 4 + sn * 2, { x: p.x, z: p.z, k: 0, dl: 1, sz: 1, v: 0 }); this.zSieci = false; } else if (!(fl & WF.upadek)) p.lezal = false; p.swiezy = false;
  },
  naWrak(p, fl, od, sila) {
    const R = p.cel; if (!p.wrak) { p.wrak = { vx: 0, vz: 0, om: 0, fi: p.swiezy ? R.fi : 0, rv: 0, t: 0 }; p.v = 0; p.a = -3; p.G.rotation.order = 'YXZ'; if (!p.swiezy) { const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), gl = kl(1 - d / 110, 0, 1); if (gl && !(fl & (WF.zgn | WF.rozw))) { dzwiek.stuk(Math.min(.8, sila / 12) * gl); iskry(p.x, .6, p.z, 0, 0, Math.min(8, sila)); } } } const w = p.wrak; w.sila = w.licz = sila; w.wraca = fl & WF.wraca ? .5 : 0;
    if (fl & WF.rozw && !p.rozw) this.rozwal(p, od, p.x, p.z, 9, p.swiezy ? 0 : .8, false, 9); else if (fl & WF.zgn && !w.zgn) { Object.assign(w, { zgn: true, zostaje: true, fi: 0 }); if (!p.zgZ && blachaP(p)) dzialo.gniec(p.zgZ = new Zgniot(p), .3); }
  },
  /* auto wysadzone przez innego gracza; bak = najpierw paliło się i wybuchło samo */
  rozwal(p, od, x, z, k, sila, bak, kk) {
    if (p.rozw) return; dzialo.kto = od; if (bak) dzialo.ogienZBaku(p); if (!p.wrak) { p.wrak = { vx: 0, vz: 0, om: 0, fi: 0, rv: 0, t: 0 }; p.v = 0; p.G.rotation.order = 'YXZ'; } this.zSieci = true; dzialo.zniszcz(p, x, z, k === 9 ? undefined : k, sila, false); this.zSieci = false; p.wrak.licz = 99; const L = dzialo.loty[dzialo.loty.length - 1]; if (L && L.p === p) { if (kk !== 9) L.om = kk; if (!sila) { dzialo.loty.pop(); p.ogT = 60; } }
  },
  /* moje auto z miasta właśnie wyleciało w powietrze */
  wybuchlo(p, x, z, k, sila, bak) { if (this.zSieci || !p.tor || !this.czynny()) return; this.klucz(p); this.wez(p); const L = dzialo.loty[dzialo.loty.length - 1], r = v => Math.round(v * 100) / 100; this.wyslij([...this.naglowek('b'), p.lok, p.tw, p.wer, r(x), r(z), k === undefined ? 9 : r(k), r(sila), bak ? 1 : 0, L && L.p === p ? r(L.om) : 9], true); this.nowe.add(p); },

  /* ---------- prowadzenie cudzego auta ---------- */
  obcy(p, dt) {
    p.cisza = (p.cisza || 0) + dt; p.dal = Math.hypot(p.x - gracz.x, p.z - gracz.z); if (p.dal > 345 || p.cisza > (p.wrak ? 25 : 9)) { this.upusc(p); return; } const R = p.cel, S = this.S(); if (!R || !dt) return; if (p.upadek) { krokUpadkuR(p, dt, () => bokiem(p.tor.at(p.s), p.off)); return; } if (p.wrak) { this.wrak(p, dt); return; }
    const w = kl((razem.teraz() - R.t) / 1000, 0, 1.2), v = p.cisza > 1.6 ? 0 : Math.max(0, R.v + R.a * Math.min(w, .5)), sC = R.s + (R.v + v) / 2 * w; let er = this.roznica(S, p, R, sC);
    if (er === null || Math.abs(er) > 15) { p.tor = R.tor; p.plan = R.plan; p.s = kl(sC, S.od(R.tor), S.kon(R.tor)); p.off = S === TORY_M ? R.off : 0; if (R.pasC !== undefined) p.pasC = R.pasC; p.v = v; er = 0; S.staw(p, 0); }
    if (S.id(p.tor) === S.id(R.tor)) { if (p.tor.id !== R.tor.id && !S.luk(R.tor)) { p.off += Lpas(p.tor.e, p.tor.pas) - Lpas(R.tor.e, R.tor.pas); p.tor = R.tor; } p.plan = R.plan; if (R.pasC !== undefined) p.pasC = R.pasC; }
    p.a = R.a; p.v = Math.max(0, p.v + (Math.max(0, v + kl(er * 1.7, -5, 5)) - p.v) * Math.min(1, dt * 7)); if (v < .05 && Math.abs(er) < .25) p.v = 0; p.s += p.v * dt; if (er < -.25 && p.v < .5) p.s = Math.max(S.od(p.tor), p.s + kl(er, -1.2, 0) * dt); for (let i = 0; i < 3; i++) { const kon = S.kon(p.tor); if (p.s < kon) break; const luk = S.luk(p.tor), n = luk ? S.po(p.tor) : p.plan; if (!n) { p.s = kon - .01; break; } p.s = S.od(n) + p.s - kon; p.tor = n; if (!luk) { p.plan = null; p.wjazd = ++ruch.licznik; } else p.plan = null; }
    p.kier = R.kier; if (S === TORY_M) p.offC = R.off; p.czekal = p.v < 1 ? p.czekal + dt : 0; p.zatrzymal = p.v < .1 || p.zatrzymal && p.v < 3; p.powod = p.blok === 'swiatla' ? 'światło' : ''; S.staw(p, dt);
  },
  /* ile metrów brakuje do miejsca, w którym auto jest u właściciela; liczone wzdłuż trasy */
  roznica(S, p, R, sC) { const a = S.id(p.tor), b = S.id(R.tor); if (a === b) return sC - p.s; const n = S.luk(p.tor) ? S.po(p.tor) : p.plan; if (n && S.id(n) === b) return S.kon(p.tor) - p.s + sC - S.od(R.tor); const m = S.luk(R.tor) ? S.po(R.tor) : R.plan; if (m && S.id(m) === a) return sC - S.kon(R.tor) - (p.s - S.od(p.tor)); return null; },
  wrak(p, dt) {
    const R = p.cel, w = p.wrak, f = Math.min(1, dt * 9); w.t += dt; if (dzialo.loty.some(L => L.p === p)) return; const x = p.x, z = p.z; p.x += (R.x - p.x) * f; p.z += (R.z - p.z) * f; p.k = kat(p.k + kat(R.k - p.k) * f); w.fi += (R.fi - w.fi) * f; w.vx = kl((p.x - x) / dt, -40, 40); w.vz = kl((p.z - z) / dt, -40, 40);
    if (!w.zgn) { pokazWraka(p, dt); /* auto uniesione antygrawitacją innego gracza wisi także tutaj */ if (p.unosi || p.unY > .01) { p.unY = Math.max(0, (p.unY || 0) + ((p.unosi ? 4.4 : 0) - (p.unY || 0)) * Math.min(1, dt * (p.unosi ? 2 : 3.2))); p.G.position.y += p.unY + (p.unosi ? Math.sin(w.t * 1.9) * .2 : 0); p.yF = p.unY; } else if (p.unY) p.yF = p.unY = 0; return; } p.G.position.set(p.x, swiat.miasto.visible && !p.sE ? grunt(p.x, p.z) : p.G.position.y, p.z); p.G.rotation.set(0, -p.k, 0, 'YXZ');
  },
  /* inni gracze na pasach: auta z miasta ustępują im tak samo jak sobie nawzajem */
  naPasach() {
    for (const q of ruch.goscie) { if ((q.pasT = (q.pasT || 0) - 1) <= 0) { q.pasT = 8; q.pasP = null; const n = najblizszaDroga(q.x, q.z, q.k, 26); if (n && !wezelW(q.x, q.z)) { const zw = Math.cos(kat(q.k - n.k)) >= 0 ? 1 : -1, t = pas(n.o, zw), s = (zw > 0 ? n.s : n.o.L - n.s) - t.s0; if (Math.abs(n.bok * zw - n.o.u.pas) < 1.7 && s > 0 && s < t.L && t.doWezla.rodzaj !== 'k') { const we = ramieOd(t.doWezla, n.o), l = wyjazdy(t.doWezla, we), c = q.pak && q.pak[8] ? (q.pak[8] < 0 ? 'lewo' : 'prawo') : 'prosto', wy = l.find(r => rodzajSkretu(we, r) === c) || l[0]; q.pasP = { tor: t, s, plan: wy ? lacznik(t.doWezla, we, wy) : null, dl: q.dl, sz: q.sz, off: 0, nr: 1e6, czekal: 0, gosc: true }; } } }
      const p = q.pasP; if (!p) continue; p.v = Math.max(0, q.v); p.x = q.x; p.z = q.z; p.k = q.k; p.s = Math.min(p.tor.L, p.s + p.v / 60); if (!ruch.naTorze.has(p.tor.id)) ruch.naTorze.set(p.tor.id, []); ruch.naTorze.get(p.tor.id).push(p); }
  }
};
/* ilu kierowców powinno być teraz wokół mnie */
ruch.celTu = () => (gra.mod === lodz ? lodz.cel || 0 : ruch.cel);
