/* ============================================================
   FIZYKA ZDERZEŃ — auta odbijają się i dachują, piesi upadają
   i wstają, a znaki, pachołki, słupki i kosze się przewracają.
   ============================================================ */
'use strict';
/* ---------- odbicie dwóch brył na płaszczyźnie ---------- */
const MASY = { auto: 1300, karetka: 2600, plug: 11000, autobus: 11500, ciezarowka: 9500 };
/* bryła: {x,z,vx,vz,om,m,I}; n = kierunek od B do A; zwraca siłę uderzenia w m/s */
function odbij(A, B, px, pz, nx, nz, e) {
  const ra = [px - A.x, pz - A.z], ax = ra[0] * nz - ra[1] * nx, va = [A.vx - A.om * ra[1], A.vz + A.om * ra[0]]; let bx = 0, vb = [0, 0]; if (B) { const rb = [px - B.x, pz - B.z]; bx = rb[0] * nz - rb[1] * nx; vb = [B.vx - B.om * rb[1], B.vz + B.om * rb[0]]; }
  const vn = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz; if (vn >= 0) return 0; const J = -(1 + e) * vn / (1 / A.m + ax * ax / A.I + (B && B.m < 1e8 ? 1 / B.m + bx * bx / B.I : 0));
  A.vx += J / A.m * nx; A.vz += J / A.m * nz; A.om += ax * J / A.I; if (B && B.m < 1e8) { B.vx -= J / B.m * nx; B.vz -= J / B.m * nz; B.om -= bx * J / B.I; } return -vn;
}
const bezwl = (m, dl) => m * dl * dl * .115;
function brylaGracza(g) { const m = g.czolg ? 46000 : g.wielki ? 24000 : 1150; return { x: g.x, z: g.z, vx: Math.cos(g.kv) * g.v, vz: Math.sin(g.kv) * g.v, om: g.om || 0, m, I: bezwl(m, g.dl) }; }
function brylaPojazdu(p) { if (!p.tor) return { x: p.x, z: p.z, vx: Math.cos(p.k) * (p.v || 0), vz: Math.sin(p.k) * (p.v || 0), om: 0, m: 1e9, I: 1e9 }; const m = MASY[p.rodzaj] || (p.dl > 5 ? 2300 : 1300), w = p.wrak; return { x: p.x, z: p.z, vx: w ? w.vx : Math.cos(p.k) * p.v, vz: w ? w.vz : Math.sin(p.k) * p.v, om: w ? w.om : 0, m, I: bezwl(m, p.dl) }; }
/* punkt styku: środek narożników, które weszły w drugi pojazd */
function punktStyku(a, b) { let x = 0, z = 0, n = 0; for (const [p, q] of [[a, b], [b, a]]) { const c = Math.cos(p.k), s = Math.sin(p.k); for (const i of [-1, 1]) for (const j of [-1, 1]) { const X = p.x + c * i * p.dl / 2 - s * j * p.sz / 2, Z = p.z + s * i * p.dl / 2 + c * j * p.sz / 2; if (wProstokacie(q, X, Z, .12)) { x += X; z += Z; n++; } } } return n ? [x / n, z / n] : [(a.x + b.x) / 2, (a.z + b.z) / 2]; }

