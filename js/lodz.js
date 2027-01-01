/* ============================================================
   MIASTA: ŁÓDŹ — całe miasto z prawdziwej mapy, w skali 1:1.
   Sieć ulic jest w js/lodz/siec.js, a jezdnie, chodniki, domy,
   drzewa i znaki w kaflach js/lodz/k*_*.js. Kafle wczytują się
   i budują po kawałku wokół auta, a te daleko za autem znikają.
   Dane: © OpenStreetMap contributors (ODbL), Overture Maps Foundation.
   ============================================================ */
'use strict';
const LODZ_KAFLE = {}, LODZ_CZEKA = {};
function LODZ_K(k, d) { LODZ_KAFLE[k] = d; }
const _z64 = (() => { const t = new Uint8Array(128); [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].forEach((c, i) => { t[c.charCodeAt(0)] = i; }); return t; })();
/* liczby zapisane w tekście: po 5 bitów na znak */
class Czytnik {
  constructor(t) { this.t = t || ''; this.i = 0; }
  get jest() { return this.i < this.t.length; }
  n() { let r = 0, p = 0, b; do { b = _z64[this.t.charCodeAt(this.i++)]; r |= (b & 31) << p; p += 5; } while (b & 32); return r; }
  z() { const n = this.n(); return n & 1 ? -(n + 1) / 2 : n / 2; }
  /* n punktów, każdy jako przesunięcie od poprzedniego, w decymetrach */
  p(n, X, Z, dz) { const o = new Array(n); let x = 0, z = 0; dz = dz || .1; for (let i = 0; i < n; i++) { x += this.z(); z += this.z(); o[i] = [X + x * dz, Z + z * dz]; } return o; }
}
const wczytajSkrypt = src => LODZ_CZEKA[src] || (LODZ_CZEKA[src] = new Promise((ok, zle) => { const s = document.createElement('script'); s.src = src; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); delete LODZ_CZEKA[src]; zle(new Error('Nie wczytano ' + src)); }; document.head.appendChild(s); }));

