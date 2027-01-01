/* ============================================================
   PISTOLET JOHNNY'EGO ENGLISHA — ma go po wyjściu ze swojego auta.
   Wyjmuje go spod marynarki i trzyma w dłoni, a gdy stoi, unosi go
   przy ramieniu jak na plakacie. P: celuje w najbliższą osobę,
   celownik jedzie za nią, a gracz dalej może chodzić. Drugie P:
   strzał. Trafiony przewraca się i po chwili wstaje, bez krwi.
   ============================================================ */
'use strict';
const PIST_ZAS = 70, _pq1 = new THREE.Quaternion(), _pq2x = new THREE.Quaternion(), _pq3 = new THREE.Quaternion(), _pmx = new THREE.Matrix4(), _pv1 = new THREE.Vector3(), _pv2 = new THREE.Vector3(), _pv3 = new THREE.Vector3(), _pv4 = new THREE.Vector3();

const pistolet = {
  G: null, cel: null, a: 0, o: 0, id: 0, tw: 0, zn: 1, odr: 0, po: 0, stoi: 0, strzaly: 0, trafieni: 0, mowil: false,
  jest() { return !!gracz && !!gracz.pieszo && !!gracz.johnny && !pieszo.hul && pieszo.stan === 'chodzi' && gra.stan === 'jazda'; },
  celuje() { return !!this.cel && this.jest(); },

  /* ---------- model: srebrny zamek, ciemny szkielet ---------- */
  zbuduj() {
    if (this.G) return this.G; const M = new Partia(), F = new Partia(), sr = 0xcfd3d7, cm = 0x202225, ks = l => { const s = new THREE.Shape(); l.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }, wyc = (l, d, b) => new THREE.ExtrudeGeometry(ks(l), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, steps: 1, curveSegments: 6 }).translate(0, 0, b), pud = (P, x, y, z, w, h, d, k, r) => P.siatka(new THREE.BoxGeometry(w, h, d), mac(x, y, z, ...(r || [])), k), osX = (x, y, z) => mac(x, y, z, 0, 0, -Math.PI / 2);
    /* zamek: ścięte krawędzie, nacięcia z tyłu, okienko łusek, przyrządy celownicze, lufa */
    M.siatka(wyc([[-.0128, .0405], [.0128, .0405], [.0128, .0605], [.0092, .0685], [-.0092, .0685], [-.0128, .0605]], .186, .0012), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-.045, 0, 0), sr); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) pud(M, -.038 + i * .0044, .0515, s * .0128, .0015, .0165, .0006, 0x55595e); pud(M, .060, .0660, .0052, .030, .0055, .0090, 0x3b3f44); pud(M, .060, .0615, .0126, .030, .0060, .0008, 0x3b3f44); pud(M, .132, .0705, 0, .0055, .0042, .0034, 0x17181a); pud(M, -.037, .0708, 0, .0065, .0046, .0185, 0x17181a); pud(M, -.0335, .0712, 0, .0012, .0032, .0042, 0xe9ece8);
    M.siatka(new THREE.CylinderGeometry(.0072, .0072, .006, 24), osX(.1405, .0590, 0), 0x9a9ea3); M.siatka(new THREE.CylinderGeometry(.0047, .0047, .0064, 20), osX(.1406, .0590, 0), 0x050505); M.siatka(new THREE.CylinderGeometry(.0036, .0036, .004, 16), osX(.1405, .0462, 0), 0x2a2c2f);
    /* szkielet z pochyłym chwytem, kabłąk, spust, magazynek */
    F.siatka(wyc([[.128, .0405], [.128, .0275], [.121, .0235], [.060, .0225], [.012, .0205], [.0065, .004], [-.013, -.0655], [-.0515, -.0585], [-.0335, -.0015], [-.0350, .0150], [-.0500, .0275], [-.0475, .0405]], .0246, .0028), new THREE.Matrix4().makeTranslation(0, 0, -.0123), cm); for (const s of [-1, 1]) { F.siatka(new THREE.ShapeGeometry(ks([[.0015, .000], [-.0145, -.0560], [-.0455, -.0510], [-.0300, -.0020]])).applyMatrix4(s > 0 ? JEDN : new THREE.Matrix4().makeScale(1, 1, -1)), mac(0, 0, s * .01245), 0x17191b); for (let i = 0; i < 8; i++) pud(F, -.0165 - i * .0021, -.006 - i * .0063, s * .0126, .0270, .0016, .0007, 0x2d3033, [0, 0, .16]); pud(F, .005, .0335, s * .0126, .012, .004, .0012, 0x33363a); }
    { const T = new THREE.CatmullRomCurve3([[.062, .0225], [.0625, .008], [.056, -.0055], [.040, -.0085], [.020, -.0075], [.0035, -.0030]].map(q => new THREE.Vector3(q[0], q[1], 0))); F.siatka(new THREE.TubeGeometry(T, 28, .0036, 8), mac(0, 0, 0), cm); } pud(F, .0285, .0095, 0, .0045, .0215, .0062, 0x0e0f10, [0, 0, .20]); F.siatka(wyc([[-.0100, -.0640], [-.0125, -.0730], [-.0560, -.0660], [-.0530, -.0570]], .0268, .0022), new THREE.Matrix4().makeTranslation(0, 0, -.0134), 0x17191b); for (let i = 0; i < 3; i++) pud(F, .092 + i * .011, .0232, 0, .006, .0024, .0180, 0x131415);
    const env = MATP.lakier.envMap, G = this.G = new THREE.Group(), m1 = this.mZ = new THREE.Mesh(M.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .82, roughness: .3, envMap: env, envMapIntensity: 1.05 })), m2 = new THREE.Mesh(F.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .1, roughness: .62, envMap: env, envMapIntensity: .6 })); for (const m of [m1, m2]) { m.castShadow = true; m.frustumCulled = false; G.add(m); } G.visible = false; return G;
  },
  /* jak pistolet leży w prawej dłoni: osie w układzie kości nadgarstka (z ułożenia palców w pozie spoczynkowej) */
  dopnij(P) {
    this.zbuduj(); if (this.P === P) return; this.P = P; const W = P.W, p = n => { const k = W.D.kosci[W.nr[n]]; return new THREE.Vector3(k[2], k[3], k[4]); }, w = p('wrist.R'), h = p('finger3-1.R').sub(w).normalize(), U = p('finger2-1.R').sub(p('finger5-1.R')); U.addScaledVector(h, -U.dot(h)).normalize(); const S = h.clone().cross(U).normalize(), ob = new THREE.Quaternion().setFromAxisAngle(S, .16), B = h.clone().applyQuaternion(ob), V = U.clone().applyQuaternion(ob);
    this.Ql = new THREE.Quaternion().setFromRotationMatrix(_pmx.makeBasis(B, V, S)); this.G.quaternion.copy(this.Ql); this.G.position.copy(h).multiplyScalar(.086).addScaledVector(S, -.030).addScaledVector(U, .004).addScaledVector(B, .022).addScaledVector(V, .022); P.K['wrist.R'].add(this.G);
  },
  /* palce: trzy obejmują chwyt, wskazujący leży przy spuście, kciuk wzdłuż szkieletu */
  palce(P, sp) { for (const f of P.F.R) { const a = f.i === 1 ? [.25, .35, .30][f.j - 1] : f.i === 2 ? [lerp(.22, .50, sp), lerp(.45, .95, sp), lerp(.22, .55, sp)][f.j - 1] : [1.02, 1.42, .80][f.j - 1]; f.b.quaternion.setFromAxisAngle(f.o, a); if (f.bok && f.j === 1) f.b.quaternion.premultiply(_pq1.setFromAxisAngle(f.n, f.bok * -.05)); } },
  /* dłoń z pistoletem w miejscu cel (świat), lufa w stronę B, celowniki w stronę U */
  reka(P, cel, B, U, ku, w) {
    if (w < .004) return; P.siegnij('R', false, cel, ku, w); const b = P.K['wrist.R']; b.parent.updateMatrixWorld(true); _pv1.copy(B).normalize(); _pv2.copy(U).addScaledVector(_pv1, -U.dot(_pv1)).normalize(); _pv3.crossVectors(_pv1, _pv2); _pq1.setFromRotationMatrix(_pmx.makeBasis(_pv1, _pv2, _pv3)).multiply(_pq2x.copy(this.Ql).invert()); b.parent.getWorldQuaternion(_pq3); _pq1.premultiply(_pq3.invert()); b.quaternion.slerp(_pq1, w); b.updateMatrixWorld(true);
  },

  /* ---------- cel ---------- */
  srodek(p) { const u = p.upadek && p.upadek.C, y = terenPod(p.x, p.z); return { x: p.x, z: p.z, y: u ? y + .3 : y + 1.22 * (p.sk || 1) }; },
  /* czy po drodze nie stoi dom */
  widac(p) { const g = gracz, d = Math.hypot(p.x - g.x, p.z - g.z), n = Math.ceil(d / 1.5); for (let i = 1; i < n; i++) if (heli.dach(g.x + (p.x - g.x) * i / n, g.z + (p.z - g.z) * i / n)) return false; return true; },
  najblizszy() { const g = gracz, L = ruch.piesi.filter(p => p.jest && !p.upadek && p.x !== undefined).map(p => [Math.hypot(p.x - g.x, p.z - g.z), p]).filter(q => q[0] < PIST_ZAS).sort((a, b) => a[0] - b[0]); const q = L.find(q => this.widac(q[1])); return q ? q[1] : null; },
  /* klawisz P */
  klik() {
    if (!this.jest()) return false; if (moceR.stoi()) return true; if (!pieszo.P || this.o < .5) return true; if (this.po > 0) return true; if (this.cel) { if (this.a > .8) this.strzel(); else this.zaraz = true; return true; }
    const T = this.najblizszy(); if (!T) { ui.komunikat(['Nikogo tu nie ma', 'Podejdź tam, gdzie są ludzie.'], 'zle', 2400); return true; } this.cel = T; this.tC = 0; this.zaraz = false; dzwiek.ton(760, .045, .05, 'square'); setTimeout(() => dzwiek.ton(980, .05, .05, 'square'), 80); if (!this.mowil) { this.mowil = true; ui.komunikat(['Celujesz w najbliższą osobę', ui.dotyk() ? 'Dotknij jeszcze raz, żeby strzelić. Możesz przy tym chodzić.' : 'Naciśnij P jeszcze raz, żeby strzelić. Możesz przy tym chodzić.'], '', 4200); } return true;
  },
  lufa(v) { return v.set(.146, .059, 0).applyMatrix4(this.G.matrixWorld); },
  strzel() {
    const p = this.cel, g = gracz, T = this.srodek(p), L = this.lufa(_pv4), dx = T.x - g.x, dz = T.z - g.z, d = Math.hypot(dx, dz) || 1; this.zaraz = false; this.odr = 1; this.po = 1.15; this.strzaly++; dzwiek.strzal(); gra.wstrzas = Math.max(gra.wstrzas || 0, .12); dzialo.blask(L.x, L.y, L.z, .55, 13); this.smuga(L, T); for (let i = 0; i < 7; i++) czastka(L.x + dx / d * .04 * i, L.y, L.z + dz / d * .04 * i, dx / d * losuj(.4, 2.2) + rozrzut(.3), losuj(.1, .5), dz / d * losuj(.4, 2.2) + rozrzut(.3), losuj(.35, .8), .03, .22, K_DYM, .35, -.12, 2.6);
    /* mosiężna łuska wyskakuje w prawo */ czastka(L.x - dx / d * .1, L.y + .02, L.z - dz / d * .1, -dz / d * 1.7 + rozrzut(.3), losuj(1.5, 2.2), dx / d * 1.7 + rozrzut(.3), .9, .014, .012, K_ZLOTY, 1, 9.81, .1, terenPod(g.x, g.z) + .02);
    if (p.jest && !p.upadek) { this.trafieni++; powalPieszego(p, dx / d * 3.3, dz / d * 3.3); if (p.upadek) p.upadek.lez = losuj(4.5, 6.5); for (let i = 0; i < 6; i++) czastka(T.x, T.y, T.z, dx / d * losuj(-.6, 1.2) + rozrzut(.7), losuj(.1, .9), dz / d * losuj(-.6, 1.2) + rozrzut(.7), losuj(.3, .6), .05, .26, K_KURZ, .4, .2, 2.4); }
    /* kto stoi blisko, ucieka, a dalsi patrzą i dzwonią po pomoc */ gapie(T.x, T.z, p); for (const q of ruch.piesi) { if (!q.jest || q.upadek || q.x === undefined || q === p || q.stan === 'stoi') continue; const ax = q.x - g.x, az = q.z - g.z, l = Math.hypot(ax, az) || 1; if (l < 24) q.rea = { typ: 'unik', t: losuj(2, 3.6), zn: 1, s: -ax / l, c: az / l, zw: losuj(.1, .45) }; }
  },
  /* świetlny ślad pocisku */
  smuga(A, B) {
    if (!this.S) { this.S = new THREE.Mesh(new THREE.CylinderGeometry(.012, .004, 1, 6, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, .55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); this.S.frustumCulled = false; scena.add(this.S); } const S = this.S; S.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); S.lookAt(B.x, B.y, B.z); S.scale.set(1, 1, Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z)); S.visible = true; this.tS = .07;
  },

  /* ---------- chodzenie z wycelowanym pistoletem: przodem do celu, w bok i tyłem ---------- */
  ruch(dt) {
    const g = gracz, P = pieszo, C = P.chce(), T = this.cel, kT = Math.atan2(T.z - g.z, T.x - g.x); if (P.mysz > .7) { P.ky = kat(P.ky + kat(kT - P.ky) * Math.min(1, dt * 4.5)); P.kp = lerp(P.kp, .13, Math.min(1, dt * 2)); } let kb = kT; if (C) { let r = kat(C.k - kT); this.zn = Math.abs(r) > (this.zn < 0 ? 1.5 : 1.8) ? -1 : 1; if (this.zn < 0) r = kat(r + Math.PI); kb = kT + kl(r, -1.15, 1.15); const v = g.v < .3 ? 1 : Math.min(1, dt * 12); g.kv = kat(g.kv + kat(C.k - g.kv) * v); } else if (g.v < .1) this.zn = 1;
    g.k = kat(g.k + kl(kat(kb - g.k) * 9, -8, 8) * dt); const vd = C ? (P.szybki() ? 3.4 : 1.75) * C.m * (this.zn < 0 ? .72 : 1) : 0; P.om = 0; if (P.h > .02) return; g.v += kl(vd - g.v, -11 * dt, 9 * dt); if (g.v < .02 && !C) g.v = 0; g.x += Math.cos(g.kv) * g.v * dt; g.z += Math.sin(g.kv) * g.v * dt; P.trzymaS = klaw.recz;
  },
  krok(dt) {
    const j = this.jest(), g = gracz; if (this.cel && (!j || !this.cel.jest || this.cel.upadek && !(this.po > 0) || Math.hypot(this.cel.x - g.x, this.cel.z - g.z) > PIST_ZAS + 14)) { /* wybrana osoba odeszła albo się przewróciła: celownik przechodzi na następną najbliższą */ this.cel = j && !(this.po > 0) ? this.najblizszy() : null; } this.tC = (this.tC || 0) + dt; if (this.po > 0) { this.po -= dt; if (this.po <= 0) { this.po = 0; this.cel = null; } } if (this.zaraz && this.cel && this.a > .8) this.strzel(); this.o = kl(this.o + (j ? dt / .95 : -dt / .4), 0, 1); this.a = kl(this.a + (this.cel ? dt / .3 : -dt / .4), 0, 1); this.odr = Math.max(0, this.odr - dt * 4.2); if (!this.cel) this.zn = 1; if (!j && !this.o && this.G) this.G.visible = false; const V = Math.abs(g.v); this.stoi = V < .15 && j && !this.cel ? this.stoi + dt : 0; this.id = kl(this.id + (this.stoi > .7 ? dt * 2 : -dt * 4.5), 0, 1);
  },

  /* ---------- poza ---------- */
  poza(P, dt) {
    const g = gracz, G = this.zbuduj(); this.tw = 0; if (!g.johnny || !this.o || !g.pieszo) { G.visible = false; return; } this.dopnij(P); const o = this.o, a = gladko(0, 1, this.a), id = gladko(0, 1, this.id) * (1 - a), sr = gladko(0, .34, o) * (1 - gladko(.62, 1, o)), K = P.K; G.visible = o > .36; this.palce(P, this.cel ? kl(this.a * .55 + this.odr, 0, 1) : 0); const lok = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(P.G.matrixWorld), kier = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(P.G.quaternion);
    /* stoi: pistolet przy ramieniu, lufa w górę, łokieć zgięty */
    if (id > .004) { P.G.updateMatrixWorld(true); const od = Math.sin(gra.czas * 1.5) * .004; this.reka(P, lok(.205, 1.315 + od, .155), kier(.16, 1, -.10), kier(-1, .16, -.28), kier(-.25, -1, .55), id); }
    if (a > .004 && this.cel) { this.ost = this.srodek(this.cel); this.ost.y += WYS.wl ? WYS.d(this.ost.x, this.ost.z) - WYS.d(g.x, g.z) : 0; }
    if (a > .004 && this.ost) {
      /* tułów obraca się za celem, a ręka prostuje się na wysokości oczu */
      const T = this.ost, kT = Math.atan2(T.z - g.z, T.x - g.x), tw = this.tw = kl(kat(kT - g.k), -1.25, 1.25) * a; for (const [n, w] of [['spine03', .3], ['spine02', .35], ['spine01', .35]]) { P.G.updateMatrixWorld(true); P.dokrec(K[n], _pq3.setFromAxisAngle(OS_Y, -tw * w).clone()); } P.G.updateMatrixWorld(true); const R = new THREE.Vector3().setFromMatrixPosition(K['upperarm01.R'].matrixWorld), D = new THREE.Vector3(T.x, T.y, T.z).sub(R).normalize(), bok = new THREE.Vector3(-Math.sin(kT), 0, Math.cos(kT)), r = Math.sin(kl(this.odr, 0, 1) * Math.PI * .5) * (this.odr > .8 ? (1 - this.odr) * 5 : 1), oczy = gra.kamera === 'kabina', cel = R.clone().addScaledVector(D, .485 - .07 * r).addScaledVector(bok, oczy ? -.08 : .035); cel.y += (oczy ? .145 : .07) + .035 * r; const c2 = new THREE.Vector3(T.x, T.y, T.z).sub(cel).normalize(); c2.y += .42 * r; this.reka(P, cel, c2, OS_Y, new THREE.Vector3(-D.x * .1, -1, -D.z * .1).addScaledVector(bok, .55), a);
    }
    /* wyjmuje go spod marynarki i tam chowa */
    if (sr > .004) { P.G.updateMatrixWorld(true); this.reka(P, lok(.175, 1.245, .015), kier(.25, -.45, -1), kier(.5, 1, 0), kier(-.1, -.6, 1), sr); }
    this.mZ.position.x = -.028 * gladko(.72, 1, this.odr);
  },
  /* celownik nad celem: zwęża się, gdy ręka jest gotowa */
  klatka(dt) {
    const j = this.jest(), H = ui.$('hud'); if (this.hudJ !== j) { this.hudJ = j; H.classList.toggle('zpistoletem', j); } if (j && ui.dotyk()) { const b = ui.$('d-pist'), t = this.cel ? 'Strzelaj' : 'Celuj'; if (b.textContent !== t) b.textContent = t; } if (this.S && this.S.visible) { this.tS -= dt; if (this.tS <= 0) this.S.visible = false; else this.S.material.opacity = this.tS / .07; }
    const C = this.C || (gracz && gracz.johnny ? this.C = bean.sprajt().clone() : null); if (!C) return; if (C.material === bean.C.material) { C.material = bean.C.material.clone(); scena.add(C); } const wi = this.celuje() && !this.cel.upadek; C.visible = wi; if (!wi) return; const T = this.srodek(this.cel), d = Math.hypot(T.x - kamera.position.x, T.z - kamera.position.z), s = (.042 * d + .22) * (kamera.fov / 55) * (2.1 - 1.1 * gladko(0, .32, this.tC)); C.position.set(T.x, T.y, T.z); C.scale.set(s, s, 1); C.material.rotation = (1 - gladko(0, .32, this.tC)) * 1.6; C.material.color.set(this.a > .8 ? 0xff3626 : 0xffffff); C.material.opacity = .95;
  },
  czysc() { this.cel = null; this.a = this.o = this.id = this.odr = this.po = this.tw = 0; this.zn = 1; this.ost = null; if (this.G) this.G.visible = false; if (this.C) this.C.visible = false; if (this.S) this.S.visible = false; }
};
document.getElementById('d-pist').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pistolet.klik(); });
