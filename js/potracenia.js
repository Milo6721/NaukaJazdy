/* ============================================================
   POTRĄCENIA I REAKCJE LUDZI
   Przed uderzeniem: człowiek uskakuje albo zasłania się rękami.
   W trakcie: ciało toczy się po prawdziwym kształcie danego auta,
   głowa trafia w szybę, maska się wgniata, telefon i torba lecą.
   Po: leżący siada, kuleje, a świadkowie patrzą, nagrywają,
   dzwonią po pomoc i podbiegają. Bez krwi.
   ============================================================ */
'use strict';
/* ---------- bieg: kąty stawów co 5% cyklu ---------- */
const BIEG_ = { bio: [38, 34, 28, 20, 11, 2, -6, -9, -6, 2, 12, 23, 33, 42, 48, 51, 51, 48, 44, 41], kol: [18, 28, 38, 42, 38, 30, 21, 16, 24, 42, 64, 86, 101, 106, 98, 80, 57, 34, 18, 14], kos: [5, 2, 10, 18, 16, 4, -12, -22, -20, -12, -4, 0, 3, 5, 6, 6, 6, 6, 6, 6] }, _pz3 = new Float32Array(PZ.N);
function pozaBiegu(o, faza, q) {
  const f = faza / TAU, n = Math.sin(faza), c = Math.cos(faza), r0 = o.styl.rece; q.fill(0); q[0] = -.07 * n; q[1] = .13 * c; q[2] = -.13; q[3] = .06 * n; q[4] = -.15 * c; q[5] = -.07; q[7] = -.12 * c; q[8] = -.07; q[10] = .1 * c; q[14] = .2;
  for (const e of [0, 1]) { const g = f + (e ? 0 : .5), i = e ? PZ.nP : PZ.nL, r = e ? PZ.rP : PZ.rL, w = Math.cos(TAU * (g - .02)); q[i] = zTab(BIEG_.bio, g) * .92 + .08; q[i + 1] = .02 - (e ? -1 : 1) * q[0] * .8; q[i + 2] = .05; q[i + 3] = zTab(BIEG_.kol, g); q[i + 4] = zTab(BIEG_.kos, g); q[r] = -.12 - .72 * w * r0; q[r + 1] = .16; q[r + 2] = -.3; q[r + 3] = 1.5 - .25 * w; q[r + 4] = .05; }
}
/* ile „fazy” kroku przypada na metr: w biegu krok jest dużo dłuższy */
const tempoKrokow = v => lerp(4.1, 2.35, gladko(2, 3.1, v));