/* ---------- sieć ulic ---------- */
const LS = { gotowa: false, E: [], W: [], st: [], siatka: new Map(), KG: 125, wloty: [], grupy: [] };
function rozpakujSiec() {
  if (LS.gotowa) return; const D = LODZ_SIEC, c = new Czytnik(D.W); LS.nazwy = D.nazwy; while (c.jest) { const p = c.p(1, LS.wx || 0, LS.wz || 0)[0]; LS.wx = p[0]; LS.wz = p[1]; LS.W.push({ x: p[0], z: p[1], st: [], nr: LS.W.length }); }
  D.E.forEach((q, i) => {
    const r = new Czytnik(q[9]), p = []; let x = 0, z = 0; while (r.jest) { x += r.z(); z += r.z(); p.push([x / 10, z / 10]); } const d = [0]; for (let j = 1; j < p.length; j++) d.push(d[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]));
    const e = { nr: i, A: q[0], B: q[1], n: q[2], kl: q[3], jedno: !!(q[4] & 1), rondo: !!(q[4] & 2), lacz: !!(q[4] & 4), miasto: !!(q[4] & 8), pr: [q[4] >> 4 & 3, q[4] >> 6 & 3], lim: q[5], w: q[6] / 20, S: [q[7] / 10, q[8] / 10], p, d, L: d[d.length - 1], h: null, zeb: [], syg: [null, null] };
    if (q[10]) { const h = new Czytnik(q[10]); e.h = []; while (h.jest) e.h.push(h.z() / 10); } LS.E.push(e); LS.W[e.A].st.push([e, 1]); LS.W[e.B].st.push([e, -1]);
    for (let j = 1; j < p.length; j++) { const n = Math.max(1, Math.ceil((d[j] - d[j - 1]) / 40)); for (let m = 0; m <= n; m++) { const a = lerp(p[j - 1][0], p[j][0], m / n), b = lerp(p[j - 1][1], p[j][1], m / n), k = LSk(a, b); let t = LS.siatka.get(k); if (!t) LS.siatka.set(k, t = []); if (t[t.length - 1] !== e) t.push(e); } }
  });
  for (const w of LS.W) w.rondo = w.st.some(([e]) => e.rondo);
  D.G.forEach((g, nr) => { const G = { nr, w: [], x: 0, z: 0, dwie: g.some(q => q[3]) }; LS.grupy.push(G); for (const [ei, zw, s, gr, b] of g) { const e = LS.E[ei], S = zw > 0 ? s / 10 : e.L - s / 10, w = { e, zw, s: S, g: gr, G, b: b / 10 }; e.syg[zw > 0 ? 1 : 0] = w; G.w.push(w); LS.wloty.push(w); const q = LSat(e, s / 10); G.x += q.x / g.length; G.z += q.z / g.length; } });
  D.Z.forEach(([ei, s, nr, g]) => { const e = LS.E[ei]; if (Math.abs(LSwys(e, s / 10)) > .35) return; const q = LSat(e, s / 10), z = { e, s: s / 10, x: q.x, z: q.z, k: q.k, G: nr === undefined ? null : LS.grupy[nr], g: g || 0, osoby: new Set() }; e.zeb.push(z); }); for (const e of LS.E) e.zeb.sort((a, b) => a.s - b.s);
  LS.TW = []; LS.T = D.T.map(([a, b, t, dwa], i) => { const r = new Czytnik(t), p = []; let x = 0, z = 0; while (r.jest) { x += r.z(); z += r.z(); p.push([x / 10, z / 10]); } const o = new Lamana(p); o.nr = i; o.A = a; o.B = b; o.dwa = dwa; for (const q of [a, b]) LS.TW[q] = LS.TW[q] || []; LS.TW[a].push(o); if (dwa) LS.TW[b].push(o); return o; });
  LS.siatkaT = new Map(); for (const t of LS.T) for (let s = 0; s <= t.L; s += 20) { const q = t.at(s), k = LSk(q.x, q.z); let l = LS.siatkaT.get(k); if (!l) LS.siatkaT.set(k, l = []); if (l[l.length - 1] !== t) l.push(t); }
  /* dwa pasy w jedną stronę: szeroka jezdnia albo jezdnia ulicy dwujezdniowej (obok biegnie druga, przeciwna, o tej samej nazwie) */
  const dal = (e, m) => { const q = LSat(e, m); return [...LSprzy(q.x, q.z, 45)].some(f => { if (f === e || f.n !== e.n || !f.jedno || f.rondo) return false; const r = LSrzut(f, q.x, q.z); return r.odl < 45 && r.odl > 5 && Math.cos(LSat(f, r.s).k - q.k) < -.7; }); };
  for (const e of LS.E) e.dwa = e.jedno && (e.w >= 3.3 || e.w >= 2.95 && e.kl < 4 && !e.rondo && !e.lacz && !!LS.nazwy[e.n] && (e.L < 40 || dal(e, e.L / 2) || dal(e, e.L * .2) || dal(e, e.L * .8)));
  LS.kafle = new Set(D.kafle); LS.gotowa = true;
}
const LSk = (x, z) => Math.floor(x / 125) * 4096 + Math.floor(z / 125);
/* punkt na osi ulicy; kierunek zmienia się płynnie na załamaniach */
function LSat(e, s, b) {
  const { p, d } = e; s = kl(s, 0, e.L); let a = 0, c = d.length - 1; while (c - a > 1) { const m = (a + c) >> 1; if (d[m] <= s) a = m; else c = m; } const l = d[c] - d[a] || 1, t = (s - d[a]) / l, ka = q => Math.atan2(p[q + 1][1] - p[q][1], p[q + 1][0] - p[q][0]); let k = ka(a);
  const R = Math.min(6, l / 2); if (s - d[a] < R && a > 0) { const q = kat(ka(a - 1) - k); if (Math.abs(q) < 1.4) k += q * .5 * (1 - (s - d[a]) / R); } else if (d[c] - s < R && c < p.length - 1) { const q = kat(ka(a + 1) - k); if (Math.abs(q) < 1.4) k += q * .5 * (1 - (d[c] - s) / R); }
  const x = lerp(p[a][0], p[c][0], t), z = lerp(p[a][1], p[c][1], t); return b ? { x: x - Math.sin(k) * b, z: z + Math.cos(k) * b, k } : { x, z, k };
}
/* to samo, ale licząc w kierunku jazdy */
function LSjazda(e, zw, s, b) { if (zw > 0) return LSat(e, s, b); const q = LSat(e, e.L - s, b ? -b : 0); q.k = kat(q.k + Math.PI); return q; }
function LSwys(e, s) { if (!e.h) return 0; const n = e.h.length - 1, t = kl(s / e.L, 0, 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i; return lerp(e.h[i], e.h[i + 1], f); }
/* rzut punktu na oś: {s, bok, odl} */
function LSrzut(e, x, z) { let m = 1e9, o = null; const { p, d } = e; for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, l = d[i] - d[i - 1] || 1e-6, t = kl(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1), qx = x - ax - dx * t, qz = z - az - dz * t, r = qx * qx + qz * qz; if (r < m) { m = r; o = { s: d[i - 1] + t * l, bok: (dx * qz - dz * qx) / l, odl: 0 }; } } o.odl = Math.sqrt(m); return o; }
function LSprzy(x, z, r) { const o = new Set(); for (let a = Math.floor((x - r) / 125); a <= Math.floor((x + r) / 125); a++) for (let b = Math.floor((z - r) / 125); b <= Math.floor((z + r) / 125); b++) for (const e of LS.siatka.get(a * 4096 + b) || []) o.add(e); return o; }
/* najbliższa ulica; k i wys pomagają odróżnić jezdnie leżące jedna nad drugą */
function LSnaj(x, z, r, f) { let m = 1e9, o = null; for (const e of LSprzy(x, z, r || 60)) { if (f && !f(e)) continue; const q = LSrzut(e, x, z), w = Math.max(0, q.odl - e.w * .6); if (w < m && q.odl <= (r || 60)) { m = w; o = { e, ...q }; } } return o; }
const LSkoniec = (e, zw) => LS.W[zw > 0 ? e.B : e.A], LSpocz = (e, zw) => LS.W[zw > 0 ? e.A : e.B];
const LSwyj = (w, e0) => w.st.filter(([e, zw]) => e !== e0 && !(e.jedno && zw < 0));
const LSn = e => LS.nazwy[e.n] || (e.rondo ? 'Rondo' : e.lacz ? 'Łącznik' : 'Droga bez nazwy');

