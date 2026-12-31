/* ============================================================
   AUTO JOHNNY'EGO ENGLISHA — klasyczne coupé z lat 70. dla administratora.
   Samo jedzie ponad 430 km/h, a z turbo 500. Szybszy jest tylko radiowóz.
   Spacja: turbo z ogniem z czterech rur. 1: rakiety z lamp w atrapie.
   2: olej na drodze, auta wpadają w poślizg. 3: zatrzymany czas.
   4: disco, przechodnie tańczą. 5: katapulta ze spadochronem.
   Tunel świetlny jest w tunel.js, a pistolet w pistolet.js.
   Auto jest wpisem w kolekcji (kolekcja.js), więc model, wnętrze
   i multiplayer działają tak samo jak w innych autach.
   ============================================================ */
'use strict';
OSIAGI.johnny = { moc: 800, gran: 15.5, mu: 2, prz: .46, ciag: .4, opor: .00045, zm: 2.5, trawa: .35 };
OSIAGI.johnnyTurbo = { moc: 3400, gran: 31, mu: 4.4, prz: .46, ciag: .4, opor: .0004, zm: 2.5, trawa: .15 };
/* ile trwa moc i po ilu sekundach od użycia działa znowu */
const JOHNNY_MOCE = [null, ['Rakiety', .5, 1.6], ['Olej', 1.1, 4], ['Stop-czas', 5, 11], ['Disco', 8, 13], ['Katapulta', .6, 4]], JOHNNY_MAX = 139, BPM_DISCO = 122;
const K_OLEJ = [.05, .05, .07], K_ZLOTY = [1, .78, .32];

