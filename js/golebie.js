/* ============================================================
   GOŁĘBIE — stada na chodnikach i placach oraz ptaki na niebie.
   Na ziemi dreptają i dziobią, a gdy ktoś za szybko podjedzie,
   trąbi albo podejdzie za blisko, zrywają się, zataczają koło
   i siadają gdzie indziej. Wszystkie rysuje kilka wspólnych
   siatek, więc dziesiątki ptaków kosztują tyle co jeden.
   ============================================================ */
'use strict';
const GOL_N = 42, _gv = new THREE.Vector3(), _gE = new THREE.Euler(), _gm = new THREE.Matrix4(), _gp = new THREE.Matrix4(), _gq = new THREE.Matrix4(), _ge = new THREE.Euler(0, 0, 0, 'YZX'), _gz = new THREE.Matrix4().makeScale(0, 0, 0);
const golebie = {
  st: [], m: null, szukT: 0, wl: true,
  /* ---------- kształt: tułów, złożone skrzydła, głowa z szyją, nogi i rozłożone skrzydła ---------- */
  bryly() {
    const q = [0, 0, 1, 1], ile = zapis.ust.jakosc === 'niska' ? 8 : 12, G = {}; let P = new Partia(); const K = { plecy: 0x8f979f, brzuch: 0x9aa1a8, piers: 0x77707f, ogon: 0x7b838b, pas: 0x2f3439 };
    bryla(P, wygladz([[-.178, .104, .016, .003, .003], [-.165, .105, .024, .005, .005], [-.115, .11, .021, .011, .012], [-.06, .114, .041, .033, .035], [0, .122, .052, .046, .05], [.05, .138, .046, .045, .047], [.085, .158, .03, .032, .036], [.1, .172, .018, .02, .022]], 3), q, (t, k, p) => { const g = Math.sin(k), c = mieszK(mieszK(K.brzuch, K.plecy, g * 2), K.piers, (p[0] - .02) * 16); return p[0] < -.158 ? K.pas : p[0] < -.1 ? K.ogon : c; }, ile); G.cialo = P.geometria();
    P = new Partia(); for (const s of [1, -1]) bryla(P, wygladz([[-.168, .117, .004, .004, .004, s * .012], [-.12, .122, .012, .014, .014, s * .03], [-.06, .128, .013, .032, .03, s * .044], [.01, .134, .012, .038, .036, s * .051], [.055, .142, .01, .024, .024, s * .043], [.075, .148, .003, .006, .006, s * .034]], 3), q, (t, k, p) => (p[0] < -.1 ? 0x3c4248 : p[0] > -.088 && p[0] < -.07 || p[0] > -.052 && p[0] < -.034 ? K.pas : 0xa9b0b6), 8); G.zloz = P.geometria();
    P = new Partia(); { const kul = (x, y, z, r, kol, sx, sy) => P.siatka(new THREE.SphereGeometry(r, 9, 7), new THREE.Matrix4().makeScale(sx || 1, sy || 1, 1).setPosition(x, y, z), kol), wal = (a, b, r0, r1, kol) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(); P.siatka(new THREE.CylinderGeometry(r1, r0, l, 9, 1, true), new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).setPosition(A.addScaledVector(d, .5)), kol); };
      wal([-.02, -.022, 0], [.006, .012, 0], .035, .025, 0x6f5a74); wal([.006, .012, 0], [.016, .046, 0], .025, .0175, 0x4d7466); kul(.021, .056, 0, .0195, 0x616b74, 1.12); wal([.036, .054, 0], [.062, .047, 0], .0062, .0016, 0x33302e); kul(.041, .0565, 0, .0052, 0xe9e5dc); for (const z of [-1, 1]) kul(.027, .06, z * .0165, .0036, 0xc75b1c); } G.glowa = P.geometria();
    P = new Partia(); P.siatka(new THREE.CylinderGeometry(.0036, .0031, .061, 5), new THREE.Matrix4().makeTranslation(0, -.03, 0), 0xb9524a); for (const k of [-.45, 0, .45, Math.PI]) { const l = k > 3 ? .018 : .032; P.siatka(new THREE.BoxGeometry(l, .004, .005), new THREE.Matrix4().makeRotationY(k).multiply(new THREE.Matrix4().makeTranslation(l / 2, -.059, 0)), 0xb9524a); } G.noga = P.geometria();
    /* skrzydło do lotu: ciemne końce i dwa paski, ze spodu jaśniejsze */
    P = new Partia(); { const R = 6, L = .31, kr = t => [.045 + .035 * Math.sin(t * 2.4) - .07 * t * t, .125 - .07 * t * t - .02 * t]; for (let i = 0; i < R; i++) { const a = i / R, b = (i + 1) / R, [xa, da] = kr(a), [xb, db] = kr(b), ya = .012 * Math.sin(a * 3), yb = .012 * Math.sin(b * 3), kol = i > 3 ? 0x474d54 : 0xa4abb1, pas = (f, g, k) => P.czworokat([xa - da * f, ya + .0015, a * L], [xb - db * f, yb + .0015, b * L], [xb - db * g, yb + .0015, b * L], [xa - da * g, ya + .0015, a * L], k, undefined, [0, 1, 0]); pas(0, .5, kol); pas(.5, .6, i > 3 ? kol : K.pas); pas(.6, .76, kol); pas(.76, .86, i > 3 ? kol : K.pas); pas(.86, 1, kol); P.czworokat([xa - da, ya - .0015, a * L], [xb - db, yb - .0015, b * L], [xb, yb - .0015, b * L], [xa, ya - .0015, a * L], i > 3 ? 0x7f868c : 0xd2d6d8, undefined, [0, -1, 0]); } } G.skrz = P.geometria(); return G;
  },
  buduj() {
    const B = this.bryly(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.G = new THREE.Group(); const I = (g, c) => { const m = new THREE.InstancedMesh(g, mat, GOL_N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = c; m.receiveShadow = true; for (let i = 0; i < GOL_N; i++) m.setColorAt(i, new THREE.Color(1, 1, 1)); m.count = 0; this.G.add(m); return m; };
    this.m = { cialo: I(B.cialo, true), zloz: I(B.zloz, true), glowa: I(B.glowa, true), n1: I(B.noga, false), n2: I(B.noga, false), s1: I(B.skrz, true), s2: I(B.skrz, true) }; this.G.name = 'golebie'; scena.add(this.G);
  },
  /* ---------- gdzie mogą usiąść: chodnik obok przechodniów, nigdy jezdnia ---------- */
  naJezdni(x, z) { if (gra.mod === ulice) return Math.abs(ulice.U.os.rzut(x, z).bok) < ulice.U.pol + .5; if (gra.mod === lodz) { const n = LSnaj(x, z, 30); return !!n && n.odl < n.e.w + .5; } const n = najblizszaDroga(x, z, undefined, 30); return !!n && n.odl < n.o.u.pol + .5; },
  wolne(x, z) { return !this.naJezdni(x, z) && !przeszkodyPrzy(x, z).some(q => wypchnij(q, x, z, .8)); },
  miejsce(od, dd) {
    const g = this.srodek(), L = ruch.piesi.filter(p => p.jest && p.x !== undefined && !p.upadek && !p.zebra).map(p => [p, Math.hypot(p.x - g.x, p.z - g.z)]).filter(q => q[1] > od && q[1] < dd); for (let i = 0; i < 6 && L.length; i++) { const [p] = losEl(L), a = Math.random() * TAU, d = losuj(0, 2.4), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (this.wolne(x, z) && !this.st.some(S => Math.hypot(S.cx - x, S.cz - z) < 14)) return { x, z }; } return null;
  },
  srodek() { return gra.stan === 'menu' ? kamera.position : gracz; },
  /* dach w tym miejscu (0 = nic tu nie stoi) i wolny kierunek lotu: najpierw prosto, potem coraz bardziej w bok */
  dach(x, z) { const d = heli.dach(x, z); return d ? d.h : 0; },
  wolnyKier(x, y, z, k, l) { let naj = k, mn = 1e9; for (const o of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2, -2, 2.7, -2.7]) { let h = 0; for (const d of l) h = Math.max(h, this.dach(x + Math.cos(k + o) * d, z + Math.sin(k + o) * d) - d * .45); if (h < y + .8) return k + o; if (h < mn) { mn = h; naj = k + o; } } return naj; },
  ptak(niebo) { const r = Math.random(), j = niebo ? [.34, .34, .36] : r < .5 ? [1, 1, 1] : r < .72 ? [.66, .67, .7] : r < .86 ? [1.5, 1.5, 1.46] : [1.12, .84, .7]; return { x: 0, y: 0, z: 0, k: Math.random() * TAU, vx: 0, vy: 0, vz: 0, tryb: 'stoi', t: losuj(0, 2), tx: 0, tz: 0, krok: Math.random() * 9, dz: 0, fz: Math.random() * 9, op: 0, lot: niebo ? 1 : 0, prz: 0, pod: 0, ox: rozrzut(niebo ? 7 : 1.9), oy: rozrzut(niebo ? 3 : .9), oz: rozrzut(niebo ? 7 : 1.9), j: new THREE.Color(...j), sk: losuj(.94, 1.1) * (niebo ? 1.25 : 1), id: 0, nowy: true }; },
  stado(c, niebo, n) { const S = { cx: c.x, cz: c.z, niebo, stan: niebo ? 'lot' : 'ziemia', t: 0, k: Math.random() * TAU, lx: c.x, ly: niebo ? losuj(44, 62) : 0, lz: c.z, l: [] }; for (let i = 0; i < n; i++) { const p = this.ptak(niebo), a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 2.1; p.x = niebo ? c.x + p.ox : c.x + Math.cos(a) * d; p.z = niebo ? c.z + p.oz : c.z + Math.sin(a) * d; if (!niebo && !this.wolne(p.x, p.z)) { p.x = c.x; p.z = c.z; } p.y = niebo ? S.ly + p.oy : 0; S.l.push(p); } this.st.push(S); return S; },

  /* ---------- czego się boją ---------- */
  strach(S) {
    const g = gracz, V = Math.abs(g.v || 0), d = Math.hypot(S.cx - g.x, S.cz - g.z); if (gra.stan !== 'menu' && g.G.visible !== false) { if (g.pieszo ? d < (V > 3 ? 6.5 : 3.1) : !g.heli && V > 1.2 && d < 5.5 + V * .62) return [g.x, g.z]; if (g.heli && d < 26 && (g.wys || 0) < 22) return [g.x, g.z]; if ((gra.wstrzas || 0) > .5 && d < 70) return [g.x, g.z]; }
    if (st.klakson && gra.stan === 'jazda' && !g.pieszo && d < 34) return [g.x, g.z]; for (const q of ruch.auta) if (Math.abs(q.v || 0) > .8 && Math.abs(q.x - S.cx) < 5 && Math.abs(q.z - S.cz) < 5 && Math.hypot(q.x - S.cx, q.z - S.cz) < 3.4) return [q.x, q.z]; return null;
  },
  zerwij(S, od) {
    S.stan = 'lot'; S.t = 0; S.faza = 0; S.ile = losuj(7, 13); S.lx = S.cx; S.lz = S.cz; S.ly = 1.2; S.k = od ? Math.atan2(S.cz - od[1], S.cx - od[0]) + rozrzut(.5) : Math.random() * TAU; S.k = this.wolnyKier(S.cx, 1.2, S.cz, S.k, [3, 6, 10, 15]); S.zw = Math.random() < .5 ? 1 : -1; S.cel = null; for (const p of S.l) p.op = Math.random() * .38; const g = this.srodek(), gl = kl(1 - Math.hypot(S.cx - g.x, S.cz - g.z) / 45, 0, 1); if (gl > 0 && gra.stan === 'jazda') this.lopot(gl);
  },
  /* łopot skrzydeł: kilkanaście krótkich szelestów */
  lopot(gl) { const C = dzwiek.ctx; if (!C || !dzwiek.szum) return; const t = C.currentTime, b = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); b.buffer = dzwiek.szum; b.loop = true; f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = .8; g.gain.setValueAtTime(0, t); for (let i = 0; i < 15; i++) { const u = t + i * .062 + Math.random() * .02, a = gl * .16 * Math.exp(-i * .15); g.gain.linearRampToValueAtTime(a, u + .012); g.gain.linearRampToValueAtTime(a * .12, u + .045); } g.gain.linearRampToValueAtTime(0, t + 1.1); b.connect(f); f.connect(g); g.connect(dzwiek.wy || C.destination); b.start(t); b.stop(t + 1.2); },

  /* ---------- ruch ---------- */
  naZiemi(S, dt) {
    const od = this.strach(S); if (od) { this.zerwij(S, od); return; }
    for (const p of S.l) {
      p.t -= dt; p.lot = Math.max(0, p.lot - dt * 5); p.prz *= Math.exp(-dt * 6); p.pod *= Math.exp(-dt * 6);
      if (p.t < 0) { const r = Math.random(); p.tryb = r < .46 ? 'dziobie' : r < .84 ? 'idzie' : 'stoi'; p.t = p.tryb === 'idzie' ? losuj(.8, 2.6) : losuj(.7, 2.4); if (p.tryb === 'idzie') { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 2.5; p.tx = S.cx + Math.cos(a) * d; p.tz = S.cz + Math.sin(a) * d; if (!this.wolne(p.tx, p.tz)) { p.tryb = 'dziobie'; } } }
      /* przed kimś, kto idzie, gołąb odbiega na bok */ let bieg = 0; for (const q of ruch.piesi) { if (!q.jest || q.x === undefined) continue; const dx = p.x - q.x, dz = p.z - q.z; if (Math.abs(dx) < 1.2 && Math.abs(dz) < 1.2) { const l = Math.hypot(dx, dz) || .01; if (l < 1.15) { const X = p.x + dx / l * .9, Z = p.z + dz / l * .9; if (this.wolne(X, Z)) { p.tx = X; p.tz = Z; p.tryb = 'idzie'; p.t = Math.max(p.t, .5); bieg = 1; } break; } } }
      let v = 0; if (p.tryb === 'idzie') { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < .06) { p.tryb = 'dziobie'; p.t = losuj(.6, 2); } else { const k = Math.atan2(dz, dx); p.k += kat(k - p.k) * Math.min(1, dt * 7); v = (bieg ? .95 : .36) * kl(Math.cos(kat(k - p.k)), 0, 1); p.x += Math.cos(p.k) * v * dt; p.z += Math.sin(p.k) * v * dt; } }
      p.krok += v * dt * 46; p.id += (Math.min(1, v * 4) - p.id) * Math.min(1, dt * 9); const dz = p.tryb === 'dziobie' ? kl(Math.sin(p.t * 9 + p.fz) * 2.2, 0, 1) : 0; p.dz += (dz - p.dz) * Math.min(1, dt * 22); p.y = terenPod(p.x, p.z);
    }
  },
  wLocie(S, dt) {
    S.t += dt; const g = this.srodek(); let cy, sz = S.niebo ? 10.5 : 8.4; if (S.niebo) { /* krąży szeroko nad okolicą gracza */ if (Math.hypot(S.cx - g.x, S.cz - g.z) > 190) { S.cx = g.x; S.cz = g.z; } const d = Math.hypot(S.lx - S.cx, S.lz - S.cz), k = Math.atan2(S.cz - S.lz, S.cx - S.lx); S.k += kl(kat(k + (S.zw || 1) * 1.25 * kl(1.5 - d / 75, 0, 1) - S.k), -1, 1) * dt * .55 + Math.sin(S.t * .31) * dt * .12; cy = 52 + 9 * Math.sin(S.t * .17); }
    else if (S.faza < 2) { const d = Math.hypot(S.lx - S.cx, S.lz - S.cz); const przed = Math.max(this.dach(S.lx + Math.cos(S.k) * 6, S.lz + Math.sin(S.k) * 6), this.dach(S.lx + Math.cos(S.k) * 13, S.lz + Math.sin(S.k) * 13)), sciana = przed > S.ly - .5; cy = Math.max(9 + 2.5 * Math.sin(S.t * .7), przed + 4); if (sciana) { /* przed stadem ściana: skręca wzdłuż ulicy i dalej się wznosi */ S.k += kl(kat(this.wolnyKier(S.lx, S.ly, S.lz, S.k, [5, 9, 14]) - S.k), -1, 1) * dt * 5; sz = 6; } else if (d > 20) S.k += kl(kat(Math.atan2(S.cz - S.lz, S.cx - S.lx) + S.zw * .9 - S.k), -1, 1) * dt * 1.5; else S.k += S.zw * dt * .28;
      if (S.t > S.ile) { S.cel = this.miejsce(16, 75) || (this.strach(S) ? null : { x: S.cx, z: S.cz }); if (S.cel) { S.faza = 2; S.cx = S.cel.x; S.cz = S.cel.z; } else S.ile += 3; } }
    else { const dx = S.cx - S.lx, dz = S.cz - S.lz, d = Math.hypot(dx, dz); S.k += kl(kat(Math.atan2(dz, dx) - S.k), -1, 1) * dt * 3.4; cy = Math.max(Math.min(13, d * .42), d > 9 ? this.dach(S.lx + Math.cos(S.k) * 7, S.lz + Math.sin(S.k) * 7) + 3 : 0); sz = Math.min(8, 1.6 + d * .55); if (d < 1.2 && S.ly < 1.4 || S.t > S.ile + 30) { S.stan = 'siada'; S.t = 0; } if (this.strach(S) && d < 20) { this.zerwij(S); S.ly = Math.max(S.ly, 3); } }
    S.lx += Math.cos(S.k) * sz * dt; S.lz += Math.sin(S.k) * sz * dt; S.ly += kl(cy - S.ly, -3.4, 4.6) * Math.min(1, dt * 1.4); this.zaStadem(S, dt, sz);
  },
  /* każdy ptak goni swoje miejsce w stadzie, z lekkim opóźnieniem */
  zaStadem(S, dt, sz) {
    const sia = S.stan === 'siada'; for (const p of S.l) {
      if (p.op > 0) { p.op -= dt; continue; } if (sia && p.siadl) continue; const w = S.niebo ? 1 : kl(S.ly / 7, .35, 1) * 1.5, fx = Math.sin(S.t * .9 + p.fz) * .8, tx = sia ? S.cx + p.ox : S.lx + p.ox * w + fx, tz = sia ? S.cz + p.oz : S.lz + p.oz * w + fx * .6, zi = terenPod(tx, tz), ty = sia ? zi : Math.max(zi + .5, S.ly + p.oy * w, S.niebo ? 0 : this.dach(tx, tz) ? this.dach(tx, tz) + .6 : 0), m = sia ? 2.6 : 3.4; const ax = (tx - p.x) * m - (p.vx - (sia ? 0 : Math.cos(S.k) * sz)) * 2.9, az = (tz - p.z) * m - (p.vz - (sia ? 0 : Math.sin(S.k) * sz)) * 2.9, ay = (ty - p.y) * 4.2 - p.vy * 3.1, am = kl(22 / (Math.hypot(ax, az) || 1), 0, 1);
      p.vx += ax * am * dt; p.vz += az * am * dt; p.vy += kl(ay, -9, 13) * dt; p.y = Math.max(zi, p.y + p.vy * dt); { /* przed ścianą ptak nie leci dalej, tylko się wznosi */ const X = p.x + p.vx * dt, Z = p.z + p.vz * dt; if (!S.niebo && p.y < this.dach(X, Z) + .1) { p.vx *= .2; p.vz *= .2; p.vy = Math.max(p.vy, 5); } else { p.x = X; p.z = Z; } } const v = Math.hypot(p.vx, p.vz); if (v > .5) { const k0 = p.k; p.k += kat(Math.atan2(p.vz, p.vx) - p.k) * Math.min(1, dt * 6); p.prz += (kl(kat(p.k - k0) / dt * .3, -.9, .9) - p.prz) * Math.min(1, dt * 5); } p.pod += (kl(sia ? .55 : p.vy * .1, -.35, .75) - p.pod) * Math.min(1, dt * 6); p.lot = Math.min(1, p.lot + dt * 7); /* machanie i krótkie szybowanie */ p.mach = lerp(p.mach === undefined ? 1 : p.mach, !sia && p.vy < .6 && Math.sin(S.t * (S.niebo ? .8 : 1.3) + p.fz * .25) > .45 ? .08 : 1, Math.min(1, dt * 5)); p.fz += dt * (sia ? 46 : 38 + p.vy * 3) * (.25 + .75 * p.mach);
      if (sia && p.y < zi + .04 && Math.hypot(tx - p.x, tz - p.z) < .7) { p.siadl = true; p.vx = p.vy = p.vz = 0; p.tryb = 'stoi'; p.t = losuj(.3, 1.4); p.lot = .9; }
    }
    if (sia) { for (const p of S.l) if (p.siadl) p.lot = Math.max(0, p.lot - dt * 5); if (S.l.every(p => p.siadl || p.op > 0) || S.t > 6) { for (const p of S.l) { p.siadl = false; p.op = 0; p.vx = p.vy = p.vz = 0; } S.stan = 'ziemia'; } } else for (const p of S.l) p.siadl = false;
  },

  klatka(dt) {
    const g = this.srodek(), noc = pogoda.noc, plac = gra.stan === 'wyscig' || gra.stan === 'garaz' || gra.stan === 'nauka' || gra.stan === 'kontrola', wl = this.wl && !plac && !noc && !gracz.tonie; if (!this.m) { if (!wl) return; this.buduj(); } this.G.visible = wl; if (!wl) { this.st.length = 0; return; } if (dt > 0) dt = Math.min(dt, .05);
    /* stada w okolicy: dwa albo trzy na ziemi i jedno wysoko na niebie, gdy nie leje */ this.szukT -= dt; const nis = zapis.ust.jakosc === 'niska', mokro = pogoda.mokro; for (let i = this.st.length - 1; i >= 0; i--) { const S = this.st[i], d = Math.hypot((S.niebo ? S.lx : S.cx) - g.x, (S.niebo ? S.lz : S.cz) - g.z); if (d > (S.niebo ? 420 : 150) || S.niebo && (mokro || nis)) this.st.splice(i, 1); }
    if (this.szukT < 0 && dt > 0) { this.szukT = .6; const z = this.st.filter(S => !S.niebo).length; if (z < (nis ? 1 : mokro ? 1 : 3) && gra.mod !== ekspres) { const m = this.miejsce(20, 95); if (m) this.stado(m, false, 4 + Math.floor(Math.random() * 6)); } if (!nis && !mokro && !this.st.some(S => S.niebo)) { const a = Math.random() * TAU; this.stado({ x: g.x + Math.cos(a) * 70, z: g.z + Math.sin(a) * 70 }, true, 11); } }
    if (dt > 0) for (const S of this.st) { if (S.stan === 'ziemia') this.naZiemi(S, dt); else if (S.stan === 'lot') this.wLocie(S, dt); else { S.t += dt; this.zaStadem(S, dt, 0); } } this.rysuj();
  },
  rysuj() {
    const M = this.m; let n = 0; for (const S of this.st) for (const p of S.l) {
      if (n >= GOL_N) break; const w = p.lot, c = Math.cos(p.krok), s = Math.sin(p.krok), id = p.id * (1 - w); _ge.set(p.prz * w + s * .05 * id, -p.k, p.pod * w + .0); _gm.makeRotationFromEuler(_ge).scale(_gv.setScalar(p.sk)).setPosition(p.x, p.y - .015 * (1 - w) * p.sk + .006 * Math.abs(c) * id, p.z);
      const daj = (m, A) => m.setMatrixAt(n, A), loc = (x, y, z, rx, ry, rz, sx, sy, sz) => { _gp.makeRotationFromEuler(_gE.set(rx, ry, rz)); _gp.scale(_gv.set(sx, sy, sz)).setPosition(x, y, z); return _gq.multiplyMatrices(_gm, _gp); };
      daj(M.cialo, _gm); daj(M.zloz, w > .5 ? _gz : _gm); /* głowa: przy chodzie wysuwa się skokami, przy dziobaniu schodzi do ziemi */ const hd = p.dz * (1 - w), bob = (Math.abs(((p.krok / Math.PI) % 1 + 1) % 1 - .5) * 2 - .5) * .02 * id; daj(M.glowa, loc(.083 + bob + hd * .03 + w * .012, .168 - hd * .052 - w * .012, 0, 0, 0, -hd * 1.75 - w * .5, 1, 1, 1));
      if (w > .5) { daj(M.n1, _gz); daj(M.n2, _gz); const f = Math.sin(p.fz) * (p.mach === undefined ? 1 : p.mach), a = .16 + f * .95; daj(M.s1, loc(.02, .15, .03, -a, 0, -f * .12, 1, 1, 1)); daj(M.s2, loc(.02, .15, -.03, a, 0, -f * .12, 1, 1, -1)); }
      else { daj(M.n1, loc(-.004 + s * .018 * id, .076 + Math.max(0, c) * .012 * id, .02, 0, 0, s * .5 * id, 1, 1, 1)); daj(M.n2, loc(-.004 - s * .018 * id, .076 + Math.max(0, -c) * .012 * id, -.02, 0, 0, -s * .5 * id, 1, 1, 1)); daj(M.s1, _gz); daj(M.s2, _gz); }
      if (p.nr !== n || p.nowy) { p.nr = n; p.nowy = false; for (const k of ['cialo', 'zloz', 'glowa', 's1', 's2']) { M[k].setColorAt(n, p.j); M[k].instanceColor.needsUpdate = true; } } n++;
    }
    for (const k in M) { M[k].count = n; M[k].instanceMatrix.needsUpdate = true; }
  }
};
