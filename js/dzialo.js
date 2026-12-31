/* ============================================================
   DZIAŁO — czołg strzela spacją wielkim pociskiem.
   Trafiony budynek wylatuje w powietrze, auto z miasta zostaje wrakiem,
   a to, co stoi obok, zapala się i po chwili samo wybucha, tylko słabiej;
   a rozwalony gracz (w czołgu albo w aucie) czeka 5 sekund na naprawę.
   O tym, w co trafił pocisk, decyduje gra tego, kto strzelał; ostatni
   strzał jedzie do innych graczy w tej samej paczce co położenie.
   ============================================================ */
'use strict';
const POCISK = { v: 52, g: .42, prze: 1.5 }, NAPRAWA = 5, WRAKOW = 14, DL_PACZKI = 24;
/* gracz ma w paczce numer zamiast napisu */
const nrGracza = id => parseInt(String(id).slice(0, 8), 16) || 0;
const K_SADZA = [[.1, .1, .1], [.2, .19, .18], [.32, .3, .28]];

/* spalone auto albo czołg: te same bryły, ale czarne */
const matWegiel = [new Map(), new Map()];
function zweglony(G, tak) {
  const U = G.userData; if (!!U.zw === tak) return; if (tak) zjawa(G, false); U.zw = tak;
  const T = matWegiel[U.cz ? 1 : 0], jas = U.cz ? .36 : .17, Z = m => { let k = T.get(m); if (!k) { k = m.clone(); if (k.color) k.color.multiplyScalar(jas); if (k.emissive) k.emissive.setScalar(0); if (k.envMapIntensity !== undefined) k.envMapIntensity *= .15; if (k.shininess !== undefined) k.shininess = 4; T.set(m, k); } return k; };
  const ida = o => { if (o === U.wnetrze || U.rej && U.rej.includes(o)) return; if (o.isMesh) { if (tak) { const m = o.material; if (Array.isArray(m) || !m.isMeshBasicMaterial) { o.userData.mw = m; o.material = Array.isArray(m) ? m.map(Z) : Z(m); } } else if (o.userData.mw) { o.material = o.userData.mw; o.userData.mw = null; } } for (const d of o.children) ida(d); }; ida(G);
}
/* wieża trafionego czołgu podskakuje i kładzie się krzywo na kadłubie; t = null stawia ją z powrotem */
function wiezaCzolgu(G, t) { const cz = G.userData.cz; if (!cz) return; const W = cz.W; if (t === null) { W.position.set(-.15, 0, 0); W.rotation.x = W.rotation.z = 0; return; } const s = gladko(0, 1.05, t); W.position.set(-.15 - .5 * s, Math.max(0, 5.4 * t - 5.1 * t * t) + .16 * s, .55 * s); W.rotation.x = .26 * s + .5 * Math.sin(Math.min(1, t) * Math.PI); W.rotation.z = -.13 * s; }