const johnny = {
  bat: 1, laduje: false, ch: [0, 0, 0, 0, 0, 0], tr: [0, 0, 0, 0, 0, 0], n: 0, turbo: false, plamy: [], salwa: 0, mowil: {}, lej: 0, MOCE: JOHNNY_MOCE, sp: null,

  /* ---------- wsiadanie ---------- */
  przesiadka(tak) { const g = gracz; if (!!g.johnny === tak) return; g.johnny = tak; if (tak) { g.manual = false; g.wsteczny = false; this.bat = 1; } this.zeruj(); if (!tak) { if (bean.C) bean.C.visible = false; bean.cel = null; } },
  powitanie: () => ['Auto Johnny\'ego Englisha', ui.dotyk() ? 'Turbo i przyciski 1–5 to supermoce. Wysiądź, a wyjmiesz pistolet.' : 'Spacja: turbo, 1–5: supermoce. Gdy wysiądziesz, P celuje i strzela.'],
  fanfara() { [196, 233, 294, 277, 392].forEach((f, i) => setTimeout(() => dzwiek.ton(f, i === 4 ? .5 : .16, .06, 'sawtooth'), [0, 150, 300, 520, 700][i])); },
  raz(k, t) { if (this.mowil[k]) return; this.mowil[k] = true; ui.komunikat(t, 'ok', 3600); },

  /* ---------- moce ---------- */
  gotowe() { return !!gracz.johnny && !gracz.pieszo && gra.stan === 'jazda' && !dzialo.roz && !czolg.zg && !gracz.tonie && !moceR.stoi() && !radiowoz.rozbrojony(); },
  /* gdy czas stoi, nikt nie patrzy na zegarek ani na radar */
  bezkarne: () => !!gracz && !!gracz.johnny && johnny.tr[3] > 0,
  moc(n) {
    if (gracz.johnny && radiowoz.rozbrojony()) { radiowoz.bezMocyNapis(); return false; } if (!this.gotowe() || !JOHNNY_MOCE[n]) return false; if (this.ch[n] > 0) { dzwiek.ton(210, .07, .05, 'sine'); return false; } if (this[['', 'rakiety', 'olej', 'stop', 'disco', 'katapulta'][n]]() === false) return false; this.ch[n] = JOHNNY_MOCE[n][2]; this.tr[n] = JOHNNY_MOCE[n][1]; return true;
  },
  /* 1: dwie salwy z okrągłych lamp w atrapie */
  LAMPY: { x: 2.2, y: .595, z: .25 },
  rakiety() { bean.rakiety(); this.salwa = .16; this.blysnij(); return true; },
  blysnij() { for (const s of [-1, 1]) { const P = bean.punkt(2.3, .6, s * .25); dzialo.blask(P.x, P.y, P.z, 1.1, 7); } },
  /* 2: z tyłu leje się olej; kto w niego wjedzie, kręci bączki */
  olej() { this.lej = 1.05; this.lejD = 0; dzwiek.ton(90, .5, .07, 'triangle'); this.raz(2, ['Olej na drodze', 'Auta za Tobą wpadną w poślizg.']); return true; },
  /* 3: świat stoi, a Johnny jedzie dalej */
  stop() { [880, 660, 440, 220, 110].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .32, .06, 'sine'), i * 85)); this.szaro(true); gra.wstrzas = Math.max(gra.wstrzas || 0, .2); mgs.pierscien(gracz.x, gracz.wys || 0, gracz.z, 50, .9); if (!moceR.oglosStop()) this.raz(3, ['Czas stoi', 'Przez 5 sekund rusza się tylko Twoje auto.']); return true; },
  szaro(tak) { if (!!this.sz === tak) return; this.sz = tak; const S = render.domElement.style; S.transition = 'filter .35s'; S.filter = tak ? 'saturate(.1) contrast(1.1) brightness(1.02)' : ''; },
  /* ile czasu mija w świecie dookoła */
  tempo(dt) { return this.tr[3] > 0 && gracz.johnny ? dt * .0008 : dt; },
  /* 4: kula dyskotekowa nad dachem, a przechodnie tańczą */
  disco() { this.dT = 0; this.zbudujDisco().visible = true; dzwiek.disco(JOHNNY_MOCE[4][1]); this.tancza = this.zapros(); this.raz(4, ['Disco!', this.tancza ? 'Wszyscy dookoła tańczą.' : 'Podjedź tam, gdzie są ludzie, a zaczną tańczyć.']); return true; },
  zapros(kto, ile) {
    const g = kto || gracz, T = ile || JOHNNY_MOCE[4][1] - (this.dT || 0); let n = 0; for (const p of ruch.piesi) { if (!p.jest || p.upadek || p.x === undefined || p.stan === 'przechodzi' || Math.hypot(p.x - g.x, p.z - g.z) > 62) continue; n++; if (p.rea && p.rea.g === 'tanczy') { p.rea.x = g.x; p.rea.z = g.z; p.rea.t = Math.max(p.rea.t, T); continue; } p.rea = { typ: 'gapi', x: g.x, z: g.z, g: 'tanczy', t: T + losuj(0, .8), op: losuj(0, .35) }; } return n;
  },
  zbudujDisco() {
    if (this.D) return this.D; const D = this.D = new THREE.Group(), kule = new THREE.IcosahedronGeometry(.34, 4), n = kule.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const j = losuj(.55, 1); for (let k = 0; k < 9; k++) c[i * 3 + k] = j; } kule.setAttribute('color', new THREE.BufferAttribute(c, 3)); kule.computeVertexNormals();
    this.kula = new THREE.Mesh(kule, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: .12, flatShading: true, envMap: MATP.lakier.envMap, envMapIntensity: 1.6 })); this.kula.castShadow = true; const pret = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .62, 8), new THREE.MeshStandardMaterial({ color: 0xb9bdc0, metalness: 1, roughness: .3, envMap: MATP.lakier.envMap })); pret.position.y = -.58; D.add(this.kula, pret);
    /* snopy światła: stożek jasny przy kuli i niknący na końcu */
    const st = new THREE.ConeGeometry(.75, 9, 20, 1, true).translate(0, -4.5, 0), q = st.attributes.position, k = new Float32Array(q.count * 4); for (let i = 0; i < q.count; i++) k.set([1, 1, 1, q.getY(i) > -.1 ? .75 : 0], i * 4); st.setAttribute('color', new THREE.BufferAttribute(k, 4)); this.snopy = [];
    [0xff2d6f, 0x26c6ff, 0xffd21f, 0x54ff5c, 0xb45cff, 0xff7a1a].forEach((kol, i) => { const m = new THREE.Mesh(st, new THREE.MeshBasicMaterial({ color: kol, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 5; m.frustumCulled = false; m.rotation.order = 'YXZ'; D.add(m); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ alphaMap: this.kolko(), color: kol, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); pl.renderOrder = 4; pl.frustumCulled = false; scena.add(pl); this.snopy.push({ m, pl, a: i / 6 * TAU, f: Math.random() * TAU }); });
    D.visible = false; scena.add(D); return D;
  },
  kolko() { if (this.tK) return this.tK; const c = plotno(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#9a9a9a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (this.tK = tekstura(c, false)); },
  tancz(dt) {
    const D = this.D; if (!D || !D.visible) return; const g = gracz, A = g.pieszo && pieszo.A ? pieszo.A : g, w = this.tr[4]; this.dT += dt; if (w <= 0 || !g.johnny) { D.visible = false; for (const s of this.snopy) s.pl.visible = false; return; } const [u, b] = this.swiec(A, this.dT, w);
    if (!g.pieszo) { const U = g.G.userData; U.nadwozie.rotation.x += Math.sin(b * Math.PI) * .028 * u; U.nadwozie.position.y = Math.abs(Math.sin(b * Math.PI)) * .03 * u; }
  },
  /* kula i snopy nad autem A: moim albo innego gracza */
  swiec(A, t, w) {
    const D = this.D, u = gladko(0, .5, t) * gladko(0, .6, w), b = t * BPM_DISCO / 60, ud = Math.pow(1 - (b - Math.floor(b)), 2); D.position.set(A.x, (A.wys || 0) + 1.27 + 1.0 * u, A.z); D.scale.setScalar(.3 + .7 * u); this.kula.rotation.y = t * 1.6;
    for (const s of this.snopy) { const a = s.a + t * .9 * (this.snopy.indexOf(s) % 2 ? -1 : 1), k = .85 + .28 * Math.sin(t * 1.3 + s.f); s.m.rotation.set(k, a, 0); s.m.material.opacity = u * (.42 + .35 * ud); const r = Math.tan(k) * (1.27 + u), X = A.x - Math.sin(a) * r, Z = A.z - Math.cos(a) * r; s.pl.visible = true; s.pl.position.set(X, (A.wys || 0) + .06, Z); s.pl.scale.set(1.6 + k, 1, 1.6 + k); s.pl.material.opacity = u * (.35 + .4 * ud) * (pogoda.noc ? 1 : .7); } return [u, b];
  },
  /* 5: fotel wystrzeliwuje kierowcę, a auto samo hamuje */
  katapulta() {
    const g = gracz; if (Math.abs(g.v) > 17) { ui.komunikat('Do katapulty zwolnij poniżej 60 km/h.', 'zle', 2200); return false; } if (!pieszo.moze()) { ui.komunikat(pieszo.czemuNie() || 'Tutaj katapulta nie działa.', 'zle', 2400); return false; } if (!pieszo.P) { ui.komunikat('Chwila, zapinam spadochron.', '', 1600); pieszo.przygotuj().catch(() => {}); return false; }
    if (heli.dach(g.x, g.z) || g.wys > 1.5 && gra.mod === lodz && lodz.tunelNad) { ui.komunikat('Nad Tobą jest dach.', 'zle', 2000); return false; } spadochron.start(); return true;
  },

  /* ---------- jazda ---------- */
  przed(dt) {
    const g = gracz; if (!g.johnny || g.pieszo) return; const V = Math.abs(g.v), chce = !!st.recz && this.gotowe(), byl = this.turbo; st.recz = false; if (chce && this.bat <= .005 && !byl && !(this.pusT > gra.czas)) { this.pusT = gra.czas + 5; ui.komunikat(['Turbo się skończyło', 'Za chwilę samo się napełni.'], 'zle', 2400); }
    this.turbo = chce && this.bat > (byl ? .002 : .08) && st.ham < .3 && !g.wsteczny; if (this.turbo) { st.gaz = 1; this.bat = Math.max(0, this.bat - dt * .07); if (!byl) { dzwiek.rakieta(1); dzwiek.ton(70, .7, .12, 'sawtooth'); kamera.fov += 6; gra.wstrzas = Math.max(gra.wstrzas || 0, .3); for (let i = 0; i < 26; i++) { const P = bean.punkt(-2.2, .2, rozrzut(.6)); czastka(P.x, P.y, P.z, -Math.cos(g.k) * losuj(3, 9) + rozrzut(1.5), losuj(.2, 1.4), -Math.sin(g.k) * losuj(3, 9) + rozrzut(1.5), losuj(.5, 1.1), .3, 2, K_DYM, .4, -.1, 1.8); } } } else this.bat = Math.min(1, this.bat + dt * .055); this.laduje = !this.turbo && this.bat < 1; g.os = this.turbo ? OSIAGI.johnnyTurbo : OSIAGI.johnny; if (V < .3 && this.turbo) g.v += .4;
  },
  po(dt) { const g = gracz; if (!g.johnny || g.pieszo) return; const V = Math.abs(g.v); if (V > JOHNNY_MAX) g.v = Math.sign(g.v) * JOHNNY_MAX; if (g.ham > .3 && V > 5) g.v -= Math.sign(g.v) * Math.min(V, g.ham * (3 + V * .17) * dt); else if (!this.turbo && V > 121) g.v -= Math.sign(g.v) * 7 * dt; },
  krok(dt) {
    this.krokPlam(dt); pistolet.krok(dt); const g = gracz; if (!g.johnny) return; for (let i = 1; i < 6; i++) { this.ch[i] = Math.max(0, this.ch[i] - dt); const b = this.tr[i]; this.tr[i] = Math.max(0, b - dt); if (i === 3 && b > 0 && !this.tr[3]) { this.szaro(false); [220, 440, 880].forEach((f, j) => setTimeout(() => dzwiek.ton(f, .2, .05, 'sine'), j * 80)); } } bean.prowadz(dt); if (this.tr[4] > 0 && this.n % 20 === 0) this.zapros(); if (g.pieszo) { this.turbo = false; this.bat = Math.min(1, this.bat + dt * .055); return; }
    if (this.salwa > 0 && (this.salwa -= dt) <= 0 && this.gotowe()) { bean.rakiety(); this.blysnij(); } if (this.lej > 0) { this.lej -= dt; this.lejD -= Math.max(4, Math.abs(g.v)) * dt; if (this.lejD <= 0) { this.lejD = 2.3; const P = bean.punkt(-2.75, 0, rozrzut(.35)); this.plama(P.x, g.wys || 0, P.z, losuj(1.7, 2.4)); } }
  },

  /* ---------- plamy oleju ---------- */
  plama(x, y, z, r) {
    let P = this.plamy.length > 17 ? this.plamy.shift() : null; if (!P) { P = { m: new THREE.Mesh(this.gP || (this.gP = new THREE.PlaneGeometry(2, 2, 6, 6).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ map: this.texPlamy(), transparent: true, depthWrite: false, roughness: .16, metalness: .35, envMap: MATP.lakier.envMap, envMapIntensity: .55, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })) }; P.m.receiveShadow = true; P.m.renderOrder = 3; scena.add(P.m); } Object.assign(P, { x, y, z, r, t: 0, od: '' }); P.m.position.set(x, y + .02, z); P.m.rotation.y = Math.random() * TAU; P.m.visible = true; this.plamy.push(P); return P;
  },
  texPlamy() {
    if (this.tP) return this.tP; const c = plotno(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; const n = 40, R = Array.from({ length: n }, (_, i) => 84 + 15 * Math.sin(i * .9) + 9 * Math.sin(i * 2.3 + 1) + 6 * Math.sin(i * 4.1)); g.filter = 'blur(2px)'; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R[i % n], X = 128 + Math.cos(a) * r, Y = 128 + Math.sin(a) * r; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.fill(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 104 + (i % 3) * 7; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + i % 4 * 1.6, 0, 7); g.fill(); } /* czarna plama z cienką tęczą, jak benzyna na mokrym asfalcie */ g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#07070a'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(5px)'; for (let i = 0; i < 26; i++) { g.strokeStyle = `hsla(${(i * 47) % 360},85%,46%,${i > 11 ? .24 : .13})`; g.lineWidth = 6; g.beginPath(); for (let j = 0; j <= 60; j++) { const a = j / 60 * TAU, r = i * 4.4 + 7 * Math.sin(a * 3 + i * .5) + 5 * Math.sin(a * 5 - i * .3), X = 122 + Math.cos(a) * r, Y = 133 + Math.sin(a) * r * .9; if (j) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); } return (this.tP = tekstura(c, true));
  },
  krokPlam(dt) {
    for (let i = this.plamy.length - 1; i >= 0; i--) { const P = this.plamy[i]; P.t += dt; const s = P.r * gladko(-.15, .7, P.t); P.m.scale.set(s, 1, s); P.m.material.opacity = 1 - gladko(16, 20, P.t); if (P.t > 20) { P.m.visible = false; scena.remove(P.m); P.m.material.dispose(); this.plamy.splice(i, 1); } } if (!this.plamy.length || this.tr[3] > 0) return; moceR.olej(this.plamy); /* autami z miasta na cudzym oleju zajmuje się ten, kto go rozlał */
    for (const p of ruch.auta) { if (p.vr || p.m || p.wrak || p.rozw || p.zgZ || p.fik || p.bean || !p.dl || Math.abs(p.v) < 2.2 || (p.olT || 0) > gra.czas) continue; const P = this.plamy.find(q => !q.od && Math.hypot(q.x - p.x, q.z - p.z) < q.r * .8 + p.dl * .32 && Math.abs(q.y - (p.wy || 0)) < 1.5); if (!P || wspolny.cudze(p, true, 0)) continue; p.olT = gra.czas + 9; const V = Math.min(17, p.v * 1.15), k = p.k, z = Math.random() < .5 ? -1 : 1; rozbij(p, { vx: Math.cos(k) * V - Math.sin(k) * z * 1.2, vz: Math.sin(k) * V + Math.cos(k) * z * 1.2, om: z * losuj(4.2, 6.4) }, 0, 0); p.wrak.rv = 0; this.wPoslizgu = (this.wPoslizgu || 0) + 1; const d = Math.hypot(p.x - gracz.x, p.z - gracz.z); dzwiek.klaks(d); if (d < 70) dzwiek.pisnij(1 - d / 70); }
    for (const p of ruch.piesi) if (p.jest && !p.upadek && p.x !== undefined && (p.v || 0) > .4 && this.plamy.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r * .7)) powalPieszego(p, Math.cos(p.k) * 2.4, Math.sin(p.k) * 2.4);
  },

  /* ---------- co klatkę ---------- */
  /* płomienie z czterech końcówek wydechu */
  RURY: [[-2.12, .205, .41], [-2.12, .205, .51], [-2.12, .205, -.41], [-2.12, .205, -.51]],
  ogien(G) {
    const U = G.userData; if (U.plom) return U.plom; if (!this.gO) { const s = (r, d, k) => { const g = new THREE.ConeGeometry(r, d, 14, 8, true).rotateZ(Math.PI / 2).translate(-d / 2, 0, 0), q = g.attributes.position, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const f = kl(-q.getX(i) / d, 0, 1), w = Math.sin(f * Math.PI * .55 + .2); q.setY(i, q.getY(i) / Math.max(.001, 1 - f) * (1 - f) * .4 + (q.getY(i) / Math.max(.05, 1 - f)) * w * .6 * (1 - f * f)); q.setZ(i, q.getZ(i) / Math.max(.001, 1 - f) * (1 - f) * .4 + (q.getZ(i) / Math.max(.05, 1 - f)) * w * .6 * (1 - f * f)); const e = (1 - f) ** 1.4; c.set(k(f).map(v => v * e), i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; this.gO = [s(.085, 1.5, f => [1, lerp(.62, .22, f), lerp(.25, .03, f)]), s(.05, .8, f => [lerp(.75, .3, f), lerp(.85, .5, f), 1])]; this.mO = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); }
    const O = U.plom = new THREE.Group(); for (const [x, y, z] of this.RURY) for (const g of this.gO) { const m = new THREE.Mesh(g, this.mO); m.position.set(x, y, z); m.renderOrder = 6; m.frustumCulled = false; O.add(m); } O.visible = false; O.userData.s = 0; U.nadwozie.add(O); return O;
  },
  plomienie(G, sila, dt) { if (!sila && !G.userData.plom) return; const O = this.ogien(G); O.userData.s += (sila - O.userData.s) * Math.min(1, (dt || 0) * 9); const s = O.userData.s; O.visible = s > .03; if (O.visible) O.children.forEach((m, i) => { const f = losuj(.82, 1.18); m.scale.set(s * f * (i % 2 ? 1 : 1.15), lerp(.6, 1, s) * losuj(.9, 1.1), lerp(.6, 1, s) * losuj(.9, 1.1)); }); },
  klatka(dt) {
    const g = gracz; this.n++; pistolet.klatka(dt || 0); if (!g.johnny) return; const G = g.G; spadochron.klatka(dt); this.szaro((this.tr[3] > 0 || moceR.stoi()) && gra.stan !== 'menu'); const zry = !g.pieszo && g.ham < .1 && g.gaz > .8 && Math.abs(g.v) < 26 ? .22 : 0; this.plomienie(G, this.turbo ? 1 : zry, dt); if (this.turbo && dt && this.n % 2) { const P = bean.punkt(-3.4, .22, rozrzut(.5)); czastka(P.x, P.y, P.z, Math.cos(g.k) * g.v * .3, .3, Math.sin(g.k) * g.v * .3, .5, .3, 1.5, K_DYM, .2, -.2, 1.5); }
    G.userData.nadwozie.position.y = 0; this.tancz(dt || 0); bean.celownik(dt); if (g.pieszo) return; mgs.hudM.call(this); if (gra.kamera === 'kabina' && this.W && this.n % 8 === 0) this.ekranik();
  },
  zeruj() { this.ch.fill(0); this.tr.fill(0); this.turbo = this.laduje = false; this.salwa = this.lej = 0; this.szaro(false); if (this.D) { this.D.visible = false; for (const s of this.snopy) s.pl.visible = false; } spadochron.schowaj(); pistolet.czysc(); for (const p of ruch.piesi || []) if (p.rea && p.rea.g === 'tanczy') p.rea = null; },
  czysc() { this.zeruj(); this.bat = 1; for (const P of this.plamy) { scena.remove(P.m); P.m.material.dispose(); } this.plamy = []; },

  /* ---------- wnętrze: ciemna wiśniowa skóra, drewno i radar w mosiężnej ramce ---------- */
  wystroj(tak) {
    const M = kabina.M; if (!tak) { if (this.W) { this.W.visible = false; kabina.E.position.z = .08; M.miekki.color.setRGB(1, 1, 1); M.polysk.color.setRGB(1, 1, 1); } return; } if (!this.W) this.zbuduj(gracz.zwykle.userData.wnetrze); this.W.visible = true; kabina.E.position.z = .165; M.miekki.color.setRGB(.78, .66, .60); M.skora.color.setRGB(2.1, .62, .50); M.polysk.color.setRGB(1.5, .92, .58);
  },
  zbuduj(W) {
    const G = this.W = new THREE.Group(), M = kabina.M; this.cE = plotno(256, 256); this.tE = tekstura(this.cE, false); this.tE.generateMipmaps = false; this.tE.minFilter = THREE.LinearFilter; const E = new THREE.Group(), Q = new Partia(), r = .052, mos = 0xc9a24a;
    /* okrągły radar na desce i trzy przełączniki pod czerwoną klapką */
    Q.siatka(new THREE.CylinderGeometry(r + .012, r + .016, .024, 48).rotateX(Math.PI / 2), mac(0, 0, -.012), 0x4a2612); Q.siatka(new THREE.TorusGeometry(r + .003, .0042, 10, 56), mac(0, 0, .001), mos); pudR(Q, 0, -.078, -.014, .022, .05, .018, .005, 0x2a2d30); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; Q.siatka(new THREE.SphereGeometry(.0028, 10, 8), mac(Math.cos(a) * (r + .0095), Math.sin(a) * (r + .0095), .0005), mos); } E.add(new THREE.Mesh(Q.geometria(), M.polysk)); const e = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: this.tE, toneMapped: false })); e.position.z = .0012; E.add(e); E.position.set(.495, 1.043, -.122); E.lookAt(-.45, 1.225, -.34); G.add(E); W.add(G); this.ekranik();
  },
  ekranik() {
    const c = this.cE, g = c.getContext('2d'), z = '#ffb347', ci = '#7a4c12', T = bean.cel, S = this.n * .06; g.fillStyle = '#140a03'; g.fillRect(0, 0, 256, 256); g.strokeStyle = ci; g.lineWidth = 2; for (const r of [40, 80, 118]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(10, 128); g.lineTo(246, 128); g.moveTo(128, 10); g.lineTo(128, 246); g.stroke(); const q = g.createLinearGradient(128, 128, 128 + Math.cos(S) * 118, 128 + Math.sin(S) * 118); q.addColorStop(0, '#ffb34700'); q.addColorStop(1, '#ffb347'); g.strokeStyle = q; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(S) * 118, 128 + Math.sin(S) * 118); g.stroke();
    const C = Math.cos(gracz.k), D = Math.sin(gracz.k); for (const p of [...ruch.auta, ...ruch.piesi]) { if (p.x === undefined || p.vr || p.i !== undefined && !p.jest) continue; const dx = p.x - gracz.x, dz = p.z - gracz.z, a = dx * C + dz * D, b = -dx * D + dz * C; if (Math.hypot(a, b) > 78) continue; const cel = T && T.q === p; g.fillStyle = cel ? '#ff3b2e' : p.dl && p.G ? z : '#c98a3a'; const r = cel ? 7 : p.dl && p.G ? 5 : 2.5; g.beginPath(); g.arc(128 + b * 1.5, 128 - a * 1.5, r, 0, 7); g.fill(); } g.fillStyle = '#fff3dc'; g.beginPath(); g.moveTo(128, 116); g.lineTo(136, 138); g.lineTo(120, 138); g.fill(); this.tE.needsUpdate = true;
  }
};

