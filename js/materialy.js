/* ============================================================
   MATERIAŁY — tekstury rysowane w pamięci, śnieg w shaderach
   i „Partia”: sklejanie tysięcy drobnych brył w kilka siatek.
   ============================================================ */
'use strict';
const POGODA = {            // wspólne dla wszystkich materiałów
  uSnieg: { value: 0 }, uMokro: { value: 0 }, uMapa: { value: null }, uBiel: { value: new THREE.Color(0.86, 0.9, 0.97) }
};
const SWIAT_X = 1500, SWIAT_Z = 1400;       // obszar mapy śniegu na jezdniach (m)
const MAPA_N = 1024;
let mapaSniegu = null;
const kolLin = h => new THREE.Color(h).convertSRGBToLinear();
const _kolCache = {};
const rgb = h => (Array.isArray(h) ? h : (_kolCache[h] || (_kolCache[h] = (c => [c.r, c.g, c.b])(kolLin(h)))));
const odcien = (h, m) => rgb(h).map(v => v * m);

function plotno(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
function tekstura(c, powt) {
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  if (powt !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/* śnieg osiada na wszystkim, co jest zwrócone ku górze */
function zeSniegiem(m, droga, korona) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, POGODA);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSn; varying vec3 vWp;' + (droga ? 'attribute vec2 aBok; varying vec2 vBok;' : '') + (korona ? 'varying vec3 vLn;' : ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 nS = objectNormal; vec4 pS = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          nS = mat3(instanceMatrix) * nS; pS = instanceMatrix * pS;
        #endif
        vSn = normalize(mat3(modelMatrix) * nS).y; vWp = (modelMatrix * pS).xyz;` + (droga ? 'vBok = aBok;' : '') + (korona ? 'vLn = normalize(mat3(modelMatrix) * nS);' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vSn; varying vec3 vWp; uniform float uSnieg, uMokro; uniform vec3 uBiel; uniform sampler2D uMapa;
        ${droga ? 'varying vec2 vBok;' : ''} ${korona ? 'varying vec3 vLn;' : ''}
        float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float szum(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nSn = szum(vWp.xz * 1.7) * .6 + szum(vWp.xz * 6.) * .4;
        ${korona ? `float li = szum(vWp.xz * 3. + vWp.y * 2.); diffuseColor.rgb *= .8 + .28 * li; if (vColor.g > vColor.r * 1.02) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.35, .55, .1))), diffuseColor.rgb, .7); if (vColor.g > vColor.r * 1.02) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.32,.3) * (.5 + .6 * li), uSnieg * (vColor.b > vColor.g * .285 ? .25 : .7)); float dg = 1.;` : ''}
        ${droga ? `
        diffuseColor.rgb *= 1. - .5 * uMokro * (.75 + .25 * szum(vWp.xz * .25));
        float lv = texture2D(uMapa, vec2(vWp.x / ${SWIAT_X}. + .5, vWp.z / ${SWIAT_Z}. + .5)).r;
        float ab = abs(vBok.x);
        float slad = vBok.y < -.5 ? .35 : 1. - smoothstep(.12, .42, min(abs(ab - vBok.y + .78), abs(ab - vBok.y - .78)));
        float sn = uSnieg * smoothstep(.32, .62, lv - slad * .42 + (nSn - .5) * .75);
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .3 * uSnieg), uBiel * (.8 + .2 * nSn), sn * .93);`
        : `float sn = uSnieg * smoothstep(.32, .7, vSn + (nSn - .5) * ${korona ? '1.1' : '.35'}) ${korona ? '* .7' : ''};
        diffuseColor.rgb = mix(diffuseColor.rgb, uBiel * (.9 + .1 * nSn), sn);`}`);
  };
  if (korona) { const st = m.onBeforeCompile; m.onBeforeCompile = s => { st(s); s.fragmentShader = s.fragmentShader.replace(/\( gl_FrontFacing \) \? vLightFront : vLightBack/g, '( vLightFront + vLightBack * .7 )').replace(/gl_FrontFacing/g, 'true').replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1. + .7 * smoothstep(30., 200., distance(cameraPosition, vWp)); if (diffuseColor.a < .42) discard; diffuseColor.a = 1.;'); }; }
  m.customProgramCacheKey = () => (droga ? 'droga' : korona ? 'korona' : 'snieg');
  return m;
}

/* ---------- partia: wspólna siatka dla wielu brył ---------- */
class Partia {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.b = null; this.i = []; }
  czworokat(a, b, c, d, kol, uv, norm) {
    const k = this.p.length / 3, r = rgb(kol === undefined ? 0xffffff : kol);
    let n = norm;
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    }
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(r[0], r[1], r[2]); }
    uv = uv || [0, 0, 1, 0, 1, 1, 0, 1]; this.u.push(...uv);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  trojkat(a, b, c, kol, uv) { this.czworokat(a, b, c, c, kol, uv || [0, 0, 1, 0, .5, 1, .5, 1]); }
  siatka(geo, mac, kol) {
    const g = geo, k = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, r = kol === undefined ? null : rgb(kol);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mac);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mac); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      if (C) this.c.push(C.getX(i) * (r ? r[0] : 1), C.getY(i) * (r ? r[1] : 1), C.getZ(i) * (r ? r[2] : 1)); else this.c.push(...(r || [1, 1, 1]));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(k + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(k + i);
  }
  geometria() {
    const g = new THREE.BufferGeometry(), f = (t, n) => new THREE.Float32BufferAttribute(t, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3));
    if (this.b) g.setAttribute('aBok', f(this.b, 2));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); return g;
  }
}
/* partie dzielone na sektory, żeby karta graficzna pomijała to, czego nie widać */
const SEKTOR = 190, partie = new Map();
function partia(mat, x, z) {
  const k = mat + '|' + Math.floor(x / SEKTOR) + '|' + Math.floor(z / SEKTOR);
  if (!partie.has(k)) partie.set(k, new Partia());
  return partie.get(k);
}
const CIEN_RZUCAJA = new Set(['mur', 'kamienica', 'blok', 'cegla', 'biuro', 'parter', 'dachowka', 'metal', 'okno']);
function wstawPartie(grupa) {
  for (const [k, p] of partie) {
    if (!p.i.length) continue;
    const nm = k.split('|')[0], m = p.mesh = new THREE.Mesh(p.geometria(), MAT[nm]);
    m.castShadow = CIEN_RZUCAJA.has(nm); m.receiveShadow = nm !== 'znak' && nm !== 'poswiata'; m.matrixAutoUpdate = false;
    if (nm === 'linie') m.renderOrder = 1;
    if (nm === 'poswiata') { m.renderOrder = 3; swiat.poswiaty.push(m); m.visible = false; }
    grupa.add(m);
  }
  partie.clear();
}

