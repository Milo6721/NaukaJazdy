/* ============================================================
   RUCH — samochody sterowane przez komputer, tramwaj, pociąg,
   karetka, pługopiaskarka i piesi. Każdy pojazd jedzie po torze
   (pas → łącznik → pas) i stosuje te same przepisy co gracz.
   ============================================================ */
'use strict';
const ruch = { auta: [], tramy: [], pociag: null, piesi: [], cel: 24, celPieszych: 24, nr: 0, naTorze: new Map(), wezel: new Map(), zebry: [], t: 0, zdarzenia: [], leza: new Set(), goscie: [], zwierz: [] };
let gracz = null;
const drogaHam = (v, a) => v * v / (2 * a);
/* największa bezpieczna prędkość w każdym punkcie toru (łuki + hamowanie przed nimi) */
function profilV(t, kon) {
  if (t.vmax) return t.vmax; const n = Math.ceil(t.L / 2) + 1, v = new Float32Array(n); for (let i = 0; i < n; i++) { const a = t.at(i * 2 - 2.5).k, b = t.at(i * 2 + 2.5).k, d = Math.abs(kat(b - a)) / 5; v[i] = d > .004 ? Math.sqrt(2.1 / d) : 40; } if (kon) v[n - 1] = Math.min(v[n - 1], kon);
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 1.7 * 2)); return (t.vmax = v);
}
const vNa = (t, s) => profilV(t)[kl(Math.floor(s / 2), 0, t.vmax.length - 1)];
/* zakres toru „a”, na którym przecina się on z torem „b” */
const zakresy = {};
function zakres(a, b) { const k = a.id + '|' + b.id; if (k in zakresy) return zakresy[k]; let r = null; if (a.w === b.w) for (let s = 0; s <= a.L; s += 1) { const p = a.at(s); for (let q = 0; q <= b.L; q += 1) { const e = b.at(q); if (Math.hypot(p.x - e.x, p.z - e.z) < 2.4) { if (!r) r = [s, s]; r[1] = s; break; } } } return (zakresy[k] = r); }

/* ---------- przejścia dla pieszych ---------- */
function przygotujZebry() {
  for (const w of Object.values(wezly)) for (const r of w.ramiona) if (r.zebra) { const s = r.T + 2.9, p = punktDrogi(r.o, r.zw, s, 0); r.z = { w, r, o: r.o, x: p.x, z: p.z, k: p.k, s: r.zw > 0 ? s : r.o.L - s, osoby: new Set() }; ruch.zebry.push(r.z); }
}
/* pieszy na pasach albo właśnie na nie wchodzi; bokAuta = pas, na którym jest auto (dodatni = prawa strona kierunku od węzła) */
function pieszyNa(z) { for (const p of z.osoby) if (p.stan === 'przechodzi' || (p.stan === 'czeka' && p.czas > .4 && !z.w.stan)) return p; return null; }
const kolidujePieszy = (z, znak) => { for (const p of z.osoby) { if (p.stan === 'czeka') { if (!z.w.stan && p.czas > .5) return true; continue; } if (p.stan !== 'przechodzi') continue; const b = p.bok * z.r.zw, kier = p.dok * z.r.zw; if (z.o.u.jedno || b * znak > -1.2 || kier === znak) if (!(b * znak > z.o.u.pol - .2 && kier === znak)) return true; } return false; };

/* ---------- pojazd ---------- */
class Pojazd {
  constructor(o, zw, s, rodzaj, wyg) {
    this.nr = ++ruch.nr; this.rodzaj = rodzaj || 'auto'; this.wyg = wyg === undefined ? losWyglad(rodzaj, .012) : wyg; const G = zrobWyglad(this.wyg);
    this.G = G; this.dl = G.userData.dl; this.sz = G.userData.sz; this.tor = pas(o, zw); this.s = s; this.v = 5; this.a = 0; this.plan = null; this.stal = 0; this.czekal = 0; this.off = 0; this.offC = 0; this.temper = losuj(.88, 1.04); if (rodzaj === 'rower') { this.vr = losuj(4.2, 5.8); this.v = 3; this.off = this.offC = bokRoweru(o); } this.x = this.z = this.k = 0; this.sciezka = null; this.kier = 0; this.zaplanuj(); scena.add(G); this.polozenie(0);
  }
  get naPasie() { return !this.tor.we; }
  zaplanuj() {
    if (!this.naPasie) return; const w = this.tor.doWezla, we = ramieOd(w, this.tor.o); if (w.rodzaj === 'k') { this.plan = null; return; }
    let t = wyjazdy(w, we).filter(r => !r.o.u.zamieszkania && (this.rodzaj !== 'autobus' && this.rodzaj !== 'ciezarowka' || r.o.u.pol > 3.65)); if (this.cele && this.cele.length) { const n = this.cele[0], q = t.find(r => r.o === n.o); if (q) { t = [q]; this.cele.shift(); } } if (this.rodzaj === 'rower') t = t.filter(r => rowerMoze(r.o)); if (!t.length) t = wyjazdy(w, we); if (!t.length) { this.plan = null; return; }
    const wagi = t.map(r => (rodzajSkretu(we, r) === 'prosto' ? 2.2 : 1) * (wezly[drugi(r.o, w.id)].rodzaj === 'k' ? .25 : 1)); let q = Math.random() * wagi.reduce((a, b) => a + b, 0), i = 0; while ((q -= wagi[i]) > 0 && i < t.length - 1) i++; this.plan = lacznik(w, we, t[i]);
  }
  polozenie(dt) {
    let p = this.tor.at(this.s); const t = this.offC - this.off; { const mx = 2.1 * dt * Math.min(1, this.v / 4); this.off += kl(t, -mx, mx); } const s1 = this.tor.at(Math.min(this.tor.L, this.s + 1.4)), s0 = this.tor.at(Math.max(0, this.s - 1.4)); let k = Math.atan2(s1.z - s0.z, s1.x - s0.x); if (Math.hypot(s1.x - s0.x, s1.z - s0.z) < .3) k = p.k;
    const zm = Math.abs(t) > .03 ? kl(t * .1, -.16, .16) * Math.min(1, this.v / 4) : 0; this.x = p.x - Math.sin(k) * this.off; this.z = p.z + Math.cos(k) * this.off; this.k = dt ? kat(this.k + kat(k + zm - this.k) * Math.min(1, dt * 9)) : k;
    const G = this.G, U = G.userData; G.position.set(this.x, 0, this.z); G.rotation.y = -this.k; for (const w of U.kola) w.k.rotation.z -= this.v * dt / U.t.kolo; if (U.nadwozie && dt) U.nadwozie.rotation.z = lerp(U.nadwozie.rotation.z, kl(this.a, -5, 3) * .005, Math.min(1, dt * 5));
    const m = (ruch.t + this.nr * .13) % .76 < .4; U.lewy.visible = m && (this.kier < 0 || !!this.awar); U.prawy.visible = m && (this.kier > 0 || !!this.awar); U.stop.visible = this.a < -.7 || this.v < .15; U.refl.visible = true; U.snop.visible = pogoda.noc; if (U.nogi) pedaluj(U, this.v * dt); if (U.kog) U.kog.visible = (ruch.t * (this.rodzaj === 'plug' ? 1.4 : 3)) % 1 < .5;
  }
}
/* prostokąt pojazdu jako trzy koła — do wykrywania zderzeń */
function kola3(p) { const d = p.dl / 2 - p.sz / 2, c = Math.cos(p.k), s = Math.sin(p.k), r = p.sz / 2; return [[p.x + c * d, p.z + s * d, r], [p.x, p.z, r], [p.x - c * d, p.z - s * d, r]]; }
function wProstokacie(p, x, z, m) { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.k), s = Math.sin(p.k); return Math.abs(dx * c + dz * s) < p.dl / 2 + m && Math.abs(-dx * s + dz * c) < p.sz / 2 + m; }

