/* ============================================================
   NOC — latarnie i reflektory naprawdę oświetlają świat.
   Wokół auta powstaje mapa światła latarni (widok z góry), a karta
   graficzna dodaje to światło do każdej zwykłej powierzchni:
   jezdni, chodnika, ścian, drzew, aut i ludzi. Reflektory czterech
   najbliższych aut liczy wzorem: światła mijania z ostrą górną
   granicą i dłuższą prawą stroną. Na mokrej jezdni i chodniku ciągną się
   odbicia latarni, sygnalizatorów i lamp aut.
   ============================================================ */
'use strict';
const NOC_N = 256, NOC_K = 1.5, NOC_R = 4, NOC_O = 16;
const nocne = {
  x: 1e9, z: 1e9, ile: -1, T: null, D: null,
  u: { uLam: { value: null }, uLamP: { value: new THREE.Vector4(0, 0, 1 / (NOC_N * NOC_K), 0) }, uLamM: { value: new THREE.Vector4() }, uRef: { value: [] }, uRefM: { value: [] } },
  /* lista latarni w tym trybie jazdy: [x, z, wysokość lampy] */
  lampy() {
    const L = [], R = NOC_N * NOC_K / 2 + 25, x = this.sx, z = this.sz, daj = (a, b, h) => { if (Math.abs(a - x) < R && Math.abs(b - z) < R) L.push([a, b, h]); };
    if (gra.mod === lodz) { for (const C of lodz.kom.values()) if (C.gotowa && Math.abs(C.X + LK / 2 - x) < R + LK && Math.abs(C.Z + LK / 2 - z) < R + LK) for (const [a, , b, r] of C.swiatla) daj(a, b, r > 8 ? 8.4 : r > 6 ? 5.3 : r > 4.6 ? 4.2 : r > 3.5 ? 3.9 : 2.6); }
    else if (gra.mod === ulice) for (const q of ulice.U && ulice.U.lampy || []) daj(...q); else if (swiat.miasto && swiat.miasto.visible) for (const [a, h, b] of swiat.lampy) daj(a, b, h);
    return L;
  },
  zrob() { this.D = new Uint8Array(NOC_N * NOC_N * 4); const t = this.T = new THREE.DataTexture(this.D, NOC_N, NOC_N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.u.uLam.value = t; },
  mapa(L) {
    if (!this.D) this.zrob(); const N = NOC_N, D = this.D, F = this.F || (this.F = new Float32Array(N * N)), H = this.H || (this.H = new Float32Array(N * N)), M = this.Mx || (this.Mx = new Float32Array(N * N)); F.fill(0); H.fill(5); M.fill(0); const G = this.Gx || (this.Gx = new Uint8Array(N * N)); G.fill(0); const x0 = this.sx - N * NOC_K / 2, z0 = this.sz - N * NOC_K / 2;
    for (const [x, z, h] of L) { const R = h * 3.3 + 2, a = (x - x0) / NOC_K, b = (z - z0) / NOC_K, r = R / NOC_K; for (let j = Math.max(1, Math.ceil(b - r)); j < Math.min(N - 1, b + r); j++) for (let i = Math.max(1, Math.ceil(a - r)); i < Math.min(N - 1, a + r); i++) { const d2 = ((i + .5 - a) ** 2 + (j + .5 - b) ** 2) * NOC_K * NOC_K; if (d2 >= R * R) continue; const o = 1 - d2 / (R * R), v = o * o / (1 + d2 / (h * h * .8)), k = j * N + i; F[k] += v; if (v > M[k]) { M[k] = v; H[k] = h; } if (d2 < 9) G[k] = Math.max(G[k], 255 * (1 - Math.sqrt(d2) / 3)); } }
    for (let k = 0; k < N * N; k++) { D[k * 4] = Math.min(255, F[k] * 170); D[k * 4 + 1] = H[k] * 16; /* gdzie dokładnie wisi lampa: do odbić w lakierze i szybach */ D[k * 4 + 2] = G[k]; } this.T.needsUpdate = true; this.u.uLamP.value.x = x0; this.u.uLamP.value.y = z0;
  },
  /* wybiera najmocniejsze światła przed kamerą; te na granicy zasięgu same gasną, więc nic nie miga */
  odbij(cx, cz) {
    const O = LSNIENIE; O.uOdbN.value = 0; if (POGODA.uMokro.value < .1 || !aura.m || !aura.m.visible) return; const P = aura.m.geometry.attributes.position.array, K = aura.m.geometry.attributes.aKol.array, e = kamera.matrixWorld.elements, L = this.oL || (this.oL = []); L.length = 0;
    for (let i = 0; i < aura.n; i++) { const x = P[i * 3], z = P[i * 3 + 2], dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d > 130 || d < 1 || -(dx * e[8] + dz * e[10]) < -.2 * d) continue; const w = K[i * 4 + 3]; L.push([Math.min(1.6, w * .42) * (1 - d / 130), i]); }
    L.sort((a, b) => b[0] - a[0]); const n = Math.min(NOC_O, L.length), gr = L.length > NOC_O ? L[NOC_O][0] : 0; for (let j = 0; j < n; j++) { const [w, i] = L[j], x = P[i * 3], z = P[i * 3 + 2]; O.uOdb.value[j].set(x, P[i * 3 + 1] - WYS.d(x, z), z, Math.min(w, (w - gr) * 4)); O.uOdbK.value[j].set(K[i * 4], K[i * 4 + 1], K[i * 4 + 2]); } O.uOdbN.value = n;
  },
  /* auto świeci: dodaje reflektory do listy */
  swieci(R, q, moc, y, przod) { const c = Math.cos(q.k), s = Math.sin(q.k), p = przod === undefined ? (q.dl || 4.4) / 2 : przod; R.push([q.x + c * p, q.z + s * p, c, s, moc, y || 0]); },
  klatka(dt) {
    const on = pogoda.noc && gra.stan !== 'garaz' && gra.stan !== 'wyscig', P = this.u.uLamP.value; this.u.uLamM.value.w = gra.kamera === 'kabina' && !gracz.pieszo ? 1 : 0; if (MAT.poswiata) MAT.poswiata.visible = !on; if (!on) { P.w = 0; this.ile = -1; LSNIENIE.uOdbN.value = 0; return; }
    const g = gracz, cx = kamera.position.x, cz = kamera.position.z, M = this.u.uLamM.value; this.t = (this.t || 0) - dt; if (this.ile < 0 || this.t <= 0 || Math.hypot(cx - this.sx, cz - this.sz) > 45) { this.t = .7; const n = gra.mod === lodz ? [...lodz.kom.values()].reduce((s, C) => s + (C.gotowa ? C.swiatla.length : 0), 0) : gra.mod === ulice ? 1e6 + (ulice.U && ulice.U.lampy || []).length : 2e6 + (swiat.miasto && swiat.miasto.visible ? swiat.lampy.length : 0); if (n !== this.ile || Math.hypot(cx - this.sx, cz - this.sz) > 30) { this.ile = n; this.sx = Math.round(cx / NOC_K) * NOC_K; this.sz = Math.round(cz / NOC_K) * NOC_K; this.mapa(this.lampy()); } }
    P.w = gra.kamera === 'kabina' && !g.pieszo ? 2 : 1; M.x = POGODA.uMokro.value; M.y = kamera.position.y - WYS.d(cx, cz); M.z = POGODA.uSnieg.value;
    /* reflektory: moje auto i najbliższe z ruchu */
    const R = [], U = g.G && g.G.userData, A = this.A || (this.A = []); A.length = 0; if (U && U.refl && U.refl.visible && !g.heli && !g.pieszo) { this.swieci(R, g, 1.25, g.wys); if (U.snop) U.snop.visible = false; }
    for (const L of [ruch.auta, ruch.goscie]) for (const p of L || []) { const V = p.G && p.G.userData; if (!V || !V.snop || p.wrak || p.rower || p.heli || !p.G.visible || V.refl && !V.refl.visible) continue; const d = (p.x - cx) ** 2 + (p.z - cz) ** 2; if (d < 8100) A.push([d, p, V]); } A.sort((a, b) => a[0] - b[0]); for (const [, p, V] of A) { if (R.length >= NOC_R) break; this.swieci(R, p, p.swM === undefined ? .85 : p.swM * 1.25, p.wy || 0); V.snop.visible = false; }
    this.odbij(cx, cz);
    for (let i = 0; i < NOC_R; i++) { const q = R[i]; if (q) { this.u.uRef.value[i].set(q[0], q[1], q[2], q[3]); this.u.uRefM.value[i].set(q[4], q[5]); } else this.u.uRefM.value[i].set(0, 0); }
  }
};
for (let i = 0; i < NOC_R; i++) { nocne.u.uRef.value.push(new THREE.Vector4(0, 0, 1, 0)); nocne.u.uRefM.value.push(new THREE.Vector2()); }
nocne.zrob();
/* odbicia w mokrej nawierzchni: uOdb = miejsce i moc światła, uOdbK = jego kolor */
const LSNIENIE = { uOdb: { value: [] }, uOdbK: { value: [] }, uOdbN: { value: 0 } }; for (let i = 0; i < NOC_O; i++) { LSNIENIE.uOdb.value.push(new THREE.Vector4()); LSNIENIE.uOdbK.value.push(new THREE.Vector3()); }
const LSNIENIE_GLSL = `uniform vec4 uOdb[${NOC_O}]; uniform vec3 uOdbK[${NOC_O}]; uniform int uOdbN;
vec3 odbicia(vec3 P, vec3 K, float ziarno, float woda){ vec3 o = vec3(0.), V = normalize(K - P); for (int i = 0; i < ${NOC_O}; i++) { if (i >= uOdbN) break; vec3 L = uOdb[i].xyz - P; float d = length(L); L /= d; vec3 H = normalize(L + V); float f = pow(1. - max(0., dot(V, H)), 4.), s = max(0., H.y); o += uOdbK[i] * uOdb[i].w * (.05 + .95 * f) * (pow(s, 420.) * .5 + pow(s, 90.) * .1 + woda * pow(s, 6000.) * 4.) * ziarno; } return o; }
`;
{
  const C = THREE.ShaderChunk, st = THREE.UniformsUtils.clone, V = '\nvarying vec4 vLam; varying vec2 vLamN;\n';
  C.clipping_planes_pars_vertex += V; C.clipping_planes_pars_fragment += V + `uniform sampler2D uLam; uniform vec4 uLamP, uLamM, uRef[${NOC_R}]; uniform vec2 uRefM[${NOC_R}];\n`;
  C.defaultnormal_vertex += '\n{ vec3 nLam = normalize((vec4(transformedNormal, 0.) * viewMatrix).xyz); vLam.w = nLam.y; vLamN = nLam.xz; }\n';
  C.project_vertex = C.project_vertex.replace('#ifndef BEZ_WYS', 'vLam.xyz = (modelMatrix * mvPosition).xyz;\n#ifndef BEZ_WYS');
  C.lampy_nocne = `
  /* zwykłe materiały nie dostają od silnika położenia kamery, więc bierze się je z macierzy widoku */
  vec3 kamL = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz;
  /* nisko przy ziemi dociera mniej światła nieba: słupy, pnie, auta i nogi ludzi są u dołu ciemniejsze */
  { float aoL = 1. - .26 * (1. - abs(vLam.w)) * (1. - smoothstep(0., .9, vLam.y)) * step(-.25, vLam.y) * (1. - uLamM.w * (1. - smoothstep(1.2, 2.4, distance(vLam.xyz, kamL)))); reflectedLight.indirectDiffuse *= aoL; reflectedLight.directDiffuse *= .6 + .4 * aoL; }
  if (uLamP.w > .5) {
    /* w ciemności oko prawie nie widzi kolorów */
    { float cL = .5; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, dot(reflectedLight.indirectDiffuse, vec3(.3, .59, .11)) * vec3(.88, .98, 1.22), cL); reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, dot(reflectedLight.directDiffuse, vec3(.3, .59, .11)) * vec3(.88, .98, 1.22), cL); }
    float yL = vLam.y, nL = clamp(vLam.w, 0., 1.), blL = uLamP.w > 1.5 ? smoothstep(1., 1.9, distance(vLam.xz, kamL.xz)) : 1.; vec3 swL = vec3(0.);
    /* latarnie: jasno pod lampą, ciemno nad nią i w tunelu */
    vec4 tL = texture2D(uLam, clamp((vLam.xz - uLamP.xy) * uLamP.z, 0., 1.)); float hL = tL.g * 15.94, fL = tL.r * 1.5 * (1. - smoothstep(hL - .6, hL + 2.6, yL)) * smoothstep(-2.6, -1., yL) * (1. + .7 * clamp(yL / hL, 0., 1.)); swL += vec3(1., .76, .47) * fL * (.42 + .58 * nL);
    /* reflektory */
    for (int i = 0; i < ${NOC_R}; i++) { if (uRefM[i].x <= 0.) continue; vec2 rL = vLam.xz - uRef[i].xy; float aL = dot(rL, uRef[i].zw); if (aL < 0. || aL > 78.) continue; float bL = dot(rL, vec2(-uRef[i].w, uRef[i].z)), wL = (.85 + .27 * aL) * (bL > 0. ? 1.3 : 1.), qL = bL / wL, dzL = 46. + 18. * smoothstep(0., 1., qL + .3); float oL = exp(-1.7 * qL * qL) * smoothstep(-.2, 3.5, aL) * exp(-aL / 27.) * (1. - smoothstep(dzL * .6, dzL, aL)); float gL = 1. - .9 * smoothstep(-.12, .3, yL - uRefM[i].y - .72 + aL * .006); float kL = nL + 1.5 * max(0., -dot(vLamN, rL / max(.1, length(rL)))) + .12; swL += vec3(1., .94, .82) * uRefM[i].x * 1.7 * oL * gL * kL * smoothstep(-2.5, -1., yL - uRefM[i].y); }
    vec3 kolL = diffuseColor.rgb;
    #ifdef STANDARD
    /* lakier i szyby odbijają latarnie: promień odbity od blachy trafia na wysokość lampy, a mapa mówi, czy tam wisi */
    float gladL = 1. - smoothstep(.44, .6, roughnessFactor); if (gladL > 0.) { vec3 oL = (vec4(reflect(-geometry.viewDir, geometry.normal), 0.) * viewMatrix).xyz; if (oL.y > .04 && hL > yL) { float lL = texture2D(uLam, clamp((vLam.xz + oL.xz / oL.y * (hL - yL) - uLamP.xy) * uLamP.z, 0., 1.)).b; reflectedLight.indirectSpecular += vec3(1., .8, .53) * lL * lL * smoothstep(.04, .14, oL.y) * (.05 + .95 * pow(1. - max(0., dot(geometry.normal, geometry.viewDir)), 5.)) * 11. * gladL * blL; } /* bok auta odbija ciemną ulicę, a światło łapią maska, dach i krawędzie */ float gorL = clamp((vec4(geometry.normal, 0.) * viewMatrix).y, 0., 1.); reflectedLight.indirectDiffuse *= mix(1., .38 + .5 * gorL, gladL); kolL = mix(kolL, material.diffuseColor * 1.35, gladL); swL *= mix(1., (.10 + .75 * gorL * gorL) / (.42 + .58 * nL), gladL); }
    #endif
    reflectedLight.indirectDiffuse += kolL * swL * mix(.12, 1., blL);
  }
`;
  for (const n of ['lambert', 'phong', 'standard', 'physical', 'toon']) { const S = THREE.ShaderLib[n]; S.fragmentShader = S.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n#include <lampy_nocne>'); }
  THREE.UniformsUtils.clone = u => Object.assign(st(u), nocne.u);
}
