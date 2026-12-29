/* ============================================================
   ŁÓDŹ — jazda po mieście: doczytywanie mapy wokół auta, auta,
   tramwaje, piesi, światła, ocena jazdy i nawigacja po ulicach.
   ============================================================ */
'use strict';
const L_MIEJSCA = [
  { id: 'piotrkowska', nazwa: 'Centrum: Piłsudskiego i Piotrkowska', o: 'Szeroka aleja, tramwaje i kamienice', x: 175, z: 10, ul: 'Aleja Marszałka Józefa Piłsudskiego' },
  { id: 'narutowicza', nazwa: 'Narutowicza', o: 'Między Piotrkowską a Kopcińskiego', x: 900, z: -1250, ul: 'Prezydenta Gabriela Narutowicza' },
  { id: 'kosciuszki', nazwa: 'Kościuszki i Struga', o: 'Równolegle do Piotrkowskiej', x: -60, z: -700, ul: 'Aleja Tadeusza Kościuszki' },
  { id: 'kopcinskiego', nazwa: 'Kopcińskiego', o: 'Szybka arteria na wschodzie centrum', x: 2000, z: -900, ul: 'Doktora Stefana Kopcińskiego' },
  { id: 'kilinskiego', nazwa: 'Kilińskiego', o: 'Długa ulica z tramwajem', x: 700, z: 600, ul: 'Jana Kilińskiego' },
  { id: 'doly', nazwa: 'Doły: Palki i Sporna', o: 'Palki, Pankiewicza i Sporna', x: 2150, z: -2700, ul: 'Sporna' },
  { id: 'janowwidzew', nazwa: 'Osiedle Janów', o: 'Bloki i szeregowce w Widzewie, przy Olechowie', x: 7547, z: 1234 },
  { id: 'retkinia', nazwa: 'Retkinia', o: 'Retkińska, Maratońska, Kusocińskiego', x: -3100, z: 1100, ul: 'Retkińska' },
  { id: 'wieniawskiego', nazwa: 'Wieniawskiego', o: 'Ulica Henryka Wieniawskiego', ul: 'Henryka Wieniawskiego' },
  { id: 'nowosolna', nazwa: 'Nowosolna: rynek', o: 'Gwiazda z ośmiu ulic', x: 9080, z: -4560, ul: 'Rynek Nowosolna' },
  { id: 'byszewska', nazwa: 'Byszewska i Grabińska', o: 'Z Nowosolnej w stronę Byszew', ul: 'Byszewska' },
  { id: 'kalonka', nazwa: 'Kalonka', o: 'Osiedle i ulice obok Janowa', x: 7700, z: -7620 },
  { id: 'janow2f', nazwa: 'Janów 2F', o: 'Droga dojazdowa do domów od 2D do 2T', x: 10240, z: -6558, tam: { x: 10301.2, z: -6740.4, k: -.989 } },
  { id: 'janow', nazwa: 'Janów: ulica Główna', o: 'Wieś przy wjeździe do domów 2A–2T, odtworzona ze zdjęć', x: 10186, z: -6573, ul: 'Główna' },
  { id: 'nieszawska', nazwa: 'Nieszawska 20/26', o: 'Business Software Consulting, liceum i boisko', x: 2621.7, z: 1009.1, ul: 'Nieszawska' },
  { id: 'word', nazwa: 'WORD: Nowy Józefów', o: 'Ośrodek egzaminacyjny z placem manewrowym', x: -6596, z: 2687, tam: { x: -6596.1, z: 2687.3, k: -1.812 } },
  { id: 'byszewy', nazwa: 'Byszewy', o: 'Kręte drogi Wzniesień Łódzkich', x: 11900, z: -7600 }
];
const _Lm = new THREE.Matrix4(), _Lm2 = new THREE.Matrix4();
const lodz = {
  swiat: true, id: 'lodz', kom: new Map(), P: null, teren: 'jezdnia', trasa: null, celP: null, R: 620,
  /* ---------- wczytywanie ---------- */
  /* kolory pól i łąk: mały obrazek z satelity, wczytany raz; bez niego ziemia ma zwykłe kolory */
  async barwy() { if (this.barwyT !== undefined) return; this.barwyT = null; try { if (typeof LODZ_BARWY === 'undefined') await wczytajSkrypt('js/lodz/barwy.js'); const B = LODZ_BARWY, i = new Image(); await new Promise((ok, zle) => { i.onload = ok; i.onerror = zle; i.src = B.u; }); const t = new THREE.Texture(i); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true; B.u = ''; BARWY.t.value = this.barwyT = t; this.barwyWl(WYS.wl); } catch (e) { this.barwyT = undefined; } },
  barwyWl(tak) { if (tak && this.barwyT) { const B = LODZ_BARWY; BARWY.p.value.set(B.x0, B.z0, 1 / (B.x1 - B.x0), 1 / (B.z1 - B.z0)); } else BARWY.p.value.set(0, 0, 0, 0); },
  async siec() { if (!LS.gotowa) { if (typeof LODZ_SIEC === 'undefined') await Promise.all([wczytajSkrypt('js/lodz/siec.js'), typeof LODZ_WYS === 'undefined' && wczytajSkrypt('js/lodz/teren.js').catch(() => 0)]); if (typeof LODZ_WYS !== 'undefined') WYS.wczytaj(LODZ_WYS); rozpakujSiec(); } },
  kafel(cx, cz) { return Math.floor(cx / 6) + '_' + Math.floor(cz / 6); },
  dane(cx, cz) { const k = this.kafel(cx, cz); if (!LS.kafle.has(k)) return null; const d = LODZ_KAFLE[k]; if (!d) { wczytajSkrypt('js/lodz/k' + k + '.js').catch(() => { this.brak = performance.now(); }); return undefined; } return d[((cz % 6) + 6) % 6 * 6 + ((cx % 6) + 6) % 6] || null; },
  zasieg() { return zapis.ust.jakosc === 'niska' || scena.fog.far < 450 ? (pogoda.rodzaj === 'mgla' ? 330 : 430) : 620; },
  potrzebne(x, z) { const R = this.zasieg(), l = []; for (let a = Math.floor((x - R) / LK); a <= Math.floor((x + R) / LK); a++) for (let b = Math.floor((z - R) / LK); b <= Math.floor((z + R) / LK); b++) { const dx = Math.max(0, a * LK - x, x - (a + 1) * LK), dz = Math.max(0, b * LK - z, z - (b + 1) * LK), d = Math.hypot(dx, dz); if (d < R) l.push({ a, b, d }); } return l.sort((p, q) => p.d - q.d); },
  /* buduje brakujące komórki, ale najwyżej tyle milisekund na klatkę */
  doczytaj(x, z, ms, zasieg) {
    const t0 = performance.now(); if (!this.lista || Math.hypot(x - this.lx, z - this.lz) > 30 || this.lz === undefined) { this.lista = this.potrzebne(x, z); this.lx = x; this.lz = z; const R = this.zasieg() + 170; for (const [k, C] of this.kom) { const dx = Math.max(0, C.X - x, x - C.X - LK), dz = Math.max(0, C.Z - z, z - C.Z - LK); if (Math.hypot(dx, dz) > R) this.zburz(k, C); } }
    let zost = 0, czeka = 0; for (const q of this.lista) { if (zasieg && q.d > zasieg) break; const k = q.a + '|' + q.b; let C = this.kom.get(k); if (C && C.gotowa) continue; if (performance.now() - t0 > ms) { zost++; continue; } if (!C) { const d = this.dane(q.a, q.b); if (d === undefined) { czeka++; continue; } C = this.nowa(q.a, q.b, d); this.kom.set(k, C); } while (!C.gotowa && performance.now() - t0 < ms) this.kawalek(C); if (!C.gotowa) zost++; }
    this.zostalo = zost + czeka; return this.zostalo;
  },
  nowa(cx, cz, d) {
    const C = { cx, cz, X: cx * LK, Z: cz * LK, d: d || {}, G: new THREE.Group(), klucze: new Set(), partie: new Map(), slupy: [], swiatla: [], parking: [], tab: [], syg: [], zebS: [], mosty: [], sciezki: [], jezd: [], serw: [], chod: [], lasy: [], woda: [], gotowa: false }; C.G.matrixAutoUpdate = false;
    const kr = new Set(); for (let a = -1; a < 3; a++) for (let b = -1; b < 3; b++) for (const e of LS.siatka.get((Math.floor(C.X / 125) + a) * 4096 + Math.floor(C.Z / 125) + b) || []) kr.add(e); C.kr = [...kr]; C.tunel = C.kr.some(e => e.h && e.h.some((h, i) => h < -.2 && (p => p.x > C.X - 12 && p.x < C.X + LK + 12 && p.z > C.Z - 12 && p.z < C.Z + LK + 12)(LSat(e, i / (e.h.length - 1) * e.L)))); C.zaj = (x, z, r) => { const l = L_PRZ.get(Math.floor(x / KP) * 8192 + Math.floor(z / KP)); return !!l && l.some(q => wypchnij(q, x, z, r)); }; C.kroki = this.etapy(C); return C;
  },
  /* jeden krok budowy; wspólna mapa „partie” jest na ten czas pożyczana */
  kawalek(C) { const st = [...partie]; partie.clear(); for (const [k, p] of C.partie) partie.set(k, p); partieRazem.wl = true; let r; try { r = C.kroki.next(); } finally { C.partie = new Map(partie); partie.clear(); for (const [k, p] of st) partie.set(k, p); partieRazem.wl = false; } if (r.done) { C.gotowa = true; C.partie = null; C.kroki = null; C.d = null; C.G.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = false; }); scena.add(C.G); this.zmiana = true; } },
  *etapy(C) {
    yield* LSziemia(C); LSoznakuj(C); yield; LSmosty(C); for (const q of C.mosty) LSprzeszkoda(C, q); yield;
    LSmarki(C); const c = new Czytnik(C.d.B); let n = 0; while (c.jest) { const b = { rd: c.n(), h: c.n() / 4, mas: c.n(), fl: c.n(), kE: LSkolor(c.n()), kD: LSkolor(c.n()) }, ile = c.n(), p = []; for (let i = 0; i < ile; i++) p.push(c.p(c.n(), C.X, C.Z)); b.p = p[0]; b.dz = p.slice(1); LSpostaw(C, b, n + 1); if (++n % 9 === 0) yield; } yield; LSszyldy(C); LSnumery(C); LSsklepy(C); yield;
    LStory(C); yield; LSdrobiazgi(C); C.placyk = LSmiejscePlacu(C); yield; this.sadz(C); LRrysuj(C); LSplacZabaw(C); yield; LSpobocza(C); yield; C.sciezki = LSlinie(C.d.P, C.X, C.Z).map(p => new Lamana(p)).filter(o => o.L > 6); const sc2 = T => { const S = new Path2D(); for (const p of T) for (const o of p) { o.forEach((q, i) => (i ? S.lineTo(q[0], q[1]) : S.moveTo(q[0], q[1]))); S.closePath(); } return S; }; if (C.d.p) C.planCh = sc2(C.chod); if (C.serw.length) C.planSe = sc2(C.serw); /* drogi dojazdowe i parkingi */
    wstawPartie(C.G); druty.zbuduj(C); grupy.zbuduj(C);
  },
  zburz(k, C) { for (const q of C.klucze) { const t = L_PRZ.get(q); if (!t) continue; const n = t.filter(p => p.c !== C); if (n.length) L_PRZ.set(q, n); else L_PRZ.delete(q); } scena.remove(C.G); C.G.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); if (C.szM) { C.szM.map.dispose(); C.szM.dispose(); } C.tab.forEach(LSoddajTablice); for (const w of C.syg) w.gl = null; for (const z of C.zebS) z.gl = null; this.kom.delete(k); this.zmiana = true; },
  /* ---------- drzewa ---------- */
  sadz(C) {
    const L = [], los = _lcg(Math.abs(C.cx * 7919 + C.cz * 10477) % 2147480000 + 13); los(); const c = new Czytnik(C.d.D); let x = 0, z = 0; const dod = (t, X, Z, s, y) => { if (LRpusto(X, Z, 'drzewo') || LSnaPlacu(C, X, Z)) return; const g = t + '|' + (los() < .5 ? 0 : 1), v = .84 + los() * .3; L.push({ g, x: X, z: Z, y: y === undefined ? LG - .05 : y, s, sy: s * (.9 + los() * .26), a: los() * TAU, c: [v * (.93 + los() * .19), v, v * (.88 + los() * .14)] }); if (C.polne.length && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => C.polne.some(p => LSwPolu(p, X + a, Z + b)))) { L.pop(); return; } if (s > .3) LSprzeszkoda(C, { x: X, z: Z, r: (PIEN_R[t] || .28) * s, drzewo: 1 }); };
    while (c.jest) { x += c.z(); z += c.z(); const n = c.n(), igl = n & 1, s = (n >> 1) / 12, r = los(); dod(igl ? (r < .6 ? 'swierk' : 'sosna') : r < .7 ? 'lipa' : 'brzoza', C.X + x / 4, C.Z + z / 4, s); }
    const nis = zapis.ust.jakosc === 'niska', kr = nis ? 13 : 8.6; for (const p of C.lasy) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [a, b] of p[0]) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } for (let a = x0; a < x1; a += kr) for (let b = z0; b < z1; b += kr) { const X = a + (los() - .5) * kr * .9 + kr / 2, Z = b + (los() - .5) * kr * .9 + kr / 2, r = los(), m = Math.sin(X * .011) + Math.cos(Z * .013); if (!LSwPolu(p, X, Z) || !LSwPolu(p, X + 1.4, Z) || !LSwPolu(p, X - 1.4, Z) || !LSwPolu(p, X, Z + 1.4) || !LSwPolu(p, X, Z - 1.4)) continue; dod(m > .3 ? (r < .7 ? 'sosna' : r < .88 ? 'swierk' : 'brzoza') : r < .45 ? 'lipa' : r < .75 ? 'brzoza' : 'sosna', X, Z, .75 + los() * .5); } }
    C.drz = L;
  },
  zrobDrzewa() {
    if (this.D) return; zrobObrazy(); const D = this.D = { g: {} }; for (const t of ['lipa', 'brzoza', 'sosna', 'swierk', 'wierzba', 'robinia', 'tuja', 'krzew', 'sosnaM', 'klonZ', 'brzozaZ', 'krzewZ', 'tujowy', 'krzak']) for (const od of [0, 1]) { const k = t + '|' + od, sia = (W, n) => { const im = new THREE.InstancedMesh(DRZEWA[k + '|' + W], MAT.korona, n); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.customDepthMaterial = MAT.cienLisci; this.GL.add(im); return im; }; D.g[k] = { bl: sia(1, 120), sr: sia(0, 520), ob: DALEKIE.k[k], z: DALEKIE.k[k] ? 1 : 1.7 }; }
    D.bo = [0, 1].map(od => { const im = new THREE.InstancedMesh(bombki(od), MAT.mur, 40); im.count = 0; im.frustumCulled = false; im.castShadow = true; this.GL.add(im); return im; }); const N = 24000, p = new Partia(); p.czworokat([-.5, 0, 0], [.5, 0, 0], [.5, 1, 0], [-.5, 1, 0], 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1]); const g = p.geometria(); D.kaf = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('aKaf', D.kaf); D.ob = new THREE.InstancedMesh(g, MAT.obraz, N); D.ob.setColorAt(0, new THREE.Color(1, 1, 1)); D.ob.frustumCulled = false; D.ob.count = 0; D.N = N; this.GL.add(D.ob);
  },
  wybierzDrzewa(x, z) {
    const D = this.D, nis = zapis.ust.jakosc === 'niska', B = nis ? 18 : 32, S = nis ? 60 : 98; if (!this.zmiana && Math.hypot(x - D.x, z - D.z) < 6) return; D.x = x; D.z = z; let d = 0; const E = D.ob.instanceMatrix.array, K = D.ob.instanceColor.array, F = D.kaf.array; for (const k in D.g) D.g[k].a = D.g[k].b = 0; for (const im of D.bo) im.count = 0;
    for (const C of this.kom.values()) { if (!C.gotowa) continue; const kd = Math.hypot(Math.max(0, C.X - x, x - C.X - LK), Math.max(0, C.Z - z, z - C.Z - LK)); for (const p of C.drz) { const g = D.g[p.g]; if (kd < S * g.z) { const r = Math.hypot(p.x - x, p.z - z), im = r < B && g.a < 120 ? g.bl : r < S * g.z && g.b < 520 ? g.sr : null; if (im) { const i = im === g.bl ? g.a++ : g.b++, m = im.instanceMatrix.array, o = i * 16, c = Math.cos(p.a), s = Math.sin(p.a); m[o] = c * p.s; m[o + 1] = 0; m[o + 2] = -s * p.s; m[o + 3] = 0; m[o + 4] = 0; m[o + 5] = p.sy; m[o + 6] = m[o + 7] = 0; m[o + 8] = s * (p.sz || p.s); m[o + 9] = 0; m[o + 10] = c * (p.sz || p.s); m[o + 11] = 0; m[o + 12] = p.x; m[o + 13] = p.y; m[o + 14] = p.z; m[o + 15] = 1; im.instanceColor.array.set(p.c, i * 3); if (p.bombki) { const B = D.bo[+p.g.slice(-1)]; if (B.count < 40) { B.instanceMatrix.array.set(m.subarray(o, o + 16), B.count++ * 16); B.instanceMatrix.needsUpdate = true; } } continue; } }
        if (g.ob && d < D.N) { const o = d * 16, w = g.ob[1] * p.s; E[o] = w; E[o + 1] = E[o + 2] = E[o + 3] = E[o + 4] = 0; E[o + 5] = g.ob[2] * p.sy; E[o + 6] = E[o + 7] = E[o + 8] = E[o + 9] = 0; E[o + 10] = w; E[o + 11] = 0; E[o + 12] = p.x; E[o + 13] = p.y; E[o + 14] = p.z; E[o + 15] = 1; K.set(p.c, d * 3); F[d] = g.ob[0]; d++; } } }
    for (const k in D.g) { const g = D.g[k]; for (const [im, n] of [[g.bl, g.a], [g.sr, g.b]]) { im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } } D.ob.count = d; D.ob.instanceMatrix.needsUpdate = D.ob.instanceColor.needsUpdate = D.kaf.needsUpdate = true;
  },
  /* ---------- zaparkowane auta: blisko dokładne modele, dalej bardzo proste bryły ---------- */
  zrobParking() {
    if (!this.PA) this.PA = LPparking.zrob(this.GL);
  },
  wybierzParking(x, z) {
    const P = this.PA; if (!this.zmiana && Math.hypot(x - P.x, z - P.z) < 3) return; P.x = x; P.z = z; P.wybierz(x, z, this.kom);
  },
  /* ---------- światła i lampy ---------- */
  zrobLampy() {
    if (this.LA) return; const g = new THREE.CircleGeometry(.13, 14); g.rotateY(-Math.PI / 2); const im = this.LA = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), 1400); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.frustumCulled = false; this.GL.add(im); const q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); const m = new THREE.MeshBasicMaterial({ map: MAT.poswiata.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.PO = new THREE.InstancedMesh(q, m, 700); this.PO.frustumCulled = false; this.PO.renderOrder = 3; this.GL.add(this.PO);
    this.K = { zielone: ['', '', '#1fd65f'], czerwone: ['#ff2a1f', '', ''], zolte: ['', '#ffb300', ''], czerwonezolte: ['#ff2a1f', '#ffb300', ''] }; this.Kk = {}; for (const k of ['#1fd65f', '#ffb300', '#ff2a1f']) this.Kk[k] = kolLin(k);
  },
  swiatla(dt) {
    this.swT = (this.swT || 0) - dt; if (this.swT > 0) return; this.swT = .2; const x = gracz.x, z = gracz.z, L = this.LA; let n = 0; const daj = (p, dy, k, s, kol) => { if (n >= 1400) return; _Lm.makeRotationY(-k); _Lm.scale(_Lv.set(s, s, s)); _Lm.setPosition(p[0], p[1] + dy, p[2]); L.setMatrixAt(n, _Lm); L.setColorAt(n++, this.Kk[kol]); };
    for (const C of this.kom.values()) { if (!C.gotowa || Math.abs(C.X + LK / 2 - x) > 460 || Math.abs(C.Z + LK / 2 - z) > 460) continue; for (const w of C.syg) { const q = this.K[LSstan(w.G, w.g, ruch.t)]; if (!w.gl) continue; for (const [p, s] of w.gl) q.forEach((kol, i) => { if (kol) daj(p, (.87 - i * .33) * s, w.kat, s, kol); }); } for (const q of C.zebS) { const id = LSpieszy(q.G, q.g, ruch.t); for (const [p, k] of q.gl || []) daj(p, id ? 2.25 : 2.5, k, .75, id ? '#1fd65f' : '#ff2a1f'); } }
    for (const C of this.kom.values()) if (C.szM) C.szM.emissiveIntensity = pogoda.noc ? .85 : .05; if (L_ZNAK.m) L_ZNAK.m.emissiveIntensity = pogoda.noc ? .85 : .06; L.count = n; L.instanceMatrix.needsUpdate = true; if (L.instanceColor) L.instanceColor.needsUpdate = true;
    const P = this.PO; P.visible = pogoda.noc; if (pogoda.noc) { let m = 0; for (const C of this.kom.values()) { if (!C.gotowa || Math.abs(C.X + LK / 2 - x) > 330 || Math.abs(C.Z + LK / 2 - z) > 330) continue; for (const [a, , b, r] of C.swiatla) { if (m >= 700 || Math.hypot(a - x, b - z) > 190) continue; _Lm.makeScale(r * 2, 1, r * 2); _Lm.setPosition(a, .05, b); P.setMatrixAt(m++, _Lm); } } P.count = m; P.instanceMatrix.needsUpdate = true; }
  },
  /* ---------- wejście i wyjście ---------- */
  lim() { return this.P ? LRlim(this.P.e, gracz.x, gracz.z) : 30; },
  ustaw() {
    if (!this.GL) { this.GL = new THREE.Group(); scena.add(this.GL); } this.zrobDrzewa(); this.zrobParking(); this.zrobLampy(); if (!this.dal) { this.dal = LSdaleko(); this.GL.add(this.dal); } WYS.wlacz(true); WYS.ustaw(gracz.x, gracz.z); this.barwy(); this.barwyWl(true);
    this.GL.visible = true; swiat.miasto.visible = false; for (const t of ['pacholek', 'slupek', 'kosz']) luzne.m[t].visible = false; for (const C of this.kom.values()) C.G.visible = true; przeszkodyMiasta.f = (x, z) => (Math.abs((gracz.wys || 0) - bean.y) > 2.4 && !gracz.heli ? PUSTE : L_PRZ.get(Math.floor(x / KP) * 8192 + Math.floor(z / KP)) || PUSTE); if (!this.snieg) { this.snieg = new THREE.DataTexture(new Uint8Array([170]), 1, 1, THREE.LuminanceFormat); this.snieg.needsUpdate = true; } POGODA.uMapa.value = this.snieg;
    ruch.tramy.forEach(t => t.czl.forEach(c => scena.remove(c.m))); ruch.tramy.length = 0; ruch.pociag.czas = 1e9; ruch.pociag.jedzie = false; const s = gra.lekcja.lodzStart || L_MIEJSCA[0]; Object.assign(this, { trasa: null, celP: null, man: null, vT: 0, chT: 0, lewaT: 0, nowyT: 0, tramT: 0, minV: 99, skret: null, przodS: null, wjazd: null, zmiana: true, lista: null, przelT: 0, mk: undefined, P: null, kierT: 0, pow: '' });
    this.start(s); this.dogon(); for (const p of ruch.piesi) this.nowyPieszy(p, true); this.zapelnij(); this.ruchy(0); znacznik.visible = false; if (gra.lekcja.cel) this.doCelu(gra.lekcja.cel); otoczka.stare = true;
  },
  /* najbliższe otoczenie musi stać, zanim auto ruszy */
  dogon() { let i = 0; while (this.doczytaj(gracz.x, gracz.z, 60, 130) && ++i < 200) if (this.lista.every(q => q.d > 130 || (C => C ? C.gotowa : this.dane(q.a, q.b) === undefined)(this.kom.get(q.a + '|' + q.b)))) break; },
  schowaj() { autoWord.koniec(); for (const t of ['pacholek', 'slupek', 'kosz']) luzne.m[t].visible = true; WYS.wlacz(false); this.barwyWl(false); if (this.GL) this.GL.visible = false; for (const C of this.kom.values()) C.G.visible = false; przeszkodyMiasta.f = null; POGODA.uMapa.value = mapaSniegu; for (const p of ruch.piesi) p.wlasny = null; for (const t of ruch.tramy) t.czl.forEach(c => scena.remove(c.m)); ruch.tramy.length = 0; swiat.miasto.visible = true; this.trasa = null; this.P = null; },
  /* miejsce startu: punkt na mapie albo sama nazwa ulicy */
  start(m) { let q = null; if (m.ul && m.x === undefined) { const e = LS.E.filter(e => LSn(e) === m.ul && e.kl !== 7).sort((a, b) => b.L - a.L)[0]; if (e) q = { e, s: e.L / 2, bok: 1 }; } else { const f = m.ul ? e => LSn(e) === m.ul && e.L > 24 && e.kl !== 7 : e => e.kl > 0 && e.kl < 7 && e.L > 40; q = LSnaj(m.x, m.z, m.ul ? 900 : 700, f) || LSnaj(m.x, m.z, 700, e => e.kl < 7 && e.kl > 0); } if (!q) q = LSnaj(0, 0, 500, e => e.kl < 7); this.staw(q.e, m.zw || (q.bok >= 0 ? 1 : -1), q.s); if (m.tam) { gracz.ustaw(m.tam.x, m.tam.z, m.tam.k); gracz.v = 0; gracz.wys = 0; this.P = null; this.sledz(); kamera.userData.nowa = true; } },
  staw(e, zw, sOs) { if (e.jedno) zw = 1; const a = e.S[zw > 0 ? 0 : 1] + 4, b = e.L - e.S[zw > 0 ? 1 : 0] - 7; let s = zw > 0 ? sOs : e.L - sOs; s = a < b ? kl(s, a, b) : e.L / 2; const L = Lpas(e, 0); let q = LSjazda(e, zw, s, L); for (let i = 0; i < 8 && [...ruch.auta, ...ruch.goscie].some(p => Math.hypot(p.x - q.x, p.z - q.z) < 8); i++) { s = s + 9 < b ? s + 9 : a; q = LSjazda(e, zw, s, L); } for (const p of ruch.auta.slice()) if (Math.hypot(p.x - q.x, p.z - q.z) < 8) usun(p); gracz.ustaw(q.x, q.z, q.k); gracz.v = 0; gracz.wys = LSwys(e, zw > 0 ? s : e.L - s); gracz.poslizg = 0; this.P = null; this.sledz(); kamera.userData.nowa = true; this.lista = null; this.przodS = null; this.skret = null; },
  naPas() { const g = gracz, q = LSnaj(g.x, g.z, 60, e => e.kl < 7) || LSnaj(g.x, g.z, 700, e => e.kl < 7); if (!q) { this.start(L_MIEJSCA[0]); return; } const k = LSat(q.e, q.s).k; this.staw(q.e, Math.cos(k - g.k) >= 0 ? 1 : -1, q.s); },
  /* na której ulicy jest auto */
  sledz() {
    const g = gracz, HL = this.HL = []; let m = 1e9, o = null; const st = this.P && this.P.e; for (const e of LSprzy(g.x, g.z, 14)) { const q = LSrzut(e, g.x, g.z); if (q.odl > e.w + 8) continue; const h = Math.abs(LSwys(e, q.s) - (g.wys || 0)); if (e.h) HL.push(e); if (h > 2.2) continue; const k = LSat(e, q.s).k, c = Math.cos(k - g.k), wn = Math.max(0, q.odl - e.w) * 2 + q.odl * .25 + (1 - Math.abs(c)) * 3 + (e.jedno && c < 0 ? 1.2 : 0) + h * 3 - (e === st ? .9 : st && (e.A === st.A || e.A === st.B || e.B === st.A || e.B === st.B) ? .3 : 0); if (wn < m) { m = wn; o = { e, zw: c >= 0 ? 1 : -1, sO: q.s, odl: q.odl, bokO: q.bok, k }; } }
    if (!o || o.odl > o.e.w + 7) { this.P = null; return null; } o.s = o.zw > 0 ? o.sO : o.e.L - o.sO; o.bok = o.bokO * o.zw; o.d = o.e.L - o.s; return this.P = o;
  },
  komorka(x, z) { return this.kom.get(Math.floor(x / LK) + '|' + Math.floor(z / LK)); },
  /* rodzaj nawierzchni w punkcie i jej wysokość */
  podloze(x, z) { const P = this.P; if (this.HL && this.HL.length) { const y = gracz.wys || 0; let m = 1e9, h = 0; for (const f of this.HL) { const q = LSrzut(f, x, z), k = LSwys(f, q.s), o = Math.max(0, q.odl - f.w); if (o > .5 || Math.abs(k - y) > 1.8) continue; const w = o * 4 + Math.abs(k - y); if (w < m) { m = w; h = k; } } if (m < 1e9) return ['jezdnia', h]; } if (P) { const q = P.e.h || P.odl > P.e.w - 2 ? LSrzut(P.e, x, z) : null; if (!q || q.odl < P.e.w + (P.e.h ? .3 : 0)) return ['jezdnia', q && P.e.h ? LSwys(P.e, q.s) : 0]; } const C = this.komorka(x, z); if (!C || !C.gotowa) return ['jezdnia', 0]; const w = t => t.some(p => LSwPolu(p, x, z)); if (w(C.jezd)) return ['jezdnia', 0]; if (w(C.serw)) return ['serw', 0]; if (C.podj && w(C.podj)) return ['serw', LG + .02]; if (C.woda.length && w(C.woda)) return ['woda', -.1]; if (w(C.chod)) return ['chodnik', LCH]; return ['trawa', LG]; },
  /* czy pod autem jest jeszcze inna jezdnia na tej samej wysokości, na przykład rozjazd na wiadukcie */
  obokJezdnia(g) { for (const f of LSprzy(g.x, g.z, 12)) if (f !== this.P.e) { const q = LSrzut(f, g.x, g.z); if (q.odl < f.w + .4 && Math.abs(LSwys(f, q.s) - g.wys) < 1.6) return true; } return false; },
  poza() { return this.teren === 'trawa' || this.teren === 'woda'; },
  poDrodze(g, dt) {
    const c = Math.cos(g.k), s = Math.sin(g.k), h = (a, b) => { const X = g.x + c * a - s * b, Z = g.z + s * a + c * b, q = this.podloze(X, Z); return (g.czolg && q[0] === 'woda' ? -.95 : q[1]) + (zawal.l.length ? zawal.wys(X, Z) : 0); }, pl = h(1.26, -.72), pp = h(1.26, .72), tl = h(-1.22, -.72), tp = h(-1.22, .72), y = (pl + pp + tl + tp) / 4, po = Math.atan2((pl + pp - tl - tp) / 2, 2.48), pr = -Math.atan2((pp + tp - pl - tl) / 2, 1.44), f = dt ? Math.min(1, dt * 13) : 1; g.wys = lerp(g.wys || 0, y, f); g.pochyl = lerp(g.pochyl || 0, po, f); g.bokiem = lerp(g.bokiem || 0, pr, f); g.spad = WYS.nach(g.x, g.z, g.k) * .8; this.teren = this.podloze(g.x, g.z)[0];
    /* bariery na wiadukcie i ściany tunelu */
    const P = this.P; if (P && P.e.h && Math.abs(g.wys) > .8 && P.sO > 9 && P.sO < P.e.L - 9) { const m = P.e.w - g.sz / 2 + .22, n = Math.abs(P.bokO) - m; if (n > 0 && !this.obokJezdnia(g)) { const z = Math.sign(P.bokO), k = P.k; g.x += Math.sin(k) * n * z; g.z -= Math.cos(k) * n * z; const kd = Math.cos(g.k - k) >= 0 ? k : k + Math.PI, r = kat(kd - g.k); g.k += r * Math.min(1, dt * 7); g.kv = g.k; const V = Math.abs(g.v); if (V > 4 && sedzia.kolT <= 0) { sedzia.kolT = .5; dzwiek.stuk(Math.min(1, V * Math.abs(Math.sin(r)) / 5 + .1)); if (V * Math.abs(Math.sin(r)) > 2.5) sedzia.blad('przeszkoda', { opis: '— bariera' }, 5); } g.v *= .99; } }
  },
  krok(dt) {
    const g = gracz; if (this.brak && performance.now() - this.brak < 100) ui.komunikat('Nie mogę wczytać dalszej części mapy. Sprawdź internet.', 'zle', 4000);
    if (this.komorka(g.x, g.z) === undefined && LS.kafle.has(this.kafel(Math.floor(g.x / LK), Math.floor(g.z / LK))) === false) { ui.komunikat('Tu kończy się mapa Łodzi. Wracasz na drogę.', 'zle', 4000); g.k += Math.PI; this.naPas(); return; } if (g.czolg) { g.falaY = g.falaP = 0; this.wodaT = 0; if (this.teren === 'woda') { const V = Math.abs(g.v), c = Math.cos(g.k), s = Math.sin(g.k), t = gra.czas; if (!g.mokre) { g.mokre = 1; dzwiek.plusk(1); gra.wstrzas = Math.max(gra.wstrzas || 0, .3); ui.komunikat('Czołg płynie', 'ok', 2500); } g.v *= Math.exp(-dt * (.55 + V * .12)); g.falaY = Math.sin(t * 1.9) * .04; g.falaP = Math.sin(t * 1.5) * .012; if (V > .7) for (const b of [-1, 1]) if (Math.random() < dt * (16 + V * 8)) czastka(g.x - c * 3.6 - s * b * 1.35, .1, g.z - s * 3.6 + c * b * 1.35, rozrzut(.6), 0, rozrzut(.6), losuj(1.6, 3), .35, losuj(1, 1.8), K_SNIEG, .34, 0, .7, .08); } else g.mokre = 0; } else if (this.teren === 'woda') { this.wodaT = (this.wodaT || 0) + dt; g.v *= Math.exp(-dt * 2); if (this.wodaT > 1.6) { this.wodaT = 0; sedzia.blad('woda', null, 8); this.naPas(); } } else this.wodaT = 0; this.nawiguj(dt);
  },
  obraz() { /* co klatkę: doczytywanie mapy, wybór drzew i lamp */
    const x = gracz.x, z = gracz.z, P = this.pierwsza; { const t = performance.now(), d = Math.min(.1, (t - (this.brT || t)) / 1000); this.brT = t; LR.bramyKlatka(gra.test ? .016 : d); } autoWord.klatka(); this.doczytaj(x, z, gra.test ? 1e9 : P ? 60 : Math.abs(gracz.v) > 20 ? 7 : 5); this.pierwsza = false; this.wybierzDrzewa(x, z); this.wybierzParking(x, z); this.zmiana = false; const m = this.dal, a = Math.round(x / 125) * 125, b = Math.round(z / 125) * 125; if (m.position.x !== a || m.position.z !== b) { m.position.set(a, 0, b); m.updateMatrix(); m.updateMatrixWorld(true); }
  }
};
const _Lv = new THREE.Vector3(), PUSTE = [];
/* odległość pasa od osi; pas 1 = lewy na szerokiej jezdni jednokierunkowej */
function Lpas(e, pas) { return e.rondo ? .6 : e.jedno ? (e.dwa ? (pas ? -e.w / 2 : e.w / 2) : 0) : Math.max(1.25, e.w / 2); }
MODULY.lodz = lodz;