/* punkt na trasie pojazdu d metrów przed jego środkiem */
function punktPrzed(p, d) { let t = p.tor, s = p.s + d; if (s <= t.L) return bokiem(t.at(s), p.off); s -= t.L; if (!t.we) { if (!p.plan) return null; t = p.plan; if (s <= t.L) return bokiem(t.at(s), 0); s -= t.L; } const n = pas(t.wy.o, t.wy.zw); return bokiem(n.at(s), 0); }
const bokiem = (q, b) => (b ? { x: q.x - Math.sin(q.k) * b, z: q.z + Math.cos(q.k) * b, k: q.k } : q);

/* pojazd przed nami na tym samym torze (z dalszym ciągiem trasy): [odstęp, prędkość] */
function lider(p) {
  const szuk = (t, s0, dod) => { let naj = null; const l = ruch.naTorze.get(t.id); if (l) for (const q of l) { if (q === p || q === p.omija || q.s <= s0) continue; if (p.rodzaj === 'karetka' && q.off > .7) continue; const d = q.s - s0 - q.dl / 2 - p.dl / 2 + dod; if (!naj || d < naj[0]) naj = [d, q.v, q]; } return naj; };
  let r = szuk(p.tor, p.s, 0); if (r) return r; let dod = p.tor.L - p.s, t = p.tor;
  if (!t.we) { t = p.plan; if (!t || dod > 75) return null; r = szuk(t, -1, dod); if (r) return r; dod += t.L; }
  /* inni jadący przez skrzyżowanie w tę samą ulicę */
  const w = ruch.wezel.get(t.w.id); if (w && p.tor.we) for (const q of w) if (q !== p && q.tor !== t && q.tor.we && q.tor.wy === t.wy) { const mr = p.tor.L - p.s, jr = q.tor.L - q.s; if (jr < mr || (jr === mr && q.nr < p.nr)) { const d = mr - jr - (q.dl + p.dl) / 2; if (d < 25 && (!r || d < r[0])) r = [Math.max(d, -.5), q.v, q]; } }
  if (r) return r; return szuk(pas(t.wy.o, t.wy.zw), -1, dod);
}
/* przewidywany łącznik gracza zbliżającego się do węzła: kierunkowskaz, potem trasa, potem na wprost */
function planGracza() { const g = ruch.graczPas; if (!g || !g.wezel) return null; const we = ramieOd(g.wezel, g.o), t = wyjazdy(g.wezel, we); if (!t.length) return null; const chce = gracz.kier < 0 ? 'lewo' : gracz.kier > 0 ? 'prawo' : 'prosto'; let r = t.find(e => rodzajSkretu(we, e) === chce); if (!r || !gracz.kier) { const n = ruch.graczTrasa && ruch.graczTrasa(g); if (n && t.includes(n) && !gracz.kier) r = n; } return lacznik(g.wezel, we, r || t.find(e => rodzajSkretu(we, e) === 'prosto') || t[0]); }
/* czy pojazd p może wjechać na skrzyżowanie; d = odległość do linii */
function mozeWjechac(p, d) {
  const L = p.plan, w = L.w, we = L.we; let cierpliwosc = p.czekal > 14;
  if (we.regula === 'swiatla') { const s = w.stan[we.grupa]; if (p.rodzaj !== 'karetka' && s !== 'zielone' && !(s === 'zolte' && d < drogaHam(p.v, 2.9))) return 'swiatla'; }
  if (we.regula === 'stop' && !p.zatrzymal) return 'stop';
  /* miejsce za skrzyżowaniem */
  const ln = ruch.naTorze.get(pas(L.wy.o, L.wy.zw).id); if (ln) { let m = 99, v = 9; for (const q of ln) if (q.s - q.dl / 2 < m) { m = q.s - q.dl / 2; v = q.v; } if (m < p.dl + 1.5 && v < 2.5) return 'miejsce'; }
  const srodek = we.regula === 'swiatla' && L.typ === 'lewo' && !(ruch.wezel.get(w.id) || []).some(q => q.tor.we === we), mojT = (d + L.L * .75) / Math.max(p.v, 3.6);
  /* pojazdy, które już są na skrzyżowaniu */
  for (const q of ruch.wezel.get(w.id) || []) { if (q === p || !q.tor.we) continue; if (w.rodzaj === 'r') { const z = zakres(q.tor, L); if (q.tor.we === we && q.s < 16) return 'zajete'; if (q.krazy) { const dk = ((Math.atan2(q.z - w.z, q.x - w.x) - we.kat) % TAU + TAU) % TAU; if (dk * RONDO_TOR < Math.max(16, 8 + q.v * 3) || dk > TAU - .35) return 'zajete'; } if (!z) continue; const w1 = naRondzieGrozi(q.tor, q.s, L); if (w1 !== null && w1 < Math.max(16, 8 + q.v * 3)) return 'zajete'; continue; } const z = zakres(q.tor, L); if (z && q.trzyma && q.s + q.dl / 2 < z[0] + 1) continue; if (z && q.s - q.dl / 2 < z[1] + .5) return 'zajete'; }
  const gw = wezelGracza(); if (gw === w && !gracz.duch && !graczOpuszcza(w)) { if (w.rodzaj === 'r') { const kg = Math.atan2(gracz.z - w.z, gracz.x - w.x), dk = ((kg - we.kat) % TAU + TAU) % TAU; if (dk < 1.5 + gracz.v * .09 && Math.hypot(gracz.x - w.x, gracz.z - w.z) < RONDO_R + 4 && (gracz.v > .3 || p.czekal < 7 || dk < .5)) return 'zajete'; } else { let bl = false; for (let s = 0; s < L.L; s += 1.5) { const e = L.at(s); if (wProstokacie(gracz, e.x, e.z, 1.15)) { bl = true; break; } } if (bl || (Math.abs(gracz.v) > 1.2 && !cierpliwosc)) return 'zajete'; } }
  /* zbliżający się z pierwszeństwem */
  if (w.rodzaj !== 'r') for (const r of w.ramiona) { if (r === we || !wolnoJechac(r.o, -r.zw)) continue; const t = pas(r.o, -r.zw);
    if (w.stan) { if (w.stan[r.grupa] === 'czerwone' || r.grupa !== we.grupa) continue; }
    for (const q of ruch.naTorze.get(t.id) || []) { if (!q.plan) continue; const dq = t.L - q.s; if (dq > 85 || !torySieTna(L, q.plan) || !maPierwszenstwo(q.plan, L)) continue; if (q.v < 1 && q.czekal > 1.5 && (q.blok === 'miejsce' || q.blok === 'swiatla' || q.blok === 'pieszy')) continue; const tq = dq / Math.max(q.v, 2.2); if (tq < mojT + 1.6 - kl((p.czekal - 9) * .12, 0, 2.4) && !srodek && !(q.v < .5 && cierpliwosc && p.nr < q.nr)) return 'pierwszenstwo'; } }
  const g = ruch.graczPas; if (w.rodzaj !== 'r' && g && g.wezel === w && g.o !== we.o) { const pg = planGracza(); if (pg && !srodek && torySieTna(L, pg) && maPierwszenstwo(pg, L) && !(w.stan && w.stan[pg.we.grupa] === 'czerwone')) { const dq = Math.max(0, g.d); if (dq < 85 && dq / Math.max(Math.abs(gracz.v), 2.2) < mojT + 1.8 && !(Math.abs(gracz.v) < .4 && p.czekal > 5)) return 'pierwszenstwo'; } }
  for (const t of ruch.tramy) if (t.blisko === w && L.typ !== 'prosto' && w.rodzaj !== 'r') return 'tramwaj';
  if (w.stan && L.typ !== 'prosto') { /* piesi na przejściu, w które skręcamy, zatrzymają nas dopiero przed pasami */ }
  return null;
}
/* ile metrów brakuje pojazdowi na rondzie do naszego wlotu (null = nas nie dotyczy) */
function naRondzieGrozi(tq, sq, L) { const w = L.w, p = tq.at(sq), kq = Math.atan2(p.z - w.z, p.x - w.x), wl = L.we.kat - .42; let d = ((kq - wl) % TAU + TAU) % TAU; if (d > 4.4) return d > TAU - .35 ? 0 : null; const m = d * RONDO_TOR, zost = tq.wyjscie - sq; return zost + 1 < m ? null : m; }
let _wg = null; const wezelGracza = () => _wg;
function graczOpuszcza(w) { const dx = gracz.x - w.x, dz = gracz.z - w.z; return dx * Math.cos(gracz.k) + dz * Math.sin(gracz.k) > w.promien * .55; }

