/* ============================================================
   POŚCIG — tylko na autostradzie. Wyścigówka pędzi slalomem między
   autami, z jej okna lecą banknoty, a za nią jedzie policja na
   sygnale, całą szerokością jezdni. Trzeba zjechać na pobocze.
   Kto nie zjedzie, dostaje w tył od radiowozu i wylatuje w powietrze.
   Wszystko liczy się w układzie drogi: s — metry wzdłuż jezdni,
   bok — metry od jej środka w prawo.
   ============================================================ */
'use strict';
BLEDY.poscig = ['Zablokowanie drogi policji na sygnale', 25, 0, 0, 0, 'Słysząc syrenę, od razu zjedź na pobocze i jedź wolno albo stań, aż przejadą wszystkie radiowozy.'];
/* tych błędów nie liczymy, gdy ktoś ustępuje miejsca policji */
const POSCIG_WOLNO = new Set(['pobocze', 'awaryjny', 'lewyPas', 'odstepE', 'odstep', 'hamowanieE', 'kierunekP', 'kierunek', 'kierunekZ', 'chodnik', 'tamowanie', 'lewa', 'wymuszenie']);
const BANKNOTY = { N: 1000, W: .46, H: .22, KOL: [0x9fd8a4, 0x9cc6ee, 0xf0d27c, 0xe9a9a0] };

/* ---------- droga pościgu na ekspresówce ---------- */
const TOR_E = {
  os: true, od: 0, get L() { return EKS.zj[0] - 40; }, pasy: [EKS.prawy, EKS.lewy],
  punkt(s, b) { const q = EKS.os.punkt(s, b); q.y = 0; return q; },
  gracz() { return { s: ekspres.s, bok: ekspres.bok, kd: ekspres.kd }; }, auto: p => (p.s === undefined ? null : { s: p.s, bok: p.bok }),
  /* gr, mn: najdalej na prawo i na lewo jedzie środek radiowozu; pob, lewa: gdzie stają auta, które ustąpiły */
  gr: () => 2.3, mn: () => -2.4, pob: () => 5.25, lewa: () => -5.15,
  /* ile metrów zostało do wiaduktu nad drogą */ sufit: s => Math.min(999, ...EKS.wiadukty.map(w => (w > s - 14 ? Math.max(0, w - 12 - s) : 999)))
};
/* ---------- droga pościgu w Łodzi: jezdnia autostrady i jej dalsze odcinki ---------- */
class TorL {
  constructor(e0) {
    const dobra = f => TorL.auto(f) && !f.rondo, dalej = (e, zw) => { const w = LSkoniec(e, zw), k0 = LSjazda(e, zw, e.L).k; let n = null, m = .3; for (const [f, zf] of zw > 0 ? LSwyj(w, e) : w.st) { if (f === e || !dobra(f) || (zw > 0 ? zf < 0 : zf > 0)) continue; const d = Math.abs(kat(LSjazda(f, zw, 0).k - k0)); if (d < m) { m = d; n = f; } } return n; };
    const l = [e0]; let a = 0, b = e0.L; for (let e = e0, i = 0; i < 6 && b < 9000; i++) { e = dalej(e, 1); if (!e || l.includes(e)) break; l.push(e); b += e.L; } for (let e = e0, i = 0; i < 6 && a > -3000; i++) { e = dalej(e, -1); if (!e || l.includes(e)) break; l.unshift(e); a -= e.L; }
    this.l = []; let s = 0; for (const e of l) { this.l.push({ e, od: s }); s += e.L; } this.L = s - 60; this.m = new Map(this.l.map(q => [q.e, q.od])); this.pasy = [Lpas(e0, 0), Lpas(e0, 1)];
  }
  static auto(e) { return e.jedno && e.dwa && e.kl < 2 && e.lim >= 100 && !e.lacz; }
  odc(s) { let q = this.l[0]; for (const o of this.l) if (o.od <= s) q = o; return q; }
  y(s) { const o = this.odc(s); return LSwys(o.e, kl(s - o.od, 0, o.e.L)); }
  punkt(s, b) { const o = this.odc(s), q = LSjazda(o.e, 1, kl(s - o.od, 0, o.e.L), b); q.y = o.e.h ? LSwys(o.e, kl(s - o.od, 0, o.e.L)) : 0; return q; }
  gracz() { const P = lodz.P, g = gracz; if (P && P.zw > 0 && this.m.has(P.e)) { const s = this.m.get(P.e) + P.s; this.gs = s; return { s, bok: P.bok, kd: P.k }; } const o = this.odc(this.gs || 0), r = LSrzut(o.e, g.x, g.z); return { s: o.od + r.s, bok: r.bok, kd: LSat(o.e, r.s).k, obok: r.odl > 14 }; }
  auto(p) { const t = p.tor; if (!t || t.luk || !this.m.has(t.e)) return null; return { s: this.m.get(t.e) + p.s, bok: Lpas(t.e, t.pas) + (p.off || 0) }; }
  most(s) { return this.y(s) > .25; }
  gr(s) { return this.most(s) ? .9 : 1.5; } mn(s) { return this.most(s) ? -1.2 : -1.9; } pob(s) { return this.most(s) ? 2.95 : 4.75; } lewa(s) { return -this.pob(s); }
  sufit(a) { for (let s = a - 12; s < a + 230; s += 12) { const q = this.punkt(s, 0); for (const f of LSprzy(q.x, q.z, 14)) if (f.h && !this.m.has(f)) { const r = LSrzut(f, q.x, q.z); if (r.odl < f.w + 8 && LSwys(f, r.s) > q.y + 2.5) return Math.max(0, s - 12 - a); } } return 999; }
}

