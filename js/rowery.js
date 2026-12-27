/* ============================================================
   ROWERZYŚCI — jadą prawą stroną jezdni i drogą dla rowerów,
   a przez ulicę przejeżdżają czerwonym przejazdem.
   ============================================================ */
'use strict';
const PRZEJAZDY_R = [['H', 'J', .52], ['T', 'D', .6], ['G', 'C', .5]].map(([a, b, f]) => { const { o, zw } = odcinekMiedzy(a, b); return { o, s: zw > 0 ? o.L * f : o.L * (1 - f), jezdzcy: [] }; });
const ROWER_DL = 1.8;
/* ---------- model: rama, koła, rowerzysta z pracującymi nogami ---------- */
const geoRower = {}, STROJE = [[0xc4161c, 0x1d2935], [0xf2b705, 0x2a2d31], [0x1c5fd0, 0x39424c], [0x14803f, 0x4a4038], [0xe9e7e0, 0x26303d]];
function rura(P, a, b, r, kol) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), g = new THREE.CylinderGeometry(r, r, l, 7), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(d[0] / l, d[1] / l, d[2] / l)); P.siatka(g, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1)), kol); }
function kulaP(P, x, y, z, a, b, c, kol) { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(a, b, c); P.siatka(g, new THREE.Matrix4().makeTranslation(x, y, z), kol); }
function zrobRower() {
  const nr = Math.floor(Math.random() * STROJE.length), [kur, sp] = STROJE[nr], ra = [0x23272b, 0x8c2f39, 0x2f6f8f][nr % 3]; if (!geoRower[nr]) {
    const K = new Partia(); { const g = new THREE.TorusGeometry(.32, .024, 6, 22); K.siatka(g, new THREE.Matrix4(), 0x1b1d1f); K.siatka(new THREE.TorusGeometry(.295, .012, 5, 20), new THREE.Matrix4(), 0xb9bec2); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; rura(K, [Math.cos(a) * .29, Math.sin(a) * .29, 0], [-Math.cos(a) * .29, -Math.sin(a) * .29, 0], .005, 0xb9bec2); } }
    const P = new Partia(), T = [-.52, .34, 0], S = [-.2, .82, 0], C = [-.06, .33, 0], G = [.36, .84, 0], F = [.54, .34, 0]; for (const [a, b] of [[T, C], [T, S], [C, S], [S, G], [C, G]]) rura(P, a, b, .019, ra); rura(P, F, [.34, .98, 0], .018, ra); rura(P, [.34, .98, -.26], [.34, .98, .26], .014, 0x23272b); rura(P, S, [-.23, .93, 0], .016, 0xb9bec2); pudloP(P, -.24, .92, 0, .24, .05, .13, 0x16181a); for (const x of [T, F]) for (let i = 0; i < 6; i++) { const a = .15 + i * .32, b = a + .32; rura(P, [x[0] + Math.cos(a) * .36, .34 + Math.sin(a) * .36, 0], [x[0] + Math.cos(b) * .36, .34 + Math.sin(b) * .36, 0], .012, 0x3a3f44); } pudloP(P, -.62, .6, 0, .04, .05, .05, 0xd21f1f); pudloP(P, .46, .84, 0, .06, .06, .06, 0xf4f0dc);
    const N = new Partia(); for (const z of [-1, 1]) { const c = z * .17; rura(N, [0, 0, z * .045], [c, 0, z * .06], .011, 0xb9bec2); pudloP(N, c, -.012, z * .115, .09, .024, .09, 0x23272b); } rura(N, [0, 0, -.06], [0, 0, .06], .016, 0x3a3f44); { const g = new THREE.TorusGeometry(.085, .008, 5, 20); N.siatka(g, new THREE.Matrix4().makeTranslation(0, 0, .045), 0x8d9093); } geoRower[nr] = [K.geometria(), P.geometria(), N.geometria()]; }
  const G = new THREE.Group(), [gk, gr, gn] = geoRower[nr], m = MATP.kolo, W = new THREE.Group(), U = G.userData = { t: { kolo: .34 }, dl: ROWER_DL, sz: .62, kola: [], nadwozie: null, W, faza: Math.random() * 6 }; G.add(W); for (const x of [-.52, .54]) { const k = new THREE.Mesh(gk, m); k.position.set(x, .34, 0); W.add(k); U.kola.push({ k, q: k, przod: x > 0 }); } const c = new THREE.Mesh(gr, m); c.castShadow = true; W.add(c); { const n = U.korba = new THREE.Mesh(gn, m); n.position.set(-.06, .33, 0); W.add(n); } U.nogi = true; U.osoba = rowerzystaNaRowerze(W);
  for (const k of ['stop', 'lewy', 'prawy', 'refl', 'snop']) { U[k] = new THREE.Object3D(); } return G;
}
/* pedałowanie i lekkie kołysanie */
function pedaluj(U, d) { U.faza += d * 1.5; U.korba.rotation.z = -U.faza; if (U.osoba) pozaRowerzysty(U.osoba, U.faza); U.W.rotation.x = U.pada || Math.sin(U.faza * .5) * .02; }
/* osoba w kasku: siedzi na siodełku, trzyma kierownicę, a stopy jadą razem z pedałami */
function rowerzystaNaRowerze(W) { let p; for (let i = 0; i < 9; i++) { p = losujPostac({ wiek: 'dorosly', czapka: 'kask', bezDod: true }); if (!/marynarka|plaszcz/.test(p.gora) && !/spodnica|dluga/.test(p.dol)) break; } p.czapka = 'kask'; p.szalik = false; p.wys = losuj(.97, 1.02); const o = new Postac(p, W); rowerzysci.add(o); return o; }
function pozaRowerzysty(o, faza) {
  const S = o.S, q = o.poza, s = o.p.wys, sx = -.235, sy = .985, po = -.62; q.fill(0); q[2] = po * .55; q[5] = po * .3; q[8] = po * .15 - .03; q[11] = .12; q[14] = .42 + S.J[0][0]; q[13] = Math.sin(ruch.t * .5 + o.t0) * .15;
  const B = [sx / s, sy / s], U1 = S.hY - S.kY, U2 = S.kY - S.sY, r = -q[2]; /* biodro po pochyleniu miednicy */
  const hx = B[0] - .04 * Math.sin(r), hy = B[1] - .04 * Math.cos(r);
  for (const [e, n] of [[1, PZ.nP], [-1, PZ.nL]]) { const a = -faza + (e > 0 ? 0 : Math.PI), px = (-.06 + Math.cos(a) * .17) / s, py = (.33 + Math.sin(a) * .17) / s, kos = .12 - .22 * Math.cos(a), ax = px - .12 * Math.cos(kos) + .088 * Math.sin(kos), ay = py - .02 + .12 * Math.sin(kos) + .088 * Math.cos(kos), dx = ax - hx, dy = ay - hy, D = Math.min(U1 + U2 - .004, Math.hypot(dx, dy)), kat0 = Math.atan2(dx, -dy), al = Math.acos(kl((U1 * U1 + D * D - U2 * U2) / (2 * U1 * D), -1, 1)), ko = Math.PI - Math.acos(kl((U1 * U1 + U2 * U2 - D * D) / (2 * U1 * U2), -1, 1)); q[n] = kat0 + al - q[2]; q[n + 1] = .0; q[n + 2] = .03; q[n + 3] = ko; q[n + 4] = -(kat0 + al - ko) - kos; q[n + 5] = 0; }
  /* ręce do kierownicy */
  for (const n of [PZ.rL, PZ.rP]) { q[n] = 1.02 - po * 1.0 - .62; q[n + 1] = .13; q[n + 2] = .35; q[n + 3] = .42; q[n + 4] = -.25; } o.kosci(q, 0); o.wyslij(0);
  _mb.makeScale(s, s, s).setPosition(sx, sy - (S.hY + .04) * s, 0); o.miejsce(_mb);
}

