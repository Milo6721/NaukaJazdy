/* ============================================================
   ULICA NIESZAWSKA (Łódź Widzew): firma Business Software
   Consulting pod numerem 20/26, sąsiednie domy, szkoła i boisko.
   Położenie, obrysy, bramy i zieleń pochodzą z mapy, kolory dachów
   ze zdjęć satelitarnych; wygląd ścian jest dobrany do rodzaju domu.
   s: metry wzdłuż ulicy od Częstochowskiej na południe,
   n: metry w bok od osi jezdni (dodatnie na zachód, ujemne na wschód).
   ============================================================ */
'use strict';
{
  const AX = 2602.4, AZ = 892.7, CX = .1755, SZ = .9845, kS = Math.atan2(SZ, CX), kN = kS + Math.PI, kZ = Math.atan2(CX, -SZ), kW = kZ + Math.PI;
  const G = (s, n) => [AX + CX * s - SZ * n, AZ + SZ * s + CX * n], sn = (x, z) => { const a = x - AX, b = z - AZ; return [CX * a + SZ * b, -SZ * a + CX * b]; }, pr = (s0, s1, n0, n1) => [G(s0, n0), G(s1, n0), G(s1, n1), G(s0, n1)], L = (...p) => p.map(q => G(...q));
  const GRANAT = '#1d3a6b', GRAF = 0x3f454b, BIEL = 0xf1f0ea, CIEMNA = [.72, .82, .72], ZLOTY = [1.5, 1.32, .6], SREBRNY = [1.15, 1.2, 1.7];
  const napis = (w, h, t, r, kol, tlo) => (g, W, H) => { if (tlo) { g.fillStyle = tlo; g.fillRect(0, 0, W, H); } g.fillStyle = kol; g.textBaseline = 'middle'; g.textAlign = 'left'; t.forEach(([s, x, y, m, gr]) => { let R = m * H; do { g.font = `${gr || 700} ${R}px Arial, Helvetica, sans-serif`; R *= .96; } while (g.measureText(s).width > W * (r - x)); g.fillText(s, x * W, y * H); }); };

  /* ---------- firma pod 20/26: dwa piętra, wstęgi okien, przeszklone wejście od ulicy ---------- */
  function firma(C, b, R) {
    const wsch = (nx, nz) => nx * SZ - nz * CX > .7, H = 7.7, okna = (l, o) => ({ rz: [[1.05, 1.75], [4.35, 1.75]].map(([y, h]) => Object.assign({ nr: LE.biuro, y, h, w: 2.7, co: 3.35, od: 1, do: 1, kol: 0xffffff }, o)), pasy: [[.98, 1.9, GRAF, .035], [4.28, 1.9, GRAF, .035]].map(q => q) });
    const w = LRblok(C, b, R, { H, kol: BIEL, cok: [.6, 0x5c6166], att: [.45, 0x4a5056], dach: b.kD || 0x5d5d56, naDachu: [[R.x - 2, R.z - 12, 'klima'], [R.x - 3.5, R.z - 8, 'klima'], [R.x + 1, R.z + 9, 'komin'], [R.x - 4, R.z + 13, 'swietlik'], [R.x + 1.5, R.z - 2, 'antena']], sciana(i, l, nx, nz, a, c) {
      const mz = (a[1] + c[1]) / 2, [s, n] = sn((a[0] + c[0]) / 2, mz); if (wsch(nx, nz) && n < 24) { /* ryzalit z wejściem */ return { kol: 0xdfe2e4, mat: 'kaseton', rz: [{ nr: LE.jasne, y: 3.75, h: 3.3, w: 2.05, ciag: 1, od: .7, do: .7 }], wlasne() { const u = l / 2; LRok(C, LE.wejscie, a, c, u, .16, 3.3, 2.7); LRok(C, LE.pion, a, c, u - 2.75, .16, 1.5, 2.7); LRok(C, LE.pion, a, c, u + 2.75, .16, 1.5, 2.7); LRdaszek(C, a, c, u, 3.05, 5.6, 2.1, GRAF, 1); LRszyld(C, 'bsc-wejscie', a, c, u, 3.32, 5.4, .42, 900, napis(1, 1, [['BUSINESS SOFTWARE CONSULTING', .03, .53, .8]], .97, '#ffffff', GRANAT), .12); return u; } }; }
      if (l < 9) return { kol: 0xdfe2e4, mat: 'kaseton', rz: l > 5 ? [{ nr: LE.pion, y: 1.05, h: 1.75, w: 1.2, co: 2.2, od: 1.4, do: 1.4 }, { nr: LE.pion, y: 4.35, h: 1.75, w: 1.2, co: 2.2, od: 1.4, do: 1.4 }] : [] };
      const q = okna(l); if (wsch(nx, nz) && s < 160) q.wlasne = () => LRszyld(C, 'bsc-fasada', a, c, l / 2, 6.32, 11.5, .86, 1500, napis(1, 1, [['Business Software Consulting', .02, .53, .86]], .98, GRANAT), .07, 1); return q; } });
    return w;
  }
  /* parterowe zaplecze za firmą */
  const zaplecze = (C, b, R) => LRblok(C, b, R, { H: 3.7, kol: 0xe4e2da, cok: [.45, 0x6a6e72], att: [.25, 0x4a5056], dach: b.kD || 0x5d5452, sciana: (i, l, nx, nz) => (l < 4 ? {} : nx * CX + nz * SZ > .7 ? { rz: [{ nr: LE.zaluzja, y: .05, h: 2.7, w: 2.9, co: 3.6 }] } : { rz: [{ nr: LE.waskie, y: 1.1, h: 1.35, w: 1.5, co: 3 }] }) });
  /* Nieszawska 6/8: warsztat i biuro z jasnym blaszanym dachem */
  const warsztat = (C, b, R) => LRblok(C, b, R, { H: 5.1, kol: 0xd9dadb, mat: 'kaseton', cok: [.5, 0x62676b], att: [.3, 0x7d8286], dach: b.kD || 0x8d8d8c, naDachu: [[R.x, R.z, 'swietlik'], [R.x + 4, R.z + 3, 'swietlik']], sciana: (i, l, nx, nz) => (l < 5 ? {} : nx * SZ - nz * CX > .7 ? { rz: [{ nr: LE.rolety, y: .05, h: 3.1, w: 3.2, co: 5.4, od: 1 }, { nr: LE.biuro, y: 3.4, h: 1.15, w: 2.4, co: 5.4, od: 1 }] } : { rz: [{ nr: LE.biuro, y: 2.6, h: 1.4, w: 2.4, co: 4.4 }] }) });
  /* hala i biuro na rogu Częstochowskiej */
  const rog = (C, b, R) => LRblok(C, b, R, { H: 9.6, kol: 0xcfcabd, cok: [.7, 0x6f6c66], att: [.4, 0x8a8881], dach: b.kD || 0x55534f, naDachu: [[R.x - 5, R.z, 'klima'], [R.x + 5, R.z + 2, 'komin']], sciana: (i, l) => (l < 4 ? {} : { rz: [1.1, 4.1, 7].map((y, j) => ({ nr: j ? LE.biuro : LE.fabryka, y, h: 1.7, w: 2.6, co: 3.5 })) }) });
  /* liceum: cztery kondygnacje z rzędami dużych okien, łącznik i sala gimnastyczna */
  const szkola = (C, b, R) => LRblok(C, b, R, { H: 13.4, kol: 0xefe3c4, cok: [1, 0x8d877c], att: [.4, 0xb9b2a2], dach: b.kD || 0x4f4b4e, naDachu: [[R.x - 14, R.z, 'komin'], [R.x + 6, R.z - 2, 'komin'], [R.x + 18, R.z - 4, 'bud', 4, 3.4]], sciana(i, l, nx, nz, a, c) {
    if (l < 3) return {}; const pol = nx * CX + nz * SZ > .6; if (l < 16) return { kol: 0xcfa676, rz: [{ nr: LE.waskie, y: 1.7, h: 1.9, w: 1.5, co: 30, war: 1 }, { nr: LE.waskie, y: 5, h: 1.9, w: 1.5, co: 30 }, { nr: LE.waskie, y: 8.2, h: 1.9, w: 1.5, co: 30 }, { nr: LE.waskie, y: 11.2, h: 1.6, w: 1.5, co: 30 }] };
    return { rz: [1.6, 4.8, 8, 11.1].map((y, j) => ({ nr: LE.szkolne, y, h: j === 3 ? 1.75 : 2, w: 2.7, co: 3.25, glab: .1, rama: 0xf6f1e2 })), pasy: [3.95, 7.15, 10.3].map(y => [y, .34, 0xcfa676, .03]), wlasne: pol && l > 30 ? () => { LRok(C, LE.wejscieB, a, c, l * .5, .1, 3.4, 2.9, { od: .16 }); LRdaszek(C, a, c, l * .5, 3.3, 5, 2.4, 0xd8d2c2, 1); return l * .5; } : null }; } });
  const lacznik = (C, b, R) => LRblok(C, b, R, { H: 3.9, kol: 0xefe3c4, cok: [.5, 0x8d877c], att: [.3, 0xb9b2a2], dach: b.kD || 0x55534f, sciana: (i, l) => (l < 4 ? {} : { rz: [{ nr: LE.szkolne, y: 1, h: 2.1, w: 2.7, co: 3.1 }] }) });
  const sala = (C, b, R) => LRblok(C, b, R, { H: 7.2, kol: 0xefe3c4, cok: [1, 0x8d877c], att: [.35, 0xb9b2a2], dach: b.kD || 0x67655f, sciana: (i, l, nx, nz) => (l < 5 ? {} : l > 15 ? { rz: [{ nr: LE.luksfery, y: 3.1, h: 2.9, w: 2.9, co: 3.6 }], pasy: [[2.5, .34, 0xcfa676, .03]] } : { kol: 0xcfa676, rz: [] }) });

  const dom = o => Object.assign({ r: 4, nowy: false, front: [SZ, -CX], gz: false }, o), domy = [
    { x: 2602.8, z: 1058.7, r: 8, rd: 3, h: 7.7, rysuj: firma }, { x: 2591.4, z: 1023.9, r: 6, rd: 3, h: 3.7, rysuj: zaplecze }, { x: 2595.7, z: 950.3, r: 6, rd: 4, h: 5.1, rysuj: warsztat }, { x: 2624.5, z: 921.9, r: 7, rd: 4, h: 9.6, rysuj: rog },
    { x: 2665.1, z: 1049.8, r: 9, rd: 1, h: 13.4, rysuj: szkola }, { x: 2681, z: 1030.6, r: 5, rd: 1, h: 3.9, rysuj: lacznik }, { x: 2684.8, z: 1017.1, r: 6, rd: 4, h: 7.2, rysuj: sala },
    dom({ x: 2593.8, z: 926.1, f: 2, kostka: true, stary: false, kE: 0xe9dcbc, cok: 0x7d6a58, okna: 'B', stro: .4 }), dom({ x: 2601.5, z: 964.4, r: 3, f: 1, stary: true, kE: 0xd8cbb0, okna: 'D', panele: 0 }), dom({ x: 2605.1, z: 978.7, f: 2, stary: false, kostka: false, kE: 0xf0ece0, okna: 'B', poddasze: .2 }), dom({ x: 2606.6, z: 993.3, f: 1, stary: false, kE: 0xe6cfa4, okna: 'B', poddasze: .6, cokM: 'cegly' }), dom({ x: 2608.4, z: 1008.3, f: 2, kostka: true, stary: false, kE: 0xf3f0e8, okna: 'G', cok: 0x6d6f72 }), dom({ x: 2606.6, z: 1019.3, f: 2, kostka: true, stary: false, kE: 0xe3d9c6, okna: 'B', cok: 0x8c8478 })
  ];

  LRmiejsce({
    nazwa: 'Nieszawska', x0: 2560, x1: 2735, z0: 885, z1: 1110, domy, lim: () => 0,
    pusto(x, z, co) {
      const [s, n] = sn(x, z), front = s > 134 && s < 189 && n > 5 && n < 45, prz = s > 4 && s < 208;
      switch (co) { case 'plot': return front || prz && n > 4.5 && n < 9.5 || prz && n < -3 && n > -9 || s > 60 && s < 146 && n < 0 && n > -75; case 'drzewo': return front || prz && Math.abs(n) < 6 || s > 73 && s < 104 && n < -8 && n > -68; case 'mebel': return front; case 'auto': return front; } return false;
    },
    rysuj(T) {
      const { C } = T;
      /* ----- firma: ogrodzenie, brama, trawnik, parking ----- */
      const mur = { kol: 0x8d9194, d: .24, cz: 0xb4b7b8 }, sl = { kol: 0x4a5056, w: .3, d: .3, h: 1.75, cz: 0xb4b7b8 }, pan = { y: .35, h: 1.25, mur, slup: { kol: 0x4a5056, w: .07, d: .07, h: 1.28 } };
      T.plot(L([143.6, 6.3], [160.4, 6.3]), 'panel', pan); T.plot(L([168.9, 6.3], [186, 6.3]), 'panel', pan); T.plot(L([186, 6.3], [186, 44]), 'panel', { h: 1.5 }); T.plot(L([134.6, 6.3], [134.6, 13]), 'panel', { h: 1.5 });
      for (const [s, n] of [[160.6, 6.3], [168.7, 6.3], [136, 6.3], [143.4, 6.3], [162.3, 6.3]]) { const p = G(s, n); if (T.w(...p)) { const r = T.rama(p[0], p[1], kS); r.pudlo('mur', sl.kol, 0, -.1, 0, .36, 1.95, .36, {}); r.pudlo('mur', 0xb4b7b8, 0, 1.85, 0, .46, .08, .46, {}); T.prz({ x: p[0], z: p[1], r: .24 }); } }
      { const a = G(162.5, 6.3); T.brama({ srodek: G(165.5, 6.3), typ: 'panel', R: 17, przesuw: 6.2, skrzydla: [[a[0], a[1], kS, 6, 0, 1.6]] }); const b = G(136.2, 6.3); T.brama({ srodek: G(139.7, 6.3), typ: 'panel', R: 15, przesuw: -6.9, skrzydla: [[b[0], b[1], kS, 7, 0, 1.6]] }); }
      T.podjazd('kostkaP', pr(162.4, 168.8, 2.8, 19.4), 0xc4c1ba, 2); T.podjazd('kostkaP', pr(168.8, 184.6, 8.6, 25.6), 0xb9b7b1, 2); T.podjazd('kostkaP', pr(136, 143.4, 2.8, 42), 0xb9b7b1, 2); T.podjazd('kostkaP', pr(157.4, 162.4, 17.4, 26.6), 0xc4c1ba, 2);
      for (let i = 0; i < 6; i++) { const a = G(169.6 + i * 2.55, 19.6), b = G(169.6 + i * 2.55, 25.2), k = kW, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (T.w(...m)) T.plama('kostkaP', pr(169.55 + i * 2.55, 169.67 + i * 2.55, 19.8, 25.2), 0xf2f1ec, LG + .042, 2); void k; if ([0, 1, 3].includes(i)) { const q = G(170.9 + i * 2.55, 22.4); T.auto(q[0], q[1], kW); } }
      for (const [s, n] of [[141.6, 24], [141.6, 30], [141.6, 36]]) { const q = G(s, n); T.auto(q[0], q[1], kW); }
      /* trawnik przed wejściem: niskie tuje, jałowce, dwa większe drzewa */
      T.plama('trawaP', pr(144, 160, 6.8, 27), 0x7a8f56, LG + .03, 5); T.zywoplot(L([144.4, 7.5], [159.6, 7.5]), .95, .75); T.zywoplot(L([170, 7.5], [185, 7.5]), .95, .75);
      T.ziele(L([145, 26.3], [156, 26.3]), 6, .42, .7, 1.1); T.ziele(L([158.6, 9.2], [158.6, 16.4]), 7, .5, .8, 1.4); for (const [s, n, t, o] of [[145.4, 12, 'brzoza', { s: 1 }], [158.4, 13, 'krzew', { s: 1.2 }], [151.5, 10.6, 'tuja', { s: .8, c: ZLOTY }], [156.4, 12.6, 'tuja', { s: .9, c: CIEMNA }], [146.4, 23, 'swierk', { s: .5, c: SREBRNY }], [145.8, 21.8, 'krzew', { s: 1 }], [148.6, 23.8, 'krzew', { s: .85, c: ZLOTY }]]) T.roslina(t, ...G(s, n), o);
      /* maszty i tablica z nazwami firm przy bramie */
      for (const s of [158.6, 159.9]) { const q = G(s, 9.4); if (T.w(...q)) { T.rama(q[0], q[1], 0).walec('metal', 0xd5d8da, 0, 0, 0, .035, .055, 6.4, 8); T.prz({ x: q[0], z: q[1], r: .08 }); } }
      { const q = G(170.4, 5.75), F = [['Business Software Consulting', 1], ['Expert4you'], ['Strefa Managera'], ['Krajowa Izba Podatkowa'], ['Polskie Centrum Kadrowo-Płacowe']]; for (const k of [kS, kN]) T.tablica('bsc-tablica', q[0], q[1], k + (k === kS ? -.5 : .5), .55, 1.9, 2.2, 440, (g, W, H) => { g.fillStyle = '#f7f8f8'; g.fillRect(0, 0, W, H); g.fillStyle = GRANAT; g.fillRect(0, 0, W, H * .17); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `700 ${H * .085}px Arial, sans-serif`; g.fillText('ul. Nieszawska 20/26', W * .05, H * .09); F.forEach(([t, d], i) => { const y = H * (.27 + i * .165); let r = H * (d ? .085 : .07); do { g.font = `${d ? 700 : 500} ${r}px Arial, sans-serif`; r *= .96; } while (g.measureText(t).width > W * .9); g.fillStyle = d ? GRANAT : '#33383d'; g.fillText(t, W * .05, y); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(W * .05, y + H * .08, W * .9, 2); }); }, { slupy: k === kS ? [-.85, .85] : null, kolS: 0x4a5056 }); }
      /* ----- zachodnia strona: płoty i furtki przed domami ----- */
      const dl = [[21, 40, 'drewno', { h: 1.2 }, [34.6, 39]], [47.4, 62.6, 'panel', { h: 1.5 }], [64.6, 75.6, 'drewno', { h: 1.2 }], [79.6, 90.8, 'kuty', { y: .35, h: 1.05, mur: { kol: 0xa8674e, mat: 'cegly', d: .25, cz: 0xb9b2a4 } }], [95, 106.6, 'panel', { h: 1.35 }], [109.6, 118, 'lamele', { h: 1.35 }], [120.4, 131, 'drewno', { h: 1.25 }]]; for (const [a, b, t, o] of dl) T.plot(L([a, 6], [b, 6]), t, o);
      for (const [a, b, h] of [[64.8, 75.4, 1.1], [96, 106.4, 1.5]]) T.zywoplot(L([a, 7], [b, 7]), h, .7); T.ziele(L([80, 6.9], [90.4, 6.9]), 7, .55, .5, 1.6); T.ziele(L([110, 7.2], [117.6, 7.2]), 6, .5, .7, 1.2); for (const [s, n, t, o] of [[66, 21, 'brzoza', { s: .8 }], [92.4, 10, 'robinia', { s: .9 }], [107.8, 9.2, 'krzew', { s: 1 }], [28, 8.4, 'krzew', { s: .9 }], [23.4, 9, 'tuja', { s: .9, c: CIEMNA }]]) T.roslina(t, ...G(s, n), o);
      /* ----- wschodnia strona: siatka przy boisku i szkole ----- */
      T.plot(L([74.6, -6.2], [102.4, -6.2]), 'korty', { h: 3.2, slup: { kol: 0x1d3328, w: .08, d: .08, h: 3.25 } }); T.plot(L([102.4, -6.2], [139.6, -6.2]), 'panel', { h: 1.6 }); T.plot(L([146.4, -6.2], [204, -6.2]), 'panel', { h: 1.6 }); { const a = G(139.8, -6.2); T.brama({ srodek: G(143, -6.2), typ: 'panel', R: 14, skrzydla: [[a[0], a[1], kS, 3.2, 1.45, 1.65], [...G(146.2, -6.2), kN, 3.2, -1.45, 1.65]] }); }
      T.zywoplot(L([104, -7.6], [137, -7.6]), 1.1, .8, { typ: 'krzew' }); for (let s = 150; s < 203; s += 8.8) T.roslina(['lipa', 'lipa', 'brzoza', 'robinia'][Math.round(s) % 4], ...G(s, -9.4 - (s % 3)), { s: .95 }); for (const s of [108, 118, 129]) T.roslina('lipa', ...G(s, -12.5), { s: 1.05 });
      { const q = G(147.6, -5.9); for (const k of [kS, kN]) T.tablica('xliv-lo', q[0], q[1], k + (k === kS ? .5 : -.5), .9, 1.7, .95, 360, (g, W, H) => { g.fillStyle = '#b3202a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(7, 7, W - 14, H - 14); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${H * .19}px Arial, sans-serif`; g.fillText('XLIV LICEUM', W / 2, H * .28); g.fillText('OGÓLNOKSZTAŁCĄCE', W / 2, H * .52, W * .88); g.font = `500 ${H * .14}px Arial, sans-serif`; g.fillText('w Łodzi', W / 2, H * .77); }, { slupy: k === kS ? [-.75, .75] : null }); }
      /* ----- boisko: linie i bramki ----- */
      const bo = (s, n) => G(s, n), F = pr(75, 101.6, -13, -61); if (T.w(...LR.srodek(F))) { T.plama('trawaP', F, 0x7f9a52, LG + .03, 6); } const lin = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * .055, nz = (b[0] - a[0]) / l * .055; if (T.w(...m)) T.plama('trawaP', [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], 0xf4f4ee, LG + .045, 4); };
      const pros = (s0, s1, n0, n1) => { const P = [bo(s0, n0), bo(s1, n0), bo(s1, n1), bo(s0, n1)]; P.forEach((a, i) => { const b = P[(i + 1) % 4]; for (let j = 0; j < 4; j++) lin([lerp(a[0], b[0], j / 4), lerp(a[1], b[1], j / 4)], [lerp(a[0], b[0], (j + 1) / 4), lerp(a[1], b[1], (j + 1) / 4)]); }); }; pros(76.4, 100.2, -15, -59); pros(82, 94.6, -15, -22); pros(82, 94.6, -52, -59); lin(bo(76.4, -37), bo(88.3, -37)); lin(bo(88.3, -37), bo(100.2, -37));
      for (const n of [-14.8, -59.2]) { const q = bo(88.3, n); if (T.w(...q)) { const r = T.rama(q[0], q[1], kS), zn = n > -30 ? 1 : -1; for (const x of [-2.5, 2.5]) { r.walec('metal', 0xf2f2ee, x, 0, 0, .05, .05, 2, 8); T.prz({ x: r.p(x, 0, 0)[0], z: r.p(x, 0, 0)[2], r: .08 }); } r.pudlo('metal', 0xf2f2ee, 0, 1.96, 0, 5.1, .09, .09, {}); void zn; } }
    }
  });
}
