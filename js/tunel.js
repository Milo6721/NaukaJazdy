/* ============================================================
   TUNEL ŚWIETLNY — „Zacznij stąd” na mapie, gdy jedziesz autem
   Johnny'ego Englisha. Auto leci prosto przez ciemny tunel, światła
   rozciągają się w smugi, a na końcu jest biały blask i nowa ulica.
   W Łodzi w tym czasie wczytują się domy w miejscu lądowania.
   Ściany i mokra jezdnia to dwa kształty i jeden wzór świateł
   liczony w karcie graficznej, więc obraz jest płynny.
   ============================================================ */
'use strict';
const TUNEL_T = 3.4, TUNEL_R = 6.2, TUNEL_CY = 2.3;
const TUNEL_GLSL = `uniform float uS, uB, uKon, uMoc; varying vec3 vP;
float hT(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
float cT(float x, float P, float w){ float f = floor(x / P); return f * w + min(x - f * P, w); }
/* średnia jasność lampy szerokiej na w, co P metrów, rozmytej ruchem o b */
float puls(float x, float P, float w, float b){ return (cT(x + b, P, w) - cT(x - b, P, w)) / (2. * b); }
vec3 barwa(float r){ return r < .42 ? vec3(.30, .62, 1.) : r < .62 ? vec3(.86, .93, 1.) : r < .86 ? vec3(1., .55, .18) : vec3(1., .16, .20); }
vec3 swiatla(float a, float x, float b){
  float s = x + uS, A = abs(a); b = max(b, .06); vec3 c = vec3(.0045, .006, .010) * (.45 + .55 * puls(s, 3., 2.6, b));
  float o = puls(s, 26., .55, b), po = puls(s + 5., 26., 10.5, b); c += vec3(.45, .72, 1.) * o * (1. + 6.5 * exp(-b * .42)) + vec3(.03, .07, .16) * po * (.16 + .4 * exp(-b * .3));
  for (int i = 0; i < 2; i++) { float d = A - (i == 0 ? .50 : 1.52); vec3 k = i == 0 ? vec3(.80, .91, 1.) : vec3(1., .50, .14); c += k * (exp(-d * d * 4200.) * 5. + exp(-d * d * 60.) * .055) * (.30 + .70 * puls(s + float(i) * 3., 9., 6.2, b)); }
  float u = a / 6.2831853 * 78., i = floor(u), f = fract(u) - .5, L = mix(34., 95., hT(i + 9.)); c += barwa(hT(i)) * puls(s + hT(i + 31.) * L, L, L * .085, b) * smoothstep(.20, .02, abs(f)) * step(.34, hT(i + 5.)) * 8.;
  return c * uMoc;
}
/* im dalej, tym ciemniej; na końcu biały wylot */
vec3 dalej(vec3 c, float x, float d){ c *= exp(-d * .0062); float k = uKon - x; return c + vec3(1., .98, .94) * (k < 0. ? 14. : 5. * exp(-k * .055) + 1.1 * exp(-k * .012)); }`;