/* ---------- upadek: ślizg, chwila na ziemi, wstanie i dalsza jazda ---------- */
function przewrocRower(p, vx, vz) { if (p.upadek) return; const V = Math.hypot(vx, vz) || .1, f = Math.min(1, 8 / V), b = -vx * Math.sin(p.k) + vz * Math.cos(p.k); p.upadek = { t: 0, vx: vx * f, vz: vz * f, st: b < 0 ? -1 : 1, x0: 0 }; p.v = 0; ruch.leza.add(p); dzwiek.stuk(Math.min(.5, .15 + V * .02)); }
function krokUpadkuR(p, dt, cel) {
  const u = p.upadek, U = p.G.userData; u.t += dt; const h = Math.exp(-dt * 3.2); u.vx *= h; u.vz *= h; p.x += u.vx * dt; p.z += u.vz * dt; p.v = 0; const kat1 = u.t < .35 ? u.t / .35 : u.t < 3 ? 1 : Math.max(0, 1 - (u.t - 3) / .9); U.pada = u.st * 1.42 * (kat1 * kat1 * (3 - 2 * kat1)) || .0001;
  if (u.t > 3.9) { if (Math.hypot(p.x - gracz.x, p.z - gracz.z) < 3.4 && !gracz.duch) u.t = 3.9; else { if (!u.x0) { u.x0 = p.x; u.z0 = p.z; u.k0 = p.k; } const q = cel(), f = kl((u.t - 3.9) / 1.4, 0, 1); p.x = lerp(u.x0, q.x, f); p.z = lerp(u.z0, q.z, f); p.k = kat(u.k0 + kat(q.k - u.k0) * f); if (f >= 1) { p.upadek = null; U.pada = 0; ruch.leza.delete(p); } } } pedaluj(U, 0); p.G.position.set(p.x, p.wys || 0, p.z); p.G.rotation.y = -p.k;
}

