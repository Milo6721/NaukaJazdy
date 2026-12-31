/* ============================================================
   BURZENIE — latarnie, słupki, żywopłoty, płoty i ławki, które
   można przewrócić czołgiem, a w Crash mode także rozpędzonym autem.
   Elementy ulicy są zlane we wspólne siatki, więc wyszukujemy wierzchołki
   jednego przedmiotu i tylko je kładziemy na ziemi. Płoty, murki
   i palety rozpadają się na kawałki, które lecą, obracają się i leżą.
   ============================================================ */
'use strict';
const TWARDE = new Set(['droga', 'kostka', 'linie', 'teren', 'poswiata', 'woda', 'kamienica', 'okno', 'dachowka', 'blok']);
/* wysokości ogrodzeń z mapy, w kolejności rodzajów, i materiały, które na brzegu dziury się wyginają */
const PLOT_H = [1.5, 1.85, 1.3, .8, 1.45, 1.5, 1.45, 1.8], GIETKIE = new Set(['plot', 'plot2', 'metal', 'napisy']);
const burzenie = {
  padaja: [], cofki: [], kupki: [],
  korzen(q) { const M = gra.mod; return q.c ? q.c.G : M === ulice ? ulice.U && ulice.U.G : M && M.swiat ? null : swiat.miasto; },
  /* siatki, które mogą mieć coś w promieniu R od przedmiotu */
  siatki(q, R) {
    const G = this.korzen(q), L = []; if (!G) return L; const zle = this.zle || (this.zle = new Set([...TWARDE].map(k => MAT[k]).filter(Boolean))); G.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || o.userData.drut || zle.has(o.material) && !(q.szklo && o.material === MAT.okno) && !(q.tez && q.tez.some(k => MAT[k] === o.material))) return; const g = o.geometry; if (!g.attributes.position || !g.attributes.position.array) return; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; if (Math.hypot(b.center.x - q.x, b.center.z - q.z) < b.radius + R) L.push(o); }); return L;
  },
  zapisz(m, idx) { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, p0 = new Float32Array(idx.length * 3), n0 = new Float32Array(idx.length * 3); idx.forEach((i, j) => { p0.set([P.getX(i), P.getY(i), P.getZ(i)], j * 3); if (N) n0.set([N.getX(i), N.getY(i), N.getZ(i)], j * 3); }); const c = { m, idx, p0, n0 }; this.cofki.push(() => { c.idx.forEach((i, j) => { P.setXYZ(i, p0[j * 3], p0[j * 3 + 1], p0[j * 3 + 2]); if (N) N.setXYZ(i, n0[j * 3], n0[j * 3 + 1], n0[j * 3 + 2]); }); this.odswiez(m); }); return c; },
  odswiez(m) { for (const k of ['position', 'normal']) { const a = m.geometry.attributes[k]; if (a) { a.updateRange.offset = 0; a.updateRange.count = -1; a.needsUpdate = true; } } },
  usunZDrogi(q) { const x = q.x; q.x += 1e5; this.cofki.push(() => { q.x = x; }); },
  /* co można zburzyć: wszystko, co nie jest budynkiem, garażem ani czymś naprawdę dużym; moc: czołg albo pocisk */
  da(q, moc) { const c = moc === undefined ? ciezki(gracz) : moc; return !q.dom && !q.rampa && !q.bud && !q.garaz && !q.znak && !q.park && !q.jest && !q.drzewo && !!(q.r ? q.r < (c && q.c ? 4.2 : .75) : q.plot || q.siatka || q.niski || q.roboty && c || Math.max(q.w, q.d) <= (c ? 12 : 2.7)); },
  /* sama ziemia, bez gruzu, który na niej leży */
  ziemia(x, z) { return terenPod(x, z) - (zawal.l.length ? zawal.wys(x, z) : 0); },
  /* jak wysoki jest płot, murek albo inna rzecz */
  wys(q) { return q.h || (q.plot ? 1.7 : q.siatka ? 2.2 : q.niski ? 1.2 : 2.2); },
  /* najechany przedmiot; (dx, dz) to kierunek jazdy, x i z miejsce uderzenia; wyb: miejsce wybuchu, jeśli to pocisk */
  zburz(q, x, z, dx, dz, V, wyb) {
    const plot = q.plot || q.siatka || q.niski, H = { x, z, dx, dz, V, wyb, plot };
    if (q.roboty) { this.usunZDrogi(q); for (const p of q.roboty) { p.x -= 1e5; this.cofki.push(() => { p.x += 1e5; }); } return 'mebel'; }
    if (q.brama) { LR.zlam(q, dx, dz); this.usunZDrogi(q); return 'plot'; }
    if (q.drut) druty.zerwij(q.x, q.z);
    if (q.grupa) { grupy.zwal(q.grupa, H); return 'mebel'; }
    if (this.krzak(q, dx, dz, V, wyb)) { this.usunZDrogi(q); return 'mebel'; }
    if ((q.plot || q.siatka) && q.w > 4) { this.przetnij(q, H); return 'plot'; } const wys = this.slup(q, dx, dz, V);
    if (!wys) { if (plot) { const W = q.w / 2 + .12; this.rosliny(q, -W, W); this.rozrzuc(q, this.wytnij(q, -W, W, this.pas(q), H), H); } else if (q.stos || wyb && (q.tw && !q.zg || (q.r ? q.r < .75 : Math.max(q.w, q.d) < 5))) this.rozrzuc(q, this.wytnij(q, ...this.zasieg(q), H), H); else this.splaszcz(q, H); } this.zywoplot(q); this.usunZDrogi(q); return wys ? 'slup' : plot ? 'plot' : 'mebel';
  },
  /* krzak ma liście w osobnych siatkach drzew: pod gąsienicą się kładzie, a wysoki przewraca się jak drzewo */
  krzak(q, dx, dz, V, wyb) {
    if (!q.r || !q.c || !q.c.drz) return false; const l = q.c.drz, i = l.findIndex(e => Math.abs(e.x - q.x) < .05 && Math.abs(e.z - q.z) < .05); if (i < 0) return false; const p = l[i]; grupy.zDrzewa(p.x, p.z, dx, dz); liscie(q.x, q.z, wyb ? 9 : 4);
    if (p.g.startsWith('tuja') && p.sy > .5) { pancer.zetnij(q, dx, dz, V); return true; } if (wyb) { l.splice(i, 1); this.cofki.push(() => { l.push(p); lodz.zmiana = true; }); } else { const { s, sy, sz } = p; Object.assign(p, { s: s * 1.2, sy: sy * .16, sz: sz && sz * 1.2 }); this.cofki.push(() => { Object.assign(p, { s, sy, sz }); lodz.zmiana = true; }); } lodz.zmiana = true; return true;
  },
  /* latarnia, sygnalizator albo znak na rurze: przewraca się w całości razem z ramieniem i lampą */
  slup(q, dx, dz, V) {
    const r0 = (q.r || Math.max(q.w, q.d) / 2); if (r0 > (q.r && q.c ? 2.7 : .5)) return 0; const gr = this.ziemia(q.x, q.z), RM = r0 > .5 ? r0 + 5 : 3.6, S = []; let H = 0;
    for (const m of this.siatki(q, RM)) { const P = m.geometry.attributes.position.array, k = new Map(); for (let i = 0, n = P.length / 3; i < n; i++) { const y = P[i * 3 + 1]; if (y < gr + .04) { if (Math.hypot(P[i * 3] - q.x, P[i * 3 + 2] - q.z) < r0 + .2) k.set(i, 1); continue; } const d = Math.hypot(P[i * 3] - q.x, P[i * 3 + 2] - q.z); if (d > RM) continue; const s = d < r0 + .2; k.set(i, s ? 1 : 0); if (s && y > H) H = y; } if (k.size) S.push({ m, P, k }); }
    H -= gr; if (H < 1.6 || r0 > .5 && H < r0 * 2.6) return 0;
    /* rosnąca grupa: wspólne trójkąty albo styk wierzchołków powyżej dwóch metrów */
    for (const s of S) { const I = s.m.geometry.index, n = I ? I.count : s.P.length / 3, A = I ? I.array : null; s.tr = []; for (let i = 0; i < n; i += 3) { const a = A ? A[i] : i, b = A ? A[i + 1] : i + 1, c = A ? A[i + 2] : i + 2, x = s.k.has(a), y = s.k.has(b), z = s.k.has(c); if (!x && !y && !z) continue; if (x && y && z) s.tr.push(a, b, c); else { if (x) s.k.set(a, -1); if (y) s.k.set(b, -1); if (z) s.k.set(c, -1); } } }
    let nowe = []; for (const s of S) for (const [i, v] of s.k) if (v === 1) nowe.push([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]]); for (let r = 0; r < 7 && nowe.length; r++) { const dal = [], wez = (s, i) => { s.k.set(i, 1); dal.push([s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]]); }, gora = nowe.filter(p => p[1] > gr + 2); for (const s of S) { for (let i = 0; i < s.tr.length; i += 3) { const T = [s.tr[i], s.tr[i + 1], s.tr[i + 2]]; if (T.some(j => s.k.get(j) === 1)) for (const j of T) if (s.k.get(j) === 0) wez(s, j); } for (const [i, v] of s.k) { if (v || s.P[i * 3 + 1] < gr + 2) continue; for (const p of gora) if (Math.abs(p[0] - s.P[i * 3]) < .34 && Math.abs(p[1] - s.P[i * 3 + 1]) < .34 && Math.abs(p[2] - s.P[i * 3 + 2]) < .34) { wez(s, i); break; } } } nowe = dal; }
    let H1 = [dx, dz]; const cz = []; for (const s of S) { const l = []; for (const [i, v] of s.k) if (v === 1) l.push(i); if (l.length) cz.push(this.zapisz(s.m, l)); } if (!cz.length) return 0;
    /* oprze się o ścianę, jeśli jakaś jest na drodze */
    let maks = 0; for (const a of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.2, -2.2, 3.1]) { /* tuż przy ścianie pada w bok, gdzie ma miejsce */ const ex = dx * Math.cos(a) - dz * Math.sin(a), ez = dx * Math.sin(a) + dz * Math.cos(a); let m = Math.PI / 2 - .015; for (let d = 1; d < H; d += .5) if (przeszkodyPrzy(q.x + ex * d, q.z + ez * d).some(e => jestMurem(e) && wypchnij(e, q.x + ex * d, q.z + ez * d, .1))) { m = Math.asin(kl((d - .4) / H, .08, 1)); break; } if (m > maks + .05) { maks = m; H1 = [ex, ez]; } if (m > .95) break; } [dx, dz] = H1;
    this.padaja.push({ cz, x: q.x, z: q.z, gr, H, ox: dz, oz: -dx, kat: 0, w: .5 + Math.min(4.5, V * .22), maks, H0: H }); return H;
  },
  klatka(dt) {
    if (!dt) return; druty.klatka(dt); grupy.klatka(dt); for (let i = this.kupki.length - 1; i >= 0; i--) { const K = this.kupki[i]; if (K.C && !K.C.klucze.size) this.zabierz(K); else if (K.czynne) this.lec(K, dt); } for (let i = this.padaja.length - 1; i >= 0; i--) { const d = this.padaja[i]; d.w += 1.5 * 9.81 / Math.max(2, d.H) * Math.sin(Math.max(.05, d.kat)) * dt; d.kat += d.w * dt; let kon = false; if (d.kat >= d.maks) { d.kat = d.maks; if (d.w > 1.1) { dzwiek.stuk(.6); iskry(d.x - d.oz * d.H * .7, .2 + d.gr, d.z + d.ox * d.H * .7, 0, 0, 6); d.w *= -.18; } else kon = true; } this.uloz(d); if (kon) this.padaja.splice(i, 1); }
  },
  uloz(d) {
    const c = Math.cos(d.kat), s = Math.sin(d.kat), ux = d.ox, uz = d.oz, ob = (x, y, z) => { const t = (ux * x + uz * z) * (1 - c); return [x * c - uz * y * s + ux * t, y * c + (uz * x - ux * z) * s, z * c + ux * y * s + uz * t]; };
    for (const q of d.cz) { const P = q.m.geometry.attributes.position, N = q.m.geometry.attributes.normal; q.idx.forEach((i, j) => { j *= 3; const e = ob(q.p0[j] - d.x, q.p0[j + 1] - d.gr, q.p0[j + 2] - d.z); P.setXYZ(i, d.x + e[0], d.gr + Math.max(.03, e[1]), d.z + e[2]); if (N) { const n = ob(q.n0[j], q.n0[j + 1], q.n0[j + 2]); N.setXYZ(i, n[0], n[1], n[2]); } }); this.odswiez(q.m); }
  },
  /* zasięg rzeczy w jej układzie: od–do wzdłuż i połowa w poprzek; zas: ile wystaje poza przeszkodę, np. ramię koparki */
  zasieg(q) { const w = q.zas || (q.r ? q.r + .55 : q.w / 2 + .14); return [-w, w, q.zas || (q.r ? q.r + .3 : q.d / 2 + .16)]; },
  /* które trójkąty siatki m należą do domów; ich nie ruszamy */
  domowe(q, m) { const l = []; if (q.c && q.c.domy) for (const D of q.c.domy) for (const c of D.cz || []) if (c.h.mesh === m) l.push([c.i0, c.i1]); return l; },
  /* ławka, kosz, skrzynka, koparka: wgniecione w ziemię; ten sam punkt zawsze trafia w to samo miejsce, więc blacha się nie rozłazi */
  splaszcz(q, H) {
    const c = Math.cos(q.k || 0), s = Math.sin(q.k || 0), [, w, d] = this.zasieg(q), gr = this.ziemia(q.x, q.z), zg = H && H.wyb && q.zg && !q.pyl ? Math.max(q.zg, .3) : q.zg || .06, prog = q.tez ? .16 : .1, sz = (x, y, z, n) => { const a = Math.sin(x * 12.99 + y * 37.7 + z * 78.23 + n) * 43758.5453; return (a - Math.floor(a) - .5) * 2; };
    for (const m of this.siatki(q, Math.hypot(w, d))) {
      const P = m.geometry.attributes.position, A = P.array, n = A.length / 3, l = [], dom = this.domowe(q, m), I = m.geometry.index, zak = dom.length ? new Set() : null; if (zak) for (const [a, b] of dom) for (let i = a; i < b; i++) zak.add(I.array[i]);
      for (let i = 0; i < n; i++) { const X = A[i * 3] - q.x, Z = A[i * 3 + 2] - q.z; if (Math.abs(X) > w + d || Math.abs(Z) > w + d) continue; const y = A[i * 3 + 1] - gr; if (y < prog || y > 3.4) continue; if (q.r ? Math.hypot(X, Z) < Math.max(w, d) : Math.abs(X * c + Z * s) < w && Math.abs(-X * s + Z * c) < d) if (!zak || !zak.has(i)) l.push(i); }
      if (!l.length) continue; this.zapisz(m, l); const roz = 1 + (q.rozl || 0); for (const i of l) { const x = A[i * 3], y = A[i * 3 + 1] - gr, z = A[i * 3 + 2], r = q.tw && zg > .1 ? (H && H.wyb ? .2 : .13) : .07; P.setXYZ(i, q.x + (x - q.x) * roz + sz(x, y, z, 1) * r + (H ? H.dx * y * .16 : 0), gr + .03 + y * zg + (sz(x, y, z, 2) + 1) * (zg > .1 ? .05 : .015), q.z + (z - q.z) * roz + sz(x, y, z, 3) * r + (H ? H.dz * y * .16 : 0)); } this.odswiez(m);
    }
    if (q.pyl) for (let i = 0; i < 30; i++) { const a = Math.random() * TAU; czastka(q.x + Math.cos(a) * q.r * .6, gr + losuj(.2, .9), q.z + Math.sin(a) * q.r * .6, Math.cos(a) * 3 + (H ? H.dx * 3 : 0), losuj(.4, 3), Math.sin(a) * 3 + (H ? H.dz * 3 : 0), losuj(.7, 1.6), .3, 1.4, [.78, .66, .44], .42, 3, 1); }
    if (q.tw) { iskry(q.x, gr + .9, q.z, H ? H.dx : 0, H ? H.dz : 0, 16); dzwiek.zgniot(1); for (const [T, K, n] of [['lusterko', 0x24272a, 2], ['tynk', q.kol || 0xe2a81c, 7]]) for (let i = 0; i < n; i++) odpada(T, q.x + rozrzut(.8), gr + losuj(.4, 1.6), q.z + rozrzut(.8), rozrzut(3) + (H ? H.dx * 3 : 0), losuj(1.5, 4), rozrzut(3) + (H ? H.dz * 3 : 0), K); }
  },
  /* żywopłot ma liście w osobnych siatkach drzew */
  zywoplot(q) { if (!q.niski) return; for (const S of swiatyDrzew) if (S.G.visible) for (const k in S.g) if (k.startsWith('zywoplot')) { const l = S.g[k].l, i = l.findIndex(e => Math.abs(e.x - q.x) < .3 && Math.abs(e.z - q.z) < .3); if (i < 0) continue; const p = l.splice(i, 1)[0]; S.x = 1e9; this.cofki.push(() => { l.push(p); S.x = 1e9; }); liscie(q.x, q.z, 4); } },
  /* rośliny wplecione w żywopłot */
  rosliny(q, a, b) { if (!q.gb || !q.c || !q.c.drz) return; const c = Math.cos(q.k), s = Math.sin(q.k), l = q.c.drz, zn = l.filter(p => { const x = p.x - q.x, z = p.z - q.z, u = x * c + z * s; return u > a - .5 && u < b + .5 && Math.abs(-x * s + z * c) < .3; }); if (!zn.length) return; for (const p of zn) l.splice(l.indexOf(p), 1); liscie(q.x + c * (a + b) / 2, q.z + s * (a + b) / 2, 7); lodz.zmiana = true; this.cofki.push(() => { l.push(...zn); lodz.zmiana = true; }); },
  /* pół szerokości pasa, w którym leży płot; gb: połowa widocznej grubości */
  pas(q) { return Math.max(.36, (q.gb || q.d / 2) + .24); },
  /* długie ogrodzenie: dziura na szerokość czołgu, a reszta stoi dalej */
  przetnij(q, H) {
    const c = Math.cos(q.k), s = Math.sin(q.k), t = (H.x - q.x) * c + (H.z - q.z) * s, gap = H.wyb ? 3 : 2.3, W = q.w / 2; let a = Math.max(-W, t - gap), b = Math.min(W, t + gap); if (b - a < .25) return; if (a + W < .9) a = -W; if (W - b < .9) b = W; const A = a === -W ? a - .12 : a, B = b === W ? b + .12 : b; this.rosliny(q, a, b); this.rozrzuc(q, this.wytnij(q, A, B, this.pas(q), H), H);
    this.usunZDrogi(q); const x0 = q.x - 1e5; for (const [e, f] of [[-W, a], [b, W]]) if (f - e > .3) { const m = (e + f) / 2, o = { ...q, x: x0 + c * m, z: q.z + s * m, w: f - e }; if (q.c) LSprzeszkoda(q.c, o); else dodajPrzeszkode(o); this.cofki.push(() => { o.x += 1e5; }); }
  },
  /* Wyjmuje ze wspólnych siatek to, co leży w pasie od a do b wzdłuż rzeczy i ±D w poprzek. Zwraca luźne trójkąty w układzie rzeczy,
     a to, co wystaje poza pas, zostaje przycięte na brzegu: przęsła są tam pogięte, mur ma widoczny przełom. */
  wytnij(q, a, b, D, H) {
    const c = Math.cos(q.k || 0), s = Math.sin(q.k || 0), t = (a + b) / 2, gr = this.ziemia(q.x + c * t, q.z + s * t), O = [], zn = Math.sign(-H.dx * s + H.dz * c) || 1;
    const utnij = (v, i, g, zw) => { const o = []; for (let j = 0; j < v.length; j++) { const e = v[j], f = v[(j + 1) % v.length], p = (e[i] - g) * zw, r = (f[i] - g) * zw; if (p <= 0) o.push(e); if (p < 0 && r > 0 || p > 0 && r < 0) { const k = p / (p - r); o.push(e.map((x, n) => x + (f[n] - x) * k)); } } return o.length > 2 ? o : null; }; this.utnij = utnij;
    for (const m of this.siatki({ x: q.x + c * t, z: q.z + s * t, c: q.c, tez: q.tez, szklo: q.szklo }, (b - a) / 2 + D)) {
      const G = m.geometry, T = G.attributes, P = T.position.array, N = T.normal.array, U = T.uv && T.uv.array, K = T.color && T.color.array, I = G.index && G.index.array, nv = P.length / 3, F = new Uint8Array(nv); let jest = false;
      for (let i = 0; i < nv; i++) { const x = P[i * 3] - q.x, z = P[i * 3 + 2] - q.z, v = -x * s + z * c; if (v > D || v < -D) continue; const y = P[i * 3 + 1] - gr; if (y < -1.4 || y > 3.7) continue; const u = x * c + z * s; F[i] = u < a ? 1 : u > b ? 2 : 3; jest = true; } if (!jest) continue;
      const n = I ? I.length : nv, dom = this.domowe(q, m), nm = [...Object.keys(MAT)].find(k => MAT[k] === m.material) || '', zg = GIETKIE.has(nm), zas = [], L = [], brz = { a: [1e9, -1e9, 1e9, -1e9, null], b: [1e9, -1e9, 1e9, -1e9, null] };
      for (let i = 0; i < n; i += 3) {
        const j = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2], f = F[j[0]], g = F[j[1]], h = F[j[2]]; if (!f || !g || !h || f === g && g === h && f !== 3 || j[0] === j[1] && j[1] === j[2]) continue; if (dom.some(e => i >= e[0] && i < e[1])) continue; if (Math.max(P[j[0] * 3 + 1], P[j[1] * 3 + 1], P[j[2] * 3 + 1]) < gr + .05) continue;
        if (!H.plot && !(f === 3 && g === 3 && h === 3)) continue; /* z ławki albo koparki bierzemy tylko to, co całe należy do niej */
        const v = j.map(e => { const x = P[e * 3] - q.x, z = P[e * 3 + 2] - q.z, nx = N[e * 3], nz = N[e * 3 + 2]; return [x * c + z * s, P[e * 3 + 1] - gr, -x * s + z * c, nx * c + nz * s, N[e * 3 + 1], -nx * s + nz * c, U ? U[e * 2] : 0, U ? U[e * 2 + 1] : 0, K ? K[e * 3] : 1, K ? K[e * 3 + 1] : 1, K ? K[e * 3 + 2] : 1]; }); zas.push(i); if (f === 3 && g === 3 && h === 3) { O.push({ m, nm, v }); continue; }
        let w = v; const wez = (l, e) => { for (const p of l) if (Math.abs(p[0] - e) < 1e-4) { const B = e === a ? brz.a : brz.b; B[0] = Math.min(B[0], p[1]); B[1] = Math.max(B[1], p[1]); B[2] = Math.min(B[2], p[2]); B[3] = Math.max(B[3], p[2]); B[4] = p; } };
        const le = utnij(v, 0, a, 1), pr = utnij(v, 0, b, -1); if (le) { L.push(le); wez(le, a); } if (pr) { L.push(pr); wez(pr, b); } w = utnij(w, 0, a, -1); if (w) w = utnij(w, 0, b, 1); if (w) O.push({ m, nm, v: w });
      }
      if (!zas.length) continue; if (I) { const st = zas.map(i => [I[i], I[i + 1], I[i + 2]]); for (const i of zas) I[i + 1] = I[i + 2] = I[i]; G.index.needsUpdate = true; this.cofki.push(() => { zas.forEach((i, j) => I.set(st[j], i)); G.index.needsUpdate = true; }); } else { const l = []; for (const i of zas) l.push(i, i + 1, i + 2); this.zapisz(m, l); for (const i of l) T.position.setXYZ(i, q.x, -60, q.z); this.odswiez(m); }
      if (!zg) for (const [B, e, zw] of [[brz.a, a, 1], [brz.b, b, -1]]) if (B[4] && B[3] - B[2] > .07) L.push(this.denko(B, e, zw)); if (!L.length) continue;
      /* zagięty brzeg: im bliżej dziury, tym mocniej wygięty w stronę jazdy */
      const X = []; for (const l of L) { let cz = [l]; if (zg) { const lim = [a - .55, b + .55]; cz = []; for (const e of [utnij(l, 0, lim[0], 1), ...[utnij(l, 0, lim[0], -1)].flatMap(r => (r ? [utnij(r, 0, lim[1], 1), utnij(r, 0, lim[1], -1)] : []))]) if (e) cz.push(e); } for (const v of cz) for (let i = 2; i < v.length; i++) for (const p of [v[0], v[i - 1], v[i]]) { const r = p.slice(); if (zg && r[1] > .05) { const o = kl(1 - Math.min(Math.abs(p[0] - a), Math.abs(p[0] - b)) / .55, 0, 1); r[2] += zn * o * r[1] * (.5 + .3 * Math.sin(p[0] * 7)); r[1] *= 1 - o * .3; } X.push(r); } }
      const M = this.siatkaZ(m, X, q, c, s, gr, 0, 0, 0); M.matrixAutoUpdate = false; M.castShadow = m.castShadow; M.receiveShadow = m.receiveShadow; m.parent.add(M); this.cofki.push(() => { if (M.parent) M.parent.remove(M); M.geometry.dispose(); });
    }
    return { l: O, a, b, c, s, gr };
  },
  /* przełom muru na brzegu dziury */
  denko(B, u, zw) { const k = B[4].slice(8, 11).map(e => e * .72), p = (y, z) => [u, y, z, zw, 0, 0, z, y, ...k], l = [p(B[0], B[2]), p(B[0], B[3]), p(B[1], B[3]), p(B[1], B[2])]; return zw > 0 ? l.reverse() : l; },
  /* siatka z wierzchołków w układzie rzeczy, w miejscach w świecie gry */
  siatkaZ(m, X, q, c, s, gr) { const n = X.length, p = new Float32Array(n * 3), N = new Float32Array(n * 3), u = new Float32Array(n * 2), k = new Float32Array(n * 3); X.forEach((v, i) => { p[i * 3] = q.x + v[0] * c - v[2] * s; p[i * 3 + 1] = gr + v[1]; p[i * 3 + 2] = q.z + v[0] * s + v[2] * c; N[i * 3] = v[3] * c - v[5] * s; N[i * 3 + 1] = v[4]; N[i * 3 + 2] = v[3] * s + v[5] * c; u[i * 2] = v[6]; u[i * 2 + 1] = v[7]; k.set(v.slice(8, 11), i * 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return new THREE.Mesh(g, m.material); },
  /* ---------- kawałki, które odpadły ----------
     Każdy leci jak bryła: spada, odbija się raz albo dwa razy i kładzie się na najbliższym płaskim boku. */
  rozrzuc(q, T, H) {
    const { c, s, gr } = T, plot = q.plot || q.siatka || q.niski, B = new Map(), dod = (k, m, nm, v) => { let b = B.get(k); if (!b) B.set(k, b = { cz: new Map(), o: [1e9, -1e9, 1e9, -1e9, 1e9, -1e9] }); let l = b.cz.get(m); if (!l) b.cz.set(m, l = []); for (let i = 2; i < v.length; i++) l.push(v[0], v[i - 1], v[i]); for (const p of v) for (let i = 0; i < 3; i++) { b.o[i * 2] = Math.min(b.o[i * 2], p[i]); b.o[i * 2 + 1] = Math.max(b.o[i * 2 + 1], p[i]); } }; if (!T.l.length) return;
    if (!plot) for (const { m, nm, v } of T.l) dod(q.stos ? Math.floor((v.reduce((a, p) => a + p[1], 0) / v.length + .04) / q.stos) : 0, m, nm, v);
    else { /* płot dzieli się na nierówne odcinki około metra */ const n = Math.max(1, Math.round((T.b - T.a) / 1.1)), E = [T.a - 1]; for (let i = 1; i < n; i++) E.push(lerp(T.a, T.b, (i + rozrzut(.28)) / n)); E.push(T.b + 1); const brz = new Map();
      for (const { m, nm, v } of T.l) { const x0 = Math.min(...v.map(p => p[0])), x1 = Math.max(...v.map(p => p[0])), sr = (x0 + x1) / 2; if (x1 - x0 < .34) { dod(E.findIndex(e => e > sr) - 1, m, nm, v); continue; } for (let i = 0; i < n; i++) { if (x1 <= E[i] || x0 >= E[i + 1]) continue; let w = this.utnij(v, 0, E[i], -1); if (w) w = this.utnij(w, 0, E[i + 1], 1); if (!w) continue; dod(i, m, nm, w); if (!GIETKIE.has(nm)) for (const p of w) for (const [e, zw] of [[E[i], -1], [E[i + 1], 1]]) if (Math.abs(p[0] - e) < 1e-4) { const k = i + '|' + zw + '|' + nm; let b = brz.get(k); if (!b) brz.set(k, b = { i, m, nm, e, zw, B: [1e9, -1e9, 1e9, -1e9, p] }); b.B[0] = Math.min(b.B[0], p[1]); b.B[1] = Math.max(b.B[1], p[1]); b.B[2] = Math.min(b.B[2], p[2]); b.B[3] = Math.max(b.B[3], p[2]); } } }
      for (const b of brz.values()) if (b.B[3] - b.B[2] > .07) dod(b.i, b.m, b.nm, this.denko(b.B, b.e, b.zw)); }
    /* wspólna siatka na materiał, żeby nie mnożyć obiektów */
    const S = new Map(), K = { q, gr, bryly: [], M: [], czynne: true, C: q.c }; for (const b of B.values()) for (const [m, l] of b.cz) S.set(m, (S.get(m) || 0) + l.length); for (const [m, n] of S) { const M = this.siatkaZ(m, Array(n).fill([0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1]), q, c, s, gr); M.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage); M.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.matrixAutoUpdate = false; M.castShadow = m.castShadow; M.receiveShadow = m.receiveShadow; M.userData.n = 0; scena.add(M); S.set(m, M); K.M.push(M); }
    const W = H.wyb, Q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(q.k || 0));
    for (const b of B.values()) {
      const o = b.o, m = [(o[0] + o[1]) / 2, (o[2] + o[3]) / 2, (o[4] + o[5]) / 2], h = [(o[1] - o[0]) / 2, (o[3] - o[2]) / 2, (o[5] - o[4]) / 2], x = q.x + m[0] * c - m[2] * s, z = q.z + m[0] * s + m[2] * c, sz = q.tw ? .45 : 1, R = { x, y: gr + m[1], z, h, cz: [], Q: Q0.clone(), st: 1, od: 0, t: 0 }, zw = W ? losuj(.42, .8) : 1;
      for (const [M0, l] of b.cz) { const M = S.get(M0), od = M.userData.n; M.userData.n += l.length; const p = new Float32Array(l.length * 3), n = new Float32Array(l.length * 3), u = M.geometry.attributes.uv.array, k = M.geometry.attributes.color.array; l.forEach((v, i) => { for (let e = 0; e < 3; e++) { p[i * 3 + e] = v[e] - m[e]; n[i * 3 + e] = v[3 + e]; k[(od + i) * 3 + e] = v[8 + e] * zw; } u[(od + i) * 2] = v[6]; u[(od + i) * 2 + 1] = v[7]; }); R.cz.push({ M, od, p, n }); }
      if (W) { const ax = x - H.x, az = z - H.z, l = Math.hypot(ax, az) || 1, f = losuj(5, 12) * kl(1.25 - l / 6, .4, 1) * sz, kx = W.k === undefined ? 0 : Math.cos(W.k), kz = W.k === undefined ? 0 : Math.sin(W.k), vx = ax / l * .7 + kx * .8 + rozrzut(.4), vz = az / l * .7 + kz * .8 + rozrzut(.4); R.v = [vx * f, losuj(4.5, 9.5) * kl(1.2 - l / 8, .5, 1) * (q.tw ? .6 : 1), vz * f]; R.w = new THREE.Vector3(vz * losuj(3, 9), rozrzut(4), -vx * losuj(3, 9)).multiplyScalar(sz); }
      else { const v = Math.min(9, H.V) * losuj(.4, .85) + .8, b2 = rozrzut(1.1); R.v = [H.dx * v - H.dz * b2, losuj(.6, 2.4) + (q.stos ? .8 : 0), H.dz * v + H.dx * b2]; R.w = new THREE.Vector3(H.dz, 0, -H.dx).multiplyScalar(losuj(2.4, 5.4)); R.w.y = rozrzut(1.6); }
      K.bryly.push(R);
    }
    this.kupki.push(K); this.cofki.push(() => this.zabierz(K)); if (this.kupki.length > 44) this.zabierz(this.kupki[0]); for (const M of K.M) M.geometry.boundingSphere = null; this.ulozKupke(K);
    if (plot && !q.gb) deski(q.x + c * (T.a + T.b) / 2, q.z + s * (T.a + T.b) / 2, H.dx * 5, H.dz * 5, false);
  },
  zabierz(K) { const i = this.kupki.indexOf(K); if (i >= 0) this.kupki.splice(i, 1); for (const M of K.M) { scena.remove(M); M.geometry.dispose(); } K.M = []; K.bryly = []; },
  /* najniższy punkt bryły względem jej środka */
  dol(b) { const e = _m1.makeRotationFromQuaternion(b.Q).elements; return Math.abs(e[1]) * b.h[0] + Math.abs(e[5]) * b.h[1] + Math.abs(e[9]) * b.h[2]; },
  lec(K, dt) {
    let czynne = false; for (const b of K.bryly) {
      if (b.st === 3) continue; czynne = true; b.t += dt; b.brud = true;
      if (b.st === 1) {
        b.v[1] -= 9.81 * dt; b.x += b.v[0] * dt; b.y += b.v[1] * dt; b.z += b.v[2] * dt; const w = b.w.length(); if (w > .01) b.Q.premultiply(_q1.setFromAxisAngle(_v1.copy(b.w).divideScalar(w), w * dt)).normalize(); const d = this.dol(b); if (b.y - d > K.gr || b.v[1] > 0) { if (b.t < 8) continue; }
        b.y = K.gr + d; const u = -b.v[1]; if (u > 2.6 && b.od < 2) { b.od++; b.v[1] = u * .26; b.v[0] *= .62; b.v[2] *= .62; b.w.multiplyScalar(.55); if (Math.random() < .5) dzwiek.stuk(losuj(.12, .3)); for (let i = 0; i < 3; i++) czastka(b.x + rozrzut(.4), K.gr + .1, b.z + rozrzut(.4), rozrzut(1.2), losuj(.2, .9), rozrzut(1.2), losuj(.5, 1.1), .2, 1, K_KURZ, .26, 0, 1.4); continue; }
        /* kładzie się: cienki bok do dołu, a gdy kawałek jest gruby, to bok najbliższy ziemi */
        const e = _m1.makeRotationFromQuaternion(b.Q).elements, os = [e[1], e[5], e[9]], h = b.h, m = Math.min(...h); let k = 0, n = -1; for (let i = 0; i < 3; i++) { const o = Math.abs(os[i]) + (h[i] < m * 1.3 ? .8 : 0) - (h[i] > 3 * m ? .4 : 0); if (o > n) { n = o; k = i; } } const Y = _v1.set(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]), U = _v2.set(0, os[k] < 0 ? -1 : 1, 0); b.Q0 = b.Q.clone(); b.Q1 = _q1.setFromUnitVectors(Y, U).multiply(b.Q).clone(); b.st = 2; b.u = 0; continue;
      }
      b.u = Math.min(1, b.u + dt / .3); b.Q.copy(b.Q0).slerp(b.Q1, b.u * b.u * (3 - 2 * b.u)); const t = Math.exp(-dt * 5); b.v[0] *= t; b.v[2] *= t; b.x += b.v[0] * dt; b.z += b.v[2] * dt; b.y = K.gr + this.dol(b) + .012; if (b.u >= 1 && Math.hypot(b.v[0], b.v[2]) < .15) b.st = 3;
    }
    this.ulozKupke(K); K.czynne = czynne;
  },
  ulozKupke(K) { for (const b of K.bryly) { if (b.brud === false) continue; b.brud = false; const e = _m1.makeRotationFromQuaternion(b.Q).elements; for (const { M, od, p, n } of b.cz) { const P = M.geometry.attributes.position.array, N = M.geometry.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { const j = od * 3 + i, x = p[i], y = p[i + 1], z = p[i + 2], u = n[i], v = n[i + 1], w = n[i + 2]; P[j] = b.x + e[0] * x + e[4] * y + e[8] * z; P[j + 1] = b.y + e[1] * x + e[5] * y + e[9] * z; P[j + 2] = b.z + e[2] * x + e[6] * y + e[10] * z; N[j] = e[0] * u + e[4] * v + e[8] * w; N[j + 1] = e[1] * u + e[5] * v + e[9] * w; N[j + 2] = e[2] * u + e[6] * v + e[10] * w; } } } for (const M of K.M) { M.geometry.attributes.position.needsUpdate = M.geometry.attributes.normal.needsUpdate = true; } },
  odNowa() { this.padaja = []; while (this.cofki.length) this.cofki.pop()(); while (this.kupki.length) this.zabierz(this.kupki[0]); }
};
