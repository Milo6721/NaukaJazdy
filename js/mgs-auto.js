/* ============================================================
   MGS VISION — auto z przyszłości (tylko administrator).
   Gładkie nadwozie pochodzi z siatki js/auta/mgs.js, którą robi
   narzedzia/auto_mgs.py. Tutaj powstaje reszta: prawdziwe szyby,
   białe wnętrze z padem zamiast kierownicy, prawie kuliste opony
   ze światłem, 33 ruchome klapki z tyłu i świetlny wiatr.
   ============================================================ */
'use strict';
const MGS_KOL = 0x848f97, MGS_NIEB = 0x1f9dff, MGS_CZER = 0xff1436, MGS_ZIEL = 0x18ff62, MGS_FIOL = 0x8a4dff;
TYPY.mgs = {
  dl: 4.86, sz: 2.04, os: [-1.43, 1.5], kolo: .43, sr: .4, kab: [.95, .25, -.75, -1.2, 1.27], pas: .98, lus: .86, felga: 'mgs', drzwi2: [.9, -.62],
  prof: [[-2.43, .5, .82, .8], [-2.2, .3, .93, .92], [-1.43, .24, 1.04, 1.0], [-.8, .23, 1.0, .9], [0, .23, .98, .86], [.8, .23, 1.0, .9], [1.5, .24, .98, .99], [2.1, .24, .84, .9], [2.42, .32, .6, .72]],
  tabl: [[2.418, .362, 1], [-2.225, .455, -1]]
};
const mgsAuto = {
  /* ---------- pomiar gotowej blachy: wysokość nad punktem (x, z) i szerokość na wysokości (x, y) ---------- */
  pomiar() {
    if (this.W) return; const C = noweAuta.dane('mgs')[0], p = C.p, D = this.K = { x0: -2.5, d: .025, nx: 201, nz: 45, ny: 55 }, W = this.W = new Float32Array(D.nx * D.nz).fill(-1), S = this.S = new Float32Array(D.nx * D.ny).fill(-1);
    const rys = (T, nb, b0, i, j, o) => { for (let t = 0; t < C.t.length; t += 3) { const [a, b, c] = [C.t[t] * 3, C.t[t + 1] * 3, C.t[t + 2] * 3]; if (p[a + 2] < -1e-4 || p[b + 2] < -1e-4 || p[c + 2] < -1e-4) continue; const X = [a, b, c].map(q => (p[q + i] - D.x0) / D.d), Y = [a, b, c].map(q => (p[q + j] - b0) / D.d), O = [a, b, c].map(q => p[q + o]), m = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(m) < 1e-9) continue;
      for (let u = Math.max(0, Math.ceil(Math.min(...X))); u <= Math.min(D.nx - 1, Math.max(...X)); u++) for (let v = Math.max(0, Math.ceil(Math.min(...Y))); v <= Math.min(nb - 1, Math.max(...Y)); v++) { const g = ((u - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (v - Y[0])) / m, h = ((X[1] - X[0]) * (v - Y[0]) - (u - X[0]) * (Y[1] - Y[0])) / m; if (g < -.001 || h < -.001 || g + h > 1.001) continue; const w = O[0] + (O[1] - O[0]) * g + (O[2] - O[0]) * h, k = u * nb + v; if (w > T[k]) T[k] = w; } } };
    rys(W, D.nz, 0, 0, 2, 1); rys(S, D.ny, .1, 0, 1, 2);
  },
  siatkaZ(T, nb, x, b) { const D = this.K, u = kl((x - D.x0) / D.d, 0, D.nx - 1.001), v = kl(b / D.d, 0, nb - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = [T[i * nb + j], T[(i + 1) * nb + j], T[i * nb + j + 1], T[(i + 1) * nb + j + 1]], m = Math.max(...q); for (let e = 0; e < 4; e++) if (q[e] < 0) q[e] = m; return lerp(lerp(q[0], q[1], f), lerp(q[2], q[3], f), g); },
  wys(x, z) { this.pomiar(); return this.siatkaZ(this.W, this.K.nz, x, Math.abs(z)); }, szer(x, y) { this.pomiar(); return this.siatkaZ(this.S, this.K.ny, x, y - .1); },
  /* ---------- nadwozie bez szyb i same szyby ---------- */
  geo(kol) {
    const g = noweAuta.geo('mgs', kol), I = g.index.array, k = []; for (const c of noweAuta.dane('mgs')) k.push(...c.k); const a = [], b = []; for (let i = 0; i < I.length; i += 3) (k[I[i]] === 1 ? b : a).push(I[i], I[i + 1], I[i + 2]); const zbierz = L => { const M = new Map(), o = new THREE.BufferGeometry(), J = L.map(i => { let n = M.get(i); if (n === undefined) M.set(i, n = M.size); return n; }); for (const [n, e] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const s = g.attributes[n].array, t = new Float32Array(M.size * e); for (const [i, j] of M) for (let q = 0; q < e; q++) t[j * e + q] = s[i * e + q]; o.setAttribute(n, new THREE.BufferAttribute(t, e)); } o.setIndex(J); o.computeBoundingSphere(); return o; };
    return [zbierz(a), zbierz(b)];
  },
  /* ---------- materiały ze światłem; każde auto ma własne, bo świeci po swojemu ---------- */
  swiatla() { return { uT: { value: 0 }, uFaza: { value: 0 }, uMoc: { value: .5 }, uKol: { value: kolLin(MGS_NIEB) }, uKol2: { value: kolLin(MGS_NIEB) }, uLad: { value: 0 }, uWiatr: { value: .3 }, uJas: { value: 1 } }; },
  /* opona: cienkie żebra skręcone jak w turbinie, a między nimi osiem świecących płatków */
  matKola(u) {
    const m = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .42, metalness: .35, envMapIntensity: .8 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying float vS; varying vec3 vTy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=uv; vS=position.z>0.?1.:-1.; vTy=normalize(normalMatrix*vec3(-position.y,position.x,0.));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK; varying float vS; varying vec3 vTy; uniform float uT,uMoc,uLad,uJas; uniform vec3 uKol,uKol2; float mZ,mP,mQ; ').replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float mS=1.-abs(vK.y*2.-1.), mZn=vK.y<.5?1.:-1.; mP=vK.x*8.+mZn*(mS*.95+.25*mS*mS); mZ=cos(mP*6.2832*9.); float mW=mix(.035,.27,smoothstep(.24,.74,mS))*smoothstep(.99,.80,mS); mQ=(fract(mP)-.5)/max(mW,.001); normal=normalize(normal+normalize(vTy)*sin(mP*6.2832*9.)*.42*smoothstep(.16,.30,mS));`).replace('#include <color_fragment>', '#include <color_fragment>\n').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        diffuseColor.rgb*=.55+.75*max(mZ,0.); float mS2=1.-abs(vK.y*2.-1.), mM=smoothstep(1.,.86,abs(mQ))*smoothstep(.20,.30,mS2); float mL=smoothstep(.12,.24,abs(fract(mQ*2.5)-.5)); float mF=.72+.28*sin(mS2*11.-uT*(5.+uLad*6.)); vec3 mK=mix(uKol*.55,mix(uKol,vec3(1.),.14),smoothstep(.45,.74,mS2)); float mE=mM*(.25+.75*mL)*mF*uMoc; float mO=smoothstep(.10,.02,abs(abs(mQ)-1.12))*smoothstep(.25,.5,mS2)*.35*uMoc; totalEmissiveRadiance+=(mK*mE*1.25+uKol*mO)*uJas;`);
    }; return m;
  },
  /* światło, które płynie: wstążki wiatru nad autem i za nim */
  matWiatru(u) {
    return new THREE.ShaderMaterial({ uniforms: Object.assign(u, WYS.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nattribute vec4 aW; varying vec4 vW; uniform float uT,uFaza,uWiatr; void main(){ vW=aW; vec3 p=position; float o=max(0.,aW.x-4.9); p.y+=sin(o*3.1-uFaza*2.4+aW.y*20.)*.07*o*min(1.,uWiatr); p.z+=cos(o*2.3-uFaza*1.9+aW.y*31.)*.09*o*min(1.,uWiatr); p.y+=sin(aW.x*2.6-uFaza*2.+aW.y*17.)*.006; vec3 transformed=p;\n#include <project_vertex>\n}',
      fragmentShader: 'varying vec4 vW; uniform float uFaza,uWiatr,uJas; uniform vec3 uKol; void main(){ float d=fract(vW.x*.34+vW.y*7.-uFaza*(.30+.14*vW.w)); float g=pow(d,3.5)*smoothstep(1.,.955,d); float e=fract(vW.x*.21+vW.y*3.7-uFaza*(.21+.1*vW.w)); g+=.55*pow(e,5.)*smoothstep(1.,.97,e); float b=1.-vW.z*vW.z; float k=smoothstep(0.,.5,vW.x)*smoothstep(6.7,5.1,vW.x); vec3 c=mix(uKol,vec3(1.),g*g*.65); gl_FragColor=vec4(c*g*b*b*k*uWiatr*uJas,1.); }' });
  },
  /* czarny panel z przodu: setki punktów światła, przez które od znaku biegnie fala */
  matPanelu(u) {
    return new THREE.ShaderMaterial({ uniforms: Object.assign(u, WYS.u), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: '#include <common>\n#include <clipping_planes_pars_vertex>\nvarying vec2 vQ; void main(){ vQ=vec2(position.z,position.y); vec3 transformed=position;\n#include <project_vertex>\n}',
      fragmentShader: `varying vec2 vQ; uniform float uT,uMoc,uLad,uJas; uniform vec3 uKol; void main(){ vec2 g=vQ*vec2(38.,44.); g.x+=.5*mod(floor(g.y),2.); vec2 k=floor(g), f=fract(g)-.5; vec2 m=(k+.5-vec2(.5*mod(k.y,2.),0.))/vec2(38.,44.); float h=fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453);
        float o=length((m-vec2(0.,.57))*vec2(1.,1.5)), fala=pow(.5+.5*sin(o*13.-uT*(2.4+uLad*6.)),3.), mr=.8+.2*sin(uT*(1.3+h*2.)+h*40.);
        float tab=max(abs(m.x)-.315,abs(m.y-.425)-.085), zn=length(m-vec2(0.,.585))-.125, br=smoothstep(.0,.05,tab)*smoothstep(0.,.03,zn)*smoothstep(.76,.52,abs(m.x));
        float w=.20*(.45+.75*fala), d=length(f*vec2(1.,.864)); float a=(smoothstep(w,w*.35,d)+.22*smoothstep(.5,.0,d)*fala)*br*(.22+.95*fala)*mr; gl_FragColor=vec4(mix(uKol,vec3(1.),.25+.4*fala)*a*min(uMoc,1.6)*uJas,1.); }` });
  },
  /* opona i piasta: przekrój jest prawie kulą */
  kolo() {
    if (this.gK) return this.gK; const q = [[0, .152], [.045, .152], [.058, .146], [.066, .128], [.10, .138], [.16, .170], [.225, .191], [.29, .198], [.345, .188], [.388, .160], [.414, .115], [.427, .06], [.43, 0]], K = new THREE.CatmullRomCurve3([...q, ...q.slice(0, -1).reverse().map(([r, z]) => [r, -z])].map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal').getSpacedPoints(38).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)); const g = new THREE.LatheGeometry(K.reverse(), 64); g.rotateX(Math.PI / 2); return (this.gK = g);
  },
  /* znak marki: pierścień i trzy zakrzywione łopatki */
  znak() {
    if (this.tZ) return this.tZ; const c = plotno(256, 256), g = c.getContext('2d'); g.translate(128, 128); const t = g.createLinearGradient(-90, -110, 90, 110); t.addColorStop(0, '#ffffff'); t.addColorStop(.5, '#aab4bb'); t.addColorStop(1, '#eef3f6'); g.fillStyle = '#0b0d10'; g.beginPath(); g.arc(0, 0, 122, 0, 7); g.fill(); g.strokeStyle = t; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.stroke(); g.fillStyle = t; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3); /* trzy szerokie, zawinięte łopaty jak w wirniku */ g.beginPath(); g.moveTo(-4, -10); g.bezierCurveTo(-40, -44, -30, -92, 14, -97); g.bezierCurveTo(48, -96, 74, -76, 84, -50); g.bezierCurveTo(52, -66, 20, -58, 12, -32); g.bezierCurveTo(8, -20, 4, -14, -4, -10); g.closePath(); g.fill(); g.restore(); } this.tZ = tekstura(c, false); return this.tZ;
  },
  /* ---------- 33 klapki ---------- */
  rzedy: [[-1.905, 3], [-1.755, 4], [-1.605, 5], [-1.455, 4], [-1.305, 5], [-1.155, 4], [-1.005, 5], [-.855, 3]],
  klapki() {
    if (this.L) return this.L; const L = this.L = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); this.rzedy.forEach(([x, n], r) => { const od = n === 3 ? .235 : n === 4 ? .270 : .255; for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * od, h = this.wys(x, z), e = .04, a = (this.wys(x + e, z) - this.wys(x - e, z)) / (2 * e), b = (this.wys(x, z + e) - this.wys(x, z - e)) / (2 * e), s = 1.06 - .62 * Math.abs(z) / .6 * .7, sk = kl(z * .55, -.4, .4); Y.set(-a, 1, -b).normalize(); X.set(-Math.cos(sk), 0, Math.sin(sk)); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); L.push({ M: new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(x + .08, this.wys(x + .08, z) + .0035, z), s, x, z, r, h });
    } }); return L;
  },
  obrysKlapki(u) { /* połowa szerokości wzdłuż klapki: przy zawiasie wąska, potem szeroka i zaokrąglony koniec */ return .5 * (u < .42 ? lerp(.60, 1, Math.sin(u / .42 * Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - ((u - .42) / .58) ** 2.4))); },
  geoKlapki() {
    if (this.gP) return this.gP; const n = 12, m = 8, p = [], c = [], q = (u, v, d) => { const w = this.obrysKlapki(u), z = v * w; return [u, d ? -.01 : .050 * (1 - v * v) * (.35 + .65 * Math.sin(Math.min(1, u * 1.1) * Math.PI)) + .022, z * (d ? .97 : 1)]; }, T = (a, b, e, k) => { p.push(...a, ...b, ...e); for (let i = 0; i < 3; i++) c.push(...k); }, G = rgb(0x64727d), D = rgb(0x0c0d10);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n, b = (i + 1) / n, v = j / m * 2 - 1, w = (j + 1) / m * 2 - 1; for (const d of [0, 1]) { const A = q(a, v, d), B = q(b, v, d), C = q(b, w, d), E = q(a, w, d), k = d ? D : G; if (d) { T(A, B, C, k); T(A, C, E, k); } else { T(A, C, B, k); T(A, E, C, k); } } } for (const v of [-1, 1]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, A = q(a, v, 0), B = q(b, v, 0), C = q(b, v, 1), E = q(a, v, 1); if (v > 0) { T(A, E, C, D); T(A, C, B, D); } else { T(A, C, E, D); T(A, B, C, D); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.gP = zZagieciami(g, 50); if (!this.gP.attributes.uv) this.gP.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.gP.attributes.position.count * 2), 2)); return this.gP;
  },
  /* świecące skrzela pod klapką: paski rosną razem z otwarciem */
  geoSkrzeli() {
    if (this.gS) return this.gS; const p = [], c = [], n = 26, R = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 - 1, u = 1 - .72 * Math.abs(a) ** 1.8; R.push([u * .93, Math.sign(a) * this.obrysKlapki(u) * .86]); }
    for (const [a, b, k] of [[0, .12, .0], [.12, .36, 1], [.36, .46, .03], [.46, .68, .85], [.68, .77, .03], [.77, .95, .7]]) for (let i = 0; i < n; i++) { const [x, z] = R[i], [X, Z] = R[i + 1], A = [x, a * x, z], B = [X, a * X, Z], C = [X, b * X, Z], D = [x, b * x, z]; p.push(...A, ...B, ...C, ...A, ...C, ...D); for (let j = 0; j < 18; j++) c.push(k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return (this.gS = g);
  },
  /* ---------- wstążki wiatru: biegną po blasze od maski na tył i jeszcze kawałek za auto ---------- */
  wstazki() {
    if (this.gW) return this.gW; const p = [], w = [], I = [], dod = (P, N, sz, sd, szyb) => { let d = 0; const o = p.length / 3; P.forEach((q, i) => { if (i) d += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1], q[2] - P[i - 1][2]); for (const e of [-1, 1]) { p.push(q[0] + N[i][0] * sz * e, q[1] + N[i][1] * sz * e, q[2] + N[i][2] * sz * e); w.push(q[0] < 9 ? 2.45 - q[0] : 0, sd, e, szyb); } if (i) { const k = o + i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); };
    const X = []; for (let x = 2.32; x > -4.15; x -= .075) X.push(x); const kon = -2.3;
    for (let i = 0; i < 19; i++) { const f = i / 18 * 2 - 1, sd = (i * .618) % 1, P = [], N = []; for (const x of X) { const u = Math.max(kon, x), r = lerp(.70, .84, kl((1.5 - Math.abs(u)) / 1.5, 0, 1)) * (u > 1.6 ? lerp(1, .72, (u - 1.6) / .8) : 1), z = f * r, y = this.wys(u, z) + .020 + .012 * Math.sin(i * 2.1), za = Math.max(0, kon - x); P.push([x, y - za * (.10 + .05 * sd) - za * za * .02, z * (1 - za * .10)]); N.push([0, 0, 1]); } dod(P, N, .010 + .009 * ((i * .37) % 1), sd, sd); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y0 = .40 + i * .085, sd = (.3 + i * .618 + (s > 0 ? .37 : 0)) % 1, P = [], N = []; for (const x of X) { const u = kl(x, kon, 2.2), nk = Math.min(1, Math.abs(u - 1.5) / .62) * Math.min(1, Math.abs(u + 1.43) / .62), y = lerp(Math.max(y0, .90 + i * .012), y0, nk * nk * (3 - 2 * nk)), za = Math.max(0, kon - x), W = Math.max(this.szer(u, y), (P.sz || 0) - .035); /* pod zderzakiem nadwozie się urywa, a smuga ma płynąć dalej */ P.sz = W; P.push([x, y, s * (W + .022) * (1 - za * .13)]); N.push([0, 1, 0]); } dod(P, N, .008 + .006 * sd, sd, sd); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 4)); g.setIndex(I); return (this.gW = g);
  },
  /* poświata na jezdni pod autem */
  poswiata() { if (this.tP) return this.tP; const c = plotno(256, 128), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); g.globalCompositeOperation = 'lighter'; const o = (x, y, r, a) => { const t = g.createRadialGradient(x, y, 0, x, y, r); t.addColorStop(0, `rgba(255,255,255,${a})`); t.addColorStop(.45, `rgba(255,255,255,${a * .42})`); t.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = t; g.fillRect(0, 0, 256, 128); }; for (const x of [62, 188]) for (const y of [34, 94]) o(x, y, 34, .8); g.setTransform(1, 0, 0, .5, 0, 32); o(128, 64, 124, .55); this.tP = tekstura(c, false); return this.tP; },

  /* ---------- całe auto ---------- */
  zrob(kol) {
    const t = TYPY.mgs, G = new THREE.Group(); suv.materialy(); if (!t.S) t.S = ksztalt(t); if (!this.gB) this.gB = new Map(); if (!this.gB.has(kol)) this.gB.set(kol, this.geo(kol)); const [gN, gSz] = this.gB.get(kol), c = new THREE.Mesh(gN, MATP.lakierM), u = this.swiatla(), U = G.userData = { t, dl: t.dl, sz: t.sz, kola: [], nadwozie: c, kol, mgs: true, u }; c.castShadow = c.receiveShadow = true; G.add(c);
    const S = this.stale || (this.stale = this.wspolneMat()), R = U.mg = { kat: new Float32Array(33), wnetrze: this.wnetrze(u, S) }; c.add(R.wnetrze); R.szyby = new THREE.Mesh(gSz, S.szklo); R.szyby.renderOrder = 4; c.add(R.szyby);
    /* koła: prawie kule, z podświetleniem i znakiem na piaście */
    const mK = R.mK = this.matKola(u); for (const x of t.os) for (const s of [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(this.kolo(), mK), d = new THREE.Mesh(this.gD || (this.gD = new THREE.CircleGeometry(.047, 28)), S.znak); d.position.z = s * .1535; if (s < 0) d.rotation.y = Math.PI; k.add(d); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, s * (t.sz / 2 - .235)); G.add(q); U.kola.push({ q, k, przod: x > 0, x0: x, z0: s * (t.sz / 2 - .235) }); }
    /* klapki */
    R.pl = new THREE.InstancedMesh(this.geoKlapki(), MATP.lakierM, 33); R.sk = new THREE.InstancedMesh(this.geoSkrzeli(), R.mS = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }), 33); R.pl.castShadow = true; for (const m of [R.pl, R.sk]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); c.add(m); }
    /* wiatr, poświata i światła, które świecą zawsze */
    R.wi = new THREE.Mesh(this.wstazki(), this.matWiatru(u)); R.wi.frustumCulled = false; R.wi.renderOrder = 5; c.add(R.wi); R.po = new THREE.Mesh(this.gO || (this.gO = new THREE.PlaneGeometry(7.4, 4.3)), new THREE.MeshBasicMaterial({ map: this.poswiata(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); R.po.rotation.x = -Math.PI / 2; R.po.position.y = .045; R.po.renderOrder = 2; G.add(R.po);
    const N = (f, e) => noweAuta.nakladka('mgs', f, e), W = this.sw || (this.sw = { stop: N((k, x) => k === 4 && x < 0, .004), refl: N((k, x) => k === 5 && x > 0, .0022), stale: N((k, x) => k === 5 && x > 0, .0012), panel: N((k, x) => k === 2 && x > 1.6, .0016), wst: N((k, x, y, z) => k === 4 && x < 0 && Math.abs(z) < .16, .005), lewy: N((k, x, y, z) => (k === 5 || k === 4) && z < -.42, .0055), prawy: N((k, x, y, z) => (k === 5 || k === 4) && z > .42, .0055) });
    R.dz = new THREE.Mesh(W.stale, S.dzien); c.add(R.dz); R.pn = new THREE.Mesh(W.panel, this.matPanelu(u)); R.pn.renderOrder = 5; c.add(R.pn); for (const [n, m] of [['stop', MATP.stop], ['wst', MATP.wst], ['lewy', MATP.kier], ['prawy', MATP.kier], ['refl', MATP.reflektor]]) { const s = U[n] = new THREE.Mesh(W[n], m); s.visible = false; G.add(s); }
    const s = new THREE.Mesh(geoLamp.snop || (geoLamp.snop = new THREE.PlaneGeometry(11, 26)), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(t.dl / 2 + 12.6, .05, .6); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(s); tablice(G, 'MGS 33'); lzejsze.dodaj(G); this.anim(G, 0, { v: 9, pokaz: true }); return G;
  },
  wspolneMat() {
    return { szklo: new THREE.MeshPhysicalMaterial({ color: 0x0a1016, roughness: .04, metalness: 0, transparent: true, opacity: .56, envMapIntensity: 1.3, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }), znak: new THREE.MeshBasicMaterial({ map: this.znak(), color: 0xe8eef2 }), dzien: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      biel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, envMapIntensity: .75, side: THREE.DoubleSide }) };
  },
  /* ---------- wnętrze: widać je i przez szyby, i z miejsca kierowcy ---------- */
  geoWnetrza() {
    if (this.gI) return this.gI; const P = new Partia(), J = new Partia(), Wy = (x, z) => this.wys(x, z), BI = 0xe3e6e8, SZ = 0xa9b0b5, DR = 0x453729, I0 = new THREE.Matrix4();
    /* podsufitka i boki: ta sama blacha widziana od środka */
    { const C = noweAuta.dane('mgs')[0], p = [], c = [], cb = rgb(0xced3d7), cd = rgb(0x9a8f84), cc = rgb(0x31363c); for (let i = 0; i < C.t.length; i += 3) { const v = [C.t[i], C.t[i + 1], C.t[i + 2]], k = C.k[v[0]]; if (k === 1 || k === 2 || k === 7 || k > 9) continue; const x = (C.p[v[0] * 3] + C.p[v[1] * 3] + C.p[v[2] * 3]) / 3, y = (C.p[v[0] * 3 + 1] + C.p[v[1] * 3 + 1] + C.p[v[2] * 3 + 1]) / 3; if (x < -1.12 || x > 1.34 || y < .24) continue; /* przed szybą kierowca patrzy na drogę ponad niskim nosem */ if (x > .98 && y > .62 && Math.abs(C.p[v[0] * 3 + 2]) < .66) continue; for (const j of [v[0], v[2], v[1]]) { for (let m = 0; m < 3; m++) p.push(C.p[j * 3 + m] - C.q[j * 3 + m] * .026); c.push(...(k === 2 ? cc : y > .62 ? cb : cd)); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); P.siatka(zZagieciami(g, 60), I0); }
    /* podłoga z drewna i tylna ściana kabiny */
    { const R = []; for (let x = -1.10; x <= 1.26; x += .118) { const r = []; for (let j = 0; j <= 16; j++) { const f = j / 16 * 2 - 1, z = f * .80; r.push([x, .285 + .17 * Math.abs(f) ** 4, z]); } R.push(r); } loft(P, R, DR, false, 60); const T = []; for (let j = 0; j <= 14; j++) { const z = (j / 14 * 2 - 1) * .74, h = Wy(-.86, z) - .035, r = []; for (let i = 0; i <= 9; i++) { const f = i / 9, y = lerp(.28, h, f); r.push([-1.02 + .20 * f * f + .05 * (z / .74) ** 2, y, z]); } T.push(r); } loft(P, T, SZ, false, 60); }
    /* deska: jedna biała fala od szyby do środka auta */
    { const T = []; for (let j = 0; j <= 28; j++) { const f = j / 28 * 2 - 1, z = f * .86, a = Math.abs(f), g = Math.exp(-((z / .20) ** 2)), xk = .665 - .10 * (z / .75) ** 2, w = gladko(.40, .58, Math.abs(z)), h = Math.min(.896, Wy(1.18, z) - .05), r = [[1.24, h, z], [1.08, h - .006, z], [.92, .862 - .02 * a * a, z], [xk + .10, .810, z], [xk + .03, .794, z], [xk, .770, z], [xk + .012, .738 - .02 * g, z], [xk + .07, .700 - .03 * g, z], [xk + .19, .645 - .04 * g, z], [lerp(1.10, .97, w), .53 - .06 * g, z], [lerp(1.19, 1.0, w), .27, z]]; T.push(r); } loft(P, T, BI, false, 70); }
    this.konsola(P, J); this.fotele(P, J);
    /* świetlne łuki na bokach i z tyłu oraz listwy przy podłodze, widoczne przez szyby */
    for (const s of [-1, 1]) { J.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1.10, .44], [.70, .385], [.10, .365], [-.50, .37], [-.90, .42]].map(([x, y]) => new THREE.Vector3(x, y, s * .755))), 40, .0055, 6), I0, 0xffffff); for (let e = 0; e < 4; e++) { const q = e * .045; J.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.955, .46 + q], [-.93 + q * .2, .70], [-.88, .92 - q], [-.875, .96 - q], [-.90, .86 - q * .8], [-.935, .60 + q * .5]].map(([x, y], i) => new THREE.Vector3(x + .055, y, s * (.60 - q * 2.2 - (i > 2 ? .16 : 0) + (i === 3 ? .06 : 0)))), true), 50, .0030, 5, true), I0, 0xffffff); } }
    return (this.gI = [P.geometria(), J.geometria()]);
  },
  konsola(P, J) {
    const BI = 0xe3e6e8, I0 = new THREE.Matrix4();
    /* konsola: mostek od deski do podłokietnika, na nim leży pad */
    { const S = [[.80, .765, .30], [.67, .728, .205], [.54, .688, .165], [.42, .664, .152], [.30, .655, .152], [.16, .643, .150], [-.02, .618, .142], [-.20, .590, .130], [-.42, .560, .115], [-.62, .520, .10]], R = S.map(([x, y, w]) => { const r = []; for (let j = 0; j <= 14; j++) { const a = Math.PI * j / 14, k = Math.cos(a), s = Math.sin(a); r.push([x, y - .20 * (1 - Math.pow(s, .32)), -k * w * (s < .5 ? 1.0 : 1)]); } return r; }); loft(P, R, BI, false, 60); for (const s of [-1, 1]) J.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(S.map(([x, y, w]) => new THREE.Vector3(x, y - .052, s * (w * .985 + .002)))), 40, .0042, 6), I0, 0xffffff); }
  },
  fotele(P, J, gdzie) {
    const GR = 0x3b4046, I0 = new THREE.Matrix4();
    /* fotele: jedna gięta skorupa, siedzisko przechodzi w oparcie i zagłówek */
    for (const z0 of gdzie || [-.37, .37]) { const K = new THREE.CatmullRomCurve3([[.34, .455], [.20, .468], [-.02, .425], [-.22, .405], [-.38, .455], [-.49, .600], [-.575, .760], [-.655, .915], [-.70, 1.02], [-.715, 1.085]].map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 30, R = [], B = [], kr = [[], []], srod = [[], []]; for (let i = 0; i <= n; i++) { const f = i / n, q = K.getPoint(f), d = K.getTangent(f), nx = d.y, ny = -d.x, w = (.255 - .035 * Math.cos(f * 9) * .4) * Math.pow(Math.sin(Math.PI * kl(f * .90 + .055, 0, 1)), .30) * (f > .78 ? lerp(1, .60, (f - .78) / .22) : 1), r = [], b = []; for (let j = 0; j <= 14; j++) { const v = j / 14 * 2 - 1, wk = .070 * Math.pow(Math.abs(v), 2.4) * Math.sin(Math.PI * kl(f, .08, .94)) - .018 * (1 - v * v); r.push([q.x - nx * wk * -1, q.y - ny * wk * -1, z0 + v * w]); b.push([q.x - nx * (-wk + .05 * (1 - v ** 6) + .012), q.y - ny * (-wk + .05 * (1 - v ** 6) + .012), z0 + v * w]); } R.push(r); B.push(b.reverse()); kr[0].push(new THREE.Vector3(...r[0])); kr[1].push(new THREE.Vector3(...r[14])); srod[0].push(new THREE.Vector3(r[3][0] + nx * .002, r[3][1] + ny * .002, r[3][2])); srod[1].push(new THREE.Vector3(r[11][0] + nx * .002, r[11][1] + ny * .002, r[11][2])); }
      loft(P, R.map((r, i) => [...r, ...B[i]]), 0xeef0f1, true, 60); const C = new THREE.CatmullRomCurve3([...kr[0], ...kr[1].slice().reverse()], true); J.siatka(new THREE.TubeGeometry(C, 120, .0052, 6, true), I0, 0xffffff); for (let e = 1; e < 4; e++) { const l = [...srod[0].slice(3 + e * 2, 14 - e), ...srod[1].slice(3 + e * 2, 14 - e).reverse()].map((v, i, a) => v.clone().setZ(z0 + (v.z - z0) * (1.35 - e * .3))); P.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, true), 60, .0014, 5, true), I0, 0x9aa1a6); } for (let e = 0; e < 4; e++) { const l = [...srod[0].slice(17 + e, 28 - e), ...srod[1].slice(17 + e, 28 - e).reverse()].map(v => v.clone().setZ(z0 + (v.z - z0) * (1.4 - e * .32))); P.siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, true), 60, .0014, 5, true), I0, 0x9aa1a6); }
      P.siatka(new THREE.CylinderGeometry(.10, .16, .13, 24).scale(1.5, 1, 1), mac(-.10, .335, z0), GR); }
  },
  wnetrze(u, S) {
    const W = new THREE.Group(), [a, b] = this.geoWnetrza(), m = new THREE.Mesh(a, S.biel), led = new THREE.MeshBasicMaterial({ color: kolLin(MGS_NIEB), toneMapped: false }); m.receiveShadow = true; m.frustumCulled = false; W.add(m); const l = new THREE.Mesh(b, led); W.add(l); W.userData = { led };
    /* pad: trzy białe stopnie, a między nimi świecące pierścienie */
    if (!this.gPad) { const P = new Partia(), J = new Partia(), st = (r, h, y, k) => P.siatka(new THREE.LatheGeometry([[0, y + h], [r * .55, y + h * .96], [r * .86, y + h * .72], [r * .985, y + h * .34], [r, y]].map(q => new THREE.Vector2(...q)).reverse(), 48), new THREE.Matrix4(), k); st(.092, .020, .000, 0xf2f4f5); st(.070, .021, .022, 0xf4f6f7); st(.048, .022, .044, 0xf6f8f9); for (const [r, y] of [[.0925, -.001], [.0735, .0205], [.0515, .0425]]) J.siatka(new THREE.TorusGeometry(r, .0042, 8, 56), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, 0), 0xffffff); P.siatka(new THREE.TorusGeometry(.118, .0012, 6, 60), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, -.006, 0), 0x9aa1a6); this.gPad = [P.geometria(), J.geometria()]; }
    const p = W.userData.pad = new THREE.Group(); p.add(new THREE.Mesh(this.gPad[0], S.biel), new THREE.Mesh(this.gPad[1], led)); p.position.set(...this.PAD); p.scale.set(1.15, 1, 1); W.add(p); return W;
  },
  PAD: [.300, .660, 0],

  /* ---------- ruch i światło; s: v, ham, gaz, sprint, laduje, klapy, wzbil ---------- */
  anim(G, dt, s) {
    const U = G.userData, R = U.mg, u = U.u, V = Math.abs(s.v || 0), L = this.klapki(), d = Math.min(.05, dt || 0), noc = pogoda.noc, dz = (a, b, w) => a + (b - a) * (dt ? Math.min(1, d * w) : 1); R.t = (R.t || 0) + d; const t = R.t; u.uT.value = t;
    /* im szybciej jedziesz, tym szybciej wieje */
    u.uFaza.value = (u.uFaza.value + d * (.35 + V * .16 + (s.sprint ? 5 : 0))) % 1e4; /* zza szyby wiatr jest ledwo widoczny, żeby nie zasłaniał drogi */ u.uWiatr.value = (R.wm = dz(R.wm || 0, (V < .6 ? .10 : .26 + kl(V / 32, 0, 1) * .85) * (s.sprint ? 1.9 : 1) + (s.laduje ? .12 : 0), 3)) * (s.kab ? .22 : 1); u.uJas.value = noc ? 1.25 : 1; const lad = u.uLad.value = dz(u.uLad.value, s.laduje ? 1 : 0, 4), ham = R.ham = dz(R.ham || 0, s.ham ? 1 : 0, 9), sp = R.sp = dz(R.sp || 0, s.sprint ? 1 : 0, 5);
    const K = this.kol || (this.kol = [MGS_NIEB, MGS_CZER, MGS_ZIEL, MGS_FIOL].map(k => kolLin(k))); const k0 = s.led || K[0]; u.uKol.value.copy(k0).lerp(K[3], sp * .75).lerp(K[1], ham * .9).lerp(K[2], lad); u.uMoc.value = (noc ? 1.35 : 1.15) * (1 + sp * .7) * (1 + lad * .45 * Math.sin(t * 9)); const led = R.wnetrze.userData.led.color; led.copy(k0).lerp(K[3], sp * .7).lerp(K[2], lad); led.multiplyScalar(1 + .12 * Math.sin(t * 2.2)); R.po.material.color.copy(u.uKol.value).multiplyScalar((noc ? .95 : .30) * (1 + sp)); 
    /* drżenie opon w czasie ładowania */
    for (const w of U.kola) { const o = lad * .006; w.q.position.y = U.t.kolo + (s.koloY || 0) + o * Math.sin(t * 74 + w.x0 * 9); w.q.scale.set(1 + lad * .018 * Math.sin(t * 58 + w.z0), 1 + lad * .018 * Math.sin(t * 66), 1 + lad * .03 * Math.sin(t * 51 + w.x0)); }
    /* klapki: hamowanie stawia je pionowo, przy dużej prędkości falują, a w spoczynku leżą */
    const M = _mgM, Q = _mgQ, k1 = kl(V / 6, 0, 1), k2 = gladko(17, 34, V); for (let i = 0; i < 33; i++) { const f = L[i], fala = Math.sin(t * (2.2 + k2 * 5 + sp * 6) + f.x * 3.4 + Math.abs(f.z) * 2.2), c = s.klapy ? 1.18 : s.pokaz ? .62 + .10 * fala : Math.max(ham * (1.02 + .06 * fala) * kl(V / 3 + (R.hamT || 0), .25, 1), k1 * (.07 + .06 * fala) + k2 * (.24 + .13 * fala) + sp * (.10 + .10 * fala), lad * (.16 + .16 * Math.sin(t * 3 + f.x * 4))); R.kat[i] = dt ? R.kat[i] + (c - R.kat[i]) * Math.min(1, d * (s.klapy ? 13 : 9 - f.r * .55)) : c; const a = Math.max(0, R.kat[i]); M.copy(f.M).multiply(Q.makeRotationZ(a)).multiply(_mgS.makeScale(.170 * lerp(.86, 1.08, (f.s - .55) / .5), .16, .212 * f.s)); R.pl.setMatrixAt(i, M); M.copy(f.M).multiply(_mgS.makeScale(.170 * lerp(.86, 1.08, (f.s - .55) / .5) * Math.cos(a), Math.max(.0005, .163 * Math.sin(a)), .212 * f.s)); R.sk.setMatrixAt(i, M); }
    R.pl.instanceMatrix.needsUpdate = R.sk.instanceMatrix.needsUpdate = true; R.mS.color.copy(u.uKol.value).lerp(K[1], s.klapy || s.pokaz ? .85 : ham * .3).multiplyScalar(1.1);
  }
};
const _mgM = new THREE.Matrix4(), _mgQ = new THREE.Matrix4(), _mgS = new THREE.Matrix4();
