/* ============================================================
   WSPARCIE — dwa radiowozy, które same jadą po ulicach.
   Po wezwaniu (klawisz 5) wyjeżdżają z tyłu, na sygnale szukają
   drogi do szefa, omijają auta i ludzi, a potem otwierają mu drogę.
   Gdy w celowniku jest auto, gonią je: jeden radiowóz zajeżdża mu
   drogę, drugi staje za nim, a policjant wysiada i robi kontrolę.
   Każdy radiowóz jedzie po własnej ścieżce: S to metry wzdłuż niej,
   b to metry w bok od pasa (plus w prawo).
   ============================================================ */
'use strict';
/* jedna sieć dróg dla każdego świata: następne ulice, punkty pasa, łuki skrzyżowań i miejsce auta */
const DROGI_W = {
  lodz: {
    jedno: o => !!o.jedno, od: (o, zw) => LodS(o, zw), kon: (o, zw) => LdoS(o, zw), nr: (o, zw) => o.nr * 2 + (zw > 0 ? 0 : 1),
    nast: (o, zw) => LSwyj(LSkoniec(o, zw), o).filter(([f]) => Ljezdna(f)),
    pkt(o, zw, s) { const B = Lpas(o, 0), q = LSjazda(o, zw, s, B), w = Math.max(.2, o.w - 1.05); return { x: q.x, z: q.z, k: q.k, y: LSwys(o, zw > 0 ? s : o.L - s), lo: -w - B, hi: Math.max(.1, w - B) }; },
    luk(o, zw, f, zf) { const l = Lluk(o, zw, 0, f, zf, 0); return { L: l.L, at: d => l.at(d) }; },
    gdzie(x, z, k, y, st) { let m = 1e9, o = null; for (const e of LSprzy(x, z, 22)) { if (!Ljezdna(e)) continue; const q = LSrzut(e, x, z); if (q.odl > e.w + 12) continue; const h = Math.abs(LSwys(e, q.s) - (y || 0)); if (h > 2.6) continue; const c = Math.cos(LSat(e, q.s).k - k), w = Math.max(0, q.odl - e.w) * 2 + q.odl * .25 + (1 - Math.abs(c)) * 3 + (e.jedno && c < 0 ? 1.5 : 0) + h * 2 - (st && st.o === e ? .9 : 0); if (w < m) { m = w; const zw = e.jedno || c >= 0 ? 1 : -1; o = { o: e, zw, s: zw > 0 ? q.s : e.L - q.s }; } } return o; },
    gracz: () => { const P = lodz.P; return P && Ljezdna(P.e) ? { o: P.e, zw: P.e.jedno ? 1 : P.zw, s: P.e.jedno && P.zw < 0 ? P.e.L - P.s : P.s } : null; },
    auto(p) { const t = p.tor; if (!t) return null; if (t.luk) return { o: t.do[0], zw: t.do[1], s: LodS(t.do[0], t.do[1]) - (t.L - p.s) }; return { o: t.e, zw: t.zw, s: p.s }; },
    dalej: (o, zw) => zielonaFala.dalejL(o, zw), blisko: (x, z, r) => [...LSprzy(x, z, r)].filter(e => Ljezdna(e) && e.kl < 6 && e.L > 25)
  },
  miasto: {
    jedno: o => !!o.u.jedno, od: (o, zw) => ramieOd(wezelPoczatku(o, zw), o).S, kon: (o, zw) => o.L - ramieOd(wezelKonca(o, zw), o).S, nr: (o, zw) => o.id * 2 + (zw > 0 ? 0 : 1),
    nast: (o, zw) => wezelKonca(o, zw).ramiona.filter(r => r.o !== o && wolnoJechac(r.o, r.zw)).map(r => [r.o, r.zw]),
    pkt(o, zw, s) { let b = o.u.pas; const Z = ZWEZENIE; if (o === Z.o && zw === Z.zw) { const so = zw > 0 ? s : o.L - s, a = zw > 0 ? so - Z.od : Z.do - so, e = zw > 0 ? Z.do - so : so - Z.od; b = lerp(b, -1.55, kl(Math.min(a + 13, e + 13) / 11, 0, 1)); } const q = punktDrogi(o, zw, s, b), w = Math.max(.2, o.u.pol - 1.1); return { x: q.x, z: q.z, k: q.k, y: 0, lo: o.u.jedno ? -w - b : -w - b, hi: Math.max(.1, w - b) }; },
    luk(o, zw, f) { const w = wezelKonca(o, zw), l = lacznik(w, ramieOd(w, o), ramieOd(w, f)); return { L: l.L, at: d => l.at(d) }; },
    gdzie(x, z, k) { const n = najblizszaDroga(x, z, k, 26); if (!n) return null; const zw = n.o.u.jedno || Math.cos(kat(k - n.k)) >= 0 ? 1 : -1; return { o: n.o, zw, s: zw > 0 ? n.s : n.o.L - n.s }; },
    gracz() { const P = ruch.graczPas || pasGracza(); if (!P) { const g = gracz; return this.gdzie(g.x, g.z, g.k); } return wolnoJechac(P.o, P.zw) ? { o: P.o, zw: P.zw, s: P.s } : { o: P.o, zw: 1, s: P.o.L - P.s }; },
    auto(p) { const t = p.tor; if (!t) return null; if (t.we) return { o: t.wy.o, zw: t.wy.zw, s: t.wy.S - (t.L - p.s) }; return { o: t.o, zw: t.zw, s: t.s0 + p.s }; },
    dalej: (o, zw) => zielonaFala.dalejM(o, zw), blisko: (x, z, r) => odcinki.filter(o => { const q = o.os.at(o.L / 2); return o.L > 30 && Math.hypot(q.x - x, q.z - z) < r + o.L / 2; })
  },
  ulice: {
    get o() { const U = ulice.U; if (this.U !== U) { this.U = U; this.O = { L: U.L - 34, id: 0 }; } return this.O; },
    jedno: () => false, od: () => 6, kon: o => o.L, nr: (o, zw) => (zw > 0 ? 0 : 1), nast: () => [], dalej: () => null,
    pkt(o, zw, s) { const U = ulice.U, B = Math.min(1.65, U.pol - 1.2), q = U.os.punkt(kl(zw > 0 ? s : o.L - s, 0, U.L), zw * B), w = Math.max(.2, U.pol - .95); return { x: q.x, z: q.z, k: zw > 0 ? q.k : kat(q.k + Math.PI), y: 0, lo: -w - B, hi: Math.max(.1, w - B) }; },
    luk: () => null, gdzie(x, z, k) { const r = ulice.U.os.rzut(x, z), a = ulice.U.os.punkt(r.s, 0).k, zw = Math.cos(k - a) >= 0 ? 1 : -1; return { o: this.o, zw, s: zw > 0 ? r.s : this.o.L - r.s }; }, gracz() { return this.gdzie(gracz.x, gracz.z, gracz.k); },
    auto(p) { return { o: this.o, zw: p.zwU, s: p.zwU > 0 ? p.s : p.s - (ulice.U.L - this.o.L) }; }, blisko() { return [this.o]; }
  },
  ekspres: {
    o: { id: 0, get L() { return EKS.os.L - 30; } }, jedno: () => true, od: () => 5, kon: o => o.L, nr: () => 0, nast: () => [], dalej: () => null, luk: () => null,
    pkt(o, zw, s) { const q = EKS.os.punkt(s, EKS.prawy); return { x: q.x, z: q.z, k: q.k, y: 0, lo: -2.5 - EKS.prawy, hi: 2.3 - EKS.prawy + .3 }; },
    gdzie(x, z, k, y, st) { const r = EKS.os.rzut(x, z, st ? st.s : undefined); return { o: this.o, zw: 1, s: r.s }; }, gracz() { return { o: this.o, zw: 1, s: ekspres.s }; }, auto(p) { return p.s === undefined ? null : { o: this.o, zw: 1, s: p.s }; }, blisko() { return [this.o]; }
  }
};
/* jak szybko auto może jechać w bok przy prędkości v */
const bokW = v => (v < 3 ? v * .6 : Math.min(4.6, 1.8 + (v - 3) * .33));
const WSP = { MAX: 46, MAX_E: 84, CZAS: 100, DL: 420 };

