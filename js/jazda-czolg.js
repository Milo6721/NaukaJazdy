/* ============================================================
   CZOŁG MODE — ukryta dźwignia w ustawieniach, obok Racing mode.
   Po wpisaniu kodu jeździ się czołgiem: zgniata auta (na parkingach
   też), przewraca drzewa i kruszy ściany. Sam jest wolniejszy, a
   w multiplayerze rozpędza się tak samo jak auto.
   ============================================================ */
'use strict';
const KOD_CZOLGU = '0000';
Object.assign(OSIAGI, {
  czolg: { moc: 62, gran: 4.2, mu: 1.05, prz: 1, ciag: .1, opor: .0062, zm: 1, trawa: .25 },
  czolgRazem: { moc: 200, gran: 8.8, mu: 1.12, prz: 1, ciag: .128, opor: .0009, zm: 1.2, trawa: .25 }
});
/* bryła czołgu udająca auto gracza: te same pola co w zrobAuto, ale blacha się nie gnie */
function zrobWozCzolgu(A) {
  const G = new THREE.Group(), g0 = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) g0.setAttribute(k, new THREE.BufferAttribute(new Float32Array(3 * n), n));
  const N = new THREE.Mesh(g0, MATP.lakier), cz = zrobCzolg(); N.add(cz); G.add(N); const U = G.userData = { t: { kolo: .34, dl: CZG.dl, sz: CZG.sz, sr: .6, pas: 1.6, tabl: [[3.6, 1.12, 1], [-3.7, 1.02, -1]] }, dl: CZG.dl, sz: CZG.sz, kola: [], nadwozie: N, kol: 0x5c6345, cz: cz.userData, pancerny: true };
  const para = (m, x, y, z, w, h, d) => { const s = swiatlo(m, [[x, y, -z, w, h, d], [x, y, z, w, h, d]]); N.add(s); return s; }, jedno = (m, z) => { const s = swiatlo(m, [[-3.665, 1.5, z, .03, .07, .2], [3.42, 1.5, z * .92, .05, .06, .14]]); N.add(s); return s; }; U.stop = para(MATP.stop, -3.665, 1.4, 1.52, .03, .1, .22); U.wst = para(MATP.wst, -3.665, 1.3, 1.52, .03, .06, .18); U.refl = para(MATP.reflektor, 3.41, 1.36, 1.28, .02, .13, .13); U.lewy = jedno(MATP.kier, -1.52); U.prawy = jedno(MATP.kier, 1.52);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 26), MATP.snop); s.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); s.position.set(CZG.dl / 2 + 12.6, .05, 0); s.visible = false; s.renderOrder = 3; U.snop = s; G.add(s);
  if (A) for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A.userData[k]; G.visible = false; return G;
}
/* czy da się po tym przejechać: zwykłe auta tak, autobus, ciężarówka i tramwaj nie */
const doZgniecenia = p => p && p.G && p.G.userData.t && p.G.userData.t.S && p.dl < 5.7 && !p.vr && !(p.wrak && !p.wrak.zgn && Math.cos(p.wrak.fi) < .8);

