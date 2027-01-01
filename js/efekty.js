/* ============================================================
   EFEKTY — dym spod opon, kurz, iskry, odłamki, ślady hamowania
   oraz trawa i kwiaty rosnące wokół auta.
   ============================================================ */
'use strict';
/* ---------- cząstki: jedna siatka punktów dla wszystkich efektów ---------- */
const CZ_N = 2600, czastki = { nr: 0, zywe: 0, m: null, d: new Float32Array(CZ_N * 11) }; // vx vy vz  wiek życie  r0 r1  krycie ciążenie opór podłoże
function przygotujCzastki() {
  const g = new THREE.BufferGeometry(), a = (n, k) => { const b = new THREE.BufferAttribute(new Float32Array(CZ_N * k), k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }; a('position', 3); a('aKol', 4); a('aRoz', 1); { /* każda cząstka ma własne ziarno, więc każdy kłąb wygląda inaczej */ const z = new Float32Array(CZ_N); for (let i = 0; i < CZ_N; i++) z[i] = Math.random(); g.setAttribute('aZi', new THREE.BufferAttribute(z, 1)); }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sk: { value: 600 }, jas: { value: 1 }, ...WYS.u }, vertexShader: WYS_GLSL + 'attribute vec4 aKol; attribute float aRoz; attribute float aZi; uniform float sk; varying vec4 vK; varying vec2 vZ; void main(){ vK = aKol; vZ = vec2(aZi, smoothstep(.3, .8, aRoz)); vec4 q = modelViewMatrix * vec4(position.x, position.y + wysD(position.xz), position.z, 1.); if (aRoz > .7) vK.a *= .12 + .88 * smoothstep(3., 14., -q.z); gl_Position = projectionMatrix * q; gl_PointSize = aRoz <= 0. ? 0. : clamp(aRoz * sk / max(.2, -q.z), 1.5, 260.); }', fragmentShader: `uniform float jas; varying vec4 vK; varying vec2 vZ;
    float hc(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float nc(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hc(i), hc(i + vec2(1., 0.)), f.x), mix(hc(i + vec2(0., 1.)), hc(i + 1.), f.x), f.y); }
    void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float r = dot(q, q); if (r > 1. || vK.a <= 0.) discard; float a = 1. - r, j = 1.;
      if (vZ.y > 0.) { /* duże cząstki to kłęby: postrzępiony brzeg, gęstsze środki, jaśniej od góry */ float k = vZ.x * 6.283, c = cos(k), s = sin(k); vec2 w = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * 1.5 + vZ.x * 37.; float n = nc(w) * .55 + nc(w * 2.3 + 5.) * .3 + nc(w * 5.1 + 11.) * .15; a = mix(a, a * smoothstep(.12, .62, n * (.5 + a * .9)) * 1.45, vZ.y); j = mix(1., .8 + n * .32 - q.y * .1, vZ.y); }
      gl_FragColor = vec4(vK.rgb * jas * j, min(1., vK.a * a)); }` });
  czastki.m = new THREE.Points(g, m); czastki.m.frustumCulled = false; czastki.m.renderOrder = 5; scena.add(czastki.m);
}
function czastka(x, y, z, vx, vy, vz, zycie, r0, r1, kol, krycie, ciaz, opor, dno) {
  if (!czastki.m) return; const i = czastki.nr = (czastki.nr + 1) % CZ_N, A = czastki.m.geometry.attributes; A.position.setXYZ(i, x, y, z); A.aKol.setXYZW(i, kol[0], kol[1], kol[2], krycie); A.aRoz.setX(i, r0); czastki.d.set([vx, vy, vz, 0, zycie, r0, r1, krycie, ciaz || 0, opor || 0, dno || .03], i * 11); czastki.zywe = Math.max(czastki.zywe, zycie);
}
function krokCzastek(dt) {
  const M = czastki.m; if (!M) return; M.visible = czastki.zywe > 0; if (!M.visible) return; czastki.zywe -= dt; const A = M.geometry.attributes, p = A.position.array, k = A.aKol.array, r = A.aRoz.array, d = czastki.d;
  for (let i = 0; i < CZ_N; i++) { const o = i * 11; if (d[o + 4] <= 0) continue; const t = (d[o + 3] += dt) / d[o + 4]; if (t >= 1) { d[o + 4] = 0; r[i] = 0; k[i * 4 + 3] = 0; continue; } const op = Math.exp(-d[o + 9] * dt); d[o] *= op; d[o + 2] *= op; d[o + 1] = d[o + 1] * op - d[o + 8] * dt; p[i * 3] += d[o] * dt; p[i * 3 + 2] += d[o + 2] * dt; let y = p[i * 3 + 1] + d[o + 1] * dt; if (y < d[o + 10] && d[o + 8] > 0) { y = d[o + 10]; d[o + 1] *= -.35; d[o] *= .6; d[o + 2] *= .6; } p[i * 3 + 1] = y; r[i] = lerp(d[o + 5], d[o + 6], Math.sqrt(t)); k[i * 4 + 3] = d[o + 7] * Math.min(1, (1 - t) * 1.6); }
  for (const n of ['position', 'aKol', 'aRoz']) A[n].needsUpdate = true; M.material.uniforms.sk.value = render.domElement.height * .5 * kamera.projectionMatrix.elements[5]; M.material.uniforms.jas.value = pogoda.noc ? .34 : 1;
}
const K_DYM = [.86, .86, .87], K_KURZ = [.62, .53, .38], K_SNIEG = [.96, .97, 1], K_WODA = [.72, .78, .84], K_ISKRA = [1, .74, .28], K_SZKLO = [.8, .88, .92], K_CZARNY = [.13, .13, .14], K_LISC = [.36, .5, .2], K_DREWNO = [.42, .28, .16];
const rozrzut = a => (Math.random() - .5) * 2 * a;
/* snop iskier i odłamków w miejscu zderzenia; n = kierunek odbicia */
function iskry(x, y, z, nx, nz, sila) {
  const ile = Math.min(46, 6 + sila * 3 | 0); for (let i = 0; i < ile; i++) { const v = sila * losuj(.15, .6) + 1; czastka(x + rozrzut(.15), y + rozrzut(.2), z + rozrzut(.15), nx * v + rozrzut(3.5), losuj(.6, 4.2), nz * v + rozrzut(3.5), losuj(.25, .75), .07, .025, K_ISKRA, 1, 9.8, .4); }
  for (let i = 0; i < ile * .6; i++) czastka(x + rozrzut(.3), y + rozrzut(.25), z + rozrzut(.3), nx * sila * .25 + rozrzut(3), losuj(1, 4), nz * sila * .25 + rozrzut(3), losuj(1.2, 2.8), losuj(.05, .12), .05, i % 3 ? K_SZKLO : K_CZARNY, 1, 9.8, .3);
  for (let i = 0; i < 5 + sila * .5; i++) czastka(x + rozrzut(.4), y * .6, z + rozrzut(.4), rozrzut(1.4), losuj(.3, 1), rozrzut(1.4), losuj(.8, 1.6), .5, 2.2, K_DYM, .22, -.2, 1.2);
}
/* połamane deski płotu */
function deski(x, z, vx, vz, bialy) { for (let i = 0; i < 16; i++) czastka(x + rozrzut(.8), losuj(.2, 1.1), z + rozrzut(.8), vx * losuj(.2, .7) + rozrzut(1.6), losuj(1, 4), vz * losuj(.2, .7) + rozrzut(1.6), losuj(1, 2.2), losuj(.08, .18), .1, bialy ? K_SNIEG : K_DREWNO, 1, 9.8, .3); }
function liscie(x, z, sila) { for (let i = 0; i < 14 + sila * 2; i++) czastka(x + rozrzut(1.6), losuj(2.2, 4.5), z + rozrzut(1.6), rozrzut(1.4), losuj(-.4, .8), rozrzut(1.4), losuj(1.4, 3), losuj(.12, .2), .13, K_LISC, 1, 1.5, 1.4); }