/* początek strefy kolizji z autem jadącym z przeciwka (lub null, gdy wolne) */
function nadjezdzaZPrzeciwka(p, t) {
  let m = null; const dod = b => { const z = zakres(t, b); if (z) m = m ? [Math.min(m[0], z[0])] : [z[0]]; };
  for (const q of ruch.wezel.get(t.w.id) || []) if (q !== p && q.tor.we && q.tor.we !== t.we && q.tor.typ !== 'lewo') { const z = zakres(q.tor, t); if (z && q.s - q.dl / 2 < z[1]) dod(q.tor); }
  for (const r of t.w.ramiona) { if (r === t.we || r.grupa !== t.we.grupa) continue; for (const q of ruch.naTorze.get(pas(r.o, -r.zw).id) || []) { if (!q.plan || q.plan.typ === 'lewo') continue; const dq = q.tor.L - q.s; if (t.w.stan[r.grupa] !== 'zielone' && dq > drogaHam(q.v, 2.8)) continue; if (q.blok === 'miejsce' && q.v < .5) continue; if (dq / Math.max(q.v, 2.5) < 4.6) dod(q.plan); } }
  const g = ruch.graczPas; if (g && g.wezel === t.w && ramieOd(t.w, g.o) !== t.we && t.w.stan[ramieOd(t.w, g.o).grupa] !== 'czerwone') { const pg = planGracza(); if (pg && pg.typ !== 'lewo' && g.d / Math.max(Math.abs(gracz.v), 2.5) < 4.8 && !(Math.abs(gracz.v) < .3 && g.d > 3)) dod(pg); }
  if (_wg === t.w && gracz && !gracz.duch && !graczOpuszcza(t.w) && Math.cos(kat(gracz.k - t.we.kat)) > .5) { const pr = t.w.ramiona.find(r => r !== t.we && r.grupa === t.we.grupa); if (pr) dod(lacznik(t.w, pr, t.we)); }
  return m;
}
function krokPojazdu(p, dt) {
  if (p.upadek) { krokUpadkuR(p, dt, () => { const q = p.tor.at(p.s); return bokiem(q, p.off); }); return true; }  if (p.wrak) { p.recznie = null; p.poza = p.winny = false; return krokWraka(p, dt); } if (p.recznie) { p.recznie(dt); return true; }
  const t = p.tor, u = (p.naPasie ? t.o : t.wy.o).u; let v0 = u.limit / 3.6 * p.temper * (pogoda.rodzaj === 'snieg' ? .68 : pogoda.rodzaj === 'deszcz' ? .88 : pogoda.rodzaj === 'slonce' ? 1 : .8); if (p.rodzaj === 'plug') v0 = Math.min(v0, 8.4); if (p.vr) v0 = Math.min(v0, p.vr); if (p.vm !== undefined) v0 = Math.min(v0, p.vm); if (p.rodzaj === 'autobus' || p.rodzaj === 'ciezarowka') v0 *= .9; if (p.rodzaj === 'karetka') v0 *= 1.25;
  const fk = pogoda.rodzaj === 'snieg' ? .72 : 1; v0 = Math.min(v0, vNa(t, p.s) * fk * (p.rodzaj === 'karetka' ? 1.1 : 1)); if (p.naPasie && p.plan) { const d = t.L - p.s, vw = vNa(p.plan, 0) * fk; v0 = Math.min(v0, Math.sqrt(vw * vw + 2 * 1.6 * d)); }
  let a = 1.7 * (1 - Math.pow(p.v / Math.max(v0, .5), 4)); const hamuj = d => { a = Math.min(a, 1.7 * (1 - Math.pow(p.v / Math.max(v0, .5), 4)) - 1.7 * Math.pow((1.1 + p.v * .55 + p.v * p.v / (2 * Math.sqrt(1.7 * 2.6))) / Math.max(d, .2), 2)); };
  p.blok = null; const l = lider(p); if (l) { const [d, vl] = l, s = 1.9 + p.v * 1.25 + Math.max(0, p.v * (p.v - vl) / (2 * Math.sqrt(1.7 * 2.4))); a = Math.min(a, 1.7 * (1 - Math.pow(p.v / Math.max(v0, .5), 4) - Math.pow(s / Math.max(d, .3), 2))); if (d < 9 && vl < .5) p.blok = 'lider'; }
  if (p.naPasie) {
    const dl = t.L - p.s - p.dl / 2, d = dl + .2; p.zatrzymal = p.zatrzymal || (d < 2.6 && p.v < .12 && (p.stal += dt) > .7);
    if (p.plan) { const z = p.plan.we.z; p.kier = d < (p.vr ? 14 : 45) ? (p.plan.typ === 'prawo' ? 1 : p.plan.typ === 'lewo' && p.plan.w.rodzaj !== 'r' ? -1 : 0) : 0;
      if (d < Math.max(30, drogaHam(p.v, 1.9) + 14)) { let b = mozeWjechac(p, d); if (!b && z && d < drogaHam(p.v, 2) + 12 && kolidujePieszy(z, -1)) b = 'pieszy'; if (b && !(d < -1.2)) { hamuj(d); if (d < 9 && p.v < 1) p.czekal += dt; if (!p.blok) p.blok = b; } } if (p.v > 2.5) p.czekal = Math.max(0, p.czekal - dt * 2); }
    /* przejazd kolejowy */
    for (const q of PRZEJAZDY) if (q.o === t.o) { const sl = (t.zw > 0 ? q.s : t.o.L - q.s) - t.s0 - 5.6, e = sl - p.s - p.dl / 2; if (e > -.6 && e < 60) { if (q.stoj && e > -.4 && !(e < drogaHam(p.v, 4.5) - 2)) hamuj(e); else if (!q.zapory) { if (!p.stopTory && e < drogaHam(p.v, 1.8) + 14) { hamuj(e); if (e < 2.2 && p.v < .12 && (p.stalT = (p.stalT || 0) + dt) > .8) { p.stopTory = true; p.stalT = 0; } } } else if (l && l[1] < 1 && l[0] < e + 11 + p.dl && e < 12) hamuj(e); } else if (e < -8) p.stopTory = false; }
    /* zwężenie przy robotach */
    const Z = ZWEZENIE; if (t.o === Z.o) { const s = p.s + t.s0, so = t.zw > 0 ? s : t.o.L - s, w = so > Z.od - 16 && so < Z.do + 16; if (w) Z.w.add(p); else Z.w.delete(p); const prz = t.zw === 1 ? Z.od - 17 - so : so - Z.do - 17; let obcy = false; for (const q of Z.w) if (q !== p && (q === gracz ? gracz.zwZ : q.tor.zw) !== t.zw) obcy = true;
      if (t.zw === Z.zw && !w) for (const q of [...(ruch.naTorze.get(pas(Z.o, -Z.zw).id) || [])]) { const e = Z.od - (q.s + q.tor.s0); if (e > -5 && e < 48 && q.v > .6) obcy = true; } if (gracz && ruch.graczPas && ruch.graczPas.o === Z.o && ruch.graczPas.zw === -t.zw && t.zw === Z.zw && !w) { const e = Z.od - ruch.graczPas.sOs; if (e > -5 && e < 48 && gracz.v > .8) obcy = true; }
      if (prz > 0 && prz < 45 && obcy) hamuj(prz - p.dl / 2 + 2); p.offC = t.zw === Z.zw && so < Z.do + 13 && so > Z.od - 5 ? -3.7 : 0; if (w) v0 = Math.min(v0, 5.5); } else p.offC = 0;
    if (p.vr) p.offC = t.o === Z.o ? .9 : bokRoweru(t.o); else a = omijajRower(p, t, l, a); for (const e of PRZEJAZDY_R) if (e.o === t.o && e.jezdzcy.length && !p.vr) { const d = (t.zw > 0 ? e.s : t.o.L - e.s) - t.s0 - p.s - p.dl / 2 - 2.1; if (d > -.8 && d < drogaHam(p.v, 2) + 10 && !(d < drogaHam(p.v, 5.5) - 1) && kolidujeR(e, t.zw)) { hamuj(d); if (!p.blok) p.blok = 'pieszy'; } }
    if (t.o.u.tram && p.rodzaj === 'karetka') p.offC = -2.4; else if (p.rodzaj === 'karetka') p.offC = -1.7;
    const kar = ruch.karetka; if (kar && kar !== p && kar.naPasie && kar.tor.o === t.o) { const s1 = kar.tor.zw === t.zw ? p.s - kar.s : t.L - p.s - kar.s; p.karS = kar.v < .6 ? (p.karS || 0) + dt : 0; if (s1 > -6 && s1 < 55 && p.karS < 3) { p.offC = t.o.u.tram ? .75 : .85; v0 = Math.min(v0, 4); a = Math.min(a, p.v > 4 ? -1.8 : 0); if (s1 < 25 && p.v < 1.6) a = Math.min(a, -.5); } }
    /* zielona fala auta MGS: auta przed nim zjeżdżają do krawędzi i zwalniają */
    if (p.ustZ && !p.vr && t.o !== Z.o) { p.offC = t.o.u.tram ? .75 : .85; v0 = Math.min(v0, 6); }
    /* autobus zjeżdża na przystanek i czeka, aż wszyscy wsiądą */
    if (p.rodzaj === 'autobus') { const d = przystanki.auto(p, t.o.przyst, t.zw, p.s + t.s0); if (d !== null) hamuj(Math.max(.05, d + 1.1)); if (p.przO) p.offC = p.przO; if (p.kierB) p.kier = p.kierB; }
    /* radiowóz na sygnale albo policyjny stop */
    if (p.patV !== undefined && !p.vr && t.o !== Z.o) { p.offC = p.patO; if (p.patV < v0) v0 = p.patV; if (p.v > p.patV) a = Math.min(a, p.stopR > gra.czas ? -6.5 : -3.4); if (!p.patV) a = Math.min(a, -.6); } if (p.grzT > gra.czas) v0 *= .8;
  } else { p.kier = t.w.rodzaj === 'r' ? (p.s > t.wyjscie - 9 ? 1 : 0) : t.typ === 'prawo' ? 1 : t.typ === 'lewo' ? -1 : 0; p.offC = p.rodzaj === 'karetka' ? -1 : p.vr ? (t.typ === 'lewo' ? .3 : .9) : 0; p.omija = null;
    const z = t.wy.z; if (z) { const d = t.L - 6.6 - p.s - p.dl / 2; if (d > -1 && d < drogaHam(p.v, 2) + 9 && kolidujePieszy(z, 1)) { hamuj(d); p.blok = 'pieszy'; } }
    /* skręt w lewo na światłach: czekamy na środku, aż przejadą pojazdy z przeciwka */
    p.trzyma = false; if (t.w.stan && t.typ === 'lewo' && !p.przeszedl) { const n = nadjezdzaZPrzeciwka(p, t); if (n) { const d = n[0] - p.s - p.dl / 2 - .4; if (d > -1.2) { hamuj(d); p.trzyma = true; p.blok = 'lewoskret'; } else p.przeszedl = true; } else if (p.s + p.dl / 2 > t.L * .3) p.przeszedl = true; }
    /* na rondzie trzymamy odstęp od auta przed nami na obwiedni */
    if (t.w.rodzaj === 'r') { const kp = Math.atan2(p.z - t.w.z, p.x - t.w.x), zost = t.wyjscie - p.s; for (const q of ruch.wezel.get('R') || []) if (q !== p && q.tor !== t && q.s < q.tor.wyjscie + q.dl * .7) { let dk = ((kp - Math.atan2(q.z - t.w.z, q.x - t.w.x)) % TAU + TAU) % TAU; if (dk > 3 || (dk < .06 && p.wjazd < q.wjazd)) continue; const m = dk * RONDO_TOR; if (m > zost + 3 || (q.s < q.tor.wejscie - 3 && q.wjazd > p.wjazd)) continue; const g = m - (p.dl + q.dl) / 2, st = 1.4 + p.v * .9 + Math.max(0, p.v * (p.v - q.v) / 4); a = Math.min(a, 1.7 * (1 - Math.pow(st / Math.max(g, .3), 2))); } }
    /* w tarczy skrzyżowania przepuszczamy tych, którzy wjechali wcześniej */
    for (const q of ruch.wezel.get(t.w.id) || []) if (q !== p && q.tor !== t && q.tor.we && q.wjazd < p.wjazd) { const z = zakres(t, q.tor), zq = zakres(q.tor, t); if (!z || !zq || t.wy === q.tor.wy) continue; if (q.s - q.dl / 2 < zq[1] && p.s + p.dl / 2 < z[0] + 1.5) { if (t.w.rodzaj === 'r' || q.trzyma) continue; hamuj(z[0] - p.s - p.dl / 2 - .6); } }
  }
  /* gracz, tramwaj i piesi poza przejściem — sprawdzamy punkty na własnej trasie */
  const zas = Math.min(48, 7 + drogaHam(p.v, 2.2) + p.v * .9), obce = []; if (gracz && !gracz.duch && Math.hypot(gracz.x - p.x, gracz.z - p.z) < zas + 9) obce.push(gracz); for (const q of ruch.goscie) if (Math.hypot(q.x - p.x, q.z - p.z) < zas + 9) obce.push(q); for (const q of ruch.leza) if (Math.hypot(q.x - p.x, q.z - p.z) < zas + 4) obce.push(q); for (const q of ruch.auta) if (q.wrak && q !== p && Math.hypot(q.x - p.x, q.z - p.z) < zas + 9) obce.push(q); for (const e of ruch.tramy) for (const c of e.czl) if (Math.hypot(c.x - p.x, c.z - p.z) < zas + 9) obce.push(c);
  if (!p.naPasie) for (const q of ruch.wezel.get(t.w.id) || []) if (q !== p && q.tor !== t && q.wjazd < p.wjazd && Math.hypot(q.x - p.x, q.z - p.z) < 16) obce.push(q);
  for (const q of ruch.zwierz) if (Math.hypot(q.x - p.x, q.z - p.z) < zas + 5) obce.push(q);
  if (gra.crash) { if (p.nieuw) obce.length = 0; else for (const q of ruch.piesi) if (q.jest && !q.upadek && Math.abs(q.x - p.x) < zas && Math.abs(q.z - p.z) < zas) obce.push({ x: q.x, z: q.z, k: 0, dl: .9, sz: .9, v: 0 }); }
  if (obce.length || ruch.pieszyLuzem) { let st = 0; for (let d = p.dl / 2 + .5; d < p.dl / 2 + zas && !st; d += 1.2) { const e = punktPrzed(p, d); if (!e) break; for (const q of obce) if (wProstokacie(q, e.x, e.z, p.sz / 2 + .12)) { st = d - p.dl / 2; const vz = Math.max(0, (q.v || 0) * Math.cos(q.k - e.k)); p.zaGraczem = q === gracz; const s = 1.7 + p.v * .9 + Math.max(0, p.v * (p.v - vz) / (2 * Math.sqrt(1.7 * 3))); a = Math.min(a, 1.7 * (1 - Math.pow(s / Math.max(st - .6, .25), 2))); p.blok = p.blok || 'przeszkoda'; break; } } if (!st) p.zaGraczem = false; } else p.zaGraczem = false;
  if (p.naPasie && t.o === ZWEZENIE.o && p.off < -.4) a = Math.min(a, p.v > 5.5 ? -1.2 : a);
  if (p.vm === 0) a = Math.min(a, -2.6); if (p.kierS) p.kier = p.kierS;
  const mxh = pogoda.rodzaj === 'snieg' ? 4.6 : 7.5; a = kl(a, -mxh, 2.2); p.a += (a - p.a) * Math.min(1, dt * 7); p.v = Math.max(0, p.v + p.a * dt); if (p.v < .06 && a < .05) p.v = 0;
  p.s += p.v * dt;
  if (p.s >= p.tor.L) { p.s -= p.tor.L; if (p.naPasie) { if (!p.plan) return false; p.tor = p.plan; p.plan = null; p.wjazd = ++ruch.licznik; p.przeszedl = false; p.czekal = 0; p.zatrzymal = false; p.stal = 0; ZWEZENIE.w.delete(p); } else { p.tor = pas(p.tor.wy.o, p.tor.wy.zw); p.zaplanuj(); } }
  p.polozenie(dt); p.bezruch = p.v < .2 ? (p.bezruch || 0) + dt : 0; return true;
}
ruch.licznik = 0;