/* ---------- wgniecenia blachy ---------- */
function wgniec(U, px, pz, nx, nz, x, z, k, sila) {
  if (gracz && U === gracz.G.userData && mgs.oslona()) return; const M = U.nadwozie; if (!M || !U.t || !(U.t.S || U.duzy) || sila < 2.2 || (U.wgn || 0) > (gra.crash || U.taran ? 16 : 5)) return; lzejsze.pelny(U); if (!U.geoOryg) { U.geoOryg = M.geometry; M.geometry = M.geometry.clone(); } U.wgn = (U.wgn || 0) + 1; U.wgNr = (U.wgNr || 0) + 1;
  const c = Math.cos(k), s = Math.sin(k), lx = (px - x) * c + (pz - z) * s, lz = -(px - x) * s + (pz - z) * c, dx = nx * c + nz * s, dz = -nx * s + nz * c, ly = U.duzy ? .95 : .62; U.wgL = [lx, lz, dx, dz, sila]; const R = (U.duzy ? 1 : .7) + Math.min(.45, sila * .025), gl = gra.crash ? Math.min(.46, .06 + sila * .024) : Math.min(.27, .05 + sila * .014), a = M.geometry.attributes, P = a.position, C = a.color; if (U.rej) U.rej.forEach((p, i) => { if (p.geometry === U.t.tablG[i]) p.geometry = p.geometry.clone(); gnij(p.geometry.attributes.position); p.geometry.attributes.position.needsUpdate = true; }); if (U.nakl) for (const n of U.nakl) { if (!n.userData.g0) { n.userData.g0 = n.geometry; n.geometry = n.geometry.clone(); } gnij(n.geometry.attributes.position); n.geometry.attributes.position.needsUpdate = true; } gnij(P, C);
  function gnij(P, C) { for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), d = Math.hypot(X - lx, (Y - ly) * 1.15, Z - lz); if (d > R || Y < .3) continue; const f = 1 - d / R, w = f * f * (3 - 2 * f) * gl, sz = Math.sin(X * 9 + Y * 7) * Math.cos(Z * 8 - Y * 6) * w * .3; P.setXYZ(i, X + dx * w + sz * .6, Y + sz, Z + dz * w + sz * .6); const q = 1 - f * .3; if (C) C.setXYZ(i, C.getX(i) * q, C.getY(i) * q, C.getZ(i) * q); } }
  M.geometry = zZagieciami(M.geometry, 38); P.needsUpdate = true; if (C) C.needsUpdate = true; M.geometry.computeBoundingSphere();
}
function wyklep(U) { naprawSzyby(U); U.zgub = null; if (U.geoOryg) { U.nadwozie.geometry.dispose(); U.nadwozie.geometry = U.geoOryg; U.geoOryg = null; } if (U.rej) U.rej.forEach((p, i) => { if (p.geometry !== U.t.tablG[i]) { p.geometry.dispose(); p.geometry = U.t.tablG[i]; } }); if (U.nakl) for (const n of U.nakl) if (n.userData.g0) { n.geometry.dispose(); n.geometry = n.userData.g0; n.userData.g0 = null; } U.wgn = U.wgnM = 0; U.taran = false; }

