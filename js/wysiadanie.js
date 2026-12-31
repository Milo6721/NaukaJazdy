/* ============================================================
   WYSIADANIE — ruch człowieka przy drzwiach auta.
   Stopy stawia się w konkretnych miejscach i już się nie ślizgają,
   a biodra, plecy i ręce przenoszą się nad nimi: najpierw jedna noga
   za próg, potem druga, wstanie z pochyloną głową, krok do tyłu
   i pchnięcie drzwi ręką. Wsiadanie to osobny ruch, a nie film od końca.
   Osie: a = wzdłuż auta do przodu, b = na zewnątrz od środka auta,
   y = w górę od ziemi. Kąt 0 = przodem do jazdy, 90° = tyłem do auta.
   ============================================================ */
'use strict';
const _wq = new THREE.Quaternion(), _wq2 = new THREE.Quaternion(), _wv = new THREE.Vector3(), _wv2 = new THREE.Vector3(), _we = new THREE.Euler(0, 0, 0, 'YZX');
const wysiadka = {
  T: { wysiada: 2.9, wsiada: 3.1, wysiadaG: 3.7, wsiadaG: 3.8 }, KOSTKA: .09, p: null,
  ile(stan) { return this.T[stan + (drzwi.gora ? 'G' : '')]; },
  /* wymiary drzwi i fotela w tym aucie */
  miary(A) {
    const P = drzwi.P, t = A.G.userData.t, h = A.sz / 2, dx = A.dx || 0, gora = drzwi.gora, aS = -.22 + dx, prog = P.y0 + .10, hs = kl(Math.min(t.pas - .47, t.kab[4] - .97), .34, .95) + (A.dy || 0) * .2, x0 = Math.max(P.x0, aS - .22), [mK, xK] = drzwi.stan(A.G);
    return { P, h, aS, prog, hs, x0, x1: P.x1, L: P.x1 - P.x0, pod: Math.max(.10, P.y0 + .03), gora, aK: xK, bK: h + mK, uW: kl(P.x1 - x0 - .42, .26, .56), bS: Math.min(.36, h - .42), pas: t.pas, dach: t.kab[4], /* dłoń po wewnętrznej stronie blachy */ zR: noweAuta.obrysAuta(A.G.userData) ? h - .03 - noweAuta.obrysAuta(A.G.userData).bok(P.x0 + .42, t.pas - .16) + .15 : .10,
      /* oparcie: im dalej od słupka siedzi kierowca, tym bardziej się opiera; schyl: ile trzeba się pochylić pod dachem */ opar: kl(.36 + (aS - P.x0) * 2, .16, .78), schyl: kl(Math.acos(kl((t.kab[4] - .15 - hs) / .88, .6, 1)), .16, .72) };
  },
  /* płynna linia przez punkty [czas, wartości...]; na końcach się zatrzymuje */
  tor(K, q) {
    const n = K.length; if (q <= K[0][0]) return K[0].slice(1); if (q >= K[n - 1][0]) return K[n - 1].slice(1); let i = 0; while (q > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], d = B[0] - A[0], t = (q - A[0]) / d, t2 = t * t, t3 = t2 * t, o = [];
    const st = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const a = (K[j][c] - K[j - 1][c]) / (K[j][0] - K[j - 1][0]), b = (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    for (let c = 1; c < A.length; c++) o.push((2 * t3 - 3 * t2 + 1) * A[c] + (t3 - 2 * t2 + t) * d * st(i, c) + (3 * t2 - 2 * t3) * B[c] + (t3 - t2) * d * st(i + 1, c)); return o;
  },
  /* stopa: miejsca [czas od, czas do, a, b, y, kąt, ile nad ziemię]; między krokami stoi nieruchomo */
  stopa(S, q) {
    let p = S[0]; for (let i = 1; i < S.length; i++) { const s = S[i]; if (q >= s[1]) { p = s; continue; } if (q <= s[0]) break; const t = (q - s[0]) / (s[1] - s[0]), e = t * t * t * (t * (t * 6 - 15) + 10), w = Math.sin(Math.PI * Math.pow(t, .85)); return { a: lerp(p[2], s[2], e), b: lerp(p[3], s[3], e), y: lerp(p[4], s[4], e) + s[6] * w, k: lerp(p[5], s[5], e), z: -w * .45 * (t < .5 ? 1 : .35) }; }
    return { a: p[2], b: p[3], y: p[4], k: p[5], z: 0 };
  },
  /* cały ruch na podstawie wymiarów auta; Z = noga od strony drzwi, W = druga */
  planuj(A, stan, k0, p0) {
    const M = this.M = this.miary(A), G = M.gora, y = .0, f = M.pod, m = Math.max(.24, M.prog - .02), { h, x0, aS, bS, hs, aK, bK, uW, opar, schyl } = M, uZ = uW - .29, uB = Math.min(uW - .16, .28), st = .945, u = G ? .14 : 0, r = q => u + q * (1 - u), R = K => K.map(k => [r(k[0]), ...k.slice(1)]), RS = K => K.map(k => [r(k[0]), r(k[1]), ...k.slice(2)]);
    if (stan === 'wysiada') this.plan = {
      stan, drz: G ? q => (q < .6 ? gladko(0, .22, q) : 1 - gladko(.80, .985, q)) : q => (q < .6 ? gladko(.02, .19, q) : 1 - gladko(.71, .945, q)),
      bio: R([[0, aS, bS, hs], [.12, aS, bS + .02, hs + .01], [.33, aS + .02, h - .40, hs + .03], [.43, x0 + uB - .06, h - .22, hs + .10], [.53, x0 + uB, h + .10, lerp(hs, st, .66)], [.61, x0 + uB, h + .24, st], [.72, x0 + uB * .5, h + .36, st - .012], [.84, lerp(aK, x0, .22), lerp(bK, h + .4, .2), st - .006], [.93, aK, bK, st]]),
      kat: R([[0, 0], [.07, .06], [.24, 1.18], [.38, 1.42], [.52, 1.5], [.62, 1.3], [.86, .32], [1, .22]]),
      pochyl: R([[0, -opar], [.07, -opar * .8], [.16, 0], [.245, schyl], [.43, Math.max(.62, schyl)], [.52, .60], [.62, .12], [.72, .05], [1, 0]]), wst: R([[0, 0], [.36, 0], [.60, 1], [1, 1]]), glowa: R([[0, 0], [.10, .5], [.34, .35], [.5, 0], [.66, -.5], [.9, -.25], [1, 0]]),
      Z: RS([[0, 0, aS + .60, bS + .12, f, .1], [.13, .29, x0 + uZ, h + .30, y, 1.35, m], [.58, .72, x0 - .10, h + .56, y, .85, .10], [.80, .90, aK + .02, bK + .12, y, .35, .07]]),
      W: RS([[0, 0, aS + .62, bS - .10, f, 0], [.28, .43, x0 + uW, h + .24, y, 1.25, m], [.68, .81, aK + .10, bK - .16, y, .25, .11]]),
      rZ: [[.0, .02], [.17, .26]], rW: [[.36, .44], [.88, .95]]
    }; else {
      const kk = kat(k0), a0 = p0[0], b0 = p0[1], zz = [a0 + Math.cos(kk + Math.PI / 2) * .11, b0 + Math.sin(kk + Math.PI / 2) * .11], ww = [a0 - Math.cos(kk + Math.PI / 2) * .11, b0 - Math.sin(kk + Math.PI / 2) * .11];
      this.plan = {
        stan, drz: G ? q => (q < .5 ? gladko(.02, .24, q) : 1 - gladko(.80, .985, q)) : q => (q < .5 ? gladko(.09, .27, q) : 1 - gladko(.80, .965, q)),
        bio: R([[0, a0, b0, st], [.10, aK + (G ? 0 : .12), G ? bK : h + .38, st - .01], [.24, aK + .03, bK - .02, st - .005], [.36, x0 + uB * .4, h + .33, st - .01], [.46, x0 + uB * .66, h + .20, st - .06], [.56, x0 + uB * .6, h - .16, lerp(hs, st, .42)], [.65, aS + .02, bS + .05, hs + .05], [.74, aS, bS, hs], [1, aS, bS, hs]]),
        kat: R([[0, kk], [.12, -.30], [.24, -.10], [.40, .22], [.56, .42], [.78, .10], [1, 0]]),
        pochyl: R([[0, 0], [.10, G ? 0 : .20], [.26, .04], [.42, .24], [.53, .70], [.63, Math.max(.42, schyl)], [.76, -opar * .3], [1, -opar]]), wst: R([[0, 1], [.44, 1], [.64, 0], [1, 0]]), glowa: R([[0, -.2], [.2, -.5], [.4, -.2], [.6, .1], [.82, .55], [1, 0]]),
        Z: RS([[0, 0, ...zz, y, kk], [.02, .09, aK + (G ? 0 : .06), G ? bK + .10 : h + .54, y, -.1, .07], [.25, .37, x0 + uZ * .7, h + .36, y, .30, .10], [.63, .79, aS + .60, bS + .12, f, .1, m]]),
        W: RS([[0, 0, ...ww, y, kk], [.10, .19, aK + .02, bK - .13, y, -.2, .07], [.35, .51, aS + .58, bS - .08, f, .06, m + .04]]),
        rZ: [[.05, .10], [.24, .32]], rZ2: [[.76, .84], [.95, .985]], rW: [[.40, .47], [.56, .64]]
      };
    }
    return this.plan;
  },
  /* gdzie w chwili q jest człowiek: do gracza trafia jego miejsce i kierunek */
  chwila(q) { const P = this.plan, [a, b, y] = this.tor(P.bio, q); return this.p = { q, a, b, y, k: this.tor(P.kat, q)[0], D: P.drz(q), l: this.tor(P.pochyl, q)[0], w: this.tor(P.wst, q)[0], g: this.tor(P.glowa, q)[0], Z: this.stopa(P.Z, q), W: this.stopa(P.W, q) }; },
  /* punkt auta w świecie */
  swiat(A, a, b, y, v) { const c = Math.cos(A.k), s = Math.sin(A.k), z = A.str * b; return v.set(A.x + c * a - s * z, A.wys + y, A.z + s * a + c * z); },
  /* układa ciało: nagranie wstawania daje naturalne plecy i ręce, reszta wynika z planu */
  poza(P, A) {
    const p = this.p, K = P.K, s = A.str, Z = s < 0 ? 'L' : 'R', W = s < 0 ? 'R' : 'L', G = P.G; P.nagranie('wstaje', p.w, 1 - p.w * p.w, true); P.nagranie('stoi', gra.czas / P.W.ruch.stoi.T, p.w * p.w, false); P.uloz(); const kS = A.k + s * p.k;
    this.swiat(A, p.a, p.b, 0, G.position); K.root.position.set(0, p.y, 0); G.rotation.set(0, -kS, 0, 'YXZ'); for (const [n, w] of [['spine05', .34], ['spine03', .33], ['spine01', .33]]) K[n].rotateZ(-p.l * w * .72); K.root.rotateZ(-p.l * .30); K.head.rotateZ(p.l * .42); K.neck02.rotateZ(p.l * .16);
    _wq.setFromAxisAngle(OS_Y, -s * p.g * .5); K.head.quaternion.premultiply(_wq); _wq.setFromAxisAngle(OS_Y, -s * p.g * .28); K.neck02.quaternion.premultiply(_wq); P.dlon('L', .3); P.dlon('R', .3); G.updateMatrixWorld(true);
    for (const [n, o, j] of [[Z, p.Z, 1], [W, p.W, -1]]) {
      const kF = A.k + s * o.k, cel = this.swiat(A, o.a, o.b, o.y + this.KOSTKA - o.z * .10, _wv).clone(), sr = A.k + s * lerp(p.k, o.k, .6) + s * j * .16 * (1 - p.w); P.siegnij(n, true, cel, new THREE.Vector3(Math.cos(sr), .45 * (1 - p.w), Math.sin(sr)), 1);
      /* stopa płasko na ziemi, w powietrzu palce lekko w dół */ const f = K['foot.' + n]; f.parent.getWorldQuaternion(_wq2).invert(); f.quaternion.copy(_wq2.multiply(_wq.setFromEuler(_we.set(0, -kF, o.z)))); f.updateMatrixWorld(true);
    }
    this.rece(P, A, Z, W);
  },
  /* ręce: przy otwieraniu ta bliżej drzwi, przy wstawaniu i zamykaniu druga trzyma krawędź */
  rece(P, A, Z, W) {
    if (!drzwi.Z || drzwi.gora) return; const p = this.p, B = drzwi.P, M = this.M, q = p.q, okno = o => (o ? gladko(o[0][0], o[0][1], q) * (1 - gladko(o[1][0], o[1][1], q)) : 0), wys = this.plan.stan === 'wysiada', kc = A.k + A.str * p.k, lok = _wv2.set(-Math.cos(kc) * .5, -1, -Math.sin(kc) * .5).clone(); drzwi.Z.updateMatrixWorld(true);
    const chwyt = (r, x, y, z, w) => { if (w < .02) return; const c = _wv.set(x, y, z).applyMatrix4(drzwi.Z.matrixWorld).clone(), b = new THREE.Vector3().setFromMatrixPosition(P.K['upperarm01.' + r].matrixWorld), d = b.distanceTo(c); w *= 1 - gladko(.54, .72, d); if (w < .02) return; P.siegnij(r, false, c, lok, w); P.dlon(r, lerp(.3, .55, w)); }, s = A.str;
    if (wys) { chwyt(Z, B.x0 - B.x1 + .42, M.pas - .16, -s * M.zR, okno(this.plan.rZ)); chwyt(W, B.x0 - B.x1 + .07, M.pas + .05, s * .01, okno(this.plan.rW)); }
    else { chwyt(W, B.x0 - B.x1 + .13, M.pas - .12, s * .05, okno(this.plan.rZ)); chwyt(Z, B.x0 - B.x1 + .40, M.pas - .16, -s * M.zR, okno(this.plan.rZ2)); }
  }
};