/* ---------- ścieżka: punkty co dwa metry, z kierunkiem, granicami jezdni i prędkością w zakręcie ---------- */
class SciezkaW {
  constructor(D, lista, s0, przed) {
    this.D = D; this.l = lista; this.p = []; let d = 0; const daj = (q, t) => { const p = this.p, e = p[p.length - 1]; if (e) { const c = Math.hypot(q.x - e.x, q.z - e.z); if (c < .05) return; d += c; } p.push(Object.assign(q, { d }, t)); }; if (przed) for (const q of przed) daj(q, {});
    lista.forEach(([o, zw], i) => {
      const a = i || przed && przed.length ? Math.max(D.od(o, zw), i ? 0 : s0) : s0, n = lista[i + 1], b = Math.max(a + .1, n ? D.kon(o, zw) : Math.max(D.kon(o, zw), a + 1)); for (let s = a; s < b; s += 2) daj(D.pkt(o, zw, s), { o, zw, s }); daj(D.pkt(o, zw, b), { o, zw, s: b }); if (!n) return; const l = D.luk(o, zw, n[0], n[1]); if (!l) return;
      for (let e = 1.3; e < l.L; e += 1.3) { const q = l.at(e); daj({ x: q.x, z: q.z, k: q.k, y: q.y || 0, lo: -2.6, hi: .5 }, { luk: true, no: n[0], nz: n[1] }); }
    });
    const p = this.p; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)], kr = Math.abs(kat(b.k - a.k)) / Math.max(1, b.d - a.d); p[i].v = p[i].wolno || Math.min(99, Math.sqrt((pogoda.rodzaj === 'snieg' ? 2.4 : pogoda.mokro ? 4.6 : 7) / Math.max(kr, .0004))); } this.L = d;
  }
  nr(S) { const p = this.p; let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m].d <= S) a = m; else b = m; } return a; }
  at(S) { const p = this.p, i = this.nr(S), a = p[i], b = p[Math.min(i + 1, p.length - 1)], l = b.d - a.d || 1, t = kl((S - a.d) / l, 0, 1); return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.y, b.y, t), k: kat(a.k + kat(b.k - a.k) * t), lo: lerp(a.lo, b.lo, t), hi: lerp(a.hi, b.hi, t), v: lerp(a.v, b.v, t), a, b, t }; }
  /* gdzie na ścieżce jest punkt (x, z), szukając od S0 do S1 */
  rzut(x, z, S0, S1) { const p = this.p; let m = 1e9, j = -1; for (let i = this.nr(Math.max(0, S0)); i < p.length && p[i].d <= S1; i++) { const d = (p[i].x - x) ** 2 + (p[i].z - z) ** 2; if (d < m) { m = d; j = i; } } if (j < 0) return null; const q = p[j], c = Math.cos(q.k), s = Math.sin(q.k), dx = x - q.x, dz = z - q.z; return { S: q.d + dx * c + dz * s, b: -dx * s + dz * c, k: q.k, y: q.y, odl: Math.sqrt(m) }; }
}

/* najkrótsza droga z miejsca a do miejsca b; na ulicy dwukierunkowej wolno najpierw zawrócić */
function drogaW(D, a, b, maks) {
  const K = [], G = new Map(), cel = D.nr(b.o, b.zw), mija = D.jedno(b.o) ? -1 : D.nr(b.o, -b.zw), daj = (o, zw, g, z, od) => { const n = D.nr(o, zw), e = G.get(n); if (e && e.g <= g) return; const q = { o, zw, g, z, od, n }; G.set(n, q); K.push(q); };
  if (a.o === b.o && a.zw === b.zw && b.s >= a.s - 1) return { l: [[a.o, a.zw]], d: Math.max(0, b.s - a.s), z: false }; const zaw = !D.jedno(a.o) && !a.bezZ; let naj = null; const kon = (q, mi) => { const d = q.g + (mi ? b.o.L - b.s + 30 : b.s); if (!naj || d < naj.d) naj = { d, q, mi }; };
  if (zaw && a.o === b.o && a.zw === b.zw) return { l: [[a.o, -a.zw]], d: a.s - b.s + 34, z: true, mija: true };
  if (zaw && a.o === b.o && a.zw !== b.zw) return b.s >= a.o.L - a.s ? { l: [[a.o, b.zw]], d: 12 + b.s - (a.o.L - a.s), z: true } : { l: [[a.o, a.zw]], d: a.o.L - a.s - b.s + 22, z: false, mija: true };
  for (const [o, zw] of D.nast(a.o, a.zw)) daj(o, zw, a.o.L - a.s, false, null); if (zaw) for (const [o, zw] of D.nast(a.o, -a.zw)) daj(o, zw, a.s + 26, true, null);
  for (let n = 0; K.length && n < 900; n++) { let i = 0; for (let j = 1; j < K.length; j++) if (K[j].g < K[i].g) i = j; const q = K.splice(i, 1)[0]; if (G.get(q.n) !== q || q.g > maks || naj && q.g >= naj.d) continue; if (q.n === cel) { kon(q, false); continue; } if (q.n === mija) kon(q, true); for (const [o, zw] of D.nast(q.o, q.zw)) daj(o, zw, q.g + q.o.L, q.z, q); }
  if (!naj) return null; const l = []; for (let q = naj.q; q; q = q.od) l.unshift([q.o, q.zw]); l.unshift([a.o, naj.q.z ? -a.zw : a.zw]); return { l, d: naj.d, z: naj.q.z, mija: naj.mi };
}

