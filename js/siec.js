/* ============================================================
   SIEĆ DRÓG — węzły, kręte odcinki, pasy ruchu, łączniki przez
   skrzyżowania, zasady pierwszeństwa i wyznaczanie trasy.
   Plik nie używa grafiki, więc da się go testować bez przeglądarki.
   Układ: x w prawo (wschód), z w dół mapy (południe).
   ============================================================ */
'use strict';
const TAU = Math.PI * 2;
const kl = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const gladko = (a, b, v) => { const t = kl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const losuj = (a, b) => a + Math.random() * (b - a);
const losEl = t => t[Math.floor(Math.random() * t.length)];
const kat = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
/* stałe ziarno — miasto wygląda tak samo przy każdym uruchomieniu */
let ziarno = 48271;
const rnd = () => { ziarno = (ziarno * 16807) % 2147483647; return (ziarno - 1) / 2147483646; };
const rndZ = (a, b) => a + rnd() * (b - a);
const rndEl = t => t[Math.floor(rnd() * t.length)];

const CHOD = 2.8;                  // szerokość chodnika
const ULICE = {
  zachodnia: { nazwa: 'Zachodnia', pol: 3.9, pas: 1.95, limit: 70, glowna: 1, las: 1 },
  wolnosciZ: { nazwa: 'Wolności', pol: 3.9, pas: 1.95, limit: 50, glowna: 1, chodnik: 1 },
  wolnosci:  { nazwa: 'Wolności', pol: 7.1, pas: 5.2, limit: 50, glowna: 1, chodnik: 1, tram: 1 },
  glowna:    { nazwa: 'Główna', pol: 4.1, pas: 2.05, limit: 50, glowna: 1, chodnik: 1 },
  wschodnia: { nazwa: 'Wschodnia', pol: 4.9, pas: 2.0, limit: 90, glowna: 1, las: 1 },
  lesna:     { nazwa: 'Leśna', pol: 3.7, pas: 1.85, limit: 70, glowna: 0, las: 1 },
  sosnowa:   { nazwa: 'Sosnowa', pol: 3.7, pas: 1.85, limit: 50, chodnik: 1 },
  brzozowa:  { nazwa: 'Brzozowa', pol: 3.7, pas: 1.85, limit: 50, chodnik: 1 },
  akacjowa:  { nazwa: 'Akacjowa', pol: 3.7, pas: 1.85, limit: 50, chodnik: 1 },
  kwiatowa:  { nazwa: 'Kwiatowa', pol: 3.6, pas: 1.8, limit: 30, chodnik: 1 },
  polnocna:  { nazwa: 'Północna', pol: 3.6, pas: 1.8, limit: 50, chodnik: 1 },
  targowa:   { nazwa: 'Targowa', pol: 3.7, pas: 1.85, limit: 50, chodnik: 1 },
  sloneczna: { nazwa: 'Słoneczna', pol: 3.8, pas: 1.9, limit: 50, chodnik: 1 },
  portowa:   { nazwa: 'Portowa', pol: 3.8, pas: 1.9, limit: 50, chodnik: 1 },
  jasminowa: { nazwa: 'Jaśminowa', pol: 2.9, pas: 0, limit: 50, chodnik: 1, jedno: 1 },
  piastowska:{ nazwa: 'Piastowska', pol: 3.7, pas: 1.85, limit: 50, chodnik: 1 },
  zamkowa:   { nazwa: 'Zamkowa', pol: 3.8, pas: 1.9, limit: 50, chodnik: 1 },
  zaciszna:  { nazwa: 'Zaciszna', pol: 3.0, pas: 1.5, limit: 20, chodnik: 1, zamieszkania: 1 }
};

/* węzły: [x, z, rodzaj]; rodzaj: s = światła, r = rondo, z = znaki, e = równorzędne, k = koniec */
const OPIS_WEZLOW = {
  Z: [-560, 60, 'k'], W: [-425, 22, 'z'], A: [-232, 12, 'z'], B: [-62, -18, 's'], C: [92, 0, 's'],
  D: [252, 34, 'z'], E: [424, 8, 'z'], N: [58, -338, 'z'], G: [78, -172, 'z'], R: [66, 172, 'r'],
  S: [98, 336, 'e'], O: [378, -196, 'z'], Q: [412, 184, 'z'], U: [352, 340, 'z'], V: [318, 480, 'k'],
  L: [-322, -304, 'z'], H: [-262, -158, 'e'], J: [-92, -186, 'e'], K: [-212, 152, 'e'], M: [-84, 190, 'e'],
  P: [272, 190, 'e'], T: [246, -178, 'e'], X: [-150, -292, 'k']
};
/* odcinki: od, do, ulica, punkty pośrednie (łuki), zabudowa lewa/prawa */
const OPIS_ODCINKOW = [
  ['Z', 'W', 'zachodnia', [[-495, 30]], 'las', 'pole'],
  ['W', 'A', 'wolnosciZ', [[-330, 2]], 'domki', 'domki'],
  ['A', 'B', 'wolnosci', [[-150, -14]], 'kamienice', 'kamienice'],
  ['B', 'C', 'wolnosci', [[12, -4]], 'kamienice', 'kamienice'],
  ['C', 'D', 'wolnosci', [[172, 26]], 'kamienice', 'park'],
  ['D', 'E', 'wolnosci', [[338, 30]], 'bloki', 'bloki'],
  ['N', 'G', 'glowna', [[82, -252]], 'domki', 'domki'],
  ['G', 'C', 'glowna', [[66, -88]], 'kamienice', 'kamienice'],
  ['C', 'R', 'glowna', [[104, 88]], 'kamienice', 'kamienice'],
  ['R', 'S', 'glowna', [[58, 256]], 'bloki', 'hale'],
  ['N', 'O', 'wschodnia', [[180, -372], [306, -320]], 'las', 'pole'],
  ['O', 'E', 'wschodnia', [[428, -96]], 'pole', 'pole'],
  ['E', 'Q', 'wschodnia', [[436, 96]], 'pole', 'pole'],
  ['Q', 'U', 'wschodnia', [[404, 268]], 'las', 'pole'],
  ['U', 'V', 'wschodnia', [[322, 408]], 'las', 'las'],
  ['N', 'L', 'lesna', [[-8, -404], [-76, -372], [-118, -428], [-196, -404], [-226, -340], [-276, -352]], 'las', 'las'],
  ['L', 'W', 'lesna', [[-384, -262], [-352, -196], [-430, -150], [-398, -72]], 'las', 'las'],
  ['L', 'H', 'sosnowa', [[-312, -226]], 'domki', 'domki'],
  ['H', 'A', 'sosnowa', [[-222, -76]], 'domki', 'domki'],
  ['H', 'J', 'brzozowa', [[-178, -146]], 'domki', 'domki'],
  ['J', 'G', 'brzozowa', [[-6, -200]], 'domki', 'szkola'],
  ['J', 'B', 'akacjowa', [[-108, -100]], 'domki', 'bloki'],
  ['A', 'K', 'kwiatowa', [[-248, 84]], 'domki', 'domki'],
  ['K', 'M', 'kwiatowa', [[-150, 146]], 'domki', 'domki'],
  ['M', 'R', 'kwiatowa', [[-8, 204]], 'bloki', 'bloki'],
  ['B', 'M', 'polnocna', [[-46, 78]], 'bloki', 'kamienice'],
  ['K', 'S', 'targowa', [[-268, 246], [-206, 362], [-70, 382]], 'hale', 'pole'],
  ['S', 'U', 'sloneczna', [[196, 318], [270, 356]], 'domki', 'domki'],
  ['R', 'P', 'portowa', [[168, 146]], 'park', 'hale'],
  ['P', 'Q', 'portowa', [[344, 214]], 'bloki', 'hale'],
  ['P', 'D', 'jasminowa', [[292, 108]], 'kamienice', 'bloki'],
  ['T', 'D', 'piastowska', [[272, -72]], 'domki', 'domki'],
  ['G', 'T', 'zamkowa', [[160, -146]], 'szpital', 'kamienice'],
  ['T', 'O', 'zamkowa', [[310, -214]], 'domki', 'domki'],
  ['J', 'X', 'zaciszna', [[-128, -236]], 'domki', 'domki']
];
/* wloty ze znakiem STOP (węzeł + ulica); pozostałe podporządkowane mają A-7 */
const STOPY = ['A:sosnowa', 'G:zamkowa', 'E:wolnosci', 'N:lesna', 'Q:portowa', 'D:jasminowa', 'W:lesna', 'O:zamkowa'];
/* zakazy skrętu: węzeł, ulica wlotu, z którego węzła jedziemy, dokąd nie wolno, znak */
const ZAKAZY = [
  ['C', 'G', 'D', 'B21'],          // z Głównej (od północy) w lewo w Wolności
  ['C', 'R', 'D', 'B22'],          // z Głównej (od południa) w prawo w Wolności
  ['D', 'C', 'P', 'B22'], ['D', 'E', 'P', 'B21']   // Jaśminowa jest jednokierunkowa
];
const RONDO_R = 15.5, RONDO_WYSPA = 7.2, RONDO_TOR = 11.6;

/* ---------- geometria odcinków ---------- */
function probkujKrzywa(p, krok) {
  /* Catmull–Rom, a potem równy odstęp punktów */
  const g = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const prosto = i === 0 || i === p.length - 2;
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      if (prosto) { g.push([lerp(b[0], c[0], t), lerp(b[1], c[1], t)]); continue; }
      const f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      g.push([f(0), f(1)]);
    }
  }
  g.push(p[p.length - 1]);
  return rownyKrok(g, krok);
}
function rownyKrok(g, krok) {
  const dl = [0];
  for (let i = 1; i < g.length; i++) dl.push(dl[i - 1] + Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]));
  const L = dl[dl.length - 1], n = Math.max(2, Math.round(L / krok)), w = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = L * i / n;
    while (j < g.length - 2 && dl[j + 1] < s) j++;
    const t = (s - dl[j]) / ((dl[j + 1] - dl[j]) || 1);
    w.push([lerp(g[j][0], g[j + 1][0], t), lerp(g[j][1], g[j + 1][1], t)]);
  }
  return Object.assign(w, { L });
}
/* łamana z długością: at(s) → {x,z,k}; k = kierunek w radianach */
class Lamana {
  constructor(p) {
    this.p = p; this.d = [0];
    for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.L = this.d[this.d.length - 1];
  }
  at(s) {
    const { p, d } = this; s = kl(s, 0, this.L);
    let a = 0, b = d.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (d[m] <= s) a = m; else b = m; }
    const t = (s - d[a]) / ((d[b] - d[a]) || 1);
    return { x: lerp(p[a][0], p[b][0], t), z: lerp(p[a][1], p[b][1], t), k: Math.atan2(p[b][1] - p[a][1], p[b][0] - p[a][0]) };
  }
}