/* ---------- ślady opon ---------- */
/* obłok przy zmianie auta */
function dymTrybu(g) { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; czastka(g.x + Math.cos(a) * 1.9, .35, g.z + Math.sin(a) * 1.9, Math.cos(g.kv) * g.v * .8 + Math.cos(a) * 2.2, losuj(.4, 1.4), Math.sin(g.kv) * g.v * .8 + Math.sin(a) * 2.2, losuj(.4, .8), .35, 1.5, K_DYM, .4, 0, 1.2); } }
const SL_N = 760, slady = { nr: 0, m: null, ost: [null, null] };
function przygotujSlady() {
  const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(SL_N * 12), 3), a = new THREE.BufferAttribute(new Float32Array(SL_N * 4), 1), ix = new Uint16Array(SL_N * 6); for (let i = 0; i < SL_N; i++) ix.set([0, 1, 2, 0, 2, 3].map(q => q + i * 4), i * 6); g.setAttribute('position', p); g.setAttribute('aA', a); g.setIndex(new THREE.BufferAttribute(ix, 1));
  slady.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { kol: { value: new THREE.Color(.03, .03, .035) }, ...WYS.u }, vertexShader: WYS_GLSL + 'attribute float aA; varying float v; void main(){ v = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, position.y + wysD(position.xz), position.z, 1.); }', fragmentShader: 'uniform vec3 kol; varying float v; void main(){ if (v <= 0.) discard; gl_FragColor = vec4(kol, v); }' })); slady.m.frustumCulled = false; slady.m.renderOrder = 2; scena.add(slady.m);
}
function slad(nr, x, z, y, a) {
  const o = slady.ost[nr]; if (a <= 0) { slady.ost[nr] = null; return; } if (!o) { slady.ost[nr] = [x, z, a, null]; return; } const dx = x - o[0], dz = z - o[1], d = Math.hypot(dx, dz); if (d < .22) return; if (d > 4) { slady.ost[nr] = [x, z, a, null]; return; }
  const w = .1, nx = -dz / d * w, nz = dx / d * w, i = slady.nr = (slady.nr + 1) % SL_N, A = slady.m.geometry.attributes, b = o[3] || [nx, nz]; A.position.array.set([o[0] - b[0], y, o[1] - b[1], o[0] + b[0], y, o[1] + b[1], x + nx, y, z + nz, x - nx, y, z - nz], i * 12); A.aA.array.set([o[2], o[2], a, a], i * 4); A.position.needsUpdate = A.aA.needsUpdate = true; slady.ost[nr] = [x, z, a, [nx, nz]];
}
function czyscEfekty() { if (slady.m) { slady.m.geometry.attributes.aA.array.fill(0); slady.m.geometry.attributes.aA.needsUpdate = true; } slady.ost = [null, null]; czastki.d.fill(0); if (czastki.m) { const A = czastki.m.geometry.attributes; A.aRoz.array.fill(0); A.aKol.array.fill(0); A.aRoz.needsUpdate = A.aKol.needsUpdate = true; } czastki.zywe = 0; }

