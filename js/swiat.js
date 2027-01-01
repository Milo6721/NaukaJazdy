/* ============================================================
   ŚWIAT 3D — teren, jezdnie, chodniki, oznakowanie, sygnalizacja,
   rozmieszczenie zabudowy i lasu, tory, mosty, pogoda i pora dnia.
   ============================================================ */
'use strict';
let scena, kamera, render, slonce, niebo, otocz;
const swiat = { znaki: [], poswiaty: [], lampy: [], miejsca: [], sygnaly: [], ladowanie: null };
const pogoda = { rodzaj: 'slonce', noc: false, zachod: false, get mokro() { return this.rodzaj === 'deszcz' || this.rodzaj === 'burza'; }, get sucho() { return this.rodzaj === 'slonce' || this.rodzaj === 'mgla'; } };

/* ---------- przeszkody do zderzeń ---------- */
/* KZ: przeszkoda trafia też do sąsiednich kratek, jeśli auto może jej dotknąć, gdy jego środek jest jeszcze za granicą */
const siatkaPrzeszkod = new Map(), KP = 16, KZ = 2.6;
function dodajPrzeszkode(q) {
  const r = (q.r || Math.hypot(q.w, q.d) / 2) + KZ;
  for (let i = Math.floor((q.x - r) / KP); i <= Math.floor((q.x + r) / KP); i++) for (let j = Math.floor((q.z - r) / KP); j <= Math.floor((q.z + r) / KP); j++) { const k = i + ':' + j; if (!siatkaPrzeszkod.has(k)) siatkaPrzeszkod.set(k, []); siatkaPrzeszkod.get(k).push(q); }
}
const przeszkodyMiasta = { f: null };   // Łódź ma własną siatkę przeszkód
const przeszkodyPrzy = (x, z) => (przeszkodyMiasta.f ? przeszkodyMiasta.f(x, z) : siatkaPrzeszkod.get(Math.floor(x / KP) + ':' + Math.floor(z / KP)) || []);
/* wektor wypychający okrąg (x,z,r) z przeszkody albo null */
/* ściana rampy albo bariera wiaduktu: nie zatrzymuje tego, kto jest nad nią, ani tego, kto przejeżdża dołem pod wiaduktem */
const mijaRampe = (R, y) => (y === undefined ? R.dol > -50 || R.top < 0 : y > R.top || y < R.dol);
function wypchnij(q, x, z, r, y) {
  if (q.rampa && mijaRampe(q.rampa, y)) return null;
  if (q.r) { const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = r + q.r - d; return m > 0 ? [dx / (d || 1) * m, dz / (d || 1) * m] : null; }
  const c = Math.cos(q.k), s = Math.sin(q.k), dx = x - q.x, dz = z - q.z, lx = dx * c + dz * s, lz = -dx * s + dz * c, nx = kl(lx, -q.w / 2, q.w / 2), nz = kl(lz, -q.d / 2, q.d / 2);
  let ex = lx - nx, ez = lz - nz, d = Math.hypot(ex, ez);
  if (d >= r) return null;
  if (d < 1e-4) { const a = q.w / 2 - Math.abs(lx), b = q.d / 2 - Math.abs(lz); if (a < b) { ex = Math.sign(lx) * (a + r); ez = 0; } else { ex = 0; ez = Math.sign(lz) * (b + r); } } else { ex *= (r - d) / d; ez *= (r - d) / d; }
  return [ex * c - ez * s, ex * s + ez * c];
}

/* ---------- strefy i ukształtowanie terenu ---------- */
const szumT = (x, z) => Math.sin(x * .011 + 1.3) * Math.cos(z * .013 - .7) + .5 * Math.sin(x * .027 - z * .021) + .25 * Math.cos(x * .061 + z * .047);
function strefa(x, z, d) {
  if (d === undefined) d = najblizszaDroga(x, z, undefined, 70);
  if (d) { const s = d.bok > 0 ? 1 : 0; let t = d.o.zab[s]; if (t === 'las' && d.o.klucz !== 'lesna') t = 'pole'; if (d.odl < 58 || t !== 'las') return t; }
  return 'pole';
}
function wysokosc(x, z, d) {
  if (d === undefined) d = najblizszaDroga(x, z, undefined, 70);
  const dr = d ? d.odl - d.o.u.pol : 80, rk = odlegloscOd(KOLEJ, x, z), rz = odlegloscOd(RZEKA, x, z);
  let h = (szumT(x, z) + .7) * 5.5 * gladko(15, 80, Math.min(dr, rk + 6)) + gladko(430, 720, Math.max(Math.abs(x + 40), Math.abs(z + 20) * 1.08)) * (14 + 12 * szumT(x * .7, z * .7 + 50)) * gladko(12, 90, dr);
  h = Math.max(h, -.4) - .1; if (dr < 13) h = Math.min(h, -.12);
  const pl = Math.max(Math.abs(x - PLAC.x) - 29, Math.abs(z - PLAC.z) - 24); if (pl < 34) h = lerp(-.12, h, gladko(9, 34, pl));
  if (rz < 34) h = lerp(-4.1, Math.min(h, .6), gladko(RZEKA_SZER - 3, RZEKA_SZER + 11, rz));
  return h;
}
function budujTeren(G) {
  const nx = 200, nz = 187, p = new Partia(), W = nx + 1, dane = [];
  const KOL = { las: [0x566341, 0x4c583a, 0x625d41], pole: [0xb3a56f, 0x7b8a5a, 0x8c9864], inne: [0x70815a, 0x687953, 0x788962] };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - .5) * SWIAT_X, z = (j / nz - .5) * SWIAT_Z, d = najblizszaDroga(x, z, undefined, 70), h = wysokosc(x, z, d), s = strefa(x, z, d);
    const t = KOL[s] || KOL.inne, q = s === 'pole' ? Math.abs(Math.floor(x / 95) + Math.floor((z + x * .3) / 70)) % 3 : (Math.floor((szumT(x * 4, z * 4) + 2) * 2.2)) % 3;
    let c = rgb(t[q]); const v = .9 + .12 * Math.sin(x * .3) * Math.cos(z * .27); c = h < -1.6 ? odcien(0x7b6f54, v) : c.map(a => a * v);
    dane.push([x, h, z, c, s === 'las' ? 1 : 0]);
  }
  for (const [x, h, z, c] of dane) { p.p.push(x, h, z); p.u.push(x / 7, z / 7); p.c.push(...c); }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const H = (a, b) => dane[kl(b, 0, nz) * W + kl(a, 0, nx)][1], ax = H(i - 1, j) - H(i + 1, j), az = H(i, j - 1) - H(i, j + 1), l = Math.hypot(ax, 15, az); p.n.push(ax / l, 15 / l, az / l); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i; p.i.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  swiat.teren = { nx, nz, d: dane }; const gT = p.geometria(); gT.setAttribute('aLas', new THREE.Float32BufferAttribute(dane.map(q => q[4]), 1)); const m = new THREE.Mesh(gT, MAT.teren); m.receiveShadow = true; G.add(m);
  const w = new Partia(); wstega(w, RZEKA.p, () => [-RZEKA_SZER - 9, RZEKA_SZER + 9], -1.55, 0xffffff); const r = new THREE.Mesh(w.geometria(), MAT.woda); r.receiveShadow = true; G.add(r);
}
/* wstęga wzdłuż łamanej; bok(i) → [lewo, prawo] */
function wstega(P, p, bok, y, kol, aB, sr = 0) {
  let a = null, dl = 0;
  for (let i = 0; i < p.length; i++) {
    const q = i + 1 < p.length ? p[i + 1] : p.po || p[i], r = i ? p[i - 1] : p.przed || p[0], k = Math.atan2(q[1] - r[1], q[0] - r[0]), [l, pr] = bok(i), Y = typeof y === 'function' ? y(i) : y;
    if (i) dl += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const b = [[p[i][0] - Math.sin(k) * l, Y, p[i][1] + Math.cos(k) * l], [p[i][0] - Math.sin(k) * pr, Y, p[i][1] + Math.cos(k) * pr], l, pr];
    if (a) { const u = q => [q[0] / 8, q[2] / 8]; P.czworokat(a[0], a[1], b[1], b[0], kol, [...u(a[0]), ...u(a[1]), ...u(b[1]), ...u(b[0])], [0, 1, 0]);
      if (aB !== undefined) { P.b = P.b || []; P.b.push(a[2] - sr, aB, a[3] - sr, aB, b[3] - sr, aB, b[2] - sr, aB); } }
    a = b;
  }
}

/* ---------- zatoki postojowe ---------- */
const ZATOKI = [
  { a: 'P', b: 'R', od: 38, do: 66, gl: 2.6, typ: 'rownolegle' }, { a: 'J', b: 'G', od: 62, do: 90, gl: 5.4, typ: 'prostopadle' },
  { a: 'B', b: 'M', od: 60, do: 92, gl: 2.6, typ: 'rownolegle' }, { a: 'M', b: 'R', od: 34, do: 60, gl: 2.6, typ: 'rownolegle' }, { a: 'K', b: 'M', od: 44, do: 70, gl: 2.6, typ: 'rownolegle' }, { a: 'T', b: 'D', od: 70, do: 100, gl: 5.4, typ: 'prostopadle' }
];
function przygotujZatoki() {
  ZATOKI.forEach((q, nr) => { Object.assign(q, odcinekMiedzy(q.a, q.b)); const sr = punktDrogi(q.o, q.zw, (q.od + q.do) / 2, q.o.u.pol + q.gl / 2 + 1); obrysy.push({ x: sr.x, z: sr.z, k: sr.k, w: q.do - q.od + 4, d: q.gl + 5 });
    const kr = q.typ === 'rownolegle' ? 6.6 : 2.7, n = Math.floor((q.do - q.od - 3) / kr), wolne = Math.floor(n / 2); q.kr = kr; q.n = n;
    for (let i = 0; i < n; i++) { const p = punktDrogi(q.o, q.zw, q.od + 1.5 + (i + .5) * kr, q.o.u.pol + (q.typ === 'rownolegle' ? 1.3 : 2.75)); swiat.miejsca.push({ x: p.x, z: p.z, k: q.typ === 'rownolegle' ? p.k : kat(p.k + Math.PI / 2), szer: q.typ === 'rownolegle' ? 2.5 : 2.7, dl: q.typ === 'rownolegle' ? 6.6 : 5.4, zatoka: nr, wolne: i === wolne, typ: q.typ, o: q.o, zw: q.zw }); } });
}
function glebokoscZatoki(o, sg, s) { for (const q of ZATOKI) if (q.o === o && q.zw === sg) { const t = sg > 0 ? s : o.L - s; if (t > q.od && t < q.do) return q.gl * Math.min(1, (t - q.od) / 1.2, (q.do - t) / 1.2); } return 0; }