/* ---------- jeden radiowóz z kierowcą ---------- */
class RadiowozW {
  constructor(GR, nr) { const G = zrobAuto('octavia', POL_KOL, 'policja'), U = G.userData; G.visible = false; scena.add(G); Object.assign(this, { GR, nr, G, dl: U.dl, sz: U.sz, moje: true, zostaje: true, wsp: true, rej: 'wsparcie', ma: false, v: 0, vb: 0, b: 0, a: 0, S: 0, x: 0, z: 0, k: 0, kv: 0, wy: 0, kat: 0, obr: 0, off: 0, planT: 0, drT: 0, stT: 0, wyb: 0 }); }
  /* stawia radiowóz na drodze w miejscu m i od razu rusza */
  postaw(m, v) { this.ma = true; this.G.visible = true; wyklep(this.G.userData); Object.assign(this, { v, vb: 0, b: 0, a: 0, S: 0, T: null, zaw: false, obr: 0, kat: 0, off: 0, planT: 0, stT: 0, prz: 0, zgub: 0, aP: 0, zyje: 0, dalT: 0, zator: null, od: null, klucz: '', sE: undefined, sU: undefined }); const D = this.GR.D; this.T = new SciezkaW(D, [[m.o, m.zw]], m.s); this.drT = 0; this.ustaw(0); }
  zdejmij() { this.ma = false; this.G.visible = false; this.T = null; this.v = 0; }
  /* gdzie jestem na sieci dróg; na łuku skrzyżowania zapamiętuje jego resztę */
  tu() { const q = this.T.at(this.S), p = this.T.p; let i = this.T.nr(this.S); if (p[i].o && !(p[i + 1] && p[i + 1].luk && q.t > .5)) { const a = p[i], n = p[i + 1]; return { o: a.o, zw: a.zw, s: a.s + (n && n.o === a.o && n.zw === a.zw ? (n.s - a.s) * q.t : 0), pref: null }; } const pref = [Object.assign({}, { x: q.x, z: q.z, y: q.y, k: q.k, lo: q.lo, hi: q.hi, luk: true, no: p[i].no, nz: p[i].nz, wolno: p[i].wolno })]; for (i++; i < p.length && !p[i].o; i++) pref.push(Object.assign({}, p[i])); const e = p[Math.min(i, p.length - 1)]; return { o: e.o || p[p.length - 1].no, zw: e.o ? e.zw : p[p.length - 1].nz, s: e.o ? e.s : 0, pref, bezZ: true }; }
  /* wybiera drogę: jadę przed szefem jego trasą albo szukam drogi do niego */
  droga(C) {
    const GR0 = this.GR, D = GR0.D, t = this.tu(), F = this.GR.dalsze(C.m), j = F.l.findIndex(([o, zw], i) => o === t.o && zw === t.zw && (i > 0 || t.s >= C.m.s - .5)); let l, d, zaw = false;
    /* ścigane auto albo szef stoi daleko za mną: nie ma na co czekać, trzeba zawrócić */ const wroc = j >= 0 && !D.jedno(t.o) && (GR0.cel ? C.v < 2.5 && F.d[j] + t.s > 32 : GR0.szT > 5 && F.d[j] + t.s > 58);
    if (j >= 0 && !wroc) { l = F.l.slice(j); d = -(F.d[j] + t.s); } else { const r = drogaW(D, t, C.m, 900); if (!r) { this.zgub += .4; return; } const o = r.l[r.l.length - 1]; l = [...r.l, ...(r.mija ? GR0.dalsze({ o: o[0], zw: o[1], s: 0 }) : F).l.slice(1)]; d = r.d; zaw = r.z; } this.zgub = 0;
    if (zaw) { if (this.v > 5.5) { this.czekaZ = true; this.od = d; return; } this.czekaZ = false; this.od = d; if (this.zawroc(D, t, l)) return; /* za ciasno: jedzie dalej i zawróci za chwilę */ l = GR0.dalsze(t).l; } this.czekaZ = false; const kl0 = l.map(([o, zw]) => D.nr(o, zw)).join(); if (kl0 !== this.klucz || !this.T || this.T.L - this.S < 60) { this.T = new SciezkaW(D, l, t.s, t.pref); this.S = 0; this.klucz = kl0; this.planT = 0; }
    /* odległość do szefa wprost ze ścieżki, gdy jest przede mną */ if (j < 0) { const q = this.T.p.find(e => e.o === C.m.o && e.zw === C.m.zw && e.s >= C.m.s); if (q) d = q.d - this.S; } this.od = d;
  }
  /* zawracanie na sygnale: ciasny łuk przez drugi pas */
  zawroc(D, t, l) {
    const [o, zw] = l[0], s = Math.min(o.L - t.s + 1.5, D.kon(o, zw) - .5), B = D.pkt(o, zw, s), k0 = this.k, d = Math.hypot(B.x - this.x, B.z - this.z), m = Math.max(6.5, d * 1.3), P = [], x1 = this.x + Math.cos(k0) * m, z1 = this.z + Math.sin(k0) * m, x2 = B.x - Math.cos(B.k) * m, z2 = B.z - Math.sin(B.k) * m; for (let i = 0; i <= 18; i++) { const u = i / 18, w = 1 - u, a = w ** 3, b = 3 * w * w * u, c = 3 * w * u * u, e = u ** 3; P.push({ x: a * this.x + b * x1 + c * x2 + e * B.x, z: a * this.z + b * z1 + c * z2 + e * B.z, y: lerp(this.wy, B.y, u), lo: -.3, hi: .3, luk: true, no: o, nz: zw, wolno: 5 }); }
    if (ruch.auta.some(p => !p.vr && Math.abs(p.x - this.x) < 25 && P.some((e, i) => i > 1 && wProstokacie(p, e.x, e.z, 1.05)))) return false; P.forEach((p, i) => { const n = P[Math.min(18, i + 1)], q = P[Math.max(0, i - 1)]; p.k = i ? i < 18 ? Math.atan2(n.z - q.z, n.x - q.x) : B.k : k0; }); this.T = new SciezkaW(D, l, s, P); this.S = 0; this.b = 0; this.vb = 0; this.klucz = 'z' + l.map(([a, c]) => D.nr(a, c)).join(); this.planT = 0; if (Math.hypot(this.x - gracz.x, this.z - gracz.z) < 70) dzwiek.pisnij(.5); return true;
  }
  /* najdalej w lewo i w prawo, gdzie nie stoi słup, płot ani zaparkowane auto */
  granice(e) {
    if (e.gr) return e.gr; const c = Math.cos(e.k), s = Math.sin(e.k), w = b => { const x = e.x - s * b, z = e.z + c * b; return !przeszkodyPrzy(x, z).some(q => !q.krzak && !q.znak && Math.abs(q.x || 0) < 5e4 && (e.y < 1 || q.most) && wypchnij(q, x, z, .92)); }; if (gra.mod === ekspres || !w(0) && !w(-.5)) return (e.gr = [e.lo, e.hi]); let lo = 0, hi = 0; for (; lo > e.lo + .01; lo -= .45) if (!w(Math.max(e.lo, lo - .45))) break; for (; hi < e.hi - .01; hi += .45) if (!w(Math.min(e.hi, hi + .45))) break; return (e.gr = [Math.max(e.lo, lo), Math.min(e.hi, hi)]);
  }
  /* wszystko, co jest w pobliżu ścieżki: auta, ludzie, tramwaje, drugi radiowóz i szef */
  przeszkody() {
    const O = [], T = this.T, R = 30 + this.v * 3.2, daj = (q, dl, sz, zap, zb) => { if (Math.abs(q.x - this.x) > R || Math.abs(q.z - this.z) > R || Math.abs((q.wy === undefined ? q.wys || 0 : q.wy) - this.wy) > 2.6) return; const r = T.rzut(q.x, q.z, this.S - 14, this.S + R); if (!r || r.odl > 9) return; const dk = kat((q.kv === undefined ? q.k : q.kv) - r.k), kk = kat(q.k - r.k), c = Math.abs(Math.cos(kk)), s = Math.abs(Math.sin(kk)), v = q.wrak ? 0 : q.v || 0; O.push({ q, S: r.S, b: r.b, v: v * Math.cos(dk), vb: v * Math.sin(dk), L: (dl * c + sz * s + this.dl) / 2 + zap, W: (dl * s + sz * c + this.sz) / 2 + (zb || .22), zap, zb: zb || .22 }); };
    for (const p of ruch.auta) if (!p.vr && !(p.yF > 1.5)) daj(p, p.dl, p.sz, .9); for (const q of ruch.goscie) if (q !== this) daj(q, q.dl, q.sz, q.wsp ? 1.6 : 1.2); const g = gracz; if (!g.duch && !g.heli && !g.pieszo) daj(g, g.dl, g.sz, 2.2, .4); else if (g.pieszo) daj({ x: g.x, z: g.z, k: g.k, v: 0, wys: g.wys }, .6, .6, 1.6, .6);
    for (const t of ruch.tramy) for (const c of t.czl) daj(c.v === undefined ? { x: c.x, z: c.z, k: c.k, v: t.v || 0, wy: c.wy } : c, c.dl, c.sz, 1.6, .3); for (const p of ruch.piesi) if (p.jest && p.x !== undefined && Math.abs(p.x - this.x) < R && Math.abs(p.z - this.z) < R) { const n = O.length; daj({ x: p.x, z: p.z, k: p.k || 0, v: p.upadek ? 0 : p.v || 0, wy: this.wy }, .7, .7, 1.8, .5); /* kto spokojnie idzie chodnikiem, ten nie przeszkadza */ if (O.length > n && p.stan !== 'przechodzi' && !p.upadek) { const o = O[n], g = T.at(o.S); if (o.b < g.lo - 1.2 || o.b > g.hi + 1.2) O.pop(); } } if (this.GR.ludz) for (const o of this.GR.ludz) if (o.jest) daj({ x: o.x, z: o.z, k: o.k, v: 0, wy: this.wy }, .6, .6, 1, .35); return O;
  }
  /* co dziesiąta sekundy próbuje różnych torów jazdy i wybiera najlepszy */
  planuj(vC, bC, e, vM) {
    const cel0 = this.GR.cel, O = this.O = this.przeszkody(), T = this.T, H = 24, Dt = .1, v0 = this.v, eS = this.S + (e < 0 && vC > vM + 1 ? 6 : e), wB = e < 14 ? 1.1 : .3, g0 = this.granice(T.at(this.S).a), G = []; let sW = this.S, vW = v0; for (let i = 1; i <= H; i++) { vW = vW < vC ? Math.min(vC, vW + 5 * Dt) : Math.max(vC, vW - 6 * Dt); vW = Math.min(vW, vM + Math.sqrt(7 * Math.max(0, eS + vM * Dt * i - sW))); sW += vW * Dt; G.push(this.granice(T.at(this.S + (v0 + vC) / 2 * Dt * i).b)); }
    const K = []; for (let o = g0[0]; o <= g0[1] + .01; o += .42) K.push(o); for (const r of [G[7], G[15]]) K.push(r[0]); K.push(kl(bC, g0[0], g0[1]), kl(this.b, g0[0], g0[1])); let naj = 1e9;
    for (const o of K) {
      let v = v0, s = this.S, b = this.b, vb = this.vb, tc = H, poza = 0, bl = 0, a1 = 0, kto = null; for (let i = 1; i <= H; i++) {
        let cel = Math.min(vC, vM + Math.sqrt(7 * Math.max(0, eS + vM * Dt * i - s))); const r = G[i - 1], c = kl(o, r[0], r[1]), t = Dt * i; let ham = 6;
        for (const q of O) { const qs = q.S + q.v * t - s; if (qs < -q.L || qs > 60) continue; const db = Math.abs(q.b + q.vb * t - b), W = q.W + Math.abs(vb) * .05; if (qs > q.L * .5 && Math.min(db, Math.abs(q.b + q.vb * t - lerp(b, c, .6))) < W + .12) { let lim = Math.max(0, q.v) * .97 + Math.sqrt(9 * Math.max(0, qs - q.L - (q.v > 1 ? .5 + q.v * .22 : q.q === cel0 ? 2.1 : 3.3))), wolno = qs - q.L + q.zap, qb = q.b + q.vb * t; /* wymija stojące auto powoli, ale tylko gdy zdąży się przed nim zmieścić w bok */ if (lim < 1.9 && Math.abs(c - b) > .3 && Math.abs(qb - c) > W - .15 && (qb - c) * (qb - b) > 0 && W - .15 - Math.abs(qb - b) < (wolno - .45) * .6) lim = 1.9; if (lim < cel) { cel = lim; ham = 10; if (i < 4) kto = q; } } if (db < W && Math.abs(qs) < q.L) { bl += Math.min(1, (W - db) / q.zb) * (Math.abs(qs) < q.L - q.zap ? .35 : .03); if (tc === H && db < q.W - q.zb && Math.abs(qs) < q.L - q.zap * .7) tc = i; } }
        v = v < cel ? Math.min(cel, v + 5 * Dt) : Math.max(cel, v - ham * Dt); if (i === 3) a1 = (v - v0) / .3; s += v * Dt; const mv = bokW(v); vb += kl(kl((c - b) * 3, -mv, mv) - vb, -20 * Dt, 20 * Dt); b += vb * Dt; if (b < r[0] - .35 || b > r[1] + .35) poza++;
      }
      const C = (tc < H ? 5 : 0) + (H - tc) * 1.4 + bl + (sW - s) * .55 + poza * .5 + Math.abs(o - this.off) * .16 + Math.abs(o - bC) * wB; if (C < naj) { naj = C; this.wyb = o; this.aP = a1; this.zator = kto; }
    } this.off = this.wyb;
  }
  krok(dt, C) {
    if (this.stukT > 0) this.stukT -= dt; this.zyje += dt; /* został daleko w tyle, a gracz go nie widzi: podjedzie bliższą ulicą */ this.dalT = this.od > (gra.mod === ekspres ? 260 : 125) ? (this.dalT || 0) + dt : 0; const GR = this.GR, T0 = this.T; if (!T0) return; if (this.od !== null) this.od += (C.v - this.v) * dt; if ((this.drT -= dt) <= 0) { this.drT = .3 + this.nr * .04; if (C.m && !this.kontrola() && GR.stan !== 'odjazd') this.droga(C); } const T = this.T, q = T.at(this.S);
    /* najpierw plan: gdzie mam być względem szefa albo ściganego auta */
    let vC, bC = 0; const M = GR.miejsce(this, C), e = this.od === null ? 60 : this.od + M.D, mx = gra.mod === ekspres || q.a.o && q.a.o.lim >= 90 ? WSP.MAX_E : WSP.MAX; vC = C.v + (e > 0 ? Math.min(M.zap || 24, Math.sqrt(2 * 3.2 * e) * .9, e * .8) : Math.max(-C.v, e * .5)); if (e > 0 && C.v < .5 && e < 1) vC = 0; if (GR.stan === 'odjazd') vC = 16; vC = kl(vC, 0, mx); bC = M.b; if (this.czekaZ) vC = Math.min(vC, 4.5); /* stoi na cudzym pasie: podjeżdża kawałek i wraca na swój */ if (e < 0 && e > -45 && C.v < 1 && !this.GR.cel && Math.abs(this.b - bC) > .7) vC = Math.max(vC, 2.6); if (this.kontrola()) vC = 0;
    /* zwalnia przed zakrętem i przed końcem ścieżki */ const zak = !this.wid && e > 50 && T.p[0].wolno === undefined ? 1.5 : 1; let vz = T.at(this.S).v * zak; for (let d = 4; d < 8 + this.v * this.v / 9; d += 4) { const p = T.at(this.S + d); vz = Math.min(vz, Math.sqrt((p.v * zak) ** 2 + 2 * 5 * d)); } vz = Math.min(vz, Math.sqrt(2 * 5 * Math.max(0, T.L - this.S - 3))); vC = Math.min(vC, vz); for (const z of GR.D === DROGI_W.miasto ? PRZEJAZDY : []) if (z.zamkniety) { const i = T.p.find(p => p.o === z.o && p.d > this.S - 2 && Math.abs(p.s - (p.zw > 0 ? z.s : z.o.L - z.s)) < 1.5); if (i) { const d = i.d - 8 - this.S; if (d > -3) vC = Math.min(vC, Math.sqrt(8 * Math.max(0, d))); } }
    if ((this.planT -= dt) <= 0) { this.planT = .1; this.planuj(vC, bC, e, C.v); } let a = this.v < vC ? Math.min(7.5, 1.5 + (vC - this.v) * 2.2) * (1 - (this.v / (mx + 8)) ** 4) : Math.max(this.v - vC > 6 ? -10 : -7, (vC - this.v) * 2.4); if (this.zator) a = Math.min(a, this.aP);
    a = kl(a, -11, 8); this.a += (a - this.a) * Math.min(1, dt * 14); this.v = Math.max(0, this.v + this.a * dt); if (this.v < .12 && vC < .15) this.v = 0; this.S = Math.min(T.L, this.S + this.v * dt); const r = this.granice(q.a); let cb = kl(this.off, r[0], r[1]);
    /* nie zjeżdża na auto, które jest właśnie obok */ for (const o of this.O || []) { if (Math.abs(o.S + o.v * (.1 - this.planT) - this.S) > o.L - o.zap * .4) continue; const w = o.W - o.zb + .12, d = this.b - o.b; if (Math.abs(d) < w * .55) continue; cb = d < 0 ? Math.min(cb, o.b - w) : Math.max(cb, o.b + w); }
    const mv = bokW(this.v), c = kl((cb - this.b) * 3, -mv, mv), v0 = this.vb; this.vb = this.v < .05 ? 0 : v0 + kl(c - v0, -20 * dt, 20 * dt); this.b += this.vb * dt; this.prz = lerp(this.prz || 0, kl((this.vb - v0) / Math.max(dt, .001) * .006, -.08, .08), Math.min(1, dt * 9));
    /* stoi, choć powinien jechać: po dłuższej chwili szuka innej drogi */ this.stT = this.v < .3 && e > 14 && !this.kontrola() && GR.stan !== 'odjazd' ? this.stT + dt : 0; this.kat += ((this.v < 2.5 ? M.kat || 0 : 0) - this.kat) * Math.min(1, dt * 2.2) * (this.v > .3 || M.kat === 0 ? 1 : 0); this.ustaw(dt);
  }
  /* uderzony przez gracza: odskakuje i jedzie dalej */
  odbij(vx, vz) { const c = Math.cos(this.kv), s = Math.sin(this.kv); this.v = kl(vx * c + vz * s, 0, this.v + 6); this.vb = kl(vz * c - vx * s, -3.5, 3.5); this.off = this.b + this.vb * .4; this.planT = .25; }
  kontrola() { const L = this.GR.ludz; return !!L && L.some(o => o.auto === this && o.jest); }
  ustaw(dt) {
    const q = this.T.at(this.S), c = Math.cos(q.k), s = Math.sin(q.k), U = this.G.userData, k0 = this.k; this.x = q.x - s * this.b; this.z = q.z + c * this.b; const h = gra.mod === lodz ? q.y : 0; this.wy = h; this.k = kat(q.k + (dt ? Math.atan2(this.vb, Math.max(2.2, this.v)) : 0) + this.kat); this.kv = q.k; const y1 = gra.mod === lodz ? this.T.at(this.S + 1.5).y : h, om = dt ? kat(this.k - k0) / dt : 0; this.obr += (kl(Math.atan(om * 2.7 / Math.max(3, this.v)), -.55, .55) - this.obr) * Math.min(1, dt * 8); this.G.position.set(this.x, h, this.z); this.G.rotation.set(0, -this.k, Math.atan2(y1 - h, 1.5), 'YXZ'); U.nadwozie.rotation.set((this.prz || 0) + kl(om * this.v * .003, -.035, .035), 0, kl(this.a * .0035, -.035, .03)); this.hamuje = this.a < -1 || this.v < .1; if (gra.mod === ekspres) { this.s = q.a.s + (q.b.s - q.a.s) * q.t; this.bok = EKS.prawy + this.b; }
    for (const w of U.kola) { w.k.rotation.z -= this.v * dt / U.t.kolo; if (w.przod) w.q.rotation.y = -this.obr; } U.lewy.visible = U.prawy.visible = false; U.stop.visible = this.hamuje; U.refl.visible = true; if (U.snop) U.snop.visible = pogoda.noc;
  }
}