const wezly = {}, odcinki = [];
const indeksDrog = new Map();
const KOM = 24;
function zbudujSiec() {
  for (const id in OPIS_WEZLOW) { const [x, z, rodzaj] = OPIS_WEZLOW[id]; wezly[id] = { id, x, z, rodzaj, ramiona: [], zakazy: [] }; }
  OPIS_ODCINKOW.forEach(([a, b, u, via, zl, zp], id) => {
    const A = wezly[a], B = wezly[b];
    const ku = (P, q) => { const d = Math.hypot(q[0] - P.x, q[1] - P.z), r = P.rodzaj === 'r' ? 34 : 27; return [P.x + (q[0] - P.x) / d * r, P.z + (q[1] - P.z) / d * r]; };
    const pkt = [[A.x, A.z], ku(A, via[0]), ...via, ku(B, via[via.length - 1]), [B.x, B.z]];
    const o = { id, a, b, u: ULICE[u], klucz: u, zab: [zl, zp], os: new Lamana(probkujKrzywa(pkt, 2)) };
    o.L = o.os.L; odcinki.push(o);
    for (const [w, zw] of [[A, 1], [B, -1]]) {
      const p = o.os.at(zw > 0 ? 3 : o.L - 3);
      w.ramiona.push({ w, o, zw, kat: Math.atan2(p.z - w.z, p.x - w.x), pol: o.u.pol });
    }
    o.os.p.forEach(([x, z], i) => {
      const k = Math.floor(x / KOM) + ':' + Math.floor(z / KOM);
      if (!indeksDrog.has(k)) indeksDrog.set(k, []);
      indeksDrog.get(k).push([o, i]);
    });
  });
  for (const id in wezly) uksztaltujWezel(wezly[id]);
  ZAKAZY.forEach(([w, skad, dokad, znak]) => wezly[w].zakazy.push({ skad, dokad, znak }));
}
const drugi = (o, w) => (o.a === w ? o.b : o.a);