/* ---------- światła: dwie fazy na skrzyżowanie, liczone z zegara ---------- */
const LCYKL = 52;
function LSstan(G, g, t) {
  if (zielonaFala.n) { const w = zielonaFala.stan(G, g); if (w) return w; }
  const f = (t + G.nr * 11.3) % LCYKL; if (!G.dwie) return f < 34 ? 'zielone' : f < 37 ? 'zolte' : f < 50 ? 'czerwone' : 'czerwonezolte';
  const q = (f + (g ? LCYKL / 2 : 0)) % LCYKL; return q < 20 ? 'zielone' : q < 23 ? 'zolte' : q < 50 ? 'czerwone' : 'czerwonezolte';
}
/* pieszy idzie, gdy auta na tej ulicy mają czerwone, i musi zdążyć zejść */
function LSpieszy(G, g, t) { if (zielonaFala.n && zielonaFala.trzyma(G)) return false; const f = (t + G.nr * 11.3) % LCYKL, q = G.dwie ? (f + (g ? LCYKL / 2 : 0)) % LCYKL : f; return G.dwie ? q > 25 && q < 41 : q > 38.5 && q < 45; }

/* ---------- budowa komórki 250 × 250 m ---------- */
const LK = 250, LG = .1, LCH = .12;      // bok komórki, wysokość ziemi i chodnika
const L_PRZ = new Map();
function LSprzeszkoda(C, q) { const r = (q.r || Math.hypot(q.w, q.d) / 2) + KZ; q.c = C; if (q.dom && !q.dom.q.includes(q)) { q.dom.q.push(q); (C.domy || (C.domy = new Set())).add(q.dom); } for (let i = Math.floor((q.x - r) / KP); i <= Math.floor((q.x + r) / KP); i++) for (let j = Math.floor((q.z - r) / KP); j <= Math.floor((q.z + r) / KP); j++) { const k = i * 8192 + j; let t = L_PRZ.get(k); if (!t) L_PRZ.set(k, t = []); t.push(q); C.klucze.add(k); } }
/* płaskie pola: jezdnie, chodniki, trawniki */
class Pole {
  constructor() { this.p = []; this.u = []; this.c = []; this.i = []; }
  wiel(pi, y, kol, sk) {
    const [o, ...dz] = pi, v = o.map(q => new THREE.Vector2(q[0], q[1])), h = dz.map(d => d.map(q => new THREE.Vector2(q[0], q[1]))), t = THREE.ShapeUtils.triangulateShape(v, h), all = v.concat(...h), k = this.p.length / 3, r = rgb(kol); for (const q of all) { this.p.push(q.x, y, q.y); this.u.push(q.x / sk, q.y / sk); this.c.push(r[0], r[1], r[2]); }
    /* trójkąt, który wystaje poza jedno oczko terenu, dzieli się wzdłuż linii siatki, żeby leżał równo na górce */
    const nowe = new Map(), wez = (x, z) => { const q = Math.round((x + 2e4) * 128) * 8388608 + Math.round((z + 2e4) * 128); let i = nowe.get(q); if (i === undefined) { i = this.p.length / 3; nowe.set(q, i); this.p.push(x, y, z); this.u.push(x / sk, z / sk); this.c.push(r[0], r[1], r[2]); } return i; }, cale = (a, b) => Math.floor(a / 25 + 1e-6) === Math.floor(b / 25 + 1e-6) || Math.abs(a - b) < .02;
    for (const [a, b, c] of t) { const A = all[a], B = all[b], Q = all[c], ob = (B.x - A.x) * (Q.y - A.y) - (B.y - A.y) * (Q.x - A.x) > 0; const x0 = Math.min(A.x, B.x, Q.x), x1 = Math.max(A.x, B.x, Q.x), z0 = Math.min(A.y, B.y, Q.y), z1 = Math.max(A.y, B.y, Q.y); if (!WYS.H || x1 - x0 < 6 && z1 - z0 < 6 && cale(x0, x1) && cale(z0, z1)) { if (ob) this.i.push(k + a, k + c, k + b); else this.i.push(k + a, k + b, k + c); continue; }
      WYS.potnij(ob ? [A.x, A.y, Q.x, Q.y, B.x, B.y] : [A.x, A.y, B.x, B.y, Q.x, Q.y], w => { const s = wez(w[0], w[1]); let p = wez(w[2], w[3]); for (let i = 4; i < w.length; i += 2) { const n = wez(w[i], w[i + 1]); if (n !== p && n !== s && p !== s) this.i.push(s, p, n); p = n; } }); }
  }
  siatka(mat, dod) {
    const n = this.p.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); const N = new Int8Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 1] = 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    if (dod === 'bok') { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a[i * 2 + 1] = -1; g.setAttribute('aBok', new THREE.BufferAttribute(a, 2)); } else if (dod !== undefined) g.setAttribute('aLas', new THREE.BufferAttribute(this.zas ? new Float32Array(n).fill(dod).fill(-1, ...this.zas) : new Float32Array(n).fill(dod), 1));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