/* ---------- wpuszczanie i usuwanie pojazdów wokół gracza ---------- */
function wpusc(rodzaj, dmin, dmax) {
  /* Porsche ma być widać: najpierw szuka się miejsca przed maską gracza */ const widac = !rodzaj && suv.brak();
  for (let n = 0; n < (widac ? 70 : 30); n++) { const o = losEl(odcinki), zw = Math.random() < .5 ? 1 : -1; if (!wolnoJechac(o, zw) || o.u.zamieszkania || rodzaj === 'rower' && !rowerMoze(o) || wezelPoczatku(o, zw).rodzaj === 'k' && Math.random() < .5) continue; if ((rodzaj === 'autobus' || rodzaj === 'ciezarowka') && o.u.pol < 3.7) continue; const t = pas(o, zw), s = losuj(6, t.L - 24), p = t.at(s), d = Math.hypot(p.x - gracz.x, p.z - gracz.z); if (d < dmin || d > dmax || wspolny.zajete(p.x, p.z, 26) || widac && n < 45 && suv.zaPlecami(p)) continue; if (o === ZWEZENIE.o && Math.abs((zw > 0 ? s + t.s0 : o.L - s - t.s0) - (ZWEZENIE.od + ZWEZENIE.do) / 2) < 40) continue; if (PRZEJAZDY.some(q => q.o === o && Math.hypot(q.x - p.x, q.z - p.z) < 18)) continue;
    if ((ruch.naTorze.get(t.id) || []).some(q => Math.abs(q.s - s) < 17 + q.dl)) continue; const c = new Pojazd(o, zw, s, rodzaj); c.v = Math.min(c.vr || o.u.limit / 3.6 * .7, vNa(t, s)); ruch.auta.push(c); indeksuj(); return c; }
  return null;
}
function usun(p) { if (p.klucz) wspolny.usuwa(p); if (p.rodzaj === 'rower') naRower(p); scena.remove(p.G); if (p.G.userData.osoba) rowerzysci.delete(p.G.userData.osoba); wyklep(p.G.userData); ruch.leza.delete(p); ZWEZENIE.w.delete(p); if (ruch.karetka === p) ruch.karetka = null; const i = ruch.auta.indexOf(p); if (i >= 0) ruch.auta.splice(i, 1); }
function indeksuj() { ruch.naTorze.clear(); ruch.wezel.clear(); for (const p of ruch.auta) { if (p.poza) continue; const t = p.tor; if (!ruch.naTorze.has(t.id)) ruch.naTorze.set(t.id, []); ruch.naTorze.get(t.id).push(p); if (t.we) { if (!ruch.wezel.has(t.w.id)) ruch.wezel.set(t.w.id, []); ruch.wezel.get(t.w.id).push(p); } } }