function uksztaltujWezel(w) {
  const R = w.ramiona.sort((a, b) => a.kat - b.kat), n = R.length;
  R.forEach((r, i) => { r.nr = i; r.T = 6; });
  w.naroza = [];
  const pkt = (r, t, bok) => [w.x + Math.cos(r.kat) * t - Math.sin(r.kat) * bok, w.z + Math.sin(r.kat) * t + Math.cos(r.kat) * bok];
  if (w.rodzaj === 'k') { R[0].T = 0; R[0].S = 6; R[0].zebra = false; w.obrys = null; return; }
  if (w.rodzaj === 'r') {
    R.forEach(r => { r.T = RONDO_R + 7; });
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n], c = [];
      let odst = b.kat - a.kat; while (odst <= 0) odst += TAU;
      const da = Math.min(Math.asin((a.pol + 3) / RONDO_R), odst / 2), db = Math.min(Math.asin((b.pol + 3) / RONDO_R), odst / 2);
      const bez = (r, zn, d) => { const p0 = pkt(r, r.T, zn * r.pol), p1 = pkt(r, RONDO_R + 0.8, zn * (r.pol + 0.3)),
        k = r.kat + zn * d, p2 = [w.x + Math.cos(k) * RONDO_R, w.z + Math.sin(k) * RONDO_R], o = [];
        for (let t = 0; t <= 1.001; t += 0.2) o.push([(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]]);
        return o; };
      c.push(...bez(a, 1, da));
      const k0 = a.kat + da, k1 = a.kat + odst - db;
      for (let k = k0 + 0.12; k < k1 - 0.05; k += 0.12) c.push([w.x + Math.cos(k) * RONDO_R, w.z + Math.sin(k) * RONDO_R]);
      c.push(...bez(b, -1, db).reverse());
      w.naroza.push({ a, b, p: c });
    }
  } else {
    const nar = [];
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n];
      let d = b.kat - a.kat; if (d <= 0) d += TAU;
      let ta = 7, tb = 7, q = null;
      if (Math.abs(Math.sin(d)) > 0.3 && d < Math.PI) {
        /* przecięcie krawężników sąsiednich ramion */
        const s = Math.sin(d), c = Math.cos(d);
        const qa = (b.pol + a.pol * c) / s, qb = (a.pol + b.pol * c) / s;
        const r = kl(6.5 / Math.tan(d / 2), 4.5, 11);
        ta = Math.max(qa + r, 5); tb = Math.max(qb + r, 5); q = pkt(a, qa, a.pol);
      }
      nar.push({ a, b, ta, tb, q });
      a.T = Math.max(a.T, ta); b.T = Math.max(b.T, tb);
    }
    for (const g of nar) {
      const p0 = pkt(g.a, g.ta, g.a.pol), p2 = pkt(g.b, g.tb, -g.b.pol), q = g.q || [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
      const c = [pkt(g.a, g.a.T, g.a.pol)];
      for (let k = 0; k <= 10; k++) { const t = k / 10; c.push([(1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * q[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * q[1] + t * t * p2[1]]); }
      c.push(pkt(g.b, g.b.T, -g.b.pol));
      w.naroza.push({ a: g.a, b: g.b, p: c });
    }
  }
  w.obrys = [].concat(...w.naroza.map(g => g.p));
  w.promien = Math.max(...R.map(r => r.T));
  for (const r of R) {
    r.zebra = !!r.o.u.chodnik && !r.o.u.zamieszkania;
    r.S = r.T + (r.zebra ? 6.2 : 1.6);
    r.regula = regulaRamienia(w, r);
  }
  if (w.rodzaj === 's') R.forEach((r, i) => { r.grupa = i % 2; });
}
function regulaRamienia(w, r) {
  if (w.rodzaj === 's') return 'swiatla';
  if (w.rodzaj === 'r') return 'rondo';
  if (w.rodzaj === 'e') return 'rowne';
  if (r.o.u.glowna) return 'glowna';
  return STOPY.includes(w.id + ':' + r.o.klucz) ? 'stop' : 'ustap';
}

/* ---------- pas ruchu: odcinek + zwrot (1 = od a do b) ---------- */
const pasy = {};
const kluczPasa = (o, zw) => o.id + (zw > 0 ? '+' : '-');
const wezelKonca = (o, zw) => wezly[zw > 0 ? o.b : o.a];
const wezelPoczatku = (o, zw) => wezly[zw > 0 ? o.a : o.b];
const ramieOd = (w, o) => w.ramiona.find(r => r.o === o);
const wolnoJechac = (o, zw) => !(o.u.jedno && zw < 0);
/* punkt na osi odcinka liczony zgodnie z kierunkiem jazdy, przesunięty w prawo o „bok” */
function punktDrogi(o, zw, s, bok) {
  const p = o.os.at(zw > 0 ? s : o.L - s), k = zw > 0 ? p.k : kat(p.k + Math.PI);
  return { x: p.x - Math.sin(k) * bok, z: p.z + Math.cos(k) * bok, k };
}
function pas(o, zw) {
  const id = kluczPasa(o, zw);
  if (pasy[id]) return pasy[id];
  const s0 = ramieOd(wezelPoczatku(o, zw), o).S, s1 = o.L - ramieOd(wezelKonca(o, zw), o).S, p = [];
  for (let s = s0; s < s1 + 1.99; s += 2) { const q = punktDrogi(o, zw, Math.min(s, s1), o.u.pas); p.push([q.x, q.z]); }
  const l = new Lamana(p);
  return (pasy[id] = Object.assign(l, { id, o, zw, s0, s1, doWezla: wezelKonca(o, zw) }));
}
/* ---------- łącznik: tor jazdy przez skrzyżowanie ---------- */
const laczniki = {};
function rodzajSkretu(we, wy) {
  const d = kat(wy.kat - (we.kat + Math.PI));
  if (Math.abs(d) > 2.75) return 'zawracanie';
  return d > 0.42 ? 'prawo' : d < -0.42 ? 'lewo' : 'prosto';
}
function lacznik(w, we, wy) {
  const id = w.id + we.nr + '>' + wy.nr;
  if (laczniki[id]) return laczniki[id];
  const o1 = we.o, o2 = wy.o, A = punktDrogi(o1, -we.zw, o1.L - we.S, o1.u.pas), B = punktDrogi(o2, wy.zw, wy.S, o2.u.pas);
  const typ = rodzajSkretu(we, wy), p = [[A.x, A.z]], kierA = kat(we.kat + Math.PI), kierB = wy.kat;
  const kub = (P0, k0, P3, k3, m0, m3) => {
    const P1 = [P0[0] + Math.cos(k0) * m0, P0[1] + Math.sin(k0) * m0], P2 = [P3[0] - Math.cos(k3) * m3, P3[1] - Math.sin(k3) * m3];
    for (let t = 1; t <= 12; t++) { const u = t / 12, v = 1 - u;
      p.push([v ** 3 * P0[0] + 3 * v * v * u * P1[0] + 3 * v * u * u * P2[0] + u ** 3 * P3[0], v ** 3 * P0[1] + 3 * v * v * u * P1[1] + 3 * v * u * u * P2[1] + u ** 3 * P3[1]]); }
  };
  if (w.rodzaj === 'r') {
    const f1 = we.kat - 0.56, f2 = wy.kat + 0.56, naTor = f => [w.x + Math.cos(f) * RONDO_TOR, w.z + Math.sin(f) * RONDO_TOR];
    let luk = f1 - f2; while (luk < 0.15) luk += TAU;
    const E1 = naTor(f1), m = Math.hypot(E1[0] - A.x, E1[1] - A.z) * 0.42;
    kub([A.x, A.z], kierA, E1, f1 - Math.PI / 2, m, m * 0.8);
    const wejscie = new Lamana(p.slice()).L;
    for (let f = 0.12; f < luk; f += 0.12) p.push(naTor(f1 - f));
    const E2 = naTor(f2); p.push(E2);
    const wyjscie = new Lamana(p.slice()).L;
    kub(E2, f2 - Math.PI / 2, [B.x, B.z], kierB, m * 0.8, m);
    return (laczniki[id] = Object.assign(new Lamana(p), { id, w, we, wy, typ, wejscie, wyjscie, luk }));
  }
  if (typ === 'prosto' || typ === 'zawracanie') { const m = Math.hypot(B.x - A.x, B.z - A.z) * 0.38; kub([A.x, A.z], kierA, [B.x, B.z], kierB, m, m); }
  else {
    /* punkt przecięcia osi pasów, a wokół niego łuk o stałym promieniu */
    const ca = Math.cos(kierA), sa = Math.sin(kierA), cb = Math.cos(kierB), sb = Math.sin(kierB), det = ca * sb - sa * cb;
    const t = ((B.x - A.x) * sb - (B.z - A.z) * cb) / det, u = ((B.x - A.x) * sa - (B.z - A.z) * ca) / det;
    const r = Math.min(typ === 'prawo' ? 8.5 : 11, Math.max(2, t - 0.5), Math.max(2, -u - 0.5));
    const Q = [A.x + ca * t, A.z + sa * t], P0 = [Q[0] - ca * r, Q[1] - sa * r], P3 = [Q[0] + cb * r, Q[1] + sb * r];
    p.push(P0); kub(P0, kierA, P3, kierB, r * 0.62, r * 0.62); p.push([B.x, B.z]);
  }
  const czyste = p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.05);
  return (laczniki[id] = Object.assign(new Lamana(czyste), { id, w, we, wy, typ }));
}
const zakazSkretu = (w, we, wy) => w.zakazy.find(z => z.skad === drugi(we.o, w.id) && z.dokad === drugi(wy.o, w.id));
/* dozwolone wyjazdy z węzła dla wjeżdżającego ramieniem „we” */
function wyjazdy(w, we) {
  return w.ramiona.filter(r => r !== we && wolnoJechac(r.o, r.zw) && !zakazSkretu(w, we, r));
}
/* czy tory dwóch przejazdów przez skrzyżowanie się przecinają */
const konflikty = {};
function torySieTna(a, b) {
  if (a.w !== b.w || a.we === b.we) return false;
  const k = a.id < b.id ? a.id + '|' + b.id : b.id + '|' + a.id;
  if (k in konflikty) return konflikty[k];
  let t = false;
  for (let s = 0; s < a.L && !t; s += 1.5) { const p = a.at(s); for (let q = 0; q < b.L; q += 1.5) { const r = b.at(q); if (Math.hypot(p.x - r.x, p.z - r.z) < 2.3) { t = true; break; } } }
  return (konflikty[k] = t);
}
/* z której strony wlotu „a” leży wlot „b” (z punktu widzenia kierowcy) */
function stronaWlotu(a, b) {
  const d = ((a.kat - b.kat) % TAU + TAU) % TAU;
  return d < 2.5 ? 'prawo' : d > TAU - 2.5 ? 'lewo' : 'naprzeciw';
}
/* czy pojazd jadący torem b ma pierwszeństwo przed jadącym torem a (bez świateł) */
function maPierwszenstwo(b, a) {
  const ra = b.w.rodzaj;
  if (ra === 'r') return false;                 // na rondzie decyduje to, kto już jest na obwiedni
  if (ra !== 's') {
    const waga = r => (r.regula === 'glowna' ? 1 : 0);
    if (waga(b.we) !== waga(a.we)) return waga(b.we) > waga(a.we);
  }
  const s = stronaWlotu(a.we, b.we);
  if (ra !== 's' && s === 'prawo') return true;
  if (ra !== 's' && s === 'lewo') return false;
  return a.typ === 'lewo' && b.typ !== 'lewo';
}
/* ---------- wyszukiwanie ---------- */
function najblizszaDroga(x, z, kier, zasieg) {
  const R = zasieg || 40, c = Math.ceil(R / KOM), cx = Math.floor(x / KOM), cz = Math.floor(z / KOM);
  let naj = null, oc = 1e9;
  for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) {
    const t = indeksDrog.get((cx + i) + ':' + (cz + j)); if (!t) continue;
    for (const [o, n] of t) {
      const p = o.os.p[n], d = Math.hypot(p[0] - x, p[1] - z);
      if (d > R + 2) continue;
      let w = d - o.u.pol * 0.3;
      if (kier !== undefined) { const q = o.os.p[Math.min(n + 1, o.os.p.length - 1)], r = o.os.p[Math.max(0, n - 1)], k = Math.atan2(q[1] - r[1], q[0] - r[0]); w += Math.abs(Math.sin(kat(k - kier))) * 7; }
      if (w < oc) { oc = w; naj = [o, n]; }
    }
  }
  if (!naj) return null;
  const [o, n] = naj, p = o.os.p, a = p[Math.max(0, n - 1)], b = p[Math.min(p.length - 1, n + 1)];
  const k = Math.atan2(b[1] - a[1], b[0] - a[0]), dx = x - p[n][0], dz = z - p[n][1];
  const s = kl(o.os.d[n] + dx * Math.cos(k) + dz * Math.sin(k), 0, o.L), bok = -dx * Math.sin(k) + dz * Math.cos(k);
  return { o, s, bok, k, odl: Math.hypot(dx, dz) };
}
function wWielokacie(p, x, z) {
  let w = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) w = !w;
  return w;
}
function wezelW(x, z) {
  for (const id in wezly) { const w = wezly[id]; if (w.obrys && Math.abs(x - w.x) < 30 && Math.abs(z - w.z) < 30 && wWielokacie(w.obrys, x, z)) return w; }
  return null;
}
/* ---------- trasa: Dijkstra po pasach ruchu, z zakazami i jednokierunkową ---------- */
function wyznaczTrase(start, cel) {
  const kosz = { [kluczPasa(start.o, start.zw)]: 0 }, skad = {}, kol = [[0, start.o, start.zw]];
  const koniec = kluczPasa(cel.o, cel.zw);
  while (kol.length) {
    kol.sort((a, b) => a[0] - b[0]);
    const [k, o, zw] = kol.shift(), id = kluczPasa(o, zw);
    if (k > kosz[id]) continue;
    if (id === koniec && k > 0) break;
    const w = wezelKonca(o, zw);
    for (const r of wyjazdy(w, ramieOd(w, o))) {
      const nid = kluczPasa(r.o, r.zw), nk = k + r.o.L;
      if (!(nid in kosz) || nk < kosz[nid]) { kosz[nid] = nk; skad[nid] = [o, zw]; kol.push([nk, r.o, r.zw]); }
    }
  }
  if (kluczPasa(start.o, start.zw) === koniec) return [start];
  if (!skad[koniec]) return [];
  const t = []; let cur = [cel.o, cel.zw];
  while (cur) { t.unshift({ o: cur[0], zw: cur[1] }); const id = kluczPasa(...cur); if (id === kluczPasa(start.o, start.zw)) break; cur = skad[id]; }
  return t;
}
function odcinekMiedzy(a, b) {
  for (const o of odcinki) { if (o.a === a && o.b === b) return { o, zw: 1 }; if (o.b === a && o.a === b) return { o, zw: -1 }; }
  return null;
}