function LSpola(t, X, Z) { const c = new Czytnik(t), o = []; while (c.jest) { const n = c.n(), p = []; let x = 0, z = 0; for (let i = 0; i < n; i++) { const m = c.n(), r = []; x = z = 0; for (let j = 0; j < m; j++) { x += c.z(); z += c.z(); r.push([X + x / 10, Z + z / 10]); } p.push(r); } o.push(p); } return o; }
function LSlinie(t, X, Z) { const c = new Czytnik(t), o = []; while (c.jest) o.push(c.p(c.n(), X, Z)); return o; }
const L_KOL = { trawa: 0x778a5a, las: 0x5f7040, laka: 0x8f9b62, boisko: 0x9aa56a, polna: 0x84905c, balast: 0x8b857b, piach: 0xcdbb92, rower: 0xb0685a, podworko: 0xa9a59c, pola: [0xa89a62, 0x8a9a52, 0xb7a56b, 0x7e8f4c, 0x9b8a5c, 0xc0ae72] };
const LSkolPola = q => L_KOL.pola[Math.floor(Math.abs(Math.sin(Math.round(q[0][0][0] / 400) * 12.9 + Math.round(q[0][0][1] / 400) * 78.2)) * 6)];
/* ziemia: osiem rodzajów nawierzchni, każdy jako jedna siatka na komórkę */
function* LSziemia(C) {
  const { d, X, Z, G } = C, dodaj = (P, m, x) => { if (P.i.length) G.add(P.siatka(m, x)); };
  let P = new Pole(); for (const q of C.jezd = LSpola(d.a, X, Z)) P.wiel(q, 0, 0xdfe1e6, 8); yield; for (const q of C.serw = LSpola(d.s, X, Z)) P.wiel(q, 0, 0xd4d2cd, 8); dodaj(P, MAT.droga, 'bok'); yield;
  P = new Pole(); for (const q of C.chod = LSpola(d.p, X, Z)) P.wiel(q, LCH, 0xe9e6df, 2.6); for (const q of C.row = LSpola(d.c, X, Z)) P.wiel(q, LCH, L_KOL.rower, 2.6); const [kos, zie] = LPklepiska(C, LSpola(d.q, X, Z)); C.kos = kos; for (const q of kos) P.wiel(q, LG, L_KOL.podworko, 3.4); dodaj(P, MAT.kostka); yield;
  P = new Pole(); for (const q of zie) P.wiel(q, LG, L_KOL.trawa, 7); LPkoleiny(C, C.polne = LSpola(d.g, X, Z)); for (const [k, kol] of [['o', L_KOL.trawa], ['m', L_KOL.laka], ['t', L_KOL.boisko], ['b', L_KOL.balast], ['i', L_KOL.piach]]) { for (const q of LSpola(d[k], X, Z)) { const v = .96 + Math.abs(Math.sin(q[0][0][0] * 3.1 + q[0][0][1])) * .08; P.wiel(q, LG, odcien(kol, v), 7); } if (k === 'm') P.zas = [P.p.length / 3, 0]; else if (k === 'i') P.zas[1] = P.p.length / 3; } yield;
  const pola = LSpola(d.f, X, Z), kPola = LSkolPola; for (const q of pola) P.wiel(q, LG, kPola(q), 7); if (C.polne.length) { const t = [[pola, kPola], [LSpola(d.m, X, Z), L_KOL.laka], [LSpola(d.l, X, Z), L_KOL.las]]; for (const q of C.polne) P.wiel(q, LG, LPtlo(C, q, t), 7); } dodaj(P, MAT.teren, 0); P = new Pole(); for (const q of C.lasy = LSpola(d.l, X, Z)) P.wiel(q, LG, L_KOL.las, 7); dodaj(P, MAT.teren, 1); yield;
  P = new Pole(); for (const q of C.woda = LSpola(d.w, X, Z)) P.wiel(q, .05, 0xffffff, 9); if (P.i.length) { const m = P.siatka(MAT.woda); m.renderOrder = 1; G.add(m); P = new Pole(); for (const q of C.woda) P.wiel(q, -.35, 0x4c4a3a, 7); dodaj(P, MAT.teren, 0); }
  /* pod spodem ciemna płyta, żeby na styku pól nigdy nie prześwitywało niebo */
  if (!C.tunel) { P = new Pole(); P.wiel([[[X, Z], [X + LK, Z], [X + LK, Z + LK], [X, Z + LK]]], -.05, 0x66665c, 7); dodaj(P, MAT.teren, 0); }
  const K = partia('mur', X, Z), kraw = (l, kol, gr, wy, sk) => { for (const p of l) for (let i = 1; i < p.length; i++) { const [ax0, az0] = p[i - 1], [bx0, bz0] = p[i], L0 = Math.hypot(bx0 - ax0, bz0 - az0), ile = WYS.H ? Math.max(1, Math.ceil(L0 / 9)) : 1; if (L0 < .05) continue; for (let cz = 0; cz < ile; cz++) { const ax = lerp(ax0, bx0, cz / ile), az = lerp(az0, bz0, cz / ile), bx = lerp(ax0, bx0, (cz + 1) / ile), bz = lerp(az0, bz0, (cz + 1) / ile), L = L0 / ile, nx = (bz - az) / L * gr, nz = -(bx - ax) / L * gr; K.czworokat([bx, 0, bz], [ax, 0, az], [ax + nx * sk, wy, az + nz * sk], [bx + nx * sk, wy, bz + nz * sk], odcien(kol, .82)); if (gr > .05 && !sk) K.czworokat([ax, wy, az], [bx, wy, bz], [bx + nx, wy, bz + nz], [ax + nx, wy, az + nz], kol, undefined, [0, 1, 0]); } } };
  kraw(LSlinie(d.k, X, Z), 0xb2afa6, .15, LCH + .012, 0); yield; kraw(LSlinie(d.r, X, Z), 0x857c62, .3, LG + .01, 1); yield; if (C.woda.length) { LSbrzegi(C); yield; }
}
/* linie na jezdni */
function LSmaluj(P, e, zw, s0, s1, b, sz, kol) { if (s1 - s0 < .08) return; const n = Math.max(1, Math.ceil((s1 - s0) / 4)); let q = null; const r = rgb(kol || 0xf1f1ea); for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n), a = LSjazda(e, zw, s, b - sz / 2), c = LSjazda(e, zw, s, b + sz / 2), y = e.h ? LSwys(e, zw > 0 ? s : e.L - s) + .012 : .012; if (q) { P.czworokat(q[0], q[1], [c.x, y, c.z], [a.x, y, a.z], r, undefined, [0, 1, 0]); P.b.push(0, -1, 0, -1, 0, -1, 0, -1); } q = [[a.x, y, a.z], [c.x, y, c.z]]; } }
function LSoznakuj(C) {
  const P = partia('linie', C.X, C.Z); P.b = P.b || []; const wK = (e, s) => { const q = LSat(e, s); return q.x >= C.X && q.x < C.X + LK && q.z >= C.Z && q.z < C.Z + LK; };
  for (const e of C.kr) {
    const a = e.S[0], b = e.L - e.S[1], zeb = s => e.zeb.some(z => Math.abs(z.s - s) < 4.4);
    if (e.kl !== 7 && !(e.kl > 4) && b - a > 8 && !e.rondo) {
      const sr = e.jedno ? (e.dwa ? 0 : null) : 0, ciag = s => (LS.W[e.A].st.length > 2 && s < a + 17 && e.kl < 4) || (LS.W[e.B].st.length > 2 && s > b - 17 && e.kl < 4);
      if (sr !== null) for (let s = a; s < b; s += 6) { const m = Math.min(b, s + 6); if (!wK(e, s + 1)) continue; { const q = LSat(e, s + 1); if (LRpusto(q.x, q.z, 'linia')) continue; } if (zeb(s + 1) || zeb(s + 4)) continue; if (ciag(s + 1)) LSmaluj(P, e, 1, s, m, sr, .13); else LSmaluj(P, e, 1, s, Math.min(b, s + (e.lim > 60 ? 4 : 2)), sr, .13); }
      if (e.kl < 3 && (e.lim > 60 || !e.miasto || e.kl === 0)) for (let s = a; s < b; s += 12) if (wK(e, s + 1)) for (const w of [-1, 1]) LSmaluj(P, e, 1, s, Math.min(b, s + 12), w * (e.w - .22), .13);
    }
    for (const z of e.zeb) if (wK(e, z.s)) { const n = Math.floor(e.w * 2 - .3), x0 = -(n - 1) / 2; for (let i = 0; i < n; i++) if (i % 1 === 0) LSmaluj(P, e, 1, z.s - 2, z.s + 2, x0 + i, .5); }
    for (const zw of [1, -1]) {
      if (zw < 0 && e.jedno) continue; const od = e.jedno ? -e.w + .15 : .1, sr = (od + e.w - .15) / 2, sz = e.w - .15 - od, sy = e.syg[zw > 0 ? 1 : 0], pr = e.pr[zw > 0 ? 1 : 0], kon = e.L - e.S[zw > 0 ? 1 : 0];
      if (sy) { if (wK(e, zw > 0 ? sy.s : e.L - sy.s)) LSmaluj(P, e, zw, sy.s - .45, sy.s, sr, sz); } else if (e.S[zw > 0 ? 1 : 0] > .5 && e.kl !== 7 && wK(e, zw > 0 ? kon : e.L - kon) && !zeb(zw > 0 ? kon : e.L - kon)) {
        if (pr === 3) LSmaluj(P, e, zw, kon - .5, kon, sr, sz); else if (pr === 2 && !e.lacz && e.kl < 6) for (let x = od + .35; x < e.w - .3; x += .62) { const q = LSjazda(e, zw, kon - .65, x), y = LSwys(e, zw > 0 ? kon : e.L - kon) + .012, c = Math.cos(q.k), s = Math.sin(q.k), f = (u, v) => [q.x + c * u - s * v, y, q.z + s * u + c * v]; P.czworokat(f(0, 0), f(.62, -.24), f(.62, .24), f(.62, .24), 0xf1f1ea, undefined, [0, 1, 0]); P.b.push(0, -1, 0, -1, 0, -1, 0, -1); }
      }
    }
  }
  LSstrzalki(C, P, wK, (e, s) => e.zeb.some(z => Math.abs(z.s - s) < 7.5));
}
/* tory tramwajowe: dwie szyny w jezdni albo na podkładach */
/* cienkie druty rysowane jako linie: z daleka nie rwą się na kropki */
const L_DRUT = { m: null };
/* wydzielone torowisko: tłuczeń, betonowe podkłady i szyny z rdzawymi bokami; w poprzek chodnika i ścieżki rowerowej leżą płyty równo z nawierzchnią */
function LStorowisko(P, D, T, a, L, s, c, s0, wCh) {
  const n = Math.max(1, Math.round(L / 1.75)), q = (u, o, y) => [a[0] + c * u - s * o, y, a[1] + s * u + c * o], g = [0, 1, 0];
  for (let i = 0; i < n; i++) { const u = L * i / n, v = L * (i + 1) / n, m = q((u + v) / 2, 0, 0), ch = wCh(m[0], m[2]), y = ch ? LCH + .012 : LG + .1;
    if (ch) for (const [o, w] of [[0, .41], [-.95, .36], [.95, .36]]) D.czworokat(q(u + .01, o - w, y - .004), q(u + .01, o + w, y - .004), q(v - .01, o + w, y - .004), q(v - .01, o - w, y - .004), odcien(0x6b6c6a, .94 + .12 * Math.abs(Math.sin((s0 + u) * 5.1 + o))), undefined, g);
    else { const B = [[-1.75, LG - .01], [-1.15, LG + .04], [1.15, LG + .04], [1.75, LG - .01]]; for (let k = 0; k < 3; k++) { const [o1, y1] = B[k], [o2, y2] = B[k + 1]; T.czworokat(q(u, o1, y1), q(u, o2, y2), q(v, o2, y2), q(v, o1, y1), 0xffffff, [(s0 + u) / 1.6, o1 * .9, (s0 + u) / 1.6, o2 * .9, (s0 + v) / 1.6, o2 * .9, (s0 + v) / 1.6, o1 * .9], g); } }
    for (const o of [-.5, .5]) { P.czworokat(q(u, o - .035, y), q(u, o + .035, y), q(v, o + .035, y), q(v, o - .035, y), 0xa9acae, undefined, g); if (ch) for (const z of [-1, 1]) { const o1 = o + z * .0625 - .0275, o2 = o + z * .0625 + .0275; P.czworokat(q(u, o1, y - .008), q(u, o2, y - .008), q(v, o2, y - .008), q(v, o1, y - .008), 0x1b1b1b, undefined, g); }
      else for (const z of [-1, 1]) { const e = o + z * .035, A = q(u, e, y - .07), B = q(v, e, y - .07), F = q(v, e, y), G = q(u, e, y), N = [-s * z, 0, c * z]; if (z > 0) P.czworokat(A, B, F, G, 0x6a4a38, undefined, N); else P.czworokat(B, A, G, F, 0x6a4a38, undefined, N); } } }
  for (let u = .65 - s0 % .65; u < L; u += .65) { const m = q(u, 0, 0); if (wCh(m[0], m[2])) continue; D.czworokat(q(u - .12, -1.05, LG + .052), q(u - .12, 1.05, LG + .052), q(u + .12, 1.05, LG + .052), q(u + .12, -1.05, LG + .052), odcien(0xa49f95, .94 + .12 * Math.abs(Math.sin((s0 + u) * 7.3))), undefined, g); }
}
function LStory(C) {
  const T = new Set(); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const t of LS.siatkaT.get(LSk(C.X + 1 + a * 125, C.Z + 1 + b * 125)) || []) T.add(t); C.tram = T.size > 0; C.tory = [...T]; const P = partia('metal', C.X, C.Z), D = partia('mur', C.X, C.Z), T0 = partia('tluczen', C.X, C.Z), wJ = (x, z) => C.jezd.some(p => LSwPolu(p, x, z)), wCh = (x, z) => [C.chod, C.row, C.serw].some(l => l && l.some(p => LSwPolu(p, x, z))), W = [];
  for (const t of T) for (let i = 1; i < t.p.length; i++) { const n = Math.max(1, Math.ceil((t.d[i] - t.d[i - 1]) / 7)); for (let m = 0; m < n; m++) { const a = [lerp(t.p[i - 1][0], t.p[i][0], m / n), lerp(t.p[i - 1][1], t.p[i][1], m / n)], b = [lerp(t.p[i - 1][0], t.p[i][0], (m + 1) / n), lerp(t.p[i - 1][1], t.p[i][1], (m + 1) / n)], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (x < C.X || x >= C.X + LK || z < C.Z || z >= C.Z + LK) continue; const j = wJ(x, z), y = j ? .014 : LG + .1, k = Math.atan2(b[1] - a[1], b[0] - a[0]), s = Math.sin(k), c = Math.cos(k), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (j) for (const o of [-.5, .5]) { const w = .04, q = (e, u) => [e[0] - s * (o + u), y, e[1] + c * (o + u)]; P.czworokat(q(a, -w), q(a, w), q(b, w), q(b, -w), 0x6d6a66, undefined, [0, 1, 0]); for (const [u0, u1] of [[-w - .05, -w], [w, w + .05]]) { const f = (e, u) => [e[0] - s * (o + u), y - .004, e[1] + c * (o + u)]; P.czworokat(f(a, u0), f(a, u1), f(b, u1), f(b, u0), 0x2a2b2d, undefined, [0, 1, 0]); } }
    else LStorowisko(P, D, T0, a, L, s, c, (t.d[i - 1] + (t.d[i] - t.d[i - 1]) * m / n), wCh);
    /* przewód jezdny i lina nośna nad nim: zwisa między słupami, a łączą je cienkie wieszaki */
    const wy = f => { const d = lerp(t.d[i - 1], t.d[i], f), u = (((d - 12) % 36) + 36) % 36 / 36; return 6.12 - 1.36 * u * (1 - u); }, ya = wy(m / n), yb = wy((m + 1) / n); W.push(a[0], 5.6, a[1], b[0], 5.6, b[1], a[0], ya, a[1], b[0], yb, b[1], b[0], 5.6, b[1], b[0], yb, b[1]); } }
  if (W.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); const M = C.siecT = new THREE.LineSegments(g, L_DRUT.m || (L_DRUT.m = new THREE.LineBasicMaterial({ color: 0x1c1e20 }))); M.matrixAutoUpdate = false; M.frustumCulled = false; C.G.add(M); }
  for (const t of T) for (let s = 12; s < t.L; s += 36) { const q = t.at(s), x = q.x - Math.sin(q.k) * 2.3, z = q.z + Math.cos(q.k) * 2.3; if (x < C.X || x >= C.X + LK || z < C.Z || z >= C.Z + LK || wJ(x, z) || C.serw.some(p => LSwPolu(p, x, z)) || C.zaj(x, z, 1.6)) continue; const R = new Rama(x, 0, z, q.k); R.walec('metal', 0x4f5a55, 0, 0, 0, .09, .12, 6.6, 7); R.pudlo('metal', 0x4f5a55, 0, 6.12, -1.3, .07, .07, 2.6, {}); R.pudlo('mur', 0x6b4a3a, 0, 6.02, -2.3, .09, .1, .09, {}); LSprzeszkoda(C, { x, z, r: .13 }); C.slupy.push([x, z]); }
}
function LSwPolu(p, x, z) { let c = false; for (const o of p) for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > z) !== (o[j][1] > z) && x < (o[j][0] - o[i][0]) * (z - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; }