/* ---------- jezdnie, krawężniki, chodniki ---------- */
/* kawałek łamanej, który pamięta sąsiednie punkty — dzięki temu styki kawałków nie mają szczelin */
function wycinek(p, a, b) { const c = p.slice(a, b); c.przed = p[a - 1]; c.po = p[b]; return c; }
function brzeg(p, zn, chodnik, szer) {
  if (!chodnik) return pobocze(p, zn);
  /* zn: 1 = poza jezdnią jest po prawej stronie łamanej */
  let a = null, dl = 0;
  for (let i = 0; i < p.length; i++) {
    const q = i + 1 < p.length ? p[i + 1] : p.po || p[i], r = i ? p[i - 1] : p.przed || p[0]; let nx = -(q[1] - r[1]), nz = q[0] - r[0]; const l = Math.hypot(nx, nz) || 1; nx *= zn / l; nz *= zn / l;
    if (i) dl += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const P = (o, y) => { const x = p[i][0] + nx * o, z = p[i][1] + nz * o; return [x, y > 0 ? lerp(.011, y, wysChodnika(x, z)) : y, z]; };
    const b = [P(0, -.02), P(0, .13), P(.2, .14), P(szer, .14), P(szer + .05, -.5)]; b.dl = dl;
    if (a) for (let n = 0; n < b.length - 1; n++) {
      const M = partia(n === 2 ? 'kostka' : 'mur', p[i][0], p[i][1]), kol = [0xa9a7a1, 0xbdbbb4, 0xd6d2ca, 0x8f8d88][n], u = [a.dl / 1.6, n, b.dl / 1.6, n, b.dl / 1.6, n + szer / 1.6, a.dl / 1.6, n + szer / 1.6], no = n === 0 ? [-nx, 0, -nz] : n === 3 ? [nx, 0, nz] : [0, 1, 0];
      if (zn > 0) M.czworokat(b[n], a[n], a[n + 1], b[n + 1], kol, u, no); else M.czworokat(a[n], b[n], b[n + 1], a[n + 1], kol, u, no);
    }
    a = b;
  }
}
/* droga bez krawężnika: żwir i piach, które nachodzą na brzeg asfaltu, a z drugiej strony nierówno wchodzą w trawę (wzór rysuje materiał „pobocze”) */
function pobocze(p, zn) {
  let a = null, dl = 0;
  for (let i = 0; i < p.length; i++) {
    const q = i + 1 < p.length ? p[i + 1] : p.po || p[i], r = i ? p[i - 1] : p.przed || p[0]; let nx = -(q[1] - r[1]), nz = q[0] - r[0]; const l = Math.hypot(nx, nz) || 1; nx *= zn / l; nz *= zn / l;
    if (i) dl += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const b = [[-.4, .008], [.04, .006], [1.1, -.05], [1.9, -.16]].map(([o, y]) => [p[i][0] + nx * o, y, p[i][1] + nz * o, o]); b.dl = dl;
    if (a) for (let n = 0; n < 3; n++) { const M = partia('pobocze', p[i][0], p[i][1]), u = [b.dl / 1.6, b[n][3] / 1.6, a.dl / 1.6, a[n][3] / 1.6, a.dl / 1.6, a[n + 1][3] / 1.6, b.dl / 1.6, b[n + 1][3] / 1.6]; if (zn > 0) M.czworokat(b[n], a[n], a[n + 1], b[n + 1], 0xffffff, u, [0, 1, 0]); else M.czworokat(a[n], b[n], b[n + 1], a[n + 1], 0xffffff, [u[2], u[3], u[0], u[1], u[6], u[7], u[4], u[5]], [0, 1, 0]); }
    a = b;
  }
}
function budujJezdnie() {
  for (const o of odcinki) {
    const A = ramieOd(wezly[o.a], o).T, B = o.L - ramieOd(wezly[o.b], o).T, n = Math.ceil((B - A) / 2.5), os = [], bl = [], bp = [], S = [];
    for (let i = 0; i <= n; i++) { const s = lerp(A, B, i / n), q = o.os.at(s); S.push(s); os.push([q.x, q.z]); }
    for (let i = 0; i < n; i += 24) { const cz = wycinek(os, i, i + 25), m = cz[cz.length >> 1]; wstega(partia('droga', m[0], m[1]), cz, () => [-o.u.pol, o.u.pol], 0, 0xffffff, o.u.pas + (o.u.chodnik ? 0 : 200)); }
    for (const [sg, t] of [[1, bp], [-1, bl]]) S.forEach(s => { const g = glebokoscZatoki(o, sg, s), q = punktDrogi(o, 1, s, sg * (o.u.pol + g)); t.push([q.x, q.z]); });
    ZATOKI.forEach(q => { if (q.o !== o) return; for (let s = q.od; s < q.do; s += 1) { const f = (t, b) => { const e = punktDrogi(o, q.zw, t, o.u.pol + b); return [e.x, .001, e.z]; }, g = t => glebokoscZatoki(o, q.zw, q.zw > 0 ? t : o.L - t); const P = partia('droga', f(s, 0)[0], f(s, 0)[2]), a = f(s, -.05), b = f(s, g(s)), c = f(s + 1, g(s + 1)), d = f(s + 1, -.05), u = e => [e[0] / 8, e[2] / 8]; P.czworokat(a, b, c, d, 0xe8e2da, [...u(a), ...u(b), ...u(c), ...u(d)], [0, 1, 0]); P.b = P.b || []; P.b.push(0, -1, 0, -1, 0, -1, 0, -1); } });
    brzeg(bp, 1, !!o.u.chodnik, CHOD); brzeg(bl, -1, !!o.u.chodnik, CHOD);
  }
  for (const w of Object.values(wezly)) {
    if (!w.obrys) { const o = w.ramiona[0].o, z = o.u.zamieszkania ? 8.5 : 0; if (z) { const P = partia('droga', w.x, w.z); for (let k = 0; k < 24; k++) { const f = e => [w.x + Math.cos(e / 24 * TAU) * z, .004, w.z + Math.sin(e / 24 * TAU) * z], a = f(k), b = f(k + 1); P.czworokat([w.x, .004, w.z], b, a, a, 0xffffff, [w.x / 8, w.z / 8, b[0] / 8, b[2] / 8, a[0] / 8, a[2] / 8, a[0] / 8, a[2] / 8], [0, 1, 0]); P.b = P.b || []; P.b.push(0, -1, 0, -1, 0, -1, 0, -1); } } continue; }
    const P = partia('droga', w.x, w.z), n = w.obrys.length; P.b = P.b || [];
    for (let i = 0; i < n; i++) { const a = w.obrys[i], b = w.obrys[(i + 1) % n]; P.czworokat([w.x, .002, w.z], [b[0], .002, b[1]], [a[0], .002, a[1]], [a[0], .002, a[1]], 0xffffff, [w.x / 8, w.z / 8, b[0] / 8, b[1] / 8, a[0] / 8, a[1] / 8, a[0] / 8, a[1] / 8], [0, 1, 0]); P.b.push(0, -1, 0, -1, 0, -1, 0, -1); }
    for (const g of w.naroza) brzeg(g.p, -1, !!(g.a.o.u.chodnik && g.b.o.u.chodnik), CHOD);
    if (w.rodzaj === 'r') { const R = new Rama(w.x, 0, w.z, 0); R.walec('mur', 0xb7aea0, 0, 0, 0, RONDO_WYSPA + .9, RONDO_WYSPA + 1, .07, 40); R.walec('mur', 0xd8d5cd, 0, 0, 0, RONDO_WYSPA, RONDO_WYSPA + .05, .26, 40); R.walec('teren', 0x74984a, 0, .2, 0, RONDO_WYSPA - 1.4, RONDO_WYSPA - .25, .5, 40); R.walec('mur', 0xb7aea0, 0, .5, 0, 1.5, 1.8, 1.1, 10); R.walec('mur', 0x8f887c, 0, 1.6, 0, .35, .6, 3.4, 8);
      for (let i = 0; i < 14; i++) { const k = i / 14 * TAU; posadz('krzak', w.x + Math.cos(k) * 4.6, .5, w.z + Math.sin(k) * 4.6, .75); } dodajPrzeszkode({ x: w.x, z: w.z, r: RONDO_WYSPA }); }
  }
}

/* ---------- oznakowanie poziome ---------- */
function linia(o, zw, s0, s1, bok, szer, kol, y) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 3)), p = []; for (let i = 0; i <= n; i++) { const q = punktDrogi(o, zw, lerp(s0, s1, i / n), bok); p.push([q.x, q.z]); }
  wstega(partia('linie', p[0][0], p[0][1]), p, () => [-szer / 2, szer / 2], y || .012, kol || 0xe9e9e2, o.u.pas);
}
function budujLinie() {
  for (const o of odcinki) {
    const ra = ramieOd(wezly[o.a], o), rb = ramieOd(wezly[o.b], o), A = ra.S, B = o.L - rb.S, u = o.u;
    if (u.pol > 3.2) {
      for (let s = A; s < B; s += 6) { const e = Math.min(s + 6, B), k = Math.abs(kat(o.os.at(s + 10).k - o.os.at(s - 4).k)), prz = PRZEJAZDY.some(q => q.o === o && Math.abs(q.s - s) < 28), blisko = s - A < 22 || B - s < 28 || prz;
        if (u.tram) { linia(o, 1, s, e, 0, .12); if (blisko) for (const b of [-3.35, 3.35]) linia(o, 1, s, e, b, .12); else for (const b of [-3.35, 3.35]) linia(o, 1, s, s + 2, b, .12); }
        else if (blisko || k > .22) { if (k > .22 && u.las) { linia(o, 1, s, e, -.14, .12); linia(o, 1, s, e, .14, .12); } else linia(o, 1, s, e, 0, .14); }
        else linia(o, 1, s, s + 2.4, 0, .14); }
    }
    if (u.las) for (const b of [-1, 1]) linia(o, 1, ra.T, o.L - rb.T, b * (u.pol - (u.pol > 4.5 ? .75 : .25)), .14);
    if (u.tram) for (const b of [-1, 1]) linia(o, 1, A, B, b * (u.pol - .3), .1);
    for (const [w, r] of [[wezly[o.a], ra], [wezly[o.b], rb]]) {
      if (w.rodzaj === 'k') continue; const zw = r.zw;
      if (r.zebra) for (let b = -u.pol + .55; b < u.pol - .2; b += 1) linia(o, zw, r.T + .9, r.T + 4.9, b, .5, 0xf1f1ea);
      const wjazd = wolnoJechac(o, -zw); if (!wjazd) continue;
      const bp = -u.pol + .25, bk = u.jedno ? u.pol - .25 : -.15, sr = (bp + bk) / 2, sz = bk - bp;
      if (r.regula === 'stop' || r.regula === 'swiatla') { const q0 = punktDrogi(o, zw, r.S - .5, sr), q1 = punktDrogi(o, zw, r.S, sr); wstega(partia('linie', q0.x, q0.z), [[q0.x, q0.z], [q1.x, q1.z]], () => [-sz / 2, sz / 2], .013, 0xf1f1ea, u.pas); }
      if (r.regula === 'ustap' || r.regula === 'rondo') for (let b = bp + .3; b < bk; b += .75) { const P = partia('linie', w.x, w.z), f = (s, c) => { const q = punktDrogi(o, zw, s, c); return [q.x, .013, q.z]; }, a = f(r.S - .6, b - .25), c = f(r.S - .6, b + .25), d = f(r.S, b); P.czworokat(a, d, c, c, 0xf1f1ea, undefined, [0, 1, 0]); P.czworokat(c, d, a, a, 0xf1f1ea, undefined, [0, 1, 0]); P.b = P.b || []; for (let i = 0; i < 8; i++) P.b.push(0, u.pas); }
      if (r.regula === 'rowne') linia(o, zw, r.S, r.S + 12, 0, .14);
    }
  }
  for (const q of ZATOKI) { for (let i = 0; i <= q.n; i++) { const a = punktDrogi(q.o, q.zw, q.od + 1.5 + i * q.kr, q.o.u.pol), b = punktDrogi(q.o, q.zw, q.od + 1.5 + i * q.kr, q.o.u.pol + q.gl - .1); wstega(partia('linie', a.x, a.z), [[a.x, a.z], [b.x, b.z]], () => [-.06, .06], .014, 0xf1f1ea, 9); } linia(q.o, q.zw, q.od + 1, q.do - 1, q.o.u.pol + .02, .12); }
  const w = wezly.R; for (const r of w.ramiona) for (let i = 0; i < 9; i += 2) { const k = r.kat + (i - 4) * .035 - .1, f = e => [w.x + Math.cos(e) * (RONDO_R - .1), w.z + Math.sin(e) * (RONDO_R - .1)]; wstega(partia('linie', w.x, w.z), [f(k), f(k + .04)], () => [-.12, .12], .013, 0xf1f1ea, 9); }
}