/* ---------- auto po zderzeniu: ślizga się, obraca, a po mocnym uderzeniu w bok dachuje ---------- */
function rozbij(p, B, dvx, dvz) {
  if (p.obcy) wspolny.wez(p); /* kto uderzył, u tego auto jest dalej liczone */
  if (!p.wrak) p.wrak = { vx: 0, vz: 0, om: 0, fi: 0, rv: 0, t: 0 }; const w = p.wrak; w.vx = B.vx; w.vz = B.vz; w.om = kl(B.om, -7, 7); w.t = 0; if (w.zgn) return; w.wraca = 0; w.sila = Math.max(w.sila || 0, Math.hypot(dvx, dvz)); p.v = 0; p.a = -3; const bok = -dvx * Math.sin(p.k) + dvz * Math.cos(p.k); if (p.sz < 2.2) w.rv += kl(bok * .44, -7.5, 7.5); else w.rv += bok * .12; p.G.rotation.order = 'YXZ';
}
/* najniższy punkt i środek ciężkości przechylonego nadwozia */
function podniesienie(p, fi) { const a = p.sz / 2 - .06, H = p.sz > 2.2 ? 2.9 : 1.42, c = Math.cos(fi), s = Math.sin(fi); return -Math.min(-a * s, a * s, H * c - a * s, H * c + a * s); }
const srodekM = (p, fi) => podniesienie(p, fi) + (p.sz > 2.2 ? 1.15 : .56) * Math.cos(fi);
function krokWraka(p, dt) {
  p.wrak.lezy = (p.wrak.lezy || 0) + dt; if (p.wrak.lot) return true; /* akurat robi salto, patrz fikolki */
  const w = p.wrak, c = Math.cos(p.k), s = Math.sin(p.k), dach = Math.cos(w.fi) < .8; if (w.zgn) { w.t += dt; w.wraca = 0; w.vx *= .8; w.vz *= .8; p.kier = 0; return true; } const sn = pogoda.rodzaj === 'snieg' ? .45 : pogoda.mokro ? .7 : 1; w.t += dt; p.kier = 0;
  if (w.wraca) { /* kierowca wraca na swój pas */
    /* czeka tylko wtedy, gdy gracz stoi mu na drodze albo właśnie obok przejeżdża; po chwili szuka innego wyjazdu */
    let q = p.tor.at(p.s); const G = gracz, bl = Math.hypot(p.x - G.x, p.z - G.z); if (bl < 14 && !G.duch) {
      const gleb = (e, u) => { const f = u * u * (3 - 2 * u), s = styk({ x: lerp(w.x0, e.x, f), z: lerp(w.z0, e.z, f), k: kat(w.k0 + kat(e.k - w.k0) * f), dl: p.dl + .5, sz: p.sz + .4 }, G); return s ? Math.hypot(s[0], s[1]) : 0; }, wolny = e => { const m = gleb(e, w.wraca) + .06; return [.12, .25, .4, .6, .8].every(u => gleb(e, Math.min(1, w.wraca + u)) < m) && gleb(e, 1) < .01; };
      if (Math.abs(G.v) > .5 && bl < 8 || !wolny(q)) {
        w.blok = (w.blok || 0) + dt; if (w.blok > 3 && w.wraca < .3) { w.blok = 1.5; w.x0 = p.x; w.z0 = p.z; w.k0 = p.k; w.wraca = .001; for (const d of [3, 6, 9, 12, 16, -4, -8]) { const s = p.s + d; if (s < 0 || s > p.tor.L) continue; const e = p.tor.at(s); if (wolny(e) && !ruch.auta.some(o => o !== p && Math.hypot(o.x - e.x, o.z - e.z) < (o.dl + p.dl) / 2 + .4)) { p.s = s; q = e; break; } } }
        pokazWraka(p, dt); return true;
      }
    }
    w.wraca = Math.min(1, w.wraca + dt / (w.czW || 2.6)); const f = w.wraca * w.wraca * (3 - 2 * w.wraca); p.x = lerp(w.x0, q.x, f); p.z = lerp(w.z0, q.z, f); p.k = kat(w.k0 + kat(q.k - w.k0) * f); pokazWraka(p, dt); if (w.wraca >= 1) { p.wrak = null; p.v = 0; p.off = p.offC = 0; p.G.rotation.x = 0; p.G.position.y = 0; } return true;
  }
  /* auto leży na dachu albo na boku i blokuje ulicę: po chwili ludzie stawiają je z powrotem na koła */
  if (w.stawia !== undefined) { w.stawia = Math.min(1, w.stawia + dt / 2.6); const e = w.stawia * w.stawia * (3 - 2 * w.stawia); w.fi = lerp(w.fi0, w.fi1, e); w.rv = w.vx = w.vz = w.om = 0; if (w.stawia >= 1) { w.fi = 0; delete w.stawia; w.t = 4; dzwiek.stuk(.5); } pokazWraka(p, dt); return true; }
  if (dach && w.lezy > 18 && !gra.crash && !w.zostaje && !w.trwaly && !p.scenka && Math.abs(w.rv) < .05 && Math.hypot(w.vx, w.vz) < .2) { w.stawia = 0; w.fi0 = w.fi; w.fi1 = Math.round(w.fi / TAU) * TAU; pokazWraka(p, dt); return true; }
  let f = w.vx * c + w.vz * s, b = -w.vx * s + w.vz * c; const zw = (v, a) => (v > 0 ? Math.max(0, v - a * dt) : Math.min(0, v + a * dt)); if (dach) { const v = Math.hypot(f, b), n = zw(v, 4.6 * sn) / (v || 1); f *= n; b *= n; } else { f = zw(f, w.t > .5 ? 5.5 * sn : 1.5); b = zw(b, 7.2 * sn); } w.om = zw(w.om * Math.exp(-dt * .7), dach ? 1.6 : 3.4 * sn); w.vx = f * c - b * s; w.vz = f * s + b * c; p.x += w.vx * dt; p.z += w.vz * dt; p.k = kat(p.k + w.om * dt);
  /* przechył: siła ciężkości stawia auto na kołach, na boku albo na dachu */
  if (Math.abs(w.rv) > .02 || Math.abs(Math.sin(w.fi * 2)) > .02) { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { const a = -(srodekM(p, w.fi + .012) - srodekM(p, w.fi - .012)) / .024 * 9.81 / 1.25, st0 = Math.sin(w.fi * 2); w.rv += kl(a, -9, 9) * h; w.fi += w.rv * h; if (st0 * Math.sin(w.fi * 2) < 0) { if (Math.abs(w.rv) > 2.2) { dzwiek.stuk(.35); iskry(p.x, .3, p.z, 0, 0, 3); } w.rv *= .62; if (Math.abs(w.rv) < .5) { w.rv = 0; w.fi = Math.round(w.fi / (Math.PI / 2)) * Math.PI / 2; break; } } } }
  if (dach && Math.hypot(w.vx, w.vz) > 1.5 && Math.random() < dt * 40) iskry(p.x + rozrzut(.8), .1, p.z + rozrzut(.8), w.vx * .1, w.vz * .1, 1);
  /* ściany, drzewa, latarnie i inne auta */
  const v = Math.hypot(w.vx, w.vz); if (v > .3) {
    for (const [x, z, r] of kola3(p)) for (const q of przeszkodyPrzy(x, z)) { const e = wypchnij(q, x, z, r * .94); if (!e) continue; const l = Math.hypot(...e) || 1; if (q.znak && v > (q.znak.plot ? 4.5 : 2.5)) { przewrocZnak(q.znak, w.vx, w.vz); continue; } p.x += e[0]; p.z += e[1]; const A = brylaPojazdu(p), mur = jestMurem(q), si = odbij(A, null, x - e[0] / l * r, z - e[1] / l * r, e[0] / l, e[1] / l, mur ? .03 : .2); if (mur && si > 1.5 && Math.hypot(p.x - gracz.x, p.z - gracz.z) < 170) { skutki.mur(q, x - e[0] / l * r, z - e[1] / l * r, e[0] / l, e[1] / l, si, p.G.userData.kol); wgniec(p.G.userData, x - e[0] / l * r, z - e[1] / l * r, e[0] / l, e[1] / l, p.x, p.z, p.k, si); } w.vx = A.vx; w.vz = A.vz; w.om = kl(A.om, -7, 7); if (si > 2.5) { dzwiek.stuk(Math.min(.6, si / 12)); iskry(x - e[0] / l * r, .6, z - e[1] / l * r, e[0] / l, e[1] / l, si * .6); } }
    for (const q of ruch.auta) if (q !== p && Math.abs(q.x - p.x) < 13 && Math.abs(q.z - p.z) < 13) { const e = styk(p, q); if (!e) continue; if (q.vr) { przewrocRower(q, w.vx, w.vz, p); continue; } const l = Math.hypot(...e) || 1; p.x += e[0]; p.z += e[1]; const A = brylaPojazdu(p), B = brylaPojazdu(q), b0 = [B.vx, B.vz], [px, pz] = punktStyku(p, q), si = odbij(A, B, px, pz, e[0] / l, e[1] / l, .15); if (si < .4) continue; w.vx = A.vx; w.vz = A.vz; w.om = kl(A.om, -7, 7); if (si > 1.2) { rozbij(q, B, B.vx - b0[0], B.vz - b0[1]); dzwiek.stuk(Math.min(.8, si / 12)); iskry(px, .6, pz, e[0] / l, e[1] / l, si); wgniec(q.G.userData, px, pz, -e[0] / l, -e[1] / l, q.x, q.z, q.k, si); } }
    if (v > 2.5) for (const o of ruch.piesi) if (o.jest && o.x !== undefined && !o.upadek && Math.abs(o.x - p.x) < 7 && Math.abs(o.z - p.z) < 7 && wProstokacie(p, o.x, o.z, .2)) powalPieszego(o, w.vx, w.vz, p);
  } else if (!dach && w.t > 5.5 && !w.wraca && !w.zostaje) { /* szukamy miejsca na pasie i wracamy, jeśli jest blisko */
    let m = 1e9, naj = p.s; /* gdy w kolejce za wrakiem stoją inni, jego dawne miejsce jest zajęte: wtedy bierze najbliższe wolne */ const stary = w.lezy > 13, zajete = s => ruch.auta.some(q => q !== p && q.tor === p.tor && Math.abs(q.s - s) < (q.dl + p.dl) / 2 + .6), dal = w.dal ? 26 : stary ? 14 : 0; for (let i = Math.max(0, p.s - 14 - dal); i <= Math.min(p.tor.L, p.s + 18 + dal); i += .5) { const q = p.tor.at(i), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m && !(stary && zajete(i))) { m = d; naj = i; } } if (m < 8 + dal && !zajete(naj)) { p.s = naj; w.wraca = .001; w.x0 = p.x; w.z0 = p.z; w.k0 = p.k; w.czW = Math.max(2.6, m / 4); } else w.t = 3.5;
  }
  pokazWraka(p, dt); return true;
}
function pokazWraka(p, dt) { const w = p.wrak, G = p.G, U = G.userData, m = ruch.t % .8 < .4; G.position.set(p.x, podniesienie(p, w.fi) + (swiat.miasto.visible && !p.sE ? grunt(p.x, p.z) : 0), p.z); G.rotation.y = -p.k; G.rotation.x = w.fi; const v = w.wraca ? 1.6 : w.vx * Math.cos(p.k) + w.vz * Math.sin(p.k); for (const q of U.kola) q.k.rotation.z -= v * dt / U.t.kolo; U.lewy.visible = U.prawy.visible = m; U.stop.visible = !w.wraca; U.snop.visible = pogoda.noc && Math.cos(w.fi) > .8; }

