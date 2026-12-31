/* ============================================================
   ZAPARKOWANE AUTA W ŁODZI: trzynaście nadwozi w wielu kolorach.
   Najbliżej stoją dokładne modele, trochę dalej uproszczone, ale
   o tym samym kształcie, a w oddali proste bryły.
   ============================================================ */
'use strict';
/* rodzaj i kolor auta wynikają z miejsca, więc każdy gracz widzi to samo; osiedle i WORD podają rodzaj same */
const L_TYPY = ['hatch', 'suv', 'mini', 'sedan', 'elektryk', 'kombi', 'kometa', 'limuzyna', 'minivan', 'terenowka', 'coupe', 'pickup', 'kabrio'];
const L_KOLA = [0xb9bdc0, 0x2a2e33, 0xc23a30, 0x2f4f78, 0xe6e5df, 0x6d7276, 0xe0b000, 0x16181b, 0x7d868c, 0x46513e, 0x1c5fa8, 0x23262a, 0xb3202a];
const L_WLASNE = ['word', 'wordC', 'wordR', 'wordS'], L_CZEST = [0, 0, 0, 0, 1, 1, 1, 1, 3, 3, 3, 5, 5, 5, 2, 2, 4, 4, 8, 8, 7, 9, 10, 11, 6, 12];
const LPlos = (a, b, n) => { const v = Math.sin(a * 12.9 + b * 78.2 + n * 3.7) * 43758.55; return v - Math.floor(v); };
const LPtyp = (a, b, t) => (t === undefined ? L_CZEST[Math.floor(LPlos(a, b, 0) * L_CZEST.length)] : t);
const LPkolor = (a, b, t) => { const i = LPtyp(a, b, t); if (i >= L_TYPY.length) return autoWord.ODM[L_WLASNE[i - L_TYPY.length]][0]; if (t !== undefined) return L_KOLA[i]; const F = FLOTA.find(f => f[0] === L_TYPY[i])[2]; return F[Math.floor(LPlos(a, b, 1) * F.length)]; };
const LPauto = (a, b, t) => { const i = LPtyp(a, b, t); return i < L_TYPY.length ? zrobAuto(L_TYPY[i], LPkolor(a, b, t)) : autoWord.zrob(L_WLASNE[i - L_TYPY.length]); };
/* lakier, który bierze kolor z listy, a szyb, świateł i zderzaków nie barwi */
function LPlakier() {
  if (MATP.lakierP) return MATP.lakierP; const m = MATP.lakierP = MATP.lakier.clone(), w = rgb(LAKIER_WZ).map(v => v.toFixed(6)).join(','), f = MATP.lakier.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif (distance(color, vec3(${w})) < .0004) vColor = instanceColor;\n#endif`); }; m.customProgramCacheKey = () => 'lakierP'; return m;
}
/* auto na średnią odległość: przekroje nadwozia, kabina według obrysu dachu i koła */
function LPsredni(typ) {
  const t = TYPY[typ], P = new Partia(), K = LAKIER_WZ, C = 0x1b1d20, hw = t.sz / 2, [x1, x2, x3, x4, h] = t.kab, y0 = t.pas, L = t.linia || [[x1, y0 - .02], [x2, h - .05], [x2 - .3, h], [x3 + .15, h], [x3, h - .05], [x4, y0 - .02]], wb = hw * (t.wb || .93), wt = hw * (t.wt || .74), W = y => lerp(wb, wt, kl((y - y0) / (h - y0), 0, 1)), xp = t.linia ? t.xp : x2, xt = t.linia ? t.xt : x3, xk = t.linia ? t.xk : x4 + .05, ok = t.okno || [x1 - .2, x4 + .3], sl = t.sl || [(x2 + x3) / 2 + .05];
  skorupa(P, t.prof, K, C); const l2 = []; const X = [...new Set([...L.map(q => q[0]), ok[0], ok[1], ...sl.flatMap(s => [s - .04, s + .04])])].filter(x => x <= L[0][0] && x >= L[L.length - 1][0]).sort((a, b) => b - a); for (const x of X) { let i = 1; while (i < L.length - 1 && L[i][0] > x) i++; const a = L[i - 1], b = L[i]; l2.push([x, lerp(a[1], b[1], (a[0] - x) / ((a[0] - b[0]) || 1))]); }
  const dol = y0 - .06; for (let i = 1; i < l2.length; i++) { const [a, ya] = l2[i - 1], [b, yb] = l2[i], m = (a + b) / 2, szy = m > xp ? 1 : m < xt && m > xk ? 1 : 0; P.czworokat([b, yb, W(yb)], [a, ya, W(ya)], [a, ya, -W(ya)], [b, yb, -W(yb)], szy ? SZYBA : t.dachSzklo && m < xp - .12 && m > xt ? SZYBA : t.dach === undefined ? K : t.dach);
    const bok = (p0, p1, q0, q1, k) => { for (const z of [1, -1]) { const v = [[b, q0, z * W(q0)], [a, p0, z * W(p0)], [a, p1, z * W(p1)], [b, q1, z * W(q1)]]; if (z < 0) v.reverse(); P.czworokat(...v, k); } }, g = m < ok[0] && m > ok[1] && Math.min(ya, yb) > y0 + .1 && !sl.some(s => Math.abs(m - s) < .04); if (!g) { bok(dol, ya, dol, yb, sl.some(s => Math.abs(m - s) < .04) && Math.min(ya, yb) > y0 + .1 ? C : K); continue; } bok(dol, y0 + .03, dol, y0 + .03, K); bok(y0 + .03, Math.max(y0 + .04, ya - .06), y0 + .03, Math.max(y0 + .04, yb - .06), SZYBA); bok(Math.max(y0 + .04, ya - .06), ya, Math.max(y0 + .04, yb - .06), yb, t.dach === undefined ? K : t.dach); }
  const B = t.prof, F = B[B.length - 1], T = B[0], pr = B[B.length - 2], ty = B[1], pl = (x, y, z, w, H, k, s, pp) => P.czworokat([x, y, s * w / 2 + z], [x, y, -s * w / 2 + z], [x - s * (pp || 0), y + H, -s * w / 2 + z], [x - s * (pp || 0), y + H, s * w / 2 + z], k);
  for (const z of [-1, 1]) { pl(F[0] + .015, F[2] - .14, z * F[3] * .74, F[3] * .46, .11, 0xe4eaee, 1, .03); pl(T[0] - .015, T[2] - .17, z * T[3] * .78, T[3] * .4, .13, 0xa31218, -1, .02); const e = z * (pr[3] * .99), q = z * (ty[3] * .99); P.czworokat(...(z > 0 ? [[pr[0] - .02, pr[2] - .16, e], [F[0], F[2] - .13, z * F[3]], [F[0], F[2] - .05, z * F[3]], [pr[0] - .1, pr[2] - .07, e]] : [[F[0], F[2] - .13, z * F[3]], [pr[0] - .02, pr[2] - .16, e], [pr[0] - .1, pr[2] - .07, e], [F[0], F[2] - .05, z * F[3]]]).map(v => [v[0], v[1], v[2] * 1.012]), 0xe4eaee); void q; }
  pl(F[0] + .017, F[1] + .06, 0, F[3] * 1.1, .12, C, 1, 0); pl(F[0] + .02, F[1] + .1, 0, .5, .1, 0xf1f1ec, 1, 0); pl(T[0] - .017, T[1] + .13, 0, .5, .1, 0xf1f1ec, -1, 0); if (t.teren) P.siatka(new THREE.CylinderGeometry(.38, .38, .18, 12), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(T[0] - .1, 1.02, .05), C);
  for (const o of t.os) for (const z of [-1, 1]) { const n = 14, r = t.kolo, w = hw + .012, p = (a, f, e) => [o + Math.cos(a) * r * f, r + Math.sin(a) * r * f, z * (w - e)]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, sc = (q, k) => P.czworokat(...(z > 0 ? q : q.reverse()), k); sc([p(a, .66, 0), p(a, 1, 0), p(b, 1, 0), p(b, .66, 0)], 0x18191b); sc([p(a, .1, 0), p(a, .66, 0), p(b, .66, 0), p(b, .1, 0)], i % 3 === 1 ? 0x33363a : 0xb1b6ba); sc([p(a, 1, .2), p(b, 1, .2), p(b, 1, 0), p(a, 1, 0)], 0x18191b); } }
  return P.geometria();
}
/* siatki dokładnych modeli; ta sama kolejność, co L_TYPY, a po nich auta własne */
function LSmodelAuta() {
  if (LS.auta) return LS.auta; return (LS.auta = [...L_TYPY, ...L_WLASNE].map((id, i) => { const zw = i < L_TYPY.length, a = zw ? zrobAuto(id, LAKIER_WZ) : autoWord.zrob(id), U = a.userData, P = []; a.updateMatrixWorld(true); a.traverse(o => { if (o.isMesh && o.visible && (o === U.nadwozie || o.userData.naklejka || U.kola.some(q => q.k === o))) P.push([o.geometry, o === U.nadwozie && zw ? LPlakier() : o.material, o.matrixWorld.clone()]); }); return P; }));
}
/* gładkie nadwozie w jednej lekkiej siatce razem z kołami i tablicami, na średnią odległość */
function LPgladki(i, q0, q1) {
  const M = LSmodelAuta()[i], C = M.map(([g, , mm], j) => { const q = lzejsze.siatka(g, j ? q1 || .07 : q0 || .09).clone(); q.applyMatrix4(mm); return q; }), t = TYPY[L_TYPY[i]], T = new Partia(); for (const [x, y, s] of t.tabl) plaskie(T, x + s * .012, y - .055, .5, .11, 0xf1f1ec, s); const tb = T.geometria(); C.push(tb);
  const n = C.reduce((a, g) => a + g.attributes.position.count, 0), w = {}, I = []; for (const [k, m] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const A = new Float32Array(n * m); let o = 0; for (const g of C) { if (g.attributes[k]) A.set(g.attributes[k].array, o * m); o += g.attributes.position.count; } w[k] = new THREE.BufferAttribute(A, m); }
  let o = 0; for (const g of C) { const c = g.attributes.position.count; if (g.index) for (let j = 0; j < g.index.count; j++) I.push(g.index.getX(j) + o); else for (let j = 0; j < c; j++) I.push(j + o); o += c; } const g = new THREE.BufferGeometry(); for (const k in w) g.setAttribute(k, w[k]); g.setIndex(I); g.computeBoundingSphere(); return g;
}
const LPcien = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const LPparking = {
  zrob(GL) {
    const im = (g, m, n, cien) => { const s = new THREE.InstancedMesh(g, m, n), b = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) s.setColorAt(i, b); s.count = 0; s.frustumCulled = false; s.receiveShadow = true; s.castShadow = !!cien; GL.add(s); return s; };
    this.BL = 12; this.SR = 70; this.N = 2200; this.bl = LSmodelAuta().map(m => m.map(([g, mat, mm], i) => { const s = im(g, mat, this.BL, false); s.userData.mm = mm; s.userData.lak = mat === MATP.lakierP; return s; })); /* gładkie nadwozia mają dodatkowy, trochę lżejszy model na kilkanaście metrów */ this.PB = 16; this.pb = L_TYPY.map((t, i) => (noweAuta.jest(t) ? LSmodelAuta()[i].map(([g, mat, mm], j) => { const s = im(lzejsze.siatka(g, j ? .035 : .03), mat, this.PB, false); s.userData.mm = mm; s.userData.lak = mat === MATP.lakierP; return s; }) : null)); this.sr = L_TYPY.map((t, i) => im(noweAuta.jest(t) ? LPgladki(i) : LPsredni(t), LPlakier(), this.SR, false)); /* cień rzuca osobna, niewidoczna i lekka siatka, tylko tam, gdzie cień widać */ this.CI = 48; this.ci = L_TYPY.map((t, i) => im(noweAuta.jest(t) ? LPgladki(i, .06) : this.sr[i].geometry, LPcien, this.CI, true)); this.ci.push(...L_WLASNE.map(() => this.ci[0])); this.sr.push(...L_WLASNE.map(() => this.sr[0])); this.dal = new THREE.InstancedMesh(LSautoZDaleka(), MATP.lakier, this.N); this.dal.setColorAt(0, new THREE.Color(1, 1, 1)); this.dal.count = 0; this.dal.frustumCulled = false; this.dal.castShadow = this.dal.receiveShadow = true; GL.add(this.dal); this.kol = new Map(); return this;
  },
  k(h) { let c = this.kol.get(h); if (!c) this.kol.set(h, c = kolLin(h)); return c; },
  wybierz(x, z, kom) {
    const nis = zapis.ust.jakosc === 'niska', R = nis ? 13 : 26, S = nis ? 45 : 130, blisko = []; for (const s of [...this.sr, ...this.ci]) s.count = 0; const il = this.bl.map(() => 0), ip = this.bl.map(() => 0); let n = 0;
    for (const C of kom.values()) if (C.gotowa) for (const q of C.parking) { const d = Math.max(Math.abs(q[0] - x), Math.abs(q[1] - z)); if (d <= 420) blisko.push([d, q]); } blisko.sort((a, b) => a[0] - b[0]);
    for (const [d, [a, b, k, y, wl]] of blisko) { const t = LPtyp(a, b, wl), c = this.k(LPkolor(a, b, wl)), s = this.sr[t]; _Lm.makeRotationY(-k); _Lm.setPosition(a, y || 0, b);
      const pb = this.pb[t], wst = (l, j) => { for (const im of l) { _Lm2.multiplyMatrices(_Lm, im.userData.mm); im.setMatrixAt(j, _Lm2); if (im.userData.lak) im.setColorAt(j, c); } };
      const ci = this.ci[t]; if (d < 80 && ci.count < this.CI) ci.setMatrixAt(ci.count++, _Lm);
      if (d < (pb ? nis ? 4 : 9 : R) && il[t] < this.BL) wst(this.bl[t], il[t]++); else if (pb && d < R + 6 && ip[t] < this.PB) wst(pb, ip[t]++); else if (d < S && s.count < this.SR) { s.setMatrixAt(s.count, _Lm); s.setColorAt(s.count++, c); } else if (n < this.N) { this.dal.setMatrixAt(n, _Lm); this.dal.setColorAt(n++, c); } }
    for (const [L, I] of [[this.bl, il], [this.pb, ip]]) L.forEach((l, i) => l && l.forEach(im => { im.count = I[i]; im.visible = I[i] > 0; im.instanceMatrix.needsUpdate = true; if (im.userData.lak) im.instanceColor.needsUpdate = true; })); this.dal.count = n; for (const s of new Set([...this.sr, ...this.ci, this.dal])) { s.visible = s.count > 0; s.instanceMatrix.needsUpdate = s.instanceColor.needsUpdate = true; }
  }
};