/* ---------- znaki pionowe ---------- */
const ATLAS_N = 8, atlas = { nr: {}, zad: [] };
function komorka(id, param) { const k = id + (param ? '_' + param : ''); if (!(k in atlas.nr)) { atlas.nr[k] = atlas.zad.length; atlas.zad.push([id, param]); } return atlas.nr[k]; }
const NIE_KWADRAT = { D42: .42, D43: .42, D40: .66, D41: .66, T6a: .5, T1: .4, A7: 1, G3: 1 };
function tarcza(id, param, x, y, z, k, s) {
  const i = komorka(id, param), u = (i % ATLAS_N) / ATLAS_N, v = 1 - (Math.floor(i / ATLAS_N) + 1) / ATLAS_N, e = 1 / ATLAS_N, uv = [u, v, u + e, v, u + e, v + e, u, v + e], h = s / 2, cx = -Math.sin(k), cz = Math.cos(k), P = (a, b, o) => [x + cx * a - Math.cos(k) * o, y + b, z + cz * a - Math.sin(k) * o];
  partia('znak', x, z).czworokat(P(-h, -h, .06), P(h, -h, .06), P(h, h, .06), P(-h, h, .06), 0xffffff, uv);
  partia('znakTyl', x, z).czworokat(P(h, -h, .045), P(-h, -h, .045), P(-h, h, .045), P(h, h, .045), 0xffffff, [u + e, v, u, v, u, v + e, u + e, v + e]);
}
/* lista znaków na jednym słupku: [id, param, skala?] od góry */
const latarnie = [];
function postawZnaki(lista, o, zw, s, dod) {
  const gdzie = d => punktDrogi(o, zw, s, o.u.pol + (o.u.chodnik ? .75 : 1.5) + (dod || 0) + d); let q = gdzie(0), y = 2.35 + (lista.length - 1) * .9;
  /* gdy tuż przed znakiem stoi latarnia, znak odsuwa się w bok, żeby kierowca go widział */
  const c = Math.cos(q.k), n = Math.sin(q.k); if (latarnie.some(t => { const a = (q.x - t.x) * c + (q.z - t.z) * n; return a > .2 && a < 11 && Math.abs(-(q.x - t.x) * n + (q.z - t.z) * c) < .5; })) q = gdzie(.65);
  const zn = zapamietajZnak(q.x, q.z, () => { new Rama(q.x, 0, q.z, 0).walec('metal', 0x9ea3a7, 0, -.4, 0, .035, .035, y + .9, 6);
  for (const [id, param, sk] of lista) { const S = (sk || 1) * (o.u.las ? 1.05 : .9); tarcza(id, param, q.x, y + (NIE_KWADRAT[id] < .6 ? .2 : 0), q.z, q.k, S); if (id !== 'T6a' && id !== 'T1') swiat.znaki.push({ id, param, x: q.x, z: q.z, k: q.k }); y -= .92; } });
  zn.q = { x: q.x, z: q.z, r: .06, znak: zn }; dodajPrzeszkode(zn.q);
}
function rozstawZnaki() {
  for (const w of Object.values(wezly)) for (const r of w.ramiona) {
    const o = r.o, zw = -r.zw, L = o.L, u = o.u, dl = L - r.S; if (w.rodzaj === 'k') continue;
    const wyj = wolnoJechac(o, r.zw), wj = wolnoJechac(o, zw);
    if (wj) {
      const l = []; const S = dl - 1.2;
      if (r.regula === 'stop') l.push(['B20']); else if (r.regula === 'ustap') l.push(['A7']); else if (r.regula === 'rondo') l.push(['C12'], ['A7']); else if (r.regula === 'glowna' && w.rodzaj === 'z') { l.push(['D1']); if (w.id === 'N') l.push(['T6a', w.ramiona.indexOf(r)]); }
      const zz = w.zakazy.filter(q => q.skad === drugi(o, w.id)); zz.forEach(q => l.push([q.znak]));
      if (l.length) postawZnaki(l, o, zw, S);
      if (r.zebra) postawZnaki([['D6']], o, zw, L - r.T - 5.3, l.length && u.chodnik ? 1.5 : 0); /* bliżej domów, żeby nie chował się za znakiem przed skrzyżowaniem */
      if (r.regula === 'rowne' && L > 110) postawZnaki([['A5']], o, zw, dl - 42);
      if (r.regula === 'rondo') postawZnaki([['A8']], o, zw, dl - 44);
      if (r.regula === 'swiatla') postawZnaki([['A29']], o, zw, dl - 46);
      if (u.klucz === 'x') break;
      if (o.klucz === 'wschodnia' && r.regula === 'glowna') postawZnaki([[w.ramiona.length === 3 ? (stronaPodporz(w, r) === 'prawo' ? 'A6b' : 'A6c') : 'A6a']], o, zw, dl - 90);
      if (o.klucz === 'lesna') postawZnaki([[r.regula === 'stop' ? 'A7' : 'A7'], ['T1']], o, zw, dl - 80);
    }
    if (!wyj && w.rodzaj !== 'k') { postawZnaki([['B2']], o, r.zw, r.S + .5); const q = punktDrogi(o, r.zw, r.S + .5, -(u.pol + .75)); tarcza('B2', undefined, q.x, 2.35, q.z, q.k, .9); new Rama(q.x, 0, q.z, 0).walec('metal', 0x9ea3a7, 0, -.4, 0, .035, .035, 3.2, 6); }
    if (u.jedno && wyj) postawZnaki([['D3']], o, r.zw, r.S + 1);
    /* limity i obszar zabudowany na wyjeździe ze skrzyżowania */
    if (wyj && !u.jedno) {
      const S = r.S + 6, stad = w.ramiona.some(q => q.o.u.las), poza = u.las;
      if (poza) postawZnaki(u.limit !== 90 ? [['B33', u.limit]] : [['B33', 90]], o, r.zw, S + 4);
      else if (u.zamieszkania) postawZnaki([['D40', 0, 1.15], ['D4a']], o, r.zw, S);
      else if (u.limit === 30) postawZnaki([['B43']], o, r.zw, S);
      else if (stad) postawZnaki([['D42', 0, 1.3]], o, r.zw, S + 4);
      else if (w.ramiona.some(q => q.o.u.limit === 30)) postawZnaki([['B44']], o, r.zw, S);
      if (!poza && drugi(o, w.id) && wezly[drugi(o, w.id)].ramiona.some(q => q.o.u.las)) postawZnaki([['D43', 0, 1.3]], o, r.zw, o.L - ramieOd(wezly[drugi(o, w.id)], o).S - 24);
    }
  }
  /* ostrzeżenia na leśnych serpentynach, przejazdy, roboty, mosty */
  for (const o of odcinki) if (o.klucz === 'lesna') for (const zw of [1, -1]) {
    const wolne = s => { const q = punktDrogi(o, zw, s, o.u.pol + 1.5); return !swiat.znaki.some(t => Math.abs(kat(t.k - q.k)) < 1 && Math.hypot(t.x - q.x, t.z - q.z) < 28); }; let ost = -99; for (let s = 45; s < o.L - 60; s += 5) { const a = punktDrogi(o, zw, s + 26, 0).k, b = punktDrogi(o, zw, s + 58, 0).k, d = kat(b - a); if (Math.abs(d) > .62 && s - ost > 75 && !PRZEJAZDY.some(q => q.o === o && Math.abs((zw > 0 ? q.s : o.L - q.s) - s) < 45)) { postawZnaki([[d > 0 ? 'A1' : 'A2']], o, zw, s); ost = s; } }
    let sl = o.L * .42; for (let i = 0; i < 30 && !wolne(sl); i++) sl += 6; postawZnaki([['A18b']], o, zw, sl);
  }
  for (const q of PRZEJAZDY) for (const zw of [1, -1]) { const s = zw > 0 ? q.s : q.o.L - q.s; let sz = Math.max(24, s - 62); for (let i = 0; i < 8 && swiat.znaki.some(t => { const e = punktDrogi(q.o, zw, sz, q.o.u.pol + .75); return Math.hypot(t.x - e.x, t.z - e.z) < 9; }); i++) sz += 3; postawZnaki([[q.zapory ? 'A9' : 'A10']], q.o, zw, sz); postawZnaki(q.zapory ? [['G3', 0, 1.25]] : [['G3', 0, 1.25], ['B20']], q.o, zw, s - 6.5); }
  const Z = { ...ZWEZENIE, od: ZWEZENIE.o.L - ZWEZENIE.do, do: ZWEZENIE.o.L - ZWEZENIE.od }; for (const zw of [1, -1]) { const s = zw === Z.zw ? Z.od : Z.o.L - Z.do; postawZnaki([['A14']], Z.o, zw, s - 52); postawZnaki([['A12b']], Z.o, zw, s - 34); postawZnaki([[zw === Z.zw ? 'B31' : 'D5']], Z.o, zw, s - 17); }
  ZATOKI.forEach(q => postawZnaki([['D18']], q.o, q.zw, q.od - 1.5));
  const sz = odcinekMiedzy('J', 'G'); postawZnaki([['A17']], sz.o, sz.zw, 34); postawZnaki([['A17']], sz.o, -sz.zw, 30);
  const hs = odcinekMiedzy('G', 'T'); postawZnaki([['D21']], hs.o, hs.zw, 34); postawZnaki([['D21']], hs.o, -hs.zw, 40);
  const st = odcinekMiedzy('D', 'E'); postawZnaki([['D23']], st.o, st.zw, 34); postawZnaki([['D17']], st.o, st.zw, 100);
  const pr = odcinekMiedzy('A', 'B'); postawZnaki([['A21']], odcinekMiedzy('A', 'K').o, -1, odcinekMiedzy('A', 'K').o.L - 62); postawZnaki([['D17']], pr.o, 1, 60); postawZnaki([['B36']], pr.o, -1, 50);
  const ko = odcinekMiedzy('B', 'C'); postawZnaki([['B35']], ko.o, 1, 44); const pt = odcinekMiedzy('T', 'O'); postawZnaki([['A24']], pt.o, 1, 40);
  budujTabliceUlic();
}
function stronaPodporz(w, r) { const p = w.ramiona.find(q => q.regula !== 'glowna'); return p ? stronaWlotu(r, p) : 'prawo'; }
function budujTabliceUlic() {
  const nz = [...new Set(Object.values(ULICE).map(u => u.nazwa))], c = plotno(512, 1024), g = c.getContext('2d'), wys = 1024 / 18;
  nz.forEach((n, i) => { g.fillStyle = '#fff'; g.fillRect(0, i * wys, 512, wys - 2); g.fillStyle = '#0d3f8f'; g.fillRect(5, i * wys + 5, 502, wys - 12); g.fillStyle = '#fff'; g.font = "600 38px 'Barlow Semi Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ul. ' + n, 256, i * wys + wys / 2); });
  MAT.tablica.map = tekstura(c, false); MAT.tablica.needsUpdate = true;
  for (const w of Object.values(wezly)) if (w.obrys) w.naroza.forEach((q, i) => { if (i % 2 && w.naroza.length > 3) return; const m = q.p[Math.floor(q.p.length / 2)], d = Math.hypot(m[0] - w.x, m[1] - w.z), x = w.x + (m[0] - w.x) * (d + 1.3) / d, z = w.z + (m[1] - w.z) * (d + 1.3) / d; if (!q.a.o.u.chodnik && !q.b.o.u.chodnik) return;
    new Rama(x, 0, z, 0).walec('metal', 0x5d6266, 0, -.3, 0, .04, .04, 3.6, 6);
    [q.a, q.b].forEach((r, n) => { const j = nz.indexOf(r.o.u.nazwa), v = 1 - (j + 1) * wys / 1024, k = r.kat, y = 3.05 - n * .3; const f = (a, b, o) => [x + Math.cos(k) * a - Math.sin(k) * o, y + b, z + Math.sin(k) * a + Math.cos(k) * o], P = partia('tablica', x, z), u = [0, v, 1, v, 1, v + wys / 1024, 0, v + wys / 1024]; P.czworokat(f(-.75, -.13, .03), f(.75, -.13, .03), f(.75, .13, .03), f(-.75, .13, .03), 0xffffff, u); P.czworokat(f(.75, -.13, -.03), f(-.75, -.13, -.03), f(-.75, .13, -.03), f(.75, .13, -.03), 0xffffff, u); }); });
}
/* obrazy znaków: SVG → płótno (dla atlasu, HUD-u, katalogu i testów) */
const OBRAZY = {};
function svgZnaku(id, param) {
  if (id === 'T6a') { const n = param || 0, w = wezly.N, dg = 180 / Math.PI, t = w.ramiona[n], kr = w.ramiona.filter(r => r.regula === 'glowna'), k = r => (r.kat - t.kat) * dg; return `<svg viewBox="0 0 400 200"><rect x="3" y="3" width="394" height="194" rx="12" fill="#fff" stroke="#111" stroke-width="6"/><g transform="translate(200 104)">` + w.ramiona.map(r => `<rect x="${kr.includes(r) ? -13 : -5}" y="0" width="${kr.includes(r) ? 26 : 10}" height="84" transform="rotate(${k(r)})"/>`).join('') + '<circle r="13"/></g></svg>'; }
  if (id === 'T1') return '<svg viewBox="0 0 400 160"><rect x="3" y="3" width="394" height="154" rx="12" fill="#febe0b" stroke="#111" stroke-width="6"/><text x="200" y="112" font-family="Barlow Semi Condensed,Arial" font-weight="600" font-size="96" text-anchor="middle">100 m</text></svg>';
  if (id === 'G3') return '<svg viewBox="0 0 400 400"><g stroke-linecap="butt"><g stroke="#d40000" stroke-width="62"><path d="M20 90 380 310M20 310 380 90"/></g><g stroke="#fff" stroke-width="44"><path d="M34 98.500 366 301.500M34 301.500 366 98.500"/></g></g></svg>';
  const t = GRAFIKA_ZNAKOW[id];
  if (id === 'B33' && param && param !== 50) return `<svg viewBox="0 0 800 800"><circle cx="400" cy="400" r="400" fill="#d40000"/><circle cx="400" cy="400" r="320" fill="#fff"/><text x="400" y="534" font-family="'Barlow Semi Condensed',Arial" font-weight="600" font-size="${param > 99 ? 320 : 400}" text-anchor="middle">${param}</text></svg>`;
  return t;
}
function obrazZnaku(id, param) {
  const k = id + '_' + (param || ''); if (OBRAZY[k]) return OBRAZY[k];
  return (OBRAZY[k] = new Promise(ok => {
    const s = svgZnaku(id, param); if (!s) return ok(null);
    const [, , W, H] = s.match(/viewBox="([^"]+)"/)[1].split(/[ ,]+/).map(Number), im = new Image(), m = 256 / Math.max(W, H);
    im.onload = () => { const c = plotno(256), g = c.getContext('2d'); g.drawImage(im, 128 - W * m / 2 + 2, 128 - H * m / 2 + 2, W * m - 4, H * m - 4); ok(c); }; im.onerror = () => ok(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W * m}" height="${H * m}"`));
  }));
}
async function wczytajAtlas() {
  const c = plotno(2048), g = c.getContext('2d'); await Promise.all(atlas.zad.map(async ([id, p], i) => { const o = await obrazZnaku(id, p); if (o) g.drawImage(o, (i % ATLAS_N) * 256, Math.floor(i / ATLAS_N) * 256); }));
  const t = tekstura(c, false); MAT.znak.map = t; MAT.znakTyl.map = t; MAT.znak.needsUpdate = MAT.znakTyl.needsUpdate = true;
}

/* ---------- sygnalizacja ---------- */
function budujSygnalizacje(G) {
  for (const w of Object.values(wezly)) {
    if (w.rodzaj !== 's') continue;
    w.faza = w.faza0 = rnd() * 40; w.glow = [[], []]; w.stan = ['zielone', 'czerwone']; w.lampy = [0, 1].map(() => ['#ff2a1f', '#ffb300', '#1fd65f'].map(k => { const m = new THREE.MeshBasicMaterial({ color: 0x222222 }); m.userData.k = kolLin(k); return m; })); w.pieszy = [0, 1].map(() => ['#ff2a1f', '#1fd65f'].map(k => { const m = new THREE.MeshBasicMaterial({ color: 0x222222 }); m.userData.k = kolLin(k); return m; }));
    const siatki = {}, daj = m => siatki[m.uuid] || (siatki[m.uuid] = { m, p: new Partia() });
    for (const r of w.ramiona) {
      const o = r.o, zw = -r.zw, q = punktDrogi(o, zw, o.L - r.S + .6, o.u.pol + .7), R = new Rama(q.x, 0, q.z, q.k); /* z ramy: prawo od kierunku jazdy */
      R.walec('metal', 0x4a4e52, 0, -.3, 0, .09, .12, 6.2, 8); const wys = o.u.pol + .7 - o.u.pas; R.pudlo('metal', 0x4a4e52, 0, 5.72, -wys / 2, .12, .12, wys + .3, {});
      const glowica = (y, z, s) => { { const c = R.p(-.32 * s, y + .87 * s, z); w.glow[r.grupa].push([c[0], c[1], c[2], q.k, s]); } R.pudlo('metal', 0x1d2023, 0, y, z, .28 * s, 1.05 * s, .4 * s, {}); w.lampy[r.grupa].forEach((m, i) => { const y0 = y + (.87 - i * .33) * s, P = daj(m).p; const n = 14, c = R.p(-.15 * s, y0, z); for (let e = 0; e < n; e++) { const f = v => R.p(-.15 * s, y0 + Math.sin(v / n * TAU) * .13 * s, z + Math.cos(v / n * TAU) * .13 * s); P.czworokat(c, f(e), f(e + 1), f(e + 1), 0xffffff); } R.pudlo('metal', 0x1d2023, -.2 * s, y0 + .13 * s, z, .16 * s, .025, .3 * s, {}); }); };
      glowica(2.5, 0, 1); glowica(5.0, -wys, 1.25);
      for (const b of [-1, 1]) for (const [ds, zn] of [[-.2, 1], [5.8, -1]]) { const e = punktDrogi(o, r.zw, r.T + 2.9, b * (o.u.pol + .55)), S = new Rama(e.x, 0, e.z, e.k + (b > 0 ? Math.PI / 2 : -Math.PI / 2)); if (ds > 0) continue; S.walec('metal', 0x4a4e52, .9, -.3, 0, .05, .05, 3, 6); S.pudlo('metal', 0x1d2023, .9, 2.1, 0, .22, .55, .26, {}); w.pieszy[r.grupa].forEach((m, i) => { const y = 2.5 - i * .25, P = daj(m).p; P.czworokat(S.p(.78, y - .09, -.09), S.p(.78, y - .09, .09), S.p(.78, y + .09, .09), S.p(.78, y + .09, -.09), 0xffffff); }); }
      dodajPrzeszkode({ x: q.x, z: q.z, r: .12 });
    }
    for (const k in siatki) { siatki[k].m.side = THREE.DoubleSide; G.add(new THREE.Mesh(siatki[k].p.geometria(), siatki[k].m)); }
    swiat.sygnaly.push(w);
  }
}
/* cykl: zielone 16 s, żółte 3 s, całe czerwone 2 s, czerwone z żółtym 1 s; w multiplayerze idzie według wspólnego zegara */
function aktualizujSwiatla(dt) {
  for (const w of swiat.sygnaly) {
    w.faza = (razem.jest() ? w.faza0 + razem.teraz() / 1000 : w.faza + dt) % 44; const st = f => (f < 16 ? 'zielone' : f < 19 ? 'zolte' : f < 43 ? 'czerwone' : 'czerwonezolte'), a = st(w.faza), b = st((w.faza + 22) % 44);
    if (w.wymus) { w.stan = w.wymus; } else w.stan = [a, b];
    w.stan.forEach((s, g) => { const on = { zielone: [0, 0, 1], zolte: [0, 1, 0], czerwone: [1, 0, 0], czerwonezolte: [1, 1, 0] }[s]; w.lampy[g].forEach((m, i) => { if (on[i]) m.color.copy(m.userData.k); else m.color.copy(m.userData.k).multiplyScalar(.09); });
      /* pieszy idzie w poprzek ramienia, gdy to ramię ma czerwone od dawna */
      const id = (w.faza + (g ? 22 : 0)) % 44, z = s === 'czerwone' && id > 22 && id < 36; w.pieszyIdzie = w.pieszyIdzie || []; w.pieszyIdzie[g] = z; w.pieszy[g].forEach((m, i) => { const o = i ? z : !z; if (o) m.color.copy(m.userData.k); else m.color.copy(m.userData.k).multiplyScalar(.09); }); });
  }
}

/* ---------- tory, mosty, tramwaj, roboty ---------- */
/* wysokość główki szyny: na przejeździe równo z jezdnią, dalej na nasypie z tłucznia */
const torG = s => gladko(7.5, 17, Math.min(...PRZEJAZDY.map(q => Math.abs(q.sl - s)))), torY = s => lerp(.022, .3, torG(s));
/* przy torach chodnik schodzi do poziomu szyn: 1 = zwykła wysokość, 0 = przy samych torach */
const wysChodnika = (x, z) => (PRZEJAZDY.some(q => Math.abs(q.x - x) < 16 && Math.abs(q.z - z) < 16) ? gladko(3.8, 7, odlegloscOd(KOLEJ, x, z)) : 1);
function budujKolej(G) {
  const p = KOLEJ.p, RDZA = 0x6a4a38, wDrodze = (x, z, d) => { const n = najblizszaDroga(x, z, undefined, 14); return !!n && n.odl < n.o.u.pol + (n.o.u.chodnik ? CHOD : .75) + d; };
  for (let i = 0; i < p.length - 1; i += 20) {
    const c = wycinek(p, i, i + 21), sj = j => KOLEJ.d[Math.min(i + j, p.length - 1)], P = partia('tluczen', c[0][0], c[0][1]), g = j => torG(sj(j)); let a = null;
    for (let j = 0; j < c.length; j++) { const q = c[j + 1] || c.po || c[j], e = c[j - 1] || (j ? c[j] : c.przed || c[0]), l = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1, nx = -(q[1] - e[1]) / l, nz = (q[0] - e[0]) / l, t = g(j), b = [[-2.9, -.16], [-1.7, lerp(-.05, .13, t)], [1.7, lerp(-.05, .13, t)], [2.9, -.16]].map(([o, y]) => [c[j][0] + nx * o, y, c[j][1] + nz * o, o]); b.s = sj(j);
      if (a) for (let n = 0; n < 3; n++) P.czworokat(a[n], a[n + 1], b[n + 1], b[n], 0xffffff, [a.s / 1.6, a[n][3] / 1.6, a.s / 1.6, a[n + 1][3] / 1.6, b.s / 1.6, b[n + 1][3] / 1.6, b.s / 1.6, b[n][3] / 1.6], n === 1 ? [0, 1, 0] : [(n ? 1 : -1) * nx * .24, .97, (n ? 1 : -1) * nz * .24]); a = b; }
    /* szyna: wytarta do połysku główka, rdzawe boki i stopka */
    for (const b of [-.72, .72]) { const M = partia('metal', c[0][0], c[0][1]), Y = j => torY(sj(j)); wstega(M, c, () => [b - .035, b + .035], Y, 0xb9bdbf); wstega(M, c, () => [b - .075, b + .075], j => Y(j) - .135, RDZA);
      let o = null; for (let j = 0; j < c.length; j++) { const q = c[j + 1] || c.po || c[j], e = c[j - 1] || (j ? c[j] : c.przed || c[0]), l = Math.hypot(q[0] - e[0], q[1] - e[1]) || 1, nx = -(q[1] - e[1]) / l, nz = (q[0] - e[0]) / l, y = Y(j), w = [-1, 1].map(zn => { const d = b + zn * .034; return [[c[j][0] + nx * d, y, c[j][1] + nz * d], [c[j][0] + nx * d, y - .14, c[j][1] + nz * d]]; }); if (o) for (const m of [0, 1]) M.czworokat(...(m ? [o[m][1], w[m][1], w[m][0], o[m][0]] : [w[m][1], o[m][1], o[m][0], w[m][0]]), RDZA, undefined, [(m ? 1 : -1) * nx, 0, (m ? 1 : -1) * nz]); o = w; } }
  }
  /* betonowe podkłady z przytwierdzeniami szyn */
  for (let s = 1; s < KOLEJ.L; s += .65) { const g = torG(s), q = KOLEJ.at(s); if (g < .3 || wDrodze(q.x, q.z, 1)) continue; const y = torY(s) - .135, R = new Rama(q.x, y, q.z, q.k), k = .94 + .12 * Math.abs(Math.sin(s * 7.3)); R.pudlo('mur', odcien(0xa49f95, k), 0, -.2, 0, .25, .195, 2.55, {}); for (const b of [-.72, .72]) R.pudlo('metal', 0x3f3a36, 0, -.005, b, .13, .035, .3, {}); }
  /* przejazd: płyty między szynami i po bokach, przy szynach ciemne żłobki na koła pociągu */
  for (const q of PRZEJAZDY) for (let t = -15; t <= 15; t += .62) { const s = q.sl + t, e = KOLEJ.at(s), R = new Rama(e.x, 0, e.z, e.k); [[0, 1.2], [-1.17, .8], [1.17, .8]].forEach(([b, w]) => { const m = R.p(0, 0, b); if (wDrodze(m[0], m[2], .25)) R.pudlo('mur', odcien(0x5c5d5c, .93 + .14 * Math.abs(Math.sin(s * 5.1 + b * 9))), 0, -.1, b, .6, .118, w, {}); }); if (wDrodze(e.x, e.z, .25)) for (const b of [-1, 1]) R.pudlo('metal', 0x1b1b1b, 0, -.1, b * .645, .62, .107, .08, {}); }
  for (const q of PRZEJAZDY) {
    q.lampy = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0x2a0806 })); q.szlabany = [];
    for (const zw of [1, -1]) {
      const o = q.o, s = (zw > 0 ? q.s : o.L - q.s) - 5, a = punktDrogi(o, zw, s, o.u.pol + .8), R = new Rama(a.x, 0, a.z, a.k); R.walec('metal', 0xd9d9d4, 0, -.3, 0, .06, .06, 3.1, 6); R.pudlo('metal', 0x17191b, -.05, 2.2, 0, .1, .36, .95, {});
      if (!q.zapory) R.pudlo('metal', 0x17191b, -.05, 2.2, 0, .1, .36, .95, {});
      q.lampy.forEach((m, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(.13, 14), m); l.position.set(...R.p(-.12, 2.38, i ? .28 : -.28)); l.rotation.y = -a.k - Math.PI / 2; G.add(l); });
      if (q.zapory) { const g = new THREE.Group(), r = new THREE.Group(), dl = o.u.pol + .9; g.position.set(a.x, 0, a.z); g.rotation.y = -a.k; r.position.y = 1.05; const c = new Partia(), T = new Rama(0, 0, 0, 0); g.add(r);
        for (let i = 0; i < 8; i++) c.siatka(new THREE.BoxGeometry(.09, .12, dl / 8), new THREE.Matrix4().makeTranslation(.35, 0, -(i + .5) * dl / 8), i % 2 ? 0xd40000 : 0xf6f6f2); c.siatka(new THREE.BoxGeometry(.4, .5, .5), new THREE.Matrix4().makeTranslation(.3, 0, .3), 0x55595d); r.add(new THREE.Mesh(c.geometria(), MAT.metal)); const b = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.1, .4), new THREE.MeshLambertMaterial({ color: kolLin(0xd8d8d2) })); b.position.set(.3, .5, .1); g.add(b); { const e = R.p(.3, 0, .1), f = R.p(.35, 0, -dl / 2); dodajPrzeszkode({ x: e[0], z: e[2], k: a.k, w: .4, d: .4 }); r.userData.prz = { x: f[0], x0: f[0], z: f[2], k: a.k, w: .16, d: dl, niski: 1, jest: true }; dodajPrzeszkode(r.userData.prz); const o1 = o.os.at(q.s); q.x0 = o1.x; q.z0 = o1.z; } G.add(g); q.szlabany.push(r); }
    }
  }
}
function budujMosty() {
  for (const q of MOSTY) { const o = q.o, sz = o.u.pol + (o.u.chodnik ? CHOD : 1.4) + .25, z = RZEKA_SZER + 9; for (let s = q.s - z; s < q.s + z; s += 2) { const e = o.os.at(s + 1), R = new Rama(e.x, 0, e.z, e.k); R.pudlo('mur', 0xb2aea6, 0, -1.25, 0, 2.05, 1.2, sz * 2, { bezGory: true });
      for (const b of [-1, 1]) { /* betonowy brzeg płyty między jezdnią a barierką */ if (!o.u.chodnik) R.pudlo('mur', 0x9f9b92, 0, -.4, b * (sz - .9), 2.06, .345, 1.9, {}); R.pudlo('mur', 0xc5c1b8, 0, -.1, b * sz, 2.05, .32, .4, {}); R.pudlo('metal', 0x3f6b57, 0, .2, b * sz, .07, .95, .07, {}); R.pudlo('metal', 0x3f6b57, 0, 1.1, b * sz, 2.05, .08, .1, {}); R.pudlo('metal', 0x3f6b57, 0, .65, b * sz, 2.05, .05, .05, {}); const m = R.p(0, 0, b * (sz + .1)); dodajPrzeszkode({ x: m[0], z: m[2], k: e.k, w: 2.05, d: .3 }); } }
    for (const d of [-7, 7]) { const e = o.os.at(q.s + d); new Rama(e.x, 0, e.z, e.k).pudlo('mur', 0x9d998f, 0, -5, 0, 1.3, 3.9, sz * 1.8, {}); } }
}
const TRAM = { tory: [] };
function budujTramwajowe(G) {
  const wz = ['A', 'B', 'C', 'D', 'E'], os = []; for (let i = 0; i < 4; i++) { const { o } = odcinekMiedzy(wz[i], wz[i + 1]), a = i ? 0 : 24, b = i === 3 ? o.L - 34 : o.L; for (let s = a; s <= b; s += 2) { const q = o.os.at(s); os.push([q.x, q.z]); } }
  let g = os; for (let n = 0; n < 5; n++) g = g.map((q, i) => (i > 1 && i < g.length - 2 ? [(g[i - 1][0] + q[0] * 2 + g[i + 1][0]) / 4, (g[i - 1][1] + q[1] * 2 + g[i + 1][1]) / 4] : q));
  const l = new Lamana(g), tor = zw => { const p = []; for (let s = 0; s <= l.L; s += 2) { const q = l.at(zw > 0 ? s : l.L - s), k = zw > 0 ? q.k : q.k + Math.PI; p.push([q.x - Math.sin(k) * 1.72, q.z + Math.cos(k) * 1.72]); } return new Lamana(p); };
  TRAM.tory = [tor(1), tor(-1)];
  for (const t of TRAM.tory) for (let i = 0; i < t.p.length - 1; i += 30) { const c = wycinek(t.p, i, i + 31); for (const b of [-.72, .72]) { /* stalowa szyna i ciemny rowek po jej wewnętrznej stronie */ const P = partia('metal', c[0][0], c[0][1]), w = b < 0 ? 1 : -1; wstega(P, c, () => [b - .04, b + .04], .017, 0x6d6a66, 0); wstega(P, c, () => (w > 0 ? [b + .04, b + .09] : [b - .09, b - .04]), .014, 0x2a2b2d, 0); } }
  budujSiec(G);
  /* przystanki: wiaty */
  for (const [a, b, zw, s] of [['A', 'B', 1, 66], ['D', 'E', 1, 106], ['C', 'B', 1, 60]]) { const { o, zw: z } = odcinekMiedzy(a, b), q = punktDrogi(o, z, s, o.u.pol + 2.1), R = new Rama(q.x, .1, q.z, q.k); R.pudlo('metal', 0x31363a, 0, 2.35, 0, 4.4, .1, 1.5, {}); for (const x of [-2.1, 2.1]) for (const e of [-.65, .65]) R.pudlo('metal', 0x31363a, x, 0, e, .07, 2.4, .07, {}); R.pudlo('biuro', 0xffffff, 0, .3, .68, 4.1, 1.9, .04, { pw: 9, ph: 9 }); R.pudlo('mur', 0x9a6b3f, 0, .45, .35, 2.6, .07, .42, {}); dodajPrzeszkode({ x: q.x, z: q.z, k: q.k, w: 4.4, d: 1.4 }); }
}
/* sieć nad torami: liny rozpięte między latarniami po obu stronach ulicy, na nich lina nośna, a na wieszakach przewód jezdny */
function budujSiec(G) {
  const W = [], L = TRAM.tory[0], prog = (t, x, z) => { let b = 0, m = 1e9; for (let i = 0; i < t.p.length; i++) { const d = (t.p[i][0] - x) ** 2 + (t.p[i][1] - z) ** 2; if (d < m) { m = d; b = i; } } return [t.d[b], Math.sqrt(m)]; }, M = TRAM.tory.map(() => []);
  for (const o of odcinki) { const u = o.u; if (!u.chodnik || !u.tram) continue; for (let s = ramieOd(wezly[o.a], o).S + 4; s < o.L - ramieOd(wezly[o.b], o).S; s += 29) { const a = punktDrogi(o, 1, s, u.pol + .5), b = punktDrogi(o, -1, o.L - s, u.pol + .5), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; if (glebokoscZatoki(o, 1, s) || glebokoscZatoki(o, -1, o.L - s) || prog(L, x, z)[1] > 3.5) continue; const q = f => [lerp(a.x, b.x, f), 6.95 - 1.6 * f * (1 - f), lerp(a.z, b.z, f)]; for (let i = 0; i < 12; i++) W.push(...q(i / 12), ...q((i + 1) / 12)); TRAM.tory.forEach((t, k) => M[k].push(prog(t, x, z)[0])); } }
  TRAM.tory.forEach((t, k) => { const S = [0, ...M[k].sort((a, b) => a - b), t.L], p = s => { const q = t.at(s); return [q.x, q.z]; }; for (let i = 0; i + 1 < S.length; i++) { const d = S[i + 1] - S[i]; if (d < 1) continue; const n = Math.max(1, Math.round(d / 5)), y = f => 6.52 - Math.min(.66, d * .019) * 4 * f * (1 - f); for (let j = 0; j < n; j++) { const a = p(S[i] + d * j / n), b = p(S[i] + d * (j + 1) / n); W.push(a[0], 5.6, a[1], b[0], 5.6, b[1], a[0], y(j / n), a[1], b[0], y((j + 1) / n), b[1]); if (j + 1 < n) W.push(b[0], 5.6, b[1], b[0], y((j + 1) / n), b[1]); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); const m = TRAM.siec = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1c1e20 })); m.matrixAutoUpdate = false; G.add(m);
}
function budujRoboty() {
  const Z = { ...ZWEZENIE, od: ZWEZENIE.o.L - ZWEZENIE.do, do: ZWEZENIE.o.L - ZWEZENIE.od }, o = Z.o; for (let s = Z.od; s <= Z.do; s += 2.6) { const q = punktDrogi(o, Z.zw, s, .35); dodajLuzny('pacholek', q.x, .005, q.z, q.k); }
  for (const s of [Z.od - .5, Z.do + .5]) { const q = punktDrogi(o, Z.zw, s, o.u.pol / 2 + .2), R = new Rama(q.x, 0, q.z, q.k); for (let i = 0; i < 6; i++) for (const y of [.55, .95]) R.pudlo('mur', i % 2 ? 0xd40000 : 0xf6f6f2, 0, y, -1.5 + (i + .5) * .5, .05, .24, .5, {}); for (const z of [-1.3, 1.3]) R.pudlo('metal', 0x808487, 0, 0, z, .06, 1.2, .06, {}); }
  const m = (Z.od + Z.do) / 2, q = punktDrogi(o, Z.zw, m, o.u.pol / 2 + .5), R = new Rama(q.x, 0, q.z, q.k), Y = 0xf3b61f, B = { x: q.x, z: q.z, k: q.k, w: Z.do - Z.od + 1.2, d: o.u.pol - .7, roboty: [] }; dodajPrzeszkode(B);
  /* dla czołgu to nie jest jedna ściana, tylko osobne rzeczy: zapory, koparka i ziemia */
  const osobno = (x, z, k, w, d) => { const p = { x, z, k, w, d, szklo: 1 }; dodajPrzeszkode(p); p.x += 1e5; B.roboty.push(p); }; for (const s of [Z.od - .5, Z.do + .5]) { const e = punktDrogi(o, Z.zw, s, o.u.pol / 2 + .2); osobno(e.x, e.z, e.k + Math.PI / 2, 3, .14); } for (const [x, z, w, d] of [[1.2, 0, 7, 1.9], [-5.5, .2, 3.1, 1.9]]) { const e = R.p(x, 0, z); osobno(e[0], e[2], q.k, w, d); }
  for (const z of [-.75, .75]) R.pudlo('mur', 0x26282a, 3, .05, z, 3.1, .6, .42, {}); R.pudlo('mur', Y, 3, .65, 0, 2.5, .8, 1.7, {}); R.pudlo('okno', 0x9fb6c4, 3.4, 1.45, -.3, 1.2, 1.2, 1, {}); R.pudlo('mur', Y, 3.4, 2.6, -.3, 1.4, .12, 1.15, {});
  const ram = (x0, y0, x1, y1) => { const P = partia('mur', q.x, q.z), g = new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), .26, .26), a = R.p((x0 + x1) / 2, (y0 + y1) / 2, .4), M = new THREE.Matrix4().makeRotationY(-q.k).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, x1 - x0))); M.setPosition(...a); P.siatka(g, M, Y); }; ram(1.9, 1.1, -.4, 3.2); ram(-.4, 3.2, -2, .9); R.pudlo('mur', 0x26282a, -2.1, .3, .4, .8, .6, .8, {});
  R.pudlo('mur', 0x6f5b44, -5.5, 0, .2, 3, .55, 1.8, {}); R.pudlo('mur', 0x5d4c39, -5.4, .5, .2, 2, .5, 1.1, {});
}
function budujLatarnie() {
  for (const o of odcinki) { const u = o.u; if (!u.chodnik) continue; let i = 0; for (let s = ramieOd(wezly[o.a], o).S + 4; s < o.L - ramieOd(wezly[o.b], o).S; s += 29, i++) { const zw = u.tram ? 1 : (i % 2 ? 1 : -1); for (const z of u.tram ? [1, -1] : [zw]) { if (glebokoscZatoki(o, z, s)) continue; const q = punktDrogi(o, z, z > 0 ? s : o.L - s, u.pol + .5), R = new Rama(q.x, 0, q.z, q.k), h = u.zamieszkania ? 4.6 : 7.6; R.walec('metal', 0x5a6065, 0, -.3, 0, .055, .1, h + .3, 6); R.pudlo('metal', 0x5a6065, 0, h, -.8, .08, .07, 1.7, {}); R.pudlo('lampa', 0xffffff, 0, h - .1, -1.55, .24, .09, .62, {}); swiat.lampy.push(R.p(0, h - .2, -1.55)); latarnie.push(q);
        const P = partia('poswiata', q.x, q.z), r = h * 1.15, c = R.p(0, .03, -2); P.czworokat([c[0] - r, .03, c[2] + r], [c[0] + r, .03, c[2] + r], [c[0] + r, .03, c[2] - r], [c[0] - r, .03, c[2] - r], 0xffffff, undefined, [0, 1, 0]); dodajPrzeszkode({ x: q.x, z: q.z, r: .1 }); } } }
}

