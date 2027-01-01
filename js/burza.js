/* ============================================================
   BURZA I MGŁA — pioruny z grzmotem, wiatr, kręgi na kałużach
   i światła, które we mgle widać wcześniej niż auta.
   Błysk jest zawsze jeden i gaśnie łagodnie, żeby obraz nie migał.
   ============================================================ */
'use strict';
const SWIATEL_N = 460;
const aura = {
  jas: 0, cel: 0, tP: 4, grzmoty: [], blN: 0, baza: null, m: null, mP: null, stT: 0, stale: [], czas: 0, wiatr: 0, _k: new THREE.Color(), _d: new THREE.Color(),
  /* kolor nieba po przejściu przez „kliszę” aparatu: mgła musi mieć na ekranie dokładnie ten sam */
  kolEkranu(c, w) {
    const e = render.toneMappingExposure / .6, R = c.r * e, G = c.g * e, B = c.b * e, f = v => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .432951) + .238081), a = f(.59719 * R + .35458 * G + .04823 * B), b = f(.076 * R + .90834 * G + .01566 * B), d = f(.0284 * R + .13383 * G + .83777 * B), k = v => kl(v, 0, 1);
    return w.setRGB(k(1.60475 * a - .53108 * b - .07367 * d), k(-.10208 * a + 1.10813 * b - .00605 * d), k(-.00327 * a - .07276 * b + 1.07602 * d)).convertLinearToSRGB();
  },
  /* wołane przy każdej zmianie pogody */
  ustaw(p) {
    const r = pogoda.rodzaj; this.jas = this.cel = 0; this.grzmoty = []; this.tP = losuj(2.5, 5); this.baza = { amb: p.amb, dol: kolLin(p.dol), env: MAT.droga.envMapIntensity, wlasny: r === 'burza' || r === 'mgla' }; { /* dal blednie dokładnie do koloru nieba nad horyzontem, a nocą także do łuny miasta */ const l = niebo.material.uniforms.luna.value, d = this._d.copy(this.baza.dol); d.r += .115 * l * .75; d.g += .078 * l * .75; d.b += .045 * l * .75; this.kolEkranu(d, scena.fog.color); }
    POGODA.uKaluze.value = r === 'burza' ? 1 : r === 'deszcz' ? .5 : 0; POGODA.uWiatr.value = r === 'burza' ? 1 : r === 'deszcz' ? .3 : r === 'slonce' ? .13 : .06; niebo.material.uniforms.blask.value.setScalar(0); if (this.mP) this.mP.visible = false; if (this.m) this.m.visible = false; this.stT = 0;
  },
  krok(dt) {
    const r = pogoda.rodzaj, b = this.baza; if (!b) return; this.czas += dt; POGODA.uCzas.value = this.czas % 900; if (r === 'mgla' || r === 'burza' || pogoda.noc) this.swiatla(dt); if (r !== 'burza') return;
    this.wiatr = .55 + .3 * Math.sin(this.czas * .41) + .15 * Math.sin(this.czas * 1.13 + 2); if (dt > 0) { if ((this.tP -= dt) <= 0) this.uderz(); for (let i = this.grzmoty.length - 1; i >= 0; i--) if ((this.grzmoty[i][0] -= dt) <= 0) dzwiek.grzmot(this.grzmoty.splice(i, 1)[0][1]); }
    if (this.cel || this.jas) {
      /* szybko, ale płynnie w górę, potem prawie sekundę gaśnie */
      this.jas += (this.cel - this.jas) * Math.min(1, dt * (this.cel > this.jas ? 24 : 9)); this.cel *= Math.exp(-dt * 3.4); if (this.cel < .004) this.cel = 0; if (!this.cel && this.jas < .004) this.jas = 0;
      const j = this.jas * (ui.spokojnie ? .3 : 1), n = pogoda.noc, U = niebo.material.uniforms; otocz.intensity = b.amb * (1 + j * (n ? 2 : .9)); U.blask.value.setRGB(.5, .56, .74).multiplyScalar(j * (n ? .42 : .8)); MAT.droga.envMapIntensity = b.env * (1 + j * (n ? .5 : .8)); this._d.copy(b.dol); this._d.r += U.blask.value.r * .35; this._d.g += U.blask.value.g * .35; this._d.b += U.blask.value.b * .35; this.kolEkranu(this._d, scena.fog.color);
      const m = this.mP; if (m && m.visible) { m.userData.w = Math.max(0, m.userData.w - dt * 2.3); m.material.opacity = Math.pow(m.userData.w, 1.5); if (!m.userData.w) m.visible = false; }
    }
  },
  /* ---------- piorun ---------- */
  uderz() {
    this.tP = losuj(6, 15); const K = kamera, kk = Math.atan2(-K.matrixWorld.elements[10], -K.matrixWorld.elements[8]), a = Math.random() < .75 ? kk + rozrzut(.75) : Math.random() * TAU, odl = losuj(320, 2500), moc = kl(1.12 - odl / 3000, .28, 1); this.cel = moc; this.blN++; this.grzmoty.push([odl / 340, odl]); niebo.material.uniforms.kieB.value.set(Math.cos(a), .3, Math.sin(a)).normalize(); if (odl < 1500) this.rysuj(K.position.x, K.position.z, a, kl(odl, 380, 720), moc);
  },
  /* łamana dzielona na pół z coraz mniejszym odchyleniem, z odgałęzieniami w dół */
  lamana(x0, y0, x1, y1, od) { let p = [[x0, y0], [x1, y1]]; while (od > 1.6) { const n = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; n.push([(a[0] + b[0]) / 2 + rozrzut(od), (a[1] + b[1]) / 2 + rozrzut(od * .4)], b); } p = n; od *= .54; } return p; },
  rysuj(cx, cz, a, D, moc) {
    if (!this.mP) { const c = plotno(64, 4), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 64, 0); for (const [t, k] of [[0, '#00000000'], [.3, '#5a7cff22'], [.43, '#9db8ff88'], [.485, '#ffffff'], [.515, '#ffffff'], [.57, '#9db8ff88'], [.7, '#5a7cff22'], [1, '#00000000']]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, 64, 4); const m = this.mP = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = -4; scena.add(m); }
    const P = [], U = [], I = [], X = cx + Math.cos(a) * D, Z = cz + Math.sin(a) * D, tx = -Math.sin(a), tz = Math.cos(a), wst = (p, w0, w1) => { const n = p.length; for (let i = 0; i < n; i++) { const o = p[Math.max(0, i - 1)], q = p[Math.min(n - 1, i + 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, i / (n - 1)) * D / 500, k = P.length / 3; for (const s of [-1, 1]) { const u = p[i][0] - dy / l * w * s, v = p[i][1] + dx / l * w * s; P.push(X + tx * u, v, Z + tz * u); U.push(s < 0 ? 0 : 1, .5); } if (i) I.push(k - 2, k - 1, k, k - 1, k + 1, k); } };
    const H = D * .78, g = this.lamana(rozrzut(D * .16), H, rozrzut(D * .1), -12, D * .075); wst(g, 9, 6.5); for (let i = 0, n = 2 + Math.floor(Math.random() * 4); i < n; i++) { const q = g[Math.floor(g.length * losuj(.12, .7))], s = Math.random() < .5 ? -1 : 1, l = losuj(.12, .34) * H; wst(this.lamana(q[0], q[1], q[0] + s * l * losuj(.5, 1.1), q[1] - l, l * .14), 4.2, 1.4); }
    const m = this.mP, G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.setIndex(I); m.geometry.dispose(); m.geometry = G; m.material.color.setScalar(.7 + moc * .5); m.userData.w = 1; m.material.opacity = 1; m.visible = true;
  },
  /* ---------- poświata świateł ---------- */
  zrob() {
    const G = new THREE.BufferGeometry(); for (const n of ['position', 'aKol']) { const b = new THREE.BufferAttribute(new Float32Array(SWIATEL_N * (n === 'aKol' ? 4 : 3)), n === 'aKol' ? 4 : 3); b.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, b); } const u = { sk: { value: 600 }, zas: { value: 150 }, moc: { value: 1 }, bl: { value: 0 } };
    const m = this.m = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: `attribute vec4 aKol; uniform float sk, zas, bl; varying vec3 vK; varying float vA, vC; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.); float d = length(q.xyz); gl_Position = projectionMatrix * q; /* blask siedzi na lampie, a karoseria go nie przycina: do porównania głębi bierzemy punkt bliżej kamery */ vec4 b = projectionMatrix * vec4(q.xyz * (1. - min(.5, .62 / max(.4, d))), 1.); gl_Position.z = b.z / b.w * gl_Position.w; gl_PointSize = clamp(aKol.w * sk / max(.5, -q.z), 2.5, 220.); vK = aKol.rgb; float dal = 1. - smoothstep(zas * .3, zas, d), bli = smoothstep(2.5, 9., d); vA = dal * max(bli, bl * .3); /* nocą z bliska zostaje jasny środek lampy i tylko trochę mgiełki */ vC = dal * max(bli, bl * smoothstep(.7, 1.8, d)); }`,
      fragmentShader: 'uniform float moc, bl; varying vec3 vK; varying float vA, vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float g = pow(1. - r, 2.4) * .5 * vA, s = mix(smoothstep(.2, .04, r), pow(max(0., 1. - r / .34), 1.7), step(.01, bl)) * vC; float a = (g + s * (1. - g)) * moc; gl_FragColor = vec4((vK + s * .35) * a, a * .8); }' })); m.frustumCulled = false; m.renderOrder = 5; m.onBeforeRender = (r, s, k) => { const t = r.getRenderTarget(); u.sk.value = (t ? t.height : r.domElement.height) * .5 * k.projectionMatrix.elements[5]; }; scena.add(m);
  },
  daj(x, y, z, kx, kz, r, g, b, w) { const c = kamera.position; if (this.n >= SWIATEL_N || (c.x - x) * kx + (c.z - z) * kz < .3) return; const P = this.m.geometry.attributes.position.array, K = this.m.geometry.attributes.aKol.array, n = this.n++; P[n * 3] = x; P[n * 3 + 1] = y + WYS.d(x, z); P[n * 3 + 2] = z; K[n * 4] = r; K[n * 4 + 1] = g; K[n * 4 + 2] = b; K[n * 4 + 3] = w; },
  /* środek lampy [x, y, |z|] policzony z bryły świateł modelu; przod = 1 reflektory, -1 tylne. Trzecie światło stopu na środku się nie liczy */
  lampa(m, przod) {
    if (!m || !m.geometry || !m.geometry.attributes.position) return null; const g = m.geometry, W = this.wLamp || (this.wLamp = new WeakMap()); let r = W.get(g); if (r !== undefined) return r; m.updateMatrix(); const A = g.attributes.position, I = g.index, n = I ? I.count : A.count, v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e = new THREE.Vector3(), f = new THREE.Vector3(); let sx = 0, sy = 0, sz = 0, s = 0;
    for (let i = 0; i + 2 < n; i += 3) { for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(A, I ? I.getX(i + j) : i + j).applyMatrix4(m.matrix); const x = (v[0].x + v[1].x + v[2].x) / 3, y = (v[0].y + v[1].y + v[2].y) / 3, z = Math.abs(v[0].z + v[1].z + v[2].z) / 3; if (x * przod < .5 || z < .3) continue; const a = e.subVectors(v[1], v[0]).cross(f.subVectors(v[2], v[0])).length() + 1e-7; sx += x * a; sy += y * a; sz += z * a; s += a; }
    r = s ? [sx / s, sy / s, sz / s] : null; W.set(g, r); return r;
  },
  /* nocą tylne lampy świecą na czerwono na całej swojej powierzchni, tylko słabiej niż przy hamowaniu; trzecie światło stopu zostaje ciemne */
  pozycyjne(U, m) {
    const T = U && U.stop; if (!T) return; if (!pogoda.noc) { if (U.pozT) U.pozT.visible = false; return; } let Z = U.pozT; if (!Z) {
      const W = this.wPoz || (this.wPoz = new WeakMap()), y = this.lampa(T, -1); if (!y) return; let g = W.get(T.geometry); if (!g) { const A = T.geometry.attributes.position, I = T.geometry.index, n = I ? I.count : A.count, p = [], sr = [], v = new THREE.Vector3(); let listwa = false; T.updateMatrix(); for (let i = 0; i + 2 < n; i += 3) { const q = []; let h = 0, b = 0; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(A, I ? I.getX(i + j) : i + j); q.push(v.x, v.y, v.z); v.applyMatrix4(T.matrix); h += v.y / 3; b += v.z / 3; } b = Math.abs(b); if (h > y[1] + .2) continue; if (b > .16 && b < .3) listwa = true; (b < .16 ? sr : p).push(...q); } /* czerwony znaczek na środku klapy nie świeci, chyba że to ciągła listwa świetlna */ if (listwa) p.push(...sr); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); W.set(T.geometry, g); }
      if (!this.matPoz) { this.matPoz = new THREE.MeshBasicMaterial({ color: 0xff1a10, side: T.material.side }); this.matPoz.color.multiplyScalar(.3); } Z = U.pozT = new THREE.Mesh(g, this.matPoz); Z.position.copy(T.position); Z.quaternion.copy(T.quaternion); Z.scale.copy(T.scale); T.parent.add(Z);
    } Z.visible = m > .1 && !T.visible;
  },
  /* dwa białe światła z przodu, dwa czerwone z tyłu: widać je tylko z właściwej strony */
  auto(q, y, U, ham, wlasne) {
    const c = Math.cos(q.k), s = Math.sin(q.k), sk = q.skala || 1, pr = U && this.lampa(U.refl, 1), ty = U && this.lampa(U.stop, -1), L = pr ? (pr[0] + .03) * sk : q.dl / 2 + .1, h = pr ? pr[2] * sk : q.sz / 2 - .28, hy = pr ? pr[1] * sk : .68, L2 = ty ? (.03 - ty[0]) * sk : q.dl / 2 + .1, h2 = ty ? ty[2] * sk : q.sz / 2 - .28, y2 = ty ? ty[1] * sk : .82, d = Math.hypot(q.x - kamera.position.x, q.z - kamera.position.z); if (d > this.zas) return; const m = q.swM === undefined ? 1 : q.swM; /* zamknięte auto stoi bez świateł */ if (m < .03) return; const stop = ham || U && U.stop && U.stop.visible, /* z boku lampa świeci słabiej */ kat1 = ((kamera.position.x - q.x) * c + (kamera.position.z - q.z) * s) / Math.max(.1, d), mp = m * gladko(.12, .62, kat1), mt = m * gladko(.12, .5, -kat1) * lerp(.5, 1, gladko(4, 14, d)); this.pozycyjne(U, m); for (const e of [-1, 1]) { this.daj(q.x + c * L - s * h * e, y + hy, q.z + s * L + c * h * e, c, s, mp, .95 * mp, .84 * mp, 1.7); if (!wlasne) this.daj(q.x - c * L2 - s * h2 * e, y + y2, q.z - s * L2 + c * h2 * e, -c, -s, mt, .1 * mt, .06 * mt, stop ? 1.7 : 1.05); }
    /* snop światła na jezdni też ginie we mgle */ if (U && U.snop && U.snop.visible && pogoda.rodzaj === 'mgla') U.snop.visible = d < 48;
  },
  swiatla(dt) {
    if (!this.m) this.zrob(); const mg = pogoda.rodzaj === 'mgla', M = this.m, u = M.material.uniforms; this.zas = scena.fog.far * (mg ? 1.75 : .8); u.zas.value = this.zas; u.moc.value = mg ? 1 : pogoda.noc ? .7 : .5; u.bl.value = pogoda.noc ? 1.25 : 0; if (gra.stan === 'wyscig' || gra.stan === 'garaz' || gra.stan === 'nauka' || naPlacu()) { M.visible = false; return; } this.n = 0;
    for (const p of ruch.auta) if (!p.wrak) this.auto(p, p.wy || 0, p.G.userData); for (const q of ruch.goscie) this.auto(q, q.G.position.y, q.G.userData, q.hamuje); if (!gracz.duch && gra.kamera !== 'kabina' && !gracz.czolg && !gracz.heli && !gracz.pieszo) this.auto(gracz, gracz.wys || 0, gracz.G.userData, gracz.ham > .08, gra.kamera === 'maska');
    for (const t of ruch.tramy) if (t.czl.length) { const a = t.czl[0], b = t.czl[t.czl.length - 1], w = (q, z, r, g, h) => { const c = Math.cos(q.k) * z, s = Math.sin(q.k) * z; for (const e of [-.75, .75]) this.daj(q.x + c * (q.dl / 2 + .3) - s * e, .95, q.z + s * (q.dl / 2 + .3) + c * e, c, s, r, g, h, 1.7); }; w(a, 1, 1, .95, .84); w(b, -1, 1, .1, .06); }
    if ((this.stT -= dt) <= 0) { this.stT = .2; this.zbierz(); } for (const q of this.stale) this.daj(...q); const A = M.geometry.attributes; A.position.needsUpdate = A.aKol.needsUpdate = true; M.geometry.setDrawRange(0, this.n); M.visible = this.n > 0;
  },
  /* sygnalizatory i nocą latarnie: zmieniają się rzadko, więc zbieramy je pięć razy na sekundę */
  zbierz() {
    const S = this.stale = [], c = kamera.position, R = this.zas, blisko = (x, z) => Math.abs(x - c.x) < R && Math.abs(z - c.z) < R, lampa = (x, y, z, w) => { if (S.length < 380 && blisko(x, z)) S.push([x, y, z, c.x - x, c.z - z, 1, .78, .48, w]); };
    if (gra.mod === lodz && lodz.LA) { const L = lodz.LA, m = L.instanceMatrix.array, k = L.instanceColor.array; for (let i = 0; i < L.count && S.length < 200; i++) { const o = i * 16, x = m[o + 12], z = m[o + 14]; if (!blisko(x, z)) continue; const w = Math.hypot(m[o], m[o + 2]) || 1; S.push([x - m[o] / w * .1, m[o + 13], z - m[o + 2] / w * .1, -m[o] / w, -m[o + 2] / w, k[i * 3], k[i * 3 + 1], k[i * 3 + 2], 1.5 * w]); } if (pogoda.noc) for (const C of lodz.kom.values()) if (C.gotowa) for (const [x, , z, r] of C.swiatla) lampa(x, r > 8 ? 8.3 : r > 6 ? 5.2 : 3.9, z, 5); }
    else if (gra.mod === ulice && ulice.U) { if (pogoda.noc) for (const [x, z, h] of ulice.U.lampy || []) lampa(x, h - .4, z, 3); }
    else if (swiat.miasto.visible) { for (const w of swiat.sygnaly) if (blisko(w.x, w.z)) w.stan.forEach((s, g) => { for (const [x, y, z, k, sk] of w.glow[g]) w.lampy[g].forEach((m, i) => { if (m.color.r + m.color.g > .5) S.push([x, y - i * .33 * sk, z, -Math.cos(k), -Math.sin(k), m.color.r, m.color.g, m.color.b, 1.5 * sk]); }); }); if (pogoda.noc) for (const [x, y, z] of swiat.lampy) lampa(x, y, z, 5); }
  },
  /* jedno zdanie na początku jazdy */
  rada() { return ({ mgla: 'Gęsta mgła. Widzisz na jakieś 60 metrów, więc zwolnij i trzymaj duży odstęp.', burza: 'Burza. Jezdnia jest śliska, hamuj wcześniej i omijaj kałuże.' })[pogoda.rodzaj]; }
};
