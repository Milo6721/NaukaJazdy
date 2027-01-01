/* ============================================================
   SREBRNY SUV — dokładny model z osobnej siatki (suv-dane.js):
   gładkie nadwozie, prawdziwe felgi i opony, pas świateł z tyłu
   i napis na klapie. Jeździ po ulicach w każdej jeździe.
   ============================================================ */
'use strict';
const SUV_KOLOR = 0xa09b90;
TYPY.porsche = {
  dl: 4.94, sz: 1.98, os: [-1.36, 1.535], kolo: .385, sr: .285, kab: [1.1, .28, -1.75, -2.22, 1.69], pas: 1.13, lus: .66,
  prof: [[-2.47, .4, .92, .82], [-2.3, .28, 1.12, .93], [-1.36, .25, 1.18, .985], [0, .25, 1.13, .93], [1.0, .25, 1.13, .93], [1.535, .25, 1.09, .975], [2.2, .26, .95, .9], [2.47, .36, .66, .76]],
  tabl: [[2.505, .45, 1], [-2.482, .56, -1]]
};
/* paleta w tej samej kolejności co w narzedzia/auto_suv.py */
const SUV_PAL = [0, SZYBA, 0x101113, 0x3c3f40, 0x5a0a12, 0xd3dade, 0xb9bdc0, 0x070708, 0x060607, 0xaeb3b7], SUV_KLOSZ = 0x7d8387;
const suv = {
  bajty(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; },
  /* rozpakowana siatka: punkty, normalne, numer koloru, trójkąty; połowa auta jest odbijana na drugą stronę */
  czesc(D, lustro) {
    const [nv, nt, a, b, c] = D, P = new Int16Array(this.bajty(a).buffer), N = new Int8Array(this.bajty(b).buffer), I = new Uint16Array(this.bajty(c).buffer), n = lustro ? nv * 2 : nv, p = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new Uint8Array(n), t = new Uint32Array((lustro ? 2 : 1) * nt * 3);
    for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 3 + j] / 1e4; q[i * 3 + j] = N[i * 4 + j] / 127; } k[i] = N[i * 4 + 3]; if (lustro) { const o = nv + i; p.set([p[i * 3], p[i * 3 + 1], -p[i * 3 + 2]], o * 3); q.set([q[i * 3], q[i * 3 + 1], -q[i * 3 + 2]], o * 3); k[o] = k[i]; } }
    t.set(I); if (lustro) for (let i = 0; i < nt; i++) t.set([I[i * 3] + nv, I[i * 3 + 2] + nv, I[i * 3 + 1] + nv], (nt + i) * 3); return { p, q, k, t };
  },
  dane() { return this.D || (this.D = [this.czesc(SUV_DANE.a, true), this.czesc(SUV_DANE.b, false)]); },
  geo(kol) {
    const C = this.dane(), n = C.reduce((a, c) => a + c.k.length, 0), p = new Float32Array(n * 3), q = new Float32Array(n * 3), w = new Float32Array(n * 3), I = [], pal = SUV_PAL.map((e, i) => rgb(i ? e : kol)), kl2 = rgb(SUV_KLOSZ); let o = 0;
    for (const c of C) { p.set(c.p, o * 3); q.set(c.q, o * 3); for (let i = 0; i < c.k.length; i++) w.set(c.k[i] === 5 && c.p[i * 3] < 0 ? kl2 : pal[c.k[i]], (o + i) * 3); noweAuta.szkloLusterek('porsche', c, w, o * 3); for (const i of c.t) I.push(i + o); o += c.k.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  },
  /* świecąca nakładka z wybranych trójkątów nadwozia */
  nakladka(f, e) {
    const c = this.dane()[0], p = []; for (let i = 0; i < c.t.length; i += 3) { const v = [c.t[i], c.t[i + 1], c.t[i + 2]]; if (!f(c.k[v[0]], c.p[v[0] * 3], c.p[v[0] * 3 + 1], c.p[v[0] * 3 + 2])) continue; for (const j of v) for (let m = 0; m < 3; m++) p.push(c.p[j * 3 + m] + c.q[j * 3 + m] * e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
  },
  /* koło: opona z obłym bokiem i bieżnikiem, felga z ramionami w kształcie litery Y, tarcza i zacisk */
  kolo(zn) {
    const id = zn > 0 ? 'kP' : 'kL'; if (this[id]) return this[id]; const P = new Partia(), R = .385, M = new THREE.Matrix4(), O = new THREE.Matrix4().makeRotationX(Math.PI / 2), lat = (pr, kol, n) => { const g = new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(q[0], q[1])), n || 48); P.siatka(g, O, kol); };
    /* w układzie obrotu y to szerokość; po obróceniu y staje się z (na zewnątrz) */
    lat([[.268, -.128], [.275, -.138], [.30, -.143], [.335, -.142], [.364, -.132], [.379, -.115], [R, -.092], [R, -.056], [R - .008, -.054], [R - .008, -.046], [R, -.044], [R, -.005], [R - .008, -.004], [R - .008, .004], [R, .005], [R, .044], [R - .008, .046], [R - .008, .054], [R, .056], [R, .092], [.379, .115], [.364, .132], [.335, .142], [.30, .143], [.275, .138], [.268, .128]], 0x17181a, 56);
    lat([[.318, .1432], [.322, .1452], [.326, .1432]], 0x222427, 56);
    lat([[.262, -.12], [.250, -.10], [.246, 0], [.250, .10], [.258, .128]], 0x101113, 48); lat([[.246, .104], [.262, .131], [.2705, .1375], [.2745, .1335], [.268, .126]], 0xa4a9ad, 56);
    lat([[0, .045], [.178, .045], [.178, .030], [0, .030]], 0x26282a, 40); lat([[0, .052], [.09, .052], [.094, .045]], 0x141517, 28);
    this.ramiona(P, O); const g = P.geometria(); if (zn < 0) g.rotateY(Math.PI); return (this[id] = g);
  },
  ramiona(P, O) {
    const ex = (pts, y0, gr, kol, f) => { const S = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))), g = new THREE.ExtrudeGeometry(S, { depth: gr, bevelEnabled: f > 0, bevelSize: f, bevelThickness: f, bevelSegments: 1, curveSegments: 4 }); P.siatka(g, new THREE.Matrix4().makeTranslation(0, 0, y0), kol); };
    const kr = (a, b, w0, w1) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; return [[a[0] - nx * w0, a[1] - ny * w0], [b[0] - nx * w1, b[1] - ny * w1], [b[0] + nx * w1, b[1] + ny * w1], [a[0] + nx * w0, a[1] + ny * w0]]; }, bg = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    /* dziesięć par ramion przy obręczy: co druga para łączy się tuż przy piaście, pozostałe w połowie długości, jak na zdjęciu */
    const RF = .264, r1 = .066, r2 = .150, el = (a, b, w0, w1) => { ex(kr(a, b, w0 * 1.25, w1 * 1.25), .066, .036, 0x17191b, 0); ex(kr(a, b, w0, w1), .1, .012, 0x9da2a6, .0014); };
    for (let i = 0; i < 10; i++) { const m = (i + .5) / 10 * TAU, V = i % 2 ? r2 : r1, v = bg(V, m); for (const s of [-1, 1]) el(v, bg(RF, m + s * .225), .0062, .0054); if (i % 2) el(bg(.04, m), bg(V + .004, m), .0100, .0076); else el(bg(.035, m), bg(V + .006, m), .0125, .0086); }
    const w = (r, y0, y1, k) => P.siatka(new THREE.CylinderGeometry(r, r, y1 - y0, 28), O.clone().setPosition(0, 0, (y0 + y1) / 2), k); w(.052, .07, .114, 0x9ea3a7); w(.031, .1, .119, 0x8d9195); w(.026, .1, .1200, 0x6b6250); w(.0165, .1, .1206, 0xa58d4d); w(.0075, .1, .1211, 0x3a1a16);
  },
  /* herb na masce i napis „e-hybrid” na błotnikach */
  znaczki() {
    if (this.zn) return this.zn; const c = plotno(512, 128), g = c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.fillStyle = '#e8ebee'; g.strokeStyle = '#4a4e52'; g.lineWidth = 3; g.font = "italic 600 78px 'Barlow Semi Condensed',Arial"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('e-hybrid', 200, 62); g.fillText('e-hybrid', 200, 62);
    g.save(); g.translate(450, 64); g.beginPath(); g.moveTo(-34, -44); g.quadraticCurveTo(0, -58, 34, -44); g.quadraticCurveTo(38, 30, 0, 56); g.quadraticCurveTo(-38, 30, -34, -44); g.closePath(); g.fillStyle = '#c9a54a'; g.fill(); g.clip(); g.fillStyle = '#a01c22'; for (const y of [-26, -8]) { g.fillRect(4, y, 40, 8); g.fillRect(-44, y + 34, 40, 8); } g.fillStyle = '#17181a'; for (const x of [-26, -14]) g.fillRect(x, -38, 6, 34); for (const x of [10, 22]) g.fillRect(x, 6, 6, 40); g.fillStyle = '#d9b95c'; g.fillRect(-12, -14, 24, 30); g.restore(); g.strokeStyle = '#8b7333'; g.lineWidth = 2;
    const m = new THREE.MeshStandardMaterial({ map: tekstura(c, false), transparent: true, alphaTest: .35, roughness: .35, metalness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P = new Partia(), U = (a, b) => [a, 0, b, 0, b, 1, a, 1];
    const w = (x, z) => { const D = this.dane()[0]; let y = 0; for (let i = 0; i < D.k.length; i++) if (D.p[i * 3 + 1] > y && Math.hypot(D.p[i * 3] - x, D.p[i * 3 + 2] - z) < .05) y = D.p[i * 3 + 1]; return y; }, y0 = w(2.33, 0), y1 = w(2.25, 0);
    P.czworokat([2.33, y0 + .003, .032], [2.33, y0 + .003, -.032], [2.25, y1 + .003, -.032], [2.25, y1 + .003, .032], 0xffffff, U(.80, .96));
    /* dokładne położenie blachy pod napisem: najdalej wysunięty trójkąt w tym miejscu */
    const D = this.dane()[0], zb = (x, y) => { let z = .8; for (let i = 0; i < D.t.length / 2; i += 3) { const [a, b, c] = [D.t[i] * 3, D.t[i + 1] * 3, D.t[i + 2] * 3], p = D.p, d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]); if (Math.abs(d) < 1e-9) continue; const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / d, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / d; if (u >= 0 && v >= 0 && u + v <= 1) z = Math.max(z, u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2]); } return z; }, zm = x => Math.max(zb(x, .86), zb(x, .885), zb(x, .91)) + .004, za = zm(1.20), zc = zm(1.03);
    P.czworokat([1.02, .85, zc], [1.21, .85, za], [1.21, .911, za], [1.02, .911, zc], 0xffffff, U(0, .78)); P.czworokat([1.21, .85, -za], [1.02, .85, -zc], [1.02, .911, -zc], [1.21, .911, -za], 0xffffff, U(0, .78));
    return (this.zn = [P.geometria(), m]);
  },
  /* czy w pobliżu nie ma jeszcze żadnego sprawnego Porsche — wtedy następne auto będzie właśnie takie */
  brak() { return !ruch.auta.some(p => p.G && p.G.userData.porsche && !(p.wrak && !p.wrak.wraca)); },
  zaPlecami: p => (p.x - gracz.x) * Math.cos(gracz.k) + (p.z - gracz.z) * Math.sin(gracz.k) < .35 * Math.hypot(p.x - gracz.x, p.z - gracz.z),
  /* w trybach, gdzie nie losuje się wyglądu liczbą */
  albo(G) { return this.brak() ? zrobAuto('porsche', SUV_KOLOR) : G(); },
  /* lakier metaliczny i felgi; używają ich też auta z nowe-auta.js */
  materialy() {
    if (!MATP.felga) { MATP.felga = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .45, envMapIntensity: .9 }); MATP.felga.onBeforeCompile = q => { /* guma jest matowa, metal błyszczy */ q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat meT = smoothstep(.03, .2, max(vColor.r, vColor.g)); roughnessFactor = mix(.92, roughnessFactor, meT);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= meT;'); }; MATP.lakierM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .40, metalness: .50, envMapIntensity: 1, clearcoat: 1, clearcoatRoughness: .035 });
      /* mocno przyciemnione szyby i czarne plastiki bez metalu; lakier metaliczny pod warstwą bezbarwną */
      MATP.lakierM.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat szA = 1. - smoothstep(.0045, .011, distance(vColor, vec3(.0091, .0159, .0242))); float ciA = 1. - smoothstep(.012, .03, vColor.r), gleA = 1. - smoothstep(.0025, .0042, vColor.r), chA = 1. - smoothstep(.004, .012, distance(vColor, vec3(.4851, .5089, .5271))); roughnessFactor = mix(mix(mix(roughnessFactor, .95, gleA), .05, szA), .13, chA);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor * (1. - ciA), 1., chA); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.006, .007, .008), szA), vec3(.62, .64, .66), chA);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= mix(1., .5, ciA * (1. - szA)) * (1. - gleA) * (1. - chA); material.specularColor *= 1. - .8 * gleA; material.specularColor *= 1. - .6 * szA;'); }; }
  },
  zrob(kol) {
    const t = TYPY.porsche, G = new THREE.Group(), c = new THREE.Mesh(geoAuta('porsche', kol), MATP.lakier), U = G.userData = { t, dl: t.dl, sz: t.sz, kola: [], nadwozie: c, kol, porsche: true }; c.castShadow = c.receiveShadow = true; G.add(c); if (!t.S) t.S = ksztalt(t);
    this.materialy();
    c.material = MATP.lakierM; for (const x of t.os) for (const s of [-1, 1]) { const q = new THREE.Group(), k = new THREE.Mesh(this.kolo(s), MATP.felga); k.castShadow = true; q.add(k); q.position.set(x, t.kolo, s * .832); G.add(q); U.kola.push({ q, k, przod: x > 0 }); }
    const [zg, zm] = this.znaczki(), z = new THREE.Mesh(zg, zm); c.add(z); if (!this.sw) this.sw = { stop: this.nakladka(k => k === 4, .003), refl: this.nakladka((k, x) => k === 5 && x > 1, .0015), wst: this.nakladka((k, x, y, z2) => k === 5 && x < -2.2 && z2 < .80 && z2 > 0, .002), lewy: null, prawy: null };
    for (const [n, s] of [['lewy', -1], ['prawy', 1]]) if (!this.sw[n]) { const a = this.nakladka((k, x, y, z2) => k === 5 && z2 * s > 0 && (x < -2 || x > 1), .003); this.sw[n] = a; }
    const m = (g, mat) => { const s = new THREE.Mesh(g, mat); s.visible = false; return s; }; U.stop = m(this.sw.stop, MATP.stop); U.wst = m(this.sw.wst, MATP.wst); U.lewy = m(this.sw.lewy, MATP.kier); U.prawy = m(this.sw.prawy, MATP.kier); U.refl = m(this.sw.refl, MATP.reflektor);
    const s = new THREE.Mesh(geoLamp.snop || (geoLamp.snop = new THREE.PlaneGeometry(11, 26)), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(t.dl / 2 + 12.6, .05, .6); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(U.stop, U.wst, U.lewy, U.prawy, U.refl, s); tablice(G, 'NAUKA 911'); lzejsze.dodaj(G); return G;
  }
};