const tunel = {
  T: null, S: null, nr: 0,
  mozna: () => !!gracz && !!gracz.johnny && !gracz.pieszo && !gracz.tonie && !dzialo.roz && !czolg.zg,
  /* osobna scena: ściana, mokra jezdnia i światła, których odbicia płyną po lakierze */
  zbuduj() {
    if (this.S) return; const S = this.S = new THREE.Scene(); S.fog = new THREE.Fog(0x000000, 60, 900); S.background = new THREE.Color(0); this.K = new THREE.PerspectiveCamera(60, 1, .1, 900); const u = this.u = { uS: { value: 0 }, uB: { value: .1 }, uKon: { value: 900 }, uMoc: { value: 1 } }, v = 'varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', koniec = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
    const M = f => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: TUNEL_GLSL + f + koniec, side: THREE.DoubleSide, extensions: { derivatives: true } });
    this.sciana = new THREE.Mesh(new THREE.CylinderGeometry(TUNEL_R, TUNEL_R, 760, 96, 24, true).rotateZ(Math.PI / 2).translate(340, TUNEL_CY, 0), M(`
void main(){ float d = length(vP - cameraPosition), a = atan(vP.z, vP.y - ${TUNEL_CY.toFixed(2)}); vec3 c = dalej(swiatla(a, vP.x, uB + fwidth(vP.x)), vP.x, d); gl_FragColor = vec4(c, 1.);`));
    this.jezdnia = new THREE.Mesh(new THREE.PlaneGeometry(760, 13, 40, 1).rotateX(-Math.PI / 2).translate(340, 0, 0), M(`
void main(){ vec3 V = vP - cameraPosition; float d = length(V); V /= d; float s = vP.x + uS, fr = pow(1. - clamp(-V.y, 0., 1.), 5.); vec3 R = normalize(vec3(V.x, -V.y, V.z + .008 * sin(vP.z * 6.)));
  float q = -${TUNEL_CY.toFixed(2)}, A = R.y * R.y + R.z * R.z, B = q * R.y + vP.z * R.z, C = q * q + vP.z * vP.z - ${(TUNEL_R * TUNEL_R).toFixed(2)}, t = (-B + sqrt(max(0., B * B - A * C))) / max(A, 1e-5); vec3 H = vP + R * t; vec3 c = dalej(swiatla(atan(H.z, H.y - ${TUNEL_CY.toFixed(2)}), H.x, uB * 1.6 + 1.2 + min(d * .06, 14.)), H.x, d + t) * (.07 + .72 * fr);
  float w = uB + fwidth(vP.x), z = abs(vP.z), ln = smoothstep(.09, .05, abs(z - 1.95)) * puls(s, 12., 4.5, w) + smoothstep(.09, .05, abs(z - 4.2)); c += vec3(.010, .012, .016) + ln * vec3(.20, .23, .27) * exp(-d * .01); vec2 e = vec2(vP.x / 2.5, vP.z / 1.05); c *= 1. - .9 * exp(-pow(dot(e, e), 2.)); gl_FragColor = vec4(c, 1.);`));
    for (const m of [this.sciana, this.jezdnia]) { m.frustumCulled = false; S.add(m); } this.H = new THREE.HemisphereLight(0x8fb4e6, 0x20150c, .22); this.L = new THREE.DirectionalLight(0xdce9ff, 1.5); this.L.castShadow = true; this.L.shadow.mapSize.set(512, 512); const c = this.L.shadow.camera; c.left = c.bottom = -4; c.right = c.top = 4; c.near = .5; c.far = 24; S.add(this.H, this.L, this.L.target);
    /* to, co odbija się w lakierze i w chromie: ten sam tunel widziany z miejsca auta */
    if (pmrem) { const E = new THREE.Scene(), G = new THREE.Group(); G.position.y = -.9; G.add(this.sciana.clone(), this.jezdnia.clone()); E.add(G); u.uB.value = 2.5; u.uMoc.value = .8; this.env = pmrem.fromScene(E, .01, .1, 800).texture; u.uMoc.value = 1; S.environment = this.env; }
  },
  start(ul, d) {
    this.zbuduj(); const g = gracz, G = g.G; this.kam = gra.kamera; if (this.kam !== 'za') ustawKamere('za'); this.T = { t: 0, s: 0, v: 55, d: Math.max(120, d), wyl: -1, czeka: [] }; this.nr++; johnny.zeruj(); this.S.add(G); G.visible = true; G.position.set(0, 0, 0); G.rotation.set(0, 0, 0); G.scale.set(1, 1, 1); G.userData.nadwozie.rotation.set(0, 0, 0); G.userData.nadwozie.position.y = 0;
    this.stare = []; const byly = new Set(); G.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m.envMap && !byly.has(m) && this.env && m.envMap.mapping === this.env.mapping) { byly.add(m); this.stare.push([m, m.envMap]); m.envMap = this.env; } }); const E = ui.$('tunel'); E.hidden = false; ui.$('tu-ul').textContent = ul; ui.$('tu-km').textContent = ''; ui.$('hud').classList.add('w-tunelu'); this.blask(1); dzwiek.tunel(TUNEL_T + .5); johnny.fanfara();
  },
  blask(a) { const B = ui.$('tu-blask').style; B.opacity = a; },
  /* obietnica, że minie t sekund lotu */
  po(t) { return new Promise(ok => { this.T.czeka.push([t, ok]); }); },
  klatka(dt) {
    const T = this.T, sp = ui.spokojnie, u = this.u, G = gracz.G, K = this.K; dt = Math.min(dt, .05); T.t += dt; const t = T.t, vc = sp ? 90 : lerp(70, 430, gladko(.1, 1.9, t)); T.v += (vc - T.v) * Math.min(1, dt * 6); T.s += T.v * dt; if (T.wyl >= 0) { T.wyl += dt; T.kon -= Math.max(T.v * 1.25, 260) * dt; } const kon = T.wyl >= 0 ? T.kon : 900; u.uS.value = T.s; u.uB.value = Math.max(.12, T.v * .021); u.uKon.value = kon;
    /* auto lekko pływa, koła się kręcą, z rur bucha ogień */
    const w = gladko(0, 1.4, t); G.position.set(gladko(.2, 1.6, t) * .9, Math.sin(t * 7.3) * .006, Math.sin(t * 1.7) * .22 * w); G.rotation.set(Math.sin(t * 1.7 + 1.2) * .018 * w, Math.cos(t * 1.7) * -.02 * w, 0); G.userData.nadwozie.rotation.z = .012 * w; for (const k of G.userData.kola) k.k.rotation.z -= Math.min(T.v, 38) * dt / G.userData.t.kolo; johnny.plomienie(G, 1, dt);
    { const f = t * .9 - Math.floor(t * .9), a = lerp(.35, Math.PI - .35, f); this.L.position.set(Math.cos(a) * 9, Math.sin(a) * 6 + 1.5, 1.6); this.L.intensity = 1.7 * Math.sin(f * Math.PI); }
    const dr = sp ? 0 : .012 * w; K.aspect = innerWidth / innerHeight; K.fov = (K.aspect < 1 ? 74 : 54) + (sp ? 6 : 27) * gladko(.1, 2, t); const od = lerp(6, 4.7, gladko(.1, 2, t)), ob = .16 * Math.sin(t * .8 + .5); K.position.set(-od * Math.cos(ob), 1.6 + .12 * Math.sin(t * 1.1) + Math.sin(t * 31) * dr, od * Math.sin(ob) + Math.sin(t * 27) * dr); K.up.set(0, 1, 0); K.lookAt(6, .95, 0); K.rotateZ(Math.sin(t * .9) * (sp ? 0 : .07)); K.updateProjectionMatrix();
    const e = T.wyl >= 0 ? 1 : .97 * gladko(0, TUNEL_T, t); if (T.n !== (T.n = Math.round(t * 15))) ui.$('tu-km').textContent = metryT(T.d * (1 - e)); { const p = kon < 40 ? gladko(40, -4, kon) : 0; this.blask(Math.max(1 - gladko(0, .45, t), p)); }
    const Q = WYS.u.uWysP.value, q = Q.w; Q.w = 0; render.render(this.S, K); Q.w = q; for (let i = T.czeka.length - 1; i >= 0; i--) if (t >= T.czeka[i][0]) T.czeka.splice(i, 1)[0][1](); if (T.wyl >= 0 && kon < -8 && T.ok) { const f = T.ok; T.ok = null; f(); }
  },
  /* cały lot: buduj() wczytuje miejsce, a poloz(blad) stawia tam auto, gdy ekran jest biały */
  async lec(ul, d, buduj, poloz) {
    gra.stan = 'pauza'; this.start(ul, d); let blad = null; try { await Promise.all([buduj ? buduj() : null, this.po(TUNEL_T)]); } catch (e) { blad = e; } this.T.wyl = 0; this.T.kon = 420; await new Promise(ok => { this.T.ok = ok; }); this.blask(1); this.koniec(); poloz(blad); this.ladowanie(!blad);
  },
  koniec() { const G = gracz.G; for (const [m, e] of this.stare) m.envMap = e; this.stare = []; johnny.plomienie(G, 0, 1); scena.add(G); this.T = null; if (this.kam && this.kam !== 'za') ustawKamere(this.kam); ui.$('hud').classList.remove('w-tunelu'); },
  /* na miejscu: blask gaśnie, od auta rozchodzi się pierścień światła i iskry */
  ladowanie(ok) {
    const E = ui.$('tunel'), g = gracz; ui.$('tu-ul').textContent = ui.$('tu-km').textContent = ''; const t0 = performance.now(), nr = this.nr, gas = () => { if (this.nr !== nr || this.T) return; const p = gladko(0, .7, (performance.now() - t0) / 1000); this.blask(1 - p); if (p < 1) requestAnimationFrame(gas); else E.hidden = true; }; gas(); if (!ok) return; const y = g.wys || 0; mgs.pierscien(g.x, y, g.z, 14, .9); mgs.pierscien(g.x, y, g.z, 7, .6); dzwiek.huk(.25, .5); gra.wstrzas = Math.max(gra.wstrzas || 0, .35); for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, v = losuj(2, 8); czastka(g.x + Math.cos(a) * 1.6, y + .2, g.z + Math.sin(a) * 1.6, Math.cos(a) * v, losuj(.5, 4), Math.sin(a) * v, losuj(.4, 1.1), .06, .02, i % 3 ? K_ISKRA : K_ZLOTY, 1, 7, .6); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; czastka(g.x + Math.cos(a) * 1.4, y + .15, g.z + Math.sin(a) * 1.4, Math.cos(a) * 3.4, losuj(.2, .7), Math.sin(a) * 3.4, losuj(.6, 1.2), .4, 1.7, K_DYM, .3, -.05, 1.8); }
  }
};
const metryT = d => d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m';
