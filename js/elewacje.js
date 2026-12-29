/* ============================================================
   ELEWACJE — okna z firanami i wnętrzem, witryny sklepów, kute
   balustrady oraz szyby, w których odbija się prawdziwa ulica.
   ============================================================ */
'use strict';
/* własne losowanie: układ miasta zależy od wspólnego ciągu liczb, więc go nie ruszamy */
let _ze = 5557; const lsE = () => { _ze = (_ze * 48271) % 2147483647; return _ze / 2147483647; }, lzE = (a, b) => a + lsE() * (b - a), elE = t => t[Math.floor(lsE() * t.length)];
const ODBICIA = { uMiasto: { value: null }, uOsiedle: { value: null }, uSlo: { value: new THREE.Vector3(0, 1, 0) }, uBlask: { value: 0 }, uNocE: { value: 0 } };

/* ściana, która nie jest płaska: zacieki, brud przy ziemi, a szyby odbijają ulicę i słońce */
function jakSciana(m, maska, gdzie) {
  const st = m.onBeforeCompile, U = maska ? { uMaska: { value: maska }, uMiasto: ODBICIA[gdzie || 'uMiasto'] } : {}; m.onBeforeCompile = s => {
    st(s); Object.assign(s.uniforms, ODBICIA, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNw = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vNw; uniform samplerCube uMiasto; uniform vec3 uSlo; uniform float uBlask, uNocE;' + (maska ? 'uniform sampler2D uMaska;' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${maska ? 'vec4 mk = texture2D(uMaska, vUv); float szk = mk.r;' : 'float szk = 0.;'}
        if (abs(vNw.y) < .4) { float us = dot(vWp.xz, vec2(-vNw.z, vNw.x)), sciek = szum(vec2(us * 2.6, vWp.y * .16)) * .6 + szum(vec2(us * 9., vWp.y * .5)) * .4, plamy = szum(vec2(us * .23, vWp.y * .31) + 7.);
          float mur = 1. - szk; diffuseColor.rgb *= 1. - mur * (.1 * smoothstep(.42, .85, sciek) + .1 * (plamy - .3)); diffuseColor.rgb *= mix(1., .62 + .38 * smoothstep(-.1, 1.5, vWp.y + (sciek - .5) * .8), mur); diffuseColor.rgb *= 1. - mur * .07 * (szum(vec2(us, vWp.y) * 23.) - .5); }`)
      .replace('#include <encodings_fragment>', `#include <encodings_fragment>
        ${maska ? `if (szk > .02) { vec3 kamW = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz, V = normalize(vWp - kamW), N = normalize(vNw), T = vec3(-N.z, 0., N.x); float us = dot(vWp.xz, T.xz); vec2 sz = floor(vUv * vec2(16., 8.)) + floor(vec2(us, vWp.y) / 3.4) * 3.;
          vec2 kr = vec2(h2(sz) - .5, h2(sz + 5.) - .5) * vec2(.034, .024) + (vec2(szum(vec2(us, vWp.y) * 1.3 + sz), szum(vec2(us, vWp.y) * 1.3 + sz + 9.)) - .5) * .021; vec3 Nn = normalize(N + T * kr.x + vec3(0., 1., 0.) * kr.y), R = reflect(V, Nn); R.y += .05;
          float F = mk.g + (1. - mk.g) * pow(1. - max(0., -dot(V, Nn)), 2.6), jas = dot(totalEmissiveRadiance, vec3(.33)); vec3 od = textureCube(uMiasto, R).rgb; F *= 1. - .75 * smoothstep(.05, .4, jas); gl_FragColor.rgb = mix(gl_FragColor.rgb, od, szk * F) + vec3(1., .95, .82) * szk * uBlask * smoothstep(.9985, .9996, dot(R, uSlo)); }` : ''}`); };
  m.customProgramCacheKey = () => (maska ? 'szyby' : 'sciana'); return m;
}
/* zdjęcie ulicy dookoła: tym odbijają szyby domów i lakier aut */
const otoczka = { kam: {}, t: {}, pm: null, stare: true, klucz: '' };
function zrobOdbicia(x, y, z, widoczne, gdzie) {
  const nr = gdzie || 'uMiasto', rt = otoczka.t[nr] || (otoczka.t[nr] = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, encoding: THREE.sRGBEncoding, format: THREE.RGBAFormat })); const kam = otoczka.kam[nr] || (otoczka.kam[nr] = new THREE.CubeCamera(.5, 1300, rt));
  rt.texture.encoding = THREE.sRGBEncoding; const drugi = nr === 'uMiasto' ? 'uOsiedle' : 'uMiasto', dr = ODBICIA[drugi].value; ODBICIA.uMiasto.value = ODBICIA.uOsiedle.value = null; const zost = new Set([niebo, otocz, slonce, slonce.target, ...widoczne]), byly = scena.children.filter(o => o.visible && !zost.has(o)); byly.forEach(o => { o.visible = false; }); const np = niebo.position.clone(); niebo.position.set(x, 0, z); wybierzDrzewa(x, z); const au = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false;
  kam.position.set(x, y, z); kam.updateMatrixWorld(); kam.update(render, scena); render.shadowMap.autoUpdate = au; niebo.position.copy(np); byly.forEach(o => { o.visible = true; }); for (const S of swiatyDrzew) S.x = 1e9; ODBICIA[nr].value = rt.texture; ODBICIA[drugi].value = dr;
  if (pmrem && !gdzie) { if (otoczka.pm) otoczka.pm.dispose(); otoczka.pm = pmrem.fromCubemap(rt.texture); if (MATP.lakier) { MATP.lakier.envMap = otoczka.pm.texture; MATP.lakier.envMapIntensity = pogoda.noc ? .8 : 1.5; MATP.lakier.needsUpdate = true; } } otoczka.stare = false;
}
function odswiezOdbicia() {
  if (!swiat.miasto || !swiat.kieSlonca || typeof gracz === 'undefined' || !gracz) return; const m = swiat.miasto.visible, k = m ? 'miasto' : 'inny' + Math.round(gracz.x / 900) + ':' + Math.round(gracz.z / 900); if (!otoczka.stare && otoczka.klucz === k) return; otoczka.klucz = k; ODBICIA.uSlo.value.copy(swiat.kieSlonca).normalize(); ODBICIA.uBlask.value = pogoda.noc || pogoda.rodzaj !== 'slonce' ? 0 : .9;
  if (m) { const { o, zw } = odcinekMiedzy('B', 'C'), q = punktDrogi(o, zw, o.L * .5, 0); zrobOdbicia(q.x, 4.6, q.z, [swiat.miasto]); const h = odcinekMiedzy('H', 'J'), e = punktDrogi(h.o, h.zw, h.o.L * .45, 0); zrobOdbicia(e.x, 4.6, e.z, [swiat.miasto], 'uOsiedle'); } else { zrobOdbicia(gracz.x, (gracz.wys || 0) + 4, gracz.z, scena.children.filter(o => o.isGroup && o !== gracz.G)); ODBICIA.uOsiedle.value = ODBICIA.uMiasto.value; }
}

/* ---------- rysowanie okien ---------- */
/* maska: czerwony = szyba, zielony = jak mocno odbija */
function wnetrze(g, x, y, w, h, typ) {
  const q = g.createLinearGradient(x, y, x, y + h), c = elE([['#20262c', '#3a3f42'], ['#2a2622', '#4a4138'], ['#1c2429', '#33413f'], ['#262322', '#3d3a3a']]); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; g.fillRect(x, y, w, h);
  const r = lsE(), fald = (a, b, kol, al) => { for (let i = a; i < b; i += 4) { g.globalAlpha = al * (.82 + .18 * Math.sin(i * .5 + r * 9)); g.fillStyle = kol; g.fillRect(i, y, 4.4, h); } g.globalAlpha = 1; };
  if (typ === 'sklep') return; if (r < .34) fald(x, x + w, '#e9e6dc', .62); else if (r < .62) { const k = elE(['#d9d2c0', '#b9a58a', '#8c9a9c', '#a8776a']); fald(x, x + w * .24, k, .95); fald(x + w * .76, x + w, k, .95); if (lsE() < .6) fald(x + w * .24, x + w * .76, '#eceae2', .3); } else if (r < .74) { const k = h * lzE(.25, .75); g.fillStyle = elE(['#e6e1d3', '#c9c4b8', '#9aa7ae']); g.fillRect(x, y, w, k); g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < k; i += 9) g.fillRect(x, y + i, w, 2); }
  if (lsE() < .3) for (let i = 0; i < 3; i++) { const a = x + w * (.2 + .3 * i) + lzE(-8, 8), b = lzE(.1, .2) * h; g.fillStyle = '#7a4a34'; g.fillRect(a - 7, y + h - 15, 14, 15); g.fillStyle = elE(['#3f6a38', '#56803f', '#8a3f4a']); for (let j = 0; j < 9; j++) { g.beginPath(); g.ellipse(a + lzE(-12, 12), y + h - 15 - lsE() * b, 6, 9, lsE() * 3, 0, TAU); g.fill(); } }
}
/* okno w głębokiej wnęce; kw = liczba skrzydeł, nad = część na nadświetle */
function oknoR(g, m, x, y, w, h, rama, kw, nad, odb) {
  const c = g.createLinearGradient(x - 9, 0, x + 9, 0); g.fillStyle = 'rgba(30,26,22,.55)'; g.fillRect(x - 9, y - 9, w + 18, h + 12); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + w + 3, y - 4, 6, h + 7); const r = Math.max(5, w * .035), gr = nad ? h * nad : 0; g.fillStyle = rama; g.fillRect(x, y, w, h);
  const pola = []; for (let i = 0; i < kw; i++) { const a = x + r + i * (w - r) / kw, b = (w - r) / kw - r; if (gr) pola.push([a, y + r, b, gr - r * 1.5]); pola.push([a, y + gr + r, b, h - gr - 2 * r]); }
  g.save(); g.beginPath(); for (const p of pola) g.rect(...p); g.clip(); wnetrze(g, x, y, w, h); g.fillStyle = 'rgba(8,10,14,.5)'; g.fillRect(x, y, w, r * 2.6); g.fillStyle = 'rgba(8,10,14,.3)'; g.fillRect(x, y, r * 2.2, h); g.restore(); g.fillStyle = 'rgba(0,0,0,.18)'; for (const p of pola) { g.fillRect(p[0], p[1] - 2, p[2], 3); g.fillRect(p[0] - 2, p[1], 3, p[3]); }
  m.fillStyle = `rgb(255,${(odb || .42) * 255 | 0},0)`; for (const p of pola) m.fillRect(...p); return pola;
}
function atlasOkien(N, rys, ile) {
  const K = N / 4, c = plotno(N), g = c.getContext('2d'), M = plotno(N / 2), m = M.getContext('2d'), E = plotno(N / 2), e = E.getContext('2d'); _ze = 5557 + ile; g.fillStyle = '#f1eee8'; g.fillRect(0, 0, N, N); m.fillStyle = e.fillStyle = '#000'; m.fillRect(0, 0, N, N); e.fillRect(0, 0, N, N); m.scale(.5 * K / 256, .5 * K / 256); e.scale(.5 * K / 256, .5 * K / 256);
  for (let i = 0; i < N * 9; i++) { g.fillStyle = lsE() < .5 ? 'rgba(110,104,94,.09)' : 'rgba(255,255,255,.22)'; const s = lzE(1, 4); g.fillRect(lsE() * N, lsE() * N, s, s); }
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { for (const q of [g, m, e]) { q.save(); } g.translate(x * K, y * K); g.scale(K / 256, K / 256); m.translate(x * 256, y * 256); e.translate(x * 256, y * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); const o = rys(g, m, x, y) || []; if (lsE() < .42) { const k = elE(['#ffd890', '#ffe6b8', '#ffcf7a', '#dfe8ff']); e.fillStyle = k; for (const p of o) { const q = e.createLinearGradient(0, p[1], 0, p[1] + p[3]); q.addColorStop(0, k); q.addColorStop(1, '#6b5030'); e.fillStyle = q; e.fillRect(...p); } } for (const q of [g, m, e]) q.restore(); }
  const mt = tekstura(M); mt.encoding = THREE.LinearEncoding; return { map: tekstura(c), emissiveMap: tekstura(E), maska: mt };
}
/* płaskorzeźba: jasna krawędź u góry, cień u dołu */
const wypuklosc = (g, x, y, w, h, k) => { g.fillStyle = 'rgba(40,34,28,.3)'; g.fillRect(x + 2, y + 3, w + 2, h + 4); g.fillStyle = k || '#fbf9f4'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y, w, 2); g.fillStyle = 'rgba(60,50,40,.3)'; g.fillRect(x, y + h - 2, w, 2); };
function texKamienica() {
  return atlasOkien(zapis.ust.jakosc === 'niska' ? 1024 : 2048, (g, m, x, y) => { const w = 104, h = 160, a = 76, b = 50, r = elE(['#f7f4ec', '#f7f4ec', '#6b4a33', '#e9e2d0']);
    g.fillStyle = 'rgba(60,50,40,.07)'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 32, 256, 2); wypuklosc(g, a - 17, b - 12, 15, h + 14); wypuklosc(g, a + w + 2, b - 12, 15, h + 14); wypuklosc(g, a - 17, b - 16, w + 34, 13);
    if (y % 2) { g.fillStyle = 'rgba(40,34,28,.3)'; g.beginPath(); g.moveTo(a - 26, b - 13); g.lineTo(a + w / 2 + 2, b - 43); g.lineTo(a + w + 30, b - 13); g.fill(); g.fillStyle = '#fbf9f4'; g.beginPath(); g.moveTo(a - 28, b - 17); g.lineTo(a + w / 2, b - 47); g.lineTo(a + w + 28, b - 17); g.fill(); g.fillStyle = 'rgba(90,78,64,.3)'; g.beginPath(); g.moveTo(a - 8, b - 21); g.lineTo(a + w / 2, b - 38); g.lineTo(a + w + 8, b - 21); g.fill(); g.fillStyle = '#efe9dc'; g.beginPath(); g.ellipse(a + w / 2, b - 26, 9, 6, 0, 0, TAU); g.fill(); }
    else { wypuklosc(g, a - 26, b - 32, w + 52, 9); for (let i = 0; i < 9; i++) wypuklosc(g, a - 18 + i * 16.2, b - 22, 7, 6); }
    const p = oknoR(g, m, a, b, w, h, r, 2, .3); wypuklosc(g, a - 24, b + h + 3, w + 48, 9); for (const q of [a - 14, a + w + 2]) wypuklosc(g, q, b + h + 13, 12, 14); g.fillStyle = 'rgba(70,60,50,.13)'; for (const q of [a - 20, a + w + 12]) g.fillRect(q, b + h + 12, 5, 40); wypuklosc(g, 0, 246, 256, 6, '#f3efe6'); return p; }, 1);
}
function texBlok() {
  return atlasOkien(zapis.ust.jakosc === 'niska' ? 1024 : 2048, (g, m, x, y) => {
    g.strokeStyle = 'rgba(80,78,74,.32)'; g.lineWidth = 2.4; g.strokeRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.strokeRect(3, 3, 252, 252);
    if (x === 1) { const p = oknoR(g, m, 50, 40, 68, 206, '#f4f4f1', 1, 0); return p.concat(oknoR(g, m, 124, 40, 88, 124, '#f4f4f1', 1, 0)); }
    const w = x === 3 ? 84 : 144, a = 128 - w / 2, p = oknoR(g, m, a, 66, w, 118, '#f6f6f3', x === 3 ? 1 : 2, 0); wypuklosc(g, a - 7, 187, w + 14, 6, '#c9c8c4'); g.fillStyle = 'rgba(70,64,56,.12)'; g.fillRect(a - 5, 194, 4, 46); g.fillRect(a + w, 194, 4, 52); if (lsE() < .16) { g.fillStyle = '#d9d9d6'; g.fillRect(a + w + 9, 150, 34, 24); g.fillStyle = '#8b8d8f'; for (let i = 0; i < 5; i++) g.fillRect(a + w + 12, 154 + i * 4, 28, 1.6); } return p; }, 2);
}
function texCegla() {
  return atlasOkien(zapis.ust.jakosc === 'niska' ? 1024 : 2048, (g, m, x, y) => {
    g.fillStyle = '#b3a898'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 24; r++) for (let k = -1; k < 11; k++) { const v = lzE(.72, 1.1), t = lsE() < .12 ? .74 : 1; g.fillStyle = `rgb(${166 * v * t | 0},${86 * v * t | 0},${66 * v * t | 0})`; g.fillRect(k * 25.6 + (r % 2) * 12.8, r * 10.667 + 1, 24.2, 9.2); }
    g.fillStyle = 'rgba(30,20,16,.35)'; g.beginPath(); g.arc(131, 82, 66, Math.PI, 0); g.fill(); for (let i = 0; i < 15; i++) { const k = Math.PI + (i + .5) / 15 * Math.PI; g.save(); g.translate(128 + Math.cos(k) * 58, 78 + Math.sin(k) * 34); g.rotate(k + Math.PI / 2); const v = lzE(.75, 1); g.fillStyle = `rgb(${142 * v | 0},${60 * v | 0},${44 * v | 0})`; g.fillRect(-5.6, -11, 11.2, 22); g.restore(); } const p = oknoR(g, m, 80, 60, 96, 142, '#efe9dc', 2, .3); wypuklosc(g, 68, 204, 120, 9, '#d8d0c2'); return p; }, 3);
}
function texBiuro() {
  return atlasOkien(1024, (g, m, x, y) => { const p = [[12, 5, 110, 206], [134, 5, 118, 206]]; g.fillStyle = '#cdd3d6'; g.fillRect(0, 0, 256, 256); for (const [a, b, w, h] of p) { const q = g.createLinearGradient(a, b, a, b + h); q.addColorStop(0, '#23323b'); q.addColorStop(1, '#41545e'); g.fillStyle = q; g.fillRect(a, b, w, h); g.fillStyle = 'rgba(255,250,230,.2)'; for (let i = 0; i < 3; i++) g.fillRect(a + 14 + i * 32, b + 12, 20, 4); if (lsE() < .5) { g.fillStyle = 'rgba(220,222,218,.28)'; const k = lzE(.3, .9) * h; for (let i = 0; i < k; i += 5) g.fillRect(a, b + i, w, 3); } m.fillStyle = 'rgb(255,150,0)'; m.fillRect(a, b, w, h); } wypuklosc(g, 0, 214, 256, 42, '#d9dee0'); wypuklosc(g, 0, 0, 9, 216, '#aeb6ba'); wypuklosc(g, 124, 0, 7, 214, '#aeb6ba'); return p; }, 4);
}
/* witryny: oświetlone wnętrze, półki z towarem, drzwi z klamką */
function texParter() {
  const W = zapis.ust.jakosc === 'niska' ? 2048 : 3072, Hc = W * 2 / 3, c = plotno(W, Hc), g = c.getContext('2d'), M = plotno(W / 2, Hc / 2), m = M.getContext('2d'), E = plotno(1024, 1024), e = E.getContext('2d'); _ze = 8111; m.fillStyle = e.fillStyle = '#000'; m.fillRect(0, 0, W, Hc); e.fillRect(0, 0, 1024, 1024);
  SKLEPY.forEach(([n, k, t], i) => { const kol = i % 4, rz = i >> 2, sx = W / 4 / 512, sy = Hc / 4 / 256; for (const [q, a, b] of [[g, sx, sy], [m, sx / 2, sy / 2], [e, .5, 1]]) { q.save(); q.scale(a, b); q.translate(kol * 512, rz * 256); q.beginPath(); q.rect(0, 0, 512, 256); q.clip(); }
    const sc = elE(['#cfc8ba', '#bdb5a8', '#a9a49b', '#d8d2c5']); g.fillStyle = sc; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(50,44,38,.1)'; for (let y = 0; y < 256; y += 24) g.fillRect(0, y, 512, 1.6); for (let y = 0; y < 11; y++) for (const x of [14, 212, 300, 498]) g.fillRect(x + (y % 2) * 6 - 6, y * 24, 1.6, 24);
    wypuklosc(g, 8, 12, 496, 48, k); g.fillStyle = 'rgba(0,0,0,.35)'; g.font = "600 36px 'Barlow Semi Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 258, 39); g.fillStyle = t; g.fillText(n, 256, 37);
    for (const [a, w] of [[24, 176], [312, 176]]) { g.fillStyle = 'rgba(20,18,16,.6)'; g.fillRect(a - 7, 72, w + 14, 152); g.fillStyle = k; g.fillRect(a - 5, 74, w + 10, 148); wystawa(g, n, a, i * 2 + (a > 100 ? 1 : 0)); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(a, 78, w, 5); g.fillRect(a, 78, 4, 140); m.fillStyle = 'rgb(255,78,0)'; m.fillRect(a, 78, w, 140); }
    wypuklosc(g, 220, 70, 72, 186, k); g.fillStyle = '#2d2822'; g.fillRect(228, 78, 56, 156); g.fillStyle = 'rgba(255,220,160,.28)'; g.fillRect(228, 78, 56, 60); m.fillStyle = 'rgb(255,86,0)'; m.fillRect(228, 78, 56, 156); g.fillStyle = '#d9d4c4'; g.fillRect(278, 150, 3, 28); g.fillStyle = '#f4f1e6'; g.fillRect(238, 128, 22, 13); g.fillStyle = '#8a2a22'; g.fillRect(240, 131, 18, 2); g.fillRect(240, 135, 12, 2); g.fillStyle = '#6d675e'; g.fillRect(0, 232, 214, 24); g.fillRect(298, 232, 214, 24); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 232, 214, 2); g.fillRect(298, 232, 214, 2);
    if (i % 5) for (const a of [24, 312]) { wystawa(e, n, a, i * 2 + (a > 100 ? 1 : 0)); const q = e.createLinearGradient(0, 78, 0, 218); q.addColorStop(0, '#ffe9c0'); q.addColorStop(1, '#b08a58'); e.globalCompositeOperation = 'multiply'; e.fillStyle = q; e.fillRect(a, 78, 176, 140); e.globalCompositeOperation = 'source-over'; } e.fillStyle = '#ffdca0'; e.font = "600 36px 'Barlow Semi Condensed',sans-serif"; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(n, 256, 37); for (const q of [g, m, e]) q.restore(); });
  const mt = tekstura(M); mt.encoding = THREE.LinearEncoding; return { map: tekstura(c), emissiveMap: tekstura(E), maska: mt };
}
/* pojedyncze okna, drzwi i brama do domków */
function texOkna() {
  const c = plotno(2048, 512), g = c.getContext('2d'), M = plotno(1024, 256), m = M.getContext('2d'); _ze = 71; g.scale(2, 2); m.fillStyle = '#000'; m.fillRect(0, 0, 1024, 256); g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, 256, 256); oknoR(g, m, 10, 10, 236, 236, '#fbfbf8', 2, 0); g.save(); g.translate(256, 0); m.save(); m.translate(256, 0); g.fillStyle = '#4d311f'; g.fillRect(0, 0, 256, 256); oknoR(g, m, 10, 10, 236, 236, '#5a3a24', 2, .32); g.restore(); m.restore();
  g.fillStyle = '#5d3a22'; g.fillRect(512, 0, 256, 256); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${lsE() < .5 ? '40,24,14' : '150,104,66'},.12)`; g.fillRect(512 + lsE() * 256, 0, lzE(1, 5), 256); } for (const [x, y, w, h] of [[30, 128, 88, 108], [138, 128, 88, 108]]) { g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(512 + x, y, w, h); g.fillStyle = '#7d5232'; g.fillRect(512 + x + 6, y + 5, w - 10, h - 9); } g.save(); g.translate(512, 0); m.save(); m.translate(512, 0); oknoR(g, m, 34, 24, 188, 88, '#7d5232', 2, 0); g.restore(); m.restore(); g.fillStyle = '#e2cf8a'; g.fillRect(732, 116, 11, 30);
  g.fillStyle = '#e4e3de'; g.fillRect(768, 0, 256, 256); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(70,70,70,.4)'; g.fillRect(768, i * 43, 256, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(768, i * 43 + 3, 256, 3); for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(80,80,80,.16)'; g.fillRect(778 + j * 62, i * 43 + 10, 50, 25); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(780 + j * 62, i * 43 + 13, 47, 21); } }
  const e = plotno(512, 128), h = e.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 512, 128); h.fillStyle = '#ffd48a'; h.fillRect(8, 8, 112, 112); const mt = tekstura(M, false); mt.encoding = THREE.LinearEncoding; return { map: tekstura(c, false), emissiveMap: tekstura(e, false), maska: mt };
}
/* kuta balustrada: pręty, zawijasy i poręcz */
function texKrata() { const c = plotno(256, 128), g = c.getContext('2d'); g.clearRect(0, 0, 256, 128); g.strokeStyle = g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 11); g.fillRect(0, 112, 256, 9); for (let i = 0; i < 8; i++) { const x = i * 32 + 16; g.fillRect(x - 3, 8, 6, 108); g.lineWidth = 5; for (const zn of [-1, 1]) { g.beginPath(); g.arc(x + zn * 8, 38, 7, 0, TAU); g.stroke(); g.beginPath(); g.arc(x + zn * 8, 88, 7, 0, TAU); g.stroke(); } } const t = tekstura(c); t.premultiplyAlpha = false; return t; }
function balustrada(R, kol, x, y, z, w, h, d) { const P = partia('krata', R.x, R.z), n = w / 1.3, b = [[[x + w / 2, z], [x - w / 2, z], n], [[x - w / 2, z], [x - w / 2, z + d], d / 1.3], [[x + w / 2, z + d], [x + w / 2, z], d / 1.3]]; for (const [p, q, u] of b) P.czworokat(R.p(p[0], y, p[1]), R.p(q[0], y, q[1]), R.p(q[0], y + h, q[1]), R.p(p[0], y + h, p[1]), kol, [0, 0, u, 0, u, 1, 0, 1]); }
/* płócienna markiza w pasy nad witryną */
function markiza(R, x, y, z, w, kol) { const P = partia('mur', R.x, R.z), n = Math.max(4, Math.round(w / .42)), dl = 1.15, sp = .62; for (let i = 0; i < n; i++) { const a = x + w / 2 - i * w / n, b = a - w / n, k = i % 2 ? 0xf4f0e6 : kol; P.czworokat(R.p(a, y - sp, z - dl), R.p(b, y - sp, z - dl), R.p(b, y, z), R.p(a, y, z), k, undefined, R.n(0, .85, -.5)); P.czworokat(R.p(b, y - sp - .02, z - dl), R.p(a, y - sp - .02, z - dl), R.p(a, y - .02, z), R.p(b, y - .02, z), odcien(k, .6), undefined, R.n(0, -.85, .5)); P.czworokat(R.p(a, y - sp - .2, z - dl), R.p(b, y - sp - .2, z - dl), R.p(b, y - sp, z - dl), R.p(a, y - sp, z - dl), k); P.czworokat(R.p(b, y - sp - .2, z - dl + .01), R.p(a, y - sp - .2, z - dl + .01), R.p(a, y - sp, z - dl + .01), R.p(b, y - sp, z - dl + .01), odcien(k, .7)); } }