/* ---------- gesty nakładane na chód i stanie: numer stawu -> kąt ---------- */
const GESTY = {
  zaslania: () => ({ 2: .1, 4: .25, 5: .06, 7: .25, 8: -.12, 13: .3, 14: -.38, 15: 1.5, 16: .12, 17: .5, 18: 1.7, 19: .1, 20: 1.3, 21: .1, 22: .6, 23: 1.85, 24: .1 }),
  glowa: t => ({ 5: -.05 + .02 * Math.sin(t * 2.2), 8: -.05, 13: .16 * Math.sin(t * 1.3), 14: -.1, 15: 2.12, 16: .62, 17: -.25, 18: 2.05, 19: .25, 20: 2.05, 21: .66, 22: -.25, 23: 2.1, 24: .25 }),
  film: t => ({ 8: .02, 13: 0, 14: .02, 20: 1.36 + .02 * Math.sin(t * 1.7), 21: .06, 22: -.42, 23: .72, 24: -.1, 15: 1.2, 16: .1, 17: -.55, 18: 1.05, 19: -.05 }),
  dzwoni: t => ({ 13: -.12, 14: -.05, 12: .1, 20: 1.15, 21: .52, 22: -.3, 23: 2.32, 24: .1, 15: .75 + .35 * Math.sin(t * 2.1), 16: .5, 17: .1, 18: .85 }),
  macha: t => ({ 14: .1, 20: 2.62, 21: .35 + .3 * Math.sin(t * 9), 22: 0, 23: .35, 15: 2.5, 16: .4 + .3 * Math.sin(t * 9 + 1), 18: .4 }),
  boli: t => ({ 2: -.14, 5: -.14, 8: -.1, 14: -.25, 15: .5, 16: .1, 17: -.9, 18: 1.65 + .04 * Math.sin(t * 3), 20: .25, 21: .12 }),
  grozi: t => ({ 5: -.06, 8: -.04, 14: .05, 20: 1.75 + .22 * Math.sin(t * 8), 21: .35, 22: -.1, 23: 1.35 + .3 * Math.sin(t * 8 + 1), 15: .2, 16: .4, 18: .9 }),
  schyla: t => ({ 2: -.55, 5: -.4, 8: -.25, 14: -.2, 15: .95 + .05 * Math.sin(t * 2), 16: .15, 18: .5, 20: 1.05, 21: .15, 23: .45, 25: .85, 28: 1.15, 30: 0, 31: .7, 34: 1.05 })
};
/* płynnie wchodzi w gest i z niego wychodzi; gest trzeba podawać co klatkę */
function gestykuluj(o, q, dt) {
  const c = o.gest || ''; o.gest = ''; if (c && c !== o.gTyp && (o.gw || 0) < .04) { o.gTyp = c; o.gw = 0; } const szyb = o.gTyp === 'zaslania' ? 6.5 : 2.8; o.gw = kl((o.gw || 0) + (c && c === o.gTyp ? 1 : -1) * dt * szyb, 0, 1); if (!o.gw) { o.gTyp = c || o.gTyp; return; }
  const w = o.gw * o.gw * (3 - 2 * o.gw), G = GESTY[o.gTyp](ruch.t + o.t0, o); for (const i in G) q[i] = lerp(q[i], G[i], w);
}
/* utykanie po upadku */
function utykaj(o, q, faza, dt) { o.kul = Math.max(0, o.kul - dt); const w = Math.min(1, o.kul * .5) * o.ruch, i = PZ.nP; q[i] *= lerp(1, .5, w); q[i + 3] *= lerp(1, .4, w); q[2] -= .07 * w; q[3] += .1 * w * Math.cos(faza / o.p.wys); q[8] -= .06 * w; }

/* ---------- kształt auta z boku, osobny dla każdego modelu ---------- */
function obrysAuta(a) {
  const U = a.G && a.G.userData, t = U && U.t; if (a.wysC) return a.wysC; if (!t || !t.S || !t.kab) return a.sz > 2.2 ? 2.9 : null; if (t.obr) return t.obr; const L = t.dl / 2, N = 56, T = new Float32Array(N + 1), k = t.kab;
  const kab = x => { if (t.buda && x > -2.68 && x < 1.24) return 2.24; if (t.linia) { const l = t.linia; if (x > l[0][0] || x < l[l.length - 1][0]) return 0; for (let i = 1; i < l.length; i++) if (x >= l[i][0]) return lerp(l[i - 1][1], l[i][1], (l[i - 1][0] - x) / (l[i - 1][0] - l[i][0])); return 0; } if (x > k[0] || x < k[3]) return 0; if (x > k[1]) return lerp(t.pas, k[4], (k[0] - x) / (k[0] - k[1])); if (x > k[2]) return k[4]; return lerp(k[4], t.pas, (k[2] - x) / (k[2] - k[3])); };
  for (let i = 0; i <= N; i++) { const x = -L + t.dl * i / N; T[i] = Math.max(t.S.g(kl(x, -L + .02, L - .02)) + .035, kab(x)); } return (t.obr = T);
}
/* wysokość i nachylenie karoserii w odległości x od środka */
function profilWozu(x, a) { const T = obrysAuta(a); if (T === null) return profilAuta(x, a.dl); if (typeof T === 'number') return [T, 0]; const n = T.length - 1, f = kl((x / a.dl + .5) * n, 0, n - .001), i = Math.floor(f); return [lerp(T[i], T[i + 1], f - i), (T[i + 1] - T[i]) / (a.dl / n)]; }