/* ---------- tramwaj ---------- */
function nowyTramwaj(kt, s) {
  const tor = TRAM.tory[kt], t = { kt, tor, s, v: 0, czl: [], postoj: 0, dl: 28 }; for (let i = 0; i < 3; i++) { const m = czlonSzynowy('tram', i, 3); scena.add(m); t.czl.push({ m, dl: 9, sz: 2.4, x: 0, z: 0, k: 0, v: 0 }); }
  t.stopy = ['B', 'C'].map(id => { const w = wezly[id]; let b = 0, m = 1e9; for (let q = 0; q < tor.L; q += 1) { const p = tor.at(q), d = Math.hypot(p.x - w.x, p.z - w.z); if (d < m) { m = d; b = q; } } const k = tor.at(b).k, r = w.ramiona.reduce((a, e) => (Math.cos(e.kat - k) < Math.cos(a.kat - k) ? e : a)); return { w, s: b - r.S - .6, srodek: b, g: r.grupa }; });
  t.wezly = ['A', 'B', 'C', 'D'].map(id => { const w = wezly[id]; let b = 0, m = 1e9; for (let q = 0; q < tor.L; q += 1) { const p = tor.at(q), d = Math.hypot(p.x - w.x, p.z - w.z); if (d < m) { m = d; b = q; } } return { w, s: b }; }); t.przyst = kt === 0 ? [74, tor.L - 60] : [tor.L * .42, 90]; ruch.tramy.push(t); return t;
}
function krokTramwaju(t, dt) {
  const przod = t.s, tor = t.tor; let v0 = pogoda.rodzaj === 'snieg' ? 8 : 10.5, a; const st = d => { if (d > -1) v0 = Math.min(v0, Math.sqrt(Math.max(0, 2 * 1.1 * (d - .5)))); };
  for (const q of t.stopy) { const d = q.s - przod, s = q.w.stan[q.g]; if (d > -1 && d < 60 && s !== 'zielone' && !(s === 'zolte' && d < 12)) st(d); else if (d > -1 && d < 30 && (ruch.wezel.get(q.w.id) || []).some(e => e.tor.we && !e.trzyma && (e.tor.we.grupa !== q.g || e.tor.typ === 'lewo'))) st(d); } if (t.postoj > 0) { t.postoj -= dt; v0 = 0; } else for (const p of t.przyst) { const d = p - przod; if (d > 0 && d < 60 && t.ost !== p) { st(d); if (d < 1.4 && t.v < .4) { t.postoj = 7; t.ost = p; } } } st(tor.L - przod);
  const szer = 1.45; for (let d = 1; d < 9 + drogaHam(t.v, 1.4); d += 1.5) { const p = tor.at(przod + d); let bl = gracz && !gracz.duch && wProstokacie(gracz, p.x, p.z, szer); if (!bl) for (const q of [...ruch.goscie, ...ruch.auta]) if (Math.abs(q.x - p.x) < 9 && Math.abs(q.z - p.z) < 9 && wProstokacie(q, p.x, p.z, szer - .25)) { bl = true; break; } if (bl) { st(d - 1); if (gracz && wProstokacie(gracz, p.x, p.z, szer)) { t.dzwon = (t.dzwon || 0) - dt; if (t.dzwon <= 0) { t.dzwon = 2.4; ruch.zdarzenia.push({ typ: 'dzwonek', x: p.x, z: p.z }); } } break; } }
  a = v0 > t.v ? .9 : -2.6; t.v = Math.max(0, a > 0 ? Math.min(v0, t.v + a * dt) : Math.max(v0, t.v + a * dt)); t.s += t.v * dt; t.blisko = null; for (const q of t.wezly) { const d = q.s - t.s; if (d < 18 + t.v * 3.6 && d > -t.dl - 6 && !(q.w.stan && q.w.stan[t.stopy.find(e => e.w === q.w).g] !== 'zielone' && d > 8)) t.blisko = q.w; }
  if (t.s > tor.L - 1.6) { t.konc = (t.konc || 0) + dt; if (t.konc > 9) { t.konc = 0; t.kt = 1 - t.kt; t.tor = TRAM.tory[t.kt]; const n = nowyTramwaj(t.kt, t.dl + 1); ruch.tramy.pop(); t.czl.forEach(c => scena.remove(c.m)); Object.assign(t, n, { konc: 0 }); } }
  t.czl.forEach((c, i) => { const s = t.s - 4.6 - i * 9.25, p = t.tor.at(s + 3), q = t.tor.at(s - 3); c.x = (p.x + q.x) / 2; c.z = (p.z + q.z) / 2; c.k = Math.atan2(p.z - q.z, p.x - q.x); c.v = t.v; c.m.position.set(c.x, .02, c.z); c.m.rotation.y = -c.k; });
}
/* ---------- pociąg i rogatki ---------- */
function krokPociagu(dt) {
  const P = ruch.pociag; if (!P.czl.length) for (let i = 0; i < 5; i++) { const m = czlonSzynowy('pociag', i, 5); m.visible = false; scena.add(m); P.czl.push({ m, dl: 19, sz: 2.9, x: 1e4, z: 1e4, k: 0, v: 0 }); }
  if (!P.jedzie) { P.czas -= dt; if (P.czas <= 0) { P.jedzie = true; P.kier = Math.random() < .5 ? 1 : -1; P.s = P.kier > 0 ? 10 : KOLEJ.L - 10; } } else { P.s += P.kier * (P.cofa ? -21 : 21) * dt; if (P.cofa ? P.s < 0 : P.kier > 0 ? P.s > KOLEJ.L + 100 : P.s < -100) { P.jedzie = false; P.czas = losuj(45, 90); } }
  P.czl.forEach((c, i) => { const s = P.s - P.kier * (10 + i * 19.4), w = P.jedzie && s > 2 && s < KOLEJ.L - 2; c.m.visible = w; if (!w) { c.x = 1e4; return; } const p = KOLEJ.at(s + 6), q = KOLEJ.at(s - 6); c.x = (p.x + q.x) / 2; c.z = (p.z + q.z) / 2; c.k = Math.atan2(p.z - q.z, p.x - q.x) + (P.kier < 0 ? Math.PI : 0); c.v = 21; c.m.position.set(c.x, torY(s), c.z); c.m.rotation.y = -c.k; });
  for (const q of PRZEJAZDY) { const d = (q.sl - P.s) * P.kier, zam = P.jedzie && (P.cofa ? d > -290 && d < 8 : d < 21 * (q.zapory ? 15 : 7) && d > -105); if (zam && !q.zamkniety) ruch.zdarzenia.push({ typ: 'rogatki', q }); q.zamkniety = zam; q.stan = kl(q.stan + (zam ? dt : -dt) / 5, 0, 1); /* wolno ruszyć dopiero, gdy szlaban jest całkiem w górze */ q.stoj = zam || !!q.zapory && q.stan > .41; const op = kl(q.stan * 1.7 - .7, 0, 1); q.szlabany.forEach(r => { r.rotation.x = (1 - op) * 1.38; const e = r.userData.prz; if (e) { const on = op > .5 && gracz && Math.hypot(gracz.x - q.x0, gracz.z - q.z0) > 4.3 && !gracz.duch; if (on !== e.jest) { if (!on || !kola3(gracz).some(([x, z, w]) => wypchnij({ ...e, x: e.x0 }, x, z, w))) { e.jest = on; e.x = on ? e.x0 : 1e6; } } } }); const m = Math.floor(ruch.t * 1.6) % 2; q.lampy.forEach((l, i) => { if (q.zapory && q.stoj && i === m) l.color.setRGB(2.4, .12, .06); else l.color.setRGB(.16, .02, .015); }); }
}
/* ---------- piesi ---------- */
class Pieszy {
  constructor(i) { this.i = i; this.sk = losuj(.9, 1.06); this.tempo = losuj(1.05, 1.6); this.faza = Math.random() * 9; ubierz(i); this.wylosuj(true); }
  wylosuj(start) {
    if (this.zebra) this.zebra.osoby.delete(this); this.zebra = null; this.ob = null; this.rea = null; this.px = this.nx = undefined; const gx = gracz ? gracz.x : 0, gz = gracz ? gracz.z : 0; this.jest = false;
    for (let n = 0; n < 24; n++) { const o = losEl(odcinki); if (!o.u.chodnik) continue; const s = losuj(24, o.L - 24), p = o.os.at(s), d = Math.hypot(p.x - gx, p.z - gz); if (d > 170 || (!start && d < 60)) continue; Object.assign(this, { o, s, kier: Math.random() < .5 ? 1 : -1, str: Math.random() < .5 ? 1 : -1, stan: 'idzie', czas: 0, jest: true }); this.bok = this.str * (o.u.pol + this.odst()); return; }
  }
  odst() { return this.od || (this.od = losuj(1.15, 1.95)); }
  krok(dt) {
    this.dtR = dt; this.f0 = this.faza; if (this.ob && this.ob.czeka && !this.upadek) dt = 0; /* linia czeka, aż pieszy obejdzie auto */
    if (!this.upadek && (gra.crash && gra.stan !== 'menu' ? crash.osoba(this, dt) : reaguje(this, dt))) return; if (this.wlasny) { this.wlasny(dt); if (this.wlasny || !this.upadek) return; } if (this.upadek) return krokUpadku(this, dt); if (this.stan === 'stoi') { if (gracz && Math.hypot(this.x - gracz.x, this.z - gracz.z) > 90) this.wylosuj(); return; }
    if (!this.jest) { if (Math.random() < dt * .5) this.wylosuj(); return; } const o = this.o; let v = 0, k;
    if (this.stan === 'idzie') { v = this.tempo; this.s += this.kier * v * dt; k = o.os.at(this.s).k + (this.kier < 0 ? Math.PI : 0); let cel = this.str * (o.u.pol + (o.przyst ? przystanki.odst(this) : this.od)), szyb = 2; if (this.strach > 0) { this.strach -= dt; cel = this.str * (o.u.pol + CHOD - .15); szyb = 6; v = 3.6; this.s += this.kier * (v - this.tempo) * dt; } else if (gracz && !gracz.duch && Math.abs(gracz.v) > 5) { const dx = this.x - gracz.x, dz = this.z - gracz.z, wz = (dx * Math.cos(gracz.kv) + dz * Math.sin(gracz.kv)) * Math.sign(gracz.v), po = Math.abs(-dx * Math.sin(gracz.kv) + dz * Math.cos(gracz.kv)); if (wz > 0 && wz < Math.abs(gracz.v) * 1.3 && po < 1.7) this.strach = 1.2; } this.bok += (cel - this.bok) * Math.min(1, dt * szyb); const w = wezly[this.kier > 0 ? o.b : o.a], r = w && ramieOd(w, o); if (!r) { /* nie stoi przy żadnej prawdziwej ulicy: zaczyna od nowa gdzie indziej */ this.wylosuj(); return; } const kon = r.z ? r.z.s : this.kier > 0 ? o.L - r.S : r.S; if ((kon - this.s) * this.kier < losuj(-1, .4)) { if (r.z) { this.zebra = r.z; r.z.osoby.add(this); this.stan = 'czeka'; this.czas = 0; this.cierp = losuj(.7, 2); this.s = kon + losuj(-1.2, 1.2); } else this.kier *= -1; } }
    else if (this.stan === 'czeka') { this.czas += dt; const cel = this.str * (o.u.pol + .55); this.bok += (cel - this.bok) * Math.min(1, dt * 3); v = Math.abs(cel - this.bok) > .1 ? .8 : 0; k = o.os.at(this.s).k - this.str * Math.PI / 2; const z = this.zebra, w = z.w; let moze = this.czas > this.cierp; if (w.stan) moze = moze && w.pieszyIdzie && w.pieszyIdzie[z.r.grupa]; else moze = moze && !this.nadjezdza(z); if (moze) { this.stan = 'przechodzi'; this.dok = -this.str; this.czas = 0; } else if (this.czas > 45) { if (this.zebra) this.zebra.osoby.delete(this); this.zebra = null; this.stan = 'idzie'; this.kier *= -1; } }
    else { v = this.tempo * 1.06; this.czas += dt; let bl = false; for (const p of [gracz, ...ruch.goscie, ...ruch.auta]) if (p && Math.abs(p.v) > .4) { const q = this.miejsce(this.bok + this.dok * 1.5); if (Math.abs(p.x - this.x) < 9 && Math.abs(p.z - this.z) < 9 && wProstokacie(p, q.x, q.z, .5)) bl = true; } if (bl) v = 0; this.bok += this.dok * v * dt; k = o.os.at(this.s).k + this.dok * Math.PI / 2; if (this.bok * this.dok > o.u.pol + 1) { if (this.zebra) this.zebra.osoby.delete(this); this.zebra = null; this.str = this.dok; this.stan = 'idzie'; const srod = this.s < o.L / 2 ? 1 : -1; this.kier = srod; this.s += srod * 1.5; } }
    const p = this.miejsce(this.bok); this.x = p.x; this.z = p.z; this.k = this.k === undefined ? k : kat(this.k + kat(k - this.k) * Math.min(1, dt * 6)); this.v = v; this.faza += v * dt * tempoKrokow(v); postawPieszego(this, v, .14 * wysChodnika(this.x, this.z));
    if (gracz && !this.rez && Math.hypot(this.x - gracz.x, this.z - gracz.z) > 200) this.wylosuj();
  }
  miejsce(b) { const p = this.o.os.at(this.s); return { x: p.x - Math.sin(p.k) * b, z: p.z + Math.cos(p.k) * b }; }
  /* czy nadjeżdża auto, które nie zdąży łagodnie wyhamować */
  nadjezdza(z) { for (const p of [...ruch.auta, ...ruch.goscie, ...(gracz ? [gracz] : [])]) { const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz); if (d > 60 || Math.abs(p.v) < .7) continue; const wz = (dx * Math.cos(p.k) + dz * Math.sin(p.k)); if (wz < -p.dl / 2 || Math.abs(-dx * Math.sin(p.k) + dz * Math.cos(p.k)) > 8 + d * .12) continue; if (d - p.dl / 2 - 3 < drogaHam(p.v, 2.7 * szalony.sliskosc()) + 1.5) return true; } return false; }
}

