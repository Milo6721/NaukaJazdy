/* ============================================================
   JAZDA PO ŚCIANIE — auto Mr. Beana nie rozbija się o dom, tylko
   wjeżdża pionowo na górę, jedzie po dachu i zjeżdża po drugiej
   stronie. Umie to auto gracza i Mr. Bean z ruchu. Czołg też go
   nie zgniecie: małe auto przejeżdża po nim górą.
   ============================================================ */
'use strict';
const sciana = {
  S: null, L2: 1.25, R: .75, Q1: 3, ax: 0, vy: 0,

  /* ---------- geometria ---------- */
  /* najbliższy bok domu: punkt na ścianie i kierunek na zewnątrz */
  krawedz(p, x, z) {
    let m = 1e9, o = null; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < .05) continue; const t = kl(((x - ax) * dx + (z - az) * dz) / l / l, 0, 1), X = ax + dx * t, Z = az + dz * t, d = Math.hypot(x - X, z - Z) - Math.min(l, 4) * .01; if (d < m) { m = d; o = { x: X, z: Z, nx: dz / l, nz: -dx / l, l, d }; } }
    if (o && wWieloboku(p, o.x + o.nx * .25, o.z + o.nz * .25)) { o.nx = -o.nx; o.nz = -o.nz; } return o;
  },
  /* dach dokładnie w punkcie: siatka domu wygładzona między węzłami, żeby auto nie wisiało nad blachą */
  dach(x, z) {
    const o = heli.dach(x, z); if (!o || o.dom.zaw && o.dom.zaw.otwarty) return o; const D = siatkaDachu(o.dom), u = kl((x - D.x0) / D.s, 0, D.nx - 1), v = kl((z - D.z0) / D.s, 0, D.nz - 1), i = Math.min(D.nx - 2, Math.floor(u)), j = Math.min(D.nz - 2, Math.floor(v)); let w = 0, h = 0; if (i >= 0 && j >= 0) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const H = D.H[(j + b) * D.nx + i + a], q = (a ? u - i : 1 - u + i) * (b ? v - j : 1 - v + j); if (H > -500) { w += q; h += q * H; } } return w > .02 ? { h: h / w, dom: o.dom } : o;
  },
  /* wysokość dachu tuż za ścianą; przy samym rogu przesuwa się odrobinę w bok */
  wejscie(dom, E, y0) { for (const o of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) { const x = E.x - E.nz * o, z = E.z + E.nx * o; let h = -99; for (const g of [.6, 1.2, 1.8]) { const D = this.dach(x - E.nx * g, z - E.nz * g); if (!D || D.dom !== dom) { h = -99; break; } h = Math.max(h, D.h); } if (h > y0 + 2.1) return { x, z, h }; } return null; },
  /* ułożenie auta na zakręcie ziemia–ściana–dach; q to droga przejechana w górę */
  poza(q, H) {
    const l = this.L2, R = this.R, Q = this.Q1; if (q <= 0) return { d: l - q, h: 0, fi: 0 }; if (q < Q) { const fi = q / Q * Math.PI / 2; return { d: l * Math.cos(fi), h: l * Math.sin(fi), fi }; }
    const s = l + q - Q - H; if (s < -R) return { d: 0, h: H + s, fi: Math.PI / 2 }; const u = kl((s + R) / 2 / R, 0, 1), fi = Math.PI / 2 * (1 - u * u * (3 - 2 * u)); return s > R ? { d: -s, h: H, fi: 0 } : { d: -s * Math.cos(fi), h: H + s * Math.sin(fi), fi };
  },
  qMax(H) { return H - this.L2 + this.Q1 + this.R; },

  /* ---------- auto gracza ---------- */
  moze() { return !!gracz.bean && !gracz.pieszo && gra.stan === 'jazda' && !czolg.zg && !gracz.tonie && !dzialo.roz; },
  koniec() { if (!this.S) return; this.S = null; bean.y = bean.vy = 0; bean.skokT = -1; },
  /* sędzia zgłasza dotknięcie ściany; prawda oznacza, że auto zaczyna się wspinać */
  wjedz(q) {
    if (this.S) return true; if (!this.moze() || !q.dom || !q.dom.p) return false; const caly = d => !(d.zaw && d.zaw.otwarty), g = gracz, y = bean.y; if (caly(q.dom) && this.zacznij(q.dom, y)) return true;
    /* dwa domy stykają się ścianami: liczy się ten, który naprawdę stoi przed maską */
    const zw = g.v < 0 ? -1 : 1, D = heli.dach(g.x + Math.cos(g.k) * zw * 2.9, g.z + Math.sin(g.k) * zw * 2.9); return !!D && D.dom !== q.dom && caly(D.dom) && this.zacznij(D.dom, y);
  },
  zacznij(dom, y0) {
    const g = gracz, zw = g.v < 0 ? -1 : 1, c = Math.cos(g.k), s = Math.sin(g.k), E = this.krawedz(dom.p, g.x + c * zw * 1.7, g.z + s * zw * 1.7); if (!E || Math.abs(g.v) < 1.2) return false; const w = -(c * E.nx + s * E.nz) * zw; if (w < .4) return false; const G = this.wejscie(dom, E, y0); if (!G) return false; const H = G.h - y0;
    /* reszta z dojazdu znika płynnie, więc auto nie przeskakuje */
    const P = this.poza(0, H); this.S = { f: 'sciana', dom, x: G.x, z: G.z, nx: E.nx, nz: E.nz, H, y0, q: 0, dir: zw, ox: g.x - G.x - E.nx * P.d, oz: g.z - G.z - E.nz * P.d }; g.v = zw * kl(Math.abs(g.v), 6, 17); dzwiek.stuk(.35); gra.wstrzas = Math.max(gra.wstrzas || 0, .35); this.pyl(14); if (!this.mowil) { this.mowil = true; ui.komunikat(['Po ścianie na dach', 'Trzymaj gaz. Hamulec cofa na dół.'], 'ok', 3600); } return true;
  },
  pyl(n) { const g = gracz; for (let i = 0; i < n; i++) czastka(g.x + rozrzut(.9), bean.y + losuj(.1, .9), g.z + rozrzut(.9), rozrzut(1.6), losuj(.2, 1.6), rozrzut(1.6), losuj(.5, 1), .25, 1.4, K_KURZ, .3, 0, 1.6); },
  /* jeden krok: położenie z gracz.krok jest tylko podpowiedzią, na ścianie liczy się prędkość */
  krok(dt) {
    const g = gracz; let S = this.S; if (!this.moze()) { this.koniec(); return; } const x0 = S.px === undefined ? g.x : S.px, z0 = S.pz === undefined ? g.z : S.pz, k0 = S.pk === undefined ? g.k : S.pk; let y = bean.y, fi = 0;
    if (S.f === 'sciana') {
      if (S.dom.zaw && S.dom.zaw.otwarty) { this.spadnij(); return; } const mx = S.q < this.Q1 || S.H - (S.q - this.Q1 + this.L2) < 1.5 ? 13 : 22; if (Math.abs(g.v) > mx) g.v = Math.sign(g.v) * Math.max(mx, Math.abs(g.v) - 60 * dt); S.q += S.dir * g.v * dt; const P = this.poza(S.q, S.H), h = Math.exp(-dt * 9); S.ox *= h; S.oz *= h;
      const cel = Math.atan2(-S.nz * S.dir, -S.nx * S.dir), r = kat(cel - k0), kn = k0 + r * Math.min(1, dt * (5 + Math.abs(g.v))); g.x = S.x + S.nx * P.d + S.ox; g.z = S.z + S.nz * P.d + S.oz; g.k = g.kv = kat(kn); y = S.y0 + P.h; fi = P.fi * S.dir; if (Math.abs(g.v) > 3 && Math.random() < dt * 40) czastka(g.x + S.nx * .1 + rozrzut(.6), y + rozrzut(1), g.z + S.nz * .1 + rozrzut(.6), S.nx * 1.4 + rozrzut(.6), losuj(-1.5, 0), S.nz * 1.4 + rozrzut(.6), losuj(.4, .9), .2, 1.1, K_KURZ, .3, .4, 1.4);
      if (S.q > this.qMax(S.H) + .05) { this.S = S = { f: 'dach', dom: S.dom }; this.vy = 0; dzwiek.stuk(.25); } else if (S.q < -.45) { if (S.y0 < .5) { this.S = null; bean.y = 0; dzwiek.stuk(.3); this.pyl(16); return; } this.S = S = { f: 'dach', dom: S.dom2 || S.dom }; this.vy = 0; }
    } else {
      /* dach: zwykła jazda, tylko wysokość bierze się z dachu */
      const zw = Math.abs(g.v) < .05 ? 1 : Math.sign(g.v), c = Math.cos(g.k), s = Math.sin(g.k), D = (a, b) => this.dach(g.x + c * a - s * (b || 0), g.z + s * a + c * (b || 0)), wp = zw * (this.L2 + .4 + Math.abs(g.v) * dt), W = D(wp), T = D(0);
      if (W && W.h > y + 2.1) { if (Math.abs(g.v) > 1.2 && !(W.dom.zaw && W.dom.zaw.otwarty)) { const v = g.v; if (this.zacznij(W.dom, y)) { this.S.dom2 = S.dom; g.v = v; pokazane(y, 0); return; } } g.x = x0; g.z = z0; g.v *= -.15; }
      if (T && T.h > y - 2) S.dom = T.dom; const E = this.krawedz(S.dom.p, g.x, g.z), wew = wWieloboku(S.dom.p, g.x, g.z), gl = wew ? E.d : -E.d;
      if (E && gl < this.R) { const b = heli.dach(g.x + E.nx * (gl + .6), g.z + E.nz * (gl + .6)), dol = b ? b.h : 0, H = y - dol, ruch0 = (c * E.nx + s * E.nz) * zw;
        if (H > 2.1 && gl > -2) { if (ruch0 < .35 || Math.abs(g.v) < .3) { const m = this.R - gl; g.x -= E.nx * m; g.z -= E.nz * m; } else { const dir = -zw, P = this.poza(this.qMax(H) - (this.R - Math.max(gl, 0)), H), wx = g.x - E.nx * -gl, wz = g.z - E.nz * -gl; this.S = { f: 'sciana', dom: S.dom, dom2: b ? b.dom : null, x: wx, z: wz, nx: E.nx, nz: E.nz, H, y0: dol, q: this.qMax(H) - (this.R - Math.max(gl, 0)), dir, ox: g.x - wx - E.nx * P.d, oz: g.z - wz - E.nz * P.d }; pokazane(y, 0); return; } } }
      const F = D(1.1), B = D(-1.1), wz = Q => (Q && Q.h > y - 2 && Q.h < y + 2.1 ? Q.h : null); let f = wz(F), b = wz(B); const t0 = wz(T); if (f === null) f = t0; if (b === null) b = t0; const cel = f === null && b === null ? (T ? Math.min(y, T.h) : 0) : ((f === null ? b : f) + (b === null ? f : b)) / 2; fi = f !== null && b !== null ? Math.atan2(f - b, 2.2) : 0;
      if (y > cel + .25) { this.vy -= 13 * dt; y = Math.max(cel, y + this.vy * dt); } else { this.vy = 0; y += (cel - y) * Math.min(1, dt * 11); } if (y < .06 && !T) { this.S = null; bean.y = 0; dzwiek.stuk(.4); this.pyl(18); return; }
    }
    pokazane(y, fi);
    function pokazane(y, fi) { const S = sciana.S; S.px = g.x; S.pz = g.z; S.pk = g.k; S.fi = S.f === 'dach' ? lerp(S.fi || 0, fi, Math.min(1, dt * 9)) : fi; bean.y = y; bean.vy = 0; bean.skokT = -1; pancer.dy += y; pancer.dn += S.fi; g.wys = (g.wys || 0) + y; g.pochyl = (g.pochyl || 0) + S.fi; }
  },
  /* dom się rozsypał pod kołami: auto spada w kłębie dymu */
  spadnij() { const y = bean.y; this.S = null; bean.y = y; bean.vy = 0; bean.skokT = .6; bean.wisi = 9; bean.lot(1 / 60); },
  /* na ścianie kamera i oczy kierowcy obracają się razem z autem */
  oko(K, o, obr) { const G = gracz.G; G.updateMatrixWorld(); K.position.set(o[0], o[1], o[2]).applyMatrix4(G.matrixWorld); _cel.set(o[0] + Math.cos(obr) * 10, o[1] - o[3], o[2] + Math.sin(obr) * 10).applyMatrix4(G.matrixWorld); K.up.set(0, 1, 0).applyQuaternion(G.quaternion); if (WYS.wl) { const d = WYS.d(K.position.x, K.position.z); K.position.y += d; _cel.y += d; } K.lookAt(_cel); },
  stroma: () => !!gracz.bean && Math.abs(gracz.pochyl || 0) > .3 && (!!sciana.S || bean.y > 0),
  /* kamera za autem: w górę patrzy na dach auta, w dół zagląda przez krawędź */
  zaAutem(dt, n) {
    const g = gracz, S = this.S; if (!g.bean || !S && Math.abs(this.ax) < .02) { this.ax = 0; return false; } const fi = S ? S.fi || 0 : 0, cel = fi > 0 ? fi * .24 : fi * .74; this.ax = n ? cel : this.ax + (cel - this.ax) * Math.min(1, dt * 5.5); const a = this.ax; camK = n ? g.k : kat(camK + kat(g.kv - camK) * Math.min(1, dt * 5)); const k = camK + (st.obejrz || 0) * 1.6 + (st.wstecz ? Math.PI : 0), C = Math.cos(k), Z = Math.sin(k), d = 7.4, h = 3.05, u = -d * Math.cos(a) - h * Math.sin(a) + Math.max(0, -a) * 1.6, w = -d * Math.sin(a) + h * Math.cos(a), y = g.wys || 0; const K = kamera.position; K.set(g.x + C * u, Math.max(y + w, .9), g.z + Z * u); const D = heli.dach(K.x, K.z); if (D && K.y < D.h + 1.1 && D.h < y + 6) K.y = D.h + 1.1; const e = WYS.wl ? WYS.d(g.x, g.z) : 0; K.y += e; _cel.set(g.x + C * Math.cos(a) * 3.5, y + 1.1 + Math.sin(a) * 3.5 + e, g.z + Z * Math.cos(a) * 3.5); kamera.lookAt(_cel); return true;
  },

  /* ---------- czołg pod kołami ---------- */
  /* bryła czołgu widziana przez koła małego auta: pochyły przód i tył, płaski pancerz i wieża */
  garb(w, x, z) { const dx = x - w.x, dz = z - w.z, C = Math.cos(w.k), S = Math.sin(w.k), a = Math.abs(dx * C + dz * S), b = Math.abs(-dx * S + dz * C); return 1.5 * Math.min(kl((4.5 - a) / 1.5, 0, 1), kl((2.7 - b) / .9, 0, 1)) + .9 * Math.min(kl((2.7 - a) / 1.1, 0, 1), kl((1.8 - b) / .8, 0, 1)); },
  /* wysokość i pochylenie auta p stojącego w punkcie x, z nad wszystkimi czołgami */
  nadCzolgiem(x, z, k, ja) {
    let f = 0, b = 0, l = 0, r = 0; const c = Math.cos(k), s = Math.sin(k); for (const w of [gracz, ...ruch.goscie]) { if (!w.czolg || w === ja || Math.abs(w.x - x) > 8 || Math.abs(w.z - z) > 8) continue; const h = (a, e) => this.garb(w, x + c * a - s * e, z + s * a + c * e), A = h(1.1, -.6), B = h(1.1, .6), C = h(-1.1, -.6), D = h(-1.1, .6); f = Math.max(f, (A + B) / 2); b = Math.max(b, (C + D) / 2); l = Math.max(l, (A + C) / 2); r = Math.max(r, (B + D) / 2); }
    return { y: (f + b) / 2, nach: Math.atan2(f - b, 2.2), bok: -Math.atan2(r - l, 1.2) };
  },
  /* Mr. Bean z ruchu: czołg podnosi go i przejeżdża pod nim, a on wciska gaz i jedzie dalej */
  autoNaCzolgu(p, dt) {
    const P = p.wrak || p.obcy ? { y: 0, nach: 0, bok: 0 } : this.nadCzolgiem(p.x, p.z, p.k, p), y0 = p.cy || 0; if (P.y > .04 && !(p.naCz > 0)) { const d = Math.hypot(p.x - gracz.x, p.z - gracz.z); dzwiek.klaks(d); dzwiek.stuk(kl(.6 - d / 70, 0, .5)); beanRuch.dymi(p, 18, 2); if (!p.nadCz) p.nadCz = 0; p.nadCz++; } p.naCz = P.y > .04 ? .7 : Math.max(0, (p.naCz || 0) - dt);
    if (P.y >= y0) { p.cvy = dt ? Math.min(5, (P.y - y0) / dt * .35) : 0; p.cy = P.y; } else { p.cvy = (p.cvy || 0) - 13 * dt; p.cy = Math.max(P.y, y0 + p.cvy * dt); if (p.cy <= P.y) p.cvy = 0; } const e = Math.min(1, dt * 14); p.cn = lerp(p.cn || 0, P.nach, e); p.cb = lerp(p.cb || 0, P.bok, e); if (p.cy < .001 && Math.abs(p.cn) < .002) { p.cy = p.cn = p.cb = 0; return; } p.G.position.y += p.cy; p.G.rotation.z += p.cn; p.G.rotation.x += p.cb; p.yF = Math.max(p.yF || 0, p.cy);
  },
  /* auto gracza: to samo, kiedy najeżdża na nie czołg innego gracza */
  czolgi() { if (!ruch.goscie.some(q => q.czolg)) return; const g = gracz, P = this.nadCzolgiem(g.x, g.z, g.k, g); if (P.y < .03) return; if (P.y >= bean.y) { bean.y = P.y; bean.vy = Math.max(0, bean.vy); if (bean.skokT < 0) { bean.skokT = 1; bean.wisi = 9; dzwiek.stuk(.4); } } pancer.dn += P.nach; g.pochyl = (g.pochyl || 0) + P.nach; },

  /* ---------- Mr. Bean z ruchu: przez dach domu przed gracza ---------- */
  /* układa całą trasę: z jezdni pod ścianę, w górę, łukiem po dachu, w dół i z powrotem na pas */
  trasa(p) {
    const t = p.tor, e = t.e, zw = t.zw; /* na łuku skrzyżowania nie ma jeszcze ulicy, więc nie ma czego liczyć */ if (t.luk || e.h) return null; const d0 = LdoS(e, zw) - p.s; if (d0 < 34) return null; const g = gracz, L = Lpas(e, t.pas), pkt = (s, b) => LSjazda(e, zw, s, b), sg = LSrzut(e, g.x, g.z), sG = zw > 0 ? sg.s : e.L - sg.s, V = Math.max(4, Math.abs(g.v)); if (sg.odl > e.w + 3) return null;
    const drzwi = (s, bo) => { for (let b = e.w + 2.2; b < e.w + 24; b += .4) { const q = pkt(s, bo * b), D = heli.dach(q.x, q.z); if (!D) continue; if (D.h < 2.7 || D.h > 22 || D.dom.zaw) return null; const E = this.krawedz(D.dom.p, q.x, q.z), r = pkt(s, 0), wx = (r.x - q.x), wz = (r.z - q.z), l = Math.hypot(wx, wz); if (!E || E.l < 2.4 || (E.nx * wx + E.nz * wz) / l < .85) return null; const G = this.wejscie(D.dom, E, 0); return G ? { x: G.x, z: G.z, nx: E.nx, nz: E.nz, h: G.h, dom: D.dom, s } : null; } return null; };
    const bez = (A, a, B, b, n) => { const o = []; for (let i = 1; i <= n; i++) { const u = i / n, v = 1 - u, c0 = v * v * v, c1 = 3 * v * v * u, c2 = 3 * v * u * u, c3 = u * u * u; o.push([c0 * A[0] + c1 * (A[0] + a[0]) + c2 * (B[0] - b[0]) + c3 * B[0], c0 * A[1] + c1 * (A[1] + a[1]) + c2 * (B[1] - b[1]) + c3 * B[1]]); } return o; }, hop = (i, n) => 7.6 * i / n * (1 - i / n), /* między jezdnią a ścianą auto daje susa nad płotami i krzakami */
      zajete = (x, z, y) => { for (const w of przeszkodyPrzy(x, z)) if (!w.r0 && !(w.h !== undefined && w.h < y - .1) && !(w.dom && heli.dach(x, z)) && wypchnij(w, x, z, .95)) return true; if (y < 1.9) for (const o of ruch.piesi) if (o.jest && o.x !== undefined && Math.abs(o.x - x) < 1.7 && Math.abs(o.z - z) < 1.7) return true; const g = lodz.podloze(x, z, true); return g[0] === 'woda' && y < .3 || Math.abs(g[1]) > .5; },
      wolne = l => l.every(([x, z], i) => { const r = LSrzut(e, x, z), y = hop(i + 1, l.length); return r.odl < e.w - .4 ? true : !zajete(x, z, y) && !(i % 2 === 0 && ruch.auta.some(q => q !== p && Math.abs(q.x - x) < 3 && Math.abs(q.z - z) < 3)); });
    for (const bo of Math.random() < .5 ? [1, -1] : [-1, 1]) for (let s1 = p.s + 11; s1 < p.s + 24; s1 += 2.6) { const A = drzwi(s1, bo); if (!A) continue;
      for (let s2 = s1 + 9; s2 < s1 + 52 && s2 < LdoS(e, zw) - 13; s2 += 3.1) { const B = drzwi(s2, bo); if (!B || Math.abs(B.h - A.h) > 7) continue; const s3 = s2 + 12, kb = pkt(p.s, L + p.off), kon = pkt(s3, L), z0 = [p.x, p.z], U = [Math.cos(p.k) * 6, Math.sin(p.k) * 6], pod = Q => [Q.x + Q.nx * 1.7, Q.z + Q.nz * 1.7], na = Q => [Q.x - Q.nx * 1.5, Q.z - Q.nz * 1.5]; void kb;
        const l1 = bez(z0, U, pod(A), [-A.nx * 4.5, -A.nz * 4.5], 26); if (!wolne(l1)) break; const l3 = bez(pod(B), [B.nx * 4.5, B.nz * 4.5], [kon.x, kon.z], [Math.cos(kon.k) * 6, Math.sin(kon.k) * 6], 26); if (!wolne(l3)) continue;
        const ug = Math.min(9, 3 + (s2 - s1) * .3), l2 = bez(na(A), [-A.nx * ug, -A.nz * ug], na(B), [B.nx * ug, B.nz * ug], 40); let ok = true, y0 = A.h; const d2 = []; for (const [x, z] of l2) { const D = this.dach(x, z); if (!D || D.dom.zaw || Math.abs(D.h - y0) > 1.7) { ok = false; break; } y0 = D.h; d2.push([x, y0, z]); } if (!ok || Math.abs(y0 - B.h) > 1.7) continue;
        const N = [[p.x, 0, p.z]]; l1.forEach((q, i) => N.push([q[0], hop(i + 1, l1.length), q[1]])); N.push([A.x, 0, A.z], [A.x, A.h, A.z], [na(A)[0], A.h, na(A)[1]]); N.push(...d2); N.push([B.x, B.h, B.z], [B.x, 0, B.z], [pod(B)[0], 0, pod(B)[1]]); l3.forEach((q, i) => N.push([q[0], hop(i + 1, l3.length), q[1]]));
        const D = [0]; for (let i = 1; i < N.length; i++) D.push(D[i - 1] + Math.hypot(N[i][0] - N[i - 1][0], N[i][1] - N[i - 1][1], N[i][2] - N[i - 1][2])); const dl = D[D.length - 1], T = Math.max(.8, (s3 - 11 - sG) / V), v = dl / T; if (v > 46) continue; return { N, D, dl, v: kl(v, 17, 46), s0: p.s, s3, i: 0, A, B, gora: D[l1.length + 2], zj: dl - D[l1.length + 2 + l2.length] }; } }
    return null;
  },
  /* punkt na trasie w odległości l od początku */
  naTrasie(R, l) { l = kl(l, 0, R.dl); let i = R.i; while (i > 0 && R.D[i] > l) i--; while (i < R.D.length - 2 && R.D[i + 1] < l) i++; R.i = i; const f = (l - R.D[i]) / Math.max(1e-6, R.D[i + 1] - R.D[i]), a = R.N[i], b = R.N[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; },
  /* koła na trasie: przednie i tylne osobno, więc auto samo staje dęba na ścianie i przechyla się na krawędzi */
  autoKrok(p, dt) {
    const F = p.fig, R = F.trasa, zj = R.dl - R.zj;
    /* cały czas liczy, czy zdąży przed graczem; jeśli nie, czeka na dachu i zjeżdża dopiero za nim */
    if (F.l < zj + 4) { const g = gracz, e = p.tor.e, r = LSrzut(e, g.x, g.z), sG = p.tor.zw > 0 ? r.s : e.L - r.s, V = Math.max(1, g.v * Math.cos(g.k - LSjazda(e, p.tor.zw, R.s3, 0).k)), T = (R.s3 - 8.5 - sG) / V, v = T > 0 ? (R.dl - F.l) / T : 99, wolno = r.odl > e.w + 4 || sG > R.s3 + 9; R.v = wolno || v < 58 ? kl(wolno ? 24 : v * 1.12, 17, 58) : F.l > R.gora + 3 ? kl((zj - 4 - F.l) * 2.5, 0, 24) : 24; }
    const l = F.l += p.v * dt; p.v += kl(R.v - p.v, -46 * dt, 48 * dt); const u = kl(l / R.dl, 0, 1), a = this.naTrasie(R, l + this.L2), b = this.naTrasie(R, l - this.L2), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], po = Math.hypot(dx, dz), fi = Math.atan2(dy, Math.max(po, .001)); let x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
    if (po > .25) p.k = kat(p.k + kat(Math.atan2(dz, dx) - p.k) * Math.min(1, dt * 16)); /* na krawędzi dachu auto opiera się brzuchem o róg, a nie wjeżdża w dom */ for (const Q of [R.A, R.B]) { const h = Q === R.A ? Q.h - b[1] : Q.h - a[1], w = Math.abs(((Q === R.A ? a[0] : b[0]) - Q.x) * Q.nx + ((Q === R.A ? a[2] : b[2]) - Q.z) * Q.nz), wd = Q === R.A ? a[1] > Q.h - .3 : b[1] > Q.h - .3; if (wd && h > .02 && w > .02 && Math.abs(x - Q.x) + Math.abs(z - Q.z) < 3) { const m = h * w / Math.hypot(h, w); y += m * w / Math.hypot(h, w); x += Q.nx * m * h / Math.hypot(h, w); z += Q.nz * m * h / Math.hypot(h, w); } }
    p.x = x; p.z = z; p.kv = p.k; p.wy = 0; p.s = lerp(R.s0, R.s3, u); p.a = 0; p.vb = p.off = p.offC = p.yaw = 0; p.kier = 0; const G = p.G, U = G.userData; G.position.set(x, y, z); G.rotation.set(0, -p.k, fi, 'YXZ'); U.nadwozie.rotation.set(0, 0, 0); p.yF = y; p.naSc = Math.max(p.naSc || 0, y); for (const w of U.kola) { w.k.rotation.z -= p.v * dt / U.t.kolo; if (w.przod && w.q) w.q.rotation.y = 0; }
    if (dt && Math.random() < dt * 40) czastka(x + rozrzut(.6), y + .2, z + rozrzut(.6), rozrzut(1), losuj(-.5, .6), rozrzut(1), losuj(.4, .9), .25, 1.4, K_DYM, .34, -.1, 1.6); if (l >= R.dl) { p.fig = null; p.yF = 0; p.s = R.s3; p.v = Math.min(p.v, 26); const d = Math.hypot(p.x - gracz.x, p.z - gracz.z); dzwiek.klaks(d); }
  }
};