const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m1 = new THREE.Matrix4();

/* ---------- lekkie przedmioty przy drodze ---------- */
const LUZNE = {
  pacholek: { h: .64, r: .2, sr: .2, geo: P => { P.siatka(new THREE.CylinderGeometry(.045, .17, .6, 12), new THREE.Matrix4().makeTranslation(0, .34, 0), 0xf26a1b); P.siatka(new THREE.CylinderGeometry(.095, .128, .15, 12), new THREE.Matrix4().makeTranslation(0, .36, 0), 0xffffff); pudloP(P, 0, 0, 0, .42, .045, .42, 0xe0591a); } },
  slupek: { h: 1.05, r: .07, sr: .45, geo: P => { pudloP(P, 0, -.05, 0, .1, 1.1, .12, 0xf4f4f0); pudloP(P, 0, .78, 0, .106, .2, .126, 0x1b1d1f); for (const s of [-1, 1]) pudloP(P, s * .054, .8, 0, .006, .15, .07, s < 0 ? 0xe33a22 : 0xf3f6f8); } },
  kosz: { h: .92, r: .24, sr: .42, geo: P => { for (const [a, b, h, y, k] of [[.13, .16, .07, 0, 0x2f3537], [.2, .175, .68, .07, 0x45524a], [.207, .207, .02, .2, 0x2f3835], [.207, .207, .02, .42, 0x2f3835], [.207, .207, .02, .64, 0x2f3835], [.17, .19, .1, .75, 0x15181a], [.12, .235, .06, .85, 0x3b4642]]) P.siatka(new THREE.CylinderGeometry(a, b, h, 14), new THREE.Matrix4().makeTranslation(0, y + h / 2, 0), k); } }
};
const luzne = { l: [], m: {}, czynne: new Set() };
function dodajLuzny(typ, x, y, z, k) { luzne.l.push({ typ, x0: x, y0: y, z0: z, k0: k || 0 }); }
function rozstawLuzne() {
  /* słupki prowadzące na drogach poza miastem, kosze na chodnikach */
  for (const o of odcinki) { const kon = [ramieOd(wezly[o.a], o), ramieOd(wezly[o.b], o)], a = (kon[0] ? kon[0].S : 0) + 9, b = o.L - (kon[1] ? kon[1].S : 0) - 9; if (!o.u.chodnik && !o.u.zamieszkania) for (let s = a; s < b; s += 26) for (const zw of [-1, 1]) { const q = punktDrogi(o, 1, s, zw * (o.u.pol + .95)); if (odlegloscOd(RZEKA, q.x, q.z) < RZEKA_SZER + 9 || odlegloscOd(KOLEJ, q.x, q.z) < 7 || (o === ZWEZENIE.o && Math.abs(s - o.L * .5) < o.L * .36)) continue; const n = najblizszaDroga(q.x, q.z, undefined, 30); if (n.o !== o && n.odl < n.o.u.pol + 1) continue; dodajLuzny('slupek', q.x, -.02, q.z, q.k); }
    if (o.u.chodnik) for (let s = a + 14, i = 0; s < b; s += 47, i++) { const zw = i % 2 ? 1 : -1; if ([-3, 0, 3].some(d => glebokoscZatoki(o, zw, s + d) > 0)) continue; const q = punktDrogi(o, 1, s, zw * (o.u.pol + 2.45)); if (przeszkodyPrzy(q.x, q.z).some(e => wypchnij(e, q.x, q.z, .5)) || PRZEJAZDY.some(e => Math.hypot(e.x - q.x, e.z - q.z) < 12)) continue; dodajLuzny('kosz', q.x, .13, q.z, q.k); } }
  przygotujOdpady(); autoWord.slupki(); for (const typ in LUZNE) { const l = luzne.l.filter(q => q.typ === typ), P = new Partia(); LUZNE[typ].geo(P); const m = luzne.m[typ] = new THREE.InstancedMesh(P.geometria(), LUZNE[typ].n ? MAT.odpady || (MAT.odpady = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true }))) : MAT.lisc, Math.max(1, l.length)); if (LUZNE[typ].n) for (let i = 0; i < l.length; i++) m.setColorAt(i, _kolO.setRGB(1, 1, 1)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = !LUZNE[typ].n && typ !== 'slupWord'; scena.add(m); l.forEach((q, i) => { q.i = i; q.pos = new THREE.Vector3(); q.kw = new THREE.Quaternion(); q.v = new THREE.Vector3(); q.w = new THREE.Vector3(); }); } przywrocLuzne(true);
}
const _lm = new THREE.Matrix4(), _lo = new THREE.Matrix4(), _l1 = new THREE.Vector3(1, 1, 1);
function wstawLuzny(q) { const T = LUZNE[q.typ]; _lm.compose(q.pos, q.kw, _l1).multiply(_lo.makeTranslation(0, -T.sr, 0)); luzne.m[q.typ].setMatrixAt(q.i, _lm); luzne.m[q.typ].instanceMatrix.needsUpdate = true; }
function przywrocLuzne(wsz) { for (const t in ODPADA) if (luzne.m[t]) luzne.m[t].visible = false; for (const q of luzne.l) if (q.pula) q.y0 = -60; for (const q of luzne.l) if (wsz || q.ruszony) { q.ruszony = false; q.pos.set(q.x0, q.y0 + LUZNE[q.typ].sr, q.z0); q.kw.setFromAxisAngle(_v2.set(0, 1, 0), -q.k0); q.v.set(0, 0, 0); q.w.set(0, 0, 0); wstawLuzny(q); } luzne.czynne.clear(); }
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _dq = new THREE.Quaternion();
function krokLuzny(q, dt) {
  const T = LUZNE[q.typ], I = T.h * T.h * .13 + T.r * T.r * .2; q.v.y -= 9.81 * dt; q.pos.addScaledVector(q.v, dt); const w = q.w.length(); if (w > .001) { _dq.setFromAxisAngle(_u.copy(q.w).divideScalar(w), w * dt); q.kw.premultiply(_dq).normalize(); } let gl = 0, styka = 0;
  for (const y of [-T.sr, T.h - T.sr]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, R = y < 0 ? T.r : T.r * (T.rg || .5); _r.set(Math.cos(a) * R, y, Math.sin(a) * R).applyQuaternion(q.kw); const d = q.y0 - (q.pos.y + _r.y); if (d <= 0) continue; styka++; gl = Math.max(gl, d); _u.crossVectors(q.w, _r).add(q.v); const vn = _u.y; if (vn < 0) { const rn = _r.x * _r.x + _r.z * _r.z, j = -(1 + (vn < -1.2 ? .3 : 0)) * vn / (1 + rn / I); q.v.y += j; q.w.x += -_r.z * j / I; q.w.z += _r.x * j / I; const vt = Math.hypot(_u.x, _u.z); if (vt > .01) { const mt = Math.min(.6 * j + .02, vt / (1 + _r.lengthSq() / I)), fx = -_u.x / vt * mt, fz = -_u.z / vt * mt; q.v.x += fx; q.v.z += fz; q.w.x += _r.y * fz / I; q.w.y += (_r.z * fx - _r.x * fz) / I; q.w.z += -_r.y * fx / I; } } }
  q.pos.y += gl; if (styka) { q.w.multiplyScalar(Math.exp(-dt * 2.2)); q.v.x *= Math.exp(-dt * 1.2); q.v.z *= Math.exp(-dt * 1.2); } q.cicho = styka && q.v.lengthSq() < .05 && q.w.lengthSq() < .25 ? (q.cicho || 0) + dt : 0; q.wiek += dt; wstawLuzny(q); return !(q.cicho > .35 || q.wiek > 9);
}
/* auto (gracz albo rozbite) wjeżdża w lekki przedmiot */
function tracPrzedmioty(p, vx, vz) {
  const V = Math.hypot(vx, vz); if (V < .25) return; const c = Math.cos(p.k), s = Math.sin(p.k); for (const q of luzne.l) { if (!luzne.m[q.typ].visible) continue; const dx = q.pos.x - p.x, dz = q.pos.z - p.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || q.pos.y > 1.3) continue; const T = LUZNE[q.typ], r = T.r * .85, lx = dx * c + dz * s, lz = -dx * s + dz * c, ex = p.dl / 2 + r - Math.abs(lx), ez = p.sz / 2 + r - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; let nx, nz; if (ex < ez + .25) { const z = Math.sign(lx) || 1; nx = c * z; nz = s * z; q.pos.x += nx * ex; q.pos.z += nz * ex; } else { const z = Math.sign(lz) || 1; nx = -s * z; nz = c * z; q.pos.x += nx * ez; q.pos.z += nz * ez; }
    const vn = vx * nx + vz * nz - q.v.x * nx - q.v.z * nz; if (vn > 0 || !q.ruszony) { const u = Math.max(.3, vn) * 1.12; q.v.x += nx * u + vx * .1 + rozrzut(V * .06); q.v.z += nz * u + vz * .1 + rozrzut(V * .06); q.v.y += Math.min(4.2, V * losuj(.1, .24)); q.w.x += nz * V * .55 + rozrzut(V * .25); q.w.z += -nx * V * .55 + rozrzut(V * .25); q.w.y += rozrzut(V * .3); if (V > 1.5) dzwiek.stuk(Math.min(.28, V * .018)); } q.ruszony = true; q.wiek = 0; q.cicho = 0; luzne.czynne.add(q); }
}