/* ---------- katapulta: wystrzał, flaga nad głową i miękkie lądowanie ---------- */
const spadochron = {
  T: null, y: 0, vy: 0, t: 0, o: 0,
  start() {
    const g = gracz, A = pieszo.A = { x: g.x, z: g.z, k: g.k, kv: g.k, v: 0, dl: g.dl, sz: g.sz, wys: g.wys || 0, wy: g.wys || 0, G: g.G, moje: true, d: 0, dx: kolekcja.dxO(g.G), dy: kolekcja.dy(g.G), str: -1 }, P = pieszo; this.vA = g.v; P.zapis = { dl: g.dl, sz: g.sz, wysC: g.wysC, kamera: gra.kamera, manual: false, trasa: gra.trasa }; P.wylaczSwiatla(g.G.userData); const [x, z] = P.punkt(-1, .36 - A.sz / 2, -.2); this.vx = Math.cos(g.kv) * g.v * .45; this.vz = Math.sin(g.kv) * g.v * .45;
    Object.assign(g, { pieszo: true, duch: false, dl: PIESZO.dl, sz: PIESZO.sz, v: 0, kier: 0, awar: false, wysC: 1.75, om: 0, poslizg: 0, gaz: 0, ham: 0, uszkA: g.uszk, zm: 1, x, z, kv: g.k }); g.G.scale.set(1, 1, 1); ustawKamere('za'); g.G.visible = true; P.ky = A.k; P.kp = .32; P.od = 5.4; P.mysz = 9; P.h = P.vy = 0; P.gY = undefined; P.zacznij('spada'); P.P.stroj(P.ubior(g.G)).catch(() => {}); P.P.G.visible = true; pozaP.jest = false; P.dodajAuto(); P.napis(); this.y = .5; this.vy = 21; this.t = 0; this.o = 0; this.buda().visible = false;
    dzwiek.huk(.35, .3); dzwiek.rakieta(1); gra.wstrzas = Math.max(gra.wstrzas || 0, .6); for (let i = 0; i < 40; i++) { const a = Math.random() * TAU; czastka(x + rozrzut(.4), (g.wys || 0) + 1.4, z + rozrzut(.4), Math.cos(a) * losuj(1, 5), losuj(-.5, 5), Math.sin(a) * losuj(1, 5), losuj(.6, 1.4), .4, 2.4, K_DYM, .5, -.1, 2); } dzialo.blask(x, (g.wys || 0) + 1.3, z, 4, 6); ui.komunikat(['Katapulta!', ui.dotyk() ? 'Przyciskami kierujesz spadochronem.' : 'WSAD: kierujesz spadochronem.'], 'ok', 3600);
  },
  /* czasza z klinów w barwach brytyjskiej flagi i linki do ramion */
  buda() {
    if (this.T) return this.T; const T = this.T = new THREE.Group(), n = 28, m = 9, R = 2.7, p = [], u = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * TAU, f = j / m, b = f * 1.28, fa = 1 + .05 * Math.cos(a * 14) * f, r = Math.sin(b) * R * fa; p.push(Math.cos(a) * r, Math.cos(b) * R * .72 - .05 * Math.abs(Math.sin(a * 7)) * f, Math.sin(a) * r); u.push(.5 + Math.sin(a) * f * .5, .5 + Math.cos(a) * f * .5); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(I); g.computeVertexNormals(); const c = plotno(512, 512), k = c.getContext('2d'), kr = (w, kol, l) => { k.strokeStyle = kol; k.lineWidth = w; k.beginPath(); for (const [a, b, d, e] of l) { k.moveTo(a, b); k.lineTo(d, e); } k.stroke(); }; k.fillStyle = '#1d3a7a'; k.fillRect(0, 0, 512, 512); const X = [[0, 0, 512, 512], [512, 0, 0, 512]], K = [[256, 0, 256, 512], [0, 256, 512, 256]]; kr(92, '#f2f2ee', X); kr(34, '#c22431', X); kr(150, '#f2f2ee', K); kr(88, '#c22431', K);
    const cz = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tekstura(c, true), side: THREE.DoubleSide, roughness: .85, metalness: 0 })); cz.castShadow = true; cz.frustumCulled = false; cz.position.y = 3.35; this.cz = cz; const L = [], y1 = 3.35 + Math.cos(1.28) * R * .72; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = Math.sin(1.28) * R; L.push(Math.cos(a) * r, y1, Math.sin(a) * r, .02, .15, Math.sign(Math.sin(a) || 1) * .19); } const li = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(L, 3)), new THREE.LineBasicMaterial({ color: 0xe8e6df })); li.frustumCulled = false; T.add(cz, li); T.visible = false; scena.add(T); return T;
  },
  /* auto bez kierowcy hamuje samo */
  autoSamo(dt) { const A = pieszo.A; if (!A || Math.abs(this.vA) < .05) return; this.vA -= Math.sign(this.vA) * Math.min(Math.abs(this.vA), 11 * dt); const x = A.x + Math.cos(A.k) * this.vA * dt, z = A.z + Math.sin(A.k) * this.vA * dt, d = Math.sign(this.vA) * A.dl / 2, X = x + Math.cos(A.k) * d, Z = z + Math.sin(A.k) * d; if (przeszkodyPrzy(X, Z).some(q => !q.znak && wypchnij(q, X, Z, .8, A.wys)) || ruch.auta.some(q => q.dl && Math.hypot(q.x - X, q.z - Z) < 9 && wProstokacie(q, X, Z, .7))) { this.vA = 0; return; } A.x = x; A.z = z; A.wys = A.wy = heli.teren(x, z)[0]; A.G.position.set(x, A.wys, z); for (const w of A.G.userData.kola) w.k.rotation.z -= this.vA * dt / A.G.userData.t.kolo; },
  krok(dt) {
    const g = gracz, P = pieszo, C = P.chce(); this.t += dt; this.autoSamo(dt); const otw = this.vy < 3 && this.t > .4; if (otw && !this.o) { this.o = .001; this.buda().visible = true; dzwiek.stuk(.35); dzwiek.ton(90, .4, .12, 'triangle'); } if (this.o) this.o = Math.min(1, this.o + dt * 1.8);
    this.vy -= 9.81 * dt; if (this.o) this.vy += (-3.3 - this.vy) * Math.min(1, dt * (1 + 5 * this.o)); this.y += this.vy * dt; const cv = this.o > .5 && C ? 6.5 * C.m : 0; this.vx += ((cv ? Math.cos(C.k) * cv : this.vx * .985) - this.vx) * Math.min(1, dt * 1.8); this.vz += ((cv ? Math.sin(C.k) * cv : this.vz * .985) - this.vz) * Math.min(1, dt * 1.8); if (cv) g.k = g.kv = kat(g.k + kl(kat(C.k - g.k), -2.2 * dt, 2.2 * dt));
    const x0 = g.x, z0 = g.z; g.x += this.vx * dt; g.z += this.vz * dt; const [h, woda] = heli.teren(g.x, g.z), D = heli.dach(g.x, g.z); /* ani na dach, ani do wody: wiatr zawsze znosi na bok */ if (woda && this.y < 9 || heli.poza(g.x, g.z) || D && D.h > h + this.y - .4) { g.x = x0; g.z = z0; this.vx *= -.35; this.vz *= -.35; } if (this.y < 3) for (const q of przeszkodyPrzy(g.x, g.z)) { const e = !q.krzak && Math.abs(q.x) < 5e4 && wypchnij(q, g.x, g.z, .4, h + this.y); if (e) { g.x += e[0]; g.z += e[1]; } }
    if (D && this.y + h - D.h < 5 && this.vy < 0 && !woda) { /* nad dachem zsuwa się w stronę ulicy */ const A = P.A, a = Math.atan2(A.z - g.z, A.x - g.x); this.vx = Math.cos(a) * 6; this.vz = Math.sin(a) * 6; this.vy = Math.max(this.vy, .4); }
    g.v = 0; g.wys = h + Math.max(0, this.y); if (this.y > 0) return; this.y = 0; P.gY = h; P.h = P.vy = 0; P.lad = .22; g.wys = h; P.zacznij('chodzi'); P.od = 3.5; this.skl = 1; dzwiek.krokB(1, .7); dzwiek.stuk(.15); this.wyl = (this.wyl || 0) + 1; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; czastka(g.x + Math.cos(a) * .3, h + .1, g.z + Math.sin(a) * .3, Math.cos(a) * 1.8, losuj(.2, .7), Math.sin(a) * 1.8, losuj(.4, .8), .15, .7, K_KURZ, .3, 0, 2.4); }
  },
  /* ręce trzymają linki, nogi się kołyszą */
  poza(P) {
    const g = gracz, t = this.t, o = gladko(0, .7, this.o), K = P.K; P.nagranie('stoi', gra.czas / P.W.ruch.stoi.T, 1, true); P.uloz(); const kol = Math.sin(t * 1.7) * .16 * o; P.G.rotation.x = Math.sin(t * 1.25) * .09 * o; P.G.rotation.z = -.1 * o + Math.sin(t * .9) * .05 * o; for (const s of 'LR') { const z = s === 'L' ? 1 : -1; K['upperleg01.' + s].rotateZ(.32 + kol * z); K['lowerleg01.' + s].rotateZ(-.55 - kol * z * .6); K['foot.' + s].rotateZ(-.35); } P.G.updateMatrixWorld(true);
    for (const s of 'LR') { const z = s === 'L' ? -1 : 1, c = _cz.set(lerp(.32, .13, o), lerp(1.25, 1.98, o), z * lerp(.3, .24, o)).applyMatrix4(P.G.matrixWorld).clone(), ku = _ck.set(-.2, -.3, z).applyQuaternion(P.G.quaternion).clone(); P.siegnij(s, false, c, ku, 1); P.dlon(s, .8); }
  },
  klatka(dt) {
    const T = this.T; if (!T || !T.visible) return; const g = gracz; if (pieszo.stan === 'spada') { const o = this.o; T.position.set(g.x, (g.wys || 0) + 1.25, g.z); T.rotation.set(Math.sin(this.t * 1.25) * .07, -g.k, Math.sin(this.t * .9) * .05, 'YXZ'); const s = lerp(.12, 1, 1 - (1 - o) ** 3), w = 1 + .07 * Math.sin(this.t * 5) * (1 - o * .6); T.scale.set(s * w, lerp(.5, 1, o), s * w); return; }
    /* po lądowaniu czasza opada za plecy i znika */
    this.skl = Math.max(0, (this.skl || 0) - (dt || 0) * .7); const f = 1 - this.skl; T.scale.set(1 + f * .25, Math.max(.03, 1 - f * 1.05), 1 + f * .25); T.position.x -= Math.cos(g.k) * (dt || 0) * 1.6; T.position.z -= Math.sin(g.k) * (dt || 0) * 1.6; T.position.y = (g.wys || 0) + 1.25 * this.skl; if (!this.skl) T.visible = false;
  },
  schowaj() { if (this.T) this.T.visible = false; }
};