/* ---------- policjant, który wysiada na kontrolę ---------- */
class FunkcjonariuszW {
  constructor(auto, rola) { this.o = policja.czlowiek(rola ? undefined : 'm'); this.auto = auto; this.rola = rola; this.jest = false; this.f = 0; this.m = 0; this.x = this.z = this.k = 0; }
  /* punkt przy aucie q: x do przodu, z w prawo */
  static przy(q, x, z) { const c = Math.cos(q.k), s = Math.sin(q.k); return [q.x + c * x - s * z, q.z + s * x + c * z]; }
  wysiadz() { const [x, z] = FunkcjonariuszW.przy(this.auto, .30, -1.22); Object.assign(this, { jest: true, x, z, k: this.auto.k - Math.PI / 2, t: 0, etap: 'wysiada', p: 0 }); rowerzysci.add(this.o); this.stuk(); }
  wsiadz() { this.jest = false; this.o.m.visible = false; rowerzysci.delete(this.o); this.stuk(); }
  stuk() { const d = Math.hypot(this.x - gracz.x, this.z - gracz.z); if (d < 60) dzwiek.stuk(.35 * (1 - d / 60)); }
  krok(dt, V) {
    if (!this.jest) return; this.t += dt; let cel = null, patrz = null, v = 0; const F = FunkcjonariuszW, A = this.auto; if (this.etap === 'wysiada') { if (this.t > .7) { this.etap = 'idzie'; this.t = 0; } } else if (this.etap === 'idzie') { cel = this.rola ? F.przy(A, -A.dl / 2 - .9, -.5) : F.przy(V, .25, -V.sz / 2 - .62); if (!this.rola && this.p === 0) { const e = F.przy(A, A.dl / 2 + .3, -1.5); if (Math.hypot(e[0] - this.x, e[1] - this.z) < .5) this.p = 1; else cel = e; } } else if (this.etap === 'stoi') patrz = V; else { cel = F.przy(A, .30, -1.25); if (!this.rola && this.p === 1) { const e = F.przy(A, A.dl / 2 + .3, -1.5); if (Math.hypot(e[0] - this.x, e[1] - this.z) < .5) this.p = 2; else cel = e; } }
    if (cel) { const dx = cel[0] - this.x, dz = cel[1] - this.z, d = Math.hypot(dx, dz); if (d < .22) { if (this.etap === 'idzie') { this.etap = 'stoi'; this.t = 0; } else { this.wsiadz(); return; } } else { v = Math.min(1.75, d * 3 + .3); this.k = kat(this.k + kat(Math.atan2(dz, dx) - this.k) * Math.min(1, dt * 8)); this.x += dx / d * v * dt; this.z += dz / d * v * dt; } } if (patrz) this.k = kat(this.k + kat(Math.atan2(patrz.z - this.z, patrz.x - this.x) - this.k) * Math.min(1, dt * 5));
    this.m += kl((v > .2 ? 1 : 0) - this.m, -dt * 4, dt * 4); this.f += v * dt * tempoKrokow(v || 1); const P = this.o, m = this.m * this.m * (3 - 2 * this.m), q = P.poza; if (m > .001) pozaChodu(P, this.f / P.p.wys, _pz1); pozaStania(P, _pz2); for (let n = 0; n < PZ.N; n++) q[n] = _pz2[n] + (_pz1[n] - _pz2[n]) * m;
    /* przy oknie kierowcy nachyla się i pisze w notesie */ if (this.etap === 'stoi') { const g = gladko(.1, .7, this.t), w = Math.sin(this.t * 9) * .05; if (!this.rola) { const u = { 5: -.10, 8: -.12, 11: -.16, 14: -.22, 15: .55, 16: .10, 17: -.55, 18: 1.35, 20: .50 + w, 21: .05, 22: -.65, 23: 1.45 + w }; for (const n in u) q[n] += (u[n] - q[n]) * g; } else { const u = { 15: .30, 16: .42, 17: -.9, 18: 1.5, 20: .30, 21: .42, 22: -.9, 23: 1.5 }; for (const n in u) q[n] += (u[n] - q[n]) * g; } }
    const d = P.kosci(q, 0); P.wyslij(-d); const s = P.p.wys; _mb.makeRotationY(-this.k); _mb.scale(_psk.set(s, s, s)); _mb.setPosition(this.x, terenPod(this.x, this.z) + (A.wy > .3 ? A.wy : 0), this.z); P.miejsce(_mb);
  }
}

