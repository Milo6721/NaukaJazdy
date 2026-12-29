/* ============================================================
   WIKLINOWA I UROCZA: beżowo-brązowe apartamentowce pod numerem 22
   ze szklanymi balkonami, kamiennym murem i parkingiem, a po drugiej
   stronie Uroczej szare bloki z lat siedemdziesiątych.
   Obrysy są z mapy, wygląd według zdjęć.
   e: metry na wschód od osi Uroczej, n: metry na północ od osi Wiklinowej.
   ============================================================ */
'use strict';
{
  const OX = -1478, OZ = -7547, ec = .9257, es = -.3783, kE = Math.atan2(es, ec), kW = kE + Math.PI, kN = kE - Math.PI / 2, kS = kE + Math.PI / 2;
  const G = (e, n) => [OX + e * ec + n * es, OZ + e * es - n * ec], en = (x, z) => { const a = x - OX, b = z - OZ; return [a * ec + b * es, a * es - b * ec]; }, L = (...p) => p.map(q => G(...q)), pr = (e0, e1, n0, n1) => [G(e0, n0), G(e1, n0), G(e1, n1), G(e0, n1)];
  const KREM = 0xe3ddcd, BRAZ = 0x806a5f, SZKLO = 0xcfe0e0, STAL = 0xb3b9bb, RAMA = 0x4b352b, SZARY = 0xa8a9a6, ZOLTY = 0xdccf9f, Y0 = .45, HP = 3;

  function maty() {
    if (MAT.lupek) return; const los = _lcg(2207); los(); const l = (a, b) => a + los() * (b - a), S = 512, La = c => zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: tekstura(c) }));
    /* łupany kamień: nierówne bloki w rzędach, 2 × 2 m */
    let c = plotno(S), g = c.getContext('2d'); g.fillStyle = '#6f6655'; g.fillRect(0, 0, S, S); let y = 0; for (const h of [74, 60, 82, 66, 78, 70, 82]) { let x = 0; while (x < S) { let w = l(110, 240); if (S - x - w < 90) w = S - x; const v = l(168, 214); g.fillStyle = `rgb(${v | 0},${v * .93 | 0},${v * .78 | 0})`; g.fillRect(x + 2, y + 2, w - 4, h - 4); for (let i = 0; i < 26; i++) { g.fillStyle = los() < .5 ? `rgba(255,248,228,${l(.05, .22)})` : `rgba(70,58,40,${l(.05, .2)})`; g.beginPath(); g.ellipse(x + l(10, w - 10), y + l(8, h - 8), l(5, 24), l(3, 10), l(-.5, .5), 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,250,235,.3)'; g.fillRect(x + 2, y + 2, w - 4, 4); g.fillStyle = 'rgba(40,32,22,.35)'; g.fillRect(x + 2, y + h - 7, w - 4, 5); x += w; } y += h; } ziarnuj(g, S, S, 9000, ['rgba(80,70,52,.24)', 'rgba(255,250,236,.2)'], 2.4); MAT.lupek = La(c); CIEN_RZUCAJA.add('lupek');
    /* brązowe płyty elewacyjne: poziome spoiny co pół metra */
    c = plotno(S); g = c.getContext('2d'); g.fillStyle = '#f2f0ee'; g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) { const v = l(226, 246) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * 128, S, 128); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, i * 128 + 5, S, 3); g.fillStyle = 'rgba(28,18,12,.72)'; g.fillRect(0, i * 128, S, 5); } ziarnuj(g, S, S, 3000, ['rgba(60,50,44,.1)', 'rgba(255,255,255,.14)'], 1.8); MAT.plytaE = jakSciana(La(c)); LSmiara.plytaE = 2; SCIANY.add('plytaE'); CIEN_RZUCAJA.add('plytaE'); TWARDE.add('plytaE');
  }
  /* strona świata ściany w układzie ulicy */
  const strona = (nx, nz) => { const e = nx * ec + nz * es, n = nx * es - nz * ec; return Math.abs(e) > Math.abs(n) ? (e > 0 ? 'E' : 'W') : n > 0 ? 'N' : 'S'; };
  /* ściana w układzie ulicy: od strony s, na linii w, od a do b (rosnąco) */
  const lico = (s, w, a, b) => (s === 'W' ? [G(w, a), G(w, b)] : s === 'E' ? [G(w, b), G(w, a)] : s === 'S' ? [G(b, w), G(a, w)] : [G(a, w), G(b, w)]);
  const pud = (mat, kol, e0, e1, n0, n1, y0, y1, o) => { const m = G((e0 + e1) / 2, (n0 + n1) / 2); new Rama(m[0], 0, m[1], kE).pudlo(mat, kol, 0, y0, 0, e1 - e0, y1 - y0, n1 - n0, o || {}); };

  /* balustrada na linii: 'g' mleczne szkło ze słupkami, 'b' brązowa płyta */
  function balustrada(C, s, w, a, b, y, typ) {
    const nis = zapis.ust.jakosc === 'niska', [p, q] = lico(s, w, a, b), z = s === 'W' || s === 'S' ? 1 : -1, d = (u0, u1, y0, y1, g, mat, kol) => (s === 'W' || s === 'E' ? pud(mat, kol, Math.min(w, w + z * g), Math.max(w, w + z * g), u0, u1, y0, y1) : pud(mat, kol, u0, u1, Math.min(w, w + z * g), Math.max(w, w + z * g), y0, y1));
    if (typ === 'b') { LSmur(C, 'plytaE', p, q, y - .2, y + 1, BRAZ); LSmur(C, 'mur', q, p, y, y + 1, odcien(BRAZ, .8), -.1); d(a, b, y + 1, y + 1.05, .12, 'mur', 0xa9a39b); return; }
    d(a, b, y + .1, y + .98, .025, 'mur', SZKLO); d(a, b, y + 1.02, y + 1.07, .05, 'metal', STAL); if (nis) return; const n = Math.max(1, Math.round((b - a) / 1.35)); for (let i = 0; i <= n; i++) { const u = lerp(a + .03, b - .03, i / n); d(u - .025, u + .025, y - .16, y + 1.05, .06, 'metal', STAL); }
  }
  /* płyta balkonu z balustradami; bal: [strona, od, do, rodzaj] */
  function balkon(C, e0, e1, n0, n1, y, bal, kol) {
    pud('mur', kol || 0x8a6b57, e0, e1, n0, n1, y - .24, y); pud('mur', 0xcfcabe, e0 + .02, e1 - .02, n0 + .02, n1 - .02, y, y + .02); for (const [s, a, b, t] of bal) balustrada(C, s, s === 'W' ? e0 : s === 'E' ? e1 : s === 'S' ? n0 : n1, a, b, y, t);
  }
  /* szklany dach nad najwyższym balkonem na stalowych wspornikach, lekko podniesiony na zewnątrz */
  function szklanyDach(e0, e1, n0, n1, y, osE, ku) {
    const M = partia('mur', 0, 0), q = (e, n) => { const t = osE ? (ku < 0 ? (e1 - e) / (e1 - e0) : (e - e0) / (e1 - e0)) : (ku < 0 ? (n1 - n) / (n1 - n0) : (n - n0) / (n1 - n0)), p = G(e, n); return [p[0], y + t * .42, p[1]]; }, A = q(e0, n0), B = q(e1, n0), D = q(e1, n1), E = q(e0, n1);
    M.czworokat(A, B, D, E, SZKLO, undefined, [0, 1, 0]); M.czworokat(E, D, B, A, 0xb9cdce, undefined, [0, 1, 0]); /* mleczne szkło przepuszcza światło, więc od spodu też jest jasne */
    const dl = osE ? n1 - n0 : e1 - e0, m = Math.max(1, Math.round(dl / 1.6)); for (let i = 0; i <= m; i++) { const t = i / m, a = osE ? q(e0, lerp(n0, n1, t)) : q(lerp(e0, e1, t), n0), b = osE ? q(e1, lerp(n0, n1, t)) : q(lerp(e0, e1, t), n1), o = new Rama(0, 0, 0, 0); OS.belka(o, [a[0], a[1] + .06, a[2]], [b[0], b[1] + .06, b[2]], .06, .09, STAL, 'metal'); }
  }
  /* okna: u od początku ściany */
  const okno = (C, a, c, u, y, w, h, barierka, nis) => { LRok(C, LE.pion, a, c, u, y, w, h, { od: .07, rep: Math.max(1, Math.round(w / .72)), glab: .08, rama: RAMA }); if (barierka && !nis) { const r = new Rama(a[0], 0, a[1], Math.atan2(c[1] - a[1], c[0] - a[0])); for (let i = 0; i < 4; i++) r.pudlo('metal', STAL, u, y + .12 + i * .22, -.2, w + .3, .045, .045, {}); for (const e of [-w / 2 - .13, w / 2 + .13]) r.pudlo('metal', STAL, u + e, y + .05, -.13, .04, .8, .18, {}); } };
  const czesc = (C, a, c, u0, u1, y0, y1, kol) => { const [p, q] = LSodc(a, c, u0, u1); LSmur(C, 'plytaE', p, q, y0, y1, kol || BRAZ, .035); };
  /* ściana mieszkań: górne piętro z brązowych płyt, okna w kolumnach z brązowymi polami pomiędzy */
  function sciana(C, a, c, l, o) {
    const nis = zapis.ust.jakosc === 'niska', f = 5; if (l < 1.2) return; if (o.dol) czesc(C, a, c, 0, l, .1, Y0 + HP * o.dol, BRAZ); if (o.gora !== 0) czesc(C, a, c, 0, l, Y0 + HP * 4, Y0 + HP * 5 + .25, BRAZ);
    for (const u of o.okna || []) for (let i = 0; i < f; i++) { const y = Y0 + i * HP; if (o.pas && i < 4) czesc(C, a, c, u - .75, u + .75, i ? y : .5, y + HP, BRAZ); if (o.bok && i >= (o.dol || 0)) czesc(C, a, c, u + .62, u + 1.6, y + .3, y + 2.4, BRAZ); okno(C, a, c, u, y + (o.fr ? .35 : .85), o.w || 1.25, o.fr ? 2.05 : 1.55, o.fr && i > 0, nis); }
  }
  const DACH = [[.35, 0x6b5648]];

  /* ---------- Wiklinowa 22: dwa skrzydła i łącznik ze szklaną klatką schodową ---------- */
  function blok22(C, b, R) {
    maty(); const nis = zapis.ust.jakosc === 'niska', H = Y0 + HP * 5 + .25, dach = [], D = (e, n, ...r) => dach.push([...G(e, n), ...r]); D(27, 18, 'klima'); D(27, 30, 'komin'); D(44, 24, 'komin'); D(45, 35, 'klima'); D(36.5, 26, 'bud', 4, 3, 0xd6d0c2);
    const w = LRblok(C, b, R, { H, kol: KREM, cok: [Y0, 0x8b857b], att: DACH[0], dach: b.kD || 0x7d7a74, naDachu: dach, sciana(i, l, nx, nz, a, c) {
      const s = strona(nx, nz), m = en((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), [e, n] = m; return { wlasne() {
        if (l < 2.5) return;
        if (s === 'W' && e < 24 && n < 17) { for (let j = 0; j < 5; j++) LRok(C, LE.pion, a, c, l / 2, Y0 + j * HP + .12, 3.4, 2.3, { od: .07, rep: 4 }); return; }
        if (s === 'W' && e < 24 && n < 25) { czesc(C, a, c, 0, l, Y0, Y0 + HP * 2, BRAZ); for (let j = 0; j < 5; j++) { LRok(C, LE.pion, a, c, l * .3, Y0 + j * HP + .12, 2.2, 2.3, { od: .07, rep: 3 }); LRok(C, LE.pion, a, c, l * .74, Y0 + j * HP + .12, 1.5, 2.3, { od: .07, rep: 2 }); } return; }
        if (s === 'W' && e < 24) { sciana(C, a, c, l, { okna: [2], fr: 1, pas: 1 }); czesc(C, a, c, l - 5.6, l, .5, Y0 + HP * 2, BRAZ); for (let j = 0; j < 5; j++) LRok(C, LE.pion, a, c, l - 3, Y0 + j * HP + .12, 2.9, 2.3, { od: .07, rep: 4 }); return; }
        if (s === 'S' && e < 32) { /* ściana południowa zachodniego skrzydła; u rośnie na zachód */ sciana(C, a, c, l, { okna: [2.4], pas: 1 }); for (let j = 0; j < 5; j++) { LRok(C, LE.pion, a, c, l - 3.4, Y0 + j * HP + (j ? .12 : .75), 3.3, j ? 2.3 : 1.7, { od: .07, rep: 4 }); if (j) LRok(C, LE.pion, a, c, l - 7, Y0 + j * HP + .12, 1.5, 2.3, { od: .07, rep: 2 }); } return; }
        if (s === 'S' && n > 20 && e < 39) { /* klatka schodowa i wejście we wnęce */
          LRok(C, LE.szklo, a, c, l / 2, 4.1, 2.2, 9.6, { od: .07, war: 4, glab: .1, rama: 0x23262a }); const r = new Rama(a[0], 0, a[1], Math.atan2(c[1] - a[1], c[0] - a[0])); for (const x of [-1, 1]) r.pudlo('mur', BRAZ, l / 2 + x * 1.75, 0, -.35, 1.25, 3.75, .7, {}); r.pudlo('mur', KREM, l / 2, 3, -.3, 2.3, .75, .6, {}); r.pudlo('mur', 0xeeeae0, l / 2, 3.75, -.4, 4.9, .1, .9, {}); LRok(C, LE.wejscie, a, c, l / 2, .12, 2.2, 2.75, { od: .1, kol: 0xffe9b8 }); r.pudlo('mur', SZKLO, l / 2, 2.98, -1.15, 3.4, .06, 1.3, {}); if (!nis) for (const x of [-1.2, 0, 1.2]) r.pudlo('metal', 0x3a3d40, l / 2 + x, 3.04, -1.1, .05, .07, 1.3, {}); r.pudlo('mur', 0xb9b2a4, l / 2, -.3, -1.2, 3.4, .42, 2.4, {}); LRok(C, LE.pion, a, c, .62, 1, .8, 1.7, { od: .06, kol: 0xffdf9a }); return l / 2;
        }
        if (s === 'S' && e > 39) { sciana(C, a, c, l, { okna: [l - 1.9], pas: 1, gora: 1 }); for (let j = 0; j < 5; j++) LRok(C, LE.pion, a, c, l - 5.7, Y0 + j * HP + .12, 3.2, 2.3, { od: .07, rep: 4 }); return; }
        if (s === 'W' && e > 37 && n < 22) { sciana(C, a, c, l, {}); return; }
        if (s === 'E' && e < 35) { sciana(C, a, c, l, { okna: [1.7, 5.3].filter(u => u < l - 1.7), fr: 1, bok: 1, dol: 1.35, gora: 0 }); return; }
        const k = []; for (let u = 2.2; u < l - 1.4; u += 3.6) k.push(u); sciana(C, a, c, l, { okna: k, pas: k.length > 1, w: 1.35 });
      } };
    } });
    /* balkony: na rogach zachodniego skrzydła, we wnęce od zachodu i na rogu wschodniego skrzydła */
    for (let j = 1; j < 5; j++) {
      const y = Y0 + j * HP, br = j === 2 || j === 3; balkon(C, 19.7, 21.4, 9.9, 16.7, y, [['W', br ? 13.2 : 9.9, 16.7, 'g'], ...(br ? [['W', 9.9, 13.2, 'b']] : []), ['S', 19.7, 21.4, br ? 'b' : 'g']]); balkon(C, 21.4, 28.8, 9.9, 11.5, y, [['S', 21.4, 28.8, br ? 'b' : 'g'], ['E', 9.9, 11.5, 'g']]);
      balkon(C, 21.2, 22.9, 17.15, 24.6, y, j > 2 ? [['W', 17.15, 24.6, 'g']] : [['W', 22.4, 24.6, 'g'], ['W', 17.15, 22.4, 'b']]); const bz = j < 3 ? [['W', 30.6, 34, 'g'], ['W', 34, 37.6, 'b']] : [['W', 30.6, 37.6, 'g']]; balkon(C, 19.8, 21.4, 30.6, 37.6, y, [...bz, ['S', 19.8, 21.4, 'g'], ['N', 19.8, 21.4, 'g']]); balkon(C, 21.4, 25.5, 36, 37.6, y, [['N', 21.4, 25.5, j < 3 ? 'b' : 'g'], ['E', 36, 37.6, 'g']]);
      balkon(C, 43.1, 49, 14.7, 16.3, y, [['S', 43.1, j < 3 ? 47.4 : 49, 'g'], ...(j < 3 ? [['S', 47.4, 49, 'b']] : []), ['W', 14.7, 16.3, 'g']]); balkon(C, 49, 50.6, 14.7, 21.5, y, [['E', 14.7, 21.5, j < 3 ? 'b' : 'g'], ['S', 49, 50.6, j < 3 ? 'b' : 'g'], ['N', 49, 50.6, 'g']]);
    }
    pud('mur', 0xc4bfb3, 20.4, 22.9, 16.72, 17.12, 0, H - .1); pud('mur', 0x6b5648, 21, 22.9, 17.12, 24.6, H - 1.05, H - .75); pud('mur', 0x6b5648, 43.1, 50.8, 14.5, 16.3, H - .75, H - .45); pud('mur', 0x6b5648, 49, 50.8, 16.3, 21.7, H - .75, H - .45);
    szklanyDach(19.2, 21.4, 9.4, 17, H - .45, true, -1); szklanyDach(21.4, 29, 9.4, 11.5, H - .45, false, -1); szklanyDach(19.4, 21.4, 30.3, 38, H - .45, true, -1);
    /* drewniane żaluzje przy tarasie i na najwyższym balkonie */ if (!nis) { for (let i = 0; i < 15; i++) pud('mur', 0x7a6a5a, 43.05, 43.12, 14.8, 16.3, Y0 + 12.1 + i * .14, Y0 + 12.18 + i * .14); for (let i = 0; i < 16; i++) pud('mur', 0x8d7f70, 42.9, 45.2, 14.95, 15.02, .3 + i * .16, .4 + i * .16); } balkon(C, 45.4, 50.4, 14.7, 16.3, .3, [['S', 45.4, 50.4, 'g']], 0xb0aa9d); balkon(C, 21.2, 22.9, 17.15, 24.6, .3, [['W', 17.15, 24.6, 'g']], 0xb0aa9d);
    /* świąteczne lampki na dwóch balkonach */ if (!nis) { const M = (e, n, y) => pud('lampa', 0xffd27a, e - .025, e + .025, n - .025, n + .025, y, y + .05); for (let i = 0; i < 34; i++) M(20 + i * .26, 9.86, Y0 + HP + .92 + Math.sin(i * 1.7) * .08); for (let i = 0; i < 26; i++) M(19.76, 31 + i * .24, Y0 + 12.55 + Math.sin(i * 2.3) * .32); }
    return w;
  }
  /* drugi budynek w tym samym stylu, bliżej Łozowej */
  function blokPn(C, b, R) {
    maty(); const H = Y0 + HP * 5 + .25, D = (e, n, ...r) => [...G(e, n), ...r];
    const w = LRblok(C, b, R, { H, kol: KREM, cok: [Y0, 0x8b857b], att: DACH[0], dach: b.kD || 0x7d7a74, naDachu: [D(26, 60, 'klima'), D(36, 62, 'komin'), D(46, 60, 'klima')], sciana(i, l, nx, nz, a, c) {
      const s = strona(nx, nz); return { wlasne() {
        if (l < 2.2) return; if (s === 'S' && l > 20) { /* u rośnie na zachód: beżowy szczyt, brązowy dół przy rogu */ czesc(C, a, c, l - 12.6, l - 3, .4, Y0 + HP * 3, BRAZ); const k = []; for (let u = 2.4; u < l - 5; u += 3.7) k.push(u); sciana(C, a, c, l - 13, { okna: k.filter(u => u < l - 14), pas: 1 }); for (const u of [l - 10.6, l - 6.8]) for (let j = 0; j < 5; j++) okno(C, a, c, u, Y0 + j * HP + .75, 1.25, 1.6); LRok(C, LE.wejscie, a, c, 9.4, .12, 2.2, 2.6, { od: .12 }); LRdaszek(C, a, c, 9.4, 2.9, 3.6, 1.6, BRAZ, 0); return 9.4; }
        const k = []; for (let u = s === 'W' ? 5.6 : 2.2; u < l - 1.4; u += 3.6) k.push(u); sciana(C, a, c, l, { okna: k, pas: 1, fr: s === 'W' }); if (s === 'W' && l > 10) for (let j = 0; j < 5; j++) LRok(C, LE.pion, a, c, 2.3, Y0 + j * HP + .12, 2.6, 2.3, { od: .1, rep: 3 });
      } };
    } });
    for (let j = 1; j < 5; j++) { const y = Y0 + j * HP, t = j < 3 ? 'b' : 'g'; balkon(C, 18, 19.6, 53.2, 58.8, y, [['W', 53.2, 56, 'g'], ['W', 56, 58.8, t], ['S', 18, 19.6, 'g'], ['N', 18, 19.6, 'g']]); balkon(C, 19.6, 23.2, 53.2, 54.7, y, [['S', 19.6, 23.2, 'g'], ['E', 53.2, 54.7, 'g']]); }
    szklanyDach(17.5, 19.6, 52.8, 59, H - .45, true, -1); szklanyDach(19.6, 23.4, 52.8, 54.7, H - .45, false, -1); return w;
  }

  /* daszek z blachy nad wejściem do klatki: ciemne ścianki i spadek na zewnątrz */
  function ganek(C, a, c, u, kolD, kolS, dr) {
    const M = partia('mur', C.X, C.Z), l = Math.hypot(c[0] - a[0], c[1] - a[1]), tx = (c[0] - a[0]) / l, tz = (c[1] - a[1]) / l, q = (s, w, y) => [a[0] + tx * (u + s) + tz * w, y, a[1] + tz * (u + s) - tx * w], W = 1.75, T = 2, y0 = 3.75, y1 = 2.75;
    M.czworokat(q(-W, 0, y0), q(W, 0, y0), q(W, T, y1), q(-W, T, y1), kolD, undefined, [0, .9, 0]); M.czworokat(q(W, 0, y0 - .14), q(-W, 0, y0 - .14), q(-W, T, y1 - .14), q(W, T, y1 - .14), odcien(kolD, .5), undefined, [0, -1, 0]); M.czworokat(q(W, T, y1 - .14), q(-W, T, y1 - .14), q(-W, T, y1), q(W, T, y1), odcien(kolD, .8));
    for (const s of [-W + .1, W - .1]) for (const z of [1, -1]) { const v = [q(s + z * .07, 0, 0), q(s + z * .07, T - .3, 0), q(s + z * .07, T - .3, y1 + .02), q(s + z * .07, 0, y0 - .14)]; M.czworokat(...(z > 0 ? v : v.reverse()), kolS); } for (const s of [-W + .1, W - .1]) M.czworokat(q(s + .07, T - .3, 0), q(s - .07, T - .3, 0), q(s - .07, T - .3, y1), q(s + .07, T - .3, y1), odcien(kolS, 1.15));
    LRok(C, LE.wejscieB, a, c, u, .16, 1.9, 2.3, { od: .06, kol: dr }); new Rama(a[0], 0, a[1], Math.atan2(tz, tx)).pudlo('mur', 0xa7a59f, u, -.3, -1, 3, .46, 2.2, {});
  }
  const spoiny = (C, a, c, H, hp, kol) => { for (let y = 1 + hp; y < H - 1; y += hp) LSpas(a, c, y, .05, .012, kol, C.X, C.Z); const l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let u = 6.1; u < l - 2; u += 6.1) { const [p, q] = LSodc(a, c, u, u + .05); LSpas(p, q, 1, H - 1.1, .012, kol, C.X, C.Z); } };

  /* ---------- Wiklinowa 20: długi szary blok, trzy klatki od Uroczej, ślepy szczyt od Wiklinowej ---------- */
  function blok20(C, b, R) {
    maty(); const hp = 2.8, H = 1 + 5 * hp + .1, fuga = 0x8f8c84;
    const w = LRblok(C, b, R, { H, kol: SZARY, cok: [1, 0xd3d1ca], att: [.35, 0x57534d], dach: b.kD || 0x77736e, naDachu: [18, 28, 38].map(n => [...G(-22.5, n), 'komin']), sciana(i, l, nx, nz, a, c) {
      const s = strona(nx, nz); return { wlasne() {
        spoiny(C, a, c, H, hp, fuga); if (l < 15) { const r = new Rama(a[0], 0, a[1], Math.atan2(c[1] - a[1], c[0] - a[0])); r.pudlo('mur', odcien(SZARY, .97), l / 2, H, .15, l + .1, .85, .34, { kolGory: 0x57534d }); return; }
        const kl = [16.1, 28.5, 40.5]; if (s === 'E') { /* od Uroczej: w każdej klatce okna duże i małe, na półpiętrach ciemne okno schodów */
          let u1 = 0; for (const n0 of kl) { const u = 46 - n0; u1 = u; for (let y = 0; y < 5; y++) { const Y = 1 + y * hp + .85; for (const d of [-4.4, 4.4]) LRok(C, LE.szkolne, a, c, u + d, Y, 2.2, 1.45, { od: .06, glab: .06, rama: 0xcfcdc6 }); for (const d of [-2.25, 2.25]) LRok(C, LE.waskie, a, c, u + d, Y + .3, .9, 1.1, { od: .06 }); if (y) LRok(C, LE.fabryka, a, c, u, 1 + y * hp - .55, 2, 1.35, { od: .06, glab: .1, rama: 0x5a544c, kol: 0xb0a49a }); } ganek(C, a, c, u, 0xb7bcc0, 0x5d463a, 0xc9b9a4); } return u1; }
        for (let u = 3.1, j = 0; u < l - 1.5; u += 3.05, j++) for (let y = 0; y < 5; y++) LRok(C, j % 2 ? LE.szkolne : LE.waskie, a, c, u, 1 + y * hp + .85, j % 2 ? 2 : 1.2, 1.4, { od: .06 }); LSblokBok(C, a, c, l, { f: 5, hp, H, kol: SZARY, pas: 0xcfcdc6 });
      } };
    } }); return w;
  }

  /* ---------- cztery niższe bloki: szare boki z podwójnymi loggiami, żółty szczyt z klatką od północy ---------- */
  function punktowiec(C, b, R) {
    maty(); const hp = 2.8, H = 1 + 5 * hp + .1, [ce, cn] = en(R.x, R.z), A = 6.3, B = 10, n0 = cn - 3, n1 = cn + 4.4, gl = 1.25, p = [[-A, -B], [A, -B], [A, -3], [A - gl, -3], [A - gl, 4.4], [A, 4.4], [A, B], [-A, B], [-A, 4.4], [-A + gl, 4.4], [-A + gl, -3], [-A, -3]].map(([e, n]) => G(ce + e, cn + n)), KOLB = [0xa86a60, 0xc9cbcb, 0xdadcdb, 0xb9bdbe, 0xa9a59b], nr = Math.round(Math.abs(ce * 3 + cn)) % 3;
    const w = LRblok(C, { p, dz: [], h: H }, R, { H, kol: SZARY, cok: [1, 0xc9c5ba], att: [.35, 0x57534d], dach: b.kD || 0x77736e, naDachu: [[...G(ce, cn + 3), 'komin'], [...G(ce, cn - 5), 'komin']], sciana(i, l, nx, nz, a, c) {
      const s = strona(nx, nz), wn = l > 7.2 && l < 7.6; return { kol: s === 'N' || s === 'S' ? (l > 9 ? ZOLTY : SZARY) : wn ? 0xd3cfc4 : SZARY, wlasne() {
        if (wn) { for (let y = 0; y < 5; y++) for (const z of [-1, 1]) { const Y = 1 + y * hp; LRok(C, LE.szkolne, a, c, l / 2 + z * 2.35, Y + .8, 1.9, 1.5, { od: .05 }); LRok(C, LE.waskie, a, c, l / 2 + z * .85, Y + .08, .9, 2.2, { od: .05 }); } return; } if (l < 2) return; if (l < 9) { spoiny(C, a, c, H, hp, 0x918e86); return; }
        if (s === 'N') { czesc(C, a, c, l / 2 - 1.05, l / 2 + 1.05, 1, H, 0xd9b98a); for (let y = 0; y < 5; y++) { for (const z of [-3.9, 3.9]) LRok(C, LE.jasne, a, c, l / 2 + z, 1 + y * hp + .85, 1.9, 1.45, { od: .06, glab: .06, rama: 0xc9bd92 }); if (y) LRok(C, LE.waskie, a, c, l / 2, 1 + y * hp - .35, .95, .85, { od: .08 }); } ganek(C, a, c, l / 2, 0x54382f, 0xe3dabb, 0xb99a7c); return l / 2; }
        for (let y = 0; y < 5; y++) for (const z of [-3.7, 0, 3.7]) LRok(C, LE.jasne, a, c, l / 2 + z, 1 + y * hp + .85, z ? 1.9 : 1.1, 1.45, { od: .06, glab: .06, rama: 0xc9bd92 });
      } };
    } });
    for (const z of [-1, 1]) { const e = q => ce + z * q, P = (mat, kol, a, d, m0, m1, y0, y1) => pud(mat, kol, Math.min(e(a), e(d)), Math.max(e(a), e(d)), m0, m1, y0, y1); P('mur', 0xe2e1dc, A - gl, A + .12, (n0 + n1) / 2 - .08, (n0 + n1) / 2 + .08, 1, H); P('mur', SZARY, A - gl, A + .02, n0, n1, H - .3, H + .35); P('mur', 0xb1aea6, A - gl, A, n0, n1, 0, 1); for (let y = 0; y < 5; y++) { const Y = 1 + y * hp; if (y) P('mur', 0xc9c6bd, A - gl, A + .08, n0, n1, Y - .16, Y); const k = KOLB[(y + nr) % 5], k2 = KOLB[(y * 2 + nr + 1) % 5]; P('mur', k, A - .02, A + .06, n0 + .04, (n0 + n1) / 2 - .1, Y, Y + 1.02); P('mur', k2, A - .02, A + .06, (n0 + n1) / 2 + .1, n1 - .04, Y, Y + 1.02); P('metal', STAL, A - .02, A + .06, n0 + .04, n1 - .04, Y + 1.06, Y + 1.1); } }
    return w;
  }

  /* pionowe płaskowniki w ramie */
  const prety = kol => (R, w, h0, h1, q) => { const h = q.h, nis = zapis.ust.jakosc === 'niska'; for (const y of [.18, h - .16]) R.pudlo('metal', kol, 0, y, 0, w, .06, .05, {}); const n = Math.max(2, Math.round(w / (nis ? .3 : .135))); for (let i = 0; i < n; i++) R.pudlo('metal', odcien(kol, 1.06), -w / 2 + (i + .5) * w / n, .06, 0, .05, h - .06, .018, {}); };
  /* mur z łupanego kamienia, z czapą */
  const kamien = (R, w, h0, h1, q) => { const P = partia('lupek', 0, 0), h = q.h, d = .2, u0 = (q.nr = (q.nr || 0) + 1.37) % 2, f = (x, y, z) => R.p(x, y - .1, z), U = (l, y) => [u0, 0, u0 + l / 2, 0, u0 + l / 2, y / 2, u0, y / 2]; P.czworokat(f(w / 2, 0, -d), f(-w / 2, 0, -d), f(-w / 2, h, -d), f(w / 2, h, -d), 0xffffff, U(w, h)); P.czworokat(f(-w / 2, 0, d), f(w / 2, 0, d), f(w / 2, h, d), f(-w / 2, h, d), 0xffffff, U(w, h)); for (const s of [-1, 1]) { const v = [f(s * w / 2, 0, -s * -d), f(s * w / 2, 0, s * -d), f(s * w / 2, h, s * -d), f(s * w / 2, h, -s * -d)]; P.czworokat(...v, 0xffffff, U(.4, h)); } R.pudlo('mur', 0x9b907a, 0, h - .1, 0, w + .02, .09, .5, {}); };

  const wDzialce = (e, n) => e > 3.1 && e < 53.6 && n > 3.4 && n < 81, przedPd = (e, n) => e > 2.9 && e < 9 && n <= 3.4 && n > -46;
  const DOMY = [{ x: -1455.4, z: -7585.1, r: 9, rd: 1, h: 15.7, rysuj: blok22 }, { x: -1470.2, z: -7620, r: 9, rd: 1, h: 15.7, rysuj: blokPn }, { x: -1509.4, z: -7564.2, r: 6, rd: 1, h: 15.1, rysuj: blok20 }, ...[[-1504.2, -7510.7], [-1476.7, -7476.2], [-1550.7, -7491.6], [-1523, -7456.9]].map(([x, z]) => ({ x, z, r: 5, rd: 1, h: 15.1, rysuj: punktowiec }))];
  LRmiejsce({
    nazwa: 'Wiklinowa', x0: -1590, x1: -1405, z0: -7650, z1: -7430, lim: () => 0, domy: DOMY,
    pusto(x, z, co) {
      const [e, n] = en(x, z), D = wDzialce(e, n), P = przedPd(e, n); switch (co) {
        case 'plot': return D || P || e > 2 && e < 56 && n > 1 && n < 84; case 'drzewo': return D || P || e > -30 && e < 0 && n > 3 && n < 50 || e > -46 && e < -3 && n > -36 && n < -3 || e > 9 && e < 26 && n > -7 && n <= 3.4; case 'mebel': return D || P; case 'lampa': return e > 3 && e < 18 && n > 45 && n < 52.5; case 'auto': return D; case 'numer': return false; case 'pobocze': return P && n > -5 || e > 2 && e < 4 && n > 45 && n < 52; } return false;
    },
    rysuj(T) {
      const { C } = T, nis = zapis.ust.jakosc === 'niska', h = (a, b, n) => T.h(a, b, n);
      /* ----- mur od Uroczej: kamień przy furtce, dalej słupki z kamienia i szare blachy ----- */
      const MU = 7.9; T.plot(L([MU, 9.25], [MU, 12.9]), 'panel', { h: 2.05, dl: 3.7, slup: null, gr: 0, wzor: kamien }); T.plot(L([MU, 7.15], [MU, 4.2]), 'panel', { h: 2.05, dl: 3, slup: null, wzor: kamien }); T.plot(L([MU, 4.2], [16, 4.2]), 'panel', { h: 2.05, dl: 2.8, slup: null, wzor: kamien });
      const blachy = (a, b) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 3.3)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); T.plot(L([MU, p], [MU, p + .55]), 'panel', { h: 1.8, dl: .6, slup: null, wzor: kamien }); T.plot(L([MU, p + .55], [MU, q]), 'panel', { h: 1.7, dl: 3, slup: null, wzor(R, w) { kamien(R, w, 0, 0, { h: .5 }); R.pudlo('mur', 0x8d979c, 0, .4, 0, w - .06, 1.16, .05, {}); for (const y of [.62, 1.3]) R.pudlo('metal', 0x737c80, 0, y, .05, w, .06, .05, {}); if (!nis) for (let x = -w / 2 + .3; x < w / 2; x += .4) R.pudlo('mur', 0x7d878c, x, .42, -.032, .025, 1.12, .012, {}); } }); } }; blachy(12.9, 45.8); blachy(51.6, 78);
      /* furtka z domofonem i tabliczką */
      T.plot(L([MU, 7.2], [MU, 9.2]), 'panel', { h: 1.95, dl: 2, slup: null, wzor: prety(0x8c979c) }); { const p = G(MU - .24, 6.5); if (T.w(...p)) { const r = T.rama(p[0], p[1], kS); r.pudlo('mur', 0x4b4745, 0, 1.25, 0, .46, .4, .05, {}); r.pudlo('mur', 0xc23a30, .09, 1.3, .035, .16, .3, .02, {}); r.pudlo('mur', 0x35312f, -.1, 1.3, .035, .13, .3, .02, {}); } T.tablica('wikl22', ...G(MU - .3, 10.1), kE, 1.15, .5, .52, 200, (g, W, H) => { g.fillStyle = '#1c4f9e'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, H * .2, W, 3); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${H * .15}px 'Barlow Semi Condensed',Arial,sans-serif`; g.fillText('ul. Wiklinowa', W / 2, H * .11); g.font = `700 ${H * .56}px 'Barlow Semi Condensed',Arial,sans-serif`; g.fillText('22', W / 2, H * .55); g.fillStyle = '#c4272e'; g.fillRect(0, H * .86, W, H * .14); }, { bezS: 1 }); }
      /* bluszcz na murze */
      T.zywoplot(L([MU - .1, 6.1], [MU - .1, 4.2]), 2.25, .75, { kol: 0x7f8f62, c: [.8, .95, .7] }); T.zywoplot(L([MU + .2, 3.7], [15.8, 3.7]), 2, .9, { kol: 0x7f8f62, c: [.8, .95, .7] });
      /* wjazd z przesuwaną bramą */
      { const a = G(MU, 45.9); T.brama({ srodek: G(MU, 48.7), typ: 'panel', R: 14, przesuw: -5.8, skrzydla: [[a[0], a[1], kN, 5.6, 0, 1.7]] }); } const RUDA = 0xb58f80, SCIEZKA = 0xb9b4a4; for (const [a, b] of [[2.7, 8], [8, 13.5]]) T.podjazd('kostkaP', pr(a, b, 45.9, 51.5), RUDA, 1.6);
      /* droga i parking pod blokami */
      for (let n = 12; n < 78; n += 11) { const m = Math.min(78, n + 11.02); T.podjazd('kostkaP', pr(13.4, 17.6, n, m), RUDA, 1.6); } const miejsca = [[13, 45.4], [52, 77]]; for (const [a, b] of miejsca) for (let n = a; n < b - .1; n += 8) T.podjazd('kostkaP', pr(8.5, 13.42, n, Math.min(b, n + 8.02)), odcien(RUDA, .96), 1.6);
      for (const [a, b] of miejsca) for (let n = a + .1, i = 0; n < b - 2.3; n += 2.55, i++) { T.plama('kostkaP', pr(8.8, 13.4, n - .05, n + .06), 0xf0eee6, LG + .046, 2); const q = G(10.9, n + 1.3), z = i < 5 && a < 20 ? 1 : h(q[0], q[1], 5) < .55; if (z) T.auto(q[0], q[1], kW); }
      /* ścieżka z kostki: od furtki wzdłuż bloku i łukiem do wejścia */
      const sc = [[3, 8.2], [8, 8.2], [14, 7.4], [22, 7], [30, 7], [33.6, 7.8], [36, 10], [36.6, 13.5], [36.6, 21.2]], bok = (i, d) => { const a = sc[Math.max(0, i - 1)], b = sc[Math.min(sc.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return G(sc[i][0] - (b[1] - a[1]) / l * d, sc[i][1] + (b[0] - a[0]) / l * d); }; for (let i = 1; i < sc.length; i++) { T.plama('kostkaP', [bok(i - 1, -1.55), bok(i, -1.55), bok(i, 1.55), bok(i - 1, 1.55)], 0x9d8578, LG + .034, 1.2); T.plama('kostkaP', [bok(i - 1, -1.2), bok(i, -1.2), bok(i, 1.2), bok(i - 1, 1.2)], SCIEZKA, LG + .042, 1.2); }
      T.plama('kostkaP', pr(12.6, 18.4, 8.3, 12.1), 0xa9a498, LG + .038, 1.4); T.plama('zwir', pr(34.4, 35.2, 11.4, 20.8), 0xbab6ac, LG + .03, 1.6, 0);
      /* żywopłoty: pod balkonami, od parkingu, po drugiej stronie ścieżki i przy trawniku */
      const CIS = { kol: 0x7b8157, c: [.86, .9, .72] }; T.zywoplot(L([19, 9.2], [31.4, 9.2]), 1.55, .9, CIS); T.zywoplot(L([19, 9.2], [19, 29]), 1.55, .9, CIS); T.zywoplot(L([17.6, 4.7], [33.4, 4.7], [38, 5.6]), 1.25, 1, { kol: 0x9a7a5e, c: [1.15, .82, .66] }); T.zywoplot(L([38, 4.6], [53, 4.6], [53, 44]), 2.7, 1.1, { kol: 0x6d7a55, c: [.75, .86, .7] });
      for (const [e, n, s] of [[35, 10.6, .55], [39.9, 14.6, .45], [41.3, 14.4, .5], [42.6, 14.2, .42]]) T.roslina('krzew', ...G(e, n), { s }); for (const [e, n, s, t] of [[24.5, 4.2, .75, 'robinia'], [34, 3.6, .7, 'lipa'], [47, 8.4, .5, 'krzew'], [5.4, 27, .4, 'krzew'], [5.2, 21, .34, 'krzew'], [5.6, 35.5, .38, 'krzew'], [5.6, 41.5, 1, 'robinia'], [5.4, 56, 1.05, 'robinia'], [5.7, 62, .95, 'robinia'], [45, 47.5, .7, 'swierk'], [18.4, 45, .55, 'swierk']]) T.roslina(t, ...G(e, n), { s });
      /* niskie lampy ogrodowe */
      for (const [e, n] of [[10.2, 10.6], [19.6, 8.62], [28, 8.52], [34.8, 13.6], [38.6, 9.4]]) { const q = G(e, n); if (T.w(...q)) { const R = T.rama(q[0], q[1], kE); R.walec('metal', 0x6d655e, 0, 0, 0, .055, .055, .5, 8); for (let i = 0; i < 3; i++) R.walec('metal', 0xd9dde0, 0, .5 + i * .09, 0, .1, .1, .035, 10); R.walec('metal', 0xd9dde0, 0, .78, 0, .07, .07, .05, 8); T.prz({ x: q[0], z: q[1], r: .09, h: .85 }); } }
      /* ----- plac z metalową bramą naprzeciw Wiklinowej, dalej drewniany płot i świerki ----- */
      T.plama('zwir', L([3, 3.6], [7.6, 3.4], [7.8, -4.8], [5.6, -6.6], [3, -7.4]), 0x9a958b, LG + .028, 3); const BR = { h: 1.85, slup: { kol: 0x8f9a9f, w: .12, d: .12, h: 1.95 }, wzor: prety(0x9ba6ab) }; T.plot(L([MU, 3.4], [MU, 2.2]), 'panel', { ...BR, dl: 1.2 }); T.plot(L([MU, 2.2], [MU, 1.1]), 'panel', { ...BR, dl: 1.1 }); T.plot(L([MU, 1.1], [MU, -4.5]), 'panel', { ...BR, dl: 2.8 }); T.plot(L([MU, -4.5], [6, -6.2], [6, -44]), 'drewno', { h: 1.65, dl: 2.2 });
      for (let n = -7.6, i = 0; n > -30; n -= 2.3, i++) { const q = G(5.1 + h(n, 3, 1) * .4, n); T.roslina('swierk', q[0], q[1], { s: .3 + h(n, 5, 2) * .14, sy: .34 + h(n, 8, 3) * .2, c: [.8, .9, .85] }); if (i % 3 === 1) T.roslina('robinia', ...G(7.6, n), { s: .62 }); } for (let n = -32; n > -44; n -= 4) T.roslina('krzew', ...G(4.9, n), { s: .8 }); T.ziele(L([3.7, -8], [3.7, -43]), 4, .3, .7, .8, { kol: 0xc2a883 });
      /* ----- strona bloków: żywopłoty, drzewa wzdłuż chodnika i auta przy krawężniku ----- */
      const LIG = { kol: 0x8f8a5e, c: [1, .92, .7] }; T.zywoplot(L([-28, -12.2], [-17.2, -12.2], [-17.2, -34]), 1.1, 1, LIG); T.zywoplot(L([-15.2, 10.4], [-15.2, 13.6]), 1, .8, LIG); T.zywoplot(L([-15.2, 19], [-15.2, 25.9]), 1, .8, LIG); T.zywoplot(L([-15.2, 31.4], [-15.2, 37.8]), 1, .8, LIG);
      for (const [e, n, s, t] of [[-7.4, -7.4, .72, 'robinia'], [-15.1, -13.4, .95, 'lipa'], [-15, -17.8, 1, 'lipa'], [-15.1, -22.4, 1.05, 'lipa'], [-15, -28, 1, 'lipa'], [-20.4, -5.6, 1.25, 'lipa'], [-33.4, -5.4, .8, 'swierk'], [-8.2, 13.6, .72, 'robinia'], [-14, 21.2, .5, 'robinia'], [-14, 25, .52, 'robinia'], [-14, 33.6, .5, 'robinia'], [-14, 37, .55, 'robinia'], [-14, 44, .55, 'robinia'], [-30.5, 14, .8, 'lipa'], [-31, 25, .9, 'brzoza'], [-30.6, 36, .8, 'lipa']]) T.roslina(t, ...G(e, n), { s });
      for (const [e, n, k, t] of [[-3.72, -8.6, kS, 'kombi'], [-3.7, -27, kN, 'hatch'], [-3.7, -32.6, kS, 'hatch'], [-3.72, -38, kN, 'suv'], [-3.7, -43.4, kS, 'minivan'], [-3.7, 15.2, kN, 'suv'], [-3.7, 21, kS, 'kabrio'], [-3.72, 26.6, kN, 'kombi'], [-3.7, 32.2, kS, 'hatch'], [-3.7, 37.7, kN, 'sedan']]) { const q = G(e, n); T.auto(q[0], q[1], k, L_TYPY.indexOf(t)); }
    }
  });
}
