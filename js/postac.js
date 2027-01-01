/* ============================================================
   POSTAĆ — kierowca, który wysiadł z auta.
   Siatka, ubranie i tekstury są w js/postac-dane.js (MakeHuman, CC0),
   a chód i bieg to nagrania prawdziwych ludzi (mocap.cs.cmu.edu).
   Szkielet ma 77 kości: palce, powieki, oczy i szczękę też.
   ============================================================ */
'use strict';
const POSTAC = { dane: null, wzor: null, laduje: {} };
const _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bq3 = new THREE.Quaternion(), _bv = new THREE.Vector3(), _bv2 = new THREE.Vector3(), _bv3 = new THREE.Vector3(), _bv4 = new THREE.Vector3(), _bm = new THREE.Matrix4();
/* duży plik z postacią wczytuje się dopiero wtedy, gdy jest potrzebny */
function wczytajPlik(plik, nazwa) {
  if (window[nazwa]) return Promise.resolve(window[nazwa]);
  return POSTAC.laduje[plik] || (POSTAC.laduje[plik] = new Promise((ok, zle) => { const s = document.createElement('script'); s.src = 'js/' + plik; s.onload = () => ok(window[nazwa]); s.onerror = () => { POSTAC.laduje[plik] = null; zle(new Error('postać')); }; document.head.appendChild(s); }));
}
const wczytajPostac = () => wczytajPlik('postac-dane.js', 'POSTAC_DANE');
/* światło wchodzi pod skórę: cień na twarzy jest miękki i lekko czerwony */
function swiatloSkory(m, w) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'float nlS = dot( geometry.normal, directLight.direction ); vec3 wS = vec3( ' + w.map(v => v.toFixed(3)).join(',') + ' ); vec3 irradiance = pow( clamp( ( nlS + wS ) / ( 1. + wS ), 0., 1. ), vec3( 1.35 ) ) * directLight.color;')); };
  m.customProgramCacheKey = () => 'skora' + w.join(); return m;
}
function siatkaPostaci(buf, c) {
    const g = new THREE.BufferGeometry(), P = new Uint16Array(buf, c.P[0], c.P[1]), N = new Int8Array(buf, c.N[0], c.N[1]), T = new Uint16Array(buf, c.T[0], c.T[1]), p = new Float32Array(P.length), q = new Float32Array(P.length), t = new Float32Array(T.length);
    for (let i = 0; i < P.length; i++) { p[i] = c.a[i % 3] + P[i] / 65535 * (c.b[i % 3] - c.a[i % 3]); q[i] = N[i] / 127; } for (let i = 0; i < T.length; i++) t[i] = T[i] / 65535;
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, c.K[0], c.K[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, c.W[0], c.W[1]), 4, true)); g.setIndex(new THREE.BufferAttribute(c.d === 2 ? new Uint16Array(buf, c.I[0], c.I[1]) : new Uint32Array(buf, c.I[0], c.I[1]), 1)); return g;
}
function bajtyPostaci(b) { const z = atob(b), B = new Uint8Array(z.length); for (let i = 0; i < z.length; i++) B[i] = z.charCodeAt(i); return B.buffer; }
function wzorPostaci() {
  if (POSTAC.wzor) return POSTAC.wzor; const D = window.POSTAC_DANE, buf = bajtyPostaci(D.b); D.b = ''; const W = { D, obrazy: [], geo: {}, mat: {}, ruch: {} };
  for (const n in D.cz) {
    W.geo[n] = siatkaPostaci(buf, D.cz[n]);
  }
  for (const n in D.ruch) { const r = D.ruch[n]; W.ruch[n] = { n: r.n, T: r.T, v: r.v, petla: r.petla, q: Float32Array.from(new Int16Array(buf, r.q[0], r.q[1]), v => v / 32767), p: Float32Array.from(new Int16Array(buf, r.p[0], r.p[1]), v => v / 1e4) }; }
  const tx = W.tx = (n, srgb, Z) => { const t = new THREE.Texture(), i = new Image(); W.obrazy.push(new Promise(ok => { i.onload = () => { t.needsUpdate = true; ok(); }; i.onerror = ok; })); i.src = (Z || D).tx[n]; t.image = i; if (srgb !== false) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }, M = W.mat, St = W.St = o => new THREE.MeshStandardMaterial(Object.assign({ skinning: true, metalness: 0, roughness: .8, envMapIntensity: .5, envMap: typeof MATP !== 'undefined' && MATP.lakier ? MATP.lakier.envMap : null }, o));
  M.skora = swiatloSkory(St({ map: tx('skora'), roughness: .52 }), [.42, .16, .1]); if (D.tx.skoraN) M.skora.normalMap = tx('skoraN', false);
  M.ubr = St({ map: tx('ubr'), normalMap: tx('ubrN', false), roughness: .92, side: THREE.DoubleSide }); M.buty = St({ map: tx('buty'), roughness: .7 });
  M.wlosy = St({ map: tx('wlosy'), roughness: .72, envMapIntensity: .25, alphaTest: .5, side: THREE.DoubleSide }); M.wlosy2 = St({ map: M.wlosy.map, roughness: .55, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  M.brwi = St({ map: tx('brwi'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); M.rzesy = St({ map: tx('rzesy'), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  M.oczy = St({ map: tx('oczy'), roughness: .35, alphaTest: .5 }); M.lza = St({ color: 0, roughness: .06, envMapIntensity: 1.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  W.nr = {}; D.kosci.forEach((k, i) => { W.nr[k[0]] = i; }); return POSTAC.wzor = W;
}
/* dodatkowe stroje na tym samym szkielecie: garnitur i czarne buty albo tweedowa marynarka Mr. Beana razem z jego miną */
const STROJE_P = { garnitur: 'GARNITUR_DANE', bean: 'BEAN_DANE' }, _stroje = {};
function wczytajStroj(n) {
  return _stroje[n] || (_stroje[n] = wczytajPlik('postac-' + n + '.js', STROJE_P[n]).then(async D => {
    const W = wzorPostaci(), buf = bajtyPostaci(D.b), M = W.mat, m = k => (D.tx[k] ? W.tx(k, k !== 'ubrN', D) : null); D.b = ''; for (const c in D.cz) W.geo[n + c] = siatkaPostaci(buf, D.cz[c]);
    M[n + 'ubr'] = W.St({ map: m('ubr'), normalMap: m('ubrN'), roughness: n === 'bean' ? .95 : .78, side: THREE.DoubleSide }); M[n + 'buty'] = W.St({ map: m('buty'), roughness: .3, envMapIntensity: .8 });
    if (D.cz.skora) { const jak = (k, z) => { const q = M[z || k].clone(); q.onBeforeCompile = M[z || k].onBeforeCompile; q.customProgramCacheKey = M[z || k].customProgramCacheKey; q.normalMap = null; q.map = m(k); return M[n + (z || k)] = q; }; for (const k of ['skora', 'wlosy', 'brwi', 'rzesy', 'oczy']) jak(k); jak('wlosy', 'wlosy2').map = M[n + 'wlosy'].map; }
    await Promise.all(W.obrazy);
  }).catch(e => { _stroje[n] = null; throw e; }));
}
class Bohater {
  constructor() {
    const W = this.W = wzorPostaci(), G = this.G = new THREE.Group(), K = this.K = {}, L = this.L = [];
    W.D.kosci.forEach(([n, r, x, y, z]) => { const b = new THREE.Bone(); b.name = n; if (r < 0) { b.position.set(x, y, z); G.add(b); } else { const p = W.D.kosci[r]; b.position.set(x - p[2], y - p[3], z - p[4]); L[r].add(b); } L.push(b); K[n] = b; });
    this.p0 = K.root.position.clone(); const od = W.D.kosci.map(k => new THREE.Matrix4().makeTranslation(-k[2], -k[3], -k[4])), S = this.S = new THREE.Skeleton(L, od);
    const daj = (g, m, c) => { const s = new THREE.SkinnedMesh(W.geo[g], W.mat[m]); s.frustumCulled = false; s.castShadow = !!c; s.receiveShadow = true; s.bind(S, new THREE.Matrix4()); G.add(s); return s; };
    this.daj = daj; this.ubierz('zwykly', '');
    this.RK = W.D.ruchKosci.map(n => K[n]); this.palce();
    this.q = new Float32Array(this.RK.length * 4); this.h = [0, 0, 0]; if (!W.prosto) { W.prosto = true; this.prostuj(); }
  }
  /* nagranie stania ma ugięte kolana i ręce przed sobą: tu każda jego klatka dostaje proste nogi, stopy pod biodrami i ręce przy udach.
     Oddech, przenoszenie ciężaru i ruchy głowy zostają z nagrania */
  prostuj() {
    const R = this.W.ruch.stoi, K = this.K, m = this.RK.length * 4, v = b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), poz = this.G.position.clone(), obr = this.G.quaternion.clone(); this.G.position.set(0, 0, 0); this.G.quaternion.set(0, 0, 0, 1); let dl = 0;
    for (let n = 0; n < R.n; n++) {
      this.nagranie('stoi', R.petla ? n / R.n : n / (R.n - 1), 1, true); this.uloz(); for (const s of 'LR') { K['upperarm01.' + s].rotateZ(-.24); K['lowerarm01.' + s].rotateZ(-.2); } K.root.rotateZ(.075); K.neck02.rotateZ(-.03); this.G.updateMatrixWorld(true);
      const N = ['L', 'R'].map(s => { const a = v(K['upperleg01.' + s]), b = v(K['lowerleg01.' + s]), c = v(K['foot.' + s]), la = a.distanceTo(b), lb = b.distanceTo(c); return { s, a, c, q: K['foot.' + s].getWorldQuaternion(new THREE.Quaternion()), d: Math.sqrt(la * la + lb * lb + 2 * la * lb * Math.cos(.13)) }; }), bx = (N[0].a.x + N[1].a.x) / 2, sx = (N[0].c.x + N[1].c.x) / 2, bz = (N[0].a.z + N[1].a.z) / 2; let g = 1e9;
      for (const o of N) { o.T = new THREE.Vector3(bx - .045 + (o.c.x - sx) * .8, o.c.y, bz + (o.c.z - bz) * .8); g = Math.min(g, o.T.y + Math.sqrt(o.d * o.d - (o.T.x - o.a.x) ** 2 - (o.T.z - o.a.z) ** 2) - o.a.y); }
      K.root.position.y += g; for (const o of N) { const f = K['foot.' + o.s]; this.siegnij(o.s, true, o.T, new THREE.Vector3(1, .1, Math.sign(o.c.z - bz) * .22), 1); f.quaternion.copy(f.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(o.q)); }
      this.RK.forEach((b, i) => { const q = b.quaternion; R.q.set([q.x, q.y, q.z, q.w], n * m + i * 4); }); R.p[n * 3] = K.root.position.x - this.p0.x; R.p[n * 3 + 1] = K.root.position.y - this.p0.y; R.p[n * 3 + 2] = K.root.position.z - this.p0.z; dl += g;
    }
    this.W.prostoG = dl / R.n; this.G.position.copy(poz); this.G.quaternion.copy(obr);
  }
  /* siatki jednego stroju; p to początek nazw w zasobach. Garnitur nie ma własnej twarzy, więc bierze zwykłą */
  ubierz(n, p, tw) {
    const q = tw || (this.W.geo[p + 'skora'] ? p : ''), l = [], d = (g, m, c, r, z) => { const s = this.daj(z + g, z + m, c); if (r) s.renderOrder = r; l.push(s); }; d('skora', 'skora', 1, 0, q); d('ubr', 'ubr', 1, 0, p); d('buty', 'buty', 1, 0, p); d('wlosy', 'wlosy', 1, 0, q); d('wlosy', 'wlosy2', 0, 2, q); d('brwi', 'brwi', 0, 1, q); d('rzesy', 'rzesy', 0, 3, q); d('oczy', 'oczy', 0, 0, q); { const s = this.daj(q + 'oczy', 'lza'); s.renderOrder = 2; l.push(s); } (this.str || (this.str = {}))[n] = l;
  }
  /* 'garnitur', 'bean' albo zwykłe ubranie; strój wczytuje się przy pierwszym użyciu */
  async stroj(n) { n = STROJE_P[n] || n === 'johnny' || n === 'policja' ? n : 'zwykly'; this.chce = n; if (!this.str[n]) { /* Johnny ma ciemny garnitur, a twarz tę samą co Mr. Bean */ if (n === 'policja') this.mundur(); else if (n === 'johnny') { await Promise.all([wczytajStroj('garnitur'), wczytajStroj('bean')]); if (!this.str[n]) this.ubierz(n, 'garnitur', 'bean'); } else { await wczytajStroj(n); if (!this.str[n]) this.ubierz(n, n); } } for (const k in this.str) for (const m of this.str[k]) m.visible = k === this.chce; }
  /* mundur to zwykłe ubranie w granacie i czarne buty */
  mundur() { const M = this.W.mat, W = this.W, gr = (k, c) => { const q = M[k].clone(); q.onBeforeCompile = M[k].onBeforeCompile; q.customProgramCacheKey = M[k].customProgramCacheKey; q.color.setRGB(...c); return q; }; if (!M.policjaubr) { M.policjaubr = gr('ubr', [1, 1, 1]);
      /* granatowy materiał z tą samą fakturą i odblaskowy pas na kurtce */ M.policjaubr.customProgramCacheKey = () => 'mundur'; M.policjaubr.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vMun;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMun = position;'); s.fragmentShader = 'varying vec3 vMun;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat lMun = dot(diffuseColor.rgb, vec3(.3, .6, .1)); float ciMun = 1. - smoothstep(.02, .06, lMun); diffuseColor.rgb = mix(vec3(.022, .040, .105) * (.55 + lMun * 4.2), vec3(.020, .034, .085) * (.7 + lMun * 14.), ciMun); float paMun = step(abs(vMun.y - 1.235), .030) * step(abs(vMun.z), .235) * (1. - step(.10, lMun)); diffuseColor.rgb = mix(diffuseColor.rgb, abs(vMun.y - 1.235) < .013 ? vec3(.62, .66, .70) : vec3(.55, .78, .02), paMun);'); }; M.policjabuty = gr('buty', [.12, .12, .13]); W.geo.policjaubr = W.geo.ubr; W.geo.policjabuty = W.geo.buty; } this.ubierz('policja', 'policja'); this.str.policja.push(this.czapka()); }
  /* czapka z daszkiem, przypięta do głowy; rozmiar bierze się z fryzury */
  czapka() {
    const g = this.W.geo.wlosy, p = g.attributes.position, a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < p.count; i++) for (let j = 0; j < 3; j++) { const v = p.array[i * 3 + j]; a[j] = Math.min(a[j], v); b[j] = Math.max(b[j], v); } const rx = (b[0] - a[0]) / 2 + .019, rz = (b[2] - a[2]) / 2 + .012, P = new Partia(), gr = 0x16223f, L = (l, k, sx, sz, m) => P.siatka(new THREE.LatheGeometry(l.map(q => new THREE.Vector2(q[0], q[1])), 36), new THREE.Matrix4().makeRotationZ(m || 0).multiply(new THREE.Matrix4().makeScale(sx, 1, sz)), k);
    L([[1, -.052], [1.01, -.012]], 0x0b0d12, rx, rz); L([[1.012, -.034], [1.02, -.018]], 0xb9c2cc, rx, rz); L([[1.006, -.036], [1.01, -.014], [1.13, .014], [1.22, .027], [1.22, .034], [1.14, .041], [.7, .046], [0, .048]], gr, rx, rz, .05);
    /* daszek i orzełek */ const n = 14, v = [], t = []; for (let i = 0; i <= n; i++) { const k = (i / n - .5) * 2.1, c = Math.cos(k), s = Math.sin(k), w = .062 * Math.sqrt(Math.max(0, 1 - (i / n * 2 - 1) ** 4)); v.push(c * rx * 1.0, -.046, s * rz * 1.0, c * (rx + w), -.046 - w * .42, s * (rz + w * .35)); if (i) { const q = i * 2; t.push(q - 2, q - 1, q, q, q - 1, q + 1); } } const D = new THREE.BufferGeometry(); D.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); D.setIndex(t); D.computeVertexNormals(); P.siatka(D, new THREE.Matrix4(), 0x090a0d); P.siatka(new THREE.SphereGeometry(.011, 10, 8), new THREE.Matrix4().makeScale(.5, 1.15, 1).setPosition(rx * 1.13, .010, 0), 0xdfe6ee);
    const m = new THREE.Mesh(P.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide })), K = this.K.head, i = this.S.bones.indexOf(K); m.castShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.copy(this.S.boneInverses[i]).multiply(new THREE.Matrix4().makeRotationZ(-.09).setPosition((a[0] + b[0]) / 2 + .013, b[1] - .034, (a[2] + b[2]) / 2)); K.add(m); return m;
  }
  /* osie zginania palców wynikają z ułożenia dłoni */
  palce() {
    const W = this.W, p = n => { const k = W.D.kosci[W.nr[n]]; return new THREE.Vector3(k[2], k[3], k[4]); }, og = n => new THREE.Vector3(...W.D.ogony[W.nr[n]]); this.F = {};
    for (const s of 'LR') { const w = p('wrist.' + s), n = p('finger2-1.' + s).sub(w).cross(p('finger5-1.' + s).sub(w)).normalize().multiplyScalar(s === 'L' ? -1 : 1), F = this.F[s] = []; for (let i = 1; i <= 5; i++) for (let j = 1; j <= 3; j++) { const b = `finger${i}-${j}.${s}`, d = og(b).sub(p(b)).normalize(), o = i === 1 ? new THREE.Vector3().crossVectors(d, p('finger3-1.' + s).sub(p('finger1-1.' + s)).normalize()).normalize() : new THREE.Vector3().crossVectors(d, n).normalize(); F.push({ b: this.K[b], o, i, j, n, bok: i === 1 ? 0 : (3 - i) }); } }
    for (const s of 'LR') this.dlon(s, .3);
  }
  /* z = 0 dłoń otwarta, 1 = pięść; k = kciuk */
  dlon(s, z, k) { for (const f of this.F[s]) { const a = f.i === 1 ? [.1, .25, .3][f.j - 1] * (k === undefined ? z * 1.6 : k) : [1.25, 1.6, .9][f.j - 1] * z * (1 + (f.i - 3) * .09); f.b.quaternion.setFromAxisAngle(f.o, a); if (f.bok && f.j === 1) f.b.quaternion.premultiply(_bq.setFromAxisAngle(f.n, f.bok * .09 * (f.b.name.endsWith('L') ? 1 : -1) * (1 - z * .3))); } }
  /* m = 0 oczy otwarte, 1 = zamknięte; g, b = spojrzenie w górę i na bok */
  oczy(m, g, b) { const K = this.K; for (const s of 'LR') { K['orbicularis03.' + s].rotation.z = -(.09 + m * .5); K['orbicularis04.' + s].rotation.z = m * .08; K['eye.' + s].rotation.set(0, b, g, 'YZX'); } }
  /* chwila f (0–1) nagrania do bufora z wagą w; pierwsze ustawienie ma pierw = true */
  nagranie(n, f, w, pierw) {
    const R = this.W.ruch[n], N = R.n, m = this.RK.length * 4; let a, b, t; if (R.petla) { f = (f - Math.floor(f)) * N; a = Math.floor(f) % N; b = (a + 1) % N; t = f - Math.floor(f); } else { f = kl(f, 0, 1) * (N - 1); a = Math.min(N - 2, Math.floor(f)); b = a + 1; t = f - a; }
    const q = this.q, A = a * m, B = b * m; if (pierw) { q.fill(0); this.h.fill(0); }
    for (let i = 0; i < m; i += 4) { let d = 0, e = 0; for (let j = 0; j < 4; j++) d += R.q[A + i + j] * R.q[B + i + j]; const s = d < 0 ? -1 : 1; const v = [0, 0, 0, 0]; for (let j = 0; j < 4; j++) { v[j] = R.q[A + i + j] * (1 - t) + R.q[B + i + j] * t * s; e += v[j] * q[i + j]; } const z = e < 0 ? -w : w; for (let j = 0; j < 4; j++) q[i + j] += v[j] * z; }
    for (let j = 0; j < 3; j++) this.h[j] += (R.p[a * 3 + j] * (1 - t) + R.p[b * 3 + j] * t) * w;
  }
  uloz() { const q = this.q; this.RK.forEach((b, i) => { b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]).normalize(); }); this.K.root.position.set(this.p0.x + this.h[0], this.p0.y + this.h[1], this.p0.z + this.h[2]); }
  /* zapamiętana poza i płynne przejście z niej do nowej (w = 0 stara, 1 nowa) */
  zapamietaj() { const s = this.s0 || (this.s0 = { q: this.L.map(() => new THREE.Quaternion()), p: new THREE.Vector3() }); this.L.forEach((b, i) => s.q[i].copy(b.quaternion)); s.p.copy(this.K.root.position); }
  przejscie(w) { const s = this.s0; if (!s || w >= 1) return; w = w * w * (3 - 2 * w); this.L.forEach((b, i) => { _bq.copy(b.quaternion); b.quaternion.copy(s.q[i]).slerp(_bq, w); }); this.K.root.position.lerp(_bv.copy(s.p), 1 - w); }
  /* dokłada obrót w osiach świata do kości, która już ma swoją pozę */
  dokrec(b, q) { b.parent.getWorldQuaternion(_bq2); _bq3.copy(_bq2).invert(); b.quaternion.premultiply(_bq2).premultiply(q).premultiply(_bq3); }
  /* sięga dłonią albo stopą do punktu w świecie; łokieć albo kolano wygina się w stronę ku; w = siła */
  siegnij(s, noga, cel, ku, w) {
    const K = this.K, a = K[(noga ? 'upperleg01.' : 'upperarm01.') + s], b = K[(noga ? 'lowerleg01.' : 'lowerarm01.') + s], c = K[(noga ? 'foot.' : 'wrist.') + s]; this.G.updateMatrixWorld(true); const A = new THREE.Vector3().setFromMatrixPosition(a.matrixWorld), B = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), C = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), T = new THREE.Vector3().copy(C).lerp(cel, w === undefined ? 1 : w), la = A.distanceTo(B), lb = B.distanceTo(C), k = T.clone().sub(A), d = kl(k.length(), Math.abs(la - lb) + .01, la + lb - .0016); k.normalize();
    const e = kl((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), h = ku.clone().addScaledVector(k, -ku.dot(k)).normalize(), nB = A.clone().addScaledVector(k, la * e).addScaledVector(h, la * Math.sqrt(1 - e * e)), nC = A.clone().addScaledVector(k, d); this.dokrec(a, _bq.setFromUnitVectors(B.clone().sub(A).normalize(), nB.clone().sub(A).normalize()).clone()); a.updateMatrixWorld(true); B.setFromMatrixPosition(b.matrixWorld); C.setFromMatrixPosition(c.matrixWorld); this.dokrec(b, _bq.setFromUnitVectors(C.sub(B).normalize(), nC.sub(B).normalize()).clone()); b.updateMatrixWorld(true);
  }
}
