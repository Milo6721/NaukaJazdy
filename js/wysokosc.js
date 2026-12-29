/* ============================================================
   WZNIESIENIA — prawdziwe wysokości terenu w Łodzi.
   Cała gra liczy tak, jakby ziemia była płaska, a karta graficzna
   podnosi każdy wierzchołek o wysokość terenu w tym miejscu
   (względem auta). Dzięki temu jezdnie, domy, auta, ludzie i cienie
   zawsze leżą dokładnie na tej samej górce.
   Teren to siatka co 25 m, w każdym oczku dwa płaskie trójkąty.
   Dane: Terrain Tiles (SRTM, EU-DEM).
   ============================================================ */
'use strict';
const WYS = {
  wl: false, st: 25, x0: 0, z0: 0, w: 0, h: 0, H: null, gx: 0, gz: 0, tu: 0,
  /* poprawki terenu: funkcje (x, z, wysokość) → wysokość dla miejsc, w których dane z satelity widzą korony drzew zamiast ziemi */
  rowne: [],
  u: { uWys: { value: null }, uWysP: { value: new THREE.Vector4(0, 0, .04, 0) }, uWysN: { value: new THREE.Vector2(2, 2) }, uWysH: { value: 0 } },
  /* mapa co 50 m zagęszczona do 25 m gładką krzywą, żeby nie było kantów */
  wczytaj(D) {
    if (this.H) return; const c = new Czytnik(D.d), w = D.w, h = D.h, a = new Float32Array(w * h); for (let j = 0; j < h; j++) { let v = j ? a[(j - 1) * w] * 10 : 0; v = Math.round(v); for (let i = 0; i < w; i++) { v += c.z(); a[j * w + i] = v / 10; } }
    const W = (w - 1) * 2 + 1, Hh = (h - 1) * 2 + 1, P = new Float32Array(W * h), o = new Float32Array(W * Hh), q = (t, i, n, s, b) => t[b + Math.max(0, Math.min(n - 1, i)) * s], sr = (t, i, n, s, b) => (q(t, i - 1, n, s, b) + 4 * q(t, i, n, s, b) + q(t, i + 1, n, s, b)) / 6, po = (t, i, n, s, b) => (q(t, i - 1, n, s, b) + 23 * q(t, i, n, s, b) + 23 * q(t, i + 1, n, s, b) + q(t, i + 2, n, s, b)) / 48;
    for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) P[j * W + i] = i & 1 ? po(a, i >> 1, w, 1, j * w) : sr(a, i >> 1, w, 1, j * w); for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) o[j * W + i] = j & 1 ? po(P, j >> 1, h, W, i) : sr(P, j >> 1, h, W, i);
    for (const f of this.rowne) for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) o[j * W + i] = f(D.x0 + i * D.st / 2, D.z0 + j * D.st / 2, o[j * W + i]);
    Object.assign(this, { x0: D.x0, z0: D.z0, st: D.st / 2, w: W, h: Hh, H: o }); const d = new Uint8Array(W * Hh * 4); let mn = 1e9; for (const v of o) if (v < mn) mn = v; this.min = mn = Math.floor(mn); for (let i = 0; i < o.length; i++) { const v = Math.round((o[i] - mn) * 200); d[i * 4] = v >> 8; d[i * 4 + 1] = v & 255; d[i * 4 + 3] = 255; o[i] = mn + v / 200; }
    const t = new THREE.DataTexture(d, W, Hh, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.u.uWys.value = t; this.u.uWysN.value.set(W, Hh);
  },
  wlacz(tak) { this.wl = tak && !!this.H; this.u.uWysP.value.set(this.x0, this.z0, 1 / this.st, this.wl ? 1 : 0); this.gx = this.gz = 0; },
  /* wysokość nad poziomem morza; ten sam wzór co w karcie graficznej */
  w_(i, j) { i = i < 0 ? 0 : i >= this.w ? this.w - 1 : i; j = j < 0 ? 0 : j >= this.h ? this.h - 1 : j; return this.H[j * this.w + i]; },
  m(x, z) { if (!this.H) return 0; const a = (x - this.x0) / this.st, b = (z - this.z0) / this.st, i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, A = this.w_(i, j), D = this.w_(i + 1, j + 1); if (f > g) { const B = this.w_(i + 1, j); return A + (B - A) * f + (D - B) * g; } const C = this.w_(i, j + 1); return A + (C - A) * g + (D - C) * f; },
  /* różnica wysokości między punktem a miejscem, w którym jest auto */
  d(x, z) { return this.wl ? this.m(x, z) - this.tu : 0; },
  /* nachylenie w kierunku k: metry w górę na metr drogi */
  nach(x, z, k) { if (!this.wl) return 0; const c = Math.cos(k) * 1.3, s = Math.sin(k) * 1.3; return (this.m(x + c, z + s) - this.m(x - c, z - s)) / 2.6; },
  ustaw(x, z) { if (this.wl) { this.tu = this.m(x, z); this.u.uWysH.value = this.tu - this.min; } },
  /* dzieli trójkąt na kawałki leżące w jednym oczku i jednej połówce; oddaje wielokąty [x, z, x, z...] */
  potnij(t, daj) {
    const S = 25, tnij = (p, a, b, c) => { /* część, gdzie a*x + b*z >= c */ const o = []; for (let i = 0, n = p.length; i < n; i += 2) { const x = p[i], z = p[i + 1], X = p[(i + 2) % n], Z = p[(i + 3) % n], d = a * x + b * z - c, D = a * X + b * Z - c; if (d >= 0) o.push(x, z); if (d > 0 !== D > 0 && d !== 0 && D !== 0) { const f = d / (d - D); o.push(x + (X - x) * f, z + (Z - z) * f); } } return o; };
    const x0 = Math.floor(Math.min(t[0], t[2], t[4]) / S + 1e-7), x1 = Math.ceil(Math.max(t[0], t[2], t[4]) / S - 1e-7), z0 = Math.floor(Math.min(t[1], t[3], t[5]) / S + 1e-7), z1 = Math.ceil(Math.max(t[1], t[3], t[5]) / S - 1e-7);
    for (let i = x0; i < x1; i++) { let p = t; if (x1 - x0 > 1) { p = tnij(p, 1, 0, i * S); p = tnij(p, -1, 0, -(i + 1) * S); } if (p.length < 6) continue; for (let j = z0; j < z1; j++) { let q = p; if (z1 - z0 > 1) { q = tnij(q, 0, 1, j * S); q = tnij(q, 0, -1, -(j + 1) * S); } if (q.length < 6) continue; const c = (i - j) * S; let a = 0, b = 0; for (let k = 0; k < q.length; k += 2) { const d = q[k] - q[k + 1] - c; if (d > 1e-4) a = 1; else if (d < -1e-4) b = 1; } if (a && b) { const u = tnij(q, 1, -1, c), v = tnij(q, -1, 1, -c); if (u.length > 4) daj(u); if (v.length > 4) daj(v); } else daj(q); } }
  }
};
const WYS_GLSL = `
uniform sampler2D uWys; uniform vec4 uWysP; uniform vec2 uWysN; uniform float uWysH;
float wysT(vec2 i){ vec4 t = texture2D(uWys, (clamp(i, vec2(0.), uWysN - 1.) + .5) / uWysN); return (t.r * 65280. + t.g * 255.) * .005; }
float wysD(vec2 p){ if (uWysP.w < .5) return 0.; vec2 q = (p - uWysP.xy) * uWysP.z, i = floor(q), f = q - i; float a = wysT(i), d = wysT(i + 1.); if (f.x > f.y) { float b = wysT(i + vec2(1., 0.)); return a + (b - a) * f.x + (d - b) * f.y - uWysH; } float c = wysT(i + vec2(0., 1.)); return a + (c - a) * f.y + (d - c) * f.x - uWysH; }
`;
/* podpięcie do wszystkich zwykłych materiałów naraz */
{
  const C = THREE.ShaderChunk, st = THREE.UniformsUtils.clone; C.clipping_planes_pars_vertex += '\n#ifndef BEZ_WYS\n' + WYS_GLSL + '\n#endif\n';
  C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `#ifndef BEZ_WYS
  float wysO = 0.; if (uWysP.w > .5) { wysO = wysD((modelMatrix * mvPosition).xz); mvPosition.xyz += vec3(modelMatrix[0].y / max(1e-9, dot(modelMatrix[0].xyz, modelMatrix[0].xyz)), modelMatrix[1].y / max(1e-9, dot(modelMatrix[1].xyz, modelMatrix[1].xyz)), modelMatrix[2].y / max(1e-9, dot(modelMatrix[2].xyz, modelMatrix[2].xyz))) * wysO; }
#endif
mvPosition = modelViewMatrix * mvPosition;`);
  C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifndef BEZ_WYS\n worldPosition.y += wysO;\n#endif');
  THREE.UniformsUtils.clone = u => Object.assign(st(u), WYS.u);
  const S = THREE.ShaderLib.sprite; S.vertexShader = S.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, wysD( modelMatrix[3].xz ) / max( 1e-6, length( modelMatrix[1].xyz ) ), 0.0, 1.0 );');
}