/* ---------- ślady na aucie po uderzeniu ciałem ---------- */
/* płytkie wgniecenie od góry: maska albo dach */
function wgniecGora(U, lx, lz, r, gl) {
  const M = U.nadwozie; if (!M || !U.t || !U.t.S || (U.wgnM || 0) > 9) return; lzejsze.pelny(U); if (!U.geoOryg) { U.geoOryg = M.geometry; M.geometry = M.geometry.clone(); } U.wgnM = (U.wgnM || 0) + 1; const P = M.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); if (Y < .5) continue; const d = Math.hypot(X - lx, Z - lz) / r; if (d > 1) continue; const f = 1 - d, w = f * f * (3 - 2 * f); P.setY(i, Y - gl * w * (1 + .35 * Math.sin(X * 13 + Z * 9))); }
  M.geometry = zZagieciami(M.geometry, 38); M.geometry.computeBoundingSphere();
}
/* co trafiło ciało: szyba pęka, maska i dach się wgniatają, z reflektora leci szkło */
function sladNaAucie(u, C) {
  const h = C.uA; C.uA = null; if (!h || h.v < 3) return; const a = u.auto, U = a && a.G && a.G.userData, t = U && U.t; if (!t || !t.kab || !t.S || u.slady > 3 || C.t - (u.tSl || -1) < .12) return; u.tSl = C.t; u.slady = (u.slady || 0) + 1;
  const [x1, x2, , , H] = t.kab, wys = a.wys || 0, c = Math.cos(a.k), s = Math.sin(a.k), X = a.x + h.lx * c - h.lz * s, Z = a.z + h.lx * s + h.lz * c, vx = Math.cos(a.kv === undefined ? a.k : a.kv) * (a.v || 0), vz = Math.sin(a.kv === undefined ? a.k : a.kv) * (a.v || 0);
  if (h.gora && h.lx < x1 + .08 && h.lx > x2 - .1) { if (!u.szyba) { u.szyba = true; peknijSzyba(U, h.lz / (t.sz / 2), h.v > 6.5); dzwiek.stuk(Math.min(.6, h.v * .06)); for (let i = 0; i < Math.min(26, h.v * 2); i++) czastka(X + rozrzut(.3), wys + h.y + .05, Z + rozrzut(.3), vx * .8 + rozrzut(2), losuj(.5, 2.6), vz * .8 + rozrzut(2), losuj(.5, 1.1), .03, .02, K_SZKLO, .9, 9, .3); } }
  else if (h.gora) { wgniecGora(U, h.lx, h.lz, .34 + Math.min(.2, h.v * .015), Math.min(.075, .012 + h.v * .006)); dzwiek.stuk(Math.min(.5, h.v * .05)); }
  else if (h.lx > t.dl * .3 && h.v > 5) { const e = Math.sign(h.lz) || 1; wgniecGora(U, t.dl / 2 - .25, h.lz, .42, Math.min(.05, h.v * .004)); if (Math.abs(h.lz) > .3 && h.v > 7) for (let i = 0; i < 12; i++) czastka(a.x + c * t.dl / 2 - s * e * t.sz * .36, wys + .62, a.z + s * t.dl / 2 + c * e * t.sz * .36, vx * .6 + rozrzut(2), losuj(.4, 2), vz * .6 + rozrzut(2), losuj(.4, .9), .03, .02, K_SZKLO, .9, 9, .3); }
}
/* telefon, torba, czapka, zakupy i but lecą przy uderzeniu */
function gubiRzeczy(p, vx, vz, V) {
  const o = ludzie[p.i], q = o && o.p; if (!q || V < 3.5) return; const kol = n => q.pal[G_[n]], rz = (t, y, k) => odpada(t, p.x + rozrzut(.2), terenPod(p.x, p.z) + y, p.z + rozrzut(.2), vx * losuj(.5, .95) + rozrzut(1.4), losuj(1.5, 3.2) + V * .08, vz * losuj(.5, .95) + rozrzut(1.4), k, 11); let zm = false;
  if (q.dod === 'telefon' || q.dod === 'torba') { rz(q.dod, 1.1, q.dod === 'torba' ? kol('dod') : 0x15161a); q.dod = ''; zm = true; } else if (Math.random() < .22) rz('zakupy', .7); if (q.czapka && V > 5) { rz('czapka', 1.6, kol('akc')); q.czapka = ''; zm = true; } if (V > 9 && Math.random() < .55) rz('but', .3, kol('but')); if (zm) o.zmien(Object.assign({}, q));
}

