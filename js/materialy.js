/* ============================================================
   MATERIAŁY — tekstury rysowane w pamięci, śnieg w shaderach
   i „Partia”: sklejanie tysięcy drobnych brył w kilka siatek.
   ============================================================ */
'use strict';
const POGODA = {            // wspólne dla wszystkich materiałów
  uSnieg: { value: 0 }, uMokro: { value: 0 }, uKaluze: { value: 0 }, uWiatr: { value: 0 }, uCzas: { value: 0 }, uMapa: { value: null }, uBiel: { value: new THREE.Color(0.86, 0.9, 0.97) },
  uChm: { value: null }, uChP: { value: new THREE.Vector3(0, 0, 0) }   // cienie chmur: wzór i przesunięcie, z = siła (0 wyłącza)
};
/* cienie chmur płyną po ulicach i polach. Wzór powtarza się co 1400 m, brzegi są miękkie, a słońce przygasa najwyżej o połowę */
const CHMURY = {
  dl: 1400, x: 310, z: 120,
  wzor() {
    const N = 256, D = new Uint8Array(N * N * 4), los = _lcg(733), T = [5, 11, 23, 47].map(k => { const a = new Float32Array(k * k); for (let i = 0; i < a.length; i++) a[i] = los(); return [k, a]; }), w = [.5, .27, .15, .08];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; T.forEach(([k, a], n) => { const u = x / N * k, t = y / N * k, i = Math.floor(u), j = Math.floor(t), f = gladko(0, 1, u - i), g = gladko(0, 1, t - j), q = (b, c) => a[((c % k) * k) + b % k]; v += w[n] * lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); }); const c = Math.round(255 * gladko(.49, .6, v)), o = (y * N + x) * 4; D[o] = D[o + 1] = D[o + 2] = c; D[o + 3] = 255; }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; this.D = D; this.N = N; return t;
  },
  /* jak mocno w tym miejscu świeci słońce: 1 = w pełni */
  slonce(x, z) { const N = this.N, P = POGODA.uChP.value; if (!N || !P.z) return 1; const u = (x + P.x) / this.dl * N - .5, w = (z + P.y) / this.dl * N - .5, i = Math.floor(u), j = Math.floor(w), q = (a, b) => this.D[((((b % N) + N) % N) * N + ((a % N) + N) % N) * 4]; return 1 - P.z / 255 * lerp(lerp(q(i, j), q(i + 1, j), u - i), lerp(q(i, j + 1), q(i + 1, j + 1), u - i), w - j); },
  krok(dt) { this.x = (this.x + dt * 4.2) % this.dl; this.z = (this.z + dt * 2.6) % this.dl; POGODA.uChP.value.set(this.x, this.z, !pogoda.noc && pogoda.rodzaj === 'slonce' && zapis.ust.jakosc !== 'niska' ? .6 : 0); },
  /* wstawia cień do programu, który zna miejsce w świecie (wp) */
  wSzkle(f, wp) {
    return f.replace('void main() {', `uniform sampler2D uChm; uniform vec3 uChP;\nfloat cienChm(){ return uChP.z > 0. ? 1. - uChP.z * texture2D(uChm, (${wp} + uChP.xy) / 1400.).r : 1.; }\nvoid main() {`)
      .replace('getShadowMask()', 'getShadowMask() * cienChm()').replace('#include <lights_fragment_begin>', () => THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color *= cienChm();'));
  }
};
const SWIAT_X = 1500, SWIAT_Z = 1400;       // obszar mapy śniegu na jezdniach (m)
const MAPA_N = 1024;
let mapaSniegu = null;
const kolLin = h => new THREE.Color(h).convertSRGBToLinear();
const _kolCache = {};
const rgb = h => (Array.isArray(h) ? h : (_kolCache[h] || (_kolCache[h] = (c => [c.r, c.g, c.b])(kolLin(h)))));
/* farba i dachówka na dworze są przykurzone i wypłowiałe: kolory powyżej progu od tracą część nasycenia */
const stonuj = (k, od, ile) => { if (!k) return k; const r = k >> 16 & 255, g = k >> 8 & 255, b = k & 255, M = Math.max(r, g, b), s = (M - Math.min(r, g, b)) / M; if (s < od) return k; const t = (s - od) * ile, l = r * .3 + g * .59 + b * .11, f = v => Math.round(v + (l - v) * t); return f(r) << 16 | f(g) << 8 | f(b); };
const odcien = (h, m) => rgb(h).map(v => v * m);