const poscig = {
  l: [], T: null, stan: '', czas: 25, lot: null, zap: { p: [], w: {} }, tMin: 0, ustapil: 0, wolnoDo: -1, ile: 0,
  /* ---------- kiedy ---------- */
  odNowa() { this.czysc(); this.czas = losuj(16, 26); this.wolnoDo = -1; this.ile = 0; },
  przerwa() { return gra.mod === ekspres ? losuj(110, 150) : losuj(170, 240); },
  trwa() { return this.stan === 'jedzie'; },
  moze() { const g = gracz, L = gra.lekcja; return gra.stan === 'jazda' && !L.egzamin && !L.szalona && !g.czolg && !g.heli && !g.pieszo && !g.duch && !g.tonie && !this.lot && !razem.goscie.length && !czolg.goni; },
  /* na jakiej autostradzie jest teraz gracz */
  droga() {
    if (gra.mod === ekspres) return ekspres.faza > 0 && ekspres.faza < 3 && ekspres.s > 1000 && ekspres.s < EKS.wyl[0] - 1500 ? TOR_E : null; if (gra.mod !== lodz) return null; const P = lodz.P; if (!P || P.zw < 0 || !TorL.auto(P.e) || P.odl > P.e.w + 3) return null; if (!this.TL || !this.TL.m.has(P.e)) this.TL = new TorL(P.e); return this.TL;
  },
  /* modele powstają po jednym na sekundę, zanim zacznie się pościg, żeby obraz nie szarpnął */
  model() {
    const Z = this.zap; if (!this.typ) this.typ = losEl(SUPERAUTA).id; if (!Z.w[this.typ]) { const G = Z.w[this.typ] = zrobAuto(this.typ, losEl([0xc9141a, 0xf2b705, 0x7a35c8, 0xf26a1b, 0x14b38a])); this.worek(G); G.visible = false; scena.add(G); return false; } if (Z.p.length < 3) { const G = zrobAuto('octavia', POL_KOL, 'policja'); G.visible = false; scena.add(G); Z.p.push(G); return false; } if (!this.B) { this.banknoty(); return false; } return true;
  },
  /* worek z pieniędzmi wystaje przez otwarte okno od strony pasażera */
  worek(G) {
    const U = G.userData, [a, b, , , h] = U.t.kab, x = lerp(a, b, .5) - .42, P = new Partia(), kol = 0xb39768, z = U.sz / 2 - .16, y = lerp(U.t.pas, h, .42), g = new THREE.SphereGeometry(.25, 14, 10); g.scale(1.1, .86, .92); P.siatka(g, new THREE.Matrix4().makeTranslation(x, y, z), kol); P.siatka(new THREE.CylinderGeometry(.15, .1, .13, 12, 1, true), new THREE.Matrix4().makeRotationX(1.05).setPosition(x, y + .13, z + .2), 0xc9ad7c); P.siatka(new THREE.TorusGeometry(.1, .022, 6, 14), new THREE.Matrix4().makeRotationX(1.05 - Math.PI / 2).setPosition(x, y + .09, z + .15), 0x6b4a2a);
    for (let i = 0; i < 7; i++) P.siatka(new THREE.BoxGeometry(.2, .012, .1), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(losuj(-.6, .9), losuj(0, 3), losuj(-.5, .5))).setPosition(x + rozrzut(.08), y + .17 + i * .008, z + .24 + rozrzut(.04)), BANKNOTY.KOL[i % 4]); const m = new THREE.Mesh(P.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; U.nadwozie.add(m); U.okno = [x, y + .16, z + .3];
  },
  /* niebieskie światła z poświatą, dobrze widoczne z daleka i w lusterku */
  lampy(G) {
    const U = G.userData, y = U.t.kab[4] + .1; if (!this.tPos) { const c = plotno(128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(225,238,255,1)'); q.addColorStop(.14, 'rgba(90,145,255,.95)'); q.addColorStop(.42, 'rgba(30,80,255,.42)'); q.addColorStop(1, 'rgba(20,60,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); this.tPos = new THREE.CanvasTexture(c); }
    U.blask = [-1, 1].map(z => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tPos, depthWrite: false, fog: false, transparent: true })); s.position.set(-.25, y, z * .36); s.scale.setScalar(2.1); G.add(s); return s; }); const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: this.tPos, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .34 })); m.rotation.x = -Math.PI / 2; m.position.y = .05; m.renderOrder = 2; G.add(m); U.blaskZ = m;
  },
  mruga(p) { const U = p.G.userData; if (U.pat) { U.pat.t = ruch.t + p.nr * .37; radiowoz.mrugaj(p.G, true, 0); return; } const f = (ruch.t * 3.1 + p.nr * .37) % 1, a = f < .18 || f > .26 && f < .42, b = f > .5 && f < .68 || f > .76 && f < .92, n = pogoda.noc ? 1.5 : 1; U.kog.visible = a || b; U.blask[0].visible = a; U.blask[1].visible = b; U.blask[0].scale.setScalar(2.1 * n); U.blask[1].scale.setScalar(2.1 * n); U.blaskZ.visible = a || b; U.blaskZ.material.opacity = pogoda.noc ? .7 : .28; },

  /* ---------- przebieg ---------- */
  krok(dt) {
    if (!dt) return; this.lataja(dt); if (this.stan === 'jedzie') { this.jedzie(dt); return; } if (this.stan === 'final') this.meta(dt); if (this.lot || !this.moze()) return; const T = this.droga(); if (!T) return; this.czas -= dt; if (this.czas > 8 || Math.abs(gracz.v) < 6 && this.czas < 1) { if (this.czas < 1) this.czas = 1; return; } if ((this.mT = (this.mT || 0) - dt) < 0) { this.mT = .7; this.gotowe = this.model(); }
    if (this.czas > 0 || !this.gotowe || ruch.auta.some(p => p.bean) || beanRuch.eP) return; if (!this.start(T)) this.czas = 4;
  },
  start(T) {
    const g = T.gracz(), V = Math.max(0, gracz.v), vw = kl(V + 23, 54, 96); if (V > 72 || g.obok || T.L - g.s < 1300) return false; const d0 = kl((vw - V) * 11, 250, 560), s0 = g.s - d0; if (s0 < 130) return false;
    this.meta(0, true); this.T = T; this.stan = 'jedzie'; this.t = 0; this.wynik = ''; this.dop = 1; this.minal = false; this.ile++; for (const p of ruch.auta.slice()) { const q = T.auto(p); if (q && q.s < s0 + 25 && q.s > s0 - 130) usun(p); }
    const auto = (G, typ, s, bok, gap, nr) => { const U = G.userData; wyklep(U); G.visible = true; const p = { G, typ, nr, s, bok, offC: bok, pasC: bok, v: vw, vb: 0, a: 0, gap, dl: U.dl, sz: U.sz, x: 0, z: 0, k: 0, wy: 0, planT: nr * .02, przT: 0, wys: 0 }; this.l.push(p); this.staw(p, 0); return p; }; this.l = []; auto(this.zap.w[this.typ], 'w', s0, T.pasy[1], 0, 0); auto(this.zap.p[0], 'p', s0 - 46, T.pasy[0], 46, 1); auto(this.zap.p[1], 'p', s0 - 54, T.pasy[1], 54, 2); auto(this.zap.p[2], 'p', s0 - 80, 0, 80, 3); this.powT = 1.1; return true;
  },
  /* co widzą kierowcy pościgu: inne auta, siebie nawzajem i gracza */
  przeszkody(ja) { const T = this.T, X = []; for (const p of ruch.auta) { const q = T.auto(p); if (q) X.push({ q: p, s: q.s, b: q.bok, v: p.wrak ? 0 : p.v, vb: p.wrak ? 0 : p.zjV || p.vb || 0, dl: p.dl, sz: p.sz }); } for (const p of this.l) X.push({ q: p, s: p.s, b: p.bok, v: p.v, vb: p.vb, dl: p.dl, sz: p.sz }); X.push({ q: 'ja', s: ja.s, b: ja.bok, v: ja.v, vb: ja.vb || 0, dl: gracz.dl, sz: gracz.sz }); return X; },
  /* czy gracz stoi na drodze radiowozom */
  zawadza(ja) { const T = this.T, h = gracz.sz / 2 + .95; return ja.bok - h < T.gr(ja.s) && ja.bok + h > T.mn(ja.s); },
  nietykalny: () => !!gracz.patrol || mgs.bezkarne() || johnny.bezkarne() || !!gracz.duch || bean.y > 1 || mgs.y > .6 || gracz.czolg || gracz.heli || gracz.pieszo || gracz.skala > 1 || !!sciana.S,
  jedzie(dt) {
    const T = this.T, g = gracz, ja = T.gracz(); this.t += dt; ja.v = ja.obok ? 0 : Math.max(0, g.v * Math.cos((g.kv === undefined ? g.k : g.kv) - (ja.kd === undefined ? g.k : ja.kd))); ja.vb = this.jaB === undefined ? 0 : kl((ja.bok - this.jaB) / dt, -4, 4); this.jaB = ja.bok; this.ja = ja; const X = this.przeszkody(ja), W = this.l[0], zaw = !this.lot && !ja.obok && this.zawadza(ja), wolno = this.nietykalny() || this.lot; let taran = null, m = 1e9; if (zaw && !wolno && this.wynik !== 'trafiony') for (const p of this.l) { if (p.typ !== 'p' || p.s > ja.s - 2 || ja.s - p.s > 95) continue; const o = ja.s - p.s + Math.abs(p.bok - ja.bok) * 3; if (o < m) { m = o; taran = p; } }
    for (const p of this.l) {
      let vC; if (p.typ === 'w') { const za = p.s < ja.s; vC = g.patrol ? za ? kl(ja.v + 14, 46, 62) : 50 : kl(ja.v + (za ? 23 : 25), 54, za ? 100 : 78); /* radiowozowi gracza da się ją dogonić */ if ((p.slT = (p.slT || 0) - dt) < 0) { p.slT = losuj(1.1, 2.4); p.pasC = p.pasC > 0 ? T.pasy[1] : T.pasy[0]; } if (this.lapany) vC = 0; } else { vC = this.lapany ? kl(W.v + (W.s - p.gap * .3 - 3 - p.s) * .5, 0, 80) : kl(W.v + kl((W.s - p.gap - p.s) * .35, -7, 9), 20, 104); if (p === taran) { const od = ja.s - p.s - (p.dl + g.dl) / 2; vC = Math.max(vC, ja.v + 19); /* pod samym wiaduktem nie uderza: jedzie tuż za graczem i czeka na otwarte niebo */ if (od < 30 && ja.v > 8 && T.sufit(ja.s) < 80) vC = ja.v + (od - 4) * .7; } }
      this.jedz(p, dt, X, ja, vC, p === taran); if (!this.lot && !g.pieszo && !g.heli && Math.abs(p.x - g.x) < 9 && Math.abs(p.z - g.z) < 9 && Math.abs(p.wy - (g.wys || 0)) < 2) this.styk(p, taran === p);
    }
    if (this.lapany && W.v < .4 && (this.lapT += dt) > 2.2) { this.zlapana(); return; } this.powiadom(dt, ja, zaw); const ost = Math.min(...this.l.filter(p => p.typ === 'p').map(p => p.s)); if (!this.minal && ost > ja.s + 9) { this.minal = true; this.wolnoDo = gra.czas + 11; if (this.wynik !== 'trafiony' && !wolno) { this.wynik = 'ustapil'; this.ustapil++; if (!gra.cicho) dzwiek.dobrze(); ui.komunikat('Dobrze, policja przejechała bez hamowania. Możesz wrócić na pas.', 'ok', 4200); } } if (!this.minal) this.wolnoDo = gra.czas + 11;
    if (W.s > T.L - 25 || ost > ja.s + 640 || this.t > 90) this.koniec(ja);
  },
  /* jeden krok jazdy: próbuje różnych miejsc na jezdni, raz z pełną prędkością, raz z hamowaniem */
  jedz(p, dt, X, ja, vC, taran) {
    const T = this.T, H = 26, D = .1; if ((p.planT -= dt) <= 0) {
      p.planT = .09; const w = p.typ === 'w', O = X.filter(q => q.q !== p && !(q.q === 'ja' && (taran || this.lot && this.lot.y > 1.4)) && q.s - p.s > -26 && q.s - p.s < 210).map(q => ({ ...q, L: (q.dl + p.dl) / 2 + (q.q === 'ja' ? 1.8 : 1), S: (q.sz + p.sz) / 2 + (q.q === 'ja' ? .3 : .16) })), mn = T.mn(p.s), gr = T.gr(p.s), lo = w ? mn - .5 : mn, hi = w ? Math.max(gr + .9, T.pob(p.s) * .62) : gr + .25, prz = O.filter(q => q.s > p.s && q.s - p.s < 120).map(q => q.v), wolny = Math.max(6, Math.min(vC, ...prz) - 1); let naj = 1e9;
      for (let o = lo; o <= hi + .01; o += .38) for (let h = 0; h < 2; h++) { const cel = h ? wolny : vC; let v = p.v, s = p.s, b = p.bok, vb = p.vb, tc = H, kto = null; for (let i = 1; i <= H && !kto; i++) { v = v < cel ? Math.min(cel, v + 5 * D) : Math.max(cel, v - (h ? 9 : 5) * D); s += v * D; vb += kl(kl((o - b) * 3.2, -5.2, 5.2) - vb, -22 * D, 22 * D); b += vb * D; for (const q of O) if (Math.abs(q.s + q.v * D * i - s) < q.L && Math.abs(kl(q.b + q.vb * D * i, -5.4, 5.5) - b) < q.S + Math.abs(vb) * .045) { tc = i; kto = q; break; } } const C = (H - tc) * 1.6 + h * 2.4 + Math.abs(o - p.offC) * .14 + Math.abs(o - p.pasC) * (w ? .3 : .5); if (C < naj) { naj = C; p.wyb = o; p.zator = kto; p.wolE = h ? wolny : 0; } } p.offC = p.wyb;
    }
    if (taran) p.offC = kl(ja.bok, T.mn(p.s), T.gr(p.s)); if (p.wolE && !taran) vC = Math.min(vC, p.wolE); let a = p.v < vC ? 8 * (1 - (p.v / vC) ** 6) : Math.max(p.wolE ? -10 : -6, (vC - p.v) * 2); const Z = p.zator; if (Z && !taran) { const lid = Math.max(.1, Z.s - p.s - (Z.dl + p.dl) / 2); if (lid > .2) a = Math.min(a, 7 * (1 - ((4 + p.v * .22 + Math.max(0, p.v * (p.v - Z.v) / 16)) / lid) ** 2)); }
    p.a = kl(a, -11, 8); p.v = Math.max(0, p.v + p.a * dt); p.s += p.v * dt; const c = kl((p.offC - p.bok) * 3.2, -5.2, 5.2) * Math.min(1, p.v / 6), v0 = p.vb; p.vb += kl(c - v0, -22 * dt, 22 * dt); p.bok += p.vb * dt; p.prz = lerp(p.prz || 0, kl((p.vb - v0) / dt * .006, -.1, .1), Math.min(1, dt * 9)); this.staw(p, dt, c); if (p.typ === 'w') this.sypie(p, dt, ja);
  },
  staw(p, dt, c) {
    const q = this.T.punkt(p.s, p.bok), U = p.G.userData, w = p.typ === 'w' ? 1.5 : 1.15; p.x = q.x; p.z = q.z; p.wy = q.y || 0; p.k = q.k + (dt ? Math.atan2(p.vb, Math.max(8, p.v)) * w : 0); const y1 = dt ? this.T.punkt(p.s + 1.5, p.bok).y : p.wy; p.G.position.set(p.x, p.wy, p.z); p.G.rotation.set(0, -p.k, Math.atan2(y1 - p.wy, 1.5), 'YXZ'); U.nadwozie.rotation.set(p.prz || 0, 0, kl(p.a * .003, -.03, .03)); for (const k of U.kola) { k.k.rotation.z -= p.v * dt / U.t.kolo; if (k.przod && k.q) k.q.rotation.y = -kl(((c || 0) - p.vb) * .05, -.25, .25); }
    U.lewy.visible = U.prawy.visible = false; U.stop.visible = p.a < -1.5; U.refl.visible = true; if (U.snop) U.snop.visible = pogoda.noc; if (p.typ === 'p') this.mruga(p);
  },

  /* ---------- zderzenie z graczem ---------- */
  styk(p, taran) {
    const g = gracz, n = styk(g, p); if (!n) return; if (taran && p.v > Math.abs(g.v) * .4 + 5) { this.wybij(p); return; } if (this.nietykalny() && (mgs.y > .6 || bean.y > 1 || sciana.S)) return;
    const l = Math.hypot(...n) || 1, nx = n[0] / l, nz = n[1] / l, A = brylaGracza(g), B = { x: p.x, z: p.z, vx: Math.cos(p.k) * p.v, vz: Math.sin(p.k) * p.v, om: 0, m: 1500, I: bezwl(1500, p.dl) }, [px, pz] = punktStyku(g, p); g.x += n[0]; g.z += n[1]; const si = odbij(A, B, px, pz, nx, nz, .15); if (si < .05) return; g.nadaj(A.vx, A.vz, A.om); if (sedzia.kolT > 0 || si < .8) return; sedzia.kolT = .6; dzwiek.stuk(Math.min(1, si / 11)); gra.wstrzas = Math.min(1, si / 9); if (si > 1.4) { iskry(px, .65, pz, nx, nz, si); wgniec(g.G.userData, px, pz, nx, nz, g.x, g.z, g.k, si); wgniec(p.G.userData, px, pz, -nx, -nz, p.x, p.z, p.k, si); g.uszk = (g.uszk || 0) + si * .7; } if (this.stan === 'final') sedzia.blad('kolizja', null, 6);
  },
  /* radiowóz uderza w tył auta: auto wylatuje, koziołkuje i spada na koła kawałek dalej */
  wybij(p) {
    const g = gracz, T = this.T, ja = this.ja || T.gracz(), V = Math.max(0, g.v), sufit = T.sufit(ja.s), nisko = sufit < 72, v = Math.min(62, lerp(V, p.v, .72), nisko ? 99 : (sufit - 24) / 2.9), vy = nisko ? 6.2 : 13.8, [px, pz] = punktStyku(g, p), nx = Math.cos(p.k), nz = Math.sin(p.k), si = 17; this.wynik = 'trafiony'; wgniec(g.G.userData, px, pz, nx, nz, g.x, g.z, g.k, si); wgniec(p.G.userData, px, pz, -nx, -nz, p.x, p.z, p.k, 9); iskry(px, .7, pz, nx * .5, nz * .5, 16); odpadaZAuta(g.G.userData, g, px, pz, nx, nz, si, nx * v * .5, nz * v * .5); peknijSzyba(g.G.userData, rozrzut(.6), true); dzwiek.zgniot(1); dzwiek.stuk(1); gra.wstrzas = 1.2; g.uszk = (g.uszk || 0) + 14; p.v *= .72;
    const kam = gra.kamera; this.lot = { t: 0, T: 2 * vy / 9.81, vy, y: 0, y0: g.wys || 0, s: ja.s, b: ja.bok, bC: kl(ja.bok, T.mn(ja.s) + .5, T.pasy[0]), v, k: kat(g.k - (ja.kd === undefined ? g.k : ja.kd)), r: nisko ? 0 : ja.bok > 0 ? 1 : -1, p: nisko ? 0 : -1, etap: 'lot', kam, kon: 0, max: 0 }; g.kier = 0; g.poslizg = 0; if (kam !== 'za') ustawKamere('za'); this.podwozie(g.G); kamera.userData.lotP = null; crash.zwolnij(1.6); sedzia.blad('poscig', null, 5); for (let i = 0; i < 26; i++) czastka(px + rozrzut(1), (g.wys || 0) + .4, pz + rozrzut(1), nx * 6 + rozrzut(4), losuj(.6, 3), nz * 6 + rozrzut(4), losuj(.8, 1.7), .4, 2.4, K_DYM, .4, -.1, 1.4);
  },
  /* spód auta widać tylko w locie: osie, wydech, tłumik, zbiornik i płyty osłonowe */
  podwozie(G) {
    const U = G.userData; if (U.spodL) { U.spodL.visible = true; return; } const P = new Partia(), L = U.dl, W = U.sz, os = U.t && U.t.os || [-L * .3, L * .3], r = U.t && U.t.kolo || .32, y = .165, pud = (x, h, z, a, b, c, k) => P.siatka(new THREE.BoxGeometry(a, b, c), new THREE.Matrix4().makeTranslation(x, h, z), k), wal = (x, h, z, d, ro, k, wz) => P.siatka(new THREE.CylinderGeometry(ro, ro, d, 12), (wz ? new THREE.Matrix4().makeRotationZ(Math.PI / 2) : new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(x, h, z), k), tyl = Math.min(os[0], os[1]), prz = Math.max(os[0], os[1]);
    pud(0, y + .03, 0, (prz - tyl) - r * 2.2, .03, W * .84, 0x3d4247); pud((tyl - L / 2) / 2 - r * .3, y + .1, 0, -L / 2 - tyl > 0 ? .3 : (tyl + L / 2 - r) * .9, .03, W * .8, 0x33383c); pud((prz + L / 2) / 2 + r * .3, y + .06, 0, (L / 2 - prz - r) * .9, .03, W * .8, 0x33383c); for (const z of [-1, 1]) { pud(0, y, z * W * .3, (prz - tyl) - r * 2, .05, .09, 0x545b61); pud(0, y, z * W * .4, (prz - tyl) - r * 2.1, .06, .05, 0x23272a); }
    for (const x of [tyl, prz]) { wal(x, r, 0, W * .82, .045, 0x7c848b); pud(x, r - .06, 0, .3, .1, W * .5, 0x4a5157); for (const z of [-1, 1]) wal(x + .08, r + .06, z * W * .33, .06, .09, 0x9a5a2a); } wal((tyl + prz) / 2 - .1, y - .02, W * .07, prz - tyl + .5, .032, 0xa9b0b5, true); wal(tyl - .55, y + .04, W * .2, .5, .1, 0x9aa1a6, true); { const a = tyl - .8, b = -L / 2 + .1; if (a - b > .05) wal((a + b) / 2, y + .05, W * .24, a - b, .03, 0xb9bfc4, true); } pud(tyl + .75, y - .01, -W * .12, .62, .1, W * .42, 0x2a2e31); pud(prz - .15, y + .01, 0, .62, .1, .46, 0x8a9197); for (let x = tyl + r + .25; x < prz - r - .1; x += .42) pud(x, y + .008, 0, .05, .03, W * .78, 0x4e555b);
    const m = new THREE.Mesh(P.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x15181b })); U.nadwozie.add(m); U.spodL = m;
  },
  krokLotu(dt) {
    const F = this.lot, g = gracz, T = this.T; if (!T) { this.koniecLotu(); return; } Object.assign(st, { gaz: 0, ham: 0, skret: 0, recz: false, obejrz: 0, wstecz: false }); F.t += dt; F.s = Math.min(T.L, F.s + F.v * dt); F.b += (F.bC - F.b) * Math.min(1, dt * 1.1);
    if (F.etap === 'slizg') { F.v = Math.max(0, F.v - 15 * dt); F.k += F.om * dt; F.om *= Math.exp(-1.9 * dt); if (F.v > 3) { for (const z of [-.7, .7]) if (Math.random() < dt * 40) czastka(g.x + rozrzut(1.2), F.y0 + .15, g.z + z + rozrzut(.4), rozrzut(1.2), losuj(.3, 1), rozrzut(1.2), losuj(.8, 1.6), .4, 2.1, K_DYM, .42, -.1, 1.4); if (Math.random() < dt * 9) iskry(g.x + rozrzut(1), F.y0 + .15, g.z + rozrzut(1), rozrzut(1), rozrzut(1), 3); g.poslizg = .6; } else { g.poslizg = 0; F.kon += dt; } if (F.kon > 1.7) { this.koniecLotu(); return; } }
    else {
      F.vy -= 9.81 * dt; F.y += F.vy * dt; F.v *= Math.exp(-.12 * dt); F.max = Math.max(F.max, F.y); if (F.etap === 'lot' && Math.random() < dt * 30) czastka(g.x, F.y0 + F.y + .6, g.z, rozrzut(1), rozrzut(1), rozrzut(1), losuj(.6, 1.2), .3, 1.6, K_DYM, .3, -.1, 1);
      if (F.y <= 0 && F.vy < 0) { const u = -F.vy, moc = kl(u / 14, .2, 1); F.y = 0; dzwiek.zgniot(moc); gra.wstrzas = Math.max(gra.wstrzas || 0, moc * 1.1); for (let i = 0; i < 30 * moc; i++) { const a = i / 30 / moc * TAU; czastka(g.x + Math.cos(a) * 1.4, F.y0 + .12, g.z + Math.sin(a) * 1.1, Math.cos(a) * 4 + Math.cos(g.k) * F.v * .25, losuj(.3, 1.4), Math.sin(a) * 4 + Math.sin(g.k) * F.v * .25, losuj(.7, 1.5), .4, 2.3, K_KURZ, .34, 0, 1.8); } for (let i = 0; i < 3; i++) iskry(g.x + rozrzut(1.4), F.y0 + .15, g.z + rozrzut(.8), rozrzut(1), rozrzut(1), 9 * moc); if (F.etap === 'lot') { wgniecGora(g.G.userData, .6, .1, 1, .09); F.etap = 'odbicie'; F.vy = kl(u * .27, 1.2, 3.6); F.v *= .72; } else { F.etap = 'slizg'; F.v = Math.min(F.v, 24); F.om = losEl([-1, 1]) * losuj(1.1, 1.9); } }
    }
    /* po wylądowaniu nie wjeżdża w auto, które ma przed sobą */
    if (F.y < 1.5) for (const p of [...ruch.auta.map(p => [T.auto(p), p]), ...this.l.map(p => [p, p])]) if (p[0] && p[0].s > F.s && p[0].s - F.s < 8.5 && Math.abs(p[0].bok - F.b) < 2) F.v = Math.min(F.v, p[1].v || 0);
    const u = F.etap === 'lot' ? kl(F.t / F.T, 0, 1) : 1, e = u, q = T.punkt(F.s, F.b); g.x = q.x; g.z = q.z; g.k = g.kv = q.k + F.k; g.v = F.v; F.y0 = q.y || 0; g.wys = F.y0 + Math.max(0, F.y); g.bokiem = F.r * e * TAU; g.pochyl = F.p * e * TAU + (F.r ? 0 : -.22 * Math.sin(u * Math.PI)) + (F.etap === 'odbicie' ? -.06 : 0); g.przech = g.poch = 0; g.obroty = 900; g.gaz = 0; if (F.etap === 'lot') F.k = kat(F.k * Math.exp(-dt));
    if (gra.mod === ekspres) { ekspres.s = F.s; ekspres.bok = F.b; ekspres.poz = null; }
  },
  koniecLotu() {
    const F = this.lot; this.lot = null; const g = gracz; if (g.G.userData.spodL) g.G.userData.spodL.visible = false; g.bokiem = g.pochyl = 0; g.v = 0; g.poslizg = 0; wyklep(g.G.userData); g.uszk = 0; if (F && F.kam !== 'za') ustawKamere(F.kam); ustawNaPasie(); this.wolnoDo = gra.czas + 6; if (F) ui.komunikat('Radiowóz na sygnale nie miał jak przejechać. Gdy słychać syrenę, zjedź na pobocze.', 'zle', 6000);
  },
  /* ustawienie auta z innego powodu (klawisz R, nowa lekcja) kończy lot bez dodatkowych skutków */
  przerwij() { if (!this.lot) return; const F = this.lot; this.lot = null; if (gracz.G.userData.spodL) gracz.G.userData.spodL.visible = false; gracz.bokiem = gracz.pochyl = 0; wyklep(gracz.G.userData); if (F.kam !== 'za') ustawKamere(F.kam); },
  /* w najwyższym punkcie lotu czas trochę zwalnia */
  tempo() { const F = this.lot; return F && F.etap === 'lot' ? lerp(1, .5, Math.sin(kl(F.t / F.T, 0, 1) * Math.PI)) : 1; },
  /* kamera z boku i z tyłu, która patrzy na lecące auto */
  kamera(dt) {
    const F = this.lot, g = gracz, G = g.G, h = .72, R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(g.bokiem || 0, -g.k, g.pochyl || 0, 'YXZ')).elements; G.position.set(g.x - R[4] * h, (g.wys || 0) + h - R[5] * h, g.z - R[6] * h); const kd = kat(g.k - F.k), c = Math.cos(kd), s = Math.sin(kd), K = kamera.userData, y = (g.wys || 0) - F.y0, st0 = F.b > 0 ? -1 : 1, cel = [-(7.8 + y * .28), 2.2 + y * .34, st0 * (3 + y * .12)]; if (!K.lotP) K.lotP = [-7.6, 3, 0]; for (let i = 0; i < 3; i++) K.lotP[i] = lerp(K.lotP[i], cel[i], Math.min(1, dt * 2.6)); const [a, b, d] = K.lotP; kamera.position.set(g.x + c * a - s * d, F.y0 + b, g.z + s * a + c * d); if (WYS.wl) kamera.position.y = Math.max(kamera.position.y + WYS.d(kamera.position.x, kamera.position.z) * .5, WYS.d(kamera.position.x, kamera.position.z) + 1.2); kamera.up.set(0, 1, 0); kamera.lookAt(g.x + c * 2, (g.wys || 0) + .75, g.z + s * 2); const f = lerp(kamera.fov, 62, Math.min(1, dt * 3)); if (Math.abs(f - kamera.fov) > .02) { kamera.fov = f; kamera.updateProjectionMatrix(); } if (gra.wstrzas > .01) { kamera.position.y += rozrzut(.15) * gra.wstrzas; kamera.position.x += rozrzut(.15) * gra.wstrzas; gra.wstrzas *= Math.exp(-dt * 6); } K.nowa = false; przesunKabine(0);
  },

  /* ---------- pozostali kierowcy robią korytarz ---------- */
  zjazd(s, bok) { if (this.stan !== 'jedzie') return null; const P = this.l, prz = Math.max(P[1].s, P[2].s), tyl = Math.min(P[1].s, P[2].s, P[3].s); if (s < tyl - 14 || s > prz + 150) return null; /* przed wiaduktem trzeba wrócić z trawy na jezdnię, zanim zacznie się ściana */ const m = Math.min(...[0, 20, 40, 60].map(d => this.T.pob(s + d))); return bok > 0 ? m : Math.max(this.T.lewa(s), -m - (this.T === TOR_E ? 9 : 0)); },
  /* w Łodzi: o ile auto ma się odsunąć od środka swojego pasa */
  zjazdL(p) { if (this.stan !== 'jedzie' || p.bean || p.wrak) return null; const q = this.T.auto(p); if (!q) return null; const b0 = Lpas(p.tor.e, p.tor.pas), z = this.zjazd(q.s, b0); if (z === null) return null; const ja = this.ja; if (ja && Math.abs(ja.s - q.s) < 8 && Math.abs(ja.bok - z) < 2 && Math.abs(q.bok - z) > 1) return p.off; for (const o of ruch.auta) { if (o === p || o.wrak) continue; const r = this.T.auto(o); if (r && Math.abs(r.s - q.s) < (o.dl + p.dl) / 2 + 1.5 && Math.abs(r.bok - z) < 1.9 && Math.abs(q.bok - z) > 1) return p.off; } return z - b0; },

  /* ---------- co widzi i słyszy gracz ---------- */
  /* trwa alarm: policja jest za graczem */
  alarm() { return this.stan === 'jedzie' && !this.minal && !this.lot && !gracz.patrol; },
  wolno(kod) { return POSCIG_WOLNO.has(kod) && gra.czas < this.wolnoDo; },
  odl() { const ja = this.ja; return ja ? Math.max(0, ja.s - Math.max(...this.l.filter(p => p.typ === 'p').map(p => p.s))) : 999; },
  powiadom(dt, ja, zaw) { if (gracz.patrol && !this.minal && this.powT > 0 && (this.powT -= dt) <= 0) { dzwiek.powiedz('Uwaga, ucieka wyścigówka. Zatrzymaj ją!'); ui.komunikat(['Wyścigówka ucieka policji!', 'Dogoń ją, namierz i naciśnij 2 albo 3.'], 'ok', 5200); } if (this.minal || this.lot || gracz.patrol) return; this.zaw = zaw; if (this.powT > 0 && (this.powT -= dt) <= 0) dzwiek.powiedz(zaw ? 'Policja na sygnale. Zjedź na pobocze.' : 'Policja na sygnale. Zostań na poboczu.'); if (this.powT <= 0 && zaw && this.odl() < 120 && !this.pilne) { this.pilne = true; dzwiek.powiedz('Zjedź na pobocze!'); } if (!zaw) this.pilne = false; },
  opis() { if (!this.alarm() || gracz.pieszo || gracz.heli) return null; const d = this.odl(), m = d < 25 ? 'policja jest tuż za Tobą' : 'policja za ' + Math.round(d / 10) * 10 + ' m'; return this.zaw ? ['Zjedź na pobocze', m, 'prawo'] : ['Zostań na poboczu', m, 'prosto']; },
  rada(R) { if (!this.alarm()) return null; return this.zaw ? R('stop', 'Policja goni wyścigówkę. Zrób jej miejsce!', 1) : R('ok', 'Dobrze. Zostań tu, aż przejadą wszystkie radiowozy.'); },
  /* najbliższy radiowóz jako źródło syreny; wysokość dźwięku zmienia się, gdy mija gracza */
  syrena(t) { if (this.stan !== 'jedzie' || !this.l.length) return null; const g = gracz; let m = 1e9; for (const p of this.l) if (p.typ === 'p') m = Math.min(m, Math.hypot(p.x - g.x, p.z - g.z)); const d0 = this.dS; this.dS = m; if (d0 !== undefined && t > this.tS) this.dop = lerp(this.dop, kl(340 / (340 + (m - d0) / (t - this.tS)), .82, 1.25), .15); this.tS = t; const f = t * 2.3 % 1; return { v: kl(1 - m / 380, 0, 1) ** 2 * .2, f: (640 + 560 * (f < .5 ? f * 2 : 2 - f * 2)) * this.dop }; },
  silnik() { if (this.stan !== 'jedzie') return [0, 200]; const p = this.l[0], d = Math.hypot(p.x - gracz.x, p.z - gracz.z); return [kl(1 - d / 130, 0, 1) ** 2 * .16, (130 + p.v * 2.1) * (p.s > (this.ja ? this.ja.s : 0) ? .86 : 1.14)]; },
  /* kropki na mapce: wyścigówka na fioletowo, policja na niebiesko */
  naMapce(rys) { wsparcie.naMapce(rys); if (!this.stan) return; for (const p of this.l) rys(p, p.typ === 'w' ? '#a626b8' : (ruch.t * 4 + p.nr) % 1 < .5 ? '#1f5cff' : '#6f9bff'); },

  /* ---------- zakończenie: policja łapie wyścigówkę kilometr dalej ---------- */
  koniec(ja) {
    const T = this.T; this.czas = this.przerwa(); this.jaB = undefined; this.dS = undefined; this.pilne = false; this.typ = null; /* równe miejsce bez wiaduktu nad głową i bez skarpy obok */ const kon = T === TOR_E ? T.L - 700 : T.L - 100, dobre = s => s < kon && T.sufit(s - 30) > 60 && !(T.most && [-25, 0, 25].some(o => T.y(s + o) > .1)); let sF = 0; for (let s = ja.s + losuj(900, 1100), i = 0; i < 12 && !sF; i++, s += 70) if (dobre(s)) sF = s; if (this.lot || ja.obok || !sF) { this.schowaj(); return; }
    this.stan = 'final'; this.sF = sF; const U = [[0, .22, .05], [-9.5, .35, .1], [9.2, -.1, -.28], [-19, .3, 0]]; this.l.forEach((p, i) => { p.s = sF + U[i][0]; p.bok = T.pob(sF) + U[i][1]; p.v = p.vb = p.a = 0; p.prz = 0; this.staw(p, 0); p.G.rotation.y -= U[i][2]; p.k += U[i][2]; }); for (let i = 0; i < 110; i++) { const s = sF + rozrzut(26), b = T.pob(sF) + rozrzut(3.6), q = T.punkt(s, b); this.nota(q.x, q.y + .03, q.z, 0, 0, 0, losuj(60, 80), true); } this.powiedziane = false;
  },
  meta(dt, od) {
    if (this.stan !== 'final') return; const T = this.T, inna = T === TOR_E ? gra.mod !== ekspres : gra.mod !== lodz; if (od || inna) { this.schowaj(); return; } const ja = T.gracz(), d = ja.s - this.sF, g = gracz; for (const p of this.l) { if (p.typ === 'p') this.mruga(p); if (!g.pieszo && !g.heli && !this.lot && Math.abs(p.x - g.x) < 9 && Math.abs(p.z - g.z) < 9) this.styk(p, false); } if (!this.powiedziane && d > -130 && d < 0) { this.powiedziane = true; ui.komunikat('Policja złapała wyścigówkę.', '', 3600); } if (d > 260 || ja.obok) this.schowaj();
  },
  /* gracz w radiowozie zatrzymał wyścigówkę: staje na poboczu, a policja dojeżdża do niej od tyłu */
  lap() { if (this.stan !== 'jedzie' || this.lapany) return; this.lapany = true; this.lapT = 0; },
  zlapana() { this.lapany = false; this.czas = this.przerwa(); this.jaB = this.dS = undefined; this.pilne = false; this.typ = null; this.stan = 'final'; this.sF = this.l[0].s; this.powiedziane = true; this.zlapal = (this.zlapal || 0) + 1; for (let i = 0; i < 90; i++) { const s = this.sF + rozrzut(14), b = this.l[0].bok + rozrzut(3), q = this.T.punkt(s, b); this.nota(q.x, q.y + .03, q.z, 0, 0, 0, losuj(50, 70), true); } if (!gra.cicho) dzwiek.dobrze(); ui.komunikat(['Wyścigówka złapana!', 'Pieniądze wracają do banku. Świetna robota.'], 'ok', 5600); },
  schowaj() { this.lapany = false; for (const p of this.l) p.G.visible = false; this.l = []; this.stan = ''; this.ja = null; this.jaB = undefined; },
  czysc() { this.lot = null; this.schowaj(); this.TL = null; this.wolnoDo = -1; if (this.B) { this.bn.forEach(q => { q.t = 0; }); this.B.count = 0; this.B.visible = false; } },

  /* ============ banknoty ============ */
  banknoty() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fbfaf2'; g.fillRect(0, 0, 256, 128); g.strokeStyle = 'rgba(40,60,50,.55)'; g.lineWidth = 5; g.strokeRect(7, 7, 242, 114); g.lineWidth = 1.2; g.strokeStyle = 'rgba(50,80,70,.35)'; for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 12; x < 244; x += 6) g.lineTo(x, 64 + Math.sin(x * .05 + i * .42) * (10 + i * 1.7)); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.72)'; g.beginPath(); g.arc(186, 64, 41, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,60,50,.7)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#2f463c'; g.beginPath(); g.moveTo(154, 76); g.lineTo(157, 62); g.lineTo(170, 60); g.lineTo(178, 47); g.lineTo(200, 47); g.lineTo(209, 60); g.lineTo(218, 64); g.lineTo(218, 76); g.closePath(); g.fill(); for (const x of [168, 205]) { g.beginPath(); g.arc(x, 77, 7, 0, 7); g.fill(); } g.font = "700 58px 'Barlow Semi Condensed', sans-serif"; g.textBaseline = 'middle'; g.fillText('100', 24, 62); g.font = "700 13px 'Barlow Semi Condensed', sans-serif"; g.fillText('AUTOSZKOŁA 3D', 25, 102);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const G = new THREE.PlaneGeometry(BANKNOTY.W, BANKNOTY.H, 2, 1); G.rotateX(-Math.PI / 2); { const p = G.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .01) p.setY(i, .035); G.computeVertexNormals(); } const B = this.B = new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0x4a4a4a, emissiveMap: t }), BANKNOTY.N); B.frustumCulled = false; B.instanceMatrix.setUsage(THREE.DynamicDrawUsage); B.castShadow = false; this.bn = []; for (let i = 0; i < BANKNOTY.N; i++) { B.setColorAt(i, kolLin(BANKNOTY.KOL[i % 4])); this.bn.push({ t: 0 }); } B.count = 0; B.visible = false; scena.add(B); this.bI = 0;
  },
  nota(x, y, z, vx, vy, vz, t, lezy) { if (!this.B) return; const q = this.bn[this.bI = (this.bI + 1) % BANKNOTY.N]; Object.assign(q, { x, y, z, vx, vy, vz, t, lezy: !!lezy, dno: lezy ? y : (this.l[0] ? this.l[0].wy : 0) + .03 + Math.random() * .02, a: losuj(0, TAU), b: lezy ? rozrzut(.12) : losuj(0, TAU), c: lezy ? rozrzut(.12) : losuj(0, TAU), wa: rozrzut(5), wb: rozrzut(9), wc: rozrzut(9), f: losuj(0, 9), nowe: true }); },
  /* banknoty wylatują z okna strumieniem, a czasem całym plikiem */
  sypie(p, dt, ja) {
    if (Math.abs(p.s - ja.s) > 430) return; p.sypT = (p.sypT || 0) + dt * 46; if ((p.plik = (p.plik || 1) - dt) < 0) { p.plik = losuj(.7, 1.6); p.sypT += 26; } const U = p.G.userData, c = Math.cos(p.k), s = Math.sin(p.k), [ox, oy, oz] = U.okno; while (p.sypT > 1) { p.sypT--; const X = p.x + c * ox - s * oz, Z = p.z + s * ox + c * oz, w = p.v * losuj(.35, .62), o = losuj(1.5, 6); this.nota(X, p.wy + oy, Z, c * w - s * o, losuj(1.4, 5), s * w + c * o, losuj(38, 55)); }
  },
  lataja(dt) {
    const B = this.B; if (!B) return; let n = 0; const g = gracz, A = [...this.l.filter(p => p.v > 6), ...(Math.abs(g.v) > 6 && !g.pieszo && !g.heli && !this.lot ? [g] : [])].map(p => [p, Math.cos(p.k), Math.sin(p.k), Math.abs(p.v)]), M = B.instanceMatrix.array; let zm = false;
    for (let i = 0; i < BANKNOTY.N; i++) {
      const q = this.bn[i]; if (q.t <= 0) { if (q.byl) { M.fill(0, i * 16, i * 16 + 16); q.byl = false; zm = true; } continue; } q.t -= dt; n = i + 1;
      if (q.lezy) { for (const [p, c, s, v] of A) { const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const w = dx * c + dz * s, b = -dx * s + dz * c; if (w > -3.4 && w < 1 && Math.abs(b) < 1.5 && Math.random() < dt * 9) { q.lezy = false; q.vx = c * v * .3 - s * rozrzut(3); q.vz = s * v * .3 + c * rozrzut(3); q.vy = losuj(1.5, 2 + v * .07); q.wa = rozrzut(6); q.wb = rozrzut(9); q.wc = rozrzut(9); break; } } if (q.lezy && !q.nowe && q.t > .5) continue; }
      else { const o = Math.exp(-1.5 * dt), f = ruch.t * 2.6 + q.f; q.vx = q.vx * o + Math.sin(f) * 1.5 * dt; q.vz = q.vz * o + Math.cos(f * 1.2) * 1.5 * dt; q.vy += (-1.25 + Math.sin(f * 2.1) * .7 - q.vy) * Math.min(1, dt * 2.1); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += q.wa * dt; q.b += q.wb * dt; q.c += q.wc * dt; if (q.y < q.dno) { q.y = q.dno; q.lezy = true; q.b = rozrzut(.14); q.c = rozrzut(.14); } }
      const r = q.t < .5 ? Math.max(.01, q.t * 2) : 1; _nE.set(q.b, q.a, q.c, 'YXZ'); _nM.makeRotationFromEuler(_nE).toArray(M, i * 16); if (r < 1) for (let k = 0; k < 11; k++) M[i * 16 + k] *= r; M[i * 16 + 12] = q.x; M[i * 16 + 13] = q.y; M[i * 16 + 14] = q.z; q.nowe = false; q.byl = true; zm = true;
    }
    B.count = n; B.visible = n > 0; if (zm) B.instanceMatrix.needsUpdate = true;
  },
  /* auto pościgu, w którego środku wypadłaby kamera, na tę klatkę znika */
  klatka() { if (!this.l.length) return; const K = kamera.position; for (const p of this.l) p.G.visible = !(K.y < 3 + p.wy + (WYS.wl ? WYS.d(p.x, p.z) : 0) && wProstokacie(p, K.x, K.z, .45)); }
};
const _nE = new THREE.Euler(), _nM = new THREE.Matrix4();