/* ---------- samochody wyprzedzają rowerzystę tylko z miejscem ---------- */
function omijajRower(p, t, l, a) {
  let q = p.omija; if (q && (q.tor !== t || q.upadek || !ruch.auta.includes(q) || p.s - q.s > (p.dl + q.dl) / 2 + 2.5)) q = p.omija = null; const o = t.o;
  if (!q) { q = l && l[2]; if (!q || q.rodzaj !== 'rower' || q.upadek || l[0] > 24 || t.L - p.s < miejsceNa(p, q, l[0], t.o) || o === ZWEZENIE.o || PRZEJAZDY_R.some(e => e.o === o && Math.abs((t.zw > 0 ? e.s : o.L - e.s) - t.s0 - p.s - 18) < 26) || zNaprzeciwka(p, t, 80)) return a; p.omija = q; }
  p.offC = Math.min(p.offC, q.off - 2.45); const d = q.s - p.s - (p.dl + q.dl) / 2; if (p.off > q.off - 1.95 && d < 5 && d > -p.dl) a = Math.min(a, (q.v - p.v) * 1.6 - (d < 2 ? 1 : 0)); if (d > 3 && zNaprzeciwka(p, t, 45)) p.omija = null; /* skończyła się droga: wycofaj się za rower */ if (t.L - p.s < 26 && d > -p.dl * .7) a = Math.min(a, -3.2); return a;
}
/* ile metrów drogi potrzeba, żeby wyprzedzić i wrócić na swój pas przed skrzyżowaniem */
function miejsceNa(p, q, d, o) { const v = Math.min(o.u.limit / 3.6, p.dl > 6 ? 9.5 : 12.5) * .85; return Math.max(55, (d + p.dl + q.dl + 6) / Math.max(1, v - q.v) * v + 30); }
function zNaprzeciwka(p, t, zas) { const o = t.o; for (const q of ruch.naTorze.get(pas(o, -t.zw).id) || []) { const d = o.L - (q.s + q.tor.s0) - t.s0 - p.s; if (d > -6 && d < zas) return true; } const g = ruch.graczPas; if (g && g.o === o && !gracz.duch) { const dx = gracz.x - p.x, dz = gracz.z - p.z, w = dx * Math.cos(p.k) + dz * Math.sin(p.k); if (w > -4 && w < zas && Math.cos(gracz.k - p.k) < 0) return true; } return false; }