/* ---------- jeden czołg i wszystko, po czym właśnie jedzie ---------- */
class Walec {
  constructor(w) { Object.assign(this, { w, cele: [], y: 0, nach: 0, hP: 0, hT: 0, hS: 0, dzT: 0 }); }
  uklad(e) { const w = this.w, p = e.p, zw = w.v < -.2 ? -1 : 1, c = Math.cos(p.k), s = Math.sin(p.k), C = Math.cos(w.k) * zw, S = Math.sin(w.k) * zw; return (X, Z) => { const a = p.x + c * X - s * Z - w.x, b = p.z + s * X + c * Z - w.z; return [a * C + b * S, -a * S + b * C]; }; }
  dotyka(e, M) { const L = e.p.dl / 2, h = e.p.sz / 2; for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const [x, z] = M(i / 4 * L, j / 2 * h); if (Math.abs(x) < 3.45 && Math.abs(z) < 1.82) return true; } return false; }
  /* auto wchodzi pod gąsienice; Z to jego zgniatana blacha */
  najedz(p, ofiara) {
    let e = this.cele.find(q => q.p === p); if (e) return e; const w = this.w, V = Math.abs(w.v), c = Math.cos(w.k) * Math.sign(w.v || 1), s = Math.sin(w.k) * Math.sign(w.v || 1), nowy = ofiara ? !czolg.zg : !p.zgZ, Z = ofiara ? czolg.zg || (czolg.zg = new Zgniot(p)) : p.zgZ || (p.zgZ = new Zgniot(p)), [px, pz] = punktStyku(w, p), W = p.wrak, vx = W ? W.vx : Math.cos(p.k) * (p.v || 0), vz = W ? W.vz : Math.sin(p.k) * (p.v || 0);
    this.cele.push(e = { p, Z, ofiara, t: 0, vx: ofiara ? 0 : vx * .3 + c * V * .42, vz: ofiara ? 0 : vz * .3 + s * V * .42, om: ofiara ? 0 : kl(((px - p.x) * s - (pz - p.z) * c) * -V * .06, -1.6, 1.6) }); if (!nowy) return e;
    const d = Math.hypot(w.x - gracz.x, w.z - gracz.z), gl = kl(1 - d / 90, 0, 1); if (gl > 0) { dzwiek.zgniot(gl); if (gl > .3) dzwiek.szklo(); iskry(px, .7, pz, c, s, 9); for (let i = 0; i < 26; i++) czastka(p.x + rozrzut(.9), losuj(.8, 1.3), p.z + rozrzut(.9), rozrzut(3) + c * V * .3, losuj(1, 4), rozrzut(3) + s * V * .3, losuj(.6, 1.2), .035, .02, K_SZKLO, .9, 9, .3); odpadaZAuta(p.G.userData, p, px, pz, c, s, 15, c * V * .5, s * V * .5); }
    if (w === gracz || ofiara) gra.wstrzas = Math.max(gra.wstrzas || 0, .35 + V * .012); return e;
  }
  krok(dt) {
    const w = this.w, V = Math.abs(w.v), zw = w.v < -.2 ? -1 : 1; let p1 = 0, t1 = 0, sr = 0, dot = false, ub = 0; this.dzT -= dt;
    for (let i = this.cele.length - 1; i >= 0; i--) {
      const e = this.cele[i], p = e.p; if (p.usuniety || !p.G) { this.cele.splice(i, 1); continue; } e.t += dt; if (!e.ofiara) this.przesun(e, dt); const M = this.uklad(e), d = Math.hypot(p.x - w.x, p.z - w.z); if (d > 6.4 + p.dl / 2 && e.t > .3) { this.cele.splice(i, 1); continue; } if (e.dot = this.dotyka(e, M)) { dot = true; ub += e.Z.prasuj(M, this.hS, this.nach * zw); p1 = Math.max(p1, e.Z.podpora(M, .5, 2.5)); t1 = Math.max(t1, e.Z.podpora(M, -2.5, -.5)); sr = Math.max(sr, e.Z.podpora(M, -.5, .5)); }
    }
    const f = Math.min(1, dt * (dot ? 6 + V * 1.1 : 5)), m = Math.max(0, sr - (p1 + t1) / 2); this.hP += (p1 + (dot ? m : 0) - this.hP) * f; this.hT += (t1 + (dot ? m : 0) - this.hT) * f; if (zw < 0) { this.nach += (kl((this.hT - this.hP) / 4.1, -.28, .28) - this.nach) * Math.min(1, dt * 8); } else this.nach += (kl((this.hP - this.hT) / 4.1, -.28, .28) - this.nach) * Math.min(1, dt * 8);
    this.hS = this.y = kl((this.hP + this.hT) / 2 * .97, 0, .8); if (Math.abs(this.nach) < .0005 && this.y < .002) this.nach = this.y = this.hS = 0; this.dot = dot; if (ub > .5 && this.dzT <= 0) { this.dzT = losuj(.12, .26); const gl = kl(1 - Math.hypot(w.x - gracz.x, w.z - gracz.z) / 80, 0, 1); if (gl) { dzwiek.zgniot(gl * losuj(.4, .8)); const q = this.cele.find(e => e.dot); if (q) iskry(q.p.x + rozrzut(1), .25, q.p.z + rozrzut(1), 0, 0, 5); } } return ub;
  }
  /* uderzone auto czołg jeszcze kawałek pcha przed sobą, a potem trzyma je w miejscu */
  przesun(e, dt) {
    const p = e.p, h = Math.exp(-dt * (e.dot ? 5 : 2.4)); e.vx *= h; e.vz *= h; e.om *= Math.exp(-dt * 3); const v = Math.hypot(e.vx, e.vz); if (v < .05) return; p.x += e.vx * dt; p.z += e.vz * dt; p.k = kat(p.k + e.om * dt); for (const [x, z, r] of kola3(p)) for (const q of przeszkodyPrzy(x, z)) { if (q.znak || q.park || q.r) continue; const n = wypchnij(q, x, z, r * .8); if (n) { p.x += n[0]; p.z += n[1]; e.vx = e.vz = e.om = 0; } } p.G.position.x = p.x; p.G.position.z = p.z; p.G.rotation.y = -p.k; if (p.wrak) { p.wrak.vx = e.vx; p.wrak.vz = e.vz; }
  }
  /* koła jezdne czołgu dociskają się do tego, co pod nimi */
  zawies(U, dt) { const w = this.w, C = Math.cos(w.k), S = Math.sin(w.k); for (const [s, z] of [[0, -CZG.gas], [1, CZG.gas]]) for (let i = 0; i < 7; i++) { let h = 0; for (const e of this.cele) { const p = e.p, c = Math.cos(p.k), q = Math.sin(p.k), wx = w.x + C * CZG.kola[i] - S * z - p.x, wz = w.z + S * CZG.kola[i] + C * z - p.z, X = wx * c + wz * q, Y = -wx * q + wz * c; if (Math.abs(X) < e.Z.L - .1 && Math.abs(Y) < e.Z.h) h = Math.max(h, e.Z.z(e.Z.C, X, Y)); } const cw = this.y || h ? kl(h - (this.y + Math.sin(this.nach) * CZG.kola[i]), -.2, .12) : 0; U.wys[s][i] += (cw - U.wys[s][i]) * Math.min(1, dt * 12); } }
}