/* ---------- tekstury ---------- */
function ziarnuj(g, w, h, n, kolory, r) { for (let i = 0; i < n; i++) { g.fillStyle = losEl(kolory); const s = losuj(r * .5, r); g.fillRect(Math.random() * w, Math.random() * h, s, s); } }
function texAsfalt() {
  const c = plotno(512), g = c.getContext('2d');
  g.fillStyle = '#5b5d60'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = losuj(40, 120), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, Math.random() < .5 ? 'rgba(40,42,45,.16)' : 'rgba(130,130,128,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  ziarnuj(g, 512, 512, 22000, ['rgba(30,31,34,.5)', 'rgba(150,150,146,.35)', 'rgba(90,92,95,.6)', 'rgba(60,61,64,.6)'], 2.6);
  g.strokeStyle = 'rgba(30,31,33,.55)'; g.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) { let x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += losuj(-26, 26), y += losuj(4, 26)); g.stroke(); }
  return tekstura(c);
}
function texKostka() {
  const c = plotno(256), g = c.getContext('2d'); g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const v = 150 + Math.random() * 28 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x * 64 - (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29); }
  ziarnuj(g, 256, 256, 2200, ['rgba(80,78,74,.25)', 'rgba(220,218,210,.2)'], 2.5); return tekstura(c);
}
function texTrawa() {
  const c = plotno(512), g = c.getContext('2d'); g.fillStyle = '#c4c9b4'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 15000; i++) { const v = 150 + Math.random() * 100 | 0; g.strokeStyle = `rgba(${v},${v},${v - 34 | 0},.5)`; const x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + losuj(-3, 3), y - losuj(3, 9)); g.stroke(); }
  return tekstura(c);
}
/* elewacja: 4 × 4 pola okienne; zwraca też mapę świecących okien na noc */
function texElewacja(rys) {
  const c = plotno(1024), g = c.getContext('2d'), e = plotno(512), h = e.getContext('2d');
  g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 1024, 1024); ziarnuj(g, 1024, 1024, 9000, ['rgba(120,115,105,.07)', 'rgba(255,255,255,.2)'], 6);
  h.fillStyle = '#000'; h.fillRect(0, 0, 512, 512); h.scale(.5, .5);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.save(); g.translate(x * 256, y * 256); const o = rys(g, x, y); g.restore();
    if (Math.random() < .42) { h.fillStyle = losEl(['#ffd890', '#ffe6b8', '#ffcf7a', '#dfe8ff']); for (const [a, b, w, k] of o) h.fillRect(x * 256 + a, y * 256 + b, w, k); }
  }
  return { map: tekstura(c), emissiveMap: tekstura(e) };
}
function szyba(g, x, y, w, h, rama, podz) {
  g.fillStyle = 'rgba(60,55,48,.28)'; g.fillRect(x - 6, y - 4, w + 14, h + 12);
  g.fillStyle = rama; g.fillRect(x - 5, y - 5, w + 10, h + 10);
  const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#3c4c5c'); q.addColorStop(.45, '#7d93a6'); q.addColorStop(.55, '#50626f'); q.addColorStop(1, '#2a3540'); g.fillStyle = q; g.fillRect(x, y, w, h);
  if (Math.random() < .55) { g.fillStyle = 'rgba(244,240,230,.62)'; g.fillRect(x, y, w * .2, h); g.fillRect(x + w * .8, y, w * .2, h); }
  g.fillStyle = rama; for (let i = 1; i < podz; i++) g.fillRect(x + w * i / podz - 3, y, 6, h);
}
function texKamienica() {
  return texElewacja((g, x, y) => { const w = 112, h = 156, a = 72, b = 52;
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(a - 18, b - 18, w + 36, h + 34); g.fillStyle = 'rgba(90,80,70,.22)'; g.fillRect(a - 18, b + h + 14, w + 36, 5);
    if (y % 2) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(a - 24, b - 18); g.lineTo(a + w / 2, b - 42); g.lineTo(a + w + 24, b - 18); g.fill(); g.strokeStyle = 'rgba(90,80,70,.35)'; g.lineWidth = 3; g.stroke(); }
    else { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(a - 26, b - 30, w + 52, 12); }
    szyba(g, a, b, w, h, '#fbfaf6', 2); g.fillStyle = '#fbfaf6'; g.fillRect(a, b + 48, w, 6);
    g.fillStyle = 'rgba(110,100,90,.16)'; g.fillRect(0, 246, 256, 7); return [[a, b, w, h]]; });
}
function texBlok() {
  return texElewacja((g, x, y) => {
    g.strokeStyle = 'rgba(90,90,90,.3)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
    if (x === 1) { g.fillStyle = 'rgba(70,74,80,.55)'; g.fillRect(18, 34, 220, 214); szyba(g, 36, 60, 90, 186, '#f4f4f2', 1); szyba(g, 140, 60, 80, 110, '#f4f4f2', 1); return [[36, 60, 90, 186]]; }
    const w = x === 3 ? 90 : 142, a = 128 - w / 2; szyba(g, a, 70, w, 118, '#f6f6f4', x === 3 ? 1 : 2); g.fillStyle = 'rgba(120,120,120,.5)'; g.fillRect(a - 8, 200, w + 16, 6); return [[a, 70, w, 118]]; });
}
function texCegla() {
  return texElewacja((g, x, y) => {
    for (let r = 0; r < 24; r++) for (let k = -1; k < 11; k++) { const v = losuj(.82, 1.08); g.fillStyle = `rgb(${168 * v | 0},${84 * v | 0},${62 * v | 0})`; g.fillRect(k * 25.6 + (r % 2) * 12.8, r * 10.67 + 1, 24, 9); }
    g.fillStyle = '#8f3f2c'; g.beginPath(); g.arc(128, 78, 58, Math.PI, 0); g.fill(); szyba(g, 78, 66, 100, 134, '#efe9dc', 2); return [[78, 66, 100, 134]]; });
}
function texBiuro() {
  return texElewacja((g, x, y) => {
    const q = g.createLinearGradient(0, 0, 256, 256); q.addColorStop(0, '#86a9bd'); q.addColorStop(.5, losEl(['#c2d8e2', '#a9c6d5'])); q.addColorStop(1, '#5f8197'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#dfe4e6'; g.fillRect(0, 214, 256, 42); g.fillRect(0, 0, 9, 256); g.fillRect(124, 0, 7, 214); return [[12, 4, 110, 206], [134, 4, 118, 206]]; });
}
const SKLEPY = [['Piekarnia', '#8a4b1f', '#fff3dc'], ['Apteka', '#0c7a4b', '#ffffff'], ['Kwiaciarnia', '#b0376c', '#fff0f6'], ['Księgarnia', '#1f4e79', '#ffffff'], ['Fryzjer', '#303338', '#ffe27a'],
  ['Warzywa i owoce', '#3f7d20', '#ffffff'], ['Cukiernia', '#7b3f61', '#ffe9f3'], ['Pierogarnia', '#a62c21', '#fff4e2'], ['Optyk', '#0f5e7e', '#ffffff'], ['Rowery', '#d2571c', '#ffffff'], ['Kawiarnia', '#4a332a', '#f7e7cf'],
  ['Obuwie', '#5c5346', '#ffffff'], ['Lodziarnia', '#e08fa8', '#5a1f36'], ['Sklep spożywczy', '#b01e23', '#ffffff'], ['Poczta', '#c8181f', '#ffd400'], ['Bank', '#163a6b', '#ffffff']];
function texParter() {
  const c = plotno(2048, 1024), g = c.getContext('2d');
  SKLEPY.forEach(([n, k, t], i) => { const x = (i % 4) * 512, y = (i >> 2) * 256; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 256); g.clip();
    g.fillStyle = losEl(['#d9d3c6', '#c9c2b6', '#b9b4ab', '#e1ddd2']); g.fillRect(0, 0, 512, 256);
    g.fillStyle = k; g.fillRect(0, 14, 512, 46); g.fillStyle = t; g.font = "600 36px 'Barlow Semi Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 256, 39);
    for (const [a, w] of [[24, 176], [312, 176]]) { szyba(g, a, 78, w, 140, k, 1); for (let s = 0; s < 7; s++) { g.fillStyle = losEl(['#e8c27a', '#c96f4a', '#8fb38a', '#e9e4d6', '#7a94b8', '#d88fa0']); const h = losuj(14, 40); g.fillRect(a + 10 + s * (w - 20) / 7, 214 - h, 16, h); } }
    szyba(g, 224, 78, 64, 172, k, 1); g.fillStyle = 'rgba(80,75,68,.8)'; g.fillRect(0, 232, 210, 24); g.fillRect(302, 232, 210, 24);
    if (i % 3 === 0) for (let s = 0; s < 16; s++) { g.fillStyle = s % 2 ? '#fff' : k; g.fillRect(s * 32, 60, 32, 16); }
    g.restore(); });
  const e = plotno(1024, 512), h = e.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 1024, 512); h.fillStyle = '#ffdca0';
  for (let i = 0; i < 16; i++) if (i % 5) { const x = (i % 4) * 256, y = (i >> 2) * 128; h.fillRect(x + 12, y + 39, 88, 70); h.fillRect(x + 156, y + 39, 88, 70); h.fillRect(x, y + 7, 256, 23); }
  return { map: tekstura(c), emissiveMap: tekstura(e) };
}
function texDachowka() {
  const c = plotno(256), g = c.getContext('2d'); g.fillStyle = '#d8d4d0'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const v = 196 + Math.random() * 56 | 0; g.fillStyle = `rgb(${v},${v},${v})`; const a = x * 32 + (y % 2) * 16, b = y * 32; g.beginPath(); g.moveTo(a + 1, b); g.lineTo(a + 31, b); g.lineTo(a + 31, b + 20); g.quadraticCurveTo(a + 16, b + 38, a + 1, b + 20); g.fill(); g.fillStyle = 'rgba(40,30,25,.3)'; g.fillRect(a, b, 32, 4); }
  return tekstura(c);
}
/* okna, drzwi, brama garażowa — pojedyncze elementy do domków */
const ELEMENTY = { okno2: 0, okno1: 1, drzwi: 2, garaz: 3 };
function texOkna() {
  const c = plotno(1024, 256), g = c.getContext('2d'); szyba(g, 14, 14, 228, 228, '#fbfbf8', 2); g.save(); g.translate(256, 0); szyba(g, 14, 14, 228, 228, '#5a3a24', 1); g.restore();
  g.fillStyle = '#6b4326'; g.fillRect(512, 0, 256, 256); g.fillStyle = '#7d5232'; for (const [x, y, w, h] of [[34, 24, 188, 90], [34, 136, 188, 96]]) g.fillRect(512 + x, y, w, h); g.fillStyle = '#d9c27a'; g.fillRect(724, 122, 12, 26); szyba(g, 580, 34, 120, 66, '#7d5232', 1);
  g.fillStyle = '#e4e3de'; g.fillRect(768, 0, 256, 256); g.fillStyle = 'rgba(90,90,90,.35)'; for (let i = 1; i < 6; i++) g.fillRect(768, i * 43, 256, 4);
  const e = plotno(512, 128), h = e.getContext('2d'); h.fillStyle = '#000'; h.fillRect(0, 0, 512, 128); h.fillStyle = '#ffd48a'; h.fillRect(8, 8, 112, 112);
  return { map: tekstura(c, false), emissiveMap: tekstura(e, false) };
}
function texPoswiata() { const c = plotno(128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,140,.62)'); q.addColorStop(.5, 'rgba(255,200,120,.2)'); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tekstura(c, false); }

const MAT = {};
function przygotujMaterialy() {
  const L = o => zeSniegiem(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)));
  const dane = new Uint8Array(MAPA_N * MAPA_N).fill(205);
  mapaSniegu = new THREE.DataTexture(dane, MAPA_N, MAPA_N, THREE.LuminanceFormat); mapaSniegu.magFilter = mapaSniegu.minFilter = THREE.LinearFilter; mapaSniegu.needsUpdate = true; POGODA.uMapa.value = mapaSniegu;
  MAT.droga = zeSniegiem(new THREE.MeshStandardMaterial({ vertexColors: true, map: texAsfalt(), roughness: .92, metalness: 0, envMapIntensity: .55 }), true);
  MAT.linie = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), true);
  MAT.kostka = L({ map: texKostka() }); MAT.teren = L({ map: texTrawa() }); MAT.mur = L({}); MAT.metal = L({});
  const noc = t => L(Object.assign({ emissive: 0xffffff, emissiveIntensity: 0 }, t));
  MAT.kamienica = noc(texKamienica()); MAT.blok = noc(texBlok()); MAT.cegla = noc(texCegla()); MAT.biuro = noc(texBiuro()); MAT.parter = noc(texParter()); MAT.okno = noc(texOkna());
  MAT.dachowka = L({ map: texDachowka() });
  MAT.lampa = new THREE.MeshBasicMaterial({ color: 0xd8d6cf });
  MAT.poswiata = new THREE.MeshBasicMaterial({ map: texPoswiata(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  MAT.woda = new THREE.MeshStandardMaterial({ color: kolLin(0x35524f), roughness: .07, metalness: .05, envMapIntensity: 1.15, normalMap: texFale(), normalScale: new THREE.Vector2(.2, .2), transparent: true, opacity: .9 });
  MAT.znak = new THREE.MeshLambertMaterial({ alphaTest: .5 }); MAT.znakTyl = new THREE.MeshLambertMaterial({ color: 0, emissive: kolLin(0x7d8287), emissiveIntensity: .7, alphaTest: .5 });
  MAT.tablica = new THREE.MeshLambertMaterial({ vertexColors: false });
  MAT.lisc = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true })); { const t = texLisci(); MAT.korona = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: t, side: THREE.DoubleSide }), false, true); MAT.cienLisci = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .42, side: THREE.DoubleSide }); }
}
const MAT_NOCNE = ['kamienica', 'blok', 'cegla', 'biuro', 'parter', 'okno'];
/* ---------- mapa zaśnieżenia jezdni ---------- */
function pikselSniegu(x, z) { return [Math.round((x / SWIAT_X + .5) * MAPA_N), Math.round((z / SWIAT_Z + .5) * MAPA_N)]; }
function maluSnieg(x, z, r, v) {
  const [a, b] = pikselSniegu(x, z), D = mapaSniegu.image.data, R = Math.ceil(r);
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (i * i + j * j > r * r) continue; const k = (b + j) * MAPA_N + a + i; if (k >= 0 && k < D.length && D[k] > v) D[k] = v; }
}
function poziomSniegu(x, z) { const [a, b] = pikselSniegu(x, z); return (mapaSniegu.image.data[b * MAPA_N + a] || 0) / 255 * POGODA.uSnieg.value; }