/* ---------- dźwięki ---------- */
Object.assign(dzwiek, {
  /* krótki pisk opon cudzego auta */
  pisnij(s) { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; b.loop = true; f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(1050, t + 1); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.5 * s, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t, Math.random()); b.stop(t + 1.15); },
  /* własna, krótka melodia taneczna: stopa, talerz, bas i akordy */
  disco(T) {
    if (!this.ctx) return; const C = this.ctx, t0 = C.currentTime + .05, q = 60 / BPM_DISCO, G = C.createGain(); G.gain.setValueAtTime(.001, t0); G.gain.linearRampToValueAtTime(.9, t0 + .1); G.gain.setValueAtTime(.9, t0 + T - .9); G.gain.linearRampToValueAtTime(.001, t0 + T); G.connect(this.wy);
    const nuta = (typ, f, t, d, gl) => { const o = C.createOscillator(), g = C.createGain(); o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(gl, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(G); o.start(t); o.stop(t + d + .02); return o; }, sz = (t, d, gl, f0) => { const b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; f.type = 'highpass'; f.frequency.value = f0; g.gain.setValueAtTime(gl, t); g.gain.exponentialRampToValueAtTime(.001, t + d); b.connect(f); f.connect(g); g.connect(G); b.start(t, Math.random() * 1.5, d + .02); };
    const akordy = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]], n = Math.floor(T / q); for (let i = 0; i < n; i++) { const t = t0 + i * q, A = akordy[Math.floor(i / 4) % 4]; const o = nuta('sine', 130, t, .22, .5); o.frequency.exponentialRampToValueAtTime(42, t + .16); sz(t + q / 2, .06, .16, 6500); if (i % 2) sz(t, .13, .22, 1700); for (const [d, m] of [[0, .5], [.5, 1], [.75, .5]]) nuta('sawtooth', A[0] * m, t + d * q, q * .32, .11); if (i % 4 !== 3) for (const f of A) nuta('square', f * 2, t + q * .5, .13, .028); if (i % 4 === 3) [1, 1.5, 2, 1.5].forEach((m, j) => nuta('triangle', A[2] * 2 * m, t + j * q / 4, .12, .07)); }
  },
  /* przelot tunelem: szum, który narasta, i przelatujące obok lampy */
  tunel(T) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime, b = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), o = C.createOscillator(), og = C.createGain(); b.buffer = this.szum; b.loop = true; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3200, t + T); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.7, t + T * .8); g.gain.exponentialRampToValueAtTime(.001, t + T + .5); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t); b.stop(t + T + .6); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.exponentialRampToValueAtTime(190, t + T); og.gain.setValueAtTime(.05, t); og.gain.linearRampToValueAtTime(.09, t + T * .8); og.gain.exponentialRampToValueAtTime(.001, t + T + .3); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; o.connect(lp); lp.connect(og); og.connect(this.wy); o.start(t); o.stop(t + T + .4);
  },
  /* strzał z pistoletu: ostry trzask, krótki huk i odbicie od domów */
  strzal() { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, war = (typ, f0, f1, gl, dl, op) => { const b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; b.loop = true; f.type = typ; f.frequency.setValueAtTime(f0, t + op); f.frequency.exponentialRampToValueAtTime(f1, t + op + dl); g.gain.setValueAtTime(.0001, t); g.gain.setValueAtTime(gl, t + op); g.gain.exponentialRampToValueAtTime(.001, t + op + dl); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t + op, Math.random()); b.stop(t + op + dl + .03); }; war('highpass', 1800, 900, .75, .05, 0); war('lowpass', 1900, 160, 1.3, .17, 0); war('lowpass', 700, 200, .22, .5, .11); const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(52, t + .1); g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(this.wy); o.start(t); o.stop(t + .2); }
});

