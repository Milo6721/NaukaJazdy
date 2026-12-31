/* ============================================================
   DRZWI — wycina drzwi kierowcy z nadwozia i z wnętrza dowolnego
   auta i wiesza je na zawiasie, żeby dało się wysiąść i wsiąść.
   ============================================================ */
'use strict';
/* dzieli siatkę na część wewnątrz pudełka i resztę; trójkąty na krawędzi są przycinane. Pudełko jest w układzie auta, M przenosi siatkę do auta */
function rozetnij(geo, M, P) {
  const A = Object.keys(geo.attributes), at = A.map(k => geo.attributes[k]), rz = at.map(a => a.itemSize), sum = rz.reduce((a, b) => a + b, 0), I = geo.index, n = I ? I.count : at[0].count, iP = A.indexOf('position'), v = new THREE.Vector3();
  const wez = i => { const o = new Float32Array(sum + 3); let j = 0; at.forEach((a, k) => { for (let c = 0; c < rz[k]; c++) o[j++] = a.array[(a.isInterleavedBufferAttribute ? 0 : i * rz[k]) + c]; }); let s = 0; for (let k = 0; k < iP; k++) s += rz[k]; v.set(o[s], o[s + 1], o[s + 2]); if (M) v.applyMatrix4(M); o[sum] = v.x; o[sum + 1] = v.y; o[sum + 2] = v.z; return o; };
  const pl = [[0, 1, P.x0], [0, -1, -P.x1], [1, 1, P.y0], [1, -1, -P.y1], [2, P.st, P.st * P.z1]], we = [], po = [], grW = [], grP = [], gr = geo.groups.length ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }], dol = (L, p) => { for (let i = 1; i < p.length - 1; i++) L.push(p[0], p[i], p[i + 1]); };
  for (const g of gr) {
    const w0 = we.length, p0 = po.length; for (let i = g.start; i < Math.min(n, g.start + g.count); i += 3) {
      let p = [wez(I ? I.getX(i) : i), wez(I ? I.getX(i + 1) : i + 1), wez(I ? I.getX(i + 2) : i + 2)]; if (pl.some(([o, z, d]) => p.every(q => q[sum + o] * z <= d))) { po.push(...p); continue; }
      for (const [o, z, d] of pl) { if (p.length < 3) break; const a = [], b = []; for (let j = 0; j < p.length; j++) { const q = p[j], r = p[(j + 1) % p.length], e = q[sum + o] * z - d, f = r[sum + o] * z - d; (e >= 0 ? a : b).push(q); if (e >= 0 !== f >= 0) { const t = e / (e - f), m = new Float32Array(sum + 3); for (let k = 0; k < sum + 3; k++) m[k] = q[k] + (r[k] - q[k]) * t; a.push(m); b.push(m); } } if (b.length > 2) dol(po, b); p = a; } if (p.length > 2) dol(we, p);
    } if (we.length > w0) grW.push([w0, we.length - w0, g.materialIndex]); if (po.length > p0) grP.push([p0, po.length - p0, g.materialIndex]);
  }
  const zrob = (L, G) => { const o = new THREE.BufferGeometry(); let s = 0; A.forEach((k, i) => { const T = at[i].array.constructor, a = new T(L.length * rz[i]); for (let j = 0; j < L.length; j++) for (let c = 0; c < rz[i]; c++) a[j * rz[i] + c] = L[j][s + c]; s += rz[i]; o.setAttribute(k, new THREE.BufferAttribute(a, rz[i], at[i].normalized)); }); if (geo.groups.length) for (const q of G) o.addGroup(...q); return o; };
  return [zrob(we, grW), zrob(po, grP), we.length];
}
const drzwi = {
  /* gdzie są przednie drzwi: od progu do dachu; st −1 to strona kierowcy, 1 pasażera */
  pudlo(U, st = -1) { const t = U.t, d = t.drzwi2 || (t.buda ? [1.78, .62] : t === TYPY.hatch || t === TYPY.sport || t.sup || t.drzwi === 2 ? [t.kab[0] - .1, -.42] : [t.kab[0] - .12, -.12]), S = t.S, x = (d[0] + d[1]) / 2, y0 = (S ? S.d(x) + (S.g(x) - S.d(x)) * .1 + .02 : .3); return { x0: d[1], x1: d[0], y0, y1: t.kab[4] - .045, z1: st * (t.sz / 2) * (t.drzwiZ || .69), h: t.sz / 2, st }; },
  /* Porsche i elektryk mają skrzydła, które unoszą się nad dach */
  doGory: G => !!(G && (G.userData.porsche || G.userData.mgs || G.userData.t === TYPY.elektryk)),
  /* wysokość blachy tam, gdzie drzwi stykają się z dachem */
  dach(g, P, pas) { const p = g.attributes.position; let m = pas + .3; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (x > P.x0 && x < P.x1 && y < P.y1 + .02 && Math.abs(p.getZ(i) - P.z1) < .035) m = Math.max(m, y); } return m; },
  otworz(G, st = -1) {
    if (this.G) this.zamknij(); const U = G.userData, N = U.nadwozie, P = this.P = this.pudlo(U, st), Z = this.Z = new THREE.Group(); this.G = G; this.lista = []; this.ukr = []; this.dod = []; const gora = this.gora = this.doGory(G), pas = U.t.pas - .02; const yd = this.yd = gora ? this.dach(N.geometry, P, pas) : 0; Z.position.set(P.x1, yd, gora ? P.z1 : st * (P.h - .03)); N.add(Z); this.Z2 = null; if (gora) { this.Z2 = new THREE.Group(); this.Z2.position.set(0, pas - yd, st * (P.h - .04) - P.z1); Z.add(this.Z2); } const g0 = N.geometry, u = g0.userData; if (u && u.ixK && g0.index === u.ixK) g0.setIndex(u.ix0);
    N.updateMatrixWorld(true); const doAuta0 = N.matrixWorld.clone().invert(), tnij = (m, wn) => { if (!m.geometry || !m.geometry.attributes.position || m.isInstancedMesh || m.isSkinnedMesh) return; const M = m === N ? null : doAuta0.clone().multiply(m.matrixWorld), [a, b, ile] = rozetnij(m.geometry, M, P); if (!ile) { if (wn && !this.bezCiecia && U.t !== TYPY.hatch) { m.geometry.computeBoundingBox(); if (m.geometry.boundingBox.getCenter(_bv).applyMatrix4(M).y > U.t.kab[4] - .2) { m.visible = false; this.ukr.push(m); } } return; } if (m === N) this.wneka(b, U.t); else if (U.t !== TYPY.hatch && m !== (U.mg && U.mg.szyby) && !this.bezCiecia) { this.przytnij(a, M, U.t, P, true); this.przytnij(b, M, U.t, P); } const wies = (g, R, dy, dz) => { const d = new THREE.Mesh(g, m.material); d.castShadow = !wn; d.receiveShadow = m.receiveShadow; if (M) { d.matrixAutoUpdate = false; d.matrix.makeTranslation(-Z.position.x, -Z.position.y - dy, -Z.position.z - dz).multiply(M); } else d.position.set(-Z.position.x, -Z.position.y - dy, -Z.position.z - dz); if (m === N) this.czesci(g, d); d.onBeforeRender = m.onBeforeRender; R.add(d); }; if (gora && wn) this.dod.push(a); else if (gora) { /* skrzydło składa się pod szybą */ const [dol, gor] = rozetnij(a, M, { x0: -9, x1: 9, y0: -9, y1: pas, z1: 9, st: -1 }); wies(gor, Z, 0, 0); wies(dol, this.Z2, this.Z2.position.y, this.Z2.position.z); this.dod.push(dol, gor); } else wies(a, Z, 0, 0); this.lista.push([m, m.geometry, b, a]); m.geometry = b; b.userData = {}; };
    tnij(N, false); /* auto MGS ma szyby i białe wnętrze w osobnych siatkach */ if (U.mg) { tnij(U.mg.szyby, false); this.bezCiecia = true; U.mg.wnetrze.traverseVisible(o => { if (o.isMesh && o.parent === U.mg.wnetrze) tnij(o, true); }); this.bezCiecia = false; } const w = U.wnetrze; if (w) { this.wn = w.visible; w.visible = true; this.rece(false); /* pod niską, pochyłą szybą wnętrze musi stać bliżej tyłu */ w.position.x += this.wnX = U.t.wnX || 0; if (this.wnX) w.scale.set(.92, .92, .84); w.updateMatrixWorld(true); const l = []; w.traverseVisible(o => { if (o.isMesh && o.visible) l.push(o); }); for (const o of l) tnij(o, true); }
    const pd = new THREE.Mesh(new THREE.BoxGeometry(P.x1 - P.x0 + .5, .02, P.h * 1.7), this.podl || (this.podl = new THREE.MeshLambertMaterial({ color: 0x050506 }))); pd.position.set((P.x0 + P.x1) / 2, P.y0 + .012, 0); N.add(pd); this.pd = pd;
    if (!U.wnetrze) this.wn = undefined; Z.rotation.y = 0; return this;
  },
  /* w środku nadwozia jest zaślepka na wysokości szyb; przy otwartych drzwiach byłoby ją widać */
  wneka(g, t) { const p = g.attributes.position, I = []; for (let i = 0; i < p.count; i += 3) { let w = true; for (let j = i; j < i + 3; j++) if (p.getY(j) < .24 || p.getY(j) > t.pas + .09 || Math.abs(p.getZ(j)) > (t.wnZ || t.sz / 2 * .93) || p.getX(j) > (t.wnP || t.kab[0] + .04) || p.getX(j) < (t.wnT || t.kab[3] - .06)) w = false; /* tylko poziome trójkąty, bo pionowe to boki i tył auta */ if (w) { const a = [0, 1, 2].map(j => _bv.fromBufferAttribute(p, i + j).clone()), n = a[1].sub(a[0]).cross(a[2].sub(a[0])); if (Math.abs(n.y) < n.length() * .8) w = false; } if (!w) I.push(i, i + 1, i + 2); } g.setIndex(I); },
  /* wspólne wnętrze jest skrojone na elkę, więc w niższych autach znika to, co wystaje ponad dach i poza słupki */
  przytnij(g, M, t, P, wDrz) { const p = g.attributes.position, I = []; for (let i = 0; i < p.count; i += 3) { const c = _bv.set(0, 0, 0); for (let j = 0; j < 3; j++) c.add(_bv2.fromBufferAttribute(p, i + j)); c.multiplyScalar(1 / 3).applyMatrix4(M); if (c.y > t.kab[4] - .14 || c.y < P.y0 || t.wnX && c.y > t.pas - .09 && (c.x > t.kab[0] + (t.kab[1] - t.kab[0]) * Math.max(0, c.y - t.pas) / (t.kab[4] - t.pas) - .22 || c.x < t.wnT || Math.abs(c.z) > .6) || c.y > t.pas + .06 && (wDrz || Math.abs(c.z) > t.sz / 2 * .6 || c.x > t.kab[0] - .3)) continue; I.push(i, i + 1, i + 2); } g.setIndex(I); },
  /* od środka drzwi są ciemne */
  czesci(g, d) { const m = this.tyl || (this.tyl = new THREE.MeshLambertMaterial({ color: 0x1b1d20, side: THREE.BackSide })), t = new THREE.Mesh(g, m); d.add(t); },
  /* 0 zamknięte, 1 otwarte na oścież */
  kat(f) {
    const Z = this.Z; if (!Z) return; this.f = f; if (!this.gora) { /* krótkie drzwi otwierają się szerzej */ Z.rotation.y = this.P.st * f * (1.3 - .18 * gladko(.72, 1.1, this.P.x1 - this.P.x0)); return; }
    /* najpierw łokieć idzie w górę, a dolna część zostaje przy aucie, potem całe skrzydło się prostuje */
    const a = gladko(0, .8, f) * 2.25, b = gladko(.32, 1, f) * 1.78; Z.rotation.x = -this.P.st * a; this.Z2.rotation.x = -this.P.st * (b - a);
  },
  /* ręce z widoku kierowcy nie zostają w pustym aucie */
  rece(t) { for (const R of [kabina.L, kabina.P]) if (R) R.g.visible = t; },
  /* gdzie stoi człowiek, gdy drzwi się otwierają: [odległość od auta, miejsce wzdłuż auta]. Zwykłe drzwi zataczają łuk, więc staje się za nimi */
  stan(G) { if (this.doGory(G)) return [.98, -.36 + kolekcja.dx(G)]; const P = this.pudlo(G.userData); return [.56, P.x0 - .26]; },
  zamknij() { if (!this.G) return; for (const m of this.ukr) m.visible = true; for (const [m, g, b, a] of this.lista) { m.geometry = g; b.dispose(); a.dispose(); } for (const g of this.dod) g.dispose(); this.dod = []; this.Z.parent.remove(this.Z); this.pd.parent.remove(this.pd); this.pd.geometry.dispose(); const w = this.G.userData.wnetrze; if (w && this.wn !== undefined) { w.visible = this.wn; w.position.x -= this.wnX; if (this.wnX) w.scale.set(1, 1, 1); } this.rece(true); this.G = this.Z = null; this.lista = []; }
};