/* ---------- zabudowa i zieleń ---------- */
let rodzajMuru = 1; // 1 cegła, 2 beton
function dzialka(o, zw, s, bok, w, d, dk, odst, pusta) { const q = punktDrogi(o, zw, s, bok), p = { bud: rodzajMuru, x: q.x, z: q.z, k: q.k + (dk || 0), w, d }; if (!wolnaDzialka({ ...p, w: w - .3, d }, odst)) return null; obrysy.push(p); if (!pusta) dodajPrzeszkode(p); const R = new Rama(p.x, Math.max(-.1, wysokosc(p.x, p.z)), p.z, p.k); R.prz = p; R.stoi = !pusta; return R; }
/* drzewa czekają w kolejce, aż staną wszystkie budynki — dzięki temu korona nigdy nie wchodzi w ścianę */
const kolejkaDrzew = []; const drzewkoPrzy = (...a) => kolejkaDrzew.push(a), KORONA = { lipa: 3.1, brzoza: 2.2, swierk: 2.7, sosna: 2.4, krzak: 1.1 };
function zasadz(o, zw, s, bok, t, sk) { const q = punktDrogi(o, zw, s, bok); if (odlegloscOd(RZEKA, q.x, q.z) < RZEKA_SZER + 5 || odlegloscOd(KOLEJ, q.x, q.z) < 6) return; sk = sk || rndZ(.7, 1.1); const kr = KORONA[t] * sk, n = najblizszaDroga(q.x, q.z); if (n && n.odl < n.o.u.pol + (n.o.u.chodnik ? CHOD : 1) + .5 + kr * .3) return; if (wezelW(q.x, q.z)) return; for (const b of obrysy) if (Math.hypot(b.x - q.x, b.z - q.z) < 34) { const c = Math.cos(b.k), e = Math.sin(b.k), dx = q.x - b.x, dz = q.z - b.z; if (Math.abs(dx * c + dz * e) < b.w / 2 + kr + .5 && Math.abs(-dx * e + dz * c) < b.d / 2 + kr + .5) return; } posadz(t, q.x, wysokosc(q.x, q.z) - .05, q.z, sk); }
function ogrodzenie(o, zw, a, b, typ, drz) {
  const bk = o.u.pol + CHOD + .35; for (let s = a; s < b - .1; s += 2) { if (Math.abs(s + 1 - drz) < 1.9 || glebokoscZatoki(o, zw, zw > 0 ? s : o.L - s)) continue; const e = Math.min(2, b - s), q = punktDrogi(o, zw, s + e / 2, bk), R = new Rama(q.x, -.05, q.z, q.k); if (najblizszaDroga(q.x, q.z).odl < o.u.pol + 2 || odlegloscOd(RZEKA, q.x, q.z) < (typ ? 23 : 19)) continue;
    const pn = () => { if (typ === 0) { const od = rndZ(.85, 1.1), wy = rndZ(1.1, 1.35); R.pudlo('lisc', odcien(0x3a5232, od), 0, 0, 0, e + .05, wy - .16, .46, {}); posadz('zywoplot', q.x, -.05, q.z, wy, q.k); } else if (typ === 1) { for (let i = 0; i < 6; i++) R.pudlo('mur', 0x9b6b42, -e / 2 + (i + .5) * e / 6, .1, 0, .14, 1.15, .04, {}); R.pudlo('mur', 0x7f5533, 0, .4, .05, e, .08, .04, {}); R.pudlo('mur', 0x7f5533, 0, .95, .05, e, .08, .04, {}); }
    else if (typ === 2) { R.pudlo('mur', 0xd9d4c8, 0, 0, 0, e, .5, .25, {}); R.pudlo('mur', 0xcfc8ba, -e / 2, 0, 0, .35, 1.5, .35, {}); for (let i = 0; i < 5; i++) R.pudlo('metal', 0x2e3236, -e / 2 + (i + .7) * e / 5, .5, 0, .05, .8, .05, {}); } else { R.pudlo('mur', 0xf3f3ee, 0, .75, 0, e, .1, .05, {}); for (let i = 0; i < 7; i++) R.pudlo('mur', 0xf3f3ee, -e / 2 + (i + .5) * e / 7, .05, 0, .12, .95, .04, {}); } }; const prz = { x: q.x, z: q.z, k: q.k, w: e, d: typ === 0 ? .55 : typ === 2 ? .3 : .12, niski: 1 }; if (typ === 1 || typ === 3) { const zn = zapamietajZnak(R.x, R.z, pn, ['mur']); zn.plot = typ; zn.q = prz; prz.znak = zn; } else pn(); dodajPrzeszkode(prz); }
}
function zabuduj() {
  const spec = [['G', 'T', 'szpital', 46, 17, 62], ['J', 'G', 'szkola', 38, 13, 122], ['C', 'D', 'kosciol', 12, 34, 62], ['D', 'E', 'stacja', 30, 22, 62, -1]];
  for (const [a, b, t, w, d, s, zn] of spec) { rodzajMuru = t === 'szpital' || t === 'biuro' ? 2 : 1; let { o, zw } = odcinekMiedzy(a, b), S = s; if (t === 'szpital' || zn) { zw = -zw; S = o.L - s; } const od = t === 'szpital' ? 15 : t === 'stacja' ? 3 : t === 'kosciol' ? 8 : 7; let R = null; for (let ds = 0; ds < 60 && !R; ds += 4) for (const e of [ds, -ds]) if (!R) R = dzialka(o, zw, S + e, o.u.pol + CHOD + od + d / 2, w, d, 0, 1, t === 'stacja' || t === 'kosciol'); if (R) { const cz = t === 'stacja' || t === 'kosciol'; utwardz(R, cz ? 0 : w, d, ({ szpital: () => szpital(R, w, d), szkola: () => szkola(R, w, d), kosciol: () => kosciol(R), stacja: () => stacja(R) })[t]); if (t === 'stacja') { swiat.plaskie.push({ x: R.x, z: R.z, k: R.k, w: 30, d: 22 }); for (const x of [-6.5, 6.5]) { const e = R.p(x, 0, -2); dodajPrzeszkode({ x: e[0], z: e[2], r: .24 }); } } } }
  for (const o of odcinki) for (const zw of [1, -1]) {
    const t = o.zab[zw > 0 ? 1 : 0], u = o.u, A = ramieOd(wezelPoczatku(o, zw), o).T + 3, B = o.L - ramieOd(wezelKonca(o, zw), o).T - 3; let s = A;
    rodzajMuru = 1; if (t === 'kamienice') { while (s < B - 8) { const w = rndZ(8.5, 17), d = rndZ(10, 13.5); if (s + w > B + 4) break; const cof = rnd() < .1 ? 2.5 : 0, R = dzialka(o, zw, s + w / 2, u.pol + CHOD + .35 + cof + d / 2, w, d, 0, .05); if (R) { if (w > 14 && rnd() < .22) utwardz(R, w, d, () => biurowiec(R, w, d)); else utwardz(R, w, d, () => kamienica(R, w, d)); s += w + (rnd() < .1 ? 4.5 : .12); } else s += 2.5; } }
    else if (t === 'bloki') { rodzajMuru = 2; while (s < B - 12) { const w = rndZ(19, 36), d = rndZ(10.5, 13), ob = rnd() < .28, W = ob ? d : w, D = ob ? w : d, R = dzialka(o, zw, s + W / 2, u.pol + CHOD + rndZ(6, 11) + D / 2, w, d, ob ? Math.PI / 2 : rndZ(-.05, .05), 2); if (R) { utwardz(R, w, d, () => blok(R, w, d)); s += W + rndZ(9, 18); } else s += 5; } for (let q = A; q < B; q += 21) if (rnd() < .5) drzewkoPrzy(o, zw, q, u.pol + CHOD + rndZ(3.4, 5.5), rndEl(['lipa', 'brzoza', 'krzak', 'lipa'])); }
    else if (t === 'domki' || t === 'szkola' || t === 'szpital') { for (const rzad of [0, 1]) { s = A; while (s < B - 7) { const w = rndZ(8, 12.5), d = rndZ(7.5, 11), cof = rndZ(5.5, 10) + rzad * 27, R = dzialka(o, zw, s + w / 2 + 2, u.pol + CHOD + cof + d / 2, w, d, rndZ(-.12, .12), 3.4); if (R) { utwardz(R, w, d, () => domek(R, w, d)); const e = w + rndZ(5, 10); if (!rzad) { ogrodzenie(o, zw, s, Math.min(s + e, B), Math.floor(rnd() * 4), s + 2 + w * .5 + rndZ(-2, 2)); } if (rnd() < .4) drzewkoPrzy(o, zw, s + e - 1, u.pol + CHOD + rndZ(3, 7), rndEl(['lipa', 'brzoza', 'swierk']), rndZ(.55, .8)); if (rnd() < .6) drzewkoPrzy(o, zw, s + rndZ(0, e), u.pol + CHOD + rndZ(1.6, 3), 'krzak', rndZ(.6, .95)); s += e; } else s += 3; } } }
    else if (t === 'hale') { rodzajMuru = 2; while (s < B - 18) { const w = rndZ(20, 38), d = rndZ(15, 22), R = dzialka(o, zw, s + w / 2, u.pol + CHOD + rndZ(8, 13) + d / 2, w, d, rndZ(-.06, .06), 3); if (R) { utwardz(R, w, d, () => hala(R, w, d)); s += w + rndZ(8, 20); } else s += 5; } for (let q = A; q < B; q += 24) if (rnd() < .4) drzewkoPrzy(o, zw, q, u.pol + CHOD + rndZ(3.2, 5), rndEl(['brzoza', 'lipa', 'krzak'])); }
    else if (t === 'park') { for (let q = A; q < B; q += 9) for (let r = 0; r < 3; r++) if (rnd() < .5) drzewkoPrzy(o, zw, q + rndZ(-3, 3), u.pol + CHOD + 3.6 + r * 11 + rndZ(0, 6), rndEl(['lipa', 'lipa', 'brzoza', 'krzak', 'swierk'])); for (let q = A + 8; q < B; q += 21) { const e = punktDrogi(o, zw, q, u.pol + CHOD + .9), R = new Rama(e.x, .02, e.z, e.k); if (najblizszaDroga(e.x, e.z).odl < u.pol + 2 || odlegloscOd(RZEKA, e.x, e.z) < 21) continue; dodajPrzeszkode({ x: e.x, z: e.z, k: e.k, w: 1.7, d: .55 }); R.pudlo('mur', 0x8b5a33, 0, .42, 0, 1.7, .07, .45, {}); R.pudlo('mur', 0x8b5a33, 0, .62, .25, 1.7, .4, .06, {}); for (const x of [-.7, .7]) R.pudlo('metal', 0x33373a, x, 0, 0, .07, .42, .4, {}); } }
    else if (t === 'pole' || (t === 'las' && o.klucz !== 'lesna')) for (let q = A; q < B; q += 42) if (rnd() < .5) drzewkoPrzy(o, zw, q, u.pol + rndZ(6, 13), rndEl(['lipa', 'brzoza']), rndZ(.9, 1.3));
  }
  kolejkaDrzew.forEach(a => zasadz(...a));
  /* las */
  for (let x = -640; x < 520; x += 7.6) for (let z = -520; z < 560; z += 7.6) {
    const a = x + rndZ(-2.9, 2.9), b = z + rndZ(-2.9, 2.9), d = najblizszaDroga(a, b, undefined, 70); if (!d || strefa(a, b, d) !== 'las' || d.odl < d.o.u.pol + (d.o.u.chodnik ? CHOD + 1.5 : 3.1) || rnd() < .16) continue;
    if (odlegloscOd(KOLEJ, a, b) < 6.5 || odlegloscOd(RZEKA, a, b) < RZEKA_SZER + 6 || obrysy.some(q => Math.hypot(q.x - a, q.z - b) < Math.hypot(q.w, q.d) / 2 + 3.5)) continue;
    const m = szumT(a * 2.2, b * 2.2) + rndZ(-.4, .4); posadz(m > .35 ? 'sosna' : m > -.35 ? 'swierk' : m > -.8 ? 'brzoza' : 'lipa', a, wysokosc(a, b, d) - .1, b, rndZ(.85, 1.45)); if (rnd() < .22) posadz('krzak', a + 1.8, wysokosc(a, b, d) - .1, b + 1.4, rndZ(.6, 1.2));
  }
  zageszczLas();
}
/* plac manewrowy: jazda po łuku */
const PLAC = { x: -66, z: 292, tor: null };
function budujPlac(G) {
  const { x, z } = PLAC, R = new Rama(x, 0, z, 0), P = partia('droga', x, z); obrysy.push({ x, z, k: 0, w: 58, d: 48 }); const c = [[-29, -24], [-29, 24], [29, 24], [29, -24]].map(q => [x + q[0], .03, z + q[1]]); P.czworokat(...c, 0xf2f0ec, c.flatMap(q => [q[0] / 8, q[2] / 8]), [0, 1, 0]); P.b = P.b || []; for (let i = 0; i < 4; i++) P.b.push(0, -1);
  const s = [[-17, 18]]; for (let i = 1; i <= 8; i++) s.push([-17, 18 - i * 2]); for (let i = 1; i <= 16; i++) { const k = Math.PI + i / 16 * Math.PI / 2; s.push([-5 + Math.cos(k) * 12, 2 + Math.sin(k) * 12]); } for (let i = 1; i <= 10; i++) s.push([-5 + i * 2, -10]);
  PLAC.tor = new Lamana(s.map(q => [x + q[0], z + q[1]])); PLAC.pol = 1.7;
  for (const b of [-1, 1]) wstega(partia('linie', x, z), PLAC.tor.p, () => [b * PLAC.pol - .06, b * PLAC.pol + .06], .045, 0xf3d22b, 9);
  for (const t of [0, 5.4, PLAC.tor.L - 5.4, PLAC.tor.L]) { const q = PLAC.tor.at(t); wstega(partia('linie', x, z), [[q.x + Math.sin(q.k) * 1.7, q.z - Math.cos(q.k) * 1.7], [q.x - Math.sin(q.k) * 1.7, q.z + Math.cos(q.k) * 1.7]], () => [-.06, .06], .046, 0xf1f1ea, 9); }
  for (let t = 0; t <= PLAC.tor.L + .1; t += PLAC.tor.L / 12) for (const b of [-1, 1]) { const q = PLAC.tor.at(t); dodajLuzny('pacholek', q.x - Math.sin(q.k) * b * 1.98, .035, q.z + Math.cos(q.k) * b * 1.98, q.k); }
  for (const [a, b, w, d] of [[0, -24, 58, .1], [0, 24, 58, .1], [-29, 0, .1, 48], [29, 0, .1, 48]]) { const n = Math.max(w, d) / 3; for (let i = 0; i <= n; i++) R.pudlo('metal', 0x7b8085, a + (w > d ? -w / 2 + i * 3 : 0), 0, b + (d > w ? -d / 2 + i * 3 : 0), .07, 1.6, .07, {}); for (const y of [.5, 1.05, 1.55]) R.pudlo('metal', 0x7b8085, a, y, b, w, .05, d, {}); dodajPrzeszkode({ x: x + a, z: z + b, k: w > d ? 0 : Math.PI / 2, w: Math.max(w, d), d: .3, siatka: 1 }); }
  budujGorke(x, z); budujGaraz(x, z);
  R.pudlo('mur', 0xf3f1ea, 20, 0, 17, 13, 3.6, 8, { kolGory: 0x6d7174 }); R.pudlo('mur', 0x0d3f8f, 20, 2.9, 17, 13.1, .6, 8.1, { bezGory: true }); for (let i = 0; i < 3; i++) R.naklejka('okno2', 'f', -4 + i * 3.4, 1, 1.9, 1.4, 13, 8, undefined, 20, 17); dodajPrzeszkode({ x: x + 20, z: z + 17, k: 0, w: 13, d: 8 });
}