const dzialo = {
  pociski: [], loty: [], wraki: [], zapalone: [], domino: [], pnie: [], kto: 0, ost: null, nr: 0, prze: 0, roz: null, oslona: 0, kop: 0, blaski: [], plamy: [], ogT: 0, n: 0,
  gotowe() { return !!gracz.czolg && gra.stan === 'jazda' && !this.roz && !radiowoz.rozbrojony(); },
  /* ---------- rzeczy do rysowania ---------- */
  model() {
    if (!this.geo) { const P = new Partia(); ruraC(P, [-.8, 0, 0], [.45, 0, 0], .27, .27, 0x4d5138, 22); ruraC(P, [-.62, 0, 0], [-.5, 0, 0], .29, .29, 0xb87333, 22); ruraC(P, [.45, 0, 0], [.86, 0, 0], .27, .17, 0x23241f, 22); ruraC(P, [.86, 0, 0], [1.12, 0, 0], .17, .03, 0x9b2c1c, 22); this.geo = P.geometria(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); }
    const m = new THREE.Mesh(this.geo, this.mat); m.castShadow = true; m.frustumCulled = false; m.rotation.order = 'YXZ'; m.scale.setScalar(1.35);
    /* rozżarzony ogon: widać go z daleka i przez dym */
    if (!this.smM) { this.smM = [0xffa03c, 0xfff2c8].map(c => new THREE.SpriteMaterial({ map: this.plomyk(), color: c, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })); } m.userData.ogon = this.smM.map(M => { const s = new THREE.Sprite(M); s.position.x = -.95; s.renderOrder = 8; m.add(s); return s; }); scena.add(m); return m;
  },
  /* pocisk w locie: świeci, zostawia ogień i jasną smugę dymu */
  smuga(P, dt) {
    const c = Math.cos(P.k), s = Math.sin(P.k), d = kamera.position.distanceTo(P.m.position), mi = P.mini ? .30 : 1, w = kl(d * .07, 1.5, 4.6) * mi, [A, B] = P.m.userData.ogon, r = (P.heli ? .75 : 1.15) + .1 * Math.sin(P.t * 70); P.m.scale.setScalar(w); A.scale.set(r * 1.5, r * 1.5, 1); B.scale.set(r * .5, r * .5, 1); if (!(dt > 0)) return;
    /* dym zaczyna się dopiero kawałek za pociskiem, bo z kamery za czołgiem by go zasłonił */
    const v = P.vh === undefined ? POCISK.v : P.vh, V = Math.hypot(v, P.vy), pz = v / V, pn = P.vy / V, L = V * dt, gr = P.y - 1.2, n = P.mini ? 1 : Math.min(4, Math.ceil(L / .8)), od = 1.3 * w + 1; if (P.t * V > od) for (let i = 0; i < n; i++) { const q = od + L * i / n; ogien.klab(P.x - c * pz * q + rozrzut(.1), P.y - .1 - pn * q, P.z - s * pz * q + rozrzut(.1), rozrzut(.35), losuj(-.1, .25), rozrzut(.35), losuj(.7, 1.3) * (P.mini ? .6 : 1), .2 * mi, losuj(.55, .85) * (P.mini ? .5 : 1), i % 2 ? .5 : 0, 4, .42, .1, .8, gr, losuj(.55, .8)); }
  },
  plomyk() { return this.bT || (this.bT = this.tex((g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(.25, 'rgba(255,220,140,.85)'); q.addColorStop(.6, 'rgba(255,130,40,.28)'); q.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }, 128)); },
  tex(rysuj, n) { const c = plotno(n, n); rysuj(c.getContext('2d'), n); return tekstura(c, false); },
  blask(x, y, z, r, tempo) {
    let b = this.blaski.find(q => q.t > 1); if (!b) { b = { m: new THREE.Sprite(new THREE.SpriteMaterial({ map: this.plomyk(), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })) }; b.m.renderOrder = 6; scena.add(b.m); this.blaski.push(b); } b.t = 0; b.r = r; b.te = tempo || 3.2; b.m.position.set(x, y, z); b.m.visible = true;
  },
  /* osmalona ziemia w miejscu wybuchu */
  plama(x, z, r) {
    if (!this.pT) this.pT = this.tex((g, n) => { const los = _lcg(77); for (let i = 0; i < 90; i++) { const a = los() * TAU, d = los() * los() * n * .34, q = n * (.05 + los() * .12), X = n / 2 + Math.cos(a) * d, Y = n / 2 + Math.sin(a) * d, G = g.createRadialGradient(X, Y, 0, X, Y, q); G.addColorStop(0, 'rgba(12,10,9,.34)'); G.addColorStop(1, 'rgba(12,10,9,0)'); g.fillStyle = G; g.fillRect(0, 0, n, n); } }, 256);
    let p; if (this.plamy.length > 11) { p = this.plamy.shift(); } else { p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.pT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); p.renderOrder = 2; scena.add(p); } p.position.set(x, terenPod(x, z) + .04, z); p.rotation.y = Math.random() * TAU; p.scale.set(r * 2, 1, r * 2); p.visible = true; this.plamy.push(p);
  },
  /* kółko tam, gdzie poleci pocisk */
  celownik() {
    if (!this.cel) { const T = this.tex((g, n) => { g.lineWidth = n * .17; g.strokeStyle = '#000b'; g.beginPath(); g.arc(n / 2, n / 2, n * .38, 0, 7); g.stroke(); g.lineWidth = n * .09; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ff5a1f'; g.beginPath(); g.arc(n / 2, n / 2, n * .1, 0, 7); g.fill(); }, 128); this.cel = new THREE.Sprite(new THREE.SpriteMaterial({ map: T, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); this.cel.renderOrder = 7; scena.add(this.cel); }
    return this.cel;
  },
  /* ---------- strzał ---------- */
  spust(dt) {
    const g = gracz; if (this.roz) { Object.assign(st, { gaz: 0, ham: 0, skret: 0, recz: true }); g.v *= Math.exp(-dt * 5); return; } if (!g.czolg) return; const s = st.recz; st.recz = false; if (s && radiowoz.rozbrojony()) radiowoz.bezMocyNapis(); if (s && this.prze <= 0 && this.gotowe() && !this.pociski.some(P => P.moj)) this.strzel();
  },
  /* koniec lufy i kierunek, w którym patrzy */
  wylot() { const g = gracz, k = kat(g.k - pancer.wz), pd = Math.tan(kl(g.pochyl || 0, -.5, .5)) * Math.cos(k - g.k), c = Math.cos(k), s = Math.sin(k); return { x: g.x - .15 * Math.cos(g.k) + 6.7 * c, y: (g.wys || 0) + 2.03 + 6.7 * pd, z: g.z - .15 * Math.sin(g.k) + 6.7 * s, k, vy: pd * POCISK.v }; },
  /* lufa sama dociąga do auta albo czołgu, które jest prawie na wprost */
  namierz(P) {
    let naj = null, m = .085; const pr = (q, h, vx, vz) => { const d0 = Math.hypot(q.x - P.x, q.z - P.z); if (d0 < 3 || d0 > 170) return; const t = d0 / POCISK.v, X = q.x + vx * t, Z = q.z + vz * t, d = Math.hypot(X - P.x, Z - P.z), a = Math.abs(kat(Math.atan2(Z - P.z, X - P.x) - P.k)); if (a < m + 1.2 / d) { const w = a; if (naj && naj.w < w) return; naj = { w, k: Math.atan2(Z - P.z, X - P.x), t: d / POCISK.v, y: h }; } };
    for (const q of razem.trafialni()) pr(q, (q.pak ? q.pak[9] : 0) + 1.2, Math.cos(q.kv) * q.v, Math.sin(q.kv) * q.v); for (const p of ruch.auta) if (!p.vr && !(p.wrak && p.wrak.trwaly)) pr(p, (p.wy || (swiat.miasto.visible && !p.sE ? grunt(p.x, p.z) : 0)) + .9, Math.cos(p.k) * (p.wrak ? 0 : p.v || 0), Math.sin(p.k) * (p.wrak ? 0 : p.v || 0)); if (naj) { P.k = naj.k; P.vy = kl((naj.y - P.y) / naj.t + POCISK.g * naj.t / 2, -30, 30); } return P;
  },
  strzel() {
    const g = gracz, P = this.namierz(this.wylot()), c = Math.cos(P.k), s = Math.sin(P.k), z2 = v => Math.round(v * 100) / 100; this.prze = POCISK.prze; this.nr = this.nr % 9999 + 1; Object.assign(P, { t: 0, moj: true, nr: this.nr, m: this.model() }); this.pociski.push(P);
    this.ost = [this.nr, Math.round(razem.teraz()), z2(P.x), z2(P.y), z2(P.z), Math.round(P.k * 1e4) / 1e4, z2(P.vy), 0, 0, 0, 0, 0]; this.odrzut(P, 1); this.kop = 1; g.v -= .9 * (Math.cos(g.k) * c + Math.sin(g.k) * s); gra.wstrzas = Math.max(gra.wstrzas || 0, .75);
  },
  /* ogień i dym z lufy */
  odrzut(P, gl) { const c = Math.cos(P.k), s = Math.sin(P.k); dzwiek.huk(gl, .5); this.blask(P.x + c * .6, P.y, P.z + s * .6, 5.5, 7); for (let i = 0; i < 16; i++) { const v = losuj(3, 24), b = i < 6 ? 0 : (i % 2 ? 1 : -1) * losuj(6, 16); ogien.klab(P.x, P.y, P.z, c * v - s * b + rozrzut(2), rozrzut(2), s * v + c * b + rozrzut(2), losuj(.12, .3), .4, losuj(.8, 1.5), 1.6, 5, .7, .5, 8, 0, .5); } for (let i = 0; i < 24; i++) { const b = (i % 2 ? 1 : -1) * losuj(5, 17), v = losuj(-1, 7); czastka(P.x, P.y, P.z, c * v - s * b, losuj(-.4, .6), s * v + c * b, losuj(.6, 1.4), .5, 2.6, K_DYM, .24, -.1, 2.6); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; czastka(P.x - c * 3 + Math.cos(a) * 1.5, .3 + terenPod(P.x, P.z), P.z - s * 3 + Math.sin(a) * 1.5, Math.cos(a) * 6, losuj(.3, 1.2), Math.sin(a) * 6, losuj(.7, 1.4), .5, 2.6, pogoda.rodzaj === 'snieg' ? K_SNIEG : K_KURZ, .26, 0, 2.2); } },
  /* w co trafia punkt; sucho = tylko sprawdź, niczego nie przewracaj */
  sprawdz(P, sucho) {
    const { x, y, z } = P; for (const q of razem.trafialni()) if (Math.abs(q.x - x) < 6 && Math.abs(q.z - z) < 6 && wProstokacie(q, x, z, .5) && y < (q.pak ? q.pak[9] : 0) + (q.czolg || q.heli ? 3.4 : 2.6) && (!q.lata || y > q.pak[9] - 1)) return { stan: 4, gosc: q };
    for (const p of ruch.auta) if (Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9 && wProstokacie(p, x, z, p.vr ? .5 : .4) && y < p.G.position.y + (p.sz > 2.2 ? 3.9 : 2.7)) return { stan: 3, auto: p }; for (const p of pancer.lista) if (Math.abs(p.x - x) < 6 && Math.abs(p.z - z) < 6 && wProstokacie(p, x, z, .2) && y < p.G.position.y + 1.9) return { stan: 3, auto: p };
    for (const T of ruch.tramy) for (const p of T.czl) if (p.dl && Math.abs(p.x - x) < 18 && Math.abs(p.z - z) < 18 && wProstokacie(p, x, z, .2)) return { stan: 1 };
    const gr = terenPod(x, z); for (const q of przeszkodyPrzy(x, z)) { if (!wypchnij(q, x, z, sucho ? .85 : q.drzewo || q.krzak ? .8 : .35)) continue; if (q.rampa) { if (y < q.rampa.top - (q.rampa.gora ? .7 : 0) && y > (q.rampa.gora ? q.rampa.dol + .7 : q.rampa.y)) return { stan: 1 }; continue; } if (q.dom) return { stan: 2, dom: q.dom }; if (q.park) { if (y < gr + 2.7) return { stan: 3, park: q }; continue; } if (q.znak) continue;
      /* płot, żywopłot, murek, koparka: pocisk w nich wybucha, a gdy leci tuż nad nimi, podmuch i tak je zrywa */
      if (q.plot || q.niski || q.siatka || q.tw || q.pyl) { const h = gr + burzenie.wys(q); if (y < h + (q.tw || q.pyl ? .9 : .25)) return { stan: 1 }; if (!sucho && y < h + 1.1) pancer.taranuj(q, x, z, { k: P.k, kv: P.k, v: 16, czolg: true, x, z, wyb: { x, z, k: P.k } }); continue; }
      if (q.drzewo || burzenie.da(q, 1)) { if (!sucho) pancer.taranuj(q, x, z, { k: P.k, kv: P.k, v: 22, czolg: true, x, z }); continue; } return { stan: 1 }; }
    return y <= gr + .12 ? { stan: 1 } : null;
  },
  krok(dt) {
    this.prze -= dt; this.oslona -= dt; const naprz = P => { P.t += dt; const n = 3, h = dt / n, vh = P.vh === undefined ? POCISK.v : P.vh, c = Math.cos(P.k) * vh, s = Math.sin(P.k) * vh, g = P.g || POCISK.g, B = P.heli ? heli : this; for (let i = 0; i < n; i++) { P.x += c * h; P.z += s * h; P.vy -= g * h; P.y += P.vy * h; const e = B.sprawdz(P, !P.moj); if (e) return e; } return P.t > (P.bomba ? 12 : 4) ? { stan: 1 } : null; };
    for (let i = this.pociski.length - 1; i >= 0; i--) {
      const P = this.pociski[i]; if (P.czeka) { /* pocisk innego gracza stoi, aż przyjdzie wiadomość, w co trafił */ P.t += dt; if (P.t > 6) this.zdejmij(P); continue; } const e = naprz(P); P.m.position.set(P.x, P.y, P.z); P.m.rotation.set(0, -P.k, P.bomba && P.vh < 3 ? Math.max(-1.45, P.vy * .06) : Math.atan2(P.vy, P.vh === undefined ? POCISK.v : P.vh), 'YXZ'); if (!P.bomba) this.smuga(P, dt); if (!e) continue; if (!P.moj) { P.czeka = true; P.m.visible = false; continue; } if (P.heli) { heli.trafil(P, e); continue; }
      const o = this.ost, z2 = v => Math.round(v * 100) / 100; let of = e.gosc; if (!of) { let m = 4.2; for (const q of razem.trafialni()) { if (q.lata && Math.abs(q.G.position.y - P.y) > 5) continue; const d = Math.max(0, Math.hypot(q.x - P.x, q.z - P.z) - q.sz / 2); if (d < m) { m = d; of = q; } } } if (o && o[0] === P.nr) { o[7] = e.stan; o[8] = z2(P.x); o[9] = z2(P.y); o[10] = z2(P.z); o[11] = of ? nrGracza(of.id) : 0; }
      /* wynik strzału musi zdążyć dotrzeć do innych przed następnym strzałem */
      this.prze = Math.max(this.prze, 1.2); this.zdejmij(P); this.wybuch(P.x, P.y, P.z, P.k, { ...e, moj: true }); if (of && moceR.tarcza(of)) razem.powiedz(of.rej + ' ma tarczę.'); else if (of) { of.rozT = 1.8; razem.powiedz('Trafiasz: ' + of.rej); pancer.zgniecione++; }
    }
    for (let i = this.zapalone.length - 1; i >= 0; i--) { const Q = this.zapalone[i], p = Q.p; if (p.usuniety || !p.G.parent || p.rozw) { p.plonie = false; this.zapalone.splice(i, 1); } else if ((Q.t -= dt) <= 0) { p.plonie = false; this.zapalone.splice(i, 1); this.wybuchAuta(Q); } }
    for (let i = this.pnie.length - 1; i >= 0; i--) { const { q, K } = this.pnie[i]; if ((this.pnie[i].t -= dt) > 0) continue; this.pnie.splice(i, 1); if (Math.abs(q.x) > 5e4) continue; const w = gra.wstrzas; pancer.taranuj(q, q.x, q.z, { x: q.x, z: q.z, k: K, kv: K, dl: 1, sz: 1, v: 2, czolg: true }); gra.wstrzas = w; }
    for (let i = this.loty.length - 1; i >= 0; i--) if (this.lec(this.loty[i], dt)) this.loty.splice(i, 1);
    for (let i = this.domino.length - 1; i >= 0; i--) { const Q = this.domino[i], Z = Q.dom.zaw; if ((Q.t -= dt) > 0 || Z && !Z.gotowy && Q.t > -1.5) continue; this.domino.splice(i, 1); if (Q.dom.C && !Q.dom.C.klucze.size || Z && Z.otwarty) continue; const y = terenPod(Q.x, Q.z) + 3, H = zawal.daj(Q.dom).H || 10; ogien.wybuch(Q.x, y, Q.z, y - 3, kl(8 + H * .3, 10, 15), { x: Q.dom.x, z: Q.dom.z, H, Z: zawal.daj(Q.dom) }); const gl = kl(1 - Math.hypot(Q.x - gracz.x, Q.z - gracz.z) / 320, 0, 1) ** 1.4; if (gl) dzwiek.huk(gl * .8, 1.6); zawal.wysadz(Q.dom, Q.x, y, Q.z, Q.moj, Q.od); }
    if (this.roz && (this.roz.t -= dt) <= 0) this.napraw();
  },
  zdejmij(P) { scena.remove(P.m); const i = this.pociski.indexOf(P); if (i >= 0) this.pociski.splice(i, 1); },
  /* ---------- wybuch ---------- */
  /* iskry i kurz; sam ogień robi js/ogien.js */
  odpryski(x, y, z, s) {
    for (let i = 0; i < 60 * s; i++) { const a = Math.random() * TAU, v = losuj(6, 26) * s; czastka(x, y + .4, z, Math.cos(a) * v, losuj(4, 20) * s, Math.sin(a) * v, losuj(.8, 2.4), .13, .04, K_ISKRA, 1, 9.8, .45); }
    const gr = terenPod(x, z); if (y < gr + 5) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; czastka(x + Math.cos(a), gr + .4, z + Math.sin(a), Math.cos(a) * 21 * s, losuj(.3, 2.2), Math.sin(a) * 21 * s, losuj(1, 2.6), .9, 4.4 * s, pogoda.rodzaj === 'snieg' ? K_SNIEG : K_KURZ, .3, 0, 2.1); }
  },
  wybuch(x, y, z, k, e) {
    this.kto = e.moj ? 0 : e.od || 0; const d = Math.hypot(x - gracz.x, z - gracz.z), gl = kl(1 - d / 320, 0, 1) ** 1.4, src = { x, z, k, dl: 1, sz: 1, v: 0, czolg: true }, M = e.mini ? .36 : e.male ? .6 : e.bomba ? 1.75 : 1, gz = terenPod(x, z), wys = e.male && y > gz + 3; if (gl) dzwiek.huk(gl * (e.male ? .75 : 1), e.dom || e.bomba ? 2.2 : 1.3 * M); gra.wstrzas = Math.max(gra.wstrzas || 0, (e.dom || e.bomba ? 1.9 : 1.4 * M) * kl(1 - d / 130, 0, 1)); { const D = e.dom, gr = wys ? y - .3 : gz, H = D ? Math.max(4, zawal.daj(D).licz() || zawal.daj(D).H || 10) : 0; if (e.mini) ogien.maly(x, y, z, gr, 2.5); else ogien.wybuch(x, y, z, gr, D ? kl(9 + H * .42, 12, 21) * (e.bomba ? 1.2 : 1) : 7.5 * M, D && { x: D.x, z: D.z, H, Z: zawal.daj(D) }); this.odpryski(x, y, z, D ? 1.3 : Math.min(1.5, M)); } if (y < gz + 3) this.plama(x, z, e.dom ? 5 : 3.6 * M); if (e.bomba) this.obok(x, z, e); if (wys) return;
    if (e.dom) zawal.wysadz(e.dom, x, y, z, e.moj, e.od); if (e.park) { const p = pancer.zParkingu(e.park); if (p) this.zniszcz(p, x, z, k, 1, e.moj); } if (e.auto) this.zniszcz(e.auto, x, z, k, 1, e.moj);
    const R = e.mini ? 1.6 : e.male ? 2.8 : e.bomba ? 11 : e.dom ? 7 : 5, kr = e.bomba ? 8 : 4; for (const p of [...ruch.auta, ...pancer.lista]) if (p !== e.auto && Math.hypot(p.x - x, p.z - z) < R + (p.sz > 2.2 ? 1.5 : 0)) this.zniszcz(p, x, z, undefined, .6, e.moj);
    const byly = new Set(); for (let a = -kr; a <= kr; a += 4) for (let b = -kr; b <= kr; b += 4) for (const q of [...przeszkodyPrzy(x + a, z + b)]) { if (byly.has(q) || q.dom || q.znak) continue; byly.add(q); if (!wypchnij(q, x, z, e.mini ? .7 : e.male ? 1.2 : e.bomba ? 7 : q.park ? 2.4 : 3.4)) continue; if (q.park) { const p = pancer.zParkingu(q); if (p) this.zniszcz(p, x, z, undefined, .7, e.moj); } else if (q.drzewo || burzenie.da(q, 1)) { const K = Math.atan2(q.z - z, q.x - x), X = q.x, Z = q.z; pancer.taranuj(q, x, z, { ...src, k: K, kv: K, v: 12, wyb: { x, z, k } }); if (q.tw) ogien.zapal(X, gz + .3, Z, 1.7, losuj(14, 22), .1); } }
    if (!e.mini) this.sasiedzi(x, y, z, R, e, e.male ? 1 : 0); const Rl = e.male ? 3 : e.bomba ? 9 : 5;
    for (const p of ruch.piesi) { if (!p.jest || p.upadek || p.x === undefined) continue; const ax = p.x - x, az = p.z - z, l = Math.hypot(ax, az) || 1; if (l < Rl) { const V = lerp(12, 5, l / Rl); powalPieszego(p, ax / l * V, az / l * V, src); } else if (l < 28 && p.stan !== 'stoi') p.rea = { typ: 'unik', t: losuj(1.8, 3.4), zn: 1, s: -ax / l, c: az / l, zw: losuj(.05, .3) }; }
  },
  /* bomba wysadza też domy tuż obok miejsca wybuchu, jeden po drugim */
  obok(x, z, e) { const l = new Map(); for (let i = 0; i < 17; i++) { const r = i > 8 ? 11 : i ? 6 : 0, X = x + Math.cos(i / 8 * TAU) * r, Z = z + Math.sin(i / 8 * TAU) * r; for (const d of heli.domyW(X, Z)) if (d !== e.dom && !l.has(d) && !(d.zaw && d.zaw.otwarty)) { const o = wWieloboku(d.p, x, z) ? 0 : odWieloboku(d.p, x, z); if (o < 11) l.set(d, o); } } [...l].sort((a, b) => a[1] - b[1]).slice(0, ogien.slaby() ? 1 : 2).forEach(([dom], i) => { zawal.daj(dom); this.domino.push({ dom, t: .3 + i * .4, x: lerp(x, dom.x, .7), z: lerp(z, dom.z, .7), moj: e.moj, od: e.od }); }); },
  /* ---------- to, co stoi obok ----------
     Tuż przy wybuchu auta wylatują od razu. Trochę dalej auto najpierw się zapala, a po chwili wybucha samo, słabiej,
     i może podpalić następne (najwyżej dwa razy dalej). Drzewa płoną i padają, a sąsiednie domy mają wyrwę i ogień na ścianie. */
  sasiedzi(x, y, z, R, e, st) {
    const B = R + (e.dom ? 7 : 5) - st * 1.5, byly = new Set(), N = Math.ceil(B / 4), los = d => losuj(.5, 1.1) + Math.max(0, d - R) * .24; let drz = 0, mur = 0, plot = 0;
    for (const p of [...ruch.auta, ...pancer.lista]) { const d = Math.hypot(p.x - x, p.z - z) - (p.sz > 2.2 ? 1.5 : 0); if (p !== e.auto && d < B) this.podpal(p, los(d), st, e.moj); }
    for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) for (const q of [...przeszkodyPrzy(x + a * 4, z + b * 4)]) {
      if (byly.has(q) || q.dom && q.dom === e.dom) continue; byly.add(q); if (q.znak || Math.abs(q.x) > 5e4 || !wypchnij(q, x, z, B - 1)) continue;
      if (q.park) { if (this.zapalone.length < 9) { const t = los(Math.hypot(q.x - x, q.z - z)), p = pancer.zParkingu(q); if (p) this.podpal(p, t, st, e.moj); } continue; }
      if (q.drzewo) { if (drz++ < 4 && !this.pnie.some(p => p.q === q)) { const t = losuj(4, 8), gr = terenPod(q.x, q.z); ogien.zapal(q.x, gr + .3, q.z, 1.3, t + 7, losuj(0, .5)); ogien.zapal(q.x, gr + 3, q.z, 1.7, t, losuj(.2, .9)); this.pnie.push({ q, t, K: Math.atan2(q.z - z, q.x - x) }); } continue; }
      if (q.w === undefined) continue; /* najbliższy punkt ściany albo płotu */
      const c = Math.cos(q.k || 0), s = Math.sin(q.k || 0), A = kl((x - q.x) * c + (z - q.z) * s, -q.w / 2, q.w / 2), X = q.x + c * A, Z = q.z + s * A, l = Math.hypot(x - X, z - Z) || 1, nx = (x - X) / l, nz = (z - Z) / l, gr = terenPod(X, Z);
      if (jestMurem(q)) { if (l < .8 || mur++ > 2) continue; skutki.mur(q, X, Z, nx, nz, st ? 5 : 13, 0x1d1a17); ogien.zapal(X + nx * .5, gr + .2, Z + nz * .5, st ? 1 : 1.7, losuj(9, 18), losuj(.1, .6)); }
      else if ((q.plot || q.niski || q.siatka) && plot++ < 3) ogien.zapal(X, gr + .1, Z, 1, losuj(7, 13), losuj(.2, .9));
    }
  },
  podpal(p, za, st, moj) {
    if (p.rozw || p.vr || p.plonie || this.zapalone.length > 9 || wspolny.cudze(p, moj, this.kto)) return; if (p.obcy) wspolny.wez(p); p.plonie = true; this.zapalone.push({ p, t: za, st, moj, od: this.kto }); if (!ruch.auta.includes(p)) return;
    if (!p.wrak) { const v = (p.v || 0) * .6; rozbij(p, { vx: Math.cos(p.k) * v, vz: Math.sin(p.k) * v, om: rozrzut(.4) }, 0, 0); } p.wrak.zostaje = true;
  },
  /* płonące auto: wybuch jak z baku, dużo mniejszy niż pocisk */
  wybuchAuta(Q) {
    const p = Q.p, x = p.x, z = p.z, gr = terenPod(x, z); this.kto = Q.od; this.ogienZBaku(p);
    this.zniszcz(p, x + rozrzut(1.2), z + rozrzut(1.2), undefined, .5, Q.moj, true); for (const o of ruch.piesi) { if (!o.jest || o.upadek || o.x === undefined) continue; const ax = o.x - x, az = o.z - z, l = Math.hypot(ax, az) || 1; if (l < 2.6) powalPieszego(o, ax / l * 5, az / l * 5, { x, z, k: 0, dl: 1, sz: 1, v: 0, czolg: true }); } if (Q.st < 2) this.sasiedzi(x, gr + .8, z, 3, { auto: p, moj: Q.moj }, Q.st + 1);
  },
  ogienZBaku(p) {
    const x = p.x, z = p.z, gr = terenPod(x, z), d = Math.hypot(x - gracz.x, z - gracz.z), gl = kl(1 - d / 220, 0, 1) ** 1.4; if (gl) dzwiek.huk(gl * .55, .7); gra.wstrzas = Math.max(gra.wstrzas || 0, .5 * kl(1 - d / 70, 0, 1)); ogien.wybuch(x, p.G.position.y + .8, z, gr, 4.4); this.odpryski(x, gr + .8, z, .5); this.plama(x, z, 2.5);
  },
  /* wrak znika, a auto z parkingu stoi znowu całe na swoim miejscu */
  zabierz(p) {
    const i = this.wraki.indexOf(p); if (i >= 0) this.wraki.splice(i, 1); this.loty = this.loty.filter(L => L.p !== p); zweglony(p.G, false); if (ruch.auta.includes(p)) { usun(p); return; }
    if (p.zgZ) { p.zgZ.napraw(); p.zgZ = null; } if (p.G.userData.t) wyklep(p.G.userData); p.rozw = false; if (!p.dom0) { p.usuniety = true; scena.remove(p.G); pancer.lista.delete(p); return; } [p.x, p.z, p.k] = p.dom0; p.G.position.set(p.x, p.dom0[3], p.z); p.G.rotation.set(0, -p.k, 0, 'YXZ'); p.trwaly = true;
  },
  /* auta rozwalone przez gracza, którego już nie ma, też się naprawiają */
  poGosciach(sa) { for (const p of [...this.wraki]) if (p.od && !sa.has(p.od)) this.zabierz(p); },
  /* auto z miasta: wylatuje w górę, spada zgniecione i czarne i tak już zostaje */
  zniszcz(p, x, z, k, sila, moj, bak) {
    if (!wspolny.zSieci) { if (wspolny.cudze(p, moj, this.kto)) return; if (p.obcy && !p.rozw && !p.vr) wspolny.wez(p); }
    const U = p.G.userData; let ax = p.x - x, az = p.z - z; { const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; } if (k !== undefined) { ax = ax * .4 + Math.cos(k); az = az * .4 + Math.sin(k); } if (p.vr) { przewrocRower(p, ax * 7, az * 7, { x, z, k: 0, dl: 1, sz: 1, v: 0 }); return; } if (p.rozw) return; p.rozw = true; p.od = this.kto; p.napT = moj && (gracz.bean || gracz.mgs) ? NAPRAWA : 0; if (moj && !p.zgZ) pancer.zgniecione++;
    const duze = !(U.t && U.t.S && p.dl < 5.7), blacha = blachaP(p), V = (duze ? 2.2 : 5.5) * sila; if (ruch.auta.includes(p)) { if (!p.wrak) rozbij(p, { vx: 0, vz: 0, om: 0 }, 0, 0); Object.assign(p.wrak, { zgn: true, trwaly: true, zostaje: true, kier: true, fi: 0, rv: 0, om: 0, vx: 0, vz: 0, wraca: 0, sila: 12.5, t: 0 }); p.v = 0; } else p.trwaly = true; for (const n of ['refl', 'snop', 'stop', 'wst', 'lewy', 'prawy']) if (U[n]) U[n].visible = false;
    if (blacha) { this.gniec(p.zgZ || (p.zgZ = new Zgniot(p)), duze ? .74 : .66); odpadaZAuta(U, p, x, z, ax, az, 16, ax * 6, az * 6); } zweglony(p.G, true); p.ogT = 0; this.wraki.push(p); this.loty.push({ p, y: 0, y0: p.G.position.y, vy: (duze ? 3.4 : 7.5 + Math.random() * 3.5) * Math.sqrt(sila), vx: ax * V, vz: az * V, om: rozrzut(duze ? .3 : 1.6), ob: duze ? 0 : Math.random() < .5 ? -1 : 1, t: 0 }); { const L = this.loty[this.loty.length - 1]; L.T = 2 * L.vy / 9.81; } wspolny.wybuchlo(p, x, z, k, sila, bak);
    if (this.wraki.length > WRAKOW) { let j = -1, m = 120; this.wraki.forEach((q, i) => { if (q.obcy) return; const d = Math.hypot(q.x - gracz.x, q.z - gracz.z); if (d > m) { m = d; j = i; } }); if (j >= 0) { const q = this.wraki.splice(j, 1)[0]; if (ruch.auta.includes(q)) usun(q); else { q.usuniety = true; if (q.zgZ) q.zgZ.napraw(); scena.remove(q.G); pancer.lista.delete(q); } } }
  },
  gniec(Z, h) { for (let i = 0; i < Z.C.length; i++) { Z.C[i] = Math.min(Z.C[i], Math.max(.16, Z.H[i] * (h + .13 * Math.sin(i * 1.7) + .1 * Math.sin(i * .37)))); Z.T[i] = Math.max(Z.T[i], .6); } Z.brud = true; Z.ile = Math.max(Z.ile, 40); },
  lec(L, dt) {
    const p = L.p; if (p.usuniety || !p.G.parent) return true; L.t += dt; L.y += L.vy * dt; L.vy -= 9.81 * dt; const X = p.x + L.vx * dt, Z = p.z + L.vz * dt; if (przeszkodyPrzy(X, Z).some(q => !q.r && !q.park && (q.dom || jestMurem(q)) && wypchnij(q, X, Z, p.sz / 2))) L.vx = L.vz = 0; else { p.x = X; p.z = Z; } p.k = kat(p.k + L.om * dt); let kon = false;
    if (L.y <= 0 && L.vy < 0) { L.y = 0; const d = Math.hypot(p.x - gracz.x, p.z - gracz.z), gl = kl(1 - d / 110, 0, 1); if (gl) { dzwiek.zgniot(gl); gra.wstrzas = Math.max(gra.wstrzas || 0, .4 * gl); } for (let i = 0; i < 12; i++) czastka(p.x + rozrzut(1.6), L.y0 + .2, p.z + rozrzut(1.6), rozrzut(3), losuj(.3, 1.6), rozrzut(3), losuj(.7, 1.6), .5, 2.2, K_KURZ, .3, 0, 1.4); iskry(p.x, L.y0 + .2, p.z, 0, 0, 5); if (L.vy < -3) { L.vy *= -.2; L.vx *= .4; L.vz *= .4; L.om *= .3; L.ob = 0; } else kon = true; }
    const gr = swiat.miasto.visible && !p.sE ? grunt(p.x, p.z) : L.y0; p.G.position.set(p.x, gr + L.y, p.z); p.G.rotation.set(L.ob ? L.ob * TAU * kl(L.t / L.T, 0, 1) : 0, -p.k, 0, 'YXZ'); return kon;
  },
  /* płomienie i dym nad wrakiem */
  pali(x, y, z, t, dl) { if (t > 75) return; if (t < (dl || 34)) ogien.plomien(x, y + .5, z, 1.25, kl(((dl || 34) - t) / 8, .2, 1)); else if (Math.random() < .5) czastka(x + rozrzut(.7), y + .9, z + rozrzut(.7), rozrzut(.4) + .4, losuj(1.4, 2.8), rozrzut(.4), losuj(1.8, 3.6), .45, 2.9, losEl(K_SADZA), .24, -.35, .4); },
  /* ---------- trafiony gracz ---------- */
  trafiony(kto, opis) {
    if (gracz.pieszo) { pieszo.upadnij(losuj(-4, 4), losuj(-4, 4), 5); return; }
    const g = gracz; if (this.roz || this.oslona > 0 || gra.stan !== 'jazda' || naPlacu() || gra.lekcja.egzamin) return; this.roz = { t: NAPRAWA, w: 0, G: g.G, czolg: !!g.czolg || !!g.heli }; if (!g.czolg && !g.heli) { const nowy = !czolg.zg; if (nowy) { czolg.zg = new Zgniot(g); if (gra.kamera === 'kabina') kabina.wytnij(czolg.zg.M.geometry, g.G.userData.t); } this.gniec(czolg.zg, .7); }
    zweglony(g.G, true); g.v *= .2; gra.wstrzas = Math.max(gra.wstrzas || 0, 1.4); ui.komunikat(opis || [(kto || 'Czołg') + ' trafia Cię pociskiem!', 'Naprawa potrwa 5 sekund.'], 'zle', 4600); if (g.heli) heli.spadnij();
  },
  napraw() {
    const R = this.roz; if (!R) return; this.roz = null; zweglony(R.G, false); wiezaCzolgu(R.G, null); if (!R.czolg) pancer.napraw(); if (gracz.heli) heli.wstan(); this.oslona = 2.5; const g = gracz; if ([...ruch.goscie, ...ruch.auta].some(p => Math.abs(p.x - g.x) < 14 && Math.abs(p.z - g.z) < 14 && styk(g, p))) ustawNaPasie(); if (gra.stan === 'jazda') { ui.komunikat('Naprawione. Jedziesz dalej.', 'ok', 2600); dzwiek.dobrze(); }
  },
  /* ile jeszcze do naprawy: po trafieniu albo po zgnieceniu */
  czeka() { return this.roz ? Math.max(1, Math.ceil(this.roz.t)) : czolg.zg && !czolg.stan && gra.stan === 'jazda' && !gracz.czolg ? Math.max(1, Math.ceil(NAPRAWA - pancer.zgT)) : 0; },
  /* ---------- strzały innych graczy ---------- */
  doPaczki() { return [Math.round(pancer.wz * 100) / 100, ...(this.ost || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])]; },
  odGoscia(q, p) {
    q.wzL = p[11]; const [nr, t0, x, y, z, k, vy, stan, X, Y, Z, of] = p.slice(12); if (!nr || p[10] !== razem.gdzie() || Math.abs(x) > 2e4 || Math.abs(z) > 2e4 || Math.abs(X) > 2e4 || Math.abs(Z) > 2e4) return; const wiek = (razem.teraz() - t0) / 1000, d = Math.hypot(x - gracz.x, z - gracz.z);
    if (q.strzN !== nr) { q.strzN = nr; q.strzS = 0; if (wiek > 5) { q.strzS = 9; return; } if (!stan && d < 500) { const P = { x, y, z, k, vy: kl(vy, -40, 40), t: 0, nr, q, m: this.model() }; this.pociski.push(P); this.odrzut(P, kl(1 - d / 300, 0, 1) ** 1.4); const h = kl(wiek, 0, .5); P.x += Math.cos(k) * POCISK.v * h; P.z += Math.sin(k) * POCISK.v * h; P.m.position.set(P.x, P.y, P.z); } }
    if (!stan || q.strzS) return; q.strzS = 1; const P = this.pociski.find(e => e.q === q && e.nr === nr); if (P) this.zdejmij(P); if (gra.stan !== 'jazda') return; if (Math.hypot(X - gracz.x, Z - gracz.z) < 500) { let dom = null; if (stan === 2) for (const a of [0, -3, 3]) for (const b of [0, -3, 3]) for (const e of przeszkodyPrzy(X + a, Z + b)) if (!dom && e.dom && wypchnij(e, X, Z, 2.5)) dom = e.dom; this.wybuch(X, Y, Z, k, { stan, dom, moj: false, od: nrGracza(q.id) }); }
    if (of) { if (of === nrGracza(razem.id)) this.trafiony(q.rej); else { const o = razem.goscie.find(e => nrGracza(e.id) === of); if (o && !moceR.tarcza(o)) o.rozT = 1.8; } }
  },
  /* tak widać innego gracza, którego ktoś rozwalił */
  gosc(q, dt, dym) {
    q.rozT = (q.rozT || 0) - dt; const tak = !!q.wrakF || q.rozT > 0; if (q.rozG && (q.rozG !== q.G || !tak)) { zweglony(q.rozG, false); wiezaCzolgu(q.rozG, null); q.rozG = null; } if (!tak || !q.G.visible) return; if (!q.rozG) { q.rozG = q.G; q.rozW = 0; zweglony(q.G, true); } q.rozW += dt; if (q.czolg) wiezaCzolgu(q.G, q.rozW); if (dym && q.d < 150) this.pali(q.x, q.G.position.y + (q.czolg ? .9 : 0), q.z, q.rozW);
  },
  /* ---------- co klatkę ---------- */
  klatka(dt) {
    ogien.krok(dt); this.ogT -= dt; const dym = dt > 0 && this.ogT <= 0; if (dym) this.ogT = .075; for (const b of this.blaski) { if (b.t > 1) continue; b.t += dt * b.te; const t = Math.min(1, b.t), r = b.r * (.55 + .6 * Math.sqrt(t)); b.m.scale.set(r, r, 1); b.m.material.opacity = (1 - t) ** 1.4; if (b.t > 1) b.m.visible = false; }
    for (const q of razem.goscie) this.gosc(q, dt, dym); for (let i = this.wraki.length - 1; i >= 0; i--) { const p = this.wraki[i]; if (p.usuniety || !p.G.parent) { zweglony(p.G, false); this.wraki.splice(i, 1); continue; } p.ogT += dt; if (dym && Math.hypot(p.x - gracz.x, p.z - gracz.z) < 140) this.pali(p.x, p.G.position.y, p.z, p.ogT); }
    if (dym) for (const Q of this.zapalone) if (Math.hypot(Q.p.x - gracz.x, Q.p.z - gracz.z) < 200) ogien.plomien(Q.p.x, Q.p.G.position.y + .85, Q.p.z, 1.1, 1);
    if (this.roz) { const R = this.roz; R.w += dt; if (R.czolg) wiezaCzolgu(R.G, R.w); if (dym) { const o = R.czolg ? 0 : 1.5; this.pali(gracz.x + Math.cos(gracz.k) * o, (gracz.wys || 0) + (R.czolg ? .9 : 0), gracz.z + Math.sin(gracz.k) * o, R.w); } } this.kop = Math.max(0, this.kop - dt * 3.4); if (gracz.czolg && !this.roz) { const W = gracz.G.userData.cz.W, k = this.kop * this.kop; W.position.set(-.15 - .34 * k * Math.cos(pancer.wz), 0, .34 * k * Math.sin(pancer.wz)); }
    const H = ui.$('hud'), cz = !!gracz.czolg, sl = cz || gracz.heli ? 'Strzał' : gracz.pieszo ? (pieszo.hul ? 'Hamuj' : 'Bieg') : gracz.bean ? 'Rakiety' : gracz.mgs ? 'Sprint' : gracz.johnny ? 'Turbo' : gracz.patrol ? 'Nitro' : 'Ręczny'; if (this.hudC !== cz) { this.hudC = cz; H.classList.toggle('czolg', cz); } if (this.napis !== sl) ui.$('d-recz').textContent = this.napis = sl;
    const C = this.celownik(), w = this.gotowe(); C.visible = w && !!this.cp; if (!w) { this.cp = null; return; } if (this.n++ % 3 === 0 || !this.cp) { const P = this.namierz(this.wylot()), c = Math.cos(P.k) * 1.6, s = Math.sin(P.k) * 1.6, h = 1.6 / POCISK.v; let e = null; for (let i = 0; i < 110 && !e; i++) { P.x += c; P.z += s; P.vy -= POCISK.g * h; P.y += P.vy * h; e = this.sprawdz(P, true); } this.cp = [P.x, Math.max(P.y, .5), P.z]; if (!C.visible) C.position.set(...this.cp); }
    const f = Math.min(1, dt * 16 + .02); C.position.x += (this.cp[0] - C.position.x) * f; C.position.y += (this.cp[1] - C.position.y) * f; C.position.z += (this.cp[2] - C.position.z) * f; const r = kl(kamera.position.distanceTo(C.position) * .05, .5, 9); C.scale.set(r, r, 1); C.material.opacity = this.prze > 0 ? .28 : .85;
  },
  /* nowa jazda albo wyjście ze świata: wszystko znowu całe */
  czysc() {
    ogien.czysc();
    if (this.roz) { zweglony(this.roz.G, false); wiezaCzolgu(this.roz.G, null); this.roz = null; } for (const P of this.pociski.slice()) this.zdejmij(P); for (const p of this.wraki) { zweglony(p.G, false); p.G.rotation.x = 0; p.rozw = false; } for (const Q of this.zapalone) Q.p.plonie = false; this.zapalone = []; this.domino = []; this.pnie = []; this.kto = 0; this.wraki = []; this.loty = []; this.ost = null; this.prze = this.oslona = this.kop = 0; for (const p of this.plamy) p.visible = false; for (const b of this.blaski) { b.t = 2; b.m.visible = false; } if (this.cel) this.cel.visible = false; this.cp = null;
  }
};