/* co leci spod kół gracza */
let _tCz = 0;
function efektyJazdy(g, dt, poza) {
  const V = Math.abs(g.v), c = Math.cos(g.k), s = Math.sin(g.k), y = (g.wys || 0) + .02, sucho = pogoda.sucho, buks = g.buksuje || 0, sl = Math.max(g.poslizg > .35 ? g.poslizg : 0, g.ham > .92 && V > 7 ? .55 : 0, st.recz && V > 3 ? .8 : 0, buks);
  _tCz += dt; const czas = _tCz > .028; if (czas) _tCz = 0;
  const cz = g.czolg, tl = cz ? 2.7 : 1.22, bk = cz ? 1.45 : .74, sG = cz && V > .6 ? .3 : 0; [-1, 1].forEach((b, i) => {
    const x = g.x - c * tl - s * b * bk, z = g.z - s * tl + c * b * bk; slad(i, x, z, cz ? .02 + (g.wys || 0) - pancer.dy : y, sG && !poza && pogoda.rodzaj !== 'snieg' ? sG : sl > 0 && !poza && pogoda.rodzaj !== 'snieg' ? sl * (sucho ? .62 : .25) : 0); if (!czas) return;
    if (pogoda.rodzaj === 'snieg') { if (V > 5 || sl > .3 && V > 1) czastka(x, .15, z, rozrzut(.7) - c * V * .1, losuj(.4, 1.3) + V * .03, rozrzut(.7) - s * V * .1, losuj(.5, 1.1), .25, 1.1 + V * .03, K_SNIEG, .4, 1.2, 1); }
    else if (pogoda.mokro) { if (V > 7) czastka(x, .15, z, rozrzut(.6) + c * V * .3, losuj(.4, 1.1) + V * .02, rozrzut(.6) + s * V * .3, .55, .2, 1 + V * .03, K_WODA, .16, 1.5, 1); }
    else if (poza) { if (V > 3) czastka(x, .15, z, rozrzut(.8), losuj(.3, 1.2), rozrzut(.8), losuj(.8, 1.6), .35, 1.9, K_KURZ, .34, -.1, .9); }
    if (sucho && !poza && !cz && sl > .3 && (V > 3 || buks)) czastka(x, .14, z, rozrzut(.6) + c * g.v * .12, losuj(.25, .8), rozrzut(.6) + s * g.v * .12, losuj(.9, 1.8), .35, 2.4, K_DYM, .2 + sl * .2, -.25, 1);
  });
  wKrzakach(g, dt);
  /* para spod maski po mocnym zderzeniu */
  if (czas && g.uszk > 9 && Math.random() < .5) czastka(g.x + c * 1.6 + rozrzut(.3), .95, g.z + s * 1.6 + rozrzut(.3), rozrzut(.3), losuj(.8, 1.5), rozrzut(.3), losuj(1, 2), .25, 1.6, K_DYM, .3, -.3, .6);
}

