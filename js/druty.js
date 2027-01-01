/* ============================================================
   DRUTY — przewody między słupami energetycznymi. Każde przęsło
   ma własną siatkę: gdy słup pada, druty z obu jego stron
   zrywają się z izolatorów, spadają i leżą luźno na ziemi.
   ============================================================ */
'use strict';
const druty = {
  lec: [], zerwane: new Set(), klucz: (x, z) => Math.round(x * 5) + '|' + Math.round(z * 5),
  /* A i B: słupy; l: przewody [odległość w bok, wysokość]; f: zwis */
  dodaj(C, A, B, l, f) { (C.druty || (C.druty = [])).push({ A, B, l, f }); },
  zbuduj(C) { for (const D of C.druty || []) { const n = 12; D.n = n; D.C = C; const g = new THREE.BufferGeometry(), v = D.l.length * n * 12, I = [], K = new Float32Array(v * 3), a = rgb(0x45494d), b = rgb(0x2a2d30); for (let i = 0; i < v; i += 4) { K.set(i % 12 ? b : a, i * 3); K.set(i % 12 ? b : a, i * 3 + 3); K.set(i % 12 ? b : a, i * 3 + 6); K.set(i % 12 ? b : a, i * 3 + 9); I.push(i, i + 1, i + 2, i, i + 2, i + 3); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(v * 3).fill(0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(I); for (let i = 0; i < v; i++) g.attributes.normal.setXYZ(i, 0, i % 12 < 8 ? .3 : 1, .95); const m = D.m = new THREE.Mesh(g, MAT.metal); m.userData.drut = D; m.castShadow = true; m.matrixAutoUpdate = false; C.G.add(m); /* ta sama trasa jako cienka linia: z daleka drut się nie rwie */ const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(D.l.length * n * 6), 3)); D.lin = new THREE.LineSegments(gl, this.mL || (this.mL = new THREE.LineBasicMaterial({ color: 0x33373a }))); D.lin.frustumCulled = false; D.lin.matrixAutoUpdate = false; C.G.add(D.lin); this.uloz(D, this.zerwane.has(this.klucz(...D.A)) || this.zerwane.has(this.klucz(...D.B)) ? 1e3 : 0); } },
  /* punkt przewodu i w części t swojej długości, po tylu sekundach od zerwania */
  punkt(D, i, t, T) {
    const [s, y] = D.l[i], { A, B, f } = D, L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L; let x = lerp(A[0], B[0], t) + nx * s, z = lerp(A[1], B[1], t) + nz * s, h = LG + y - 4 * f * t * (1 - t); if (!T) return [x, h, z];
    /* koniec przy przewróconym słupie zrywa się pierwszy; na ziemi drut układa się w luźne fale */
    const od = D.kon ? 1 - t : t, tt = Math.max(0, T - od * .55 - i * .05), u = Math.min(1, tt / 1.35), fala = Math.sin(t * 17 + i * 2.3) * .5 + Math.sin(t * 41 + i * 5.1) * .16, sk = u * (i - (D.l.length - 1) / 2) * .34 + u * fala; x += nx * sk; z += nz * sk; const gr = burzenie.ziemia(x, z) + .02 + (i % 3) * .006; h -= 4.9 * tt * tt; if (h < gr) { const od2 = tt - Math.sqrt(Math.max(0, (LG + y - 4 * f * t * (1 - t) - gr) / 4.9)); h = gr + (od2 < .5 ? Math.abs(Math.sin(od2 * TAU)) * .12 * (1 - od2 * 2) : 0); } return [x, h, z];
  },
  uloz(D, T) {
    const P = D.m.geometry.attributes.position, a = P.array, e = .011, n = D.n, L = Math.hypot(D.B[0] - D.A[0], D.B[1] - D.A[1]), nx = -(D.B[1] - D.A[1]) / L * e, nz = (D.B[0] - D.A[0]) / L * e; let j = 0, e2 = 0; const LN = D.lin.geometry.attributes.position, B = LN.array, w = (x, y, z) => { a[j++] = x; a[j++] = y; a[j++] = z; };
    for (let i = 0; i < D.l.length; i++) { let u = this.punkt(D, i, 0, T); for (let k = 1; k <= n; k++) { const v = this.punkt(D, i, k / n, T); B[e2++] = u[0]; B[e2++] = u[1]; B[e2++] = u[2]; B[e2++] = v[0]; B[e2++] = v[1]; B[e2++] = v[2]; w(u[0], u[1] - e, u[2]); w(v[0], v[1] - e, v[2]); w(v[0], v[1] + e, v[2]); w(u[0], u[1] + e, u[2]); w(v[0], v[1] - e, v[2]); w(u[0], u[1] - e, u[2]); w(u[0], u[1] + e, u[2]); w(v[0], v[1] + e, v[2]); w(u[0] - nx, u[1], u[2] - nz); w(v[0] - nx, v[1], v[2] - nz); w(v[0] + nx, v[1], v[2] + nz); w(u[0] + nx, u[1], u[2] + nz); u = v; } }
    P.needsUpdate = LN.needsUpdate = true; D.m.geometry.computeBoundingSphere();
  },
  /* przewrócony słup w punkcie x, z */
  zerwij(x, z) {
    const k = this.klucz(x, z); if (this.zerwane.has(k)) return; this.zerwane.add(k); let ile = 0;
    for (const C of lodz.kom.values()) for (const D of C.druty || []) { const a = this.klucz(...D.A) === k, b = this.klucz(...D.B) === k; if (!a && !b || D.T || !D.m) continue; D.T = .001; D.kon = b; this.lec.push(D); ile++; }
    if (ile) { dzwiek.stuk(.5); iskry(x, 8.4, z, 0, 0, 18); } burzenie.cofki.push(() => { this.zerwane.delete(k); for (const C of lodz.kom.values()) for (const D of C.druty || []) if (D.T && D.m && !this.zerwane.has(this.klucz(...D.A)) && !this.zerwane.has(this.klucz(...D.B))) { D.T = 0; this.uloz(D, 0); } this.lec = this.lec.filter(D => D.T); });
  },
  klatka(dt) { for (let i = this.lec.length - 1; i >= 0; i--) { const D = this.lec[i]; if (!D.m.parent) { this.lec.splice(i, 1); continue; } D.T += dt; this.uloz(D, D.T); if (D.T > 4) this.lec.splice(i, 1); } }
};