/* ---------- start, krok, sprzątanie ---------- */
function uruchomRuch(ile, piesi, opcje) {
  opcje = opcje || {}; zatrzymajRuch(); ruch.cel = ile; ruch.celPieszych = Math.min(LUDZIE_N, piesi); ruch.t = 0; ruch.opcje = opcje; ruch.karCzas = opcje.karetka ? losuj(35, 60) : 1e9; ruch.pociag = ruch.pociag || { czl: [] }; Object.assign(ruch.pociag, { jedzie: false, czas: opcje.kolej ? opcje.kolejCzas || 9 : losuj(40, 80) });
  if (!ruch.zebry.length) przygotujZebry(); if (!ludzie) przygotujLudzi(); indeksuj();
  if (pogoda.rodzaj === 'snieg' && ile) { wpusc('plug', 35, 130); wpusc('plug', 90, 300); } for (let r = 80; ile && r < 240 && suv.brak(); r += 40) wpusc(undefined, 28, r); for (let i = 0; i < ile; i++) wpusc(Math.random() < .06 ? 'autobus' : Math.random() < .06 ? 'ciezarowka' : undefined, 32, 230);
  nowyTramwaj(0, 120); nowyTramwaj(1, 260); for (let i = 0; i < LUDZIE_N; i++) { if (i < ruch.celPieszych) ruch.piesi.push(new Pieszy(i)); else ukryjCzlowieka(i); }
  pustRowery(opcje);
}
function zatrzymajRuch() { przystanki.koniec(); poscig.odNowa(); szalony.schowaj(); wspolny.koniec(); wspolny.cicho = true; while (ruch.auta.length) usun(ruch.auta[0]); wspolny.cicho = false; sprzatnijRowery(); ruch.celR = 0; ruch.tramy.forEach(t => t.czl.forEach(c => scena.remove(c.m))); ruch.tramy.length = 0; ruch.zebry.forEach(z => z.osoby.clear()); for (const p of ruch.piesi) if (p.zebra && p.zebra.osoby) p.zebra.osoby.delete(p); /* także pasy w Łodzi: inaczej auta czekałyby na pieszych, których już nie ma */ ruch.piesi.length = 0; ruch.leza.clear(); ZWEZENIE.w.clear(); ruch.karetka = null; PRZEJAZDY.forEach(q => { q.zamkniety = false; q.stan = 0; }); }
let _tSnieg = 0, _tDos = 0, _tUp = 0;
function krokRuchu(dt) {
  ruch.t += dt; aktualizujSwiatla(dt); _wg = gracz ? wezelW(gracz.x, gracz.z) : null; ruch.graczPas = gracz && !gracz.duch ? pasGracza() : null;
  const Z = ZWEZENIE; if (ruch.graczPas && ruch.graczPas.o === Z.o && ruch.graczPas.sOs > Z.od - 12 && ruch.graczPas.sOs < Z.do + 12) { gracz.zwZ = ruch.graczPas.zwK; Z.w.add(gracz); } else Z.w.delete(gracz);
  indeksuj(); wspolny.naPasach(); krokRowerow(dt); for (const p of ruch.auta.slice()) { if (p.obcy) { wspolny.obcy(p, dt); continue; } if (!krokPojazdu(p, dt)) { usun(p); continue; } if (p.wrak && p.wrak.trwaly) continue; const d = Math.hypot(p.x - gracz.x, p.z - gracz.z); const sc = p.scenka && d < 420 && !p.wrak; if (!sc && (d > (p.rodzaj === 'plug' ? 340 : 270) || (p.bezruch > 60 && d > 70))) { if (d < 270 || !wspolny.oddaj(p)) usun(p); } else if (p.wrak && !p.wrak.wraca && !gra.crash && (p.wrak.t > 9 || p.wrak.lezy > 75) && (d > 75 || p.wrak.lezy > 75 && !p.wrak.zostaje || d > 22 && (p.x - gracz.x) * Math.cos(gracz.k) + (p.z - gracz.z) * Math.sin(gracz.k) < 0)) usun(p); else if (p.zaGraczem && p.v < .3 && d < 16 && gracz.v < .3 && gra.stan === 'jazda' && Math.random() < dt * .1) dzwiek.klaks(d); }
  _tDos -= dt; if (_tDos <= 0) { _tDos = .4; const r = ruch.auta.filter(p => p.vr).length, n = ruch.auta.filter(p => p.rodzaj !== 'plug' && !(p.obcy && p.dal > 240) && !(p.wrak && (gra.crash || p.wrak.trwaly))).length - r; if (r < ruch.celR) wpusc('rower', 60, 220); if (n < ruch.cel) wpusc(Math.random() < .07 ? 'autobus' : Math.random() < .06 ? 'ciezarowka' : undefined, 95, 235); if (pogoda.rodzaj === 'snieg' && ruch.auta.filter(p => p.rodzaj === 'plug').length < 2) wpusc('plug', 60, 220); }
  ruch.karCzas -= dt; if (ruch.karCzas < 0 && !ruch.karetka) wezwijKaretke();
  for (const t of ruch.tramy) krokTramwaju(t, dt); krokPociagu(dt); przystanki.krok(dt); for (const p of ruch.piesi) p.krok(dt); fizyka.krok(dt); ludzieGotowi();
  if (pogoda.rodzaj === 'snieg') { for (const p of ruch.auta) if (p.rodzaj === 'plug') for (const b of [-1, 0, 1]) maluSnieg(p.x + Math.cos(p.k) * 4 - Math.sin(p.k) * b, p.z + Math.sin(p.k) * 4 + Math.cos(p.k) * b, 1.3, 18); _tSnieg += dt; _tUp += dt; if (_tSnieg > 3) { _tSnieg = 0; const D = mapaSniegu.image.data; for (let i = 0; i < D.length; i++) if (D[i] < 150) D[i]++; } if (_tUp > .35) { _tUp = 0; mapaSniegu.needsUpdate = true; } }
}
function wezwijKaretke() { const g = ruch.graczPas; ruch.karCzas = 8; if (!g || g.o.u.zamieszkania) return; const l = pas(g.o, g.zw), s = g.s - l.s0 - 75; let o = g.o, zw = g.zw, S = s; if (s < 4) { const w = wezelPoczatku(g.o, g.zw), r = w.ramiona.filter(q => q.o !== g.o && wolnoJechac(q.o, -q.zw) && !zakazSkretu(w, q, ramieOd(w, g.o))); if (!r.length) return; const q = losEl(r); o = q.o; zw = -q.zw; S = Math.max(5, pas(o, zw).L - 60); } const t = pas(o, zw); if ((ruch.naTorze.get(t.id) || []).some(q => Math.abs(q.s - S) < 12)) return; const c = new Pojazd(o, zw, S, 'karetka'); if (o !== g.o) c.plan = lacznik(t.doWezla, ramieOd(t.doWezla, o), ramieOd(t.doWezla, g.o)); c.v = 9; ruch.auta.push(c); ruch.karetka = c; ruch.karCzas = losuj(70, 110); }
/* na jakim pasie jest gracz: zw = kierunek, w którym auto jest zwrócone; d = odległość do linii zatrzymania */
function pasGracza() { const n = najblizszaDroga(gracz.x, gracz.z, gracz.k, 26); if (!n || _wg) return null; const zw = Math.cos(kat(gracz.k - n.k)) >= 0 ? 1 : -1, s = zw > 0 ? n.s : n.o.L - n.s, bok = n.bok * zw, w = wezelKonca(n.o, zw); return { o: n.o, zw, zwK: zw, s, sOs: n.s, bok, odl: n.odl, k: n.k, wezel: w.rodzaj === 'k' ? null : w, d: n.o.L - ramieOd(w, n.o).S - s - gracz.dl / 2 }; }