/* ---------- ponowne uderzenie leżącego albo wstającego ---------- */
function tracLezacego(p, a, vx, vz) {
  const u = p.upadek, C = u && u.C, V = Math.hypot(vx, vz); if (!C || V < 2.2 || u.faza === 'lot' || !wProstokacie(a, C.x, C.z, .18) || ruch.t - (u.cz || -9) < .7) return false; if (u.faza === 'idzie') { p.upadek = null; ruch.leza.delete(p); powalPieszego(p, vx, vz, a); return true; }
  Object.assign(u, { faza: 'lot', t: 0, auto: a, p0: null, cz: ruch.t, vx, vz, V: Math.max(u.V, V), szyba: false }); C.t = 0; C.spok = 0; C.ziemia *= .4; C.y = Math.max(C.y, C.gr + .24); C.vx = vx * .7; C.vy = Math.min(2.6, .7 + V * .07); C.vz = vz * .7; C.wx = rozrzut(3) + vz * .2; C.wy = rozrzut(3); C.wz = rozrzut(3) - vx * .2; for (const K of C.kon) { K.a = C.o.poza[K.i]; K.od = C.o.poza[K.i + 1]; K.el = C.o.poza[K.i + 3]; K.va = K.vo = K.ve = 0; } dzwiek.stuk(Math.min(.4, .1 + V * .02)); return true;
}