/* ---------- przejazdy dla rowerów ---------- */
function budujPrzejazdyR() {
  for (const e of PRZEJAZDY_R) { const o = e.o, pol = o.u.pol, cz = 0x9c4b3f, bi = 0xf1f1ea; linia(o, 1, e.s - 1.15, e.s + 1.15, 0, pol * 2 - .1, cz, .013); for (let b = -pol + .5; b < pol - .2; b += 1) for (const d of [-1.4, 1.4]) linia(o, 1, e.s + d - .25, e.s + d + .25, b, .5, bi, .015);
    for (const b of [-1, 1]) { linia(o, 1, e.s - 27.5, e.s + 27.5, b * (pol + 1.75), 1.9, cz, .142); linia(o, 1, e.s - 1.15, e.s + 1.15, b * (pol + .42), .84, cz, .143); for (let s = e.s - 26; s < e.s + 26; s += 3) if (Math.abs(s + .5 - e.s) > 2) linia(o, 1, s, s + 1, b * (pol + 1.75), .07, bi, .146); }
    for (const zw of [1, -1]) { const s = zw > 0 ? e.s : o.L - e.s; postawZnaki([['D6a']], o, zw, s - 2.6); if (s > 70) postawZnaki([['A24']], o, zw, s - 48); }
    /* zamknięta pętla: wzdłuż chodnika, przez jezdnię, z powrotem drugą stroną */
    const B = pol + 2.2, b = pol + 1.3, w = [[-26, B], [-.55, B], [-.55, -b], [26, -b], [26.9, -(b + B) / 2], [26, -B], [.55, -B], [.55, b], [-26, b], [-26.9, (b + B) / 2]], n = w.length, g = []; const zaokr = (p, q, r) => { const a = Math.hypot(p[0] - q[0], p[1] - q[1]), c = Math.hypot(r[0] - q[0], r[1] - q[1]), d = Math.min(1.3, a * .48, c * .48), A = [q[0] + (p[0] - q[0]) / a * d, q[1] + (p[1] - q[1]) / a * d], C = [q[0] + (r[0] - q[0]) / c * d, q[1] + (r[1] - q[1]) / c * d]; for (let i = 0; i <= 5; i++) { const t = i / 5; g.push([lerp(lerp(A[0], q[0], t), lerp(q[0], C[0], t), t), lerp(lerp(A[1], q[1], t), lerp(q[1], C[1], t), t)]); } }; w.forEach((q, i) => zaokr(w[(i + n - 1) % n], q, w[(i + 1) % n])); g.push(g[0]);
    const f = []; for (let i = 0; i < g.length - 1; i++) { const [a, c] = [g[i], g[i + 1]], m = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)); for (let j = 0; j < m; j++) f.push([lerp(a[0], c[0], j / m), lerp(a[1], c[1], j / m)]); } f.push(f[0]); e.lok = f; e.tor = new Lamana(f.map(([s, k]) => { const q = punktDrogi(o, 1, e.s + s, k); return [q.x, q.z]; })); /* bok w każdym miejscu pętli i miejsca, gdzie rowerzysta czeka */
    e.bok = []; for (let i = 0; i < f.length; i++) e.bok.push([e.tor.d[i], f[i][1], f[i][0]]); e.stop = []; for (let i = 1; i < f.length; i++) { const a = f[i - 1][1], c = f[i][1], z = pol + .75; if (Math.abs(a) >= z && Math.abs(c) < z) e.stop.push(lerp(e.tor.d[i - 1], e.tor.d[i], (Math.abs(a) - z) / (Math.abs(a) - Math.abs(c)))); } }
}
class Rowerzysta {
  constructor(e, s) { this.e = e; this.s = s; this.v = 3; this.G = zrobRower(); scena.add(this.G); this.dl = ROWER_DL; this.sz = .62; this.x = this.z = this.k = 0; this.stan = 'jedzie'; this.czas = 0; this.tempo = losuj(3.7, 4.8); this.ustaw(0); }
  bokT() { const t = this.e.bok; let i = 1; while (i < t.length - 1 && t[i][0] < this.s) i++; const f = kl((this.s - t[i - 1][0]) / Math.max(.01, t[i][0] - t[i - 1][0]), 0, 1); return lerp(t[i - 1][1], t[i][1], f); }
  ustaw(d) { const T = this.e.tor, q = T.at(this.s), a = T.at((this.s + .6) % T.L), b = T.at((this.s - .6 + T.L) % T.L); this.x = q.x; this.z = q.z; this.k = Math.atan2(a.z - b.z, a.x - b.x); this.bok = this.bokT(); this.wys = .145 * gladko(this.e.o.u.pol - .1, this.e.o.u.pol + .5, Math.abs(this.bok)); this.G.position.set(this.x, this.wys, this.z); this.G.rotation.y = -this.k; const U = this.G.userData; for (const w of U.kola) w.k.rotation.z -= d / .34; pedaluj(U, d); }
  /* czy da się bezpiecznie wjechać na jezdnię */
  wolne() {
    const e = this.e, o = e.o, ok = (d, v) => d < -4 || d > 60 || (d > 3 ? v < .7 || d / Math.max(v, .1) > (this.czas > 5 ? 2.3 : 2.9) + 1.2 / Math.max(1, v * .4) : v < .5 && d > -.1); for (const zw of [1, -1]) { const t = pas(o, zw), s0 = (zw > 0 ? e.s : o.L - e.s) - t.s0; for (const q of ruch.naTorze.get(t.id) || []) if (q.rodzaj !== 'rower' && !ok(s0 - q.s - q.dl / 2 - 1.3, q.v)) return false; } const g = ruch.graczPas; if (g && g.o === o && !gracz.duch && !ok((g.zw > 0 ? e.s : o.L - e.s) - g.s - gracz.dl / 2 - 1.3, Math.abs(gracz.v))) return false; for (const q of ruch.goscie) if (Math.abs(q.v) > .7 && Math.hypot(q.x - this.x, q.z - this.z) < 5 + Math.abs(q.v) * 2.3) return false; return true;
  }
  krok(dt) {
    if (this.upadek) { krokUpadkuR(this, dt, () => { const q = this.e.tor.at(this.s); return { x: q.x, z: q.z, k: q.k }; }); return; } const T = this.e.tor; let cel = this.tempo; this.czas += dt; for (const st of this.e.stop) { const d = ((st - this.s) % T.L + T.L) % T.L; if (this.stan !== 'przejezdza' && d < 7) { if (d < 1.6 && this.wolne() && this.czas > .7) { this.stan = 'przejezdza'; this.czas = 0; this.v = Math.max(this.v, 1.5); } else { cel = Math.min(cel, Math.max(0, (d - .25) * 1.1)); if (d < 1.7 && this.stan !== 'czeka') { this.stan = 'czeka'; this.czas = 0; } } } }
    if (this.stan === 'przejezdza') { cel = 3.6; if (this.czas > 1.2 && Math.abs(this.bok) > this.e.o.u.pol + .8) { this.stan = 'jedzie'; this.czas = 0; } } else if (this.stan === 'jedzie' && Math.abs(T.at((this.s + 2) % T.L).k - this.k) > .3) cel = Math.min(cel, 2.4);
    for (const q of this.e.jezdzcy) if (q !== this) { const d = ((q.s - this.s) % T.L + T.L) % T.L; if (d < 3.2) cel = Math.min(cel, Math.max(0, d - 2)); } const c = Math.cos(this.k), s = Math.sin(this.k); for (const q of gracz && !gracz.duch ? [gracz, ...ruch.goscie] : ruch.goscie) for (const m of [1.2, 2]) if (wProstokacie(q, this.x + c * m, this.z + s * m, .35)) cel = 0;
    this.v += kl(cel - this.v, -5 * dt, 1.6 * dt); if (this.v < .02) this.v = 0; this.s = (this.s + this.v * dt) % T.L; this.ustaw(this.v * dt);
  }
}
/* rowerzysta na przejeździe albo czekający przy krawędzi; bokiem = strona, po której jedzie auto */
const kolidujeR = (e, zw) => e.jezdzcy.some(p => p.upadek ? Math.abs(p.bok) < e.o.u.pol : p.stan === 'czeka' ? p.czas > .5 : p.stan === 'przejezdza' && !(p.bok * zw < -.8 && p.kierB() * zw < 0));
/* w którą stronę jezdni zmierza: znak zmiany „bok” */
Rowerzysta.prototype.kierB = function () { const t = this.e.o.os.at(this.e.s).k; return Math.sign(-Math.cos(this.k) * Math.sin(t) + Math.sin(this.k) * Math.cos(t)); };
function sprzatnijRowery() { for (const e of PRZEJAZDY_R) { e.jezdzcy.forEach(p => { scena.remove(p.G); rowerzysci.delete(p.G.userData.osoba); }); e.jezdzcy = []; } }
function pustRowery(L) { sprzatnijRowery(); ruch.celR = 0; if (!L.rowery) return; ruch.celR = L.rowery; for (const e of PRZEJAZDY_R) if (e.tor) for (let i = 0; i < 2; i++) e.jezdzcy.push(new Rowerzysta(e, e.tor.L * (.12 + i * .5) + losuj(-4, 4))); for (const [a, b, s] of L.rowerG || []) { const { o, zw } = odcinekMiedzy(a, b), c = new Pojazd(o, zw, s, 'rower'); ruch.auta.push(c); } for (let i = (L.rowerG || []).length; i < ruch.celR; i++) wpusc('rower', 25, 210); }
function krokRowerow(dt) { for (const e of PRZEJAZDY_R) for (const p of e.jezdzcy) p.krok(dt); }
/* pas przy prawej krawędzi, po którym jedzie rowerzysta na jezdni */
const bokRoweru = o => o.u.pol - o.u.pas - .55;
const rowerMoze = o => o.u.limit <= 50 && o.u.chodnik && !o.u.tram && !o.u.jedno && !o.u.zamieszkania && o !== ZWEZENIE.o && !PRZEJAZDY.some(q => q.o === o);