/* ---------- wiadukty i tunele ---------- */
/* betonowe ściany ramp są twarde; tam, gdzie rampa łączy się z inną jezdnią, zostaje wolny przejazd */
function LSscianaRampy(C, e, s, d, y, y0, zn) {
  const h = (y + y0) / 2, gora = h > 0, most = gora && Math.min(y, y0) >= 3.4, dach = !gora && Math.min(y, y0) <= -4.4; if (Math.abs(h) < .4) return; const top = dach ? -1 : gora ? Math.max(y, y0) + (h > .6 ? .9 : .2) : 1, dol = most ? h - 1.2 : -99, W = LSat(e, s, zn * (e.w + .15));
  for (const u of [0, -.5, .5]) { const p = u ? LSat(e, s + d * u, zn * (e.w + .15)) : W; for (const f of LSprzy(p.x, p.z, 10)) if (f !== e) { const r = LSrzut(f, p.x, p.z), hf = LSwys(f, r.s); if (r.odl < f.w + .2 && hf > dol - .3 && hf < top + .1) return; } }
  LSprzeszkoda(C, { x: W.x, z: W.z, k: W.k, w: d + .15, d: .3, rampa: { gora, y: h, top, dol } });
}
/* krawężnik rampy przerywa się tam, gdzie z boku dochodzi inna ulica na tej samej wysokości */
function LSkrawedzRampy(e, p, r, zn, y0, y) {
  const N = 6, T = []; for (let j = 0; j <= N; j++) { const f = j / N, x = lerp(p.x, r.x, f) - Math.sin(p.k) * .15 * zn, z = lerp(p.z, r.z, f) + Math.cos(p.k) * .15 * zn, h = lerp(y0, y, f); let w = false; for (const o of LSprzy(x, z, 10)) if (o !== e && o.kl < 7) { const q = LSrzut(o, x, z); if (q.odl < o.w - .1 && Math.abs(LSwys(o, q.s) - h) < .6) { w = true; break; } } T.push(w); } if (!T.includes(true)) return [[p, r, zn, y0, y, 0, 0]];
  const o = [], P = f => ({ x: lerp(p.x, r.x, f), z: lerp(p.z, r.z, f), k: p.k }); for (let j = 0; j < N; j++) if (!T[j] && !T[j + 1]) o.push([P(j / N), P((j + 1) / N), zn, lerp(y0, y, j / N), lerp(y0, y, (j + 1) / N), j && T[j - 1] ? 1 : -1, T[j + 2] ? 1 : -1]); return o;
}
function LSmosty(C) {
  for (const e of C.kr) { if (!e.h) continue; const n = Math.max(2, Math.round(e.L / 5)), wezA = LS.W[e.A].st.length > 2, wezB = LS.W[e.B].st.length > 2; let q0 = null;
    for (let i = 0; i <= n; i++) { const s = i / n * e.L, a = LSat(e, s, -e.w), b = LSat(e, s, e.w), y = LSwys(e, s), q = { a, b, y, s }, m = LSat(e, s); if (q0 && m.x >= C.X && m.x < C.X + LK && m.z >= C.Z && m.z < C.Z + LK && Math.max(Math.abs(y), Math.abs(q0.y)) > .19) {
        const D = partia('droga', C.X, C.Z), M = partia('mur', C.X, C.Z), I = partia('metal', C.X, C.Z); D.b = D.b || []; const A0 = q0.a, B0 = q0.b, y0 = q0.y, uv = [A0, B0, b, a].flatMap(p => [p.x / 8, p.z / 8]); D.czworokat([A0.x, y0, A0.z], [B0.x, y0, B0.z], [b.x, y, b.z], [a.x, y, a.z], 0xffffff, uv, [0, 1, 0]); D.b.push(0, -1, 0, -1, 0, -1, 0, -1);
        for (const zn of [-1, 1]) LSscianaRampy(C, e, (s + q0.s) / 2, s - q0.s, y, y0, zn); const wjazd = (wezA && s < e.S[0] + 4) || (wezB && s > e.L - e.S[1] - 4), gora = (y + y0) / 2 > 0, dol = v => (gora ? (Math.min(y, y0) < 3.4 ? -.1 : v - 1.3) : v);
        const KW = gora ? [...LSkrawedzRampy(e, A0, a, -1, y0, y), ...LSkrawedzRampy(e, B0, b, 1, y0, y)] : [[A0, a, -1, y0, y, 0, 0], [B0, b, 1, y0, y, 0, 0]];
        for (const [p, r, zn, y0, y, ka, kb] of KW) { const o = (t, u) => [t.x - Math.sin(t.k) * u * zn, t.z + Math.cos(t.k) * u * zn], P1 = o(p, .3), P2 = o(r, .3), sc = (M_, f1, f2, g1, g2, h1, h2, kol) => { const u = [[f1[0], g1, f1[1]], [f2[0], g2, f2[1]], [f2[0], h2, f2[1]], [f1[0], h1, f1[1]]]; if (zn < 0) M_.czworokat(u[1], u[0], u[3], u[2], kol); else M_.czworokat(u[0], u[1], u[2], u[3], kol); }, czapa = (h1, h2) => { const u = [[p.x, h1, p.z], [r.x, h2, r.z], [P2[0], h2, P2[1]], [P1[0], h1, P1[1]]]; if (zn > 0) u.reverse(); M.czworokat(...u, 0xc9c6be, undefined, [0, 1, 0]); }, koniec = (a1, b1, d, g) => { const u = [[a1.x, d, a1.z], [b1[0], d, b1[1]], [b1[0], g, b1[1]], [a1.x, g, a1.z]]; M.czworokat(...u, 0xb7b4ac); M.czworokat(u[1], u[0], u[3], u[2], 0xb7b4ac); };
            const murek = (u, v) => (u + v > 0 ? Math.max(u, v) > .19 : Math.min(u, v) < -.4 && Math.min(u, v) >= -4.4), nast = i < n ? LSwys(e, (i + 1) / n * e.L) : 0, tu = murek(y0, y), pocz = tu && !(i > 1 && murek(LSwys(e, (i - 2) / n * e.L), y0)), kon = tu && !(i < n && murek(y, nast)); if (ka > 0 || !ka && pocz) koniec(p, P1, gora ? -.1 : LG - .05, gora ? y0 + .2 : 1); if (kb > 0 || !kb && kon) koniec(r, P2, gora ? -.1 : LG - .05, gora ? y + .2 : 1);
          if (gora) { sc(M, P1, P2, dol(y0), dol(y), y0 + .2, y + .2, 0xb7b4ac); czapa(y0 + .2, y + .2); { const u = [[p.x, y0 - .02, p.z], [r.x, y - .02, r.z], [r.x, y + .2, r.z], [p.x, y0 + .2, p.z]]; if (zn < 0) M.czworokat(...u, 0xb7b4ac); else M.czworokat(u[1], u[0], u[3], u[2], 0xb7b4ac); } if (!wjazd && Math.min(y, y0) > .5) { for (const [h, g] of [[.55, .3], [1.05, .08]]) { sc(I, P1, P2, y0 + h, y + h, y0 + h + g, y + h + g, 0x9aa1a6); sc(I, [p.x, p.z], [r.x, r.z], y0 + h, y + h, y0 + h + g, y + h + g, 0x9aa1a6); I.czworokat([r.x, y + h, r.z], [p.x, y0 + h, p.z], [p.x, y0 + h + g, p.z], [r.x, y + h + g, r.z], 0x9aa1a6); I.czworokat([p.x, y0 + h, p.z], [r.x, y + h, r.z], [r.x, y + h + g, r.z], [p.x, y0 + h + g, p.z], 0x9aa1a6); } } }
          else { const kr = Math.min(y, y0) < -.4; const w = [[p.x, y0 - .05, p.z], [r.x, y - .05, r.z], [r.x, LG + .02, r.z], [p.x, LG + .02, p.z]]; M.czworokat(w[1], w[0], w[3], w[2], 0xb0ada5); M.czworokat(w[0], w[1], w[2], w[3], 0xb0ada5); if (kr && !(Math.min(y, y0) < -4.4)) { sc(M, [p.x, p.z], [r.x, r.z], LG, LG, 1.0, 1.0, 0xbdbab2); M.czworokat([r.x, LG, r.z], [p.x, LG, p.z], [p.x, 1, p.z], [r.x, 1, r.z], 0xbdbab2); M.czworokat([p.x, LG, p.z], [r.x, LG, r.z], [r.x, 1, r.z], [p.x, 1, p.z], 0xbdbab2); czapa(1, 1); } } }
        if (gora && Math.min(y, y0) >= 3.4) { M.czworokat([a.x, y - 1.3, a.z], [b.x, y - 1.3, b.z], [B0.x, y0 - 1.3, B0.z], [A0.x, y0 - 1.3, A0.z], 0x8f8c85, undefined, [0, -1, 0]); if (i % 5 === 2) for (const u of [-.55, .55]) { const p = LSat(e, s, e.w * u); let wol = true; for (const f of LSprzy(p.x, p.z, 14)) if (f !== e) { const r = LSrzut(f, p.x, p.z); if (r.odl < f.w + 1 && Math.abs(LSwys(f, r.s)) < 1.5) wol = false; } if (wol) { new Rama(p.x, 0, p.z, p.k).walec('mur', 0xa9a69e, 0, -.1, 0, .5, .5, y - 1.1, 12); C.mosty.push({ x: p.x, z: p.z, r: .5 }); } } }
        if (!gora && Math.min(y, y0) < -4.4) { /* strop tunelu: od dołu beton, z góry nawierzchnia */ M.czworokat([a.x, -.55, a.z], [b.x, -.55, b.z], [B0.x, -.55, B0.z], [A0.x, -.55, A0.z], 0x8f8c85, undefined, [0, -1, 0]); partia('kostka', C.X, C.Z).czworokat([A0.x, -.02, A0.z], [B0.x, -.02, B0.z], [b.x, -.02, b.z], [a.x, -.02, a.z], 0xb9b6ae, uv, [0, 1, 0]); if (i % 3 === 0) for (const u of [-.8, .8]) { const p = LSat(e, s, e.w * u); new Rama(p.x, 0, p.z, p.k).pudlo('lampa', 0xffffff, 0, -.68, 0, 1.4, .1, .25, {}); } if (q0.y > y ? LSwys(e, s - e.L / n) > -4.4 : false) { /* czoło stropu */ } }
      } q0 = q; } }
}