/* ---------- grupa: dwa radiowozy jednego szefa ---------- */
class GrupaW {
  constructor(szef) { this.szef = szef; this.l = [0, 1].map(i => new RadiowozW(this, i)); this.stan = ''; this.cel = null; this.ludz = null; this.t = 0; this.D = null; }
  get gdzie() { return !gra.mod ? DROGI_W.miasto : gra.mod === lodz ? DROGI_W.lodz : gra.mod === ulice ? DROGI_W.ulice : gra.mod === ekspres ? DROGI_W.ekspres : null; }
  moj() { return this.szef === gracz; }
  /* szef: gracz, jego auto zostawione na ulicy albo radiowóz innego gracza */
  poza() { const q = this.moj() ? gracz.pieszo && pieszo.A || gracz : this.szef; return { x: q.x, z: q.z, k: q.k, v: q.v || 0, y: q.wys === undefined ? q.G ? q.G.position.y : 0 : q.wys }; }
  miejsceNaDrodze(q, auto) { const D = this.D; let m = null; if (auto && ruch.auta.includes(auto)) m = auto.wrak ? D.gdzie(auto.x, auto.z, auto.k, auto.wy, this.mC) : D.auto(auto); else if (q === 'ja' && !gracz.pieszo) m = D.gracz(); else { const e = q === 'ja' ? this.poza() : q; m = D.gdzie(e.x, e.z, e.k, e.y === undefined ? e.wy : e.y, this.mS); } if (m) m = { o: m.o, zw: m.zw, s: kl(m.s, 0, m.o.L) }; if (auto) { if (m) this.mC = m; return m || this.mC; } if (m) this.mS = m; return m || this.mS || null; }
  /* którędy pojedzie dalej ten, za kim jedziemy */
  dalsze(m) { const D = this.D, l = [[m.o, m.zw]], d = [-m.s]; let [o, zw] = l[0], L = m.o.L - m.s; const byl = new Set([D.nr(o, zw)]); while (L < WSP.DL) { let n = D.dalej(o, zw); if (!n) { const w = D.nast(o, zw); if (!w.length) break; const k = D.pkt(o, zw, D.kon(o, zw)).k; let mm = 9; for (const e of w) { const q = Math.abs(kat(D.pkt(e[0], e[1], D.od(e[0], e[1])).k - k)); if (q < mm) { mm = q; n = e; } } } if (!n || byl.has(D.nr(n[0], n[1]))) break; l.push(n); d.push(L); [o, zw] = n; byl.add(D.nr(o, zw)); L += o.L; } return { l, d }; }
  wezwij(cel) { const D = this.gdzie; if (!D || naPlacu()) return false; this.D = D; const byli = this.stan && this.l.some(E => E.ma); this.t = WSP.CZAS; if (!this.ludz && this.moj()) { this.ludz = [new FunkcjonariuszW(this.l[1], 0), new FunkcjonariuszW(this.l[0], 1)]; for (const o of this.ludz) o.o.ustawLod(1); } if (!byli) { this.stan = 'jedzie'; this.spT = 0; this.mS = null; for (const E of this.l) E.zdejmij(); } else if (this.stan === 'odjazd') this.stan = 'jedzie'; this.scigaj(cel); return true; }
  scigaj(cel) { this.koniecKontroli(true); this.cel = cel || null; this.mC = null; this.stoiT = this.przyT = this.gonT = 0; for (const E of this.l) { E.od = null; E.drT = 0; E.dalT = E.stT = 0; } if (cel) this.stan = 'goni'; else if (this.stan === 'goni' || this.stan === 'kontrola') this.stan = 'jedzie'; }
  /* skąd wyjeżdżają: z drogi za szefem, a jeśli za nim nic nie ma, z najbliższej ulicy poza kadrem */
  skad(E, C) {
    const D = this.D, W = 78 + E.nr * 13, ok = (o, zw, s) => { if (s < D.od(o, zw) + 2 || s > D.kon(o, zw) - 6) return null; const q = D.pkt(o, zw, s), d = Math.hypot(q.x - C.x, q.z - C.z); if (d < 42 || d > 210 || this.widac(q.x, q.z)) return null; if ([...ruch.auta, ...ruch.goscie, gracz].some(e => Math.hypot(e.x - q.x, e.z - q.z) < 8.5)) return null; return { o, zw, s }; };
    /* wprost za szefem */ let o = C.m.o, zw = C.m.zw, s = C.m.s - W; if (s > 0) { for (let i = 0; i < 6; i++) { const r = ok(o, zw, s - i * 7); if (r) return r; } } const K = []; for (const e of D.blisko(C.x, C.z, 190)) for (const z of D.jedno(e) ? [1] : [1, -1]) for (let a = D.od(e, z) + 4; a < D.kon(e, z) - 6; a += 24) { const r = ok(e, z, a); if (!r) continue; const q = D.pkt(e, z, a), d = Math.hypot(q.x - C.x, q.z - C.z), c = Math.cos(Math.atan2(C.z - q.z, C.x - q.x) - q.k), w = Math.abs(d - W) + (1 - c) * 45; K.push([w, r]); }
    /* z kilku najlepszych miejsc to, z którego jest najbliżej po ulicach */ let naj = null, m = 1e9; K.sort((a, b) => a[0] - b[0]); for (let i = 0, n = 0; i < K.length && n < 7; i += 1 + (i >> 2)) { n++; const dr = drogaW(D, K[i][1], C.m, 380), w = dr ? dr.d + (dr.z || dr.mija ? 60 : 0) + (dr.z && dr.mija ? 160 : 0) + Math.max(0, 70 - dr.d) * 3 : 1e9; if (w < m) { m = w; naj = K[i][1]; } } if (naj) return naj;
    for (const W2 of [60, 110, 150, 45]) { const s2 = C.m.s - W2; if (s2 > D.od(o, zw)) return { o, zw, s: s2 }; } return null;
  }
  widac(x, z) { const c = kamera, dx = x - c.position.x, dz = z - c.position.z, d = Math.hypot(dx, dz); if (d > 240) return false; const e = c.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; return (-(dx * e[8] + dz * e[10]) / l / (d || 1)) > .62; }
  /* D: ile metrów przed szefem mam jechać (minus: za nim); b: ile w bok od pasa */
  miejsce(E, C) {
    if (this.cel && (this.stan === 'goni' || this.stan === 'kontrola')) { const V = this.cel, d = ((V.dl || 4.4) + E.dl) / 2, r = E.T && E.T.rzut(V.x, V.z, E.S - 30, E.S + 160), b = r && r.odl < 7 ? r.b : 0, zab = V.v > 26 ? 34 : 26; return E.nr ? { D: -(d + 3.4), b: b - .5, kat: 0, zap: zab } : { D: d + 3.0 + Math.min(5, C.v * .25), b, kat: C.v < 1.5 ? -.42 : 0, zap: zab }; }
    const V = C.v; return E === this.czolo ? { D: 25 + Math.min(16, V * .55), b: 0, kat: 0 } : { D: 13 + Math.min(12, V * .42), b: 0, kat: 0 };
  }
  krok(dt) {
    if (!this.stan || !dt) return; const D = this.gdzie; if (D !== this.D || !D) { this.zeruj(); return; } this.t -= dt; const V = this.cel; if (V && !this.zyje(V)) { this.scigaj(null); if (this.moj()) ui.komunikat('Wsparcie: cel zniknął. Wracamy do Ciebie.', '', 2600); }
    if (this.t <= 0 && this.stan !== 'odjazd' && !this.cel) { this.stan = 'odjazd'; this.odT = 0; if (this.moj()) ui.komunikat(['Wsparcie wraca na patrol', 'Wezwiesz je znowu klawiszem 5.'], '', 2800); }
    const S = this.poza(), C = this.cel ? { x: V.x, z: V.z, v: Math.max(0, V.wrak ? 0 : V.v || 0), m: this.miejsceNaDrodze(V, V) } : { x: S.x, z: S.z, v: Math.max(0, S.v), m: this.miejsceNaDrodze(this.moj() ? 'ja' : S) }; if (!C.m) return; this.szT = C.v < 1 ? (this.szT || 0) + dt : 0; /* kto jest bardziej z przodu, ten jedzie pierwszy, żeby radiowozy nie wyprzedzały się nawzajem */ { const [a, b] = this.l, k = E => (E.ma && E.od !== null ? E.od : 1e4) - (E === this.czolo ? 6 : 0); this.czolo = k(a) < k(b) ? a : b; }
    for (const E of this.l) {
      if (!E.ma) { if (this.stan === 'odjazd') continue; if ((this.spT -= dt) > 0) continue; this.spT = .35; const CS = this.cel ? { x: S.x, z: S.z, m: this.miejsceNaDrodze(this.moj() ? 'ja' : S) } : C; if (!CS.m) continue; const m = this.skad(E, CS); if (m) E.postaw(m, kl(C.v + 12, 17, gra.mod === ekspres ? 60 : 26)); continue; }
      E.krok(dt, C); const d = Math.hypot(E.x - S.x, E.z - S.z), nw = !(E.wid = this.widac(E.x, E.z)); if (this.stan === 'odjazd') { this.odT += dt; if (d > 150 || nw && (d > 45 || this.odT > 50)) E.zdejmij(); } else if (nw && d > 60 && (E.stT > 9 || E.zgub > 4 || E.dalT > 7 || E.zyje > 8 && (E.od === null ? d : Math.abs(E.od)) > (gra.mod === ekspres ? 520 : 480) || d > 420)) { E.zdejmij(); this.spT = .2; } else if (!ruch.goscie.includes(E)) ruch.goscie.push(E); this.zderzenia(E);
    }
    ruch.goscie = ruch.goscie.filter(e => !e.wsp || e.ma); if (this.stan === 'odjazd' && !this.l.some(E => E.ma)) { this.zeruj(); return; } if (this.cel) this.lapia(dt, C); else if (this.ludz) for (const o of this.ludz) o.krok(dt, this.cel || o.auto); for (const E of this.l) if (E.ma) radiowoz.mrugaj(E.G, this.stan !== 'odjazd', dt); if (this.moj()) this.meldunki(dt);
  }
  zyje(V) { return ruch.auta.includes(V) || razem.goscie.includes(V) || V.typ === 'w' && poscig.stan === 'jedzie'; }
  /* gdy mimo wszystko dotknie innego auta, zwalnia i odsuwa się */
  zderzenia(E) { if (!E.ma) return; for (const p of ruch.auta) { if (p.vr || Math.abs(p.x - E.x) > 8 || Math.abs(p.z - E.z) > 8 || Math.abs((p.wy || 0) - E.wy) > 2) continue; const n = styk(E, p); if (!n) continue; const w = -n[0] * Math.sin(E.kv) + n[1] * Math.cos(E.kv), l = n[0] * Math.cos(E.kv) + n[1] * Math.sin(E.kv); if (Math.abs(w) > Math.abs(l)) { E.b += kl(w, -.06, .06); E.vb *= .5; /* bok w bok: odpuszcza i zostaje za nim */ E.v = Math.max(Math.min(E.v, 1.5), E.v - .12); } else if (l < 0) { E.v = Math.min(E.v, Math.max(0, p.wrak ? 0 : p.v * Math.cos(kat(p.k - E.kv)))); E.S = Math.max(0, E.S - Math.min(.08, -l)); } } }
  /* zatrzymanie uciekającego auta i kontrola */
  lapia(dt, C) {
    const V = this.cel, [A, B] = this.l, gosc = razem.goscie.includes(V), W = V.typ === 'w', bl = Math.min(...this.l.map(E => (E.ma && E.od !== null ? Math.abs(E.od) : 999))); if (this.stan === 'goni') {
      const stoi = C.v < .4; if (bl < 15 || A.ma && A.od !== null && A.od < 9 && A.od > -40) { this.przyT += dt; if (W) poscig.lap(); else if (gosc) { if (this.moj() && !(this.gT > gra.czas) && !stoi) { this.gT = gra.czas + 5; radiowoz.wyslij(V, 'stop'); } } else if (!(V.stopR > gra.czas + 3)) radiowoz.zatrzymaj(V, 30, this.przyT > .5); }
      if (W && bl < 60) { this.przyT += dt; if (this.przyT > 6) { this.scigaj(null); return; } } this.gonT += dt; if (this.gonT > 80 && bl > 30) { if (this.moj()) ui.komunikat('Wsparcie: uciekł nam. Wracamy do Ciebie.', 'zle', 3000); this.scigaj(null); return; } if (stoi && !W && this.przyT > 0 && bl < 45) { this.stoiT += dt; const jest = E => E.ma && E.v < .25 && E.od !== null && Math.abs(E.od) < 14; if (jest(B) && (jest(A) || this.stoiT > 7) || this.stoiT > 14) { if (this.moj() && jest(B) && !gosc) this.zacznijKontrole(); else this.koniecPoscigu(); } }
    } else if (this.stan === 'kontrola') { this.kT += dt; if (ruch.auta.includes(V)) V.stopR = Math.max(V.stopR || 0, gra.czas + 1.5); for (const o of this.ludz) o.krok(dt, V); const [P] = this.ludz; if (this.kT > 45 || V.wrak && V.wrak.lot) { this.koniecPoscigu(); return; } if (P.etap === 'stoi' && P.t > 6.5 && !this.mandat) { this.mandat = true; this.mandatDla(V); for (const o of this.ludz) { o.etap = 'wraca'; o.t = 0; o.p = 1; } } if (this.mandat && !this.ludz.some(o => o.jest)) this.koniecPoscigu(); }
  }
  zacznijKontrole() { this.stan = 'kontrola'; this.kT = 0; this.mandat = false; for (const o of this.ludz) if (o.auto.ma) o.wysiadz(); if (this.moj()) { dzwiek.powiedz('Dzień dobry, kontrola drogowa.'); ui.komunikat([radiowoz.imie(this.cel) + ' nie ucieknie', 'Radiowozy zablokowały drogę. Policjant idzie na kontrolę.'], 'ok', 4200); } }
  mandatDla(V) { radiowoz.mandaty++; const kw = V.bean ? 1500 : losEl([200, 300, 500, 800]); radiowoz.podpis(V, 'MANDAT ' + kw + ' zł', '#ffffff', '#c4161c', 5); if (V.bean) { V.bezMocy = gra.czas + BEAN_BEZ_MOCY; radiowoz.stopDo = Math.max(radiowoz.stopDo || 0, V.bezMocy); } if (this.moj()) ui.komunikat(['Mandat: ' + kw + ' zł', V.bean ? 'Mr. Bean musi teraz jechać przepisowo.' : 'Policjant wraca do radiowozu.'], 'ok', 3800); }
  koniecKontroli(cicho) { if (!this.ludz) return; for (const o of this.ludz) if (o.jest) o.wsiadz(); void cicho; }
  koniecPoscigu() { const V = this.cel; this.koniecKontroli(); if (V && ruch.auta.includes(V) && V.stopR) V.stopR = gra.czas + 4; if (this.moj() && V) { radiowoz.zatrzymane++; } this.t = Math.max(this.t, 35); this.cel = null; this.stan = 'jedzie'; this.mel = 0; }
  /* krótkie meldunki przez radio */
  meldunki() { if (this.stan === 'jedzie' && !this.mel) { const A = this.l[0]; if (A.ma && A.od !== null && A.od < 8 && A.od > -45) { this.mel = 1; dzwiek.powiedz('Jesteśmy przy tobie.'); ui.komunikat(['Wsparcie jest przy Tobie', 'Ustaw auto w celowniku i naciśnij 5, a radiowozy je zatrzymają.'], 'ok', 4200); } } }
  zeruj() { this.koniecKontroli(true); for (const E of this.l) { E.zdejmij(); radiowoz.mrugaj(E.G, false, 0); } this.stan = ''; this.cel = null; this.t = 0; this.mel = 0; this.mS = this.mC = null; if (ruch.goscie) ruch.goscie = ruch.goscie.filter(e => !e.wsp || e.ma); }
  usun() { this.zeruj(); for (const E of this.l) scena.remove(E.G); if (this.ludz) for (const o of this.ludz) scena.remove(o.o.m); }
}

