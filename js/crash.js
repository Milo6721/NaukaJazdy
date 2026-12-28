/* ============================================================
   CRASH MODE — przełącznik w ustawieniach i w pauzie.
   Żadnych przepisów, uwag, patrolu ani pytań o winę. Na jezdniach
   jest pełno ludzi: spacerują, rozmawiają, przebiegają, uskakują.
   Kierowcy bywają nieuważni, auta gną się dużo mocniej, gubią
   części i dymią, a wraki zostają na drodze. Klawisz R daje całe auto.
   ============================================================ */
'use strict';
const crash = {
  szkody: 0, zwT: 0, zwPrz: 0, byl: false, wrakiMax: 14,
  /* ---------- włączanie ---------- */
  moze() { const L = gra.lekcja; return !!zapis.ust.crash && !L.egzamin && !L.szalona && !naPlacu() && gra.typ !== 'gorka' && gra.typ !== 'kontrola'; },
  ile() { const j = zapis.ust.jakosc; return j === 'niska' || j === 'auto' && skala < .7 ? 40 : j === 'wysoka' ? LUDZIE_N : 60; },
  /* zaczyna się jazda albo ktoś przestawił przełącznik w pauzie */
  zmiana(start) {
    const c = gra.crash; if (start) { this.szkody = 0; this.uszk = 0; this.zwT = 0; this.zwPrz = 6; this.byl = c; if (c) ui.komunikat(['Crash mode', 'Bez zasad i bez policji. Klawisz R daje Ci całe auto.'], 'ok', 4500); return; } if (c === this.byl) return; this.byl = c; this.uszk = gracz.uszk || 0; if (!gra.lekcja.piesi && gra.mod !== lodz) return;
    if (c) while (ruch.piesi.length < this.ile()) ruch.piesi.push(new Pieszy(ruch.piesi.length)); else { const n = Math.min(LUDZIE_N, gra.lekcja.piesi || 0); for (const p of ruch.piesi.splice(n)) { if (p.zebra && p.zebra.osoby) p.zebra.osoby.delete(p); ruch.leza.delete(p); ukryjCzlowieka(p.i); } for (const p of ruch.piesi) { p.c = null; p.rea = null; p.upadek = null; ruch.leza.delete(p); if (gra.mod && gra.mod.swiat) p.wlasny = null; else p.wylosuj(); } }
  },
  /* zwolnione tempo przy potężnym uderzeniu; w multiplayerze nie, bo czas jest wspólny */
  zwolnij(s) { if (razem.jest() || this.zwPrz > 0) return; this.zwT = s; this.zwPrz = 14; },
  tempo(dt) { if (!gra.crash) return 1; this.zwPrz -= dt; if (this.zwT <= 0) return 1; this.zwT -= dt; return lerp(.28, 1, gladko(.35, 0, this.zwT)); },
  dolicz(zl) { this.szkody += Math.max(0, Math.round(zl / 100) * 100); },
  napis() { return 'Szkody: ' + String(this.szkody).replace(/\B(?=(\d{3})+$)/g, ' ') + ' zł'; },
  /* ---------- ulica w pobliżu, niezależnie od mapy ---------- */
  droga(x, z) {
    const M = gra.mod; if (M === lodz) { const n = LSnaj(x, z, 40, e => !e.h); return n ? { k: LSat(n.e, n.s).k, b: n.bok, pol: n.e.w } : null; } if (M === ulice) { const r = ulice.U.os.rzut(x, z); return { k: r.k === undefined ? ulice.U.os.punkt(r.s, 0).k : r.k, b: r.bok, pol: ulice.U.pol }; } if (M && M.swiat) return null; const n = najblizszaDroga(x, z, undefined, 40); return n ? { k: n.o.os.at(n.s).k, b: n.bok, pol: n.o.u.pol } : null;
  },
  /* miejsce na jezdni albo na chodniku, w podanej odległości od gracza, chętniej przed autem */
  miejsce(a, b, start) {
    const g = gracz, M = gra.mod, c = Math.cos(g.k), s = Math.sin(g.k), prz = Math.abs(g.v) > 3 ? .85 : .55, E = M === lodz ? [...LSprzy(g.x, g.z, b)].filter(e => !e.h && e.w > 1.6) : null; if (E && !E.length) return null;
    for (let i = 0; i < 34; i++) {
      let q, pol, k; if (E) { const e = losEl(E); q = LSat(e, losuj(1, e.L - 1)); pol = e.w; k = q.k; } else if (M === ulice) { const U = ulice.U; q = U.os.punkt(kl(ulice.s + losuj(-b * .5, b), 6, U.L - 6), 0); pol = U.pol; k = q.k; } else { const o = losEl(odcinki); if (o.L < 20) continue; q = o.os.at(losuj(8, o.L - 8)); pol = o.u.pol; k = q.k; }
      const dx = q.x - g.x, dz = q.z - g.z, d = Math.hypot(dx, dz); const w = dx * c + dz * s; if (d < a || d > b || Math.random() < prz && w < 0 || !start && w > d * .72 && d < 72 || Math.abs(dz * c - dx * s) > 20 && Math.random() < .6) continue; const bok = Math.random() < .62 ? losuj(-pol, pol) : (Math.random() < .5 ? 1 : -1) * (pol + losuj(.4, 1.6)), x = q.x - Math.sin(k) * bok, z = q.z + Math.cos(k) * bok;
      if (Math.abs(grunt0(x, z)) > 1.2 || przeszkodyPrzy(x, z).some(e => wypchnij(e, x, z, .45)) || autaPieszych(x, z, 6).some(e => wProstokacie(e, x, z, .8))) continue; return { x, z, D: { k, b: bok, pol } };
    } return null;
  },
  /* ---------- ludzie na ulicach ---------- */
  postaw(p, start) {
    if (p.zebra && p.zebra.osoby) p.zebra.osoby.delete(p); Object.assign(p, { zebra: null, ob: null, rea: null, upadek: null, strach: 0, stan: 'crash', jest: false }); const q = ruch.piesi[p.i - 1]; let m = null;
    if (p.i % 3 === 1 && q && q.c && q.c.typ === 'stoi' && !q.upadek && !q.rea && Math.hypot(q.x - gracz.x, q.z - gracz.z) > (start ? 8 : 50)) { const a = Math.random() * TAU; m = { x: q.x + Math.cos(a) * .95, z: q.z + Math.sin(a) * .95, D: q.c.D }; if (przeszkodyPrzy(m.x, m.z).some(e => wypchnij(e, m.x, m.z, .35))) m = null; else { p.c = { typ: 'stoi', D: m.D, t: q.c.t = losuj(12, 30), od: 0, kc: a + Math.PI, g: losEl(['', 'macha', '']), v: 0 }; q.c.kc = a; } }
    if (!m) { m = this.miejsce(start ? 12 : 38, start ? 90 : 115, start); if (!m) { p.c = null; p.x = gracz.x + 900; p.z = gracz.z + 900; p.v = 0; ukryjCzlowieka(p.i); return null; } p.c = { typ: '', D: m.D, t: 0, od: 0, kc: 0, v: 0 }; }
    p.x = m.x; p.z = m.z; p.k = p.c.kc; p.jest = true; p.v = 0; if (ludzie[p.i]) { ludzie[p.i].kul = 0; ludzie[p.i].y = terenPod(p.x, p.z); } p.tempo = p.tempo || losuj(1.05, 1.6); this.wybierz(p, p.c); if (p.c.typ !== 'stoi') p.k = p.c.kc; return p.c;
  },
  wybierz(p, c) {
    if (c.typ === 'stoi' && c.t > 0) return; const D = c.D, r = Math.random(); c.g = ''; c.b = undefined; if (!D) { c.typ = 'wzdluz'; c.kc = Math.random() * TAU; c.v = p.tempo; c.t = losuj(3, 8); return; } const str = D.b < 0 ? 1 : -1;
    if (r < .3) { c.typ = 'wzdluz'; c.zw = Math.random() < .5 ? 1 : -1; c.b = kl(D.b + rozrzut(2), -D.pol - 1.2, D.pol + 1.2); c.v = p.tempo; c.t = losuj(5, 14); c.kc = D.k + (c.zw < 0 ? Math.PI : 0); }
    else if (r < .74) { const bieg = Math.random() < .28; c.typ = 'przez'; c.v = bieg ? losuj(2.9, 3.7) : p.tempo * 1.1; c.t = (Math.abs(D.b) + D.pol + 1.3) / c.v; c.kc = D.k + str * Math.PI / 2 + rozrzut(.35); }
    else { c.typ = 'stoi'; c.v = 0; c.t = losuj(4, 11); c.g = losEl(['', 'film', 'dzwoni', '', 'macha']); c.kc = p.k + rozrzut(1.4); }
  },
  osoba(p, dt) {
    const g = gracz, dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz); let c = p.c; if (!c || d > 122 || d > 40 && dx * Math.cos(g.k) + dz * Math.sin(g.k) < -30) { if ((p.czek = (p.czek || 0) - dt) > 0) return true; p.czek = losuj(.2, .8); c = this.postaw(p, !c && ruch.t < 1.5); if (!c) return true; } if (dt <= 0 && c.rys) return true; c.rys = true;
    if (reaguje(p, dt)) { p.ob = null; if (!p.rea) { c.t = 0; c.od = 0; } return true; } c.t -= dt; c.od -= dt; const o = ludzie[p.i];
    if (c.od < 0) { c.od = losuj(.35, .6); c.D = this.droga(p.x, p.z); c.y = terenPod(p.x, p.z); const D = c.D;
      if (c.typ === 'wzdluz' && D) { const b = D.b; c.kc = D.k + (c.zw < 0 ? Math.PI : 0) + kl((c.b - b) * .3, -.7, .7) * (c.zw < 0 ? -1 : 1); } if (D && Math.abs(D.b) > D.pol + 2.6 && c.typ !== 'ustepuje') { c.typ = 'przez'; c.v = p.tempo; c.kc = D.k + (D.b < 0 ? 1 : -1) * Math.PI / 2; c.t = losuj(2, 5); }
      /* schodzi z drogi autu, które stoi tuż przed nim albo powoli podjeżdża */
      if (c.typ !== 'ustepuje') for (const a of ruch.auta) { if (a.wrak || Math.abs(a.x - p.x) > 12 || Math.abs(a.z - p.z) > 12) continue; const ck = Math.cos(a.k), sk = Math.sin(a.k), w = (p.x - a.x) * ck + (p.z - a.z) * sk - a.dl / 2, b = -(p.x - a.x) * sk + (p.z - a.z) * ck; if (w > -.5 && w < 9 && Math.abs(b) < a.sz / 2 + .5) { c.typ = 'ustepuje'; c.g = ''; c.kc = a.k + (b < 0 ? -1 : 1) * Math.PI / 2; c.v = 2.1; c.t = losuj(1.1, 1.9); break; } } }
    if (c.t < 0) { if (c.typ === 'stoi') c.typ = ''; this.wybierz(p, c); } let v = c.v; const X = p.x, Z = p.z; p.k = p.k === undefined ? c.kc : kat(p.k + kat(c.kc - p.k) * Math.min(1, dt * 5)); if (v) { ruszOsobe(p, Math.cos(p.k) * v * dt, Math.sin(p.k) * v * dt); if (dt > 0 && Math.hypot(p.x - X, p.z - Z) < v * dt * .35) { c.typ = 'przez'; c.kc = p.k + losEl([1.9, -1.9, 2.8]); c.t = losuj(1, 3); } }
    for (const a of autaPieszych(p.x, p.z, 7)) if (Math.abs(a.v || 0) < 2.4) { const w = przyAucie(a, p.x, p.z, .28); if (w) { p.x = w[0]; p.z = w[1]; } }
    if (c.g && o) o.gest = c.g; p.v = v; p.faza += v * dt * tempoKrokow(v); const y = o && o.y !== undefined ? o.y : c.y || 0; ustawCzlowieka(p.i, p.x, y + ((c.y || 0) - y) * Math.min(1, dt * 9), p.z, p.k, p.faza, v > 2.6 ? 2 : v > .1 ? 1 : 0, p.sk); return true;
  },
  /* ---------- kierowcy, wraki, dym ---------- */
  krok(dt) {
    if (!gra.crash || dt <= 0) return; const g = gracz, u = g.uszk || 0; if (u > this.uszk + .05) this.dolicz((u - this.uszk) * 1700); this.uszk = u; let wraki = 0, dalW = null, dm = 0; this.dymT = (this.dymT || 0) - dt; const dym = this.dymT < 0; if (dym) this.dymT = .07;
    for (const p of ruch.auta.slice()) {
      if (p.vr) continue; const d = Math.hypot(p.x - g.x, p.z - g.z); if (p.nieuw === undefined) p.nieuw = Math.random() < .2;
      if (p.obcy && p.wrak) { if (dym && d < 110 && p.wrak.sila > 6 && !p.rozw) this.dymi(p, p.wrak); continue; } if (p.wrak) { const w = p.wrak; wraki++; if (d > dm) { dm = d; dalW = p; } if (w.sila > (w.licz || 0) + .4) { this.dolicz((w.sila - (w.licz || 0)) * 1500 * (p.sz > 2.2 ? 3 : 1)); w.licz = w.sila; } if (w.sila > 4.5) w.zostaje = true; if (dym && d < 110 && w.sila > 6) this.dymi(p, w); if (w.zostaje && !w.kier && w.t > losuj(1.2, 3) && Math.hypot(w.vx, w.vz) < .2 && d < 90) this.kierowca(p, w); continue; }
      if (p.szok > 0) { p.szok -= dt; p.v = Math.max(0, p.v - 7.5 * dt); } if (d > 95 || p.v < 1.6) { if (p.bezruch > 14 && d > 55 && !p.obcy) usun(p); continue; } const c = Math.cos(p.k), s = Math.sin(p.k);
      for (const o of ruch.piesi) if (o.jest && Math.abs(o.x - p.x) < 7 && Math.abs(o.z - p.z) < 7) { if (o.upadek) { if (tracLezacego(o, p, c * p.v, s * p.v)) p.szok = 1.5; } else if (wProstokacie(p, o.x, o.z, .16)) { powalPieszego(o, c * p.v, s * p.v, p); p.v *= .9; p.szok = losuj(1.4, 2.6); if (d < 45) { dzwiek.stuk(Math.min(.4, p.v * .03) * (1 - d / 60)); gapie(o.x, o.z, o); } } }
      if (p.v > 3 && !p.obcy) for (const q of ruch.auta) { if (q === p || q.vr || !(q.wrak || p.nieuw || q.nieuw) || Math.abs(q.x - p.x) > 12 || Math.abs(q.z - p.z) > 12) continue; const e = styk(p, q); if (!e) continue; const l = Math.hypot(...e); if (l < .06) continue; const A = brylaPojazdu(p), B = brylaPojazdu(q), a0 = [A.vx, A.vz], b0 = [B.vx, B.vz], [px, pz] = punktStyku(p, q), nx = e[0] / l, nz = e[1] / l, si = odbij(A, B, px, pz, nx, nz, .15); if (si < 1.8) continue; rozbij(p, A, A.vx - a0[0], A.vz - a0[1]); rozbij(q, B, B.vx - b0[0], B.vz - b0[1]); wgniec(p.G.userData, px, pz, nx, nz, p.x, p.z, p.k, si); wgniec(q.G.userData, px, pz, -nx, -nz, q.x, q.z, q.k, si); if (d < 90) { iskry(px, .6, pz, nx, nz, si); dzwiek.stuk(Math.min(.8, si / 12) * (1 - d / 100)); odpadaZAuta(p.G.userData, p, px, pz, nx, nz, si, A.vx, A.vz); odpadaZAuta(q.G.userData, q, px, pz, -nx, -nz, si, B.vx, B.vz); if (si > 6) gapie(px, pz); } break; }
    }
    if (wraki > this.wrakiMax && dalW && dm > 40) usun(dalW); if (dym && u > 14) this.dymi(g, { sila: Math.min(13, u * .5) });
  },
  /* biała para, potem czarny dym, a przy najmocniejszych uderzeniach małe płomienie spod maski */
  dymi(p, w) {
    const c = Math.cos(p.k), s = Math.sin(p.k), dl = p.dl * .32, x = p.x + c * dl + rozrzut(.35), z = p.z + s * dl + rozrzut(.35), y = (p.wys || 0) + .95, czas = w.t || 0; if (w.sila < 9) { if (Math.random() < .5) czastka(x, y, z, rozrzut(.3), losuj(.7, 1.4), rozrzut(.3), losuj(1, 2), .25, 1.5, K_DYM, .28, -.3, .6); return; } if (czas > 40 && Math.random() < .7) return;
    czastka(x, y, z, rozrzut(.4) + .3, losuj(1.1, 2.2), rozrzut(.4), losuj(1.6, 3), .3, 2.4, Math.random() < .7 ? K_CZARNY : K_DYM, .42, -.35, .4); if (w.sila > 11.5 && czas > .8 && czas < 26) for (let i = 0; i < 2; i++) czastka(x + rozrzut(.25), y - .06, z + rozrzut(.25), rozrzut(.25), losuj(.7, 1.8), rozrzut(.25), losuj(.25, .55), .26, .05, Math.random() < .5 ? K_ISKRA : [1, .45, .1], .85, -.6, .5);
  },
  /* kierowca wysiada i łapie się za głowę */
  kierowca(p, w) {
    w.kier = true; const g = gracz; if (Math.cos(w.fi) < .8) return; let naj = null, m = 58; for (const q of ruch.piesi) { if (!q.jest || q.upadek || q.rea) continue; const d = Math.hypot(q.x - g.x, q.z - g.z); if (d > m) { m = d; naj = q; } } if (!naj) return; const c = Math.cos(p.k), s = Math.sin(p.k), b = -(p.sz / 2 + .55), x = p.x + c * .2 - s * b, z = p.z + s * .2 + c * b; if (przeszkodyPrzy(x, z).some(e => wypchnij(e, x, z, .3)) || wProstokacie(g, x, z, .5)) return;
    naj.x = x; naj.z = z; naj.k = p.k - Math.PI / 2; ubierz(naj.i, { wiek: 'dorosly', bezDod: true }); ludzie[naj.i].y = terenPod(x, z); naj.c = { typ: 'stoi', D: null, t: 20, od: 0, kc: naj.k, v: 0, g: 'glowa' }; naj.rea = { typ: 'gapi', za: g, x: g.x, z: g.z, g: losEl(['glowa', 'grozi', 'glowa']), t: losuj(6, 12), op: .1 };
  },
  /* uderzenie gracza w auto: części, świadkowie i zwolnione tempo */
  uderzenie(q, sila, px, pz) { if (sila > 6) gapie(px, pz); if (sila > 13) this.zwolnij(1.15); void q; },
  /* zamiast okna z patrolem */
  wypadek(w) { if (w.typ === 'pieszy' && Math.abs(gracz.v) > 16 || w.v > 14) this.zwolnij(1.1); },
  /* po wstaniu człowiek jest znowu częścią tłumu */
  wstal(p) { p.upadek = null; ruch.leza.delete(p); p.wlasny = null; p.stan = 'crash'; p.c = { typ: 'wzdluz', D: this.droga(p.x, p.z), t: 0, od: 0, kc: p.k, v: 1, rys: true }; p.rea = { typ: 'gapi', za: gracz, x: gracz.x, z: gracz.z, g: losEl(['grozi', 'boli', 'glowa']), t: losuj(2, 4) }; }
};
/* wysokość ziemi do sprawdzania, czy to nie skarpa albo rzeka */
const grunt0 = (x, z) => (swiat.miasto && swiat.miasto.visible ? grunt(x, z) : 0);
/* po wstaniu w Łodzi i na znanych ulicach człowiek wraca do swojego świata, a nie na mapę bazowego miasta */
function poWstaniu(p) {
  if (gra.crash) { crash.wstal(p); return true; } const M = gra.mod; if (M !== lodz && M !== ulice) return false; p.upadek = null; ruch.leza.delete(p); p.ob = null; p.px = p.nx = undefined; p.rea = { typ: 'gapi', za: gracz, x: gracz.x, z: gracz.z, g: 'boli', t: losuj(1.5, 3) };
  if (M === ulice) { const r = ulice.U.os.rzut(p.x, p.z, p.s), x = p.x, z = p.z; ulice.przejmij(p); p.s = r.s; p.bok = r.bok; p.str = r.bok < 0 ? -1 : 1; p.stan = Math.abs(r.bok) < ulice.U.pol ? 'przechodzi' : 'idzie'; p.dok = p.str; p.x = x; p.z = z; return true; }
  let m = 1e9, naj = null; for (const l of lodz.linie(p.x, p.z, 25)) { const r = LSrzut(l, p.x, p.z); if (r.odl < m) { m = r.odl; naj = [l, r.s]; } } if (!naj || m > 25) { p.wlasny = null; return true; } p.wlasny = dt => lodz.osoba(p, dt); p.zebT = 6; p.jest = true; lodz.dojdz(p, naj[0], naj[1], Math.random() < .5 ? 1 : -1); return true;
}