/* ---------- tory kolejowe i rzeka ---------- */
const KOLEJ = new Lamana(rownyKrok(probkujKrzywa([[-420, 560], [-352, 330], [-338, 150], [-336, 10], [-372, -84], [-470, -170], [-640, -250]], 3), 3));
const RZEKA = new Lamana(rownyKrok(probkujKrzywa([[252, -640], [214, -450], [224, -330], [186, -230], [166, -130], [176, -20], [168, 60], [196, 160], [178, 260], [214, 350], [186, 470], [240, 660]], 5), 5));
const RZEKA_SZER = 11;
function przeciecia(lam, prom) {
  const w = [];
  for (const o of odcinki) {
    let naj = null;
    for (let s = 0; s < lam.L; s += 1.5) { const p = lam.at(s); const os = o.os.p;
      for (let i = 0; i < os.length; i++) { const d = Math.hypot(os[i][0] - p.x, os[i][1] - p.z); if (d < 1.6 && (!naj || d < naj.d)) naj = { d, o, s: o.os.d[i], sl: s, x: os[i][0], z: os[i][1] }; } }
    if (naj) w.push(naj);
  }
  return w;
}
function odlegloscOd(lam, x, z) {
  let m = 1e9; for (let i = 0; i < lam.p.length; i += 2) { const d = Math.hypot(lam.p[i][0] - x, lam.p[i][1] - z); if (d < m) m = d; } return m;
}
zbudujSiec();
const PRZEJAZDY = przeciecia(KOLEJ).map(p => ({ ...p, zapory: p.o.klucz !== 'lesna', stan: 0, zamkniety: false }));
const MOSTY = przeciecia(RZEKA);
/* zwężenie: roboty drogowe na Słonecznej; pas jadących od U do S jest zamknięty */
const ZWEZENIE = (() => { const { o } = odcinekMiedzy('S', 'U'); return { o, zw: -1, od: o.L * 0.30 - 26, do: o.L * 0.30, w: new Set() }; })();

if (typeof module !== 'undefined') module.exports = { wezly, odcinki, ULICE, pas, lacznik, wyjazdy, wyznaczTrase, odcinekMiedzy, PRZEJAZDY, MOSTY, KOLEJ, RZEKA, maPierwszenstwo, torySieTna, stronaWlotu, rodzajSkretu, ramieOd, wWielokacie, wezelW, najblizszaDroga, wezelKonca, kluczPasa, punktDrogi, ZWEZENIE, kat, Lamana, wolnoJechac };