/* taniec przechodniów: trzy różne układy, wszystkie w rytm muzyki */
GESTY.tanczy = (t, o) => {
  const b = ruch.t * BPM_DISCO / 60 * Math.PI, w = Math.floor((o ? o.t0 : 0) * 7) % 3, s = Math.sin(b), c = Math.cos(b), h = Math.abs(s), q = { 0: .1 * s, 1: .16 * c, 3: -.09 * s, 6: .05 * s, 7: -.2 * c, 13: .22 * c, 14: .09 * h - .04, 25: .16 + .3 * Math.max(0, s), 28: .28 + .62 * Math.max(0, s), 29: .1 + .28 * Math.max(0, s), 31: .16 + .3 * Math.max(0, -s), 34: .28 + .62 * Math.max(0, -s), 35: .1 + .28 * Math.max(0, -s) };
  return Object.assign(q, w === 0 ? { 15: 2.5 + .25 * s, 16: .35 + .2 * c, 18: .5 + .3 * h, 20: 2.5 - .25 * s, 21: .35 - .2 * c, 23: .5 + .3 * h } : w === 1 ? { 15: .35 + .3 * c, 16: .25, 18: 1.5, 20: 1.35 + 1.25 * Math.sin(b / 2), 21: .5 + .25 * Math.sin(b / 2), 22: -.3, 23: .25 } : { 15: .75 + .45 * s, 16: .55, 17: .4, 18: 1.7, 20: .75 - .45 * s, 21: .55, 22: .4, 23: 1.7 });
};