/* ---------- trawa i kwiaty: kępki na siatce, która przesuwa się razem z kamerą ---------- */
const TR = { n: 72, odst: 1.3, m: null, kw: null, klucz: null, slady: new Map(), u: { czas: { value: 0 }, zas: { value: 45 }, kam: { value: new THREE.Vector3() }, uAut: { value: new THREE.Vector4(0, 0, 1, 0) }, uAutR: { value: new THREE.Vector2(-1, -1) } } };
function wysTerenu(x, z) { /* wysokość i kolor dokładnie z siatki terenu */
  const T = swiat.teren; if (!T) return null; const fx = (x / SWIAT_X + .5) * T.nx, fz = (z / SWIAT_Z + .5) * T.nz, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= T.nx || j >= T.nz) return null; const u = fx - i, v = fz - j, W = T.nx + 1, a = T.d[j * W + i], b = T.d[j * W + i + 1], c = T.d[(j + 1) * W + i], d = T.d[(j + 1) * W + i + 1], m = k => (u + v < 1 ? a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v : d[k] + (c[k] - d[k]) * (1 - u) + (b[k] - d[k]) * (1 - v)); return { y: m(1), kol: a[3], las: m(4) };
}
function przygotujTrawe() {
  const c = plotno(1024, 256), g = c.getContext('2d'); for (let i = 0; i < 270; i++) { const x = 26 + Math.random() * 972, h = (60 + Math.random() * 185) * (.72 + .28 * Math.sin(x * .021 + 1)), w = 3 + Math.random() * 4.5, q = (Math.random() - .5) * 110, v = 120 + i / 270 * 100 + Math.random() * 30 | 0, e = Math.random() < .12; const G = g.createLinearGradient(0, 256, 0, 256 - h); G.addColorStop(0, `rgb(${v * .62 | 0},${v * .66 | 0},${v * .56 | 0})`); G.addColorStop(1, e ? `rgb(${v},${v * .92 | 0},${v * .66 | 0})` : `rgb(${v},${v},${v * .92 | 0})`); g.fillStyle = G; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * .5 + q * .22, 256 - h * .62, x + q, 256 - h); g.quadraticCurveTo(x + w * .9 + q * .28, 256 - h * .58, x + w, 256); g.fill(); }
  const t = wycinanka(c);
  const wiatr = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, TR.u, { uChm: POGODA.uChm, uChP: POGODA.uChP, uBarwy: BARWY.t, uBarwyP: BARWY.p }); s.fragmentShader = CHMURY.wSzkle(s.fragmentShader, 'vTr').replace('#include <common>', '#include <common>\nvarying vec2 vTr; varying vec2 vWs; uniform vec4 uAut; uniform vec2 uAutR; uniform sampler2D uBarwy; uniform vec4 uBarwyP;').replace('#include <color_fragment>', '{ /* wewnątrz auta nic nie rośnie */ vec2 a = vWs - uAut.xy; if (abs(dot(a, uAut.zw)) < uAutR.x && abs(dot(a, vec2(-uAut.w, uAut.z))) < uAutR.y) discard; }\nvec3 dB = diffuseColor.rgb;\n#include <color_fragment>\n/* w Łodzi odcień daje zdjęcie satelitarne, tak samo jak ziemi; słomkowe kępki zostają słomkowe */\nif (uBarwyP.w > 0. && vColor.b > .035 && vColor.b < .37) { vec2 qB = (vTr - uBarwyP.xy) * uBarwyP.zw; if (qB.x > 0. && qB.x < 1. && qB.y > 0. && qB.y < 1.) diffuseColor.rgb = mix(diffuseColor.rgb, dB * sRGBToLinear(texture2D(uBarwy, qB)).rgb * clamp(vColor.g * 4., .8, 1.6), .88); }'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float czas; uniform float zas; uniform vec3 kam; varying vec2 vTr; varying vec2 vWs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 oI = instanceMatrix[3].xyz; vTr = oI.xz; float dK = distance(oI.xz, kam.xz); transformed.y *= 1. - smoothstep(zas * .55, zas, dK); transformed.x += (sin(czas * 1.7 + oI.x * .35 + oI.z * .2) * .5 + sin(czas * 3.1 + oI.z) * .25) * .16 * position.y;\nvWs = (instanceMatrix * vec4(transformed, 1.)).xz;'); }; return m; };
  const P = new Partia(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, x = Math.cos(a) * .52, z = Math.sin(a) * .52; P.czworokat([-x, -.05, -z], [x, -.05, z], [x, .36, z], [-x, .36, -z], 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 0]); P.czworokat([x, -.05, z], [-x, -.05, -z], [-x, .36, -z], [x, .36, z], 0xffffff, [1, 0, 0, 0, 0, 1, 1, 1], [0, 1, 0]); }
  const N = TR.n * TR.n; TR.m = new THREE.InstancedMesh(P.geometria(), wiatr(new THREE.MeshLambertMaterial({ map: t, alphaTest: .3 })), N); const K = new Partia(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI, x = Math.cos(a) * .34, z = Math.sin(a) * .34; K.czworokat([-x, -.03, -z], [x, -.03, z], [x, .5, z], [-x, .5, -z], 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 0]); }
  /* kwiaty łąkowe: rumianek, jaskier, mak i chaber na łodyżkach */
  const kc = plotno(1024, 256), kg = kc.getContext('2d'); for (let t = 0; t < 4; t++) for (let i = 0; i < 9; i++) { const x0 = t * 256 + 128 + (Math.random() - .5) * 120, x = kl(x0 + (Math.random() - .5) * 90, t * 256 + 30, t * 256 + 226), y = 28 + Math.random() * 130, r = [17, 12, 21, 15][t] * (.8 + Math.random() * .4); kg.strokeStyle = '#6d8447'; kg.lineWidth = 3; kg.beginPath(); kg.moveTo(x0, 256); kg.quadraticCurveTo(x0, (y + 256) / 2, x, y); kg.stroke(); kg.fillStyle = '#7b9450'; kg.beginPath(); kg.ellipse((x0 + x) / 2 + 9, (y + 256) / 2, 13, 4, -.6, 0, TAU); kg.fill(); kg.save(); kg.translate(x, y); kg.scale(1, .72); const n = [13, 5, 4, 9][t]; for (let j = 0; j < n; j++) { kg.save(); kg.rotate(j / n * TAU + i); kg.fillStyle = [['#fbfaf4', '#ecebe2'], ['#f5cf35', '#e9bb1e'], ['#d93a27', '#c32a1b'], ['#5a6fd0', '#4a5cbc']][t][j % 2]; kg.beginPath(); kg.ellipse(r * .56, 0, r * .52, r * [.17, .4, .56, .24][t], 0, 0, TAU); kg.fill(); kg.restore(); } kg.fillStyle = ['#e8b52a', '#d9a51c', '#2b1a18', '#38408f'][t]; kg.beginPath(); kg.arc(0, 0, r * [.3, .24, .26, .28][t], 0, TAU); kg.fill(); kg.restore(); }
  const kt = wycinanka(kc); const km = wiatr(new THREE.MeshLambertMaterial({ map: kt, alphaTest: .35, side: THREE.DoubleSide })), k0 = km.onBeforeCompile; km.onBeforeCompile = s => { k0(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', 'vUv = vec2((uv.x * .98 + .01 + instanceColor.x) * .25, uv.y);').replace('#include <color_vertex>', 'vColor.xyz = vec3(1.);'); s.fragmentShader = s.fragmentShader.replace(/gl_FrontFacing/g, 'true'); }; km.customProgramCacheKey = () => 'kwiaty';
  TR.kw = new THREE.InstancedMesh(K.geometria(), km, N); for (const m of [TR.m, TR.kw]) { const o = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { m.setMatrixAt(i, o); m.setColorAt(i, new THREE.Color(1, 1, 1)); } m.frustumCulled = false; m.receiveShadow = m === TR.m; m.renderOrder = 0; scena.add(m); } TR.klucz = new Array(N).fill(null); przygotujUprawy(wiatr);
}
const _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _tp = new THREE.Vector3(), _ts = new THREE.Vector3(), _ty = new THREE.Vector3(0, 1, 0), _tc = new THREE.Color();
const rozsyp = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
/* czy w tym miejscu rośnie trawa: nie na jezdni, chodniku, torach, w wodzie ani w budynku */
function rosnie(x, z) {
  if (Math.abs(x - PLAC.x) < 30 && Math.abs(z - PLAC.z) < 25) return false;
  if (!najblizszaDroga(x, z, undefined, 34)) return Math.abs(x) < SWIAT_X / 2 && odlegloscOd(KOLEJ, x, z) > 4.6 && odlegloscOd(RZEKA, x, z) > RZEKA_SZER + 6.5; const d = najblizszaDroga(x, z, undefined, 34); if (d) { const u = d.o.u, zw = d.bok > 0 ? 1 : -1; if (d.odl < u.pol + (u.chodnik ? CHOD + .55 : 1.75) + glebokoscZatoki(d.o, zw, d.s)) return false; if (u.chodnik) for (const n of [d.o.a, d.o.b]) if (Math.hypot(wezly[n].x - x, wezly[n].z - z) < 23) return false; }
  if (odlegloscOd(KOLEJ, x, z) < 4.6 || odlegloscOd(RZEKA, x, z) < RZEKA_SZER + 6.5 || naPlaskim(x, z)) return false; for (const q of przeszkodyPrzy(x, z)) if (!q.r && wypchnij(q, x, z, .55)) return false; return true;
}
function chowajTrawe() { if (TR.m) TR.m.visible = TR.kw.visible = false; if (PO.klucz) for (const m of PO.m) m.visible = false; }
/* zr(x, z) mówi, co gdzie rośnie; bez niego liczy się zwykłe miasto */
function krokTrawy(dt, x, z, wszystko, zr) {
  const M = TR.m; if (!M) return; const w = zapis.ust.jakosc !== 'niska'; M.visible = TR.kw.visible = w; if (!w) return; TR.u.czas.value += dt * (pogoda.rodzaj === 'burza' ? 2.3 : 1); TR.u.kam.value.set(x, 0, z); if (TR.pog !== pogoda.rodzaj || TR.zr !== zr) { TR.pog = pogoda.rodzaj; if (TR.zr !== zr) TR.slady.clear(); TR.zr = zr; TR.klucz.fill(null); } const n = TR.n, o = TR.odst, ci = Math.floor(x / o), cj = Math.floor(z / o), pol = n >> 1; let zost = wszystko ? 1e9 : 420, zm = false; const sn = pogoda.rodzaj === 'snieg';
  for (let a = 0; a < n && zost > 0; a++) for (let b = 0; b < n && zost > 0; b++) {
    const i = ci - pol + a, j = cj - pol + b, nr = ((i % n) + n) % n * n + ((j % n) + n) % n, kl0 = i * 4096 + j; const byl = TR.klucz[nr]; if (byl === kl0) continue; TR.klucz[nr] = kl0; zost--; const X = (i + rozsyp(i, j, 1)) * o, Z = (j + rozsyp(i, j, 2)) * o, r = rozsyp(i, j, 3), T0 = sn && r >= .3 ? null : zr ? zr(X, Z) : rosnie(X, Z) && (sn || !uprawaMiasta(X, Z)) ? wysTerenu(X, Z) : null; if (T0 === undefined) { /* ten kawałek jeszcze się wczytuje: spróbujemy później */ TR.klucz[nr] = -7; zost += .9; if (byl === -7) continue; } zm = true; const T = T0 && T0.las > .5 && r > .16 ? null : T0, S = T ? (.65 + rozsyp(i, j, 4) * .75) * (sn ? .7 : 1) : 0;
    _tm.compose(_tp.set(X, T ? T.y : -9, Z), _tq.setFromAxisAngle(_ty, r * 6.3), _ts.set(S, S * (.7 + rozsyp(i, j, 5) * .7) * (T && T.h || 1) * (TR.slady.has(kl0) ? .22 : 1), S)); M.setMatrixAt(nr, _tm); if (T) { const v = .95 + rozsyp(i, j, 6) * .4; if (sn) _tc.setRGB(.62, .56, .4); else _tc.setRGB(T.kol[0] * v, T.kol[1] * v, T.kol[2] * v * .92); M.setColorAt(nr, _tc); }
    const kw = T && !sn && !TR.slady.has(kl0) && T.las < .3 && szumT(X * 3.1, Z * 3.1) > .45 && rozsyp(i, j, 7) < (T.kw === undefined ? .34 : T.kw); if (!kw) _tm.makeScale(0, 0, 0); else TR.kw.setColorAt(nr, _tc.setRGB(rozsyp(i, j, 19) < .7 ? Math.floor(rozsyp(Math.floor(i / 11), Math.floor(j / 11), 8) * 4) : Math.floor(rozsyp(i, j, 20) * 4), 0, 0)); TR.kw.setMatrixAt(nr, _tm);
  }
  krokPoszycia(x, z, wszystko, zr); if (zm) for (const m of [M, TR.kw]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