const pancer = {
  zgniecione: 0, moj: null, obce: new Map(), lista: new Set(), padaja: [], odsun: [], dy: 0, dn: 0, wz: 0, zgT: 0, glos: 0,
  moze() { const L = gra.lekcja; return !!(zapis.ust.czolg && zapis.ust.czolgKod) && !heli.moze() && !L.egzamin && !L.szalona && !naPlacu() && !['gorka', 'kontrola', 'parking', 'zawracanie', 'garaz'].includes(gra.typ); },
  model() { if (!this.G) scena.add(this.G = zrobWozCzolgu(gracz.zwykle)); return this.G; },
  przesiadka(tak) {
    const g = gracz; if (!!g.czolg === tak) return; this.przed(); if (tak) { if (g.sport) g.tryb(false); g.G.userData.wnetrze.visible = false; this.moj = new Walec(g); g.czolg = true; g.wysC = 1.55; g.manual = false; g.zamien(this.model(), OSIAGI.czolg); } else { g.czolg = false; g.wysC = 0; g.zamien(g.zwykle, OSIAGI.zwykle); this.moj = null; dzwiek.czolg(0); }
  },
  /* na starcie jazdy i po przestawieniu dźwigni w pauzie */
  ustaw(start) { if (start) this.czysc(); if (!heli.moze()) heli.ustaw(start); const m = this.moze(), byl = !!gracz.czolg; this.przesiadka(m); if (start) this.zgniecione = 0; if (!start && byl !== m) { gracz.manual = !m && zapis.ust.skrzynia === 'man'; gracz.wsteczny = false; gracz.bieg = gracz.nowy = 1; gracz.G.visible = true; dymTrybu(gracz); ustawKamere(gra.kamera); } if (m && (start || !byl)) ui.komunikat(['Czołg mode', ui.dotyk() ? 'Przycisk „Strzał” odpala działo.' : 'Spacja odpala działo.'], 'ok', 4500); if (heli.moze()) heli.ustaw(start); },
  /* wszystko wraca na swoje miejsce: drzewa, zaparkowane auta i mój samochód */
  czysc() {
    dzialo.czysc(); this.napraw(); this.przed(); zawal.odNowa(); burzenie.odNowa(); for (const p of this.lista) { p.usuniety = true; if (p.zgZ) { p.zgZ.napraw(); p.zgZ = null; } scena.remove(p.G); } this.lista.clear(); for (const o of this.odsun) o(); this.odsun = []; this.padaja = []; if (this.pule) for (const P of this.pule.values()) { P.l.length = 0; P.im.count = 0; P.im.visible = false; } this.obce.clear(); if (this.moj) this.moj = new Walec(gracz); for (const S of swiatyDrzew) S.x = 1e9; lodz.zmiana = true;
  },
  /* ---------- fizyka ---------- */
  przed() { gracz.wys = (gracz.wys || 0) - this.dy; gracz.pochyl = (gracz.pochyl || 0) - this.dn; this.dy = this.dn = 0; },
  krok(dt) {
    zawal.krok(dt); const g = gracz; if (g.czolg) {
      g.os = razem.jest() || razem.goscie.length ? OSIAGI.czolgRazem : OSIAGI.czolg; g.uszk = 0; const W = this.moj, V = Math.abs(g.v); this.szukaj(W); const ub = W.krok(dt); if (ub > .02 && V > 2) g.v -= Math.sign(g.v) * Math.min(V * .4, (.9 + V * .12) * dt * 3); this.dy = W.y + (g.falaY || 0); this.dn = W.nach + (g.falaP || 0); g.wys = (g.wys || 0) + this.dy; g.pochyl = (g.pochyl || 0) + this.dn; czolg.dym.call(this.ruraD = Object.assign(this.ruraD || {}, { x: g.x, z: g.z, k: g.k, v: g.v }), dt, .5 + g.gaz * .8);
      const cel = -(st.obejrz || 0) * 1.5 + (st.wstecz ? Math.PI : 0) - g.skret * .55; this.wz += kl(kat(cel - this.wz), -1.1 * dt, 1.1 * dt); const w = this.G.userData.cz; w.W.rotation.y = this.wz; w.W.rotation.z = Math.sin(gra.czas * 21) * .0012 * (1 + V * .1);
    } else if (czolg.zg && !czolg.stan) this.zgnieciony(dt);
    for (const q of ruch.goscie) if (q.czolg) { let W = this.obce.get(q.id); if (!W || W.w !== q) this.obce.set(q.id, W = new Walec(q)); this.szukaj(W, dt); W.krok(dt); for (const [x, z, r] of kola3(q)) for (const e of [...przeszkodyPrzy(x, z)]) if (Math.abs(q.v) > .8 && (e.dom || e.drzewo || !e.znak && burzenie.da(e, 1)) && !e.park && wypchnij(e, x, z, r * .94 + (e.drzewo || e.krzak ? .3 : 0))) this.taranuj(e, x, z, q); }
    dzialo.krok(dt); for (const p of this.lista) if (!p.trwaly && Math.hypot(p.x - g.x, p.z - g.z) > 190) { p.usuniety = true; scena.remove(p.G); if (p.zgZ) p.zgZ.napraw(); this.lista.delete(p); }
  },
  szukaj(W) {
    const w = W.w, V = Math.abs(w.v), blisko = p => Math.abs(p.x - w.x) < 8 && Math.abs(p.z - w.z) < 8, moj = w === gracz;
    for (const p of ruch.auta) if (blisko(p) && doZgniecenia(p) && !W.cele.some(e => e.p === p) && (V > .5 || p.zgZ) && styk(w, p) && (moj || p.wrak && p.wrak.zgn || !wspolny.dzieli(w))) { const nowy = !p.zgZ; if (moj && p.obcy && !(p.wrak && p.wrak.zgn)) wspolny.wez(p); if (!p.wrak) rozbij(p, { vx: 0, vz: 0, om: 0 }, 0, 0); Object.assign(p.wrak, { zgn: true, fi: 0, rv: 0, om: 0, wraca: 0, zostaje: true, sila: Math.max(p.wrak.sila || 0, gra.crash ? 12.5 : 7) }); if (p.G.rotation.x) p.G.rotation.x = 0; W.najedz(p); if (moj && nowy) this.zgniecione++; }
    for (const p of this.lista) if (blisko(p) && !W.cele.some(e => e.p === p) && styk(w, p)) W.najedz(p);
    const byly = new Set(); for (const [x, z] of kola3(w)) for (const q of przeszkodyPrzy(x, z)) { if (!q.park || byly.has(q)) continue; byly.add(q); if (V > .5 && styk(w, { x: q.x, z: q.z, k: q.k, dl: q.w, sz: q.d })) { const p = this.zParkingu(q); if (p) { W.najedz(p); if (moj) this.zgniecione++; if (Math.hypot(p.x - gracz.x, p.z - gracz.z) < 60) setTimeout(() => { if (gra.stan === 'jazda') dzwiek.klaks(12); }, 500); } } }
    for (const q of razem.goscie) if (q !== w && q.twardy && !q.czolg && !q.heli && blisko(q) && !W.cele.some(e => e.p === q) && V > .5 && styk(w, q)) { const nowy = !q.zgZ; W.najedz(q); q.zgT = 2.2; if (moj && nowy) { this.zgniecione++; razem.powiedz('Zgniatasz: ' + q.rej); } }
    if (!moj && gracz.heli) { if (!gracz.duch && blisko(gracz) && V > .5 && styk(w, gracz)) dzialo.trafiony(w.rej, [w.rej + ' taranuje Twój helikopter!', 'Naprawa potrwa 5 sekund.']); }
    else if (!moj && !gracz.czolg && !gracz.duch && blisko(gracz) && !W.cele.some(e => e.p === gracz) && V > .5 && styk(w, gracz)) { const nowy = !czolg.zg; W.najedz(gracz, true); if (nowy) { this.zgT = 0; if (gra.kamera === 'kabina') kabina.wytnij(czolg.zg.M.geometry, gracz.G.userData.t); gracz.v *= .3; ui.komunikat([w.rej + ' zgniata Cię czołgiem!', 'Naprawa potrwa 5 sekund.'], 'zle', 4600); } }
  },
  /* auto stojące na parkingu staje się zwykłą bryłą, którą można zgnieść */
  zParkingu(q) {
    let G, y = 0; if (q.c && q.c.parking) { const l = q.c.parking, i = l.findIndex(e => Math.abs(e[0] - q.x) < .02 && Math.abs(e[1] - q.z) < .02); if (i < 0) return null; const [a, b, k, h] = l.splice(i, 1)[0], t = Math.floor(Math.abs(Math.sin(a * 12.9 + b * 78.2)) * 997) % L_TYPY.length; G = zrobAuto(L_TYPY[t], L_KOLA[t]); G.position.set(a, y = h || 0, b); G.rotation.y = -k; scena.add(G); this.odsun.push(() => { l.push([a, b, k, h]); }); lodz.zmiana = true; }
    else { const i = autaParking.findIndex(a => Math.abs(a.position.x - q.x) < .02 && Math.abs(a.position.z - q.z) < .02); if (i < 0) return null; G = autaParking.splice(i, 1)[0]; y = G.position.y; }
    const x = q.x, U = G.userData, p = { G, x, z: q.z, k: -G.rotation.y, dl: U.dl, sz: U.sz, v: 0, y, stoi: true, dom0: [x, q.z, -G.rotation.y, y] }; q.x += 1e5; this.odsun.push(() => { q.x = x; }); G.rotation.order = 'YXZ'; this.lista.add(p); return p;
  },
  /* co dla czołgu jest za słabe, żeby go zatrzymać */
  miekki(q) {
    const g = gracz, V = Math.abs(g.v); if (g.czolg) return !!(q.park || q.drzewo || q.dom && V > .8 || !q.znak && burzenie.da(q)); if (q.krzak) return V > 3;
    return !!gra.crash && !q.znak && !q.park && (q.drzewo ? q.r < .2 && V > 8 : V > (q.plot || q.niski ? 7 : 9) && burzenie.da(q));
  },
  /* o ile wcześniej niż sam pień zaczepia się korona */
  korona(q) { return q.krzak ? .3 : q.drzewo && gracz.czolg ? .3 : 0; },
  /* najechane drzewo i latarnia padają, płot się rozrywa, a ławka zostaje wgnieciona w ziemię */
  taranuj(q, px, pz, w) {
    const g = w || gracz, V = Math.abs(g.v); if (q.park || V < .3) return; const kv = g.kv === undefined ? g.k : g.kv, c = Math.cos(kv) * Math.sign(g.v || 1), s = Math.sin(kv) * Math.sign(g.v || 1); if (q.dom) { zawal.uderz(q.dom, px, pz, c * V, s * V, !w, w && w.id ? nrGracza(w.id) : 0); if (!w) g.v *= .84; iskry(px, .9, pz, -c, -s, 8); return; } if (!q.drzewo) { const x = q.x, r = q.plot ? 0 : (q.r || q.w / 2), X = q.plot ? px : x - c * r, Z = q.plot ? pz : q.z - s * r, t = burzenie.zburz(q, px, pz, c, s, V, w && w.wyb); iskry(X, .7, Z, -c, -s, t === 'slup' ? 8 : 4); dzwiek.stuk(t === 'slup' ? .8 : .45); gra.wstrzas = Math.max(gra.wstrzas || 0, g.czolg ? .22 : .7); if (g.czolg) { if (!w) g.v *= .985; return; } const sl = t === 'slup' ? V * .5 : V * .25; g.v *= t === 'slup' ? .58 : .8; wgniec(g.G.userData, g.x + c * g.dl * .48, g.z + s * g.dl * .48, -c, -s, g.x, g.z, g.k, sl); odpadaZAuta(g.G.userData, g, g.x + c * g.dl * .48, g.z + s * g.dl * .48, -c, -s, sl, c * V * .5, s * V * .5); g.uszk = (g.uszk || 0) + sl * .7; return; }
    if (!w) g.v *= g.czolg ? .93 : q.krzak ? .92 : .5; if (!w && !g.czolg) this.oDrzewo(g, c, s, V * (q.krzak ? .12 : .5)); const d = this.zetnij(q, c, s, V), x = q.x; q.x += 1e5; this.odsun.push(() => { q.x = x; }); liscie(x, q.z, 5 + V * .5); dzwiek.stuk(.8); gra.wstrzas = Math.max(gra.wstrzas || 0, .4); void d;
  },
  zetnij(q, dx, dz, V) {
    let k = '', p = null, wroc; if (q.c && q.c.drz) { const l = q.c.drz, i = l.findIndex(e => Math.abs(e.x - q.x) < .05 && Math.abs(e.z - q.z) < .05); if (i < 0) return null; p = l.splice(i, 1)[0]; k = p.g; wroc = () => l.push(p); lodz.zmiana = true; }
    else for (const S of swiatyDrzew) { if (!S.G.visible || p) continue; for (const n in S.g) { const l = S.g[n].l, i = l.findIndex(e => Math.abs(e.x - q.x) < .05 && Math.abs(e.z - q.z) < .05); if (i < 0 || !DRZEWA[n + '|1']) continue; p = l.splice(i, 1)[0]; k = n; wroc = () => l.push(p); S.x = 1e9; break; } }
    if (!p) return null; grupy.zDrzewa(p.x, p.z, dx, dz); this.odsun.push(wroc); const M = p.m ? new THREE.Matrix4().fromArray(p.m) : new THREE.Matrix4().makeRotationY(p.a).scale(_v1.set(p.s, p.sy, p.s)); M.setPosition(0, 0, 0); const d = { M, c: p.c, x: p.x, y: p.y, z: p.z, os: new THREE.Vector3(dz, 0, -dx), kat: .03, w: .5 + V * .09, H: 7 * p.sy, zg: 1, w1: [] }; for (const n of p.bombki ? [k, 'bombki|' + k.slice(-1)] : [k]) { const P = this.lezace(n); if (P.l.length >= P.n) this.zabierzPien(P.l[0]); P.im.setColorAt(P.l.length, n === k ? _kolO.setRGB(...p.c) : _kolO.setRGB(1, 1, 1)); P.im.instanceColor.needsUpdate = true; P.l.push(d); P.im.count = P.l.length; P.im.visible = true; d.w1.push(P); }
    if (p.bombki) for (let i = 0; i < 9; i++) { const h = losuj(.4, 6) * p.sy, a = Math.random() * TAU; odpada('bombka', p.x + Math.cos(a) * .3, p.y + h, p.z + Math.sin(a) * .3, dx * (1 + V * .25) + rozrzut(1.6), losuj(.6, 2.6), dz * (1 + V * .25) + rozrzut(1.6), i % 3 ? 0xf4f4f0 : 0xc4242a); }
    this.padaja.push(d); if (this.padaja.length > 160) this.zabierzPien(this.padaja[0]); this.polozDrzewo(d); return d;
  },
  /* przewrócone drzewa jednego rodzaju leżą we wspólnej siatce, więc może ich być dużo */
  lezace(k) { const L = this.pule || (this.pule = new Map()); let P = L.get(k); if (P) return P; const b = k.startsWith('bombki'), n = 64, im = new THREE.InstancedMesh(b ? bombki(+k.slice(-1)) : DRZEWA[k + '|1'], b ? MAT.mur : MAT.korona, n); im.setColorAt(0, _kolO.setRGB(1, 1, 1)); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = true; if (!b) im.customDepthMaterial = MAT.cienLisci; scena.add(im); L.set(k, P = { im, n, l: [] }); return P; },
  /* najstarsze leżące drzewo ustępuje miejsca nowemu */
  zabierzPien(d) { for (const P of d.w1) { const i = P.l.indexOf(d), o = P.l.pop(); if (i < 0) continue; if (o !== d) { P.l[i] = o; P.im.getMatrixAt(P.l.length, _m1); P.im.setMatrixAt(i, _m1); P.im.getColorAt(P.l.length, _kolO); P.im.setColorAt(i, _kolO); } P.im.count = P.l.length; P.im.visible = !!P.l.length; P.im.instanceMatrix.needsUpdate = P.im.instanceColor.needsUpdate = true; } const j = this.padaja.indexOf(d); if (j >= 0) this.padaja.splice(j, 1); },
  polozDrzewo(d) { _m1.makeRotationAxis(d.os, d.kat); _m1.multiply(d.M); if (d.zg < 1) { const e = _m1.elements; for (const i of [1, 5, 9]) e[i] *= d.zg; } _m1.setPosition(d.x, d.y, d.z); for (const P of d.w1) { const i = P.l.indexOf(d); if (i < 0) continue; P.im.setMatrixAt(i, _m1); P.im.instanceMatrix.needsUpdate = true; } },
  /* gąsienice wgniatają leżące drzewo w ziemię, a auto robi to tylko z małym drzewkiem */
  wgniecPnie(dt) {
    const po = (g, cz) => { if (Math.abs(g.v || 0) < .2) return; for (const d of this.padaja) { if (d.zg < .3 || d.kat < 1.2 || !cz && d.H > 5) continue; const X = g.x - d.x, Z = g.z - d.z, dx = -d.os.z, dz = d.os.x, u = X * dx + Z * dz, v = Math.abs(-X * dz + Z * dx); if (u > -g.dl / 2 && u < d.H * 1.1 + g.dl / 2 && v < g.sz / 2 + .7) { d.zg = Math.max(.28, d.zg - dt * 3.5); this.polozDrzewo(d); } } };
    if (!this.padaja.length) return; if (!gracz.heli) po(gracz, gracz.czolg); for (const q of ruch.goscie) if (q.czolg) po(q, true);
  },
  /* auto osobowe, które zetnie drzewko, też to odczuje */
  oDrzewo(g, c, s, sl) { const x = g.x + c * g.dl * .48, z = g.z + s * g.dl * .48; if (sl > .6) wgniec(g.G.userData, x, z, -c, -s, g.x, g.z, g.k, sl); if (sl > 3) odpadaZAuta(g.G.userData, g, x, z, -c, -s, sl, c * sl, s * sl); g.uszk = (g.uszk || 0) + sl * .5; },
  /* ---------- co klatkę ---------- */
  klatka(dt) {
    burzenie.klatka(dt); zawal.klatka(); this.wgniecPnie(dt); for (const d of this.padaja) if (d.w || d.kat < 1) { d.w += 1.5 * 9.81 / Math.max(3, d.H) * Math.sin(d.kat) * dt; d.kat += d.w * dt; if (d.kat > 1.47) { d.kat = 1.47; if (d.w > .9) { liscie(d.x + d.os.z * -4, d.z + d.os.x * 4, 8); dzwiek.stuk(.5); for (let i = 0; i < 14; i++) czastka(d.x - d.os.z * losuj(1, 6) + rozrzut(1), .2, d.z + d.os.x * losuj(1, 6) + rozrzut(1), rozrzut(1.5), losuj(.3, 1.2), rozrzut(1.5), losuj(.8, 1.6), .4, 2.2, K_KURZ, .3, 0, 1); } d.w = d.w > .9 ? -d.w * .16 : 0; } this.polozDrzewo(d); }
    const rys = p => { const Z = p.zgZ; if (!Z) return; if (Z.brud) { Z.rysuj(); Z.koloKrok(); this.dach(p, Z); } const U = p.G.userData; U.refl.visible = U.snop.visible = U.stop.visible = U.wst.visible = U.lewy.visible = U.prawy.visible = false; };
    if (czolg.zg && !czolg.stan) this.dach(gracz, czolg.zg); for (const p of ruch.auta) rys(p); for (const p of this.lista) rys(p); for (const q of razem.goscie) this.stanGoscia(q, dt, rys);
    let m = 0, v = 0; if (gracz.czolg && gra.stan === 'jazda') { m = .5 + gracz.gaz * .45; v = gracz.v; if (this.moj) this.moj.zawies(this.G.userData.cz, dt); } else for (const q of ruch.goscie) if (q.czolg) { const a = kl(1 - q.d / 130, 0, 1) ** 1.5; if (a > m) { m = a; v = q.v; } } if (m || this.glos) { dzwiek.czolg(m, v); this.glos = m; } dzialo.klatka(dt);
  },
  /* auto innego gracza jest zgniecione wtedy, gdy zgniotło się u niego; na chwilę ufamy też temu, co widać tutaj */
  stanGoscia(q, dt, rys) {
    if (q.czolg) { const W = this.obce.get(q.id); if (W && q.G.visible) { q.G.rotation.order = 'YXZ'; q.G.rotation.z = W.nach; W.zawies(q.G.userData.cz, dt); } return; }
    q.zgT = (q.zgT || 0) - dt; if (q.zgn && !q.zgZ) { const Z = q.zgZ = new Zgniot(q); for (let i = 0; i < Z.C.length; i++) { Z.C[i] = Math.min(Z.C[i], .26 + .07 * Math.sin(i * 1.7) + .05 * Math.sin(i * .31)); Z.T[i] = 1; } Z.brud = true; Z.ile = 80; } else if (!q.zgn && q.zgZ && q.zgT < 0) this.odgnij(q); if (q.zgn) q.zgT = Math.max(q.zgT, .3); rys(q);
  },
  odgnij(q) { if (!q.zgZ) return; this.dach(q, null); q.zgZ.napraw(); q.zgZ = null; for (const W of [this.moj, ...this.obce.values()]) if (W) W.cele = W.cele.filter(e => e.p !== q); },
  /* mnie zgniótł inny gracz: auto ledwo się czołga, aż dostanę całe */
  zgnieciony(dt) {
    if (dzialo.roz) return; const g = gracz, Z = czolg.zg, W = [...this.obce.values()].find(w => w.cele.some(e => e.p === g && e.dot)); this.zgT += dt; const vm = W ? .5 : lerp(5, 1.6, kl(Z.ile / 60, 0, 1)); if (Math.abs(g.v) > vm) g.v = Math.sign(g.v) * Math.max(vm, Math.abs(g.v) - 14 * dt); if (Math.abs(g.v) > .5 && !W && Math.random() < dt * 14) iskry(g.x, .08, g.z, -Math.cos(g.k), -Math.sin(g.k), 2); if (Z.ile > 25) czolg.szyby = 1; if (this.zgT > NAPRAWA) { if (W) ustawNaPasie(); else this.napraw(); dzialo.oslona = 2.5; ui.komunikat('Naprawione. Jedziesz dalej.', 'ok', 2600); dzwiek.dobrze(); }
  },
  /* tabliczka „L” zjeżdża na zgnieciony dach */
  dach(p, Z) { const T = p.G.userData.tablica; if (!T) return; if (!Z) { if (T.userData.y0 !== undefined) { T.position.y = T.userData.y0; T.userData.y0 = undefined; } return; } if (T.userData.y0 === undefined) T.userData.y0 = T.position.y; T.position.y = T.userData.y0 - Math.max(0, Z.z(Z.H, .02, 0) - Z.z(Z.C, .02, 0)); },
  napraw() { if (!czolg.zg || czolg.stan) return; for (const W of this.obce.values()) W.cele = W.cele.filter(e => e.p !== gracz); czolg.sprzatnij(); czolg.szyby = 0; this.zgT = 0; this.dach(gracz, null); },
  napis() { if (gracz.heli) return (ui.dotyk() ? 'Rozbite: ' : 'Zniszczone: ') + (this.zgniecione + zawal.ile); if (ui.dotyk()) return 'Rozbite: ' + (this.zgniecione + zawal.ile); return 'Zgniecione: ' + this.zgniecione + (zawal.ile ? ', domy: ' + zawal.ile : ''); },
  /* ---------- karta w ustawieniach ---------- */
  karta() {
    const u = zapis.ust, w = u.czolg && u.czolgKod; return `<div class="czolg-w ${w ? 'wl' : ''} ${u.czolgKod ? 'zna' : ''}"><button type="button" data-a="czolg" aria-pressed="${!!w}"><b>${u.czolgKod ? 'Czołg mode' : 'Tajna dźwignia'}</b><span>${u.czolgKod ? (w ? 'Włączony. Jeździsz czołgiem.' : 'Przesuń dźwignię, a wsiądziesz do czołgu.') : 'Przesuń ją, jeśli znasz kod.'}</span><i aria-hidden="true"><em></em></i></button>${w ? '<p>Spacja odpala działo. Zgniatasz auta, burzysz budynki, płoty i latarnie, a przez rzekę przepływasz. Działa w jeździe dowolnej, w lekcjach w mieście i w Łodzi. W multiplayerze czołg jest tak szybki jak auto i zgniecie też innych graczy. Na egzaminie i na placu wraca elka.</p><button type="button" class="przyc ziel" data-a="dowolna">Jedź</button>' : ''}</div>`;
  },
  odswiez() { const t = ui.$('tresc'), s = t.scrollTop; ui.karta('ust'); t.scrollTop = s; const b = t.querySelector('[data-a=czolg]'); if (b) b.focus({ preventScroll: true }); },
  przelacz() {
    const u = zapis.ust; if (!u.czolgKod) { const c = document.querySelector('.czolg-w'); if (c) c.classList.add('ciagnie'); ui.okno(`<h2 id="okno-t">Podaj kod</h2><p>Dźwignia jest zablokowana. Odblokuje ją czterocyfrowy kod.</p><input id="kod-cz" class="kod-cz" inputmode="numeric" autocomplete="off" maxlength="4" aria-labelledby="okno-t" aria-describedby="kod-st"><p id="kod-st" class="kod-st" role="status"></p><div class="rzad"><button class="przyc" type="button" data-a="czolgKod">Odblokuj</button><button class="przyc drugi" type="button" data-a="czolgNie">Zamknij</button></div>`); ui.$('kod-cz').focus(); return; }
    u.czolg = !u.czolg; if (u.czolg) u.heli = false; zapisz(); this.odswiez(); dzwiek.bieg();
  },
  kod() { const e = ui.$('kod-cz'); if (!e) return; if (e.value.trim() === KOD_CZOLGU) { Object.assign(zapis.ust, { czolgKod: true, czolg: true, heli: false }); zapisz(); ui.$('okno').hidden = true; this.odswiez(); dzwiek.start(); dzwiek.dobrze(); return; } ui.$('kod-st').textContent = e.value ? 'To nie ten kod. Spróbuj jeszcze raz.' : 'Wpisz cztery cyfry.'; e.value = ''; e.classList.remove('zly'); void e.offsetWidth; e.classList.add('zly'); e.focus(); },
  zamknijKod() { ui.$('okno').hidden = true; const c = document.querySelector('.czolg-w'); if (c) c.classList.remove('ciagnie'); }
};
document.addEventListener('input', e => { if (e.target.id !== 'kod-cz') return; e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); if (e.target.value.length === 4) pancer.kod(); });
document.addEventListener('keydown', e => { if (e.target.id === 'kod-cz' && e.key === 'Enter') { e.preventDefault(); pancer.kod(); } });