/* ============================================================
   GRUPY — rzeczy złożone z wielu części: wieża na placu zabaw,
   huśtawki, wiata z panelami. Każda pamięta, które wierzchołki
   są jej, więc przewraca się cała, razem z daszkiem i linami.
   ============================================================ */
const grupy = {
  lec: [], teraz: null,
  /* zapamiętuje, co narysowała funkcja f */
  nagraj(C, G, f) { const przed = new Map(); for (const [k, p] of partie) przed.set(k, p.p.length / 3); f(); G.cz = []; for (const [k, p] of partie) { const a = przed.get(k) || 0, b = p.p.length / 3; if (b > a) G.cz.push({ p, a, b }); } G.C = C; (C.grupy || (C.grupy = [])).push(G); },
  zbuduj(C) { for (const G of C.grupy || []) { for (const c of G.cz) { c.m = c.p.mesh; c.p = null; } G.cz = G.cz.filter(c => c.m); if (G.konce) { G.h = G.konce.map(k => (druty.zerwane.has(k) ? 0 : 1)); if (G.h[0] + G.h[1] < 2) this.przeslo(G, true); } } },
  wszystkie: function* () { for (const C of lodz.kom.values()) if (C.gotowa) for (const G of C.grupy || []) yield G; },
  /* cel: funkcja, która dla punktu (x, y, z) podaje, gdzie ma wylądować */
  spadnij(G, cel, odRazu) {
    const l = []; for (const c of G.cz) { const P = c.m.geometry.attributes.position, idx = []; for (let i = c.a; i < c.b; i++) idx.push(i); if (!G.zapis) burzenie.zapisz(c.m, idx); const A = new Float32Array(idx.length * 3), B = new Float32Array(idx.length * 3); idx.forEach((i, j) => { A.set([P.getX(i), P.getY(i), P.getZ(i)], j * 3); B.set(cel(P.getX(i), P.getY(i), P.getZ(i), c.orig ? c.orig[j] : P.getY(i)), j * 3); }); if (!c.orig) { c.orig = new Float32Array(idx.length); idx.forEach((i, j) => { c.orig[j] = A[j * 3 + 1]; }); } l.push({ m: c.m, a: c.a, A, B }); }
    if (!G.zapis) { G.zapis = true; burzenie.cofki.push(() => { G.zapis = false; this.lec = this.lec.filter(e => e.G !== G); if (G.konce) G.h = [1, 1]; }); } this.lec = this.lec.filter(e => e.G !== G); const e = { G, l, t: odRazu ? 9 : 0 }; this.lec.push(e); if (odRazu) this.klatka(0);
  },
  klatka(dt) {
    for (let n = this.lec.length - 1; n >= 0; n--) { const e = this.lec[n]; e.t += dt; const u = Math.min(1, e.t / .62), q = u * u; if (!e.G.C.G.parent && e.t < 9) { this.lec.splice(n, 1); continue; } for (const c of e.l) { const P = c.m.geometry.attributes.position; for (let i = 0, j = c.a; i < c.A.length; i += 3, j++) P.setXYZ(j, lerp(c.A[i], c.B[i], u), lerp(c.A[i + 1], c.B[i + 1], q), lerp(c.A[i + 2], c.B[i + 2], u)); burzenie.odswiez(c.m); } if (u >= 1) this.lec.splice(n, 1); }
  },
  /* cała rzecz runie; H to kierunek i prędkość uderzenia */
  zwal(G, H) {
    if (G.padla) return; G.padla = true; burzenie.cofki.push(() => { G.padla = false; }); for (const p of G.l) burzenie.usunZDrogi(p); const gr = burzenie.ziemia(G.x, G.z), sz = (x, y, z, n) => { const a = Math.sin(x * 12.99 + y * 37.7 + z * 78.23 + n) * 43758.5453; return (a - Math.floor(a) - .5) * 2; };
    this.spadnij(G, (x, y, z) => { const h = Math.max(0, y - gr); return h < .06 ? [x, y, z] : [G.x + (x - G.x) * 1.12 + H.dx * h * .3 + sz(x, y, z, 1) * .07, gr + .03 + h * .05 + (sz(x, y, z, 2) + 1) * .02, G.z + (z - G.z) * 1.12 + H.dz * h * .3 + sz(x, y, z, 3) * .07]; });
    for (const p of G.miekkie ? [] : G.l) deski(p.x < 5e4 ? p.x : p.x - 1e5, p.z, H.dx * 4, H.dz * 4, false); dzwiek.stuk(G.miekkie ? .3 : .8);
    if (G.id) for (const p of this.wszystkie()) if (p.na === G.id) this.zwal(p, H);
    /* przęsła dachu oparte na tym słupie opadają jednym końcem na ziemię */
    if (G.slup) { druty.zerwane.add(G.slup); burzenie.cofki.push(() => druty.zerwane.delete(G.slup)); for (const p of this.wszystkie()) if (p.konce && p.konce.includes(G.slup)) { p.h[p.konce.indexOf(G.slup)] = 0; this.przeslo(p); } }
  },
  przeslo(G, odRazu) { const gr = burzenie.ziemia(G.x, G.z), c = Math.cos(G.k), s = Math.sin(G.k), [a, b] = G.h; this.spadnij(G, (x, y, z, y0) => { const u = kl((-(x - G.x) * s + (z - G.z) * c) / G.D + .5, 0, 1), h = lerp(a, b, u); return [x, gr + .05 + Math.max(0, y0 - gr) * (.03 + .97 * h), z]; }, odRazu); },
  /* to, co rosło albo wisiało na ściętym drzewie czy krzaku, spada razem z nim */
  zDrzewa(x, z, dx, dz) { for (const G of this.wszystkie()) if (G.drz && Math.hypot(G.drz[0] - x, G.drz[1] - z) < .6) this.zwal(G, { dx, dz }); }
};
