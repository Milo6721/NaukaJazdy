/* ============================================================
   LINIE WYSOKIEGO NAPIĘCIA — kratowe maszty 110 i 220 kV stoją
   i są obrócone tak jak w prawdziwej Łodzi, a między nimi wiszą
   przewody. Trasy są w js/lodz/linie.js (z mapy OpenStreetMap).
   Tu są też wieże łączności z antenami.
   ============================================================ */
'use strict';
const linie = {
  kom: null,
  /* rozkłada trasy na komórki miasta: maszty i przęsła */
  przygotuj() {
    if (this.kom || typeof LODZ_LINIE === 'undefined') return; this.kom = new Map(); const K = (x, z) => { const k = Math.floor(x / LK) + '|' + Math.floor(z / LK); let q = this.kom.get(k); if (!q) this.kom.set(k, q = { m: [], p: [] }); return q; };
    for (const L of LODZ_LINIE) {
      const T = this.typ(L[0], L[1]), P = []; let x = 0, z = 0; for (let i = 2; i < L.length; i += 2) P.push({ x: (x += L[i]) / 10, z: (z += L[i + 1]) / 10, T });
      P.forEach((q, i) => { const a = P[i - 1] || q, b = P[i + 1] || q, u = Math.atan2(q.z - a.z, q.x - a.x), v = Math.atan2(b.z - q.z, b.x - q.x), s = a === q ? 0 : b === q ? 0 : kat(v - u) / 2; q.k = (a === q ? v : u) + s; q.kat = Math.abs(s) > .1 || a === q || b === q; K(q.x, q.z).m.push(q); if (i) K((a.x + q.x) / 2, (a.z + q.z) / 2).p.push([a, q]); });
    }
  },
  /* wymiary masztu: wysokość, podstawa, ramiona [w bok, wysokość] i długość izolatora */
  typ(kv, ile) {
    const k = (kv >= 220 ? 2 : 0) + (ile >= 6 ? 1 : 0), T = this.typy || (this.typy = []); if (T[k]) return T[k]; const m = k > 1 ? 1.34 : 1, A = k & 1 ? [[-3.1, 16.2], [3.1, 16.2], [-4.3, 19.9], [4.3, 19.9], [-2.9, 23.6], [2.9, 23.6]] : [[-3.5, 17.4], [3.5, 17.4], [-2.7, 21]]; return (T[k] = { h: (k & 1 ? 28 : 25.4) * m, b: (k & 1 ? 2.3 : 1.95) * m, m, iz: 1.35 * m, A: A.map(q => [q[0] * m, q[1] * m]) });
  },
  znajdz(x, z) { const q = this.kom && this.kom.get(Math.floor(x / LK) + '|' + Math.floor(z / LK)); return q ? q.m.find(p => Math.abs(p.x - x) + Math.abs(p.z - z) < 1.2) : null; },
  /* cienki pręt kratownicy od A do B */
  pret(I, A, B, w, kol) {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, e = Math.abs(d[1]) > .9 * l ? [1, 0, 0] : [0, 1, 0]; let u = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const n = Math.hypot(...u); u = u.map(q => q / n * w); const v = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l], c = [0, 1, 2].map(i => { const a = i * TAU / 3, C = Math.cos(a), S = Math.sin(a); return [u[0] * C + v[0] * S, u[1] * C + v[1] * S, u[2] * C + v[2] * S]; }), p = (Q, k) => [Q[0] + c[k][0], Q[1] + c[k][1], Q[2] + c[k][2]];
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; I.czworokat(p(A, i), p(A, j), p(B, j), p(B, i), kol); }
  },
  /* czworoboczny trzon: nogi, poziome ramki i krzyżulce na każdej ścianie */
  trzon(R, I, h, szer, kol, gr) {
    const N = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (i, y) => { const w = szer(y); return R.p(N[i][0] * w, y, N[i][1] * w); }; let y = 0; for (let n = 0; y < h - .6 && n < 30; n++) { const y1 = Math.min(h, y + Math.max(1.5, szer(y) * 2.15)), k = kol(y); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.pret(I, P(i, y), P(i, y1), gr, k); this.pret(I, P(i, y), P(j, y1), gr * .5, k); this.pret(I, P(j, y), P(i, y1), gr * .5, k); this.pret(I, P(i, y1), P(j, y1), gr * .5, k); } y = y1; }
  },
  maszt(C, x, z, t, k) {
    const q = t === 9 ? this.znajdz(x, z) : null, I = partia('metal', x, z); if (t !== 9) { this.wieza(C, x, z, k, I); return; }
    const T = q ? q.T : this.typ(110, 3), R = new Rama(x, LG, z, q ? q.k : k), KOL = 0x7f888b, ws = T.h * .58, sz = y => y < ws ? lerp(T.b, T.b * .36, y / ws) : lerp(T.b * .36, T.b * .2, (y - ws) / (T.h - ws)); this.trzon(R, I, T.h, sz, () => KOL, .085 * T.m); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) R.pudlo('mur', 0x9a968c, a * T.b, -.3, b * T.b, .7, .62, .7, {});
    for (const [s, y] of T.A) {
      const zn = Math.sign(s), w = sz(y), g = y + 1.5 * T.m, wg = sz(g), K = R.p(0, y, s); for (const e of [-1, 1]) { this.pret(I, R.p(e * w, y, zn * w), K, .06 * T.m, KOL); this.pret(I, R.p(e * wg, g, zn * wg), K, .05 * T.m, KOL); } for (const f of [.35, .68]) { const u = lerp(w, Math.abs(s), f) * zn, yg = lerp(g, y, f), wf = lerp(w, 0, f); this.pret(I, R.p(-wf, y, u), R.p(wf, y, u), .035, KOL); this.pret(I, R.p(0, y, u), R.p(0, yg, u), .035, KOL); }
      /* łańcuch izolatorów: brązowe talerzyki */
      for (let i = 0; i < 5; i++) R.walec('mur', 0x5a4238, 0, y - T.iz * (.2 + i * .17), s, .13, .09, T.iz * .07, 6); this.pret(I, R.p(0, y - T.iz, s), K, .022, 0x6c7275);
    }
    /* żółta tablica „nie dotykać” i kolczasta obręcz */
    { const w = sz(2.6) + .04; R.pudlo('mur', 0xe9c21c, w, 2.5, 0, .03, .42, .32, {}); R.pudlo('mur', 0x1d1f21, w + .005, 2.62, 0, .03, .14, .12, {}); const w3 = sz(3.4) + .3; for (const a of [-1, 1]) { this.pret(I, R.p(a * w3, 3.4, -w3), R.p(a * w3, 3.4, w3), .03, 0x5b6265); this.pret(I, R.p(-w3, 3.4, a * w3), R.p(w3, 3.4, a * w3), .03, 0x5b6265); } }
    LSprzeszkoda(C, { x, z, r: T.b + .2, h: 20, tw: 1, kol: 0x8b9498 });
  },
  /* wieża łączności: u góry biało-czerwona, z antenami i czerwoną lampą */
  wieza(C, x, z, k, I) {
    const h = 38, R = new Rama(x, LG, z, k), sz = y => lerp(1.75, .42, Math.min(1, y / 31)); this.trzon(R, I, h, sz, y => y < 24 ? 0x858e91 : Math.floor((y - 24) / 2.9) & 1 ? 0xe8e8e4 : 0xb3261e, .085);
    for (const [y, r] of [[27.5, 1.25], [33.5, 1.15]]) { R.pudlo('metal', 0x6f777a, 0, y, 0, r * 1.7, .08, r * 1.7, {}); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .4, q = new Rama(...R.p(Math.cos(a) * (r + .25), y + .2, Math.sin(a) * (r + .25)), R.k + a); q.pudlo('mur', 0xd9dcda, 0, 0, 0, .16, 2.1, .34, {}); q.walec('metal', 0x6f777a, -.16, -.25, 0, .04, .04, 2.6, 6); } }
    for (const [y, a, r] of [[19, .6, .62], [21.6, 2.9, .5], [24.6, 4.4, .42]]) { const w = sz(y) + .3, q = new Rama(...R.p(Math.cos(a) * w, y, Math.sin(a) * w), R.k + a), g = new THREE.CylinderGeometry(r, r * .82, .3, 16); g.rotateZ(-Math.PI / 2); partia('mur', x, z).siatka(g, new THREE.Matrix4().makeRotationY(-q.k).setPosition(q.x, q.y, q.z), 0xe4e6e3); }
    R.walec('metal', 0x858e91, 0, h, 0, .05, .03, 3.2, 6); R.pudlo('mur', 0xc7c3b8, 2.9, 0, 0, 1.7, 2.3, 2.4, { kolGory: 0x8b8f90 }); R.pudlo('mur', 0xd8201a, 0, h + 3.2, 0, .16, .2, .16, {}); LSprzeszkoda(C, { x, z, r: 2, h: 20, tw: 1, kol: 0x8b9498 });
  },
  stoi(q) { return !LRpusto(q.x, q.z, 'mebel') && !LSnaRampie(q.x, q.z, .1, -3.4, 3.4); },
  /* przewody w jednej komórce: cienkie linie, zawsze tak samo wyraźne, zwisają jak łańcuch i nie powtarzają pagórków pod sobą */
  przesla(C) {
    const K = this.kom && this.kom.get(Math.floor(C.X / LK) + '|' + Math.floor(C.Z / LK)); if (!K || !K.p.length) return; const p = [], n = 18;
    for (const [a, b] of K.p) {
      if (!this.stoi(a) || !this.stoi(b)) continue; const T = a.T, l = Math.hypot(b.x - a.x, b.z - a.z), f = Math.min(8.5, l * l * 8e-5 + .25);
      for (const [s, y, w] of [...T.A.map(q => [q[0], q[1] - T.iz, 1]), [0, T.h, .62]]) { let o = null; const ax = a.x - Math.sin(a.k) * s, az = a.z + Math.cos(a.k) * s, bx = b.x - Math.sin(b.k) * s, bz = b.z + Math.cos(b.k) * s, ha = WYS.m(ax, az), hb = WYS.m(bx, bz); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(ax, bx, t), z = lerp(az, bz, t), q = [x, LG + y + lerp(ha, hb, t) - 4 * f * w * t * (1 - t) - WYS.m(x, z), z]; if (o) p.push(...o, ...q); o = q; } }
    }
    if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = C.przew = new THREE.LineSegments(g, this.mat || (this.mat = new THREE.LineBasicMaterial({ color: 0x33383b }))); m.matrixAutoUpdate = false; m.frustumCulled = false; C.G.add(m);
  }
};