const wsparcie = {
  ja: null, inni: new Map(),
  moja() { return this.ja || (this.ja = new GrupaW(gracz)); },
  grupy() { return [...(this.ja ? [this.ja] : []), ...this.inni.values()]; },
  jest() { return !!this.ja && !!this.ja.stan; },
  /* klawisz 5: wzywa radiowozy albo daje im nowe zadanie */
  wezwij() {
    const G = this.moja(); G.szef = gracz; const T = radiowoz.naCelu(), q = T && T.q && !T.q.wsp && T.q !== G.cel ? T.q : null, nowe = !G.stan || !G.l.some(E => E.ma); if (!nowe && !q) { const d = Math.min(...G.l.filter(E => E.ma).map(E => Math.hypot(E.x - gracz.x, E.z - gracz.z))); ui.komunikat(G.cel ? ['Wsparcie już goni: ' + radiowoz.imie(G.cel), 'Radiowozy zaraz zablokują mu drogę.'] : d > 60 ? ['Wsparcie jedzie do Ciebie', 'Najbliższy radiowóz jest ' + Math.round(d / 10) * 10 + ' m stąd.'] : ['Wsparcie jest przy Tobie', 'Ustaw auto w celowniku i naciśnij 5, a radiowozy je zatrzymają.'], '', 3200); return true; }
    if (!G.wezwij(q)) { ui.komunikat('Tutaj wsparcie nie dojedzie. Wezwij je na ulicy.', 'zle', 2800); return false; } radiowoz.syg = true; if (q) { radiowoz.podpis(q, 'CEL', '#ffffff', '#1546b8', 3); dzwiek.powiedz(nowe ? 'Przyjąłem. Jedziemy.' : 'Widzimy go. Gonimy.'); ui.komunikat([(nowe ? 'Wsparcie jedzie po: ' : 'Wsparcie goni: ') + radiowoz.imie(q), 'Jeden radiowóz zajedzie mu drogę, a drugi stanie za nim.'], 'ok', 4200); } else { dzwiek.powiedz('Przyjąłem. Jedziemy do ciebie.'); ui.komunikat(['Wsparcie jedzie!', 'Dwa radiowozy dojadą do Ciebie i otworzą Ci drogę.'], 'ok', 3800); } G.mel = 0; return true;
  },
  /* radiowozy, na których sygnał inne auta zjeżdżają */
  zrodla() { const l = []; for (const G of this.grupy()) if (G.stan && G.stan !== 'odjazd' && G.stan !== 'kontrola') for (const E of G.l) if (E.ma && E.v > 3) l.push({ x: E.x, z: E.z, k: E.k, v: E.v, wy: E.wy, wsp: true }); return l; },
  scigany(p) { for (const G of this.grupy()) if (G.cel === p) return true; return false; },
  krok(dt) { if (this.ja && this.ja.stan && !gracz.patrol) this.ja.zeruj(); for (const G of this.grupy()) if (G.stan) G.krok(dt); for (const [q, G] of this.inni) if (!razem.goscie.includes(q)) { G.usun(); this.inni.delete(q); } },
  /* wsparcie innego gracza: te same radiowozy, tylko jadą do niego */
  gosc(q, wl) { let G = this.inni.get(q); if (!wl) { if (G && G.stan) G.zeruj(); return; } if (!G) this.inni.set(q, G = new GrupaW(q)); if (!G.stan) G.wezwij(null); G.t = WSP.CZAS; },
  syrena(t) { let m = 1e9, d1 = 0; for (const G of this.grupy()) if (G.stan && G.stan !== 'odjazd' && G.stan !== 'kontrola') for (const E of G.l) if (E.ma) { const d = Math.hypot(E.x - gracz.x, E.z - gracz.z); if (d < m) { m = d; d1 = E.nr; } } if (m > 320) return null; const f = (t * .74 + d1 * .2) % 1, w = f < .5 ? f * 2 : 2 - f * 2; return { v: kl(1 - m / 320, 0, 1) ** 2 * .085, f: 640 + 620 * w * w * (3 - 2 * w) }; },
  naMapce(rys) { for (const G of this.grupy()) if (G.stan) for (const E of G.l) if (E.ma) rys(E, G.stan === 'odjazd' || (ruch.t * 4 + E.nr) % 1 < .5 ? '#1f5cff' : '#8db2ff'); },
  /* lista aut na drodze powstaje co klatkę od nowa, gdy gra kilka osób */
  dopisz() { for (const G of this.grupy()) if (G.stan) for (const E of G.l) if (E.ma && !ruch.goscie.includes(E)) ruch.goscie.push(E); },
  usun(q) { const G = this.inni.get(q); if (G) { G.usun(); this.inni.delete(q); } },
  zeruj() { for (const G of this.grupy()) G.zeruj(); }
};
