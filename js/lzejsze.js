/* ============================================================
   LŻEJSZE MODELE — bardzo dokładne auto (ponad 100 tysięcy
   trójkątów) z daleka jest rysowane z uproszczonej siatki. Z bliska
   zostaje pełny model, a uproszczony rzuca tylko cień.
   ============================================================ */
'use strict';
const lzejsze = {
  lista: [], n: 0, siatki: new Map(), mat: null,
  /* łączy punkty leżące w tej samej kostce o boku q i mające ten sam kolor */
  siatka(g, q) {
    const id = g.uuid + q; if (this.siatki.has(id)) return this.siatki.get(id);
    /* ten sam kształt w innym kolorze: upraszcza się go tylko raz */
    if (g.userData.baza) { const [n, B, kol] = g.userData.baza, w = przemaluj('l' + n + q, () => this.siatka(B, q), kol); this.siatki.set(id, w); return w; }
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index, M = new Map(), nr = new Uint32Array(P.count), S = [], K = [];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), kol = C ? [C.getX(i), C.getY(i), C.getZ(i)] : [1, 1, 1], k = ((Math.round(x / q) + 512) * 1024 + Math.round(y / q) + 512) * 1024 + Math.round(z / q) + 512 + ',' + Math.round(kol[0] * 255) + ',' + Math.round(kol[1] * 255) + ',' + Math.round(kol[2] * 255);
      let e = M.get(k); if (e === undefined) { M.set(k, e = S.length); S.push([0, 0, 0, 0, 0, 0, 0]); K.push(...kol); } nr[i] = e; const s = S[e]; s[0] += x; s[1] += y; s[2] += z; s[3] += N.getX(i); s[4] += N.getY(i); s[5] += N.getZ(i); s[6]++;
    }
    const p = new Float32Array(S.length * 3), n = new Float32Array(S.length * 3), T = [], byly = new Set(), m = I ? I.count : P.count; S.forEach((s, i) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; for (let j = 0; j < 3; j++) { p[i * 3 + j] = s[j] / s[6]; n[i * 3 + j] = s[3 + j] / l; } });
    for (let i = 0; i < m; i += 3) { const [a, b, c] = I ? [nr[I.getX(i)], nr[I.getX(i + 1)], nr[I.getX(i + 2)]] : [nr[i], nr[i + 1], nr[i + 2]]; if (a === b || b === c || a === c) continue; const o = a < b && a < c ? a : b < c ? b : c, k = (o === a ? [a, b, c] : o === b ? [b, c, a] : [c, a, b]).join(); if (byly.has(k)) continue; byly.add(k); T.push(a, b, c); }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(p, 3)); w.setAttribute('normal', new THREE.BufferAttribute(n, 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); w.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(S.length * 2), 2)); w.setIndex(T); w.computeBoundingSphere(); this.siatki.set(id, w); return w;
  },
  dodaj(G) {
    const U = G.userData, M = U.nadwozie; if (!this.mat) this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    U.lzej = { pelna: M.geometry, lekka: this.siatka(M.geometry, .06), kola: U.kola.map(w => ({ pelna: w.k.geometry, lekka: this.siatka(w.k.geometry, .07) })), z: 0 }; this.nowe = true; const c = U.lzej.cien = new THREE.Mesh(U.lzej.lekka, this.mat); c.castShadow = true; c.renderOrder = -1; M.add(c); M.castShadow = false; U.kola.forEach(w => { w.k.castShadow = false; const k = new THREE.Mesh(this.siatka(w.k.geometry, .07), this.mat); k.castShadow = true; k.renderOrder = -1; w.k.add(k); }); this.lista.push(G);
  },
  /* poziom 0 = pełna siatka, 1 = prawie taka sama na kilkanaście metrów, 2 = lekka */
  poziom(L, p, i) { const w = i === undefined ? L : L.kola[i], n = ['pelna', 'srednia', 'lekka'][p]; return w[n] || (w[n] = this.siatka(w.pelna, i === undefined ? .03 : .035)); },
  zmien(G, p) {
    const U = G.userData, L = U.lzej, M = U.nadwozie; if (!L || L.z === p || M.geometry !== this.poziom(L, L.z)) return; const st = L.z; L.z = p; M.geometry = this.poziom(L, p); U.kola.forEach((w, i) => { if (L.kola[i] && w.k.geometry === this.poziom(L, st, i)) w.k.geometry = this.poziom(L, p, i); });
  },
  /* nowa karoseria dla stojącego auta, na przykład inny lakier */
  podmien(U, g) { this.pelny(U); U.nadwozie.geometry = g; if (U.lzej) { U.lzej.pelna = g; U.lzej.srednia = null; U.lzej.lekka = U.lzej.cien.geometry = this.siatka(g, .06); } },
  /* przed wgnieceniem albo otwarciem drzwi potrzebna jest pełna siatka */
  pelny(U) { if (U.lzej && U.lzej.z) this.zmien({ userData: U }, 0); },
  klatka() {
    if (++this.n % 5 && !this.nowe) return; this.nowe = false; const k = kamera.position; for (let i = this.lista.length - 1; i >= 0; i--) {
      const G = this.lista[i], U = G.userData, L = U.lzej; if (!G.parent) { this.zmien(G, 0); if ((L.sam = (L.sam || 0) + 1) > 400) this.lista.splice(i, 1); continue; } L.sam = 0; if (U.geoOryg) { L.cien.visible = false; U.nadwozie.castShadow = true; continue; } if (!L.cien.visible) { L.cien.visible = true; U.nadwozie.castShadow = false; }
      const d = Math.hypot(G.position.x - k.x, G.position.y - k.y, G.position.z - k.z) * kamera.fov / 58; this.zmien(G, G === gracz.G || d < (L.z ? 11 : 14) ? 0 : d < (L.z === 2 ? 30 : 34) ? 1 : 2);
    }
  }
};