/* ---------- ocena gracza przy rowerzystach ---------- */
function ocenRowery(g, V) {
  const c = Math.cos(g.k), s = Math.sin(g.k), wsz = ruch.auta.filter(q => q.rodzaj === 'rower'); for (const e of PRZEJAZDY_R) wsz.push(...e.jezdzcy);
  for (const p of wsz) { if (p.upadek) continue; const dx = p.x - g.x, dz = p.z - g.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue; const wz = dx * c + dz * s, bo = -dx * s + dz * c, naJ = !p.e;
    const ck = Math.cos(p.k - g.k), hx = (Math.abs(ck) * .85 + Math.abs(Math.sin(p.k - g.k)) * .25), hz = Math.abs(Math.sin(p.k - g.k)) * .85 + Math.abs(ck) * .25; if (Math.abs(wz) < g.dl / 2 + hx && Math.abs(bo) < g.sz / 2 + hz) { const vr = Math.cos(g.kv) * g.v - Math.cos(p.k) * p.v, wr = Math.sin(g.kv) * g.v - Math.sin(p.k) * p.v; if (Math.hypot(vr, wr) > .7 && V > .6) { przewrocRower(p, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v); g.v *= .9; gra.wstrzas = Math.min(.5, V / 20); sedzia.blad('kolizjaR', null, 8); gra.wypadek({ typ: 'rower', wina: true }); return; } }
    if (naJ) { if (Math.abs(wz) < (g.dl + ROWER_DL) / 2 && V > p.v + .6 && V > 2 && ck > .5) { const od = Math.abs(bo) - g.sz / 2 - .31; p.mijO = Math.min(p.mijO === undefined ? 9 : p.mijO, od); if (od < .96) sedzia.blad('odstepR', { opis: '— ' + Math.max(.1, od).toFixed(1).replace('.', ',') + ' m' }, 8); } else if (p.mijO !== undefined && wz < -5) { if (p.mijO >= .96 && !gra.cicho && !gra.lekcja.egzamin) ui.komunikat('Dobrze. Odstęp od rowerzysty: ' + p.mijO.toFixed(1).replace('.', ',') + ' m.', 'ok'); p.mijO = undefined; } }
    else if (p.stan === 'przejezdza' && V > 1.6 && wz * Math.sign(g.v) > 0 && Math.abs(wz) < g.dl / 2 + 2.2 && Math.abs(bo) < 3.6) { const ku = Math.sin(p.k - g.k); if (Math.abs(bo) < 1.7 || bo * ku < 0) sedzia.blad('rowerPrz', null, 9); } }
}
const BLEDY_R = { odstepR: ['Za blisko rowerzysty', 15, 0, 0, 0, 'Wyprzedzając rowerzystę, zostaw co najmniej metr. Gdy nie ma miejsca, jedź za nim i poczekaj.'], kolizjaR: ['Potrącenie rowerzysty', 60, 1, 0, 0, 'Rowerzysty nie chroni karoseria. Zwolnij i zostaw mu dużo miejsca.'], rowerPrz: ['Nieustąpienie pierwszeństwa rowerzyście', 30, 1, 0, 0, 'Rowerzysta na przejeździe dla rowerów ma pierwszeństwo. Przed czerwonym przejazdem patrz na obie drogi dla rowerów.'] };