/* ---------- niebo, światło, pogoda ---------- */
function budujNiebo() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { gora: { value: new THREE.Color() }, dol: { value: new THREE.Color() }, slo: { value: new THREE.Vector3() }, kSlo: { value: new THREE.Color() }, chm: { value: .5 }, kChm: { value: new THREE.Color() }, gw: { value: 0 }, luna: { value: 0 }, t: { value: 0 }, zach: { value: 0 }, blask: { value: new THREE.Color(0, 0, 0) }, kieB: { value: new THREE.Vector3(1, 0, 0) } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader: `varying vec3 v; uniform vec3 gora, dol, slo, kSlo, kChm, blask, kieB; uniform float chm, gw, t, luna, zach; float h3(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 d = normalize(v); float y = max(d.y, 0.); vec3 c = mix(dol, gora, pow(y, .55)); float s = max(dot(d, slo), 0.);
        float zb = 0.; if (zach > 0.) { /* im bliżej słońca i horyzontu, tym cieplej; po drugiej stronie nieba róż przechodzi w granat */ float a = .5 + .5 * dot(normalize(d.xz + 1e-5), normalize(slo.xz)); zb = pow(a, 2.4); c = mix(c, mix(vec3(.47, .40, .45), vec3(1.15, .55, .19), zb), exp(-y * 6.5) * .8 * zach); c += vec3(1., .40, .10) * (pow(s, 7.) * .3 + pow(s, 60.) * .5) * zach; }
        c += kSlo * (pow(s, 900.) * 6. + pow(s, 40.) * .22 + pow(s, 6.) * .1);
        float zak = 0.; if (d.y > .02) { vec2 p = d.xz / (d.y + .16) * 1.3 + t * .004; float f = smoothstep(1. - chm, 1.28 - chm, fb(p)); zak = f; float cien = fb(p + slo.xz * .16); c = mix(c, kChm * (1.12 - .42 * cien) * mix(vec3(1.), mix(vec3(.62, .58, .78), vec3(1.25, .86, .62), zb), zach), f * smoothstep(.02, .2, d.y) * .92); }
        if (gw > .5) { /* gwiazdy: różna jasność i barwa, delikatnie migoczą; księżyc z ciemniejszymi plamami */
          vec2 p = d.xz / (d.y + .45) * 74., k = floor(p); float r1 = h3(k), r2 = h3(k + 17.3), r3 = h3(k + 51.7); if (r1 > .9) { vec2 q = fract(p) - .25 - .5 * vec2(r2, r3); float j = pow(h3(k + 91.1), 5.); c += mix(vec3(1., .86, .7), vec3(.78, .88, 1.2), r2) * (.1 + 1.5 * j) * (1. - smoothstep(.03, .1 + .09 * j, length(q))) * (.8 + .2 * sin(t * (2. + 4. * r3) + r2 * 40.)) * smoothstep(.03, .3, d.y) * (1. - zak); }
          float o = acos(clamp(dot(d, slo), -1., 1.)); vec3 e1 = normalize(cross(slo, vec3(0., 1., 0.))), e2 = cross(e1, slo); vec2 m = vec2(dot(d, e1), dot(d, e2)) * 90.; c = mix(c, vec3(1., .97, .88) * (.62 + .55 * fb(m * 1.6 + 7.)), (1. - smoothstep(.0128, .0138, o)) * (1. - .85 * zak)); c += vec3(.2, .23, .3) * exp(-o * 26.) * .5; }
        if (luna > 0.) c += vec3(.115, .078, .045) * luna * pow(1. - y, 9.) * (.75 + .25 * zak);
        c += blask * (.35 + 1.5 * pow(max(dot(d, kieB), 0.), 4.)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  niebo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), m); niebo.frustumCulled = false; niebo.renderOrder = -5; scena.add(niebo);
}
const PORY = {
  slonce: { gora: 0x2f74c4, dol: 0xbfd9ec, chm: .46, kChm: 0xffffff, mgla: [220, 760], sl: 0xfff0d2, moc: 2.2, amb: .85, zie: 0x9a977f, nie: 0xcfdcea },
  deszcz: { gora: 0x6f7d88, dol: 0xa9b3ba, chm: .96, kChm: 0x9aa5ad, mgla: [90, 420], sl: 0xdfe6ea, moc: .75, amb: .95, zie: 0x6d7160, nie: 0xc3ced6 },
  snieg: { gora: 0x93a2b0, dol: 0xd3dbe2, chm: .9, kChm: 0xc9d2da, mgla: [80, 430], sl: 0xf4f1ea, moc: 1.05, amb: .92, zie: 0xb9c2cc, nie: 0xd2dce6 },
  burza: { gora: 0x38424d, dol: 0x7f8b95, chm: 1, kChm: 0x66727d, mgla: [45, 330], sl: 0xc9d3dc, moc: .42, amb: .95, zie: 0x5b6053, nie: 0x9fabb8 },
  mgla: { gora: 0xc3cacf, dol: 0xc3cacf, chm: 0, kChm: 0xc3cacf, mgla: [1, 90], sl: 0xf1f0ea, moc: .55, amb: 1.12, zie: 0x8f918a, nie: 0xd3d9dd },
  noc: { gora: 0x070c1b, dol: 0x232a3d, chm: .4, kChm: 0x2a2f42, mgla: [70, 420], sl: 0xb4c2de, moc: .26, amb: .8, zie: 0x2b2d36, nie: 0x4b566e }
};
/* zachód słońca: niskie słońce na zachodzie, ciepły blask nad horyzontem i chłodne cienie; przy złej pogodzie zostaje z tego tylko barwa */
const KIE_ZACHOD = [-.93, .25, -.3], ZACHOD = {
  slonce: { gora: 0x2c5c9c, dol: 0xd4ab92, chm: .5, kChm: 0xf0bb9c, mgla: [170, 740], sl: 0xffa658, moc: 3.3, amb: .84, zie: 0x94795f, nie: 0xb6bfd2, kie: KIE_ZACHOD },
  deszcz: { gora: 0x596274, dol: 0xa79b9b, kChm: 0x877f89, sl: 0xffcba0, moc: .6, amb: .84, zie: 0x6b6258, nie: 0xb5b3c4, kie: KIE_ZACHOD },
  snieg: { gora: 0x6f80a8, dol: 0xe0bdb0, chm: .7, kChm: 0xd8b6b6, sl: 0xffb07a, moc: 1.7, amb: .84, zie: 0xb0a6ae, nie: 0xbcc2de, kie: KIE_ZACHOD },
  burza: { gora: 0x2e3544, dol: 0x776c74, kChm: 0x574f5d, sl: 0xd9b8a6, moc: .36, amb: .84, zie: 0x58524d, nie: 0x918fa6, kie: KIE_ZACHOD },
  mgla: { gora: 0xc8b2a8, dol: 0xc8b2a8, kChm: 0xc8b2a8, sl: 0xffc69a, moc: .6, amb: .98, zie: 0x8c7f78, nie: 0xcbbfcb, kie: KIE_ZACHOD }
};
let pmrem = null, mapaOtoczenia = null;
/* zachod: bez tego decyduje ustawienie gracza; tory mają własne niebo */
function ustawPogode(rodzaj, noc, wlasne, zachod) {
  const za = pogoda.zachod = !noc && !wlasne && !!(zachod === undefined ? zapis.ust.zachod : zachod); pogoda.rodzaj = rodzaj; pogoda.noc = !!noc; pogoda.wlasna = ''; const p = Object.assign({}, noc ? PORY.noc : PORY[rodzaj], za && ZACHOD[rodzaj], wlasne); if (noc && rodzaj !== 'slonce') { p.chm = .9; p.mgla = [40, 260]; if (rodzaj === 'snieg') p.amb = 1.05; if (rodzaj === 'burza') { p.mgla = [30, 220]; p.kChm = 0x141b2b; } if (rodzaj === 'mgla') { p.mgla = [1, 76]; p.chm = 0; p.gora = 0x1b212b; p.dol = 0x232a35; } } const mok = pogoda.mokro;
  const u = niebo.material.uniforms; u.gora.value.copy(kolLin(p.gora)); u.dol.value.copy(kolLin(p.dol)); u.kChm.value.copy(kolLin(p.kChm)); u.chm.value = p.chm; u.gw.value = noc && rodzaj === 'slonce' ? 1 : 0; u.luna.value = !noc || rodzaj === 'mgla' ? 0 : gra.mod === ekspres ? .35 : 1; u.zach.value = za ? { slonce: 1, snieg: .55, deszcz: .3, burza: .2, mgla: 0 }[rodzaj] : 0; u.kSlo.value.copy(kolLin(p.sl)).multiplyScalar(rodzaj === 'slonce' && !noc ? 1 : noc ? .12 : .08);
  const kie = swiat.kieSlonca = new THREE.Vector3(...(p.kie || [noc ? -.4 : .55, .72, noc ? .5 : .42])).normalize(); u.slo.value.copy(kie);
  scena.fog.color.copy(kolLin(p.dol)); scena.fog.near = p.mgla[0]; scena.fog.far = p.mgla[1]; slonce.color.copy(kolLin(p.sl)); slonce.intensity = p.moc; otocz.color.copy(kolLin(p.nie)); otocz.groundColor.copy(kolLin(p.zie)); otocz.intensity = p.amb;
  POGODA.uSnieg.value = rodzaj === 'snieg' ? 1 : 0; POGODA.uMokro.value = mok ? 1 : 0; MAT.droga.roughness = mok ? .32 : .92; MAT.droga.envMapIntensity = mok ? .55 : .22; mapaSniegu.image.data.fill(150); mapaSniegu.needsUpdate = true;
  MAT_NOCNE.forEach(m => { MAT[m].emissiveIntensity = noc ? .5 : za ? .1 : 0; }); EKS.uOdb.value = noc ? 1 : 0; if (EKS.odbP) EKS.odbP.visible = !!noc; MAT.lampa.color.copy(noc ? new THREE.Color(1.6, 1.25, .75) : kolLin(0xd8d6cf)); swiat.poswiaty.forEach(m => { m.visible = !!noc; }); MAT.znak.emissive = new THREE.Color(1, 1, 1); MAT.znak.emissiveMap = MAT.znak.map; MAT.znak.emissiveIntensity = noc ? .32 : .12; MAT.znak.needsUpdate = true;
  render.toneMappingExposure = noc ? 1.25 : rodzaj === 'slonce' ? (za ? .88 : .82) : .9; /* przy niskim słońcu światło ślizga się po ziemi, więc cień trzeba mocniej odsunąć od powierzchni */ slonce.shadow.bias = za ? -.0006 : -.00015; slonce.shadow.normalBias = za ? .14 : .05;
  if (pmrem) { const s = new THREE.Scene(), n = niebo.clone(); s.add(n); const z = new THREE.Mesh(new THREE.CircleGeometry(850, 24), new THREE.MeshBasicMaterial({ color: kolLin(p.zie) })); z.rotation.x = -Math.PI / 2; z.position.y = -4; s.add(z); if (mapaOtoczenia) mapaOtoczenia.dispose(); mapaOtoczenia = pmrem.fromScene(s, .02, 1, 1000); scena.environment = mapaOtoczenia.texture; } otoczka.stare = true;
  aura.ustaw(p); ustawOpad(rodzaj); if (kabina.gotowa) kabina.pora();
}
/* deszcz i śnieg wokół kamery */
let opad = null; const OPAD_R = 34;
function ustawOpad(rodzaj) {
  if (opad) { scena.remove(opad); opad.geometry.dispose(); opad.material.dispose(); opad = null; } if (pogoda.sucho) return;
  const sn = rodzaj === 'snieg', bu = rodzaj === 'burza', n = sn ? 5200 : bu ? zapis.ust.jakosc === 'niska' ? 3400 : 6000 : 2900, p = new Float32Array(n * (sn ? 3 : 6)), kon = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = losuj(-OPAD_R, OPAD_R), y = losuj(0, 26), z = losuj(-OPAD_R, OPAD_R); if (sn) p.set([x, y, z], i * 3); else { p.set([x, y, z, x, y, z], i * 6); kon[i * 2 + 1] = 1; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (!sn) g.setAttribute('aKon', new THREE.BufferAttribute(kon, 1)); const U = { t: { value: 0 }, wi: { value: new THREE.Vector2(.07, 0) }, sr: { value: new THREE.Vector3() }, kol: { value: sn ? new THREE.Color(1, 1, 1) : new THREE.Color(.75, .82, .88) }, noc: { value: pogoda.noc ? .55 : 1 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `uniform float t; uniform vec3 sr; uniform vec2 wi; ${sn ? '' : 'attribute float aKon;'} varying float a; void main(){ vec3 p = position; float R = ${OPAD_R}.; ${sn ? 'p.y = mod(p.y - t * (1.5 + fract(p.x * 7.) * .9), 26.); p.x += sin(t * .9 + p.z * 3.) * .7 + t * .8; p.z += cos(t * .7 + p.x) * .5;' : `p.y = mod(position.y - t * ${bu ? '27.' : '21.'} - fract(position.z * 5.) * 26., 26.);`}
      p.x = mod(p.x - sr.x + R, 2. * R) - R + sr.x; p.z = mod(p.z - sr.z + R, 2. * R) - R + sr.z; ${sn ? '' : `p.y += aKon * ${bu ? '1.15' : '.8'}; p.xz -= wi * p.y;`} vec4 q = modelViewMatrix * vec4(p, 1.); a = smoothstep(${OPAD_R}., 12., -q.z) * smoothstep(.6, 2.2, -q.z); gl_Position = projectionMatrix * q; ${sn ? 'gl_PointSize = clamp(74. / -q.z, 1.6, 9.);' : ''} }`,
    fragmentShader: `uniform vec3 kol; uniform float noc; varying float a; void main(){ ${sn ? 'float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(kol * noc, a * smoothstep(.5, .15, r) * .95);' : `gl_FragColor = vec4(kol * noc, a * ${bu ? '.42' : '.36'});`} }` });
  opad = sn ? new THREE.Points(g, m) : new THREE.LineSegments(g, m); opad.frustumCulled = false; opad.renderOrder = 6; scena.add(opad);
}
function aktualizujPogode(dt, cx, cz) {
  if (gra.gotowe !== false) odswiezOdbicia(); wybierzDrzewa(cx, cz); plynieWoda(dt); CHMURY.krok(dt);
  niebo.position.set(kamera.position.x, 0, kamera.position.z); niebo.material.uniforms.t.value += dt; if (opad) { opad.material.uniforms.t.value += dt; opad.material.uniforms.sr.value.copy(kamera.position); if (pogoda.rodzaj === 'burza') opad.material.uniforms.wi.value.set(.12 + aura.wiatr * .3, .05 + aura.wiatr * .1); } aura.krok(dt); nocne.klatka(dt);
  const k = 2048 / 150, x = Math.round(cx * k / 8) * 8 / k, z = Math.round(cz * k / 8) * 8 / k; slonce.target.position.set(x, 0, z); slonce.position.set(x, 0, z).addScaledVector(swiat.kieSlonca, 190);
}

/* ---------- start sceny ---------- */
function inicjujScene() {
  scena = new THREE.Scene(); scena.fog = new THREE.Fog(0xffffff, 200, 700); kamera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .3, 1600);
  render = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); render.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); render.setSize(innerWidth, innerHeight);
  render.outputEncoding = THREE.sRGBEncoding; render.toneMapping = THREE.ACESFilmicToneMapping; render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('scena').appendChild(render.domElement);
  otocz = new THREE.HemisphereLight(0xffffff, 0x888888, .6); scena.add(otocz); slonce = new THREE.DirectionalLight(0xffffff, 2); slonce.castShadow = true; slonce.shadow.mapSize.set(2048, 2048); const c = slonce.shadow.camera; c.left = c.bottom = -75; c.right = c.top = 75; c.near = 20; c.far = 420; slonce.shadow.bias = -.00015; slonce.shadow.normalBias = .03; slonce.shadow.normalBias = .05; scena.add(slonce, slonce.target);
  przygotujMaterialy(); budujNiebo(); pmrem = new THREE.PMREMGenerator(render);
  /* paski z napisami są obok obrazu, więc obraz zmienia rozmiar razem z nimi */
  new ResizeObserver(() => { const e = render.domElement.parentElement; if (render.domElement.clientWidth === e.clientWidth && render.domElement.clientHeight === e.clientHeight) return; dopasujObraz(); ui.mW = 0; ui.mapK = undefined; if (window.gotowe) render.render(scena, kamera); }).observe(render.domElement.parentElement);
}
function dopasujObraz() { const e = render.domElement.parentElement, w = Math.max(50, e.clientWidth), h = Math.max(50, e.clientHeight); kamera.aspect = w / h; kamera.fov = kamera.userData.fov = w / h < .8 ? 72 : 58; kamera.updateProjectionMatrix(); render.setSize(w, h); if (kabina.gotowa) kabina.hud(); }
const ETAPY_BUDOWY = [['układanie jezdni i chodników', G => { przygotujZatoki(); przygotujDrzewa(); budujTeren(G); budujJezdnie(); budujLinie(); }], ['tory, mosty i sygnalizacja', G => { budujPlac(G); budujKolej(G); budujMosty(); budujTramwajowe(G); budujRoboty(); budujSygnalizacje(G); }], ['stawianie domów i sadzenie lasu', G => { zabuduj(); budujLatarnie(); }], ['znaki drogowe', G => { rozstawZnaki(); budujPrzejazdyR(); brzegiRzeki(); wstawPartie(G); krajobraz(); wstawDrzewa(G); rozstawLuzne(); przygotujCzastki(); przygotujSlady(); przygotujTrawe(); przygotujPoszycie(); }]];