/* ---------- reakcje: uskakują, zasłaniają się, patrzą, pomagają ---------- */
/* czy auto za chwilę uderzy w tę osobę */
function zagrozenie(p) {
  let naj = null; for (const g of [gracz, ...ruch.goscie]) { if (!g || g.duch || g.pieszo || Math.abs(g.v) < (ciezki(g) ? 1.2 : 4)) continue; const V = Math.abs(g.v), kv = g.kv === undefined ? g.k : g.kv, c = Math.cos(kv) * Math.sign(g.v), s = Math.sin(kv) * Math.sign(g.v), dx = p.x - g.x, dz = p.z - g.z, w = dx * c + dz * s - g.dl / 2; if (w < 0 || w > (ciezki(g) ? 5 + V * 1.9 : V * 1.15)) continue; const b = -dx * s + dz * c; if (Math.abs(b) > g.sz / 2 + (ciezki(g) ? 1 : .55)) continue; const t = w / V; if (!naj || t < naj.czas) naj = { czas: t, g, b, c, s }; } return naj;
}
/* z chodnika nikt nie uskakuje na jezdnię */
function jezdniaPod(x, z) { if (gra.mod === lodz) return lodz.naJezdni(x, z); if (gra.mod) return false; const n = najblizszaDroga(x, z, undefined, 16); return !!n && n.odl < n.o.u.pol; }
function ruszOsobe(p, dx, dz, pewnie) { let x = p.x + dx, z = p.z + dz; if (!pewnie && jezdniaPod(x, z) && !jezdniaPod(p.x, p.z)) return; for (const q of przeszkodyPrzy(x, z)) { const e = wypchnij(q, x, z, .28); if (e) { x += e[0]; z += e[1]; } } if (!Number.isFinite(x + z)) return; p.x = x; p.z = z; }
/* zwraca true, gdy człowiek jest zajęty reakcją i nie idzie swoją drogą */
function reaguje(p, dt) {
  let R = p.rea; const o = ludzie[p.i]; if (!o || !p.jest || !Number.isFinite(p.x + p.z) || p.stan === 'stoi' || dt <= 0) return false;
  if (!R || R.typ === 'gapi') { if (p.los === undefined || ruch.t - (p.losT || -9) > 4) { const Z = zagrozenie(p); if (Z) { p.losT = ruch.t; p.los = Math.random(); const unik = p.los < .42 && Z.czas > .5, sl = p.los > .84; if (!sl) R = p.rea = unik ? { typ: 'unik', t: losuj(.55, .8), zn: Math.sign(Z.b) || 1, c: Z.c, s: Z.s, zw: losuj(.08, .28) } : { typ: 'zaslania', t: 1.3, g: Z.g, zw: losuj(.1, .3) }; } } if (!R) return false; }
  R.t -= dt; R.w = (R.w || 0) + dt; let v = 0, k = p.k; const y = o.y === undefined ? 0 : o.y;
  if (R.typ === 'unik') { if (R.w > R.zw) { v = 4.1; const dx = -R.s * R.zn, dz = R.c * R.zn; ruszOsobe(p, dx * v * dt, dz * v * dt); k = Math.atan2(dz, dx); } if (R.t < 0) { p.rea = { typ: 'gapi', x: gracz.x, z: gracz.z, za: gracz, g: losEl(['grozi', 'glowa', '']), t: losuj(1.4, 3) }; } }
  else if (R.typ === 'zaslania') { if (R.w > R.zw) { o.gest = 'zaslania'; k = Math.atan2(R.g.z - p.z, R.g.x - p.x); } if (R.t < 0 || R.w > .4 && !zagrozenie(p)) p.rea = Math.random() < .6 ? { typ: 'gapi', za: gracz, x: gracz.x, z: gracz.z, g: losEl(['grozi', 'glowa']), t: losuj(1.2, 2.6) } : null; }
  else if (R.typ === 'gapi') { const X = R.za || R; k = Math.atan2(X.z - p.z, X.x - p.x); if (R.w > (R.op || 0)) o.gest = R.g; if (R.t < 0) p.rea = null; }
  else if (R.typ === 'pomaga') { const q = R.kto, C = q.upadek && q.upadek.C, X = C || q, dx = X.x - p.x, dz = X.z - p.z, d = Math.hypot(dx, dz); k = Math.atan2(dz, dx); if (R.w > R.op && d > 1.25 && R.t > 0) { v = Math.min(3.4, d); let ok = true; for (const a of autaPieszych(p.x, p.z, 9)) if (Math.abs(a.v) > .4 && wProstokacie(a, p.x + dx / d * 1.4, p.z + dz / d * 1.4, .5)) ok = false; if (ok) ruszOsobe(p, dx / d * v * dt, dz / d * v * dt, true); else v = 0; } else if (d < 1.6) o.gest = R.g; if (R.t < 0 || !q.upadek || q.upadek.faza === 'idzie' || Math.hypot(p.x - R.x0, p.z - R.z0) > 8.4) p.rea = null; }
  p.k = kat(p.k + kat(k - p.k) * Math.min(1, dt * 9)); p.v = v; p.faza += v * dt * tempoKrokow(v); const Y = v || R.typ !== 'gapi' ? y + (terenPod(p.x, p.z) - y) * Math.min(1, dt * 9) : y; p.px = p.x; p.pz = p.z;
  /* wraca na swoją linię spokojnym krokiem, patrz omijanie.js */
  if (!p.rea) { p.ob = { x: p.x, z: p.z, m: .4, kier: 0, a: null, k: p.k }; if (R.typ === 'gapi' && R.w < .1) p.ob = null; } ustawCzlowieka(p.i, p.x, Y, p.z, p.k, p.faza, v > 2.4 ? 2 : v > .1 ? 1 : 0, p.sk); return true;
}
/* świadkowie wypadku: patrzą, łapią się za głowę, nagrywają, ktoś biegnie pomóc i dzwoni */
function gapie(x, z, kto) {
  let pom = null, dp = 15; for (const p of ruch.piesi) { if (!p.jest || p.upadek || p.x === undefined || p === kto) continue; const d = Math.hypot(p.x - x, p.z - z); if (d > 32 || p.stan === 'przechodzi') continue; if (kto && d < dp && d > 1.5 && (!p.rea || p.rea.typ === 'gapi')) { dp = d; pom = p; } if (p.rea || Math.random() < .15) continue; const o = ludzie[p.i], g = Math.random() < .36 ? 'film' : losEl(['glowa', 'glowa', '', 'macha']); p.rea = { typ: 'gapi', x, z, g, t: losuj(4, 10), op: losuj(.2, .9) }; if (g === 'film' && o && !o.p.dod && gotowyKaw(['telefon', o.p.pl], 1)) o.zmien(Object.assign({}, o.p, { dod: 'telefon' })); }
  if (pom && Math.random() < .8) pom.rea = { typ: 'pomaga', kto, t: 16, op: losuj(.4, 1), g: losEl(['dzwoni', 'schyla']), x0: pom.x, z0: pom.z };
}