/* ---------- znaki: słupek kładzie się na ziemię razem z tarczą ---------- */
const znakiS = { l: [], padaja: new Set() };
function zapamietajZnak(x, z, fn, mat) { const M = mat || ['metal', 'znak', 'znakTyl'], P = M.map(m => partia(m, x, z)), od = P.map(p => p.p.length / 3); fn(); const zn = { x, z, cz: P.map((p, i) => ({ p, od: od[i], do: p.p.length / 3 })).filter(q => q.do > q.od), kat: 0 }; znakiS.l.push(zn); return zn; }
function przewrocZnak(zn, vx, vz) { if (zn.lezy) return; const V = Math.hypot(vx, vz) || 1; zn.lezy = true; zn.dx = vx / V; zn.dz = vz / V; if (zn.plot) { const nx = -Math.sin(zn.q.k), nz = Math.cos(zn.q.k), q = nx * vx + nz * vz < 0 ? -1 : 1; zn.dx = nx * q; zn.dz = nz * q; } zn.w = 1.2 + Math.min(6, V * .35); zn.q.x += 1e5; znakiS.padaja.add(zn); dzwiek.stuk(Math.min(.6, .2 + V * .02)); iskry(zn.x, .5, zn.z, -zn.dx * .2, -zn.dz * .2, Math.min(5, V * .3)); }
function pochylZnak(zn) {
  const a = zn.kat, ux = zn.dz, uz = -zn.dx, c = Math.cos(a), s = Math.sin(a), obr = (x, y, z) => { const d = (ux * x + uz * z) * (1 - c); return [x * c + uz * -y * s * 1 + ux * d, y * c + (uz * x - ux * z) * s, z * c + ux * y * s + uz * d]; };
  for (const q of zn.cz) { const G = q.p.mesh.geometry.attributes, P = G.position, N = G.normal; if (!q.kop) q.kop = [P.array.slice(q.od * 3, q.do * 3), N.array.slice(q.od * 3, q.do * 3)]; for (let i = q.od, j = 0; i < q.do; i++, j += 3) { const e = obr(q.kop[0][j] - zn.x, q.kop[0][j + 1], q.kop[0][j + 2] - zn.z), n = obr(q.kop[1][j], q.kop[1][j + 1], q.kop[1][j + 2]); P.setXYZ(i, zn.x + e[0], Math.max(.02 + (j % 7) * .002, e[1]), zn.z + e[2]); N.setXYZ(i, n[0], n[1], n[2]); } for (const A of [P, N]) { A.updateRange.offset = 0; A.updateRange.count = -1; A.needsUpdate = true; } }
}
function podniesZnaki() { for (const zn of znakiS.l) if (zn.lezy) { zn.lezy = false; zn.kat = 0; zn.q.x -= 1e5; pochylZnak(zn); } znakiS.padaja.clear(); }

/* ---------- krok całości ---------- */
const fizyka = {
  krok(dt) {
    const g = gracz; if (!g.duch) tracPrzedmioty(g, Math.cos(g.kv) * g.v, Math.sin(g.kv) * g.v); for (const p of ruch.auta) if (p.wrak && !p.wrak.wraca) tracPrzedmioty(p, p.wrak.vx, p.wrak.vz); for (const q of luzne.czynne) if (!krokLuzny(q, dt)) luzne.czynne.delete(q);
    for (const z of znakiS.padaja) { z.w += Math.sin(z.kat + .1) * 7 * dt; z.kat += z.w * dt; if (z.kat > 1.5) { z.kat = 1.5; if (z.w > 1.4) { z.w *= -.22; dzwiek.stuk(.12); } else znakiS.padaja.delete(z); } pochylZnak(z); }
  },
  odNowa() { skutki.odNowa(); przywrocLuzne(); podniesZnaki(); czyscEfekty(); ruch.leza.clear(); if (gracz) { wyklep(gracz.G.userData); gracz.uszk = 0; gracz.om = 0; } }
};