function plotno(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
function tekstura(c, powt) {
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  if (powt !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/* obrazek z wyciętym tłem (liście, trawa, siatka): pod przezroczyste miejsca wlewa się kolor sąsiednich punktów,
   więc krawędzie nie mają jasnych ani ciemnych obwódek. Płótno nie umie zapisać koloru bez krycia, dlatego do karty trafiają surowe dane */
function wycinanka(c, anizo) {
  const W = c.width, H = c.height, s = 16, w = Math.ceil(W / s), h = Math.ceil(H / s), I = c.getContext('2d').getImageData(0, 0, W, H), d = I.data; let S = new Float32Array(w * h * 4), pusto = 0;
  for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4; x < W; x++, i += 4) { const a = d[i + 3]; if (a < 60) continue; const k = ((y / s | 0) * w + (x / s | 0)) * 4; S[k] += d[i] * a; S[k + 1] += d[i + 1] * a; S[k + 2] += d[i + 2] * a; S[k + 3] += a; }
  for (let k = 0; k < S.length; k += 4) if (S[k + 3]) { S[k] /= S[k + 3]; S[k + 1] /= S[k + 3]; S[k + 2] /= S[k + 3]; S[k + 3] = 1; } else pusto++;
  for (let n = 0; pusto && pusto < w * h && n < 200; n++) { const N = S.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; if (S[k + 3]) continue; let q = 0, r = 0, g = 0, b = 0; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const m = (Y * w + X) * 4; if (S[m + 3]) { q++; r += S[m]; g += S[m + 1]; b += S[m + 2]; } } if (q) { N[k] = r / q; N[k + 1] = g / q; N[k + 2] = b / q; N[k + 3] = 1; pusto--; } } S = N; }
  for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4; x < W; x++, i += 4) if (d[i + 3] < 24) { const k = ((y / s | 0) * w + (x / s | 0)) * 4; d[i] = S[k]; d[i + 1] = S[k + 1]; d[i + 2] = S[k + 2]; }
  const t = new THREE.Texture(I); t.encoding = THREE.sRGBEncoding; t.anisotropy = anizo || 8; t.premultiplyAlpha = false; t.needsUpdate = true; return t;
}
/* prawdziwy kolor pól i łąk z satelity (tylko Łódź); w = 0 wyłącza */
const BARWY = { t: { value: null }, p: { value: new THREE.Vector4(0, 0, 0, 0) } };
/* śnieg osiada na wszystkim, co jest zwrócone ku górze */
/* korona: true = zioła i trzciny, 'drzewo' = drzewa, 'obraz' = obrazki dalekich drzew */
function zeSniegiem(m, droga, korona) {
  const drzewo = typeof korona === 'string';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, POGODA); if (droga) s.uniforms.uMiasto = ODBICIA.uMiasto;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSn; varying vec3 vWp;' + (droga ? 'attribute vec2 aBok; varying vec2 vBok;' : '') + (korona ? 'varying vec3 vLn; uniform float uWiatr, uCzas;' : '') + (drzewo ? 'varying vec3 vPor;' : ''))
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 nS = objectNormal; vec4 pS = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          nS = mat3(instanceMatrix) * nS; pS = instanceMatrix * pS;
        #endif
        vSn = normalize(mat3(modelMatrix) * nS).y; vWp = (modelMatrix * pS).xyz;` + (drzewo ? `vPor = vec3(.5, 0., 0.);
        #ifdef USE_INSTANCING
          { vec4 oD = modelMatrix * vec4(instanceMatrix[3].xyz, 1.); vPor.x = fract(oD.x * .7131 + oD.z * .5177); ${korona === 'obraz' ? '' : 'if (abs(length(instanceMatrix[0].xyz) - 1.) < .0003) vPor.y = 4.;'} }
          #ifdef USE_INSTANCING_COLOR
            if (instanceColor.z > 5.) { vPor.z = 1.; vColor.z *= (instanceColor.z - 10.) / instanceColor.z; }
          #endif
        #endif
        ` : '') + (droga ? 'vBok = aBok;' : '') + (korona ? `vLn = normalize(mat3(modelMatrix) * nS);
        /* na wietrze korony się kołyszą, a pnie przy ziemi stoją */
        if (uWiatr > 0.) { float wW = uWiatr * .0055 * max(0., transformed.y) * min(transformed.y, 9.); transformed.x += wW * (.5 + sin(uCzas * 1.7 + vWp.x * .21 + vWp.z * .13) + .4 * sin(uCzas * 4.1 + vWp.z * .6 + position.y)); transformed.z += wW * .6 * sin(uCzas * 1.3 + vWp.z * .19 + position.y * .3); }` : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vSn; varying vec3 vWp; uniform float uSnieg, uMokro, uKaluze, uCzas, uKamD; uniform vec3 uBiel; uniform sampler2D uMapa;
        ${droga ? 'varying vec2 vBok;' : ''} ${korona ? 'varying vec3 vLn;' : ''} ${drzewo ? 'varying vec3 vPor;' : ''}
        float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        float szum(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        ${PORA_GLSL}
        ${droga ? `uniform samplerCube uMiasto;
        /* kręgi od kropli na wodzie */
        vec2 kregi(vec2 p){ vec2 o = vec2(0.); for (int i = 0; i < 2; i++) { float n = float(i); vec2 q = p * (1.7 + .8 * n) + n * 7.3, c = floor(q); float h = h2(c + n * 3.1), w = fract(uCzas * (1.1 + h * .6) + h * 9.); vec2 s = fract(q) - .5 - (vec2(h2(c + 1.3), h2(c + 2.9)) - .5) * .45; float r = length(s), e = r - w * .3; o += s / max(r, .02) * sin(e * 60.) * (1. - smoothstep(0., .07, abs(e))) * (1. - w); } return o; }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nSn = szum(vWp.xz * 1.7) * .6 + szum(vWp.xz * 6.) * .4;
        ${korona ? `float li = szum(vWp.xz * 3. + vWp.y * 2.); diffuseColor.rgb *= .8 + .28 * li; if (vColor.g > vColor.r * 1.02) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.35, .55, .1))), diffuseColor.rgb, .7); ${korona === 'obraz' ? `{ float gatP = vPor.y, ziaP = 900., liscP = gatP > 1.5 && gatP < 2.5 ? 0. : step(diffuseColor.r * 1.04, diffuseColor.g); ${PORA_DRZEWO} }` : drzewo ? `{ /* gatunek widać po kawałku obrazka z liśćmi, a gałązki i kora zostają, jakie są */ vec3 tP = diffuseColor.rgb / max(vColor.rgb, vec3(.002)); float gatP = vUv.y > .5 ? (vUv.x > .5 ? 1. : 0.) : vUv.x > .75 ? max(3., vPor.y) : 2., ziaP = 74., liscP = vColor.g > vColor.r * 1.02 && gatP != 2. && (vUv.y > .25 || vUv.x < .5) && tP.r < tP.g * 1.24 ? 1. : 0.; ${PORA_DRZEWO}
        /* część liści już opadła, a wiosną jeszcze się nie rozwinęła */ if (liscP > .5 && gatP < 3.5 && uPora.x + uPora.y > 0. && szum(vUv * 92. + vPor.x * 40.) < (uPora.x > 0. ? .2 + .3 * fract(vPor.x * 5.7) : vPor.z > .5 ? .2 : .36)) diffuseColor.a = 0.; }` : 'if (uPora.x > 0. && vColor.g > vColor.r) { float rdP = smoothstep(.3, .75, szum(vWp.xz * 1.1 + 5.)); diffuseColor.rgb = mix(zielPory(diffuseColor.rgb, 1.), jasP(diffuseColor.rgb) * vec3(1.95, 1.02, .28), rdP * .8); } else if (uPora.y > 0.) diffuseColor.rgb = zielPory(diffuseColor.rgb, .9);'} if (vColor.g > vColor.r * 1.02) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.32,.3) * (.5 + .6 * li), uSnieg * (vColor.b > vColor.g * .285 ? .25 : .7)); float dg = 1.;` : ''}
        ${droga ? `
        /* +200: droga poza miastem, też bez studzienek */ bool wsiD = vBok.y > 150., eksD = !wsiD && vBok.y > 50.; float pasB = wsiD ? vBok.y - 200. : eksD ? vBok.y - 100. : vBok.y;
        #ifdef USE_MAP
        /* vBok.y: odległość środka pasa od osi; +100 oznacza drogę ekspresową: bez studzienek i prawie bez łat */ float dA = 1. / gl_FragCoord.w, blA = 1. - smoothstep(10., 42., dA), daA = 1. - smoothstep(35., 130., dA);
        /* drobne ziarno kruszywa z bliska i większe plamy, żeby wzór się nie powtarzał */
        vec3 zi = texture2D(map, vUv * 4.7 + .37).rgb; diffuseColor.rgb *= mix(1., clamp(dot(zi, vec3(1.)) * 2.95, .45, 1.7), .5 * blA);
        diffuseColor.rgb *= .9 + .2 * szum(vWp.xz * .11) + .08 * (szum(vWp.xz * .43 + 9.) - .5);
        /* wyjeżdżone koleiny i ciemniejszy ślad oleju między nimi */
        if (pasB > -.5) { float aK = abs(vBok.x), kol1 = min(abs(aK - pasB + .76), abs(aK - pasB - .76)); diffuseColor.rgb *= 1. + .1 * (1. - smoothstep(.12, .5, kol1)); diffuseColor.rgb *= 1. - .16 * (1. - smoothstep(.1, .42, abs(aK - pasB))) * (.5 + .7 * szum(vWp.xz * .7)); }
        /* łaty po naprawach ze smołą na brzegu, zalane pęknięcia i włazy studzienek */
        { vec2 kA = floor(vWp.xz / 13.), rA = vec2(h2(kA + 3.1), h2(kA + 7.7)); if (h2(kA) < (eksD ? .05 : .3)) { float an = rA.x * 3.14; mat2 mA = mat2(cos(an), -sin(an), sin(an), cos(an)); vec2 qA = mA * (vWp.xz - (kA + .5) * 13.) + (rA - .5) * 3., wA = vec2(.6 + rA.y * 2.4, .5 + rA.x * .9); vec2 eA = abs(qA) - wA + .05 * (szum(vWp.xz * 5.) - .5); float dL = max(eA.x, eA.y), wn = 1. - smoothstep(-.02, .02, dL); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(.7, 1.12, rA.y) * vec3(.99, 1., 1.02), wn * .85 * daA); diffuseColor.rgb *= 1. - .5 * daA * (1. - smoothstep(.015, .05, abs(dL + .01))); } }
        for (int w = 0; w < 2; w++) { float fw = float(w), bo = 17. - 6. * fw; vec2 kC = floor(vWp.xz / bo + fw * .37), rC = vec2(h2(kC + 21.3 + fw), h2(kC + 5.9 + fw)); if (h2(kC + 40. + fw) < (eksD ? .1 : .42)) { float an = rC.x * 6.28; vec2 qC = mat2(cos(an), -sin(an), sin(an), cos(an)) * (vWp.xz - (kC + .5 - fw * .37) * bo); float li = qC.y - (szum(vec2(qC.x * .55, rC.y * 90.)) - .5) * 1.7 - (szum(vec2(qC.x * 2.7, rC.x * 70.)) - .5) * .42 - (szum(vec2(qC.x * 11., rC.x * 40.)) - .5) * .09, ko = 1. - smoothstep(bo * .22, bo * .4, abs(qC.x) + .6 * rC.y); diffuseColor.rgb *= 1. - ko * (w == 0 ? .5 * daA * (1. - smoothstep(.02, .042, abs(li) + .02 * (szum(qC * 6.) - .5))) : .62 * blA * (1. - smoothstep(.002, .013 + .008 * szum(qC * 3.), abs(li)))); } }
        { vec2 kB = floor(vWp.xz / 31.); if (!eksD && !wsiD && h2(kB + 11.) < .55) { vec2 qB = vWp.xz - (kB + .5) * 31. - (vec2(h2(kB + 1.7), h2(kB + 4.2)) - .5) * 24.; float rB = length(qB); if (rB < .5) { float kr = step(.5, fract(qB.x * 11.)) * step(.5, fract(qB.y * 11.)); vec3 zel = vec3(.075, .073, .07) * (.75 + .5 * kr); diffuseColor.rgb = mix(diffuseColor.rgb * .62, zel, 1. - smoothstep(.33, .345, rB)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03), (1. - smoothstep(.006, .016, abs(rB - .3)))); if (rB > .43) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.6, smoothstep(.43, .5, rB)); } } }
        #endif
        diffuseColor.rgb *= 1. - .5 * uMokro * (.75 + .25 * szum(vWp.xz * .25));
        float lv = texture2D(uMapa, vec2(vWp.x / ${SWIAT_X}. + .5, vWp.z / ${SWIAT_Z}. + .5)).r;
        float ab = abs(vBok.x);
        float slad = pasB < -.5 ? .35 : 1. - smoothstep(.12, .42, min(abs(ab - pasB + .78), abs(ab - pasB - .78)));
        /* kałuże: w zagłębieniach i w koleinach */
        float kal = 0.; if (uKaluze > 0.) { float kN = szum(vWp.xz * .17 + 3.) * .6 + szum(vWp.xz * .61) * .28 + szum(vWp.xz * 2.1) * .12 + .07 * (pasB < -.5 ? 0. : slad); kal = smoothstep(.73 - .135 * uKaluze, .82 - .135 * uKaluze, kN); diffuseColor.rgb *= 1. - .55 * kal; }
        /* liście: na jezdni zmiecione kołami pod krawężnik */
        if (uPora.x + uPora.y > 0.) { float laP = pasB < -.5 ? .5 : mix(.2, 1., smoothstep(.9, 1.55, abs(ab - pasB))) * (ab > pasB ? 1.25 : .7); naZiemi(diffuseColor.rgb, vWp.xz, lisNa(vWp.xz) * laP, 1. / gl_FragCoord.w, uMokro); }
        /* śnieg na jezdni: biały przy krawędzi i między pasami, szara breja obok kolein, a w koleinach mokry asfalt */
        float pS = pasB < -.5 ? 0. : abs(ab - pasB), zS = szum(vWp.xz * .55 + 4.);
        if (pasB > -.5) slad = (1. - smoothstep(.06, .44, abs(pS - .76) + (szum(vWp.xz * 2.3) - .5) * .18 + (zS - .5) * .16)) * (.66 + .5 * zS);
        float gS = lv * 1.2 - slad * .62 - (pasB < -.5 ? .1 : (.12 + .2 * zS) * (1. - smoothstep(.8, 1.45, pS))) + (szum(vWp.xz * .5) * .5 + szum(vWp.xz * 1.9) * .32 + szum(vWp.xz * 7.) * .18 - .5) * .46, sn = uSnieg * smoothstep(.16, .56, gS);
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .45 * uSnieg), uBiel * mix(vec3(.44, .44, .455), vec3(.76 + .2 * nSn), smoothstep(.2, .78, gS)), sn * .95);`
        : `${korona ? '' : `if (uPora.x + uPora.y > 0. && vSn > .4) { float doP = smoothstep(.55, .85, vSn);
        #ifdef LASP
          diffuseColor.rgb = poleP(diffuseColor.rgb, vColor.rgb); if (uPora.x > 0. || vLas < .3) diffuseColor.rgb = zielPory(diffuseColor.rgb, 1.); float leP = max(lisNa(vWp.xz), uPora.x * vLas * .8);
        #else
          diffuseColor.rgb = zielPory(diffuseColor.rgb, 1.); float leP = lisNa(vWp.xz) * (1. - .8 * smoothstep(2.1, 3., vWp.y)); /* na dachach leży ich mało */
        #endif
        naZiemi(diffuseColor.rgb, vWp.xz, leP * doP, 1. / gl_FragCoord.w, uMokro); }`}
        float sn = uSnieg * smoothstep(.32, .7, vSn + (nSn - .5) * ${korona ? '1.1' : '.35'}) ${korona ? '* .7' : ''};
        diffuseColor.rgb = mix(diffuseColor.rgb, uBiel * (.9 + .1 * nSn), sn);`}`);
    s.fragmentShader = CHMURY.wSzkle(s.fragmentShader, 'vWp.xz');
    if (droga) Object.assign(s.uniforms, LSNIENIE); if (droga) s.fragmentShader = s.fragmentShader.replace('void main() {', LSNIENIE_GLSL + 'void main() {').replace('#include <tonemapping_fragment>', 'if (uOdbN > 0) gl_FragColor.rgb += odbicia(vWp, cameraPosition, .35 + 1.1 * szum(vWp.xz * 11.) * szum(vWp.xz * 2.3 + 5.) + .5 * szum(vWp.xz * 37.), kal);\n#include <tonemapping_fragment>').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .1, kal);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef STANDARD\nradiance *= 1. - .85 * kal;\n#endif')
      /* w kałuży odbija się ta sama ulica co w szybach */
      .replace('#include <encodings_fragment>', '#include <encodings_fragment>\n#ifdef STANDARD\nif (kal > .01) { vec3 kamW = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - vec3(0., uKamD, 0.), Vk = vWp - kamW; float dK = length(Vk); Vk /= dK; vec2 kr = dK < 30. ? kregi(vWp.xz) * .1 * uKaluze * (1. - smoothstep(9., 30., dK)) : vec2(0.); vec3 Nk = normalize(vec3(kr.x + .012 * (szum(vWp.xz * 3. + uCzas * 1.7) - .5), 1., kr.y)), Rk = reflect(Vk, Nk); Rk.y = abs(Rk.y) + .03; float Fk = .05 + .95 * pow(1. - max(0., -dot(Vk, Nk)), 3.2); vec3 oK = textureCube(uMiasto, normalize(vec3(Rk.x, Rk.y * 1.5 + .16, Rk.z))).rgb; /* woda gasi kolory i odbija głównie niebo */ vec3 nK = textureCube(uMiasto, normalize(vec3(Rk.x * .45 + kr.x, 1., Rk.z * .45 + kr.y))).rgb; oK = mix(mix(oK, vec3(dot(oK, vec3(.3, .59, .11))) * vec3(.96, 1., 1.05), .6), nK, .55); gl_FragColor.rgb = mix(gl_FragColor.rgb, oK, kal * Fk * .9); }\n#endif');
  };
  if (korona) { const st = m.onBeforeCompile; m.onBeforeCompile = s => { st(s); s.fragmentShader = s.fragmentShader.replace(/\( gl_FrontFacing \) \? vLightFront : vLightBack/g, '( vLightFront + vLightBack * .7 )').replace(/gl_FrontFacing/g, 'true').replace('#include <alphatest_fragment>', `vec3 kaK = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - vec3(0., uKamD, 0.) - vWp; float odK = length(kaK); /* z daleka igły nie mogą znikać, bo ze świerka zostałby goły pień */ float iglyK = vUv.y < .5 && vUv.x < .75 && (vUv.x < .5 || vUv.y > .25) ? 1. : 0., dalK = smoothstep(18., 90., odK); diffuseColor.a *= 1. + .7 * smoothstep(30., 200., odK) + .9 * dalK * step(.5, iglyK);\n/* kartka z liśćmi widziana z boku znika liść po liściu, zamiast zamieniać się w smugę; kora zostaje */ if (vUv.x < .502 || vUv.y > .252) { float bK = abs(dot(normalize(cross(dFdx(vWp), dFdy(vWp))), kaK / odK)); if (bK < (.06 + .3 * h2(floor(vUv * 56.))) * (1. - (iglyK > .5 ? 1. : .55) * dalK)) discard; }\nif (diffuseColor.a < .42) discard; diffuseColor.a = 1.;`); }; }
  m.customProgramCacheKey = () => (droga ? 'droga' : drzewo ? korona : korona ? 'korona' : 'snieg');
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
const SEKTOR = 190, partie = new Map(), partieRazem = { wl: false };   // wl: cała komórka mapy Łodzi w jednej siatce
function partia(mat, x, z) {
  const k = partieRazem.wl ? mat : mat + '|' + Math.floor(x / SEKTOR) + '|' + Math.floor(z / SEKTOR);
  if (!partie.has(k)) partie.set(k, new Partia());
  return partie.get(k);
}
/* pasek cienia dookoła obrysu p na wysokości y (liczba albo funkcja miejsca); sz = szerokość paska */
function cienPrzyScianie(p, y, sz, X, Z) {
  const n = p.length, P = partia('cienS', X, Z); let pole = 0; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; pole += a[0] * b[1] - b[0] * a[1]; } const zn = pole > 0 ? 1 : -1, N = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * zn, -(b[0] - a[0]) / l * zn]; });
  const W = p.map((a, i) => { const u = N[(i + n - 1) % n], v = N[i], x = u[0] + v[0], z = u[1] + v[1], m = Math.max(.5, (x * x + z * z) / 2); return [a[0] + x / m * sz, a[1] + z / m * sz]; });
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], A = W[i], B = W[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const m = Math.max(1, Math.ceil(l / 6)), q = (u, v, t) => { const x = lerp(u[0], v[0], t), z = lerp(u[1], v[1], t); return [x, typeof y === 'number' ? y : y(x, z), z]; }; for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, c = [q(a, b, t0), q(a, b, t1), q(B, A, 1 - t1), q(B, A, 1 - t0)]; if (zn < 0) c.reverse(); P.czworokat(...c, 0xffffff, zn < 0 ? [0, 1, 0, 1, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 1, 0, 1], [0, 1, 0]); } }
}
const CIEN_RZUCAJA = new Set(['mur', 'kamienica', 'blok', 'cegla', 'biuro', 'parter', 'dachowka', 'metal', 'okno']);
function wstawPartie(grupa) {
  for (const [k, p] of partie) {
    if (!p.i.length) continue;
    const nm = k.split('|')[0], m = p.mesh = new THREE.Mesh(p.geometria(), SCIANY.has(nm) ? zDziurami(MAT[nm]) : MAT[nm]); if (p.uchwyt) p.uchwyt.mesh = m;
    m.castShadow = CIEN_RZUCAJA.has(nm); m.receiveShadow = nm !== 'znak' && nm !== 'poswiata'; m.matrixAutoUpdate = false;
    if (nm === 'linie' || nm === 'cienS') m.renderOrder = 1;
    if (nm === 'poswiata') { m.renderOrder = 3; swiat.poswiaty.push(m); m.visible = false; }
    grupa.add(m);
  }
  partie.clear();
}

/* ---------- tekstury ---------- */
function ziarnuj(g, w, h, n, kolory, r) { for (let i = 0; i < n; i++) { g.fillStyle = losEl(kolory); const s = losuj(r * .5, r); g.fillRect(Math.random() * w, Math.random() * h, s, s); } }
function texAsfalt() {
  const c = plotno(1024), g = c.getContext('2d');
  g.fillStyle = '#5b5d60'; g.fillRect(0, 0, 1024, 1024); g.save(); g.scale(2, 2);
  for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = losuj(40, 120), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, Math.random() < .5 ? 'rgba(40,42,45,.16)' : 'rgba(130,130,128,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  ziarnuj(g, 512, 512, 60000, ['rgba(38,39,42,.42)', 'rgba(140,140,136,.3)', 'rgba(92,94,97,.5)', 'rgba(66,67,70,.5)', 'rgba(120,116,108,.3)'], 1.25);
  g.strokeStyle = 'rgba(30,31,33,.4)'; g.lineWidth = .7;
  for (let i = 0; i < 4; i++) { let x = Math.random() * 512, y = Math.random() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo(x += losuj(-14, 14), y += losuj(2, 16)); g.stroke(); } g.restore();
  return tekstura(c);
}
function texKostka() {
  /* płyty chodnikowe: każda ma własny odcień, jaśniejszą krawędź od słońca, ciemną fugę z piaskiem i mchem oraz drobne kruszywo */
  const N = 1024, W = N / 5, H = N / 8, c = plotno(N), g = c.getContext('2d'); g.fillStyle = '#7b776d'; g.fillRect(0, 0, N, N); ziarnuj(g, N, N, 5000, ['rgba(70,76,52,.5)', 'rgba(150,140,118,.45)', 'rgba(52,50,46,.4)'], 5);
  const plyta = (x, y, v, r) => { const w = W - 7, h = H - 7; g.save(); g.translate(x + 3.5, y + 3.5); g.beginPath(); g.moveTo(r[0], 0); g.lineTo(w - r[1], 0); g.lineTo(w, r[1]); g.lineTo(w, h - r[2]); g.lineTo(w - r[2], h); g.lineTo(r[3], h); g.lineTo(0, h - r[3]); g.lineTo(0, r[0]); g.closePath(); g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fill(); g.clip(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,252,240,.2)'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 0); g.lineTo(w, 0); g.stroke(); g.strokeStyle = 'rgba(40,38,34,.24)'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h); g.lineTo(0, h); g.stroke(); g.restore(); };
  for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const v = 150 + Math.random() * 30 | 0, r = [0, 0, 0, 0].map(() => (Math.random() < .12 ? losuj(5, 13) : 2.5)), X = x * W - (y % 2) * W / 2; plyta(X, y * H, v, r); if (X < 0) plyta(X + N, y * H, v, r); }
  ziarnuj(g, N, N, 26000, ['rgba(80,78,74,.22)', 'rgba(224,220,210,.2)', 'rgba(110,104,92,.2)'], 4); return tekstura(c);
}
function texTrawa() {
  /* gęste źdźbła: ciemne szpary przy ziemi, na nich jaśniejsze i miejscami suche końcówki; wzór przechodzi przez brzegi obrazka */
  const N = 1024, c = plotno(N), g = c.getContext('2d'); g.fillStyle = '#b0b69c'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const x = Math.random() * N, y = Math.random() * N, r = losuj(50, 150), j = Math.random() < .5, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, j ? 'rgba(226,224,190,.3)' : 'rgba(112,124,92,.3)'); q.addColorStop(1, 'rgba(150,158,130,0)'); g.fillStyle = q; for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { if (x + a < -r || x + a > N + r || y + b < -r || y + b > N + r) continue; g.save(); g.translate(x + a, y + b); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } }
  for (let i = 0; i < 30000; i++) { const t = i / 30000, v = lerp(134, 242, Math.pow(t, .8)) * losuj(.88, 1.12), s = Math.random() < .13, x = Math.random() * N, y = Math.random() * N, k = -Math.PI / 2 + losuj(-1, 1), l = losuj(7, 19), dx = Math.cos(k) * l, dy = Math.sin(k) * l; g.strokeStyle = s ? `rgba(${kl(v * 1.1, 0, 255) | 0},${kl(v * 1.02, 0, 255) | 0},${v * .8 | 0},.8)` : `rgba(${v * .96 | 0},${kl(v, 0, 255) | 0},${v * .84 | 0},.78)`; g.lineWidth = losuj(1, 2.3); for (const a of x < 20 ? [0, N] : x > N - 20 ? [0, -N] : [0]) for (const b of y < 20 ? [0, N] : y > N - 20 ? [0, -N] : [0]) { g.beginPath(); g.moveTo(x + a, y + b); g.quadraticCurveTo(x + a + dx * .5 + losuj(-2, 2), y + b + dy * .5, x + a + dx, y + b + dy); g.stroke(); } }
  return tekstura(c);
}
const SKLEPY = [['Piekarnia', '#8a4b1f', '#fff3dc'], ['Apteka', '#0c7a4b', '#ffffff'], ['Kwiaciarnia', '#b0376c', '#fff0f6'], ['Księgarnia', '#1f4e79', '#ffffff'], ['Fryzjer', '#303338', '#ffe27a'],
  ['Warzywa i owoce', '#3f7d20', '#ffffff'], ['Cukiernia', '#7b3f61', '#ffe9f3'], ['Pierogarnia', '#a62c21', '#fff4e2'], ['Optyk', '#0f5e7e', '#ffffff'], ['Rowery', '#d2571c', '#ffffff'], ['Kawiarnia', '#4a332a', '#f7e7cf'],
  ['Obuwie', '#5c5346', '#ffffff'], ['Lodziarnia', '#e08fa8', '#5a1f36'], ['Sklep spożywczy', '#b01e23', '#ffffff'], ['Poczta', '#c8181f', '#ffd400'], ['Bank', '#163a6b', '#ffffff']];
function texDachowka() {
  const c = plotno(512), g = c.getContext('2d'); g.fillStyle = '#8a8482'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const v = losuj(205, 255) * (Math.random() < .1 ? .84 : 1), a = x * 64 + (y % 2) * 32, b = y * 64, q = g.createLinearGradient(a, 0, a + 64, 0); q.addColorStop(0, `rgb(${v * .78 | 0},${v * .78 | 0},${v * .78 | 0})`); q.addColorStop(.35, `rgb(${v | 0},${v | 0},${v | 0})`); q.addColorStop(1, `rgb(${v * .84 | 0},${v * .84 | 0},${v * .84 | 0})`); g.fillStyle = q; g.beginPath(); g.moveTo(a + 2, b); g.lineTo(a + 62, b); g.lineTo(a + 62, b + 44); g.quadraticCurveTo(a + 32, b + 74, a + 2, b + 44); g.fill(); const r = g.createLinearGradient(0, b, 0, b + 20); r.addColorStop(0, 'rgba(20,14,12,.5)'); r.addColorStop(1, 'rgba(20,14,12,0)'); g.fillStyle = r; g.fillRect(a, b, 64, 20); }
  for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = losuj(12, 50), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(70,82,52,.2)'); q.addColorStop(1, 'rgba(70,82,52,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); } return tekstura(c);
}
/* okna, drzwi, brama garażowa — pojedyncze elementy do domków */
const ELEMENTY = { okno2: 0, okno1: 1, drzwi: 2, garaz: 3 };
function texPoswiata() { const c = plotno(128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,140,.62)'); q.addColorStop(.5, 'rgba(255,200,120,.2)'); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return tekstura(c, false); }

/* tłuczeń pod torami: kanciaste kamienie, między nimi ciemne szpary */
function texTluczen() {
  const S = 512, c = plotno(S), g = c.getContext('2d'); g.fillStyle = '#37322c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { const x = losuj(0, S), y = losuj(0, S), r = losuj(6, 13), n = 5 + (Math.random() * 3 | 0), o = losuj(0, 3), v = losuj(96, 190), t = Math.random(), K = t < .25 ? [1.06, .93, .8] : t < .4 ? [.9, .94, 1] : [1, .98, .94], w = []; for (let j = 0; j < n; j++) { const a = o + j / n * TAU + losuj(-.25, .25), e = r * losuj(.72, 1.05); w.push([Math.cos(a) * e, Math.sin(a) * e * .84]); }
    for (const a of [0, S, -S]) for (const b of [0, S, -S]) { const X = x + a, Y = y + b; if (X < -16 || X > S + 16 || Y < -16 || Y > S + 16) continue; const rys = (dx, dy, m, f) => { g.fillStyle = f; g.beginPath(); w.forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](X + dx + q[0] * m, Y + dy + q[1] * m)); g.closePath(); g.fill(); }, kol = m => `rgb(${K.map(q => Math.min(255, v * m * q) | 0).join()})`; rys(1.6, 2.2, 1.05, 'rgba(24,20,16,.7)'); rys(0, 0, 1, kol(.82)); rys(-.9, -1.3, .74, kol(1.06)); } }
  return tekstura(c);
}
/* żwir z piachem na pobocza */
function texZwir() {
  const S = 512, c = plotno(S), g = c.getContext('2d'); g.fillStyle = '#b4aa98'; g.fillRect(0, 0, S, S); const L = losuj, kam = (x, y, r, f) => { for (const a of [0, S, -S]) for (const b of [0, S, -S]) if (x + a > -9 && x + a < S + 9 && y + b > -9 && y + b < S + 9) f(x + a, y + b); };
  for (let i = 0; i < 60; i++) { const x = L(0, S), y = L(0, S), r = L(20, 80), q = g.createRadialGradient(x, y, 0, x, y, r), k = Math.random() < .5 ? '96,84,62' : '220,212,196'; q.addColorStop(0, `rgba(${k},.22)`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(0, 0, S, S); }
  for (let i = 0; i < 9000; i++) { const t = i / 9000, v = L(86, 238), r = L(.8, 1.6) + 2.6 * Math.pow(t, 5) * Math.random() * 2, o = L(0, 3), w = L(.6, 1); kam(L(0, S), L(0, S), r, (x, y) => { if (r > 1.9) { g.fillStyle = 'rgba(40,34,24,.45)'; g.beginPath(); g.ellipse(x + .9, y + 1.1, r, r * w, o, 0, TAU); g.fill(); } g.fillStyle = `rgba(${v | 0},${v * .95 | 0},${v * .86 | 0},${r > 1.9 ? .95 : .6})`; g.beginPath(); g.ellipse(x, y, r, r * w, o, 0, TAU); g.fill(); }); }
  return tekstura(c);
}
const MAT = {};
function przygotujMaterialy() {
  const L = o => zeSniegiem(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)));
  const dane = new Uint8Array(MAPA_N * MAPA_N).fill(205);
  mapaSniegu = new THREE.DataTexture(dane, MAPA_N, MAPA_N, THREE.LuminanceFormat); mapaSniegu.magFilter = mapaSniegu.minFilter = THREE.LinearFilter; mapaSniegu.needsUpdate = true; POGODA.uMapa.value = mapaSniegu; POGODA.uChm.value = CHMURY.wzor();
  MAT.droga = zeSniegiem(new THREE.MeshStandardMaterial({ vertexColors: true, map: texAsfalt(), roughness: .92, metalness: 0, envMapIntensity: .22 }), true);
  MAT.pobocze = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: texZwir(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  MAT.bela = L({ map: texBela() });
  MAT.tluczen = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: texTluczen(), transparent: true, depthWrite: false }));
  { const st = MAT.tluczen.onBeforeCompile; MAT.tluczen.onBeforeCompile = s => { st(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { /* oP: metry od osi toru; w środku rdza z kół i hamulców, na brzegu kamienie rozsypane w trawie */ float oP = abs(vUv.y * 1.6), p1 = szum(vWp.xz * .6), p2 = szum(vWp.xz * 2.3), p3 = szum(vWp.xz * 11.); diffuseColor.a = 1. - smoothstep(-.1, .1, oP - 2.05 - .5 * p1 - .45 * (p2 - .5) - .5 * (p3 - .5)); diffuseColor.rgb *= (.78 + .3 * p1) * mix(vec3(.74, .6, .5), vec3(.94, .92, .88), smoothstep(.5, 1.5, oP + .5 * (p2 - .5))); diffuseColor.rgb *= 1. - .4 * uMokro; }`); }; MAT.tluczen.customProgramCacheKey = () => 'tluczen'; }
  { const st = MAT.pobocze.onBeforeCompile; MAT.pobocze.onBeforeCompile = s => { st(s); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { /* dP: metry od brzegu asfaltu */ float dP = vUv.y * 1.6, p1 = szum(vWp.xz * .31 + 2.), p2 = szum(vWp.xz * 1.5), p3 = szum(vWp.xz * 5.3 + 1.), p4 = szum(vWp.xz * 15.);
      float br = .5 + .75 * p1 + .55 * (p2 - .5) + .34 * (p3 - .5) + .2 * (p4 - .5), we = .04 - .3 * p1 * p2 - .2 * (p3 - .4) - .1 * (p4 - .5);
      diffuseColor.a = (1. - smoothstep(br - .2, br + .2, dP)) * smoothstep(we - .07, we + .07, dP) * mix(.5 + .5 * p4, 1., smoothstep(-.05, .1, dP));
      float zi = smoothstep(.1, 1., dP + .5 * (p2 - .5)); diffuseColor.rgb *= mix(vec3(.64, .6, .55), vec3(.42, .36, .25), zi) * (.72 + .5 * p2) * mix(.72, 1., smoothstep(.0, .12, abs(dP - .03))); diffuseColor.rgb *= 1. - .45 * uMokro; }`); }; MAT.pobocze.customProgramCacheKey = () => 'pobocze'; }
  MAT.linie = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), true);
  MAT.kostka = L({ map: texKostka() }); { /* chodnik: przebarwienia, wytarte ścieżki i ciemniejsze plamy, żeby płyty się nie powtarzały */ const st = MAT.kostka.onBeforeCompile; MAT.kostka.onBeforeCompile = s => { st(s); Object.assign(s.uniforms, LSNIENIE); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ float k1 = szum(vWp.xz * .23 + 4.), k2 = szum(vWp.xz * 1.3 + 11.), k3 = szum(vWp.xz * 5.1), kp = h2(floor(vWp.xz * vec2(1.92, 3.1))); diffuseColor.rgb *= .86 + .16 * k1 + .1 * k2 + .05 * k3 + .06 * (kp - .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.7, .7, .68), .55 * smoothstep(.66, .84, k2 * .6 + k1 * .4)); /* w deszczu płyty ciemnieją, a w nierównościach stoi woda */ mokK = uMokro * smoothstep(.35, .75, k2 * .55 + k1 * .45 + .12 * k3); diffuseColor.rgb *= 1. - uMokro * (.24 + .14 * k1) - .1 * mokK; }`).replace('void main() {', LSNIENIE_GLSL + 'float mokK = 0.;\nvoid main() {').replace('#include <tonemapping_fragment>', 'if (uOdbN > 0) gl_FragColor.rgb += odbicia(vWp, (-transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - vec3(0., uKamD, 0.)), (.12 + .5 * mokK) * (.5 + .8 * szum(vWp.xz * 9.)), mokK * .3);\n#include <tonemapping_fragment>').replace('#include <fog_fragment>', `if (uMokro > .1) { vec3 vK = normalize(vWp - (-transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - vec3(0., uKamD, 0.))); float fK = .03 + .62 * pow(1. - min(1., abs(vK.y)), 4.); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * 1.05, fK * (.3 + .7 * mokK)); }\n#include <fog_fragment>`); }; MAT.kostka.customProgramCacheKey = () => 'kostka'; } MAT.teren = L({ map: texTrawa() }); { const st = MAT.teren.onBeforeCompile, U = { uSciolka: { value: texSciolka() }, uBarwy: BARWY.t, uBarwyP: BARWY.p }; MAT.teren.onBeforeCompile = s => { st(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLas; varying float vLas;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLas = aLas;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLas; uniform sampler2D uSciolka, uBarwy; uniform vec4 uBarwyP;\n#define LASP\nvec3 poleP(vec3 c, vec3 v); ').replace('void main() {', `/* wiosną dojrzałe pola są zielone albo żółte od rzepaku, poznajemy je po kolorze z mapy */ vec3 poleP(vec3 c, vec3 v){ if (uPora.y <= 0.) return c; float a = v.r / max(v.g, .001), b = v.b / max(v.g, .001), L = jasP(c), rz = v.g > .2 && (abs(a - 1.246) < .014 && abs(b - .397) < .0125 || abs(a - 1.2) < .014 && abs(b - .423) < .0125) ? 1. : 0., zl = smoothstep(1.13, 1.18, a) * (1. - smoothstep(1.3, 1.34, a)) * (1. - smoothstep(.43, .47, b)); return rz > .5 ? mix(vec3(1.95, 1.5, .1) * L, vec3(.5, .9, .2) * L, .22 * szum(vWp.xz * 1.7)) : mix(c, vec3(.55, 1.12, .24) * L, zl); }\nvoid main() {`).replace('#include <color_fragment>', `diffuseColor.rgb *= .55 + .62 * mapTexelToLinear(texture2D(map, vUv * 4.7)).rgb;\n/* większe plamy: gęstsza, przesuszona i deptana trawa */ { float g1 = szum(vWp.xz * .09 + 5.), g2 = szum(vWp.xz * .55 + 17.), g3 = szum(vWp.xz * 2.7); diffuseColor.rgb *= .9 + .2 * g1 + .12 * g3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.38, .56, .06))) * vec3(1.16, 1.02, .7), .24 + .34 * smoothstep(.5, .86, g2 * .62 + g1 * .42)); }\nvec3 dB = diffuseColor.rgb;\n#include <color_fragment>\nif (uBarwyP.w > 0. && vLas > -.01 && vLas < .5) { vec2 qB = (vWp.xz - uBarwyP.xy) * vec2(uBarwyP.z, uBarwyP.w); if (qB.x > 0. && qB.x < 1. && qB.y > 0. && qB.y < 1.) diffuseColor.rgb = mix(diffuseColor.rgb, dB * sRGBToLinear(texture2D(uBarwy, qB)).rgb, .88); }\nif (vLas > .01) { vec3 sc = sRGBToLinear(texture2D(uSciolka, vWp.xz * .31)).rgb * .62 + sRGBToLinear(texture2D(uSciolka, vWp.zx * .083 + .4)).rgb * .4; float me = smoothstep(.45, .75, szum(vWp.xz * .35) * .7 + szum(vWp.xz * 1.9) * .4); sc = mix(sc, vec3(dot(sc, vec3(.6))) * vec3(.62, .95, .3), me * .75); diffuseColor.rgb = mix(diffuseColor.rgb, sc * .82, smoothstep(.2, .7, vLas + (szum(vWp.xz * .9) - .5) * .5)); }`); }; MAT.teren.customProgramCacheKey = () => 'teren'; } MAT.mur = jakSciana(L({})); MAT.metal = L({}); MAT.krata = L({ map: texKrata(), alphaTest: .45, side: THREE.DoubleSide });
  const noc = ({ map, emissiveMap, maska }, gdzie) => jakSciana(L({ emissive: 0xffffff, emissiveIntensity: 0, map, emissiveMap }), maska, gdzie);
  MAT.kamienica = noc(texKamienica()); MAT.blok = noc(texBlok(), 'uOsiedle'); MAT.cegla = noc(texCegla()); MAT.biuro = noc(texBiuro(), 'uOsiedle'); MAT.parter = noc(texParter()); MAT.okno = noc(texOkna(), 'uOsiedle');
  MAT.dachowka = L({ map: texDachowka() }); MAT.szczyt = L({ map: texSzczyty(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  /* miękki cień na ziemi tuż przy ścianach: bez niego domy wyglądają, jakby tylko stały obok trawy */
  { const c = plotno(4, 64), g = c.getContext('2d'), d = g.createImageData(4, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 4; x++) d.data[(y * 4 + x) * 4 + 3] = 255 * .5 * Math.pow(y / 63, 2.1); g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); MAT.cienS = new THREE.MeshBasicMaterial({ color: 0, map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); }
  MAT.lampa = new THREE.MeshBasicMaterial({ color: 0xd8d6cf });
  MAT.poswiata = new THREE.MeshBasicMaterial({ map: texPoswiata(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  MAT.woda = new THREE.MeshStandardMaterial({ color: kolLin(0x36433c), roughness: .07, metalness: .05, envMapIntensity: 1.15, normalMap: texFale(), normalScale: new THREE.Vector2(.2, .2), transparent: true, opacity: .9 });
  /* woda odbija nie tylko niebo: pod światło i z daleka widać w niej drugi brzeg z drzewami, lekko rozmyty przez fale */
  MAT.woda.onBeforeCompile = s => {
    s.uniforms.uCzas = POGODA.uCzas; s.uniforms.uSnieg = POGODA.uSnieg; s.uniforms.uKamD = POGODA.uKamD; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform float uCzas, uSnieg, uKamD; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float szum(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`)
      .replace('#include <encodings_fragment>', `#include <encodings_fragment>
      #ifdef USE_FOG
      { vec3 kamW = -transpose(mat3(viewMatrix)) * viewMatrix[3].xyz - vec3(0., uKamD, 0.), Vw = vWp - kamW; float dW = length(Vw); Vw /= dW; float az = atan(Vw.z, Vw.x), bl = 1. - smoothstep(40., 260., dW);
        float fala = (szum(vWp.xz * 1.9 + vec2(uCzas * .5, uCzas * .22)) - .5) * .07 * bl + (szum(vWp.xz * 6.3 - vec2(uCzas * .7, uCzas * .9)) - .5) * .035 * bl;
        float drz = szum(vec2(az * 26., 1.)) * .6 + szum(vec2(az * 91., 4.)) * .4, gora = .055 + .15 * smoothstep(.42, .78, drz), odb = 1. - smoothstep(gora - .03, gora + .03, -Vw.y + fala), fr = pow(clamp(1. + Vw.y, 0., 1.), 2.5);
        vec3 brz = fogColor * mix(mix(vec3(.5, .56, .3), vec3(.24, .31, .17), smoothstep(.06, .1, -Vw.y + fala * .5 + .03 * drz)), vec3(.82, .84, .86), uSnieg * .8); gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(1., .86, fr), brz, odb * fr * .86); gl_FragColor.a = max(gl_FragColor.a, fr * .97); }
      #endif`);
  }; MAT.woda.customProgramCacheKey = () => 'woda';
  MAT.znak = new THREE.MeshLambertMaterial({ alphaTest: .5 }); MAT.znakTyl = new THREE.MeshLambertMaterial({ color: 0, emissive: kolLin(0x7d8287), emissiveIntensity: .7, alphaTest: .5 });
  MAT.tablica = new THREE.MeshLambertMaterial({ vertexColors: false });
  MAT.lisc = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true })); { const t = texLisci(); MAT.korona = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: t, side: THREE.DoubleSide }), false, 'drzewo'); MAT.cienLisci = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .42, side: THREE.DoubleSide }); }
}
const MAT_NOCNE = ['kamienica', 'blok', 'cegla', 'biuro', 'parter', 'okno'];
/* ---------- mapa zaśnieżenia jezdni ---------- */
function pikselSniegu(x, z) { return [Math.round((x / SWIAT_X + .5) * MAPA_N), Math.round((z / SWIAT_Z + .5) * MAPA_N)]; }
function maluSnieg(x, z, r, v) {
  const [a, b] = pikselSniegu(x, z), D = mapaSniegu.image.data, R = Math.ceil(r);
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (i * i + j * j > r * r) continue; const k = (b + j) * MAPA_N + a + i; if (k >= 0 && k < D.length && D[k] > v) D[k] = v; }
}
function poziomSniegu(x, z) { const [a, b] = pikselSniegu(x, z); return (mapaSniegu.image.data[b * MAPA_N + a] || 0) / 255 * POGODA.uSnieg.value; }
