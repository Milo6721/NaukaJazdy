/* ============================================================
   BURZENIE — latarnie, słupki, żywopłoty, płoty i ławki, które
   można przewrócić czołgiem, a w Crash mode także rozpędzonym autem.
   Elementy ulicy są zlane we wspólne siatki, więc wyszukujemy wierzchołki
   jednego przedmiotu i tylko je kładziemy na ziemi.
   ============================================================ */
'use strict';
const TWARDE = new Set(['droga', 'kostka', 'linie', 'teren', 'poswiata', 'woda', 'kamienica', 'okno', 'dachowka', 'blok']);
const burzenie = {
  padaja: [], cofki: [],
  korzen(q) { const M = gra.mod; return q.c ? q.c.G : M === ulice ? ulice.U && ulice.U.G : M && M.swiat ? null : swiat.miasto; },
  /* siatki, które mogą mieć coś w promieniu R od przedmiotu */
  siatki(q, R) {
    const G = this.korzen(q), L = []; if (!G) return L; const zle = this.zle || (this.zle = new Set([...TWARDE].map(k => MAT[k]).filter(Boolean))); G.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || zle.has(o.material) && !(q.szklo && o.material === MAT.okno)) return; const g = o.geometry; if (!g.attributes.position || !g.attributes.position.array) return; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (Math.hypot(b.center.x - q.x, b.center.z - q.z) < b.radius + R) L.push(o); }); return L;
  },
  zapisz(m, idx) { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, p0 = new Float32Array(idx.length * 3), n0 = new Float32Array(idx.length * 3); idx.forEach((i, j) => { p0.set([P.getX(i), P.getY(i), P.getZ(i)], j * 3); if (N) n0.set([N.getX(i), N.getY(i), N.getZ(i)], j * 3); }); const c = { m, idx, p0, n0 }; this.cofki.push(() => { c.idx.forEach((i, j) => { P.setXYZ(i, p0[j * 3], p0[j * 3 + 1], p0[j * 3 + 2]); if (N) N.setXYZ(i, n0[j * 3], n0[j * 3 + 1], n0[j * 3 + 2]); }); this.odswiez(m); }); return c; },
  odswiez(m) { for (const k of ['position', 'normal']) { const a = m.geometry.attributes[k]; if (a) { a.updateRange.offset = 0; a.updateRange.count = -1; a.needsUpdate = true; } } },
  usunZDrogi(q) { const x = q.x; q.x += 1e5; this.cofki.push(() => { q.x = x; }); },
  /* co można zburzyć: wszystko, co nie jest budynkiem, garażem ani czymś naprawdę dużym */
  da(q) { return !q.dom && !q.bud && !q.garaz && !q.znak && !q.park && !q.jest && !q.drzewo && (q.r ? q.r < .75 : q.plot || q.siatka || q.niski || q.roboty && gracz.czolg || Math.max(q.w, q.d) <= (gracz.czolg ? 12 : 2.7)); },
  /* najechany przedmiot; (dx, dz) to kierunek jazdy, x i z miejsce uderzenia */
  zburz(q, x, z, dx, dz, V) {
    if (q.roboty) { this.usunZDrogi(q); for (const p of q.roboty) { p.x -= 1e5; this.cofki.push(() => { p.x += 1e5; }); } return 'mebel'; }
    if (q.brama) { LR.zlam(q, dx, dz); this.usunZDrogi(q); return 'plot'; }
    if ((q.plot || q.siatka) && q.w > 4) { this.przetnij(q, x, z); return 'plot'; } const wys = this.slup(q, dx, dz, V); if (!wys) this.splaszcz(q); this.zywoplot(q); this.usunZDrogi(q); return wys ? 'slup' : q.niski ? 'plot' : 'mebel';
  },
  /* latarnia, sygnalizator albo znak na rurze: przewraca się w całości razem z ramieniem i lampą */
  slup(q, dx, dz, V) {
    const r0 = (q.r || Math.max(q.w, q.d) / 2); if (r0 > .5) return 0; const gr = terenPod(q.x, q.z), RM = 3.6, S = []; let H = 0;
    for (const m of this.siatki(q, RM)) { const P = m.geometry.attributes.position.array, k = new Map(); for (let i = 0, n = P.length / 3; i < n; i++) { const y = P[i * 3 + 1]; if (y < gr + .04) { if (Math.hypot(P[i * 3] - q.x, P[i * 3 + 2] - q.z) < r0 + .2) k.set(i, 1); continue; } const d = Math.hypot(P[i * 3] - q.x, P[i * 3 + 2] - q.z); if (d > RM) continue; const s = d < r0 + .2; k.set(i, s ? 1 : 0); if (s && y > H) H = y; } if (k.size) S.push({ m, P, k }); }
    H -= gr; if (H < 1.6) return 0;
    /* rosnąca grupa: wspólne trójkąty albo styk wierzchołków powyżej dwóch metrów */
    for (const s of S) { const I = s.m.geometry.index, n = I ? I.count : s.P.length / 3, A = I ? I.array : null; s.tr = []; for (let i = 0; i < n; i += 3) { const a = A ? A[i] : i, b = A ? A[i + 1] : i + 1, c = A ? A[i + 2] : i + 2, x = s.k.has(a), y = s.k.has(b), z = s.k.has(c); if (!x && !y && !z) continue; if (x && y && z) s.tr.push(a, b, c); else { if (x) s.k.set(a, -1); if (y) s.k.set(b, -1); if (z) s.k.set(c, -1); } } }
    let nowe = []; for (const s of S) for (const [i, v] of s.k) if (v === 1) nowe.push([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]]); for (let r = 0; r < 7 && nowe.length; r++) { const dal = [], wez = (s, i) => { s.k.set(i, 1); dal.push([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]]); }, gora = nowe.filter(p => p[1] > gr + 2); for (const s of S) { for (let i = 0; i < s.tr.length; i += 3) { const T = [s.tr[i], s.tr[i + 1], s.tr[i + 2]]; if (T.some(j => s.k.get(j) === 1)) for (const j of T) if (s.k.get(j) === 0) wez(s, j); } for (const [i, v] of s.k) { if (v || s.P[i * 3 + 1] < gr + 2) continue; for (const p of gora) if (Math.abs(p[0] - s.P[i * 3]) < .34 && Math.abs(p[1] - s.P[i * 3 + 1]) < .34 && Math.abs(p[2] - s.P[i * 3 + 2]) < .34) { wez(s, i); break; } } } nowe = dal; }
    const cz = []; for (const s of S) { const l = []; for (const [i, v] of s.k) if (v === 1) l.push(i); if (l.length) cz.push(this.zapisz(s.m, l)); } if (!cz.length) return 0;
    /* oprze się o ścianę, jeśli jakaś jest na drodze */
    let maks = Math.PI / 2 - .015; for (let d = 1; d < H; d += .5) if (przeszkodyPrzy(q.x + dx * d, q.z + dz * d).some(e => jestMurem(e) && wypchnij(e, q.x + dx * d, q.z + dz * d, .1))) { maks = Math.asin(kl((d - .4) / H, .08, 1)); break; }
    this.padaja.push({ cz, x: q.x, z: q.z, gr, H, ox: dz, oz: -dx, kat: 0, w: .5 + Math.min(4.5, V * .22), maks, H0: H }); return H;
  },
  klatka(dt) {
    if (!dt) return; for (let i = this.padaja.length - 1; i >= 0; i--) { const d = this.padaja[i]; d.w += 1.5 * 9.81 / Math.max(2, d.H) * Math.sin(Math.max(.05, d.kat)) * dt; d.kat += d.w * dt; let kon = false; if (d.kat >= d.maks) { d.kat = d.maks; if (d.w > 1.1) { dzwiek.stuk(.6); iskry(d.x - d.oz * d.H * .7, .2 + d.gr, d.z + d.ox * d.H * .7, 0, 0, 6); d.w *= -.18; } else kon = true; } this.uloz(d); if (kon) this.padaja.splice(i, 1); }
  },
  uloz(d) {
    const c = Math.cos(d.kat), s = Math.sin(d.kat), ux = d.ox, uz = d.oz, ob = (x, y, z) => { const t = (ux * x + uz * z) * (1 - c); return [x * c - uz * y * s + ux * t, y * c + (uz * x - ux * z) * s, z * c + ux * y * s + uz * t]; };
    for (const q of d.cz) { const P = q.m.geometry.attributes.position, N = q.m.geometry.attributes.normal; q.idx.forEach((i, j) => { j *= 3; const e = ob(q.p0[j] - d.x, q.p0[j + 1] - d.gr, q.p0[j + 2] - d.z); P.setXYZ(i, d.x + e[0], d.gr + Math.max(.03, e[1]), d.z + e[2]); if (N) { const n = ob(q.n0[j], q.n0[j + 1], q.n0[j + 2]); N.setXYZ(i, n[0], n[1], n[2]); } }); this.odswiez(q.m); }
  },
  /* ławka, kosz, skrzynka, murek: wgniecione w ziemię */
  splaszcz(q, t0, gap) {
    const c = Math.cos(q.k || 0), s = Math.sin(q.k || 0), w = q.r ? q.r + .55 : q.w / 2 + .14, d = q.r ? q.r + .3 : q.d / 2 + .16, gr = terenPod(q.x, q.z), R = Math.min(gap || 9, Math.hypot(w, d)), sx = t0 ? q.x + c * t0 : q.x, sz = t0 ? q.z + s * t0 : q.z; for (const m of this.siatki({ x: sx, z: sz, c: q.c, szklo: q.szklo }, R)) { const P = m.geometry.attributes.position, A = P.array, l = []; for (let i = 0, n = A.length / 3; i < n; i++) { const y = A[i * 3 + 1] - gr; if (y < .1 || y > 3.4) continue; const X = A[i * 3] - q.x, Z = A[i * 3 + 2] - q.z, a = X * c + Z * s, b = -X * s + Z * c; if (Math.abs(b) < d && (gap ? Math.abs(a - t0) < gap + .05 : Math.abs(a) < w)) l.push(i); } if (!l.length) continue; this.zapisz(m, l); for (const i of l) { const y = A[i * 3 + 1] - gr; P.setXYZ(i, A[i * 3] + rozrzut(.07) + (q.plot ? y * .5 * -s : 0), gr + .03 + y * .06 + Math.random() * .03, A[i * 3 + 2] + rozrzut(.07) + (q.plot ? y * .5 * c : 0)); } this.odswiez(m); }
  },
  /* żywopłot ma liście w osobnych siatkach drzew */
  zywoplot(q) { if (!q.niski) return; for (const S of swiatyDrzew) if (S.G.visible) for (const k in S.g) if (k.startsWith('zywoplot')) { const l = S.g[k].l, i = l.findIndex(e => Math.abs(e.x - q.x) < .3 && Math.abs(e.z - q.z) < .3); if (i < 0) continue; const p = l.splice(i, 1)[0]; S.x = 1e9; this.cofki.push(() => { l.push(p); S.x = 1e9; }); liscie(q.x, q.z, 4); } },
  /* długie ogrodzenie: dziura na szerokość czołgu, a reszta stoi dalej */
  przetnij(q, x, z) {
    const c = Math.cos(q.k), s = Math.sin(q.k), t = (x - q.x) * c + (z - q.z) * s, gap = 2.3, W = q.w / 2, a = Math.max(-W, t - gap), b = Math.min(W, t + gap); if (b - a < .25) return; this.splaszcz(q, (a + b) / 2, (b - a) / 2);
    for (const m of this.siatki({ x: q.x + c * t, z: q.z + s * t, c: q.c }, 1)) {
      const g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, T = [], lx = i => (P.getX(i) - q.x) * c + (P.getZ(i) - q.z) * s, lz = i => -(P.getX(i) - q.x) * s + (P.getZ(i) - q.z) * c; for (let i = 0; i < n; i += 3) { const V = [0, 1, 2].map(j => (I ? I.getX(i + j) : i + j)); if (V.some(j => Math.abs(lz(j)) > .4)) continue; const X = V.map(lx); if (Math.min(...X) < a && Math.max(...X) > b) T.push(...V); } if (!T.length) continue;
      const N = new THREE.BufferGeometry(); for (const k in g.attributes) { const A = g.attributes[k], o = new Float32Array(T.length * A.itemSize), F = A.normalized ? 1 : 1; T.forEach((v, j) => { for (let e = 0; e < A.itemSize; e++) o[j * A.itemSize + e] = A.array[v * A.itemSize + e] * F; }); N.setAttribute(k, new THREE.BufferAttribute(o, A.itemSize)); } const R = N.attributes.position, prz = (A, i, x0) => { const L = (A.getX(i) - q.x) * c + (A.getZ(i) - q.z) * s; A.setX(i, A.getX(i) + c * (x0 - L)); A.setZ(i, A.getZ(i) + s * (x0 - L)); }; T.forEach((v, j) => { if (lx(v) < t) prz(R, j, b); }); const K = new THREE.Mesh(N, m.material); K.castShadow = m.castShadow; K.receiveShadow = m.receiveShadow; K.matrixAutoUpdate = false; m.parent.add(K); this.cofki.push(() => { if (K.parent) K.parent.remove(K); N.dispose(); });
      const l = [...new Set(T)].filter(v => lx(v) > t); this.zapisz(m, l); l.forEach(v => prz(P, v, a)); this.odswiez(m);
    }
    this.usunZDrogi(q); const x0 = q.x - 1e5; for (const [e, f] of [[-W, a], [b, W]]) if (f - e > .3) { const m = (e + f) / 2, o = { ...q, x: x0 + c * m, z: q.z + s * m, w: f - e }; if (q.c) LSprzeszkoda(q.c, o); else dodajPrzeszkode(o); this.cofki.push(() => { o.x += 1e5; }); } deski(x, z, 0, 0, false);
  },
  odNowa() { this.padaja = []; while (this.cofki.length) this.cofki.pop()(); }
};
