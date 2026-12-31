/* ============================================================
   POLNE DROGI I GOŁA ZIEMIA — dwie wyjeżdżone koleiny z trawą
   pośrodku zamiast gładkiego pasa, a na wsi suche place między
   domami to ubita ziemia ze żwirem, z poszarpanym brzegiem.
   ============================================================ */
'use strict';
/* szum, który powtarza się co P oczek, więc kafelki pasują do siebie bez szwu */
function LPszum(x, y, P, Q, n) { const h = (a, b) => { a = (a % P + P) % P; b = (b % Q + Q) % Q; const v = Math.sin(a * 12.9898 + b * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g); }
/* obraz z pikseli: przezroczyste miejsca zachowują kolor ziemi, więc z daleka nie ma ciemnej obwódki */
function LPobraz(w, h, f) { const d = new Uint8Array(w * h * 4); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const p = f(i, j); for (let c = 0; c < 4; c++) d[k + c] = kl(p[c], 0, 255); } const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
function LPmaty() {
  if (MAT.polna) return; const gl = (a, b, v) => { v = kl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, po = { vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  /* pół drogi: od trawy na zewnątrz, przez koleinę, do trawiastego środka; 128 × 1024 = 1,85 × 9 m */
  const W = 128, H = 1024, ka = Array.from({ length: 260 }, (_, i) => { const r = n => { const v = Math.sin(i * 91.7 + n * 47.3) * 43758.5453; return v - Math.floor(v); }; return [r(1) * W, r(2) * H, 1 + r(3) * r(3) * 3.4, 120 + r(4) * 110]; }), km = new Float32Array(W * H);
  for (const [x, y, r, v] of ka) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j * .72) < r) { const X = Math.round(x) + i; if (X >= 0 && X < W) km[((Math.round(y) + j + H) % H) * W + X] = v * (j > 0 ? .78 : 1); }
  const T = LPobraz(W, H, (i, j) => {
    const u = i / W, y = j / H, s = LPszum(1, y * 14, 99, 14, 1), s2 = LPszum(u * 9, y * 44, 99, 44, 2), s3 = LPszum(u * 34, y * 170, 999, 170, 3), s4 = LPszum(u * 5, y * 9, 99, 9, 4), d = u * 1.85 - .5 + (s - .5) * .3 + (s2 - .5) * .24;
    /* koleina ma środek ok. 0,6 m od brzegu; dalej coraz więcej trawy */
    const kol = 1 - gl(.2, .5, Math.abs(d - .6)), brz = gl(-.34, .3, d), sr = gl(.85, 1.15, d); let a = kol * .97 + (1 - kol) * (d < .6 ? brz * .55 : lerp(.55, .2, sr)); a *= .82 + .36 * s3; if (s2 > .66 && kol < .7) a *= .35;
    const mokro = kol * gl(.56, .78, s4) * .34, v = (.8 + .26 * s2 + .2 * (s3 - .5)) * (1 - mokro) * (1 - .1 * kol * (1 - gl(0, .16, Math.abs(d - .6)))), k = km[j * W + i]; let c = [163 * v, 142 * v, 111 * v]; if (d > .95 || d < .25) c = c.map((q, n) => lerp(q, [118, 112, 68][n] * v, .62)); if (k && a > .5) c = c.map((q, n) => lerp(q, k * [.86, .83, .78][n], .7));
    return [...c, (i < 2 ? 0 : a) * 255];
  });
  MAT.polna = zeSniegiem(new THREE.MeshLambertMaterial({ ...po, map: T })); MAT.polna.name = 'polna';
  /* ubita ziemia ze żwirem, kafel 4 × 4 m */
  const N = 512, kam = new Float32Array(N * N); for (let q = 0; q < 1500; q++) { const r = n => { const v = Math.sin(q * 71.3 + n * 31.9) * 43758.5453; return v - Math.floor(v); }, x = r(1) * N | 0, y = r(2) * N | 0, R = .9 + r(3) ** 3 * 3.2, v = 104 + r(4) * 116; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j) < R) kam[((y + j + N) % N) * N + (x + i + N) % N] = v * (j > R * .3 ? .74 : 1); }
  const Z = LPobraz(N, N, (i, j) => { const x = i / N, y = j / N, a = LPszum(x * 6, y * 6, 6, 6, 5), b = LPszum(x * 40, y * 40, 40, 40, 6), c = LPszum(x * 170, y * 170, 170, 170, 7), v = .78 + .18 * a + .16 * b + .22 * (c - .5), k = kam[j * N + i]; return k ? [k * .84, k * .8, k * .74, 255] : [150 * v, 132 * v, 104 * v, 255]; });
  MAT.klepisko = LPmiekki('klepisko', Z);
}
/* trawa pod koleinami ma kolor pola, przez które idzie droga */
function LPtlo(C, q, kolory) { const o = q[0]; let m = 0, i = 0; for (let k = 0; k < o.length; k++) { const b = o[(k + 1) % o.length], l = Math.hypot(b[0] - o[k][0], b[1] - o[k][1]); if (l > m) { m = l; i = k; } } const a = o[i], b = o[(i + 1) % o.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / m * 1.6, nz = -(b[0] - a[0]) / m * 1.6; for (const s of [1, -1]) for (const [t, f] of kolory) for (const p of t) if (LSwPolu(p, x + nx * s, z + nz * s)) return typeof f === 'function' ? f(p) : f; return L_KOL.polna; }
/* materiał bez ostrej krawędzi: przezroczystość z wierzchołków, a brzeg rozmywa się nierówno; w środku ziemi zostają wyspy trawy */
function LPmiekki(nazwa, mapa) {
  const m = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, map: mapa })), st = m.onBeforeCompile; m.name = nazwa;
  m.onBeforeCompile = s => { st(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ float nk = (szum(vWp.xz * .5) - .5) * .6 + (szum(vWp.xz * 2.1) - .5) * .34 + (szum(vWp.xz * 9.) - .5) * .16; diffuseColor.a = ${nazwa === 'klepisko' ? '.9' : '1.'} * smoothstep(.3, .75, diffuseColor.a + nk)${nazwa === 'klepisko' ? ' * (1. - .8 * smoothstep(.55, .85, szum(vWp.xz * .16 + 7.) * .72 + szum(vWp.xz * 1.1) * .34))' : ''}; diffuseColor.rgb *= .84 + .3 * szum(vWp.xz * .21 + 3.); }`); }; m.customProgramCacheKey = () => nazwa; return m;
}
/* koleiny: każdy dłuższy brzeg polnej drogi dostaje swoją połowę, od trawy do środka */
function LPkoleiny(C, pola) {
  if (!pola.length) return; LPmaty(); const P = [], U = [], K = [], I = [], X = C.X, Z = C.Z, nis = zapis.ust.jakosc === 'niska', skr = (a, b) => (Math.abs(a[0] - X) < .06 && Math.abs(b[0] - X) < .06) || (Math.abs(a[0] - X - LK) < .06 && Math.abs(b[0] - X - LK) < .06) || (Math.abs(a[1] - Z) < .06 && Math.abs(b[1] - Z) < .06) || (Math.abs(a[1] - Z - LK) < .06 && Math.abs(b[1] - Z - LK) < .06), G = nis ? null : partia('ziele', X, Z), h = (x, z, n) => { const v = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
  if (G) LRmaty(); const gU = LR_KAF(4, .01, .004), gV = LR_KAF(4, .99, .996);
  const kepa = (x, z, w) => { if (h(x, z, 9) < .3 || LRpusto(x, z, 'mebel')) return; const k0 = h(x, z, 4) * Math.PI, H = w * (.5 + h(x, z, 6)); for (const k of [k0, k0 + 1.5]) { const c = Math.cos(k) * .34, f = Math.sin(k) * .34; G.czworokat([x - c, LG - .02, z - f], [x + c, LG - .02, z + f], [x + c, LG + H, z + f], [x - c, LG + H, z - f], odcien(0xbcc4a4, .8 + .24 * h(z, x, 8)), [gU[0], gU[1], gV[0], gU[1], gV[0], gV[1], gU[0], gV[1]], [0, 1, 0]); } };
  for (const pi of pola) pi.forEach((o0, nr) => {
    const o = o0.filter((q, i) => { const p = o0[(i + o0.length - 1) % o0.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > .05; }), n = o.length; if (n < 3) return; let pow = 0; for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; pow += a[0] * b[1] - b[0] * a[1]; }
    const zn = (pow > 0 ? 1 : -1) * (nr ? -1 : 1), kr = o.map((a, i) => { const b = o[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; });
    for (const e of kr) { e.nx = -e.tz * zn; e.nz = e.tx * zn; } /* w głąb drogi */
    const kon = i => { const e = kr[i], p = kr[(i + n - 1) % n], q = kr[(i + 1) % n]; return skr(e.a, e.b) || e.l < 3.7 && p.tx * q.tx + p.tz * q.tz < -.55 && (p.l > e.l || q.l > e.l); }, zly = kr.map((_, i) => kon(i));
    /* przesunięcie wierzchołka w głąb o jeden metr, ścięte na ostrych zakrętach */
    const wek = kr.map((e, i) => { const p = kr[(i + n - 1) % n]; if (zly[i]) return [p.nx, p.nz]; if (zly[(i + n - 1) % n]) return [e.nx, e.nz]; const x = p.nx + e.nx, z = p.nz + e.nz, c = Math.max(.6, (x * x + z * z) / 2); return [x / c, z / c]; }); let s = 0;
    for (let i = 0; i < n; i++) {
      const e = kr[i]; if (zly[i] || LRpusto((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2, 'koleiny')) { s = 0; continue; } const w0 = zly[(i + n - 1) % n] ? [e.nx, e.nz] : wek[i], w1 = zly[(i + 1) % n] ? [e.nx, e.nz] : wek[(i + 1) % n], m = Math.max(1, Math.ceil(e.l / 3)), k0 = P.length / 3;
      for (let j = 0; j <= m; j++) { const t = j / m, x = lerp(e.a[0], e.b[0], t), z = lerp(e.a[1], e.b[1], t), wx = lerp(w0[0], w1[0], t), wz = lerp(w0[1], w1[1], t), v = (s + e.l * t) / 9; for (const d of [-.5, 1.35]) { P.push(x + wx * d, LG + .022, z + wz * d); U.push(d < 0 ? 0 : 1, v); K.push(1, 1, 1); } if (j < m) { const q = k0 + j * 2; if (zn > 0) I.push(q, q + 1, q + 3, q, q + 3, q + 2); else I.push(q, q + 3, q + 1, q, q + 2, q + 3); } if (G && j < m) { const r = h(x, z, 1) * 3, y = h(z, x, 2); if (y < .55) kepa(x + e.tx * r - e.nx * (.15 + .5 * y), z + e.tz * r - e.nz * (.15 + .5 * y), .2); if (y > .4) kepa(x + e.tx * r + e.nx * (1.15 + .2 * y), z + e.tz * r + e.nz * (1.15 + .2 * y), .1); } }
      s += e.l;
    }
  });
  if (I.length) LPsiatka(C, P, U, K, 3, I, MAT.polna);
}
function LPsiatka(C, P, U, K, ile, I, mat) { const n = P.length / 3, g = new THREE.BufferGeometry(), N = new Int8Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 1] = 127; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, ile)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = mat === MAT.polna ? -1 : -2; C.G.add(m); return m; }
/* wieś: mało chodników i brak wysokich bloków; tam sucha ziemia nie jest wybrukowana */
function LPwies(C) { const pole = p => { let a = 0; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length]; a += A[0] * B[1] - A[1] * B[0]; } return Math.abs(a / 2); }; let ch = 0; for (const q of C.chod) ch += pole(q[0]); if (ch > 1500) return false; const c = new Czytnik(C.d.B || ''); while (c.jest) { c.n(); const h = c.n() / 4; c.n(); c.n(); c.n(); c.n(); const ile = c.n(); let p; for (let i = 0; i < ile; i++) { const w = c.p(c.n(), C.X, C.Z); if (!i) p = w; } if (h > 12.5 && pole(p) > 250) return false; } return true; }
/* miasto: resztki terenu przy ulicach i torach, z dala od domów, to trawniki, a nie bruk */
function LPzielence(C, pola) {
  const W = [], c = new Czytnik(C.d.B || ''); while (c.jest) { for (let i = 0; i < 6; i++) c.n(); const ile = c.n(); for (let i = 0; i < ile; i++) { const p = c.p(c.n(), C.X, C.Z); if (!i) p.forEach((a, j) => { const b = p[(j + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let m = 0; m < n; m++) W.push([lerp(a[0], b[0], m / n), lerp(a[1], b[1], m / n)]); }); } }
  const bruk = [], zie = []; for (const pi of pola) { const o = pi[0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const l = W.filter(([x, z]) => x > x0 - 6 && x < x1 + 6 && z > z0 - 6 && z < z1 + 6), przy = l.some(([x, z]) => LSwPolu(pi, x, z) || o.some((a, i) => { const b = o[(i + 1) % o.length], X = b[0] - a[0], Z = b[1] - a[1], t = kl(((x - a[0]) * X + (z - a[1]) * Z) / Math.max(1e-6, X * X + Z * Z), 0, 1); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t) < 6; })); (przy ? bruk : zie).push(pi); } return [bruk, zie];
}
/* place na wsi: siatka co 3,125 m, w każdym punkcie odległość od brzegu; zwraca te, które zostają kostką */
function LPklepiska(C, pola) {
  if (!pola.length) return [pola, []]; if (!LPwies(C)) return LPzielence(C, pola); const domy = [], cz = new Czytnik(C.d.B || ''); while (cz.jest) { for (let i = 0; i < 6; i++) cz.n(); const ile = cz.n(); for (let i = 0; i < ile; i++) { const p = cz.p(cz.n(), C.X, C.Z); if (!i) domy.push(p[0]); } } const S = 3.125, droga = LSpola(C.d.g || '', C.X, C.Z), kostka = [], ziemia = [], P = [], U = [], K = [], I = [];
  for (const pi of pola) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pi[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const i0 = Math.max(0, Math.floor((x0 - C.X) / S) - 1), i1 = Math.min(80, Math.ceil((x1 - C.X) / S) + 1), j0 = Math.max(0, Math.floor((z0 - C.Z) / S) - 1), j1 = Math.min(80, Math.ceil((z1 - C.Z) / S) + 1), w = i1 - i0 + 1, D = new Float32Array(w * (j1 - j0 + 1)), kr = []; for (const o of pi) for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], na = (u, v, k) => Math.abs(u[k] - v) < .06, C1 = [C.X, C.X + LK], C2 = [C.Z, C.Z + LK]; if (C1.some(v => na(a, v, 0) && na(b, v, 0)) || C2.some(v => na(a, v, 1) && na(b, v, 1))) continue; kr.push([a[0], a[1], b[0] - a[0], b[1] - a[1], 1 / Math.max(1e-6, (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)]); }
    let naj = -1e9; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = C.X + i * S, z = C.Z + j * S, wx = i === 0 ? x + .01 : i === 80 ? x - .01 : x, wz = j === 0 ? z + .01 : j === 80 ? z - .01 : z; let m = 1e9; for (const [ax, az, dx, dz, q] of kr) { const t = kl(((x - ax) * dx + (z - az) * dz) * q, 0, 1), u = x - ax - dx * t, v = z - az - dz * t, r = u * u + v * v; if (r < m) m = r; } m = Math.min(30, Math.sqrt(m)); if (!LSwPolu(pi, wx, wz)) m = -m; if (m > naj) naj = m; D[(j - j0) * w + i - i0] = m; }
    if (naj < 3.4 && !pi[0].some(([x, z]) => droga.some(d => d.some(o => o.some((a, i) => { const b = o[(i + 1) % o.length], X = b[0] - a[0], Z = b[1] - a[1], t = kl(((x - a[0]) * X + (z - a[1]) * Z) / Math.max(1e-6, X * X + Z * Z), 0, 1); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t) < .3; })))) && domy.some(([x, z]) => x > x0 - 22 && x < x1 + 22 && z > z0 - 22 && z < z1 + 22)) { kostka.push(pi); continue; } ziemia.push(pi); /* wąski podjazd zostaje z kostki */
    const nr = new Int32Array(D.length).fill(-1), wez = k => { if (nr[k] < 0) { const i = k % w + i0, j = Math.floor(k / w) + j0, x = C.X + i * S, z = C.Z + j * S, a = LRpusto(x, z, 'mebel') ? 0 : kl(.5 + D[k] / 5, 0, 1); nr[k] = P.length / 3; P.push(x, LG + .014, z); U.push(x / 4, z / 4); K.push(1, 1, 1, a); } return nr[k]; };
    for (let j = 0; j < j1 - j0; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; if (Math.max(D[k], D[k + 1], D[k + w], D[k + w + 1]) <= -2) continue; const a = wez(k), b = wez(k + 1), c = wez(k + w), d = wez(k + w + 1); I.push(a, d, b, a, c, d); }
  }
  if (I.length) { LPmaty(); LPsiatka(C, P, U, K, 4, I, MAT.klepisko); } return [kostka, ziemia];
}
