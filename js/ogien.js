/* ============================================================
   OGIEŃ — wielkie wybuchy: kula ognia, czarny dym, płonące odłamki,
   fala uderzeniowa, błysk na całą okolicę i pożar na gruzach.
   Każdy kłąb ma swoją temperaturę: świeci na biało, stygnie przez
   pomarańcz i czerwień, a na końcu zostaje z niego czarny dym.
   Wszystkie kłęby to jedna siatka, więc karta graficzna rysuje je naraz.
   ============================================================ */
'use strict';
const OGN_N = 1000, OGN_P = 19;
const ogien = {
  d: new Float32Array(OGN_N * OGN_P), nr: 0, zywe: 0, m: null, race: [], ogniska: [], potem: [], fale: [], lun: 0, lunT: 1, jas: 0, zmecz: 0, tE: 0, kol: [],
  slaby() { return zapis.ust.jakosc === 'niska'; },
  /* chmurzasty szum, który składa się na brzegach bez szwu */
  szum() {
    const n = 256, c = plotno(n, n), g = c.getContext('2d'), I = g.createImageData(n, n), los = _lcg(4711), T = []; for (let o = 0; o < 6; o++) { const k = 4 << o, a = new Float32Array(k * k); for (let i = 0; i < a.length; i++) a[i] = los(); T.push([k, a]); }
    const w = new Float32Array(n * n); let mn = 9, mx = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, m = .5; for (const [k, a] of T) { const X = x / n * k, Y = y / n * k, i = Math.floor(X), j = Math.floor(Y); let f = X - i, h = Y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (p, r) => a[(r % k) * k + p % k]; s += m * Math.abs(((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h) * 2 - 1); m *= .52; } w[y * n + x] = s; if (s < mn) mn = s; if (s > mx) mx = s; }
    for (let i = 0; i < w.length; i++) { const v = 255 * (1 - (w[i] - mn) / (mx - mn)); I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = v; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  },
  gotuj() {
    if (this.m) return; const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(OGN_N * 4), 4); b.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, b); }; a('aP'); a('aQ'); a('aS'); G.instanceCount = 0;
    const M = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { szum: { value: this.szum() }, jas: { value: 1 }, ...WYS.u },
      /* aP: miejsce i promień; aQ: żar, krycie, obrót, ziemia; aS: ziarno, wiek, jasność dymu */
      vertexShader: WYS_GLSL + `attribute vec4 aP; attribute vec4 aQ; attribute vec4 aS; varying vec2 vU; varying vec4 vS; varying vec3 vH;
void main(){ float c = cos(aQ.z), s = sin(aQ.z); vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y); vec4 p = viewMatrix * vec4(aP.x, aP.y + wysD(aP.xz), aP.z, 1.);
  float gora = aP.y + aP.w * (q.x * viewMatrix[1][0] + q.y * viewMatrix[1][1]); vU = position.xy; vS = aS; vH = vec3(aQ.x, aQ.y * smoothstep(.6, 1.6 + aP.w * .55, -p.z), smoothstep(-.12, .4, (gora - aQ.w) / aP.w)); p.xy += q * aP.w; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D szum; uniform float jas; varying vec2 vU; varying vec4 vS; varying vec3 vH;
void main(){ float r = dot(vU, vU); if (r > 1.) discard; vec2 o = vS.xy, u = vU * .2 + o; float n = texture2D(szum, u + vec2(0., -vS.z * .05)).r, m = texture2D(szum, vU * .47 - o.yx + vec2(vS.z * .07, 0.)).r, w = n * .62 + m * .38;
  float g = (1. - r) * 1.25 + (w - .62) * 1.7, a = smoothstep(.04, .42, g) * vH.y * vH.z; if (a < .004) discard;
  float z = vH.x * (.3 + .95 * g * (.45 + w * .8)); vec3 f = vec3(smoothstep(.1, .62, z), smoothstep(.1, 1.02, z) * .8, smoothstep(.72, 1.5, z) * .72) * 1.25; float zar = clamp(f.r, 0., 1.);
  float sw = .62 + (w - texture2D(szum, u + vec2(.012, .03)).r * .62 - m * .38) * 2.6 + vU.y * .16; vec3 d = vec3(1., .96, .92) * vS.w * clamp(sw, .25, 1.5) * jas; gl_FragColor = vec4((d * (1. - zar) + f) * a, a * (1. - .42 * zar)); }`
    });
    const m = this.m = new THREE.Mesh(G, M); m.frustumCulled = false; m.renderOrder = 6; scena.add(m); this.swiatlo = new THREE.AmbientLight(0xff7420, 0); scena.add(this.swiatlo);
  },
  /* jeden kłąb: zar 1.5 = biały, 0 = sam dym; styg = jak szybko stygnie; unos = jak mocno ciągnie go w górę */
  klab(x, y, z, vx, vy, vz, zycie, r0, r1, zar, styg, kr, unos, opor, dno, dym) {
    this.gotuj(); let i = this.nr; for (let j = 0; j < 60; j++) { i = (i + 1) % OGN_N; if (this.d[i * OGN_P + 7] <= 0) break; } this.nr = i; this.d.set([x, y, z, vx, vy, vz, 0, zycie, r0, r1, zar, styg, kr, unos, opor, dno, Math.random() * TAU, rozrzut(.7), dym === undefined ? losuj(.07, .17) : dym], i * OGN_P); this.zywe = Math.max(this.zywe, zycie);
  },
  /* ---------- kula ognia o promieniu R ---------- */
  kula(x, y, z, R, gr, moc) {
    const k = (moc || 1) * (this.slaby() ? .5 : 1), n = Math.round((24 + R * 1.7) * k); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, h = losuj(-.25, 1), c = Math.sqrt(1 - h * h), s = Math.pow(Math.random(), .45), V = R * 3.1 * s; this.klab(x + Math.cos(a) * c * R * .16, Math.max(gr + .4, y + h * R * .16), z + Math.sin(a) * c * R * .16, Math.cos(a) * c * V, h * V * .95 + R * .25, Math.sin(a) * c * V, losuj(1.3, 2.7) * (.75 + R * .022), R * losuj(.14, .24), R * losuj(.36, .58), losuj(1.25, 1.75), losuj(.75, 1.5), losuj(.85, 1), R * .32, 3.3, gr); }
  },
  /* słup dymu z ogniem w środku, który wyrasta z wybuchu */
  slup(x, y, z, R, gr) { const n = Math.round((this.slaby() ? 12 : 30) * kl(R / 12, .5, 1.3)); for (let i = 0; i < n; i++) { const t = i / n; this.klab(x + rozrzut(R * .25), y + R * .2, z + rozrzut(R * .25), rozrzut(R * .16), R * (.35 + t * 1.25), rozrzut(R * .16), losuj(5, 9.5), R * .22, R * losuj(.5, .95), losuj(1, 1.5), losuj(.5, .95), .88, R * .07, .55, gr, losuj(.05, .12)); } },
  /* błysk na okolicę: jeden, który łagodnie gaśnie; przy wielu wybuchach pod rząd kolejne są coraz słabsze, żeby obraz nie migał */
  blysk(m) { m /= 1 + this.zmecz * 1.5; this.zmecz = Math.min(4, this.zmecz + .8); this.lun = Math.max(this.lun, m); return 1 / (1 + this.zmecz * .3); },
  wybuch(x, y, z, gr, R, dom) {
    const d = Math.hypot(x - gracz.x, z - gracz.z), bl = kl(1.25 - d / 260, 0, 1); this.kula(x, y, z, R, gr); this.slup(x, y, z, R, gr); this.fala(x, z, gr, R * 3.4); { const s = this.blysk(bl * kl(R / 11, .3, 1.5)); dzialo.blask(x, y + R * .15, z, R * 4.6 * s, 2.6); dzialo.blask(x, y + R * .3, z, R * 3 * s, .7); } this.lunT = dom ? .9 : 1.7;
    const n = Math.round((this.slaby() ? 5 : 11) * (dom ? 1.5 : 1)); for (let i = 0; i < n; i++) { const a = i / n * TAU + rozrzut(.4), v = losuj(.7, 1.5) * (7 + R * .75); this.race.push({ x, y: y + 1, z, vx: Math.cos(a) * v * .8, vy: v * losuj(.7, 1.35), vz: Math.sin(a) * v * .8, t: 0, gr, r: losuj(.5, 1) * (.5 + R * .055), w: 0 }); }
    if (!dom) { this.zapal(x, gr, z, 1.5, 13); return; }
    /* w budynku wybucha jeszcze kilka razy, coraz gdzie indziej */
    const H = dom.H; [[.13, .7], [.3, .85], [.52, .62], [.85, .5]].forEach(([t, s], i) => { const a = Math.random() * TAU, X = lerp(x, dom.x, .75) + Math.cos(a) * R * .55, Z = lerp(z, dom.z, .75) + Math.sin(a) * R * .55, Y = gr + H * losuj(.25, .95); this.potem.push({ t, f: () => { this.kula(X, Y, Z, R * s, gr, .62); dzialo.blask(X, Y, Z, R * s * 2.2, 2.2); if (bl) dzwiek.huk(bl * .65, .8 + i * .2); } }); }); for (let i = 0; i < 8; i++) this.zapal(lerp(x, dom.x, losuj(.1, 1.2)) + rozrzut(R * .5), gr, lerp(z, dom.z, losuj(.1, 1.2)) + rozrzut(R * .5), losuj(2.4, 4.4), losuj(34, 60), 1.6 + i * .25, dom.Z);
  },
  /* mały wybuch mini pocisku: kula ognia i błysk, bez pożaru dookoła */
  maly(x, y, z, gr, R) { const d = Math.hypot(x - gracz.x, z - gracz.z), s = this.blysk(kl(1.25 - d / 160, 0, 1) * .25); this.kula(x, y, z, R, gr); this.fala(x, z, gr, R * 3); dzialo.blask(x, y + R * .2, z, R * 3.4 * s, 3.2); this.lunT = Math.max(this.lunT || 0, .5); },
  /* biały pierścień powietrza, który pędzi po ziemi */
  fala(x, z, gr, R) {
    if (!this.fT) this.fT = dzialo.tex((g, n) => { const q = g.createRadialGradient(n / 2, n / 2, n * .3, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,190,110,0)'); q.addColorStop(.62, 'rgba(255,214,160,.28)'); q.addColorStop(.86, 'rgba(255,248,235,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }, 256);
    let f = this.fale.find(q => q.t > 1); if (!f) { f = { m: new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.fT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })) }; f.m.frustumCulled = false; f.m.renderOrder = 4; scena.add(f.m); this.fale.push(f); } f.t = 0; f.R = R; f.m.position.set(x, gr + .25, z); f.m.visible = true;
  },
  /* ognisko: pali się na ziemi, na gruzach albo na wraku */
  zapal(x, y, z, r, czas, za, Z) { if (this.ogniska.length > 30) this.ogniska.shift(); this.ogniska.push({ x, y, z, r, t: -(za || 0), czas, w: 0, Z }); },
  /* pożar na gruzach tego domu gaśnie */
  zgas(Z) { this.ogniska = this.ogniska.filter(q => q.Z !== Z && !wWieloboku(Z.dom.p, q.x, q.z)); },
  /* płomień i dym jednego ogniska; wołane mniej więcej 14 razy na sekundę */
  plomien(x, y, z, r, moc) { if (Math.random() < .35 + moc) for (let i = 0; i < 2; i++) this.klab(x + rozrzut(r * .55), y + r * losuj(.15, .5), z + rozrzut(r * .55), rozrzut(.4), losuj(1.6, 3.2) * (.6 + r * .35), rozrzut(.4), losuj(.45, .95), r * losuj(.45, .75), r * .22, losuj(1, 1.45) * moc, .9, .9, .8, .3, y - .3); if (Math.random() < .3) this.klab(x + rozrzut(r * .4), y + r * 1.2, z + rozrzut(r * .4), .5 + rozrzut(.5), losuj(1.8, 3.4), rozrzut(.5), losuj(3.4, 6), r * .5, r * losuj(1.5, 2.4), .35 * moc, 1.6, .5, .25, .25, y - .3, losuj(.05, .13)); },
  /* ---------- co klatkę ---------- */
  krok(dt) {
    if (!this.m) { if (gracz.czolg || gracz.heli || ruch.goscie && ruch.goscie.length) this.gotuj(); return; } if (dt > 0) {
      for (let i = this.potem.length - 1; i >= 0; i--) if ((this.potem[i].t -= dt) <= 0) this.potem.splice(i, 1)[0].f(); this.tE -= dt; const tyk = this.tE <= 0; if (tyk) this.tE = .07;
      for (let i = this.race.length - 1; i >= 0; i--) { const q = this.race[i]; q.t += dt; q.vy -= 9.81 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.gr || q.t > 3.4) { if (q.t < 3.4 && Math.random() < .3) this.zapal(q.x, q.gr, q.z, .8, losuj(5, 11)); this.race.splice(i, 1); continue; } if ((q.w -= dt) > 0) continue; q.w = .034; const s = kl(1.25 - q.t * .42, .25, 1); this.klab(q.x, q.y, q.z, q.vx * .12 + rozrzut(.4), q.vy * .12, q.vz * .12 + rozrzut(.4), losuj(.6, 1.5), q.r * .8 * s, q.r * 1.7, 1.45 * s, 2.2, .8, .5, 1, q.gr); }
      /* kawałki budynku lecą, ciągnąc za sobą ogień */
      for (const Z of zawal.l) if (Z.plona && Z.czynne) for (const b of Z.plona) { if (b.st === 1 && (b.wO = (b.wO || 0) - dt) <= 0) { b.wO = .065; const s = kl(1.3 - b.t * .3, .35, 1); this.klab(b.x + rozrzut(.5), b.y, b.z + rozrzut(.5), b.v[0] * .2, b.v[1] * .15, b.v[2] * .2, losuj(.7, 1.6), 1.05 * s, 2.3, 1.4 * s, 1.9, .78, .6, 1, Z.gr); } else if (b.st === 2 && !b.zga) { b.zga = 1; if (Math.random() < .5) this.zapal(b.x, b.y, b.z, losuj(1, 2), losuj(14, 32)); } }
      if (tyk) for (let i = this.ogniska.length - 1; i >= 0; i--) { const q = this.ogniska[i]; q.t += .07; if (q.t > q.czas) { this.ogniska.splice(i, 1); continue; } if (q.t > 0 && Math.hypot(q.x - gracz.x, q.z - gracz.z) < 260) this.plomien(q.x, q.Z ? q.Z.gr + q.Z.profil(q.x, q.z) * q.Z.wzrost + .2 : q.y, q.z, q.r, kl((q.czas - q.t) / 6, .15, 1)); }
      for (const f of this.fale) { if (f.t > 1) continue; f.t += dt * 1.9; const t = Math.min(1, f.t), r = f.R * (1 - (1 - t) ** 2.2) * 2; f.m.scale.set(r, 1, r); f.m.material.opacity = (1 - t) ** 1.5 * .8; if (f.t > 1) f.m.visible = false; }
      if (this.lun > 0) this.lun = Math.max(0, this.lun - dt * this.lunT * (.25 + this.lun)); this.zmecz = Math.max(0, this.zmecz - dt * .3); this.jas += (this.lun - this.jas) * Math.min(1, dt * 13); if (!this.lun && this.jas < .003) this.jas = 0; this.swiatlo.intensity = this.jas * (pogoda.noc ? 1.4 : 2.2);
    }
    const G = this.m.geometry; if (this.zywe <= 0) { G.instanceCount = 0; return; } this.zywe -= dt; const d = this.d, K = this.kol, C = kamera.position; let n = 0;
    for (let i = 0; i < OGN_N; i++) { const o = i * OGN_P; if (d[o + 7] <= 0) continue; if ((d[o + 6] += dt) >= d[o + 7]) { d[o + 7] = 0; continue; } const q = Math.exp(-d[o + 14] * dt); d[o + 3] *= q; d[o + 5] *= q; d[o + 4] = d[o + 4] * q + d[o + 13] * dt; d[o] += d[o + 3] * dt; d[o + 1] = Math.max(d[o + 15] + .2, d[o + 1] + d[o + 4] * dt); d[o + 2] += d[o + 5] * dt; const e = K[n] || (K[n] = { o: 0, d: 0 }); e.o = o; e.d = (d[o] - C.x) ** 2 + (d[o + 1] - C.y) ** 2 + (d[o + 2] - C.z) ** 2; n++; }
    /* dalsze najpierw, żeby bliższe kłęby je zasłaniały */
    const L = K.slice(0, n).sort((a, b) => b.d - a.d), P = G.attributes.aP.array, Q = G.attributes.aQ.array, S = G.attributes.aS.array; for (let j = 0; j < n; j++) { const o = L[j].o, w = d[o + 6], t = w / d[o + 7], i = j * 4, z = o / OGN_P; P[i] = d[o]; P[i + 1] = d[o + 1]; P[i + 2] = d[o + 2]; P[i + 3] = lerp(d[o + 8], d[o + 9], 1 - (1 - t) ** 2.4); Q[i] = d[o + 10] * Math.exp(-d[o + 11] * w); Q[i + 1] = d[o + 12] * Math.min(1, w * 22) * Math.min(1, (1 - t) * 1.9); Q[i + 2] = d[o + 16] + d[o + 17] * w; Q[i + 3] = d[o + 15]; S[i] = z * .377 % 1; S[i + 1] = z * .619 % 1; S[i + 2] = w; S[i + 3] = d[o + 18]; }
    G.instanceCount = n; for (const a of ['aP', 'aQ', 'aS']) G.attributes[a].needsUpdate = true; this.m.material.uniforms.jas.value = pogoda.noc ? .4 : 1.15;
  },
  czysc() { this.d.fill(0); this.zywe = this.lun = this.jas = this.zmecz = 0; this.race = []; this.ogniska = []; this.potem = []; for (const f of this.fale) { f.t = 2; f.m.visible = false; } if (this.m) { this.m.geometry.instanceCount = 0; this.swiatlo.intensity = 0; } }
};
