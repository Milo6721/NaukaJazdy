/* ============================================================
   PRZYSTANKI: ludzie czekają pod wiatą, autobus zjeżdża do
   krawężnika, przyklęka, otwiera drzwi, ktoś wysiada, reszta
   wsiada i autobus odjeżdża. Działa w zwykłym mieście i w Łodzi.
   S = przystanek: R = rama wiaty (+z do jezdni), s = miejsce
   środka stojącego autobusu liczone zgodnie z kierunkiem jazdy.
   ============================================================ */
'use strict';
const DRZWI_BUSA = [[3.95, 5.1], [-.55, .75], [-5, -3.95]], BUS_BOK = 1.25;
const przystanki = {
  M: [], L: [], t: 0, dal: 0,
  /* wiaty w centrum stoją zawsze w tych miejscach; nad nimi sklepy nie mają markiz, a dalsze wiaty omijają markizy */
  STALE: [['A', 'B', 1, 66], ['D', 'E', 1, 106], ['C', 'B', 1, 60]], markizy: [],
  markiza(p, w) { if (!this.sta) this.sta = this.STALE.map(([a, b, zw, s]) => { const q = odcinekMiedzy(a, b); return punktDrogi(q.o, q.zw, s, q.o.u.pol + 1.9); }); if (this.sta.some(q => Math.hypot(q.x - p[0], q.z - p[2]) < w / 2 + 3)) return true; this.markizy.push([p[0], p[2], w / 2]); return false; },
  /* ---------- lista przystanków ---------- */
  nowy(q) { return Object.assign({ ludzie: [], bus: null, tB: losuj(5, 14), ile: -1 }, q); },
  miasto(o, zw, s, R, wiata) { const S = this.nowy({ o, zw, s, R, wiata, x: R.x, z: R.z, off: kl(o.u.pol - .32 - BUS_BOK - o.u.pas, 0, 1.6), ch: .14 }); (o.przyst = o.przyst || []).push(S); this.M.push(S); return S; },
  /* w Łodzi słupki stawia mapa; tu dostają swoją ulicę i kierunek */
  lodzkie() {
    for (const C of lodz.kom.values()) { if (!C.gotowa || !C.przyst || C.przystE) continue; C.przystE = true;
      for (const q of C.przyst) {
        const n = LSnaj(q.R.x, q.R.z, 16, e => e.kl < 5 && !e.h && !e.rondo); if (!n) continue; const e = n.e, a = LSjazda(e, 1, n.s), bok = -(q.R.x - a.x) * Math.sin(a.k) + (q.R.z - a.z) * Math.cos(a.k), zw = bok > 0 ? 1 : -1; if (zw < 0 && e.jedno) continue;
        const od = LodS(e, zw) + 7.5, dk = LdoS(e, zw) - 8; if (dk < od) continue; let s = kl(zw > 0 ? n.s : e.L - n.s, od, dk); for (const z of e.zeb) { const d = (zw > 0 ? z.s : e.L - z.s) - s; if (Math.abs(d) < 9.5) s += d > 0 ? d - 9.5 : d + 9.5; } if (s < od - .1 || s > dk + .1 || e.zeb.some(z => Math.abs((zw > 0 ? z.s : e.L - z.s) - s) < 8.5)) continue;
        /* wiata zbyt daleko od miejsca postoju albo drugi słupek tuż obok */
        const m = LSjazda(e, zw, s, 0); if (Math.hypot(m.x - q.R.x, m.z - q.R.z) > 16 || (e.przyst || []).some(S => S.zw === zw && Math.abs(S.s - s) < 22)) continue;
        const S = this.nowy({ e, zw, s, R: q.R, wiata: q.wiata, x: q.R.x, z: q.R.z, off: kl(e.w - .32 - BUS_BOK - Lpas(e, 0), 0, 1.6), ch: LCH + .01 }); (e.przyst = e.przyst || []).push(S); this.L.push(S);
      } }
  },
  lista() { return gra.mod === lodz ? this.L : gra.mod || !swiat.miasto || !swiat.miasto.visible ? [] : this.M; },
  /* piesi omijają czekających: pod wiatą idą bliżej jezdni, przy samym słupku bliżej ściany */
  odst(p) { for (const S of p.o.przyst || []) if (p.str === S.zw && Math.abs((S.zw > 0 ? S.s : p.o.L - S.s) - p.s) < 6.5) return S.wiata ? Math.min(p.od, .92) : Math.max(p.od, 1.75); return p.od; },
  /* ---------- autobus: ile metrów do miejsca postoju (null = nie staje) ---------- */
  auto(p, l, zw, s) {
    const Z = p.prz; p.kierB = 0; p.przO = 0; if (Z && !Z.rusza) { p.kierB = Z.zam && Z.dr < .6 ? -1 : 1; p.przO = Z.S.off; return Math.min(0, Z.S.s - s); } if (Z) { p.kierB = -1; return null; }
    if (!l || gra.crash || p.patV !== undefined || p.ustZ) return null; for (const S of l) { if (S.zw !== zw) continue; const d = S.s - s; if (d < -1 || d > 80) continue; if (S === p.przOst || d < drogaHam(p.v, 3.4) - 2) { p.przOst = S; return null; } if (d < 48) { p.kierB = 1; p.przO = S.off; } if (d < 1.4 && p.v < .1) { p.prz = { S, t: 0, dr: 0, wys: Math.random() < .7 ? Math.ceil(Math.random() * 2) : 0, nast: 0, wch: 0 }; S.bus = p; } return d; }
    p.przOst = null; return null;
  },
  /* ten autobus właśnie dojeżdża do przystanku S po jego stronie ulicy */
  jedzie(p, S) { const t = p.tor; return !!t && !p.wrak && !t.luk && t.zw === S.zw && (S.o ? t.o === S.o && !t.typ && p.s + t.s0 < S.s + 1 && S.s - p.s - t.s0 < 90 : t.e === S.e && p.s < S.s + 1 && S.s - p.s < 90); },
  /* drzwi i przyklęk przy krawężniku */
  drzwi(p, dr) {
    const U = p.G.userData, n = U.nadwozie; if (!n) return; let D = U.drzwiB; if (!D) { if (dr <= 0) return; D = U.drzwiB = this.zrobDrzwi(); n.add(D.G); } D.G.visible = dr > .001; n.rotation.x = .026 * gladko(0, .5, dr); const w = gladko(0, .25, dr) * .075, b = gladko(.18, 1, dr); for (const s of D.l) s.m.position.set(s.x + s.zn * s.w * b * .96, 0, w);
  },
  zrobDrzwi() {
    if (!this.geo) {
      const P = new Partia(), x = .56, y0 = .36, y1 = 2.42, h = y1 - y0, R = 0x15181b, z = BUS_BOK + .012; for (const u of [-x / 2 + .025, x / 2 - .025]) pudloP(P, u, y0, z, .05, h, .035, R); for (const [y, H] of [[y0, .1], [y1 - .08, .08], [y0 + .62, .05]]) pudloP(P, 0, y, z, x, H, .035, R); for (const [a, b] of [[y0 + .1, y0 + .62], [y0 + .67, y1 - .08]]) pudloP(P, 0, a, z, x - .1, b - a, .012, SZYBA); pudloP(P, .16, y0 + .75, z + .03, .03, .7, .03, 0xe0a012);
      this.geo = P.geometria(); const c = plotno(128, 256), g = c.getContext('2d'), G = g.createLinearGradient(0, 0, 0, 256); G.addColorStop(0, '#d9dcd6'); G.addColorStop(.1, '#8f979a'); G.addColorStop(.5, '#4b5256'); G.addColorStop(1, '#25292c'); g.fillStyle = G; g.fillRect(0, 0, 128, 256);
      /* wnętrze: okno po drugiej stronie, siedzenia, podłoga ze stopniem i żółte poręcze */
      g.fillStyle = '#a9bcc6'; g.fillRect(10, 52, 108, 76); g.fillStyle = '#6d7f76'; g.fillRect(10, 102, 108, 26); g.fillStyle = '#33393d'; g.fillRect(60, 46, 7, 90); for (const u of [14, 76]) { g.fillStyle = '#244f86'; g.fillRect(u, 118, 36, 62); g.fillStyle = '#2f64a6'; g.fillRect(u + 3, 112, 30, 40); g.fillStyle = '#1b2227'; g.fillRect(u, 178, 36, 18); } g.fillStyle = '#50565a'; g.beginPath(); g.moveTo(0, 256); g.lineTo(22, 204); g.lineTo(106, 204); g.lineTo(128, 256); g.fill(); g.fillStyle = '#d8b21c'; g.fillRect(0, 246, 128, 5); g.fillStyle = '#e6b31a'; for (const u of [24, 100]) g.fillRect(u, 18, 4, 214); g.fillRect(24, 34, 80, 4); g.fillStyle = '#f4f3e6'; g.fillRect(30, 6, 68, 6);
      this.mat = new THREE.MeshBasicMaterial({ map: tekstura(c) }); this.geoW = DRZWI_BUSA.map(([a, b]) => new THREE.PlaneGeometry(b - a - .02, 2.06).translate((a + b) / 2, 1.39, BUS_BOK + .008));
    }
    const G = new THREE.Group(), l = []; DRZWI_BUSA.forEach(([a, b], i) => { G.add(new THREE.Mesh(this.geoW[i], this.mat)); const w = (b - a) / 2; for (const zn of [-1, 1]) { const m = new THREE.Mesh(this.geo, MATP.lakier); m.scale.x = w / .56; m.castShadow = true; G.add(m); l.push({ m, zn, w, x: (a + b) / 2 + zn * w / 2 }); } }); return { G, l };
  },
  glos(p, f) { const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), s = kl(1 - d / 42, 0, 1); if (s > .03 && gra.stan === 'jazda') f(s * s); },
  postoj(p, dt) {
    const Z = p.prz, S = Z.S; Z.t += dt; if (p.wrak || p.upadek || !Z.rusza && p.v > .6 && Z.t > 1) { this.zwolnij(p); return; }
    if (Z.rusza) { Z.tr += dt; if (Z.tr > 3.2) { p.prz = null; p.przOst = S; } return; }
    Z.wch = S.ludzie.filter(o => o.przF === 'wchodzi' || o.przF === 'wsiada' && o.przD < 1.6).length;
    if (Z.zam) { if (Z.wch && Z.dr > .6) { Z.zam = false; return; } Z.dr = Math.max(0, Z.dr - dt / 1.2); if (!Z.dr) { Z.rusza = true; Z.tr = 0; p.celP = null; if (S.bus === p) { S.bus = null; S.tB = losuj(50, 85); } } }
    else {
      if (Z.t > .5) { if (!Z.syk) { Z.syk = 1; this.glos(p, v => dzwiek.syk(v * .8)); } Z.dr = Math.min(1, Z.dr + dt / 1.2); } if (Z.dr >= 1 && Z.wys > 0 && Z.t > Z.nast) { Z.wys = this.wysiada(p, Z) ? Z.wys - 1 : 0; Z.nast = Z.t + 1.3; }
      if (Z.t > 15 || Z.t > 6 && !Z.wys && !S.ludzie.length) { if (!Z.pik) { Z.pik = Z.t; this.glos(p, v => { for (let i = 0; i < 3; i++) setTimeout(() => dzwiek.ton(1180, .12, v * .05, 'square'), i * 210); }); } else if (Z.t > Z.pik + .8 && !Z.wch) { Z.zam = true; this.glos(p, v => dzwiek.syk(v * .6)); } }
    }
    this.drzwi(p, Z.dr);
  },
  zwolnij(p) { const Z = p.prz; if (Z && Z.S.bus === p) Z.S.bus = null; p.prz = null; p.kierB = 0; p.przO = 0; this.drzwi(p, 0); },
  naDrzwi(p, i, b) { const x = (DRZWI_BUSA[i][0] + DRZWI_BUSA[i][1]) / 2, c = Math.cos(p.k), s = Math.sin(p.k); return [p.x + x * c - b * s, p.z + x * s + b * c]; },
  /* ---------- ludzie ---------- */
  niewidac(x, z, d) { const D = Math.hypot(x - gracz.x, z - gracz.z); if (D > d) return true; if (D < 9) return false; const e = kamera.matrixWorld.elements; return -(x - kamera.position.x) * e[8] - (z - kamera.position.z) * e[10] < -2; },
  wolnyCzlowiek(start) { const lz = gra.mod === lodz; return ruch.piesi.find(p => !p.przS && !p.upadek && !p.rez && !p.zebra && !p.ob && !p.rea && (p.jest === false || p.stan === 'idzie' && !p.kolejka) && (lz ? !p.wlasny || p.linia || p.jest === false : !p.wlasny) && (p.jest === false || start || this.niewidac(p.x, p.z, 70))); },
  ustaw(p, x, z, k) { Object.assign(p, { x, z, px: undefined, nx: undefined, ob: null, k, zebra: null, jest: true, strach: 0 }); const q = p.przQ = { x, z, k }; p.o = { os: { at: () => q }, L: 1, u: { pol: -1, chodnik: 1 } }; p.s = 0; p.bok = 0; },
  miejsca(S) { const l = S.wiata ? [[.35, -.05], [-.45, .12], [1.1, .1], [-1.2, -.08], [2.75, -.1], [-2.7, .05]] : [[1.1, .05], [.35, -.1], [-.5, .1], [2.8, 0], [-1.3, -.05]]; return l.filter(([u, z]) => { const q = S.R.p(u, 0, z); return !przeszkodyPrzy(q[0], q[2]).some(e => wypchnij(e, q[0], q[2], .24)); }); },
  dodaj(S, start) {
    const p = this.wolnyCzlowiek(start), m = p && S.m[S.ludzie.length]; if (!m) return false; const r = (n, a) => (LPlos(Math.round(S.x), Math.round(S.z) + S.ludzie.length, n) - .5) * a, q = S.R.p(m[0] + r(1, .22), 0, m[1] + r(2, .2)); this.ustaw(p, q[0], q[2], S.R.k + Math.PI / 2); Object.assign(p, { przS: S, przF: 'czeka', przT: q, przN: Math.random() * 9, stan: 'przystanek', linia: null }); p.wlasny = dt => this.osoba(p, dt); S.ludzie.push(p); return true;
  },
  osoba(p, dt) {
    const S = p.przS; if (!S || p.upadek) { this.pusc(p); return; } const b = S.bus, Z = b && b.prz, otw = Z && !Z.zam && !Z.rusza && Z.dr > .95; let T = p.przT, v = 0;
    if (p.przF === 'czeka' && otw && !Z.wys && Z.t > 2.4 + S.ludzie.indexOf(p) * .55) { p.przF = 'wsiada'; let m = 1e9; DRZWI_BUSA.forEach((d, i) => { const q = this.naDrzwi(b, i, BUS_BOK + .55), D = Math.hypot(q[0] - p.x, q[1] - p.z) + (i === 1 ? -.6 : 0); if (D < m) { m = D; p.przI = i; } }); }
    if (p.przF !== 'czeka' && !otw && !(p.przF === 'wchodzi' && Z && Z.dr > .4)) p.przF = 'czeka'; if (p.przF === 'wsiada') { const q = this.naDrzwi(b, p.przI, BUS_BOK + .5); T = [q[0], 0, q[1]]; } else if (p.przF === 'wchodzi') { const q = this.naDrzwi(b, p.przI, BUS_BOK - .45); T = [q[0], 0, q[1]]; }
    const dx = T[0] - p.x, dz = T[2] - p.z, d = Math.hypot(dx, dz); p.przD = d; let k;
    if (d > .09) { v = Math.min(p.tempo * (p.przF === 'czeka' ? .9 : 1.12), d / Math.max(dt, .001)); /* kto idzie przede mną do tych samych drzwi, ma pierwszeństwo */ if (p.przF === 'wsiada') for (const o of S.ludzie) if (o !== p && o.przF !== 'czeka' && o.przI === p.przI && o.przD + (o.przF === 'wchodzi' ? -9 : 0) < d && Math.hypot(o.x - p.x, o.z - p.z) < .62) v = 0; k = Math.atan2(dz, dx); p.x += dx / d * v * dt; p.z += dz / d * v * dt; }
    else if (p.przF === 'wsiada') p.przF = 'wchodzi'; else if (p.przF === 'wchodzi') { this.wsiadl(p); return; }
    /* czeka: patrzy na jezdnię i co jakiś czas wygląda autobusu */
    if (k === undefined) { const t = p.przN + ruch.t * .11, w = gladko(.15, .5, Math.sin(t * 2.3)) * .95 + Math.sin(t * 5.1) * .1; k = S.R.k + Math.PI / 2 - w; }
    p.k = kat(p.k + kat(k - p.k) * Math.min(1, dt * (v ? 8 : 2.2))); const Q = p.przQ; Q.x = p.x; Q.z = p.z; Q.k = p.k; p.px = p.x; p.pz = p.z; p.v = v; p.faza += v * dt * tempoKrokow(v); ustawCzlowieka(p.i, p.x, S.ch + (p.przF === 'wchodzi' ? .2 * gladko(.95, .55, d) : 0), p.z, p.k, p.faza, v > .1 ? 1 : 0, p.sk);
  },
  wsiadl(p) { const S = p.przS; S.ludzie.splice(S.ludzie.indexOf(p), 1); p.przS = p.przF = null; p.jest = false; p.stan = 'nie'; p.x = gracz.x + 900; p.z = gracz.z + 900; p.v = 0; ukryjCzlowieka(p.i); p.wlasny = null; if (gra.mod === lodz) { p.czasN = losuj(1, 4); p.wlasny = dt => lodz.osoba(p, dt); } },
  /* scenka, tłum albo film bierze sobie człowieka: przystanek i przejście o nim zapominają */
  zajmij(p) { const S = p.przS, i = S ? S.ludzie.indexOf(p) : -1; if (i >= 0) S.ludzie.splice(i, 1); p.przS = p.przF = null; if (p.zebra && p.zebra.osoby) p.zebra.osoby.delete(p); p.zebra = null; p.wlasny = null; return p; },
  /* człowiek wraca do zwykłego chodzenia */
  pusc(p) {
    const S = p.przS; if (S) { const i = S.ludzie.indexOf(p); if (i >= 0) S.ludzie.splice(i, 1); } p.przS = p.przF = null; p.wlasny = null; if (!S || !S.o) return; this.naChodnik(p, S);
  },
  naChodnik(p, S) { const n = S.o.os, zw = S.zw; let s = zw > 0 ? S.s : S.o.L - S.s; const q = n.at(s); s = kl(s + (p.x - q.x) * Math.cos(q.k) + (p.z - q.z) * Math.sin(q.k), 1, S.o.L - 1); const e = n.at(s); Object.assign(p, { o: S.o, s, str: zw, kier: Math.random() < .5 ? 1 : -1, stan: 'idzie', bok: -(p.x - e.x) * Math.sin(e.k) + (p.z - e.z) * Math.cos(e.k), czas: 0, px: undefined, nx: undefined, ob: null }); p.odst(); },
  /* pasażer wychodzi środkowymi drzwiami i idzie w swoją stronę */
  wysiada(b, Z) {
    const S = Z.S, p = this.wolnyCzlowiek(); if (!p) return false; const a = this.naDrzwi(b, 1, BUS_BOK - .4), q = this.naDrzwi(b, 1, BUS_BOK + 1.05); this.ustaw(p, a[0], a[1], b.k + Math.PI / 2); Object.assign(p, { stan: 'przystanek', linia: null, przF: null, przS: null }); Z.wch++; let t = 0;
    p.wlasny = dt => { if (p.upadek) { p.wlasny = null; if (S.o) this.naChodnik(p, S); return; } t += dt; const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), v = Math.min(p.tempo, d / Math.max(dt, .001)); if (d > .06 && t < 4) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.k = Math.atan2(dz, dx); }
      const Q = p.przQ; Q.x = p.px = p.x; Q.z = p.pz = p.z; Q.k = p.k; p.v = v; p.faza += v * dt * tempoKrokow(v); ustawCzlowieka(p.i, p.x, S.ch + .2 * gladko(.9, 1.35, d), p.z, p.k, p.faza, 1, p.sk);
      if (d <= .06 || t >= 4) { p.wlasny = null; if (S.o) this.naChodnik(p, S); else { let m = 26, l = null; for (const o of lodz.linie(p.x, p.z, 25)) { const r = LSrzut(o, p.x, p.z); if (r.odl < m) { m = r.odl; l = [o, r.s]; } } if (l) { p.wlasny = D => lodz.osoba(p, D); lodz.dojdz(p, l[0], l[1], Math.random() < .5 ? 1 : -1); } } } }; return true;
  },
  /* ---------- autobus wysłany na przystanek, poza wzrokiem gracza ---------- */
  wyslij(S) {
    const wolne = (q, t, s, stoi) => this.niewidac(q.x, q.z, stoi ? 125 : 95) && !wspolny.zajete(q.x, q.z, 14) && ![...ruch.auta, ...ruch.goscie, gracz].some(a => Math.hypot(a.x - q.x, a.z - q.z) < 16); let p = null;
    if (S.o) {
      const t = pas(S.o, S.zw), m = S.s - t.s0, stan = (T, s, plan) => { const q = T.at(s); if (!wolne(q)) return null; const c = new Pojazd(T.o, T.zw, s, 'autobus'); if (plan) c.plan = plan; c.v = Math.min(8, T.o.u.limit / 3.6 * .6); ruch.auta.push(c); return c; };
      for (const d of [70, 50, 95]) if (!p && m - d > 7) p = stan(t, m - d); if (!p && wolne(t.at(m), t, m, 1)) { p = new Pojazd(S.o, S.zw, m, 'autobus'); p.v = 0; p.off = p.offC = S.off; p.polozenie(0); ruch.auta.push(p); }
      if (!p) { const K = [[S.s, S.o, S.zw, []]], byl = new Set(); let n = 0; while (K.length && !p && n++ < 40) { K.sort((x, y) => x[0] - y[0]); const [d, o, zw, tr] = K.shift(), id = odcinki.indexOf(o) + '|' + zw; if (byl.has(id)) continue; byl.add(id); if (tr.length) { const T = pas(o, zw); for (const u of [T.L - 16, T.L * .6, T.L * .25]) if (!p && u > 7) { p = stan(T, u); if (p) { p.cele = tr.map(o => ({ o })); p.zaplanuj(); } } if (p) break; }
        const w = wezelPoczatku(o, zw); if (d < 700 && w) for (const r of w.ramiona) if (r.o !== o && wolnoJechac(r.o, -r.zw) && r.o.u.pol >= 3.7 && !r.o.u.zamieszkania && !zakazSkretu(w, r, ramieOd(w, o))) K.push([d + r.o.L, r.o, -r.zw, [o, ...tr]]); } } if (p) indeksuj();
    } else {
      const { e, zw } = S, a = LodS(e, zw) + 3, stan = (f, zf, s, plan, stoi) => { const q = LSjazda(f, zf, s, Lpas(f, 0)); if (!wolne(q, 0, 0, stoi)) return null; const c = lodz.auto(f, zf, s, 0, 'autobus'); if (plan) { c.plan = plan; c.pasC = 0; } return c; }; for (const d of [70, 50, 95]) if (!p && S.s - d > a) p = stan(e, zw, S.s - d); if (!p) { p = stan(e, zw, S.s, null, 1); if (p) { p.v = 0; p.off = S.off; lodz.stawAuto(p, 0); } }
      /* wszystko w pobliżu widać: autobus rusza kilka ulic wcześniej i dojeżdża wyznaczoną trasą */
      if (!p) { const K = [[S.s, e, zw, []]], byl = new Set(); let n = 0; while (K.length && !p && n++ < 60) { K.sort((x, y) => x[0] - y[0]); const [d, f, zf, tr] = K.shift(), id = f.nr + '|' + zf; if (byl.has(id)) continue; byl.add(id); if (tr.length) { const A = LodS(f, zf) + 2, B = LdoS(f, zf) - 14; for (const s of [B, (A + B) / 2, A]) if (!p && B >= A) { p = stan(f, zf, s); if (p) { p.trasaB = tr.slice(); lodz.zaplanuj(p); } } if (p) break; }
        const k = LSjazda(f, zf, 0).k; if (d < 420) for (const [g, zg] of LSpocz(f, zf).st) { if (g === f || g.jedno && zg > 0 || !Ljezdna(g) || g.kl > 5 || g.h || Math.abs(kat(LSjazda(g, -zg, g.L).k - k)) > 1.9) continue; K.push([d + g.L, g, -zg, [[f, zf], ...tr]]); } } }
    } return p;
  },
  /* ---------- krok: wołany w każdym kroku ruchu ---------- */
  krok(dt) {
    if (!gracz || dt <= 0) return; for (const p of ruch.auta) if (p.rodzaj === 'autobus') { if (p.prz && !p.obcy) this.postoj(p, dt); else if (p.obcy) this.cudzy(p, dt); } if ((this.t -= dt) > 0) return; this.t = .5; if (gra.mod === lodz) this.lodzkie(); const X = gracz.x, Z = gracz.z, l = this.lista(), nowa = ruch.t < 1.2 || ruch.t < this.dal; this.dal = ruch.t; let max = Math.floor(ruch.piesi.length * .35), busy = ruch.auta.filter(p => p.rodzaj === 'autobus').length;
    for (const S of this.M.concat(this.L)) if (S.ludzie.length && (!l.includes(S) || gra.crash)) for (const p of S.ludzie.slice()) this.pusc(p);
    for (const S of l) S.d = Math.hypot(S.x - X, S.z - Z); const B = l.filter(S => S.d < 260).sort((a, b) => a.d - b.d); if (gra.crash) return;
    for (const S of l) { if (S.ludzie.length) { for (const p of S.ludzie.slice()) if (p.przS !== S || !ruch.piesi.includes(p)) S.ludzie.splice(S.ludzie.indexOf(p), 1); if (S.d > 210) for (const p of S.ludzie.slice()) { this.wsiadl(p); } } if (S.bus && (!ruch.auta.includes(S.bus) || S.bus.prz && S.bus.prz.S !== S)) S.bus = null; if (S.d > 260) { S.ile = -1; } }
    for (const S of B) {
      if (S.ile < 0) { S.ile = 1 + Math.floor(Math.random() * 4.4); S.m = this.miejsca(S); S.tB = losuj(2, 16); if (pogoda.noc) S.ile = Math.min(2, S.ile); } max -= S.ludzie.length; if (S.d < 190) for (let i = 0; i < 2 && S.ludzie.length < Math.min(S.ile, S.m.length) && max > 0 && !S.bus && (nowa || this.niewidac(S.x, S.z, 75)); i++) { if (!this.dodaj(S, nowa)) break; max--; }
      if ((S.tB -= .5) < 0 && !S.bus) { S.tB = 4; if (ruch.cel > 3 && (busy < 3 || S === B[0] && busy < 5) /* przystanek najbliżej gracza ma pierwszeństwo */ && S.d > 12 && !ruch.auta.some(p => p.rodzaj === 'autobus' && (p.celP === S || this.jedzie(p, S)))) { const p = this.wyslij(S); if (p) { busy++; p.celP = S; S.tB = losuj(60, 95); S.ile = 1 + Math.floor(Math.random() * 4.4); } } }
    }
  },
  /* autobus prowadzony przez innego gracza: drzwi otwierają się, gdy stoi przy przystanku */
  cudzy(p, dt) { const stoi = Math.abs(p.v) < .1 && this.lista().some(S => Math.hypot(S.x - p.x, S.z - p.z) < 7); p.drC = kl((p.drC || 0) + (stoi ? dt : -dt) / 1.2, 0, 1); if (p.drC || p.G.userData.drzwiB) this.drzwi(p, p.drC); },
  koniec() { for (const S of this.M.concat(this.L)) { S.ludzie.length = 0; S.bus = null; S.ile = -1; } for (const p of ruch.piesi) p.przS = p.przF = null; this.t = 0; }
};
