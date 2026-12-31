/* ============================================================
   AUTO EGZAMINACYJNE WORD: niebieskie, z białym pasem, numerem
   i znakiem WORD na bokach, masce i z tyłu. Auto gracza samo
   tak wygląda, gdy wjedzie na plac przy Nowym Józefowie.
   Do tego słupki na placu, które można przewrócić.
   ============================================================ */
'use strict';
const autoWord = {
  /* odmiany stojące przed ośrodkiem: lakier i numer */
  ODM: { word: [WORD.NIEB, '06'], wordC: [0x17191c, '16'], wordR: [0x8f1420, '09'], wordS: [0x47606e, '11'] }, mat: {}, geo: null, jest: false,
  /* naklejka przyklejona do blachy: punkty siatki szukają karoserii promieniem */
  naklej(c, n, m, pkt, kier) {
    const R = new THREE.Raycaster(), P = [], N = [], U = [], I = [], d = new THREE.Vector3(...kier), o = new THREE.Vector3(); let ost = null;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const p = pkt(i / n, j / m); o.set(...p).addScaledVector(d, -3); R.set(o, d); const h = R.intersectObject(c, false)[0]; const q = h ? h.point : ost ? o.addScaledVector(d, 3 + (ost - 3)) : new THREE.Vector3(...p); if (h) ost = h.distance; P.push(q.x - d.x * .007, q.y - d.y * .007, q.z - d.z * .007); N.push(-d.x, -d.y, -d.z); U.push(i / n, j / m); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1; I.push(a, b, f, a, f, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  },
  geometrie() {
    if (this.geo) return this.geo; const c = new THREE.Mesh(geoAuta('hatch', this.ODM.word[0]), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); c.updateMatrixWorld(true); const y0 = .4, y1 = .69, sk = (u, v, z) => { const x = lerp(-.84, .8, z > 0 ? u : 1 - u); return [x + (v - .5) * .12, lerp(y0, y1, v) + (x + .84) * .03, 0]; };
    return (this.geo = [this.naklej(c, 18, 5, (u, v) => sk(u, v, 1), [0, 0, -1]), this.naklej(c, 18, 5, (u, v) => sk(u, v, -1), [0, 0, 1]), this.naklej(c, 12, 4, (u, v) => [0, lerp(.735, .852, v), lerp(-.42, .42, u)], [1, 0, 0]), this.naklej(c, 8, 6, (u, v) => [lerp(1.62, 1.2, v), 0, lerp(.34, -.34, u)], [0, -1, 0])]);
  },
  materialy(nr) {
    if (this.mat[nr]) return this.mat[nr]; const zrob = (w, h, f) => { const c = plotno(w, h), g = c.getContext('2d'); g.fillStyle = '#f5f7f8'; g.fillRect(0, 0, w, h); f(g); const t = tekstura(c, false); t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); };
    const num = (g, x, y, h, wyr) => { g.fillStyle = '#17191d'; g.font = `700 ${h * 1.36}px Arial, sans-serif`; g.textAlign = wyr || 'left'; g.textBaseline = 'alphabetic'; g.fillText(nr, x, y + h); };
    const bok = zrob(1024, 176, g => { num(g, 96, 44, 88); g.fillStyle = '#c3c9cd'; g.fillRect(330, 24, 3, 128); WORD.logo(g, 396, 34, 84); g.fillStyle = '#2b6ea6'; g.font = '600 24px Arial, sans-serif'; g.textAlign = 'left'; g.fillText('WOJEWÓDZKI OŚRODEK RUCHU DROGOWEGO', 398, 152, 520); }), tyl = zrob(640, 96, g => { num(g, 36, 24, 46); WORD.logo(g, 210, 20, 52); }), maska = zrob(256, 160, g => { g.clearRect(0, 0, 256, 160); g.fillStyle = '#f5f7f8'; g.fillRect(0, 0, 256, 160); num(g, 128, 30, 92, 'center'); });
    return (this.mat[nr] = [bok, bok, tyl, maska]);
  },
  naklejki(nr) { const g = this.geometrie(), m = this.materialy(nr); return g.map((q, i) => { const s = new THREE.Mesh(q, m[i]); s.userData.naklejka = 1; s.receiveShadow = true; return s; }); },
  /* całe auto z daszkiem „L”, stojące przed ośrodkiem */
  zrob(id) { const [kol, nr] = this.ODM[id], G = zrobElke(0, kol, true); for (const n of this.naklejki(nr)) G.userData.nadwozie.add(n); G.userData.tablica.userData.naklejka = 1; return G; },
  /* przemalowanie auta gracza; tak = barwy WORD, nie = zwykła elka */
  maluj(tak) {
    if (this.jest === tak || !gracz) return; this.jest = tak; const U = gracz.zwykle.userData, M = U.nadwozie, st = M.geometry; wyklep(U); const g0 = M.geometry.userData; if (g0.ixK && M.geometry.index === g0.ixK) M.geometry.setIndex(g0.ix0); void st; U.kol = tak ? this.ODM.word[0] : 0xf4f5f4; lzejsze.podmien(U, geoAuta('hatch', U.kol, tak ? '' : 'L'));
    if (tak && !U.nakl) { U.nakl = this.naklejki('06'); for (const n of U.nakl) M.add(n); } for (const n of U.nakl || []) n.visible = tak;
    if (gra.stan === 'jazda' && gracz.G === gracz.zwykle) ui.komunikat(tak ? ['Jedziesz teraz autem egzaminacyjnym WORD.', 'Po wyjeździe z placu wróci Twoja elka.'] : 'Znowu jedziesz swoją elką.', 'ok', 3600);
  },
  /* plac i teren za budynkiem; wyjazd jest trochę dalej niż wjazd, żeby auto nie migało na granicy */
  klatka() { const g = gracz, [u, v] = WORD.uv(g.x, g.z), e = this.jest ? 3 : 0; this.maluj(u > -3 - e && u < 74 + e && v > -16 - e && v < 165 + e * 3); if (luzne.m.slupWord) luzne.m.slupWord.visible = Math.abs(u - 35) < 420 && Math.abs(v - 80) < 420; },
  koniec() { this.maluj(false); if (luzne.m.slupWord) luzne.m.slupWord.visible = false; }
};
/* ---------- słupki: biało-czerwony stożek z wysoką białą tyczką ---------- */
LUZNE.slupWord = { h: 1.5, r: .19, sr: .24, rg: .12, geo: P => { const K = [0xd6301f, 0xf6f5f1]; pudloP(P, 0, 0, 0, .38, .045, .38, 0x2a2b2d); for (let i = 0; i < 5; i++) { const r0 = lerp(.155, .045, i / 5), r1 = lerp(.155, .045, (i + 1) / 5); P.siatka(new THREE.CylinderGeometry(r1, r0, .1, 12), new THREE.Matrix4().makeTranslation(0, .095 + i * .1, 0), K[i % 2]); } P.siatka(new THREE.CylinderGeometry(.018, .018, 1, 7), new THREE.Matrix4().makeTranslation(0, 1, 0), 0xf6f5f1); } };
autoWord.slupki = () => { const s = (u, v) => { const q = WORD.P(u, v); dodajLuzny('slupWord', q[0], .15, q[1], WORD.k); };
  for (let i = 0; i < 7; i++) { const u = 24.65 + i * 4.26, v = 67.8 + i * 4.36, e = v + 33.1; for (const a of [-1.65, 1.65]) for (const b of [-2.95, 2.95]) s(u + a, v + b); s(u - 1.7, v + 14); s(u + 1.7, v + 14); for (const t of [.12, .5, .9]) s(u - 5.5 + Math.cos(t * 1.57) * 7.2, e - 5.2 + Math.sin(t * 1.57) * 7.2); s(u - 5.5 + 2.7, e - 5.8 + 2.7); for (const a of [-14.5, -9]) for (const b of [-1.95, 1.95]) s(u + a, e + b); }
  for (const p of [[10.4, 38.8], [10.4, 21.5], [15.8, 21.5], [15.6, 38.8], [29.6, 39], [19.8, 21.8], [26.1, 21.8], [34.9, 38.9], [36, 38.8], [35.9, 24.4], [41, 24.4], [40.8, 38.9], [43.3, 38.9], [43.5, 21.7], [49.1, 21.7], [48.9, 39], [50.9, 26.8], [54.6, 21], [47.9, 19.2], [51.9, 13.6], [54.4, 39.4], [50.9, 39.4], [56.7, 40.2], [61.2, 40.4], [61.2, 43.9], [56.7, 43.9]]) s(...p); };
