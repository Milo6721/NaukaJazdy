/* ============================================================
   MR. BEAN W RUCHU — w Łodzi zielono-czarne auto jedzie szybciej
   od wszystkich: slalomem wyprzedza inne auta, dogania gracza,
   mija go i równo wjeżdża przed niego. Zahaczone auta robią salto,
   a najchętniej zahacza o niebieskie auto na trzech kołach.
   ============================================================ */
'use strict';
const beanRuch = {
  p: null, czas: 28, ZOSTAJE: 65, H: 19, DT: .22, BOK: 3.7,
  brakTrzyk: () => ruch.auta.length > 2 && !ruch.auta.some(p => p.G && p.G.userData.trzyk),
  jego: q => !!(q.G && q.G.userData.bean),
  /* nie za często: po wizycie znika na trzy, cztery minuty; jeśli nie zdążył minąć gracza, próbuje szybciej */
  przerwa: byl => (byl ? losuj(180, 240) : losuj(12, 20)),
  odNowa() { this.p = null; this.czas = losuj(24, 36); },
  /* ---- pojawia się za plecami gracza, żeby go wyprzedzić ---- */
  krok(dt) {
    let p = this.p; if (p && (!ruch.auta.includes(p) || p.rozw)) { p = this.p = null; this.czas = this.przerwa(1); } if (p && gracz.bean && !p.wrak && !p.obcy) { usun(p); this.p = null; return; } if (p) { this.minal(p, dt); return; }
    if (!dt || gracz.bean || gra.stan !== 'jazda' || gra.lekcja.egzamin || (this.czas -= dt) > 0) return; this.czas = 1.2; const o = [...ruch.auta, ...razem.goscie].find(this.jego); if (o) { if (o.tor && !o.obcy) this.p = o; return; } this.p = this.wpusc();
  },
  wpusc() {
    const g = gracz, kg = g.v < -.5 ? g.k + Math.PI : g.k, l = [], P = lodz.P; for (const e of LSprzy(g.x, g.z, 170)) { if (!Ljezdna(e) || e.kl > 5 || e.L < 16) continue; for (const zw of e.jedno ? [1] : [1, -1]) for (let s = LodS(e, zw) + 3; s < LdoS(e, zw) - 6; s += 9) { const q = LSjazda(e, zw, s, Lpas(e, 0)), dx = q.x - g.x, dz = q.z - g.z, d = Math.hypot(dx, dz), w = dx * Math.cos(kg) + dz * Math.sin(kg); if (d < 48 || d > 165 || w > -d * .25 && d < 110) continue; const pr = Math.cos(q.k - Math.atan2(-dz, -dx)); if (pr < .2) continue; l.push([d * .5 - pr * 40 + (P && P.e === e ? P.zw === zw ? -90 : 60 : 0) + (w > 0 ? 80 : 0) + Math.random() * 14, e, zw, s, q]); } }
    l.sort((a, b) => a[0] - b[0]); for (const [, e, zw, s, q] of l.slice(0, 12)) { if ([...ruch.auta, ...ruch.goscie].some(o => Math.hypot(o.x - q.x, o.z - q.z) < 12) || wspolny.zajete(q.x, q.z, 12)) continue; const p = lodz.auto(e, zw, s, 0, undefined, RODZAJE_A.indexOf('bean') * 1e6 + 500500); p.v = Math.max(9, e.lim / 3.6); return p; } return null;
  },
  /* wesoły klakson w chwili, gdy mija gracza */
  minal(p, dt) { /* pojechał w inną stronę: znika daleko i niedługo znów nadjeżdża z tyłu */
    const g = gracz, w = (p.x - g.x) * Math.cos(g.k) + (p.z - g.z) * Math.sin(g.k), d = Math.hypot(p.x - g.x, p.z - g.z); if (d < 14 && p.przB < 0 && w >= 0 && Math.cos(p.k - g.k) > .6) { p.minal = (p.minal || 0) + 1; dzwiek.klaks(d); } p.przB = w; p.daleko = d > 135 || d > 70 && Math.cos(p.k - Math.atan2(g.z - p.z, g.x - p.x)) < -.2 && w < 0 || p.v < .5 && d > 45 ? (p.daleko || 0) + dt : 0; p.wizyta = (p.wizyta || 0) + dt; p.odjezdza = p.wizyta > this.ZOSTAJE; if (!p.obcy && (p.daleko > 5 && (d > 135 || w < 0) || p.odjezdza && d > 120)) { usun(p); this.p = null; this.czas = this.przerwa(p.minal || p.odjezdza); } },
  /* na skrzyżowaniu wybiera drogę w stronę gracza, a gdy jest przed nim — tę, którą gracz pojedzie */
  waga(p, q, f, zf, d) { if (p.odjezdza) return q; const g = gracz, D = Math.hypot(p.x - g.x, p.z - g.z), o = Math.min(110, 25 + D * .4), x = g.x + Math.cos(g.k) * o, z = g.z + Math.sin(g.k) * o, a = LSjazda(f, zf, Math.min(f.L, 60)), m = Math.hypot(a.x - x, a.z - z); return (q + .4) * Math.exp(-m / 16) * (d > 2.5 ? .02 : 1) * (LSkoniec(f, zf).st.length < 2 ? .02 : 1); },
  /* ---- zamierzona prędkość ---- */
  predkosc(p, lim) {
    const g = gracz, dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz), w = dx * Math.cos(p.k) + dz * Math.sin(p.k), V = Math.abs(g.v), razemJ = Math.cos((g.kv === undefined ? g.k : g.kv) - p.k) > .2; let v = Math.max(lim * 1.45, 11); if (pogoda.rodzaj === 'snieg') v *= .8;
    if (g.duch || d > 320 || p.odjezdza) return v; if (w > 0 && razemJ) return Math.max(v, Math.min(V * 2, 52)); /* ściga gracza */ if (d < 40 && razemJ) return Math.max(v, V * 1.18 + 1.5); /* właśnie wyszedł przed niego */ return d > 85 ? Math.max(lim * 1.12, Math.min(v, V + 2)) : v;
  },
  /* ---- gdzie zmieścić się obok innych: przewiduje ruch wszystkich aut na cztery sekundy ---- */
  zaplanuj(p, vC, OB) {
    const t = p.tor, H = this.H, D = this.DT, e = t.luk ? t.do[0] : t.e, d0 = t.luk ? 0 : LdoS(t.e, t.zw) - p.s, pl = p.plan, prosto = pl && Math.abs(kat(pl.at(pl.L).k - pl.at(0).k)) < .5, X = [], sl = [0]; let v = p.v, s = 0, sb = 0;
    const T = []; for (let i = 1; i <= H; i++) { v = v < vC ? Math.min(vC, v + 5 * D) : Math.max(vC, v - 6 * D); s += v * D; sb += this.BOK * Math.min(1, v / 4) * D; const q = lodz.przed(p, s); T.push([q.x, q.z, Math.cos(q.k), Math.sin(q.k), s]); sl.push(sb); }
    for (const q of OB) { if (q === p || Math.abs((q.wy || 0) - p.wy) > 2.4 || Math.abs(q.x - p.x) > 130 || Math.abs(q.z - p.z) > 130 || q.G && q.G.userData.trzyk && !q.wrak) continue; const w = q.wrak, vq = w ? 0 : q.v || 0, kq = q.kv === undefined ? q.k : q.kv, tor = q.tor && !w && !q.szyn && (q.plan || q.tor.luk) && vq > .5, l = []; for (let i = 1; i <= H; i++) { let x, z, k = q.k; if (tor) { const r = lodz.przed(q, vq * D * i); x = r.x - Math.sin(r.k) * (q.off || 0); z = r.z + Math.cos(r.k) * (q.off || 0); k = r.k; } else { const u = q === gracz ? D * i : Math.min(1.6, D * i); x = q.x + Math.cos(kq) * vq * u; z = q.z + Math.sin(kq) * vq * u; } l.push([x, z, Math.cos(k), Math.sin(k)]); } X.push({ q, l, dl: (q.dl + p.dl) / 2 + (q === gracz ? 1.5 : .7), sz: (q.sz + p.sz) / 2 + (q === gracz ? .45 : .28) }); }
    let lo, hi; const b0 = t.luk ? 0 : Lpas(t.e, t.pas); if (t.luk) { /* na skrzyżowaniu kończy wyprzedzanie, zamiast zjeżdżać na auto, które ma obok */ lo = Math.min(-.5, p.off); hi = Math.max(.5, p.off); } else { hi = Math.max(0, t.e.w - .95 - b0); lo = Math.min(0, -t.e.w + .95 - b0); if (d0 < T[H - 1][4] && pl && prosto) { const f = pl.do[0], b = Lpas(f, pl.do[2]); hi = Math.min(hi, Math.max(0, f.w - .95 - b)); lo = Math.max(lo, Math.min(0, -f.w + .95 - b)); } else if (d0 < p.v * 1.1 + 5) { lo = Math.max(lo, -.4); hi = Math.min(hi, .4); } }
    const K = [0, kl(p.off, lo, hi)]; for (let o = lo; o <= hi + .01; o += .8) if (Math.abs(o) > .3) K.push(o); if (p.off < lo - .05 || p.off > hi + .05) K.push(p.off); let naj = 1e9, wy = 0, inf = null; for (const o of K) {
      let tc = H + 1, kto = null; for (let i = 0; i < H && !kto; i++) { const c = T[i], r = kl(o - p.off, -sl[i + 1], sl[i + 1]), of = p.off + r, x = c[0] - c[3] * of, z = c[1] + c[2] * of; for (const A of X) { const m = A.l[i], dx = x - m[0], dz = z - m[1], a = Math.abs(dx * m[2] + dz * m[3]), b = Math.abs(-dx * m[3] + dz * m[2]); if (a < A.dl && b < A.sz) { tc = i; kto = A.q; break; } } if (!kto && i % 2 === 0 && i < 12) for (const w of przeszkodyPrzy(x, z)) if (!w.park && !w.r0 && wypchnij(w, x, z, .85)) { tc = i; kto = { x, z, v: 0, k: 0, stoi: 1 }; break; } }
      const lewa = !t.luk && !t.e.jedno && b0 + o < -.6 ? .5 : 0, C = (H + 1 - tc) * 2 + Math.abs(o) * .22 + Math.abs(o - (p.offC || 0)) * .25 + lewa + (o < lo - .05 || o > hi + .05 ? 1.2 : 0); if (C < naj) { naj = C; wy = o; inf = kto ? { q: kto, d: T[tc][4] } : null; }
    }
    p.offC = wy; p.zator = inf; p.obokA = wy < lo - .05 || wy > hi + .05; /* musi zjechać, ale ktoś jest obok: zwalnia i chowa się za nim */
  },
  /* ---- jeden krok jazdy ---- */
  krokAuta(p, dt, OB) {
    const t = p.tor, v = p.v, e = t.luk ? t.do[0] : t.e, lim = LRlim(e, p.x, p.z) / 3.6; let vC = this.predkosc(p, lim), stop = 999, powod = ''; if (p.wst > 0) p.wst -= dt; const hamD = v * v / 13 + 10;
    for (let d = 0; d < hamD + 8; d += 5) { const A = lodz.przed(p, d + 1), B = lodz.przed(p, d + 7), dk = Math.abs(kat(A.k - B.k)); if (dk < .05) continue; const vk = Math.max(4, Math.sqrt(8.5 * 6 / dk)); vC = Math.min(vC, Math.sqrt(vk * vk + 11 * d)); }
    if (!t.luk) { const kon = LdoS(t.e, t.zw), d = kon - p.s, pl = p.plan, sy = LsygS(t.e, t.zw); if (pl) { if (d < 40) p.kier = pl.typ === 'prawo' ? 1 : pl.typ === 'lewo' || pl.typ === 'zawracanie' ? -1 : 0; } else stop = d - p.dl / 2;
      if (sy && p.s < sy.s + 1) { const ds = sy.s - p.s - p.dl / 2 - .6, s = LSstan(sy.G, sy.g, ruch.t); if ((s === 'czerwone' || s === 'zolte' && ds > v * v / 13) && ds > -1.6 && ds < stop) { stop = ds; powod = 'światło'; } }
      if (pl) { const w = LSkoniec(t.e, t.zw), ds = d - p.dl / 2 - .4; if (w.st.length > 2 && ds > -.9 && ds < v * v / 12 + 9) { if ((p.ustT = (p.ustT || 0) - dt) <= 0) { p.ustT = .15; p.ustW = p.czekal < 6 && lodz.ustap(p, w); } if (p.ustW && ds < stop) { stop = Math.max(.05, ds); powod = 'ustępuje'; } } else p.ustW = false; } }
    const zeb = (f, zf, s0, dod) => { for (const z of f.zeb) { const d = (zf > 0 ? z.s : f.L - z.s) - s0 + dod - p.dl / 2 - 2.4; if (d < -1.5 || d > v * v / 12 + 14 || d > stop) continue; for (const o of z.osoby) if (o.stan === 'przechodzi') { stop = Math.max(.05, d); powod = 'pieszy'; } } }; if (t.luk) zeb(t.do[0], t.do[1], LodS(t.do[0], t.do[1]), t.L - p.s); else { zeb(t.e, t.zw, p.s, 0); if (p.plan) { const [f, zf] = p.plan.do; zeb(f, zf, LodS(f, zf), LdoS(t.e, t.zw) - p.s + p.plan.L); } }
    if ((p.planT = (p.planT || 0) - dt) <= 0) { p.planT = .1; this.zaplanuj(p, Math.max(5, Math.min(vC, stop < 900 ? Math.sqrt(12 * Math.max(0, stop)) : 99)), OB); }
    if (p.obokA && !t.luk) vC = Math.min(vC, 4); let a = v < vC ? 7 * (1 - (v / vC) ** 6) : Math.max(-9, (vC - v) * 3); if (stop < 900) a = Math.min(a, stop < .4 ? -10 : 7 * (1 - ((.8 + v * .22 + v * v / 15) / (stop + .6)) ** 2));
    const Z = p.zator; if (Z) { const q = Z.q, kq = q.kv === undefined ? q.k : q.kv, vl = q.stoi || q.wrak ? 0 : Math.max(0, (q.v || 0) * Math.cos(kq - p.k)), lid = Math.max(.1, ((q.x - p.x) * Math.cos(p.k) + (q.z - p.z) * Math.sin(p.k)) - ((q.dl || 0) + p.dl) / 2); a = Math.min(a, 7 * (1 - ((3.2 + v * .32 + Math.max(0, v * (v - vl) / 15)) / lid) ** 2)); }
    /* gracz ma zawsze zostać nietknięty */
    { const g = gracz, x = g.x - p.x, z = g.z - p.z; if (!g.duch && Math.abs(x) < 9 && Math.abs(z) < 9) { const C = Math.cos(p.k), S = Math.sin(p.k), w = x * C + z * S, b = -x * S + z * C, bl = Math.abs(b) - (g.sz + p.sz) / 2; if (bl < .5 && Math.abs(w) < (g.dl + p.dl) / 2 + .8 && Math.abs(g.v) < 45) { if (Math.abs(b) > 1 && !t.luk && Math.sign(p.offC - p.off) === Math.sign(b)) p.offC = p.off; } } }
    p.a = kl(a, -11, 7); p.v = Math.max(0, v + p.a * dt); if (p.v < .02 && a < .05) p.v = 0; p.powod = powod; p.za = Z && p.v < 1 && Z.q.tor ? Z.q : null; p.czekal = p.v < .3 ? p.czekal + dt : 0; p.bezruch = p.v < .2 && powod !== 'światło' ? p.bezruch + dt : 0; if (!lodz.przejedz(p, dt, Math.cos(p.k), Math.sin(p.k))) return false; this.pokaz(p, dt); this.zahacza(p); return true;
  },
  /* przesuwanie się w bok: płynnie, z wychyleniem nadwozia */
  bok(p, dt) { const mx = this.BOK * Math.min(1, p.v / 4), c = kl(((p.offC || 0) - p.off) * 3.4, -mx, mx); p.vb = (p.vb || 0) + kl(c - (p.vb || 0), -15 * dt, 15 * dt); p.off += p.vb * dt; },
  pokaz(p, dt) { const U = p.G.userData, y = p.v > 1 ? Math.atan2(p.vb || 0, Math.max(5, p.v)) : 0, ab = (y - (p.yaw || 0)) / Math.max(dt, .001); p.yaw = lerp(p.yaw || 0, y, Math.min(1, dt * 12)); p.prz = lerp(p.prz || 0, kl(ab * .05 + (p.vb || 0) * .012, -.075, .075), Math.min(1, dt * 8)); p.G.rotation.y -= p.yaw; if (U.nadwozie) U.nadwozie.rotation.set(p.prz, 0, kl(p.a * .0035, -.03, .03)); for (const w of U.kola) if (w.przod && w.q) w.q.rotation.y = -kl(p.yaw * 1.6, -.4, .4); },
  zahacza(p) { if (Math.abs(p.v) < 3) return; for (const q of ruch.auta) { if (q === p || q.wrak || q.fik || q.rozw || Math.abs(q.x - p.x) > 7 || Math.abs(q.z - p.z) > 7 || !styk(p, q)) continue; if (fikolki.uderz(p, q, Math.max(p.v, 7), p.k)) { p.v *= .93; dzwiek.stuk(kl(1 - Math.hypot(q.x - gracz.x, q.z - gracz.z) / 70, 0, .9)); } } },
  /* ============ droga ekspresowa: tu liczy się tylko (s, bok), a Mr. Bean mieści się nawet między dwoma pasami ============ */
  eCzas: 0, eP: null,
  eOdNowa() { this.eP = null; this.eCzas = losuj(5, 10); },
  krokE(E, dt) {
    const p = this.eP; if (p) { if (!ruch.auta.includes(p)) { this.eP = null; this.eCzas = losuj(45, 70); } else if (gracz.bean && !p.wrak) { usun(p); this.eP = null; } return; } if (!dt || gracz.bean || gra.stan !== 'jazda' || E.faza < 1 || E.s < 800 || E.s > 2500 || ruch.goscie.some(this.jego) || (this.eCzas -= dt) > 0) return;
    const s = E.s - 230; if (ruch.auta.some(q => Math.abs(q.s - s) < 30)) { this.eCzas = .5; return; } this.eP = autoE(s, 0, 46, undefined, zrobAuto('bean', BEAN_KOL)); this.eP.bean = true; this.eP.offC = this.eP.bok; this.eP.minal = 0;
  },
  jedzE(p, dt, inni, ja) {
    const V = Math.max(0, ja.v), za = p.s < ja.s, H = 34, D = .1; let vC = za ? Math.max(46, Math.min(74, V * 2)) : p.s - ja.s < 90 ? Math.max(44, V * 1.3) : 50; if ((p.planT = (p.planT || 0) - dt) <= 0) {
      /* sprawdza każde miejsce na drodze dwa razy: z pełną prędkością i z hamowaniem. Liczy dokładnie tak, jak potem jedzie */
      p.planT = .08; const X = inni.filter(q => q !== p && q.s - p.s > -40 && q.s - p.s < 230).map(q => ({ q, s: q.s, b: q.bok, v: q.wrak ? 0 : q.v, vb: q.wrak ? 0 : q.kier && !q.ja ? q.kier * 1.2 : q.vb || 0, L: ((q.dl || 4.4) + p.dl) / 2 + (q.ja ? 2.2 : 1.1), S: ((q.sz || 1.8) + p.sz) / 2 + (q.ja ? .3 : .15) })); let naj = 1e9, wy = p.bok, zat = null, wol = 0; const wolny = Math.max(8, Math.min(vC, ...X.filter(q => q.s > p.s && q.s - p.s < 130).map(q => q.v)) - 1);
      for (let o = -3; o <= 5.2; o += .41) for (let h = 0; h < 2; h++) { const cel = h ? wolny : vC; let v = p.v, s = p.s, b = p.bok, vb = p.vb || 0, tc = H, kto = null; for (let i = 1; i <= H && !kto; i++) { v = v < cel ? Math.min(cel, v + 4 * D) : Math.max(cel, v - (h ? 8.5 : 5) * D); s += v * D; vb += kl(kl((o - b) * 3.2, -4.8, 4.8) - vb, -22 * D, 22 * D); b += vb * D; for (const q of X) if (Math.abs(q.s + q.v * D * i - s) < q.L && Math.abs(kl(q.b + q.vb * D * i, -2.6, 5.6) - b) < q.S + Math.abs(vb) * .045) { tc = i; kto = q.q; break; } } const C = (H - tc) * 1.6 + h * 2.2 + Math.abs(o - (p.offC || 0)) * .16 + (o > 3.2 ? 1 + (o - 3.2) * .6 : 0) + Math.min(Math.abs(o - 1.9), Math.abs(o + 1.9)) * .12; if (C < naj) { naj = C; wy = o; zat = kto; wol = h ? wolny : 0; } } p.offC = wy; p.zator = zat; p.wolE = wol; }
    if (p.wolE) vC = Math.min(vC, p.wolE);
    let a = p.v < vC ? 7 * (1 - (p.v / vC) ** 6) : Math.max(p.wolE ? -10 : -6, (vC - p.v) * 2); const Z = p.zator; if (Z) { const vl = Z.wrak ? 0 : Z.v, lid = Math.max(.1, Z.s - p.s - ((Z.dl || 4.4) + p.dl) / 2); if (lid > .2) a = Math.min(a, 7 * (1 - ((4 + p.v * .25 + Math.max(0, p.v * (p.v - vl) / 15)) / lid) ** 2)); } p.a = kl(a, -11, 7); p.v = Math.max(0, p.v + p.a * dt); p.s += p.v * dt; const c = kl((p.offC - p.bok) * 3.2, -4.8, 4.8) * Math.min(1, p.v / 6), v0 = p.vb || 0; p.vb = v0 + kl(c - v0, -22 * dt, 22 * dt); p.bok += p.vb * dt; p.kier = 0; ustawE(p, dt); const U = p.G.userData; p.prz = lerp(p.prz || 0, kl((p.vb - v0) / Math.max(dt, .001) * .006, -.09, .09), Math.min(1, dt * 9)); U.nadwozie.rotation.set(p.prz, 0, 0); for (const w of U.kola) if (w.przod) w.q.rotation.y = -kl((c - p.vb) * .05, -.25, .25); if (za && p.s >= ja.s && !(gra.czas - p.minT < 6)) { p.minT = gra.czas; p.minal++; if (dt) dzwiek.klaks(Math.abs(p.bok - ja.bok) + 2); }
  }
};
