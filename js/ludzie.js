/* ============================================================
   LUDZIE — piesi i rowerzyści jako prawdziwe postacie 3D.
   Ciało, twarz, włosy i ubrania to gładkie bryły opisane wzorami
   (odległość punktu od powierzchni). Siatka jest jedna na osobę
   i porusza nią szkielet z 19 kości: biodra, kolana, stopy, palce,
   kręgosłup, barki, łokcie, dłonie i głowa.
   ============================================================ */
'use strict';
const LUDZIE_N = 46; let ludzie = null;
/* gniazda kolorów */
const G_ = { skora: 0, usta: 1, brwi: 2, wlosy: 3, bialko: 4, oko: 5, czern: 6, gora: 7, spod: 8, dol: 9, but: 10, pod: 11, dod: 12, rajst: 13, metal: 14, akc: 15, rum: 16, skoraC: 17 };
const kapsula = (a, b, r1, r2) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [a[0], a[1], a[2], x, y, z, 1 / Math.max(1e-9, x * x + y * y + z * z), r1, r2 - r1]; };
const dKaps = (q, x, y, z) => { const a = x - q[0], b = y - q[1], c = z - q[2]; let t = (a * q[3] + b * q[4] + c * q[5]) * q[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = a - t * q[3], f = b - t * q[4], g = c - t * q[5]; return Math.sqrt(e * e + f * f + g * g) - q[7] - q[8] * t; };
const zlacz = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : a < b ? a : b; };
const wytnij = (a, b, k) => -zlacz(-a, b, k);
const elips = (x, y, z, rx, ry, rz) => { const k = Math.sqrt(x * x / (rx * rx) + y * y / (ry * ry) + z * z / (rz * rz)); return (k - 1) * Math.min(rx, ry, rz); };
const st01 = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const lam = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const a = T[i - 1], b = T[i]; let t = (x - a[0]) / (b[0] - a[0]); t = t < 0 ? 0 : t > 1 ? 1 : t; return a[1] + (b[1] - a[1]) * t; };

/* ---------- budowa ciała: mężczyzna i kobieta ---------- */
const A_POZA = .5; /* o tyle ręce odstają od tułowia w siatce */
const SYLW = {
  m: { hY: .93, hZ: .092, kY: .505, kZ: .097, sY: .088, sZ: .1, bY: 1.425, bZ: .176, ram: .285, prz: .25, gY: 1.655, gl: 1, ud: [.084, .058], lyd: [.05, .037], ra: [.053, .041], pr: [.041, .029], kark: .057,
    /* wysokość, środek w przód, głębokość, szerokość */
    tul: [[.80, .0, .100, .150], [.88, -.004, .112, .168], [.96, -.002, .113, .167], [1.05, .004, .105, .153], [1.14, .006, .106, .154], [1.24, .008, .115, .168], [1.32, .004, .117, .172], [1.39, -.004, .102, .152], [1.44, -.012, .080, .108], [1.49, -.016, .060, .070]] },
  k: { hY: .92, hZ: .09, kY: .50, kZ: .088, sY: .085, sZ: .088, bY: 1.392, bZ: .149, ram: .27, prz: .235, gY: 1.597, gl: .955, ud: [.084, .054], lyd: [.047, .032], ra: [.042, .034], pr: [.034, .024], kark: .046,
    tul: [[.80, -.004, .102, .155], [.88, -.010, .115, .173], [.96, -.004, .106, .163], [1.04, .002, .092, .133], [1.10, .004, .087, .124], [1.18, .008, .096, .136], [1.27, .010, .107, .147], [1.34, .002, .098, .136], [1.40, -.010, .072, .096], [1.45, -.014, .052, .060]] }
};
for (const S of Object.values(SYLW)) {
  const c = Math.cos(A_POZA), s = Math.sin(A_POZA), L = S.ram, P = L + S.prz; S.d = [0, -c, s]; const r = (z, t) => [-.008, S.bY - c * t, z * (S.bZ + s * t)];
  S.J = [[0, S.hY + .04, 0], [-.004, S.hY + .15, 0], [-.004, S.hY + .3, 0], [-.018, S.bY + .055, 0], [-.012, S.gY - .085, 0], r(-1, 0), r(-1, L), r(-1, P), r(1, 0), r(1, L), r(1, P)];
  for (const z of [-1, 1]) S.J.push([0, S.hY, z * S.hZ], [.008, S.kY, z * S.kZ], [-.02, S.sY, z * S.sZ], [.1, .03, z * S.sZ]);
}
const RODZIC = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 13, 0, 15, 16, 17], KOSCI_L = 19;
/* do których kości należy punkt ciała */
function wagiCiala(S, x, y, z, typ, w) {
  w.fill(0); const p = z < 0 ? 0 : 1, az = Math.abs(z), g = S.gY;
  if (typ === 'biodro') { w[0] = 1; return; } if (typ === 'dlon') { w[7 + p * 3] = 1; return; }
  if (typ === 'but') { const n = 11 + p * 4, t = st01(.085, .125, x), a = st01(S.sY + .01, S.sY + .07, y); w[n + 1] = a; w[n + 3] = (1 - a) * t; w[n + 2] = (1 - a) * (1 - t); return; }
  if (typ === 'glowa') { const a = st01(S.bY + .02, S.bY + .085, y), c = .06 * st01(-.01, .035, x), b = st01(g - .14 - c, g - .075 - c, y); w[2] = 1 - a; w[3] = a * (1 - b); w[4] = a * b; return; }
  if (typ === 'wlosy') { const a = .75 * st01(g - .1, g - .24, y); w[4] = 1 - a; w[2] = a; return; }
  const by = S.bY - y, bz = az - S.bZ, t = by * -S.d[1] + bz * S.d[2], od = Math.hypot(by * S.d[2] + bz * S.d[1], x + .008) - .064; let r = 1;
  const wa = typ === 'tors' ? 0 : st01(-.06, .065, t) * (1 - st01(.0, y < S.hY + .16 ? .012 : .04, od)); if (wa > 0) { const n = 5 + p * 3, f = st01(S.ram - .05, S.ram + .05, t), h = st01(S.ram + S.prz - .02, S.ram + S.prz + .02, t); w[n] = wa * (1 - f); w[n + 1] = wa * f * (1 - h); w[n + 2] = wa * f * h; r -= wa; }
  if (r > 0) {
    const sp = typ === 'dlugie', l = 1 - st01(S.hY - (sp ? .3 : .1), S.hY + .05, y), pr = sp ? st01(-.12, .12, z) : st01(-.016, .016, z), k = 1 - st01(S.kY - .06, S.kY + .06, y), q = 1 - st01(S.sY, S.sY + .05, y), L = r * l * (sp ? .85 : 1), c = r - L;
    for (const [n, v] of [[11, 1 - pr], [15, pr]]) { w[n] += L * v * (1 - k); w[n + 1] += L * v * k * (1 - q); w[n + 2] += L * v * k * q; }
    const a = st01(S.hY + .05, S.hY + .17, y), b = st01(S.hY + .19, S.hY + .33, y), e = st01(S.bY + .03, S.bY + .09, y); w[0] += c * (1 - a); w[1] += c * a * (1 - b); w[2] += c * a * b * (1 - e); w[3] += c * a * b * e;
  }
}

/* ---------- kawałki: siatka bryły z kolorami i wagami ---------- */
class Kawalek {
  constructor() { this.P = []; this.N = []; this.S = []; this.W = []; this.A = []; this.B = []; this.T = []; this.O = []; this.I = []; }
  /* f = bryła, a,b = pudełko, h = gęstość, kol(x,y,z,nx,ny,nz) = [gniazdo, gniazdo2, udział, jasność] */
  bryla(S, f, a, b, h, kol, typ, cien) {
    const m = siatkaBryly(f, a, b, h), k0 = this.P.length / 3, w = new Float32Array(KOSCI_L), n = m.P.length / 3;
    for (let i = 0; i < n; i++) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], X = m.N[i * 3], Y = m.N[i * 3 + 1], Z = m.N[i * 3 + 2], c = kol(x, y, z, X, Y, Z), e = cien || .05; this.P.push(x, y, z); this.N.push(X, Y, Z); this.kolor(c[0], c[1], c[2], (c[3] || 1) * (.5 + .5 * kl(f(x + X * e, y + Y * e, z + Z * e) / e, 0, 1))); wagiCiala(S, x, y, z, typ, w); this.wagi(w); }
    for (const i of m.T) this.I.push(k0 + i); return this;
  }
  kolor(a, b, t, o) { this.A.push(a); this.B.push(b === undefined ? a : b); this.T.push(t || 0); this.O.push(o === undefined ? 1 : o); }
  wagi(w) { const b = [0, 0, 0, 0], v = [0, 0, 0, 0]; for (let i = 0; i < KOSCI_L; i++) { let q = w[i], n = i; if (q < .004) continue; for (let j = 0; j < 4; j++) if (q > v[j]) { const e = v[j], g = b[j]; v[j] = q; b[j] = n; q = e; n = g; } } const s = v[0] + v[1] + v[2] + v[3] || 1; this.S.push(...b); this.W.push(v[0] / s, v[1] / s, v[2] / s, v[3] / s); }
  punkt(p, n, a, b, t, o, kosc) { this.P.push(...p); this.N.push(...n); this.kolor(a, b, t, o); this.S.push(kosc, 0, 0, 0); this.W.push(1, 0, 0, 0); return this.P.length / 3 - 1; }
  /* rurka po punktach */
  rurka(pkt, r, gn, S, typ, boki, splaszcz) {
    const n = boki || 5, w = new Float32Array(KOSCI_L), k0 = this.P.length / 3, R = typeof r === 'function' ? r : () => r; pkt.forEach((p, i) => { const a = pkt[Math.max(0, i - 1)], b = pkt[Math.min(pkt.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(p[3] || 0, p[4] || 0, p[5] || 0); if (u.lengthSq() < .01) u.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0); const v = new THREE.Vector3().crossVectors(d, u).normalize(); u.crossVectors(v, d).normalize(); for (let j = 0; j < n; j++) { const q = j / n * TAU, c = Math.cos(q), s = Math.sin(q), e = R(i / (pkt.length - 1)), sp = splaszcz || 1, N = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; this.P.push(p[0] + (u.x * c * sp + v.x * s) * e, p[1] + (u.y * c * sp + v.y * s) * e, p[2] + (u.z * c * sp + v.z * s) * e); this.N.push(...N); this.kolor(gn); wagiCiala(S, p[0], p[1], p[2], typ, w); this.wagi(w); } });
    for (let i = 0; i < pkt.length - 1; i++) for (let j = 0; j < n; j++) { const a = k0 + i * n + j, b = k0 + i * n + (j + 1) % n; this.I.push(a, b, b + n, a, b + n, a + n); } return this;
  }
  /* płat materiału: siatka punktów p(u, t), widoczna z obu stron */
  plat(nu, nt, p, gn, S, typ, jas) {
    const k0 = this.P.length / 3, w = new Float32Array(KOSCI_L), Q = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) Q.push(p(i / nu, j / nt)); const q = (i, j) => Q[kl(i, 0, nu) * (nt + 1) + kl(j, 0, nt)], a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) { const c = q(i, j), u0 = q(i - 1, j), u1 = q(i + 1, j), t0 = q(i, j - 1), t1 = q(i, j + 1); a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(t1[0] - t0[0], t1[1] - t0[1], t1[2] - t0[2]); a.cross(b).normalize(); if (a.x * (c[0] + .012) + a.z * c[2] < 0) a.negate(); this.P.push(...c); this.N.push(a.x, a.y, a.z); this.kolor(gn, gn, 0, jas || 1); wagiCiala(S, ...c, typ, w); this.wagi(w); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const e = k0 + i * (nt + 1) + j, d = e + nt + 1; this.I.push(e, d, d + 1, e, d + 1, e + 1, e, d + 1, d, e, e + 1, d + 1); } return this;
  }
  /* wykładany kołnierz: promień, wysokość, szerokość, przerwa z przodu, odstawanie i długość rogów */
  kolnierz(S, r, y, h, fi, od, rog, gn, lod, jas) { const x = -.018, X = f => x + Math.cos(f) * .012; for (const [d, R] of [[0, 0], [1, od]]) this.plat(lod ? 14 : 30, d ? 3 : 2, (u, t) => { const f = fi + u * (TAU - 2 * fi), prz = Math.exp(-((Math.min(u, 1 - u) / .07) ** 2)), q = d ? r + .003 + R * t * (1.1 - .1 * Math.cos(f)) : r + .003 * (1 - t); return [X(f) + Math.cos(f) * q, y - Math.cos(f) * .017 - t * (d ? h + rog * prz : h * .9) - .004 * prz, Math.sin(f) * q]; }, gn, S, 'tors', d ? jas : .8); return this; }
  gotowe() { return { P: new Float32Array(this.P), N: new Float32Array(this.N), S: new Uint8Array(this.S), W: new Float32Array(this.W), A: new Uint8Array(this.A), B: new Uint8Array(this.B), T: new Float32Array(this.T), O: new Float32Array(this.O), I: this.I }; }
}
/* pierwszy punkt powierzchni na promieniu */
function traf(f, x, y, z, dx, dy, dz, max) { let t = 0, k = .003; while (t < max && f(x + dx * t, y + dy * t, z + dz * t) > 0) t += k; let a = t - k, b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (f(x + dx * m, y + dy * m, z + dz * m) > 0) a = m; else b = m; } return [x + dx * a, y + dy * a, z + dz * a]; }
function normalna(f, x, y, z) { const e = .0012, a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }

/* ---------- głowa i twarz; układ: początek na wysokości oczu ---------- */
const TWARZE = {
  m: [{ zu: 0, no: 0, br: 0, po: 0 }, { zu: .006, no: .004, br: .003, po: -.003 }, { zu: -.006, no: -.002, br: -.002, po: .003 }, { zu: .003, no: .007, br: .004, po: .004 }],
  k: [{ zu: -.01, no: -.004, br: -.006, po: .002 }, { zu: -.013, no: -.0055, br: -.007, po: -.002 }, { zu: -.007, no: -.002, br: -.006, po: .004 }, { zu: -.011, no: -.004, br: -.007, po: 0 }]
};
const pam = new Map(), pamiec = (k, f) => { if (!pam.has(k)) pam.set(k, f()); return pam.get(k); };
function brylaGlowy(pl, nr) {
  return pamiec('g' + pl + nr, () => {
    const t = TWARZE[pl][nr], K = pl === 'k', S = SYLW[pl], zu = t.zu, n = t.no, sk = 1 / S.gl, dol = (S.bY - S.gY) * sk, kr = S.kark * sk;
    const zuch = kapsula([.006, -.066, .046 + zu * .7], [.060, -.098 + t.po * .4, .013 + zu * .3], .022, .0165), brod = [.0705 + t.po * .3, -.1 + t.po * .5], brew = kapsula([.0775 + t.br * .6, .0165, 0], [.0725 + t.br * .5, .0185, .034], .0135, .0125), kosc = [.05, -.024, .0445 + zu * .25];
    const gn = kapsula([.0865, .003, 0], [.1045 + n * .7, -.0345, 0], .0068, .0092 + n * .25), sz = [.0955 + n * .4, -.0405, .0098 + n * .2], war1 = kapsula([.0925, -.0625, 0], [.0835, -.0655, .0205], K ? .0056 : .0048, .003), war2 = kapsula([.0905, -.0735, 0], [.0825, -.0695, .0185], K ? .0066 : .0058, .0032), szy = kapsula([-.026, -.062, 0], [-.022, dol - .015, 0], kr, kr * 1.1), mos = kapsula([-.045, -.07, .02], [-.05, dol + .0, .028], kr * .62, kr * .72), grd = kapsula([.0855, .0125, .0205], [.0745, .0095, .0445], .0032, .0026), wor = kapsula([.0835, -.0095, .021], [.0755, -.0095, .041], .0034, .003);
    const czaszka = (x, y, z) => { const a = Math.abs(z); let d = elips(x + .014, y - .032, z, .1, .0865, .0775); d = zlacz(d, elips(x - .021, y + .036, z, .0695, .084, .0605 + zu * .3), .03); d = zlacz(d, dKaps(zuch, x, y, a), .03); return d; };
    const f = (x, y, z) => {
      const a = Math.abs(z); let d = czaszka(x, y, z); if (x > .02 && y > -.15) {
        d = zlacz(d, Math.hypot(x - brod[0], y - brod[1], z) - .0185, .026); d = zlacz(d, dKaps(brew, x, y, a), .016); d = zlacz(d, elips(x - kosc[0], y - kosc[1], a - kosc[2], .027, .02, .02), .024);
        d = wytnij(d, Math.hypot(x - .1, y + .0005, (a - .0315) * .85) - .0165, .013); d = zlacz(d, Math.hypot(x - .0705, y, a - .0315) - .0142, .004); d = zlacz(d, dKaps(grd, x, y, a), .0045); d = zlacz(d, dKaps(wor, x, y, a), .006);
        d = zlacz(d, elips(x - .0665, y + .064, z, .0245, .028, .033), .018); d = zlacz(d, dKaps(gn, x, y, z), .009); d = zlacz(d, Math.hypot(x - sz[0], y - sz[1], a - sz[2]) - .0076 - n * .2, .0065); d = wytnij(d, Math.hypot((x - .0955) * .8, y + .0535, z) - .0035, .006); d = zlacz(d, dKaps(war1, x, y, a), .0045); d = zlacz(d, dKaps(war2, x, y, a), .0045);
      }
      if (a > .05 && y > -.06 && y < .05) { const u = (x + .006) + (y + .006) * .22, v = y + .006, w = a - .0775 - zu * .2 + u * .32; let e = elips(u, v, w, .0185, .032, .0085); e = wytnij(e, elips(u - .003, v - .003, w - .0085, .0108, .021, .0075), .004); d = zlacz(d, e, .006); }
      d = zlacz(d, dKaps(szy, x, y, z), .024); d = zlacz(d, dKaps(mos, x, y, a), .03); if (y < dol + .07) d = zlacz(d, elips(x + .012, y - dol + .06, z, .078 * sk, .06, .125 * sk), .03); return d;
    };
    return { f, czaszka, dol };
  });
}
/* z układu głowy do układu ciała */
const naGlowe = S => { const g = S.gl, i = 1 / g; return { f: h => (x, y, z) => h(x * i, (y - S.gY) * i, z * i) * g, p: (x, y, z) => [x * g, S.gY + y * g, z * g], g }; };
function kawGlowa(pl, nr, lod, zarost, wiek) {
  const S = SYLW[pl], B = brylaGlowy(pl, nr), U = naGlowe(S), f = U.f(B.f), K = new Kawalek(), h = [.0064, .0118, .021][lod], g = U.g, i = 1 / g, q = pl === 'k';
  K.bryla(S, f, [-.13, S.bY - .05, -.13], [.125, S.gY + .13, .13], h, (X, Y, Z) => { const x = X * i, y = (Y - S.gY) * i, a = Math.abs(Z * i); let t = .28 * Math.exp(-(((x - .06) / .03) ** 2 + ((y + .032) / .02) ** 2 + ((a - .04) / .018) ** 2)) + .22 * Math.exp(-(((x - .108) / .012) ** 2 + ((y + .036) / .012) ** 2)) + (a > .078 ? .2 : 0); if (zarost) { const b = st01(-.03, -.055, y) * st01(-.135, -.1, y) * st01(-.012, .012, x); if (b > .02) return [G_.skora, G_.wlosy, b * .2 * zarost, 1]; } return [G_.skora, G_.rum, t, 1]; }, 'glowa', .022);
  if (lod === 2) return K.gotowe();
  /* oczy, brwi i usta przyklejone do skóry w dokładnych kształtach */
  const N = lod ? 10 : 20, kosc = 4, na = (y, z, e) => { const p = traf(B.f, .14, y, z, -1, 0, 0, .14), n = normalna(B.f, ...p); return [U.p(p[0] + n[0] * e, p[1] + n[1] * e, p[2] + n[2] * e), n]; }, pas = (gora, dol, kol, e, wier) => { const r = wier || 1, k0 = K.P.length / 3; for (let c = 0; c <= N; c++) { const t = c / N, a = gora(t), b = dol(t); for (let j = 0; j <= r; j++) { const m = j / r, [p, n] = na(lerp(a[0], b[0], m), lerp(a[1], b[1], m), e); K.punkt(p, n, ...kol(t, m), kosc); } } for (let c = 0; c < N; c++) for (let j = 0; j < r; j++) { const a = k0 + c * (r + 1) + j, b = a + r + 1; K.I.push(a, b, b + 1, a, b + 1, a + 1); K.I.push(a, b + 1, b, a, a + 1, b + 1); } };
  const wys = q ? 1.0 : .84, szo = q ? .0152 : .0146, gor = t => (Math.sin(Math.pow(t, .82) * Math.PI) * .0064 * wys + t * .0016), dl = t => (-Math.sin(Math.pow(t, 1.15) * Math.PI) * .0046 + t * .0016), zr = [.0008, -.0002];
  for (const s of [-1, 1]) {
    const z0 = .0315, Z = t => s * (z0 - szo + 2 * szo * t);
    /* białko, tęczówka i źrenica: siatka w kształcie migdała */
    const kr = lod ? 8 : 22, wi = lod ? 3 : 7, k0 = K.P.length / 3; for (let c = 0; c <= kr; c++) { const t = c / kr; for (let j = 0; j <= wi; j++) { const y = lerp(gor(t), dl(t), j / wi), z = Z(t), r = Math.hypot(y - zr[0], z - s * z0), [p, n] = na(y, z, .0006), b = Math.hypot(y - zr[0] - .0018, z - s * z0 - .0016); const cien = .72 + .28 * st01(0, .5, j / wi); if (b < .0011 && !lod) K.punkt(p, n, G_.bialko, G_.bialko, 0, 1.5, kosc); else if (r < .0024) K.punkt(p, n, G_.czern, G_.czern, 0, 1, kosc); else if (r < .0062) K.punkt(p, n, G_.oko, G_.czern, st01(.0046, .0062, r) * .7, cien, kosc); else K.punkt(p, n, G_.bialko, G_.rum, Math.abs(t - .5) > .42 ? .5 : 0, cien, kosc); } } for (let c = 0; c < kr; c++) for (let j = 0; j < wi; j++) { const a = k0 + c * (wi + 1) + j, b = a + wi + 1; K.I.push(a, b, b + 1, a, b + 1, a + 1); K.I.push(a, b + 1, b, a, a + 1, b + 1); }
    const rz = q ? .0025 : .0015; pas(t => [gor(t) + rz * (.35 + .65 * Math.sin(t * Math.PI)) + (q ? t * .0012 : 0), Z(t)], t => [gor(t) - .0004, Z(t)], () => [G_.czern, G_.brwi, .35, 1], .0010); pas(t => [dl(t) + .0002, Z(t)], t => [dl(t) - .0008, Z(t)], () => [G_.rum, G_.czern, .35, 1], .0008);
    const by = q ? .0205 : .0185, bh = q ? .0024 : .0038; pas(t => [by + Math.sin(t * 2.2) * .0052 + bh * (1 - t * .62), s * (.0125 + .0355 * t)], t => [by + Math.sin(t * 2.2) * .0052 - bh * (1 - t * .75), s * (.0125 + .0355 * t)], (t, m) => [G_.brwi, G_.skora, .12 + .5 * Math.max(t * t * .5, Math.abs(m - .5) * .8), 1], .0009, 2);
    { const c = [.0985 + TWARZE[pl][nr].no * .4, -.06, s * .0062], k1 = K.P.length / 3, w = lod ? 5 : 9, P = (dx, dz) => { const p = traf(B.f, c[0] + dx, c[1] + .0085, c[2] + dz, 0, 1, 0, .03), n = normalna(B.f, ...p); return [U.p(p[0] + n[0] * .0004, p[1] + n[1] * .0004, p[2] + n[2] * .0004), n]; }; K.punkt(...P(0, 0), G_.czern, G_.rum, .25, 1, kosc); for (let e = 0; e < w; e++) { const a = e / w * TAU; K.punkt(...P(Math.cos(a) * .0036, Math.sin(a) * .0022), G_.skoraC, G_.czern, .45, 1, kosc); } for (let e = 0; e < w; e++) { K.I.push(k1, k1 + 1 + e, k1 + 1 + (e + 1) % w, k1, k1 + 1 + (e + 1) % w, k1 + 1 + e); } }
  }
  const sz = q ? .0225 : .0245, ys = -.0672, uZ = t => -sz + 2 * sz * t, luk = t => Math.sin(t * Math.PI), kac = t => (Math.abs(t - .5) * 2) ** 2 * (nr % 2 ? .0012 : .0004), ust = q ? 0 : .5, gr1 = q ? .0068 : .0052, gr2 = q ? .0082 : .0066;
  pas(t => [ys + kac(t) + gr1 * Math.pow(luk(t), .62) - .0013 * Math.exp(-(((t - .5) / .06) ** 2)), uZ(t)], t => [ys + kac(t), uZ(t)], (t, m) => [G_.usta, G_.skora, ust + (1 - m) * .25, .93], .0005, 2); pas(t => [ys + kac(t), uZ(t)], t => [ys + kac(t) - gr2 * Math.pow(luk(t), .8), uZ(t)], (t, m) => [G_.usta, G_.skora, ust + m * .3, 1.04], .0005, 2); pas(t => [ys + kac(t) + .0007 * luk(t), uZ(t) * 1.04], t => [ys + kac(t) - .0007 * luk(t), uZ(t) * 1.04], () => [G_.usta, G_.czern, .62, 1], .0009);
  return K.gotowe();
}
/* ---------- włosy, zarost i nakrycia głowy ---------- */
const LINIA = { krotkie: [[-.1, -.078], [-.055, -.068], [-.03, -.028], [-.018, -.016], [-.002, -.03], [.012, -.026], [.022, .012], [.034, .038], [.056, .056], [.075, .062]], damskie: [[-.1, -.09], [-.05, -.08], [-.025, -.05], [0, -.04], [.012, -.02], [.024, .012], [.04, .042], [.056, .054], [.078, .062]] };
const WLOSY_ = {
  krotkie: { l: 'krotkie', g: .010 }, jez: { l: 'krotkie', g: .0055 }, grzywa: { l: 'krotkie', g: .011, x: 'gora' }, przedzialek: { l: 'krotkie', g: .012, x: 'bok' }, lysina: { l: 'krotkie', g: .008, x: 'lys' }, krecone: { l: 'krotkie', g: .02, x: 'lok' },
  dlugie: { l: 'damskie', g: .012, x: 'dlugie', cz: 1 }, bob: { l: 'damskie', g: .014, x: 'bob' }, kucyk: { l: 'damskie', g: .0085, x: 'kucyk', cz: 2 }, kok: { l: 'damskie', g: .0085, x: 'kok', cz: 2 }, afro: { l: 'damskie', g: .045, x: 'lok' }, dziewcz: { l: 'damskie', g: .009, x: 'warkocze' }
};
function brylaWlosow(pl, nr, styl) {
  const W = WLOSY_[styl], c = brylaGlowy(pl, nr).czaszka, L = LINIA[W.l], x_ = W.x, K = (a, b, r, q) => kapsula(a, b, r, q);
  const dod = x_ === 'gora' ? (x, y, z) => elips(x - .034, y - .101, z + .008, .056, .024, .054) : x_ === 'bok' ? (x, y, z) => elips(x - .03, y - .098 - z * .22, z - .012, .06, .022, .06) : x_ === 'kok' ? (x, y, z) => Math.hypot(x + .098, y - .076, z) - .037 : null;
  const kap = x_ === 'dlugie' ? [K([-.055, .02, 0], [-.082, -.13, 0], .07, .05), K([-.08, -.13, .02], [-.098, -.225, .03], .046, .024), K([.012, .05, .058], [.004, -.06, .0715], .02, .019), K([.004, -.06, .0715], [-.006, -.15, .078], .019, .021), K([-.006, -.15, .078], [-.02, -.235, .088], .021, .011), K([-.05, -.02, .05], [-.06, -.15, .062], .035, .034)] : x_ === 'bob' ? [K([-.05, .02, 0], [-.068, -.082, 0], .072, .056), K([.012, .05, .058], [.008, -.05, .071], .02, .02), K([.008, -.05, .071], [.004, -.088, .064], .02, .02), K([-.045, .0, .05], [-.045, -.085, .055], .035, .03)] : x_ === 'kucyk' ? [K([-.1, .058, 0], [-.142, .03, 0], .017, .025), K([-.142, .03, 0], [-.152, -.06, 0], .025, .024), K([-.152, -.06, 0], [-.138, -.15, 0], .024, .008)] : x_ === 'warkocze' ? [K([-.05, -.03, .075], [-.045, -.11, .092], .017, .018), K([-.045, -.11, .092], [-.03, -.2, .088], .017, .009)] : [];
  return (x, y, z) => {
    const a = Math.abs(z), fi = Math.atan2(z, x + .02), gl = Math.max(0, y - .06) * 14; let m = y - lam(L, x) - (W.cz ? .012 * st01(.035, .06, x) - (W.cz === 1 ? .02 * st01(.02, .05, a) * st01(.02, .05, x) : 0) : 0); if (x_ === 'lys') m = Math.min(m, .05 - y + Math.max(0, -.06 - x) * .6); let g = W.g; if (x_ === 'lok') g *= 1 - .45 * st01(0, -.06, y) * (styl === 'afro' ? 0 : 1);
    const pas = Math.sin(fi * 34 + Math.sin(y * 70) * 1.4 + x * 30) * (1 - Math.min(1, gl)) + (W.cz === 1 ? Math.sin(x * 330 + a * 60) : Math.sin(z * 380 + Math.sin(x * 60) * 1.3)) * Math.min(1, gl), zi = x_ === 'lok' ? (Math.sin(x * 260 + y * 70) + Math.sin(y * 250 + z * 90) + Math.sin(z * 270 + x * 60)) * .0021 * st01(.0, .02, m) : pas * .0009 * st01(.004, .035, m) - (W.cz === 1 && y > .05 && x > -.05 ? .0035 * Math.exp(-(((z - .012) / .0045) ** 2)) : 0); let d = c(x, y, z) - (g * (1 - (W.l === 'damskie' && x_ !== 'lok' ? .45 : .25) * st01(.02, .07, x) * st01(.095, .06, y)) + .0045) * st01(-.004, x_ === 'lok' ? .03 : W.l === 'damskie' ? .04 : .027, m) + .0045; if (dod) d = zlacz(d, dod(x, y, z), .02); if (kap.length) { let e = 9; for (const q of kap) e = zlacz(e, dKaps(q, x, y, a), .03); d = zlacz(d, e, .014); if (x > 0 && y < 0) d += .014 * st01(0, .025, x) * st01(0, -.03, y) * st01(.06, .045, a);  } return d - zi;
  };
}
function kawWlosy(pl, nr, styl, lod) { const S = SYLW[pl], U = naGlowe(S), F = brylaWlosow(pl, nr, styl), f = U.f(F), dl = /dlugie|warkocze|kucyk/.test(styl); return new Kawalek().bryla(S, f, [-.2, S.gY - (dl ? .27 : .135), -.15], [.115, S.gY + .155, .15], [.0082, .0145, .024][lod], (x, y, z, X, Y, Z) => [G_.wlosy, G_.wlosy, 0, .74 + .34 * Math.max(0, Y) + .17 * Math.sin(Math.atan2(z, x + .02) * 34 + Math.sin(y * 70) * 1.4 + x * 30)], 'wlosy', .02).gotowe(); }
function kawBroda(pl, nr, lod) { const S = SYLW[pl], U = naGlowe(S), B = brylaGlowy(pl, nr), F = (x, y, z) => { const a = Math.abs(z), m = Math.min(st01(-.026, -.05, y - (x < .045 ? .02 : 0)), st01(-.01, .012, x), st01(-.135, -.112, y), 1 - Math.exp(-(((y + .068) / .0095) ** 2 + (a / .024) ** 4)) * st01(.07, .078, x)); return B.f(x, y, z) - .0085 * m + .003 - Math.sin(y * 300 + a * 260) * .0004; }; return new Kawalek().bryla(S, U.f(F), [-.03, S.gY - .15, -.09], [.125, S.gY + .01, .09], [.0055, .0105, .021][lod], () => [G_.wlosy, G_.wlosy, 0, 1], 'glowa', .02).gotowe(); }
function kawCzapka(pl, nr, typ, lod) {
  const S = SYLW[pl], U = naGlowe(S), c = brylaGlowy(pl, nr).czaszka; let F, box = [[-.14, S.gY - .0, -.12], [.2, S.gY + .17, .12]];
  if (typ === 'zimowa') F = (x, y, z) => { const fi = Math.atan2(z, x + .01), zw = y < .064 ? .0215 : .0165, e = c(x, y - Math.max(0, y - .08) * .22, z) - zw - Math.sin(fi * 46) * .0011; return Math.min(Math.max(e, .022 - y - x * .1), Math.hypot(x + .02, y - .15, z) - .024 - (Math.sin(x * 420) + Math.sin(y * 420) + Math.sin(z * 420)) * .0011); };
  else if (typ === 'kask') F = (x, y, z) => { const e = c(x, y, z) - .024 - (x < 0 ? -x * .06 : 0), fi = Math.abs(z), row = Math.min(Math.abs(fi - .022), Math.abs(fi - .058)); return Math.max(e, .036 - y + (x < -.03 ? (x + .03) * .5 : 0), y > .055 && x > -.09 && x < .075 ? .0085 - row : -9); };
  else F = (x, y, z) => { const e = Math.max(c(x, y, z) - .0125, .034 - y - x * .05), d = Math.max(elips(x - .088, y - .043 + (x - .09) * .28 + z * z * 3.2, z, .072, .0062, .068), .05 - x); return Math.min(e, d, Math.max(Math.hypot(x + .012, y - .131, z) - .008, -9)); };
  return new Kawalek().bryla(S, U.f(F), ...box, [.0068, .012, .022][lod], (x, y, z) => [G_.akc, typ === 'kask' ? G_.czern : G_.akc, typ === 'kask' && Math.abs(Math.abs(z) - .04 * U.g) < .018 && y > S.gY + .06 ? .75 : 0, typ === 'zimowa' && y < S.gY + .064 ? .85 : 1], 'wlosy', .02).gotowe();
}
function kawOkulary(pl, nr, ciemne, lod) {
  const S = SYLW[pl], U = naGlowe(S), K = new Kawalek(), x0 = .0965; for (const s of [-1, 1]) { const pk = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, c = Math.cos(a), q = Math.sin(a); pk.push(U.p(x0 - Math.abs(.0325 + c * .02) * .16, -.001 + q * .0165 * (1 + .08 * c * s), s * .0325 + c * .0205)); } K.rurka(pk, .0013, G_.czern, S, 'wlosy', 4); K.rurka([U.p(x0 - .009, .006, s * .053), U.p(.06, .008, s * .073), U.p(-.004, .004, s * .083)], .0012, G_.czern, S, 'wlosy', 4); if (ciemne) { const k = K.P.length / 3; K.punkt(U.p(x0 - .003, -.001, s * .0325), [1, 0, 0], G_.czern, G_.czern, 0, 1, 4); for (let i = 0; i < 14; i++) K.punkt(pk[i], [.95, .2, s * .2], G_.czern, G_.metal, .12, 1, 4); for (let i = 0; i < 14; i++) K.I.push(k, k + 1 + i, k + 1 + (i + 1) % 14, k, k + 1 + (i + 1) % 14, k + 1 + i); } }
  K.rurka([U.p(x0 - .002, .003, -.0125), U.p(x0 + .001, .0055, 0), U.p(x0 - .002, .003, .0125)], .0012, G_.czern, S, 'wlosy', 4); return K.gotowe();
}

/* ---------- tułów i ubrania ---------- */
function tulow(S, x, y, z, gr) { const T = S.tul; let i = 1; while (i < T.length - 1 && T[i][0] < y) i++; const a = T[i - 1], b = T[i]; let t = (y - a[0]) / (b[0] - a[0]); t = t < 0 ? 0 : t > 1 ? 1 : t; t = t * t * (3 - 2 * t) * .5 + t * .5; const c = a[1] + (b[1] - a[1]) * t, d = a[2] + (b[2] - a[2]) * t + gr, w = a[3] + (b[3] - a[3]) * t + gr, u = (x - c) / d, v = z / w, u2 = u * u, v2 = v * v, r = .55 * Math.sqrt(u2 + v2) + .45 * Math.sqrt(Math.sqrt(u2 * u2 + v2 * v2)); const e = (r - 1) * Math.min(d, w), k = y - T[T.length - 1][0]; return k > -.02 ? -zlacz(-e, -k, .03) : e; }
const fald = (x, y, z) => Math.sin(y * 62 + Math.sin(z * 24 + y * 9) * 2 + x * 18) * .5 + Math.sin(y * 37 - x * 40 + Math.sin(x * 30 + z * 15) * 1.7) * .5;
/* góra: kurtka, bluza, koszulka, płaszcz… */
const GORY = {
  puch: { gr: .024, rk: .021, hem: .86, rek: 1, kol: 'stojka', pik: .0065, zam: 1 }, wiatr: { gr: .015, rk: .013, hem: .87, rek: 1, kol: 'stojka', fal: .0036, zam: 1 }, bluza: { gr: .016, rk: .014, hem: .88, rek: 1, kol: 'kaptur', fal: .0042, kang: 1 }, sweter: { gr: .011, rk: .009, hem: .89, rek: 1, kol: 'okragly', fal: .0034 },
  tshirt: { gr: .009, rk: .013, hem: .87, rek: .36, kol: 'plaski', fal: .003 }, marynarka: { gr: .014, rk: .011, hem: .81, rek: 1, kol: 'klapy', v: [1.13, .062], fal: .0022, guz: 1 }, plaszcz: { gr: .02, rk: .015, hem: .56, rek: 1, kol: 'klapy', v: [1.24, .055], fal: .003, dl: 1, guz: 1 }, koszula: { gr: .008, rk: .009, hem: .86, rek: 1, kol: 'koszula', fal: .0036, guz: 1 }
};
function brylaGory(pl, typ) {
  return pamiec('t' + pl + typ, () => {
    const S = SYLW[pl], o = GORY[typ], g = o.gr, rk = o.rk, c = -S.d[1], s = S.d[2], P = t => [-.008, S.bY - c * t, S.bZ + s * t], dlR = S.ram + S.prz, bark = kapsula([-.016, S.bY + .046, .03], [-.008, S.bY - .013, S.bZ - .012], .032 + g * .6, S.ra[0] - .006 + rk), r1 = kapsula(P(.02), P(S.ram), S.ra[0] - .003 + rk, S.ra[1] + rk), r2 = kapsula(P(S.ram), P(dlR), S.ra[1] + rk, S.pr[1] + rk + (o.pik ? .004 : 0)), kon = o.rek === 1 ? dlR - .006 : dlR * o.rek, kY = S.bY + .052, kR = S.kark + .006, rS = o.kol === 'plaski' ? [.052, .5] : o.kol === 'okragly' ? [.058, .38] : [.05, .4], szyja = x => S.bY + rS[0] - (x + .015) * rS[1], biust = pl === 'k' ? [.066, S.bY - .152, .062] : null, hem = o.hem * (pl === 'k' ? .99 : 1);
    const rozs = o.dl ? y => Math.max(0, .92 - y) * .11 : () => 0;
    const nogi = brylaNog(pl, 'baza'), cialo = (x, y, z, br) => {
      const a = Math.abs(z), yy = o.dl ? Math.max(y, .86) : y; let d = tulow(S, x, yy, z, g + rozs(y) + .009 * st01(1.03, .93, y) + (o.kang ? .01 * st01(.98, .9, y) : 0)); if (y < S.hY + .14) d = zlacz(d, nogi(x, yy, z) - g * .55 - .004 + .05 * st01(S.hY - .06, S.hY + .13, y), .06); if (biust) d = zlacz(d, elips(x - biust[0], y - biust[1], a - biust[2], .05 + g, .058 + g, .056 + g), .045); d = zlacz(d, dKaps(bark, x, y, a), .05);
      const t = (S.bY - y) * c + (a - S.bZ) * s; if (!br && a > S.bZ - .09) { let e = zlacz(dKaps(r1, x, y, a), dKaps(r2, x, y, a), .012); if (t > S.ram - .09 && t < S.ram + .09 && o.fal) e -= Math.sin(t * 130 + x * 40) * o.fal * .7 * (1 - Math.abs(t - S.ram) / .09); e = -zlacz(-e, kon - t, .014); if (o.kol === 'kaptur' || typ === 'wiatr' || typ === 'sweter') e = zlacz(e, Math.max(dKaps(r2, x, y, a) - .003, Math.abs(t - kon + .022) - .02), .003); d = zlacz(d, e, .038); }
      if (o.fal) d -= fald(x, y, a * .9 + z * .1) * o.fal * (.35 + .65 * Math.max(st01(1.16, 1.02, y), st01(.06, .0, Math.abs(t - .03)))); if (o.pik) d -= o.pik * (Math.sqrt(Math.abs(Math.sin((a > S.bZ + .02 ? t + .02 : y) * Math.PI / .078))) - .5); return d;
    };
    const f = (x, y, z) => {
      const a = Math.abs(z); let d = cialo(x, y, z); d = -zlacz(-d, y - hem, .016); if (o.v) { const w = o.v[1] * st01(o.v[0] - .02, S.bY - .02, y) + (o.dl && y < .9 ? 0 : 0); d = Math.max(d, x > 0 && y > o.v[0] - .02 ? w - a : -9); if (y > S.bY + .045) d = Math.max(d, y - S.bY - .062); }
      const R = Math.hypot(x + .018, z), k = o.kol; if (y > S.bY - .12) {
        if (k === 'stojka') d = -zlacz(-d, S.bY + .058 - y, .006);
        else if (k === 'kaptur') { const u = x + .05, h = y - (S.bY + .035) + x * .42; d = zlacz(d, Math.hypot(Math.hypot(u * .92, z) - .078, h * .8) - .021 - .017 * st01(.03, -.09, x), .016); }
        else d = -zlacz(-d, (szyja(x) - y) * .85, .006);
      }
      if (o.kang && x > 0) d = zlacz(d, Math.max(cialo(x, y, z) - .009, a - .115 + Math.max(0, y - 1.0) * .8, y - 1.08, .945 - y), .004); return d;
    }; return { f, cialo, bez: (x, y, z) => cialo(x, y, z, 1), S, o, kon, hem, szyja, rS };
  });
}
function kawGora(pl, typ, lod) {
  const B = brylaGory(pl, typ), { S, o, f } = B, K = new Kawalek(), Z = S.bZ + S.d[2] * (S.ram + S.prz) + .06; K.bryla(S, f, [-.23, B.hem - .03, -Z], [.23, S.bY + .13, Z], [.0165, .03, .037][lod], (x, y, z, X, Y) => { const a = Math.abs(z); return [G_.gora, G_.czern, o.zam && x > 0 && a < .008 ? .3 : 0, Y < -.85 && y < B.hem + .02 ? .45 : 1]; }, 'dlugie', .05);
  if (lod === 2) return K.gotowe(); const na = (y, z, e) => { const p = traf(f, .34, y, z, -1, 0, 0, .34); return [p[0] + e, y, z, 1, 0, 0]; };
  if (o.zam) { const pk = []; for (let y = B.hem + .012; y < S.bY + .075; y += lod ? .06 : .03) pk.push(na(y, 0, .001)); K.rurka(pk, .0042, G_.metal, S, 'cialo', 4, .5); }
  if (o.guz) for (let y = o.v ? o.v[0] - .04 : S.bY - .02; y > B.hem + (o.dl ? .3 : .06); y -= o.v ? .1 : .085) { const p = na(y, .0, .0015); K.rurka([[p[0] - .002, y - .0001, 0], [p[0] + .0025, y, 0]], .0075, G_.metal, S, 'cialo', 6); K.rurka([[p[0] + .0025, y, 0], [p[0] + .0027, y, 0]], t => .0075 * (1 - t), G_.metal, S, 'cialo', 6); }
  if (o.kol === 'klapy') { const N = lod ? 8 : 26, v = o.v, w = y => v[1] * st01(v[0] - .02, S.bY - .02, y), yG = S.bY + .012; for (const s of [-1, 1]) K.plat(N, 3, (u, t) => { const y = lerp(v[0] - .015, yG, u), wc = 1 - .45 * Math.exp(-(((u - .77) / .03) ** 2)), sz = (.052 * Math.pow(u, .8) * (1 - .3 * st01(.8, 1, u)) + .002) * wc, a = Math.max(.001, w(y) - .012) + t * (sz + .008), p = traf(f, .34, y, s * a, -1, 0, 0, .34); return [p[0] + .0065 + .004 * Math.sin(t * Math.PI * .8), y, s * a]; }, G_.gora, S, 'tors', 1.12); K.kolnierz(S, S.kark + .017, S.bY + .068, .046, .75, .02, .012, G_.gora, lod, 1.12); }
  if (o.kol === 'plaski' || o.kol === 'okragly') { const pk = [], n = lod ? 14 : 28, m = B.rS[1]; for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), l = Math.hypot(1, c * m), p = traf(B.bez, -.015 + c * .24, B.szyja(-.015 + c * .24), q * .24, -c / l, c * m / l, -q / l, .3); pk.push([p[0], p[1], p[2], c, .5, q]); } K.rurka(pk, o.kol === 'plaski' ? .0085 : .0125, G_.gora, S, 'tors', 6, .4); }
  if (o.kol === 'stojka') for (const w of [0, 1]) K.plat(lod ? 16 : 34, w ? 5 : 1, (u, t) => { const f = .05 + u * (TAU - .1), g = o.pik ? .012 : .005, q = S.kark + .016 + (w ? .004 + g * Math.sin(Math.min(1, t * 1.25) * Math.PI) + .02 * t * t : 0); return [-.018 + Math.cos(f) * (q + .006), S.bY + .104 - Math.cos(f) * .018 - t * (w ? .082 : .05), Math.sin(f) * q]; }, G_.gora, S, 'tors', w ? 1 : .7);
  if (o.kol === 'koszula') K.kolnierz(S, S.kark + .005, S.bY + .076, .042, .13, .034, .026, G_.gora, lod, 1.08);
  if (o.kang) for (const s of [-1, 1]) { const pk = []; for (let i = 0; i <= 5; i++) pk.push(na(S.bY - .03 - i * .032, s * (.03 + i * .002), .002)); K.rurka(pk, .0028, G_.akc, S, 'cialo', 5); }
  if (o.zam) for (const s of [-1, 1]) K.rurka([na(1.06, s * .1, .001), na(.98, s * .125, .001)], .003, G_.czern, S, 'cialo', 4, .5);
  return K.gotowe();
}
/* koszula i krawat pod marynarką albo golf pod płaszczem */
function kawSpod(pl, typ, krawat, lod) {
  const S = SYLW[pl], o = GORY[typ], kR = S.kark + .004, dol = o.v[0] - .05, f = (x, y, z) => { const R = Math.hypot(x + .018, z), h = y - (S.bY + .046) + (x + .018) * .28; let d = Math.max(tulow(S, x, y, z, o.gr - .011), dol - y, y - S.bY - .03, Math.abs(z) - .078); if (pl === 'k') d = zlacz(d, Math.max(elips(x - .066, y - S.bY + .152, Math.abs(z) - .062, .05, .058, .056), dol - y), .045); return R > 0 ? d : h; }, K = new Kawalek(); K.bryla(S, f, [-.13, dol - .02, -.17], [.15, S.bY + .1, .17], [.0125, .024, .04][lod], () => [G_.spod, G_.spod, 0, 1], 'cialo', .02); if (lod < 2) K.kolnierz(S, S.kark + .006, S.bY + .068, pl === 'k' && typ === 'plaszcz' ? .05 : .036, pl === 'k' && typ === 'plaszcz' ? .0 : .16, .009, .024, G_.spod, lod, 1.05);
  if (krawat && lod < 2) { const pk = [], n = 9; for (let i = 0; i <= n; i++) { const y = lerp(S.bY + .033, dol + .03, i / n), p = traf(f, .3, y, 0, -1, 0, 0, .3); pk.push([p[0] + .005, y, 0, 1, 0, 0]); } K.rurka(pk, t => t < .06 ? .016 : t < .14 ? .0115 : .013 + t * .017, G_.akc, S, 'cialo', 6, .28); } return K.gotowe();
}
/* dół: spodnie, legginsy, szorty, spódnica */
const DOLY = { baza: { gr: .012, dn: 0, h: -1 }, spodnie: { gr: .013, dn: .021, h: .045, fal: .0042 }, dzinsy: { gr: .009, dn: .012, h: .055, fal: .0036 }, waskie: { gr: .004, dn: .005, h: .075, fal: .0022 }, szorty: { gr: .014, dn: .03, h: .53, fal: .0036 }, spodnica: { sp: 1, h: .5 }, dluga: { sp: 1, h: .3 } };
function brylaNog(pl, typ) {
  const S = SYLW[pl], o = DOLY[typ] || { gr: 0, dn: 0, h: .06, skora: 1 }, g = o.gr, kos = [-.02, S.sY, S.sZ], kol = [.008, S.kY, S.kZ], u = kapsula([0, S.hY - .03, S.hZ - .004], kol, S.ud[0] + g, S.ud[1] + g), l = kapsula(kol, kos, S.ud[1] - .004 + g + o.dn * .15, S.lyd[1] + g + o.dn), ly = [-.022, S.kY - .115, S.kZ + .002], po = [-.062, S.hY - .035, .062], hY = S.hY;
  return (x, y, z) => { const a = Math.abs(z); let d = zlacz(dKaps(u, x, y, a), dKaps(l, x, y, a), .02); d = zlacz(d, elips(x - ly[0], y - ly[1], a - ly[2], .046 + g, .1, .045 + g), .03); if (!o.skora) { d = zlacz(d, Math.max(tulow(S, x, y, z, g * .45), .86 - y, y - hY - .1), .05); d = zlacz(d, elips(x - po[0], y - po[1], a - po[2], .07 + g, .08, .068 + g), .05); } if (o.fal) d -= fald(x * 1.3, y * 1.15, a) * o.fal * (.25 + .75 * Math.max(st01(.12, .0, Math.abs(y - S.kY)), st01(.26, .1, y), st01(.1, 0, Math.abs(y - hY + .06)))); return Math.max(-zlacz(-d, y - o.h, o.skora ? .001 : .012), o.skora ? y - .72 : -9); };
}
function kawDol(pl, typ, lod) {
  const S = SYLW[pl], o = DOLY[typ], K = new Kawalek(); if (!o.sp) return K.bryla(S, brylaNog(pl, typ), [-.18, o.h - .03, -.24], [.17, S.hY + .16, .24], [.018, .032, .041][lod], (x, y, z, X, Y) => [G_.dol, G_.dol, 0, Y < -.85 && y < o.h + .02 ? .4 : 1], 'cialo', .05).gotowe();
  const f = (x, y, z) => { const t = Math.max(0, S.hY - .02 - y), fi = Math.atan2(z, x), r = t * (o.h < .4 ? .2 : .26); return Math.max(tulow(S, x, Math.max(y, .88), z, .006 + r) + Math.sin(fi * 11) * .055 * t, o.h - y + .004, y - S.hY - .13); }; return K.bryla(S, f, [-.32, o.h - .03, -.36], [.32, S.hY + .16, .36], [.0165, .029, .042][lod], (x, y, z, X, Y) => [G_.dol, G_.dol, 0, Y < -.8 ? .3 : 1], 'dlugie', .05).gotowe();
}
const kawNogi = (pl, lod) => { const S = SYLW[pl]; return new Kawalek().bryla(S, brylaNog(pl, 'nogi'), [-.13, .03, -.2], [.12, S.hY - .06, .2], [.0145, .026, .034][lod], () => [G_.rajst, G_.rajst, 0, 1], 'cialo', .05).gotowe(); };
/* gołe ręce pod krótkim rękawem */
function kawRece(pl, lod) { const S = SYLW[pl], c = -S.d[1], s = S.d[2], P = t => [-.008, S.bY - c * t, S.bZ + s * t], a = kapsula(P(.06), P(S.ram), S.ra[0] * .93, S.ra[1] * .95), b = kapsula(P(S.ram), P(S.ram + S.prz), S.ra[1] * .95, S.pr[1]), m = P(S.ram + .06), f = (x, y, z) => { const q = Math.abs(z); return zlacz(zlacz(dKaps(a, x, y, q), dKaps(b, x, y, q), .012), Math.hypot(x - m[0] - .006, y - m[1], q - m[2]) - S.pr[0] * 1.02, .03); }, Z = P(S.ram + S.prz); return new Kawalek().bryla(S, f, [-.08, Z[1] - .05, -Z[2] - .05], [.08, S.bY, Z[2] + .05], [.0115, .02, .03][lod], () => [G_.skora, G_.skora, 0, 1], 'cialo', .05).gotowe(); }
/* dłonie: ta sama bryła, z której powstaje dłoń kierowcy */
const POZA_LUZ = { z: [[.22, .4, .24, .02], [.3, .48, .28, .0], [.36, .52, .3, -.01], [.42, .54, .3, -.03]], k: [.5, .35, -.7, .22, .3] };
function kawDlonie(pl, lod, rek) {
  const S = SYLW[pl], sk = pl === 'k' ? .82 : .93, B = brylaDloni(kosciDloni(POZA_LUZ)), m = siatkaBryly(B.f, [-.052, -.1, -.06], [.2, .045, .06], [.0066, .0112, .018][lod]), K = new Kawalek(), X = new THREE.Vector3(...S.d), Y = new THREE.Vector3(0, S.d[2], -S.d[1]), Q = new THREE.Vector3().crossVectors(X, Y), R = new THREE.Matrix4().makeRotationAxis(X, -.4), w = new Float32Array(KOSCI_L), v = new THREE.Vector3(); Y.applyMatrix4(R); Q.applyMatrix4(R); const J = S.J[10], gn = rek ? G_.akc : G_.skora;
  for (const s of [-1, 1]) { const k0 = K.P.length / 3, na = (a, i) => v.set(0, 0, 0).addScaledVector(X, a[i]).addScaledVector(Y, a[i + 1]).addScaledVector(Q, a[i + 2]); for (let i = 0; i < m.P.length; i += 3) { na(m.P, i); K.P.push(J[0] + v.x * sk, J[1] + v.y * sk, s * (J[2] + v.z * sk)); na(m.N, i); K.N.push(v.x, v.y, s * v.z); const e = .012, o = .55 + .45 * kl(B.f(m.P[i] + m.N[i] * e, m.P[i + 1] + m.N[i + 1] * e, m.P[i + 2] + m.N[i + 2] * e) / e, 0, 1); K.kolor(gn, G_.rum, rek ? 0 : m.P[i] > .13 ? .25 : 0, o); wagiCiala(S, 0, 0, s, 'dlon', w); K.wagi(w); } for (let i = 0; i < m.T.length; i += 3) K.I.push(k0 + m.T[i], k0 + m.T[i + (s > 0 ? 1 : 2)], k0 + m.T[i + (s > 0 ? 2 : 1)]); } return K.gotowe();
}
/* buty: podeszwa i cholewka */
function kawBut(pl, typ, lod) {
  const S = SYLW[pl], sk = pl === 'k' ? .9 : 1, z0 = S.sZ + .004, X = -.02, wys = typ === 'botek' ? .19 : typ === 'polbut' ? .072 : .092, q = [kapsula([-.032, .048, 0], [.02, .058, 0], .034, .035), kapsula([.02, .06, 0], [.1, .036, .003], .035, .034), kapsula([.095, .032, .012], [.15, .029, .004], .032, .027), kapsula([.09, .032, -.012], [.145, .029, -.006], .03, .026), kapsula([-.012, .06, 0], [-.012, wys + .03, 0], .036, typ === 'botek' ? .044 : .041)], sp = [kapsula([-.036, 0, 0], [.02, 0, .002], .036, .034), kapsula([.02, 0, .002], [.1, 0, .004], .034, .045), kapsula([.1, 0, .004], [.153, 0, .002], .045, .034)], K = new Kawalek(), gp = typ === 'polbut' ? .02 : .028, h = [.011, .0185, .028][lod];
  const lok = g => (x, y, z) => { const a = (Math.abs(z) - z0) * (z < 0 ? 1 : 1); return g((x - X - .0) / sk, y, a / sk) * sk; }, chol = lok((x, y, z) => { let d = 9; for (const e of q) d = zlacz(d, dKaps(e, x, y, z), .022); d = Math.max(d, .016 - y, y - wys); if (typ === 'sport' && x > .02 && x < .1) d -= Math.max(0, Math.sin(x * 390)) * .0022 * st01(.02, .012, Math.abs(z)) * st01(.04, .055, y); return d; }), pod = lok((x, y, z) => { let d = 9; for (const e of sp) d = zlacz(d, dKaps(e, x, 0, z), .02); const w = typ === 'sport' ? gp + (x < 0 ? .006 : 0) + st01(.13, .18, x) * .008 : gp; return Math.max(d + (y < .012 ? .004 : 0), Math.abs(y - w / 2) - w / 2, typ === 'polbut' || typ === 'botek' ? Math.min(.012 - y, Math.abs(x - .035) - .022) * -1 * 0 - 9 : -9); });
  const box = [[-.11, -.004, -.17], [.19 * sk + .01, wys + .02, .17]]; K.bryla(S, chol, ...box, h, (x, y, z, A, B) => [G_.but, G_.pod, typ === 'sport' && x > .0 && x < .09 && B > .55 && Math.abs(Math.abs(z) - z0) < .018 && Math.sin((x - X) / sk * 390) > .1 ? .8 : 0, B > .9 && y > wys - .012 ? .3 : 1], 'but', .03); return K.bryla(S, pod, ...box, h * 1.15, () => [G_.pod, G_.pod, 0, 1], 'but', .02).gotowe();
}
/* plecak, torebka, telefon, szalik */
function kawPlecak(pl, gora, lod) {
  const S = SYLW[pl], f = brylaGory(pl, gora).bez, K = new Kawalek(), t = traf(f, -.4, S.bY - .16, 0, 1, 0, 0, .4)[0], X = t - .058, Y = S.bY - .19, pud = (x, y, z, a, b, c, r) => { const u = Math.max(0, Math.abs(x) - a + r), v = Math.max(0, Math.abs(y) - b + r), w = Math.max(0, Math.abs(z) - c + r); return Math.hypot(u, v, w) - r; }, g = (x, y, z) => { let d = pud(x - X, y - Y, z, .066, .21, .135 - Math.max(0, y - Y - .08) * .22, .05); d = zlacz(d, pud(x - X + .062, y - Y + .075, z, .028, .095, .105, .024), .006); d += .003 * Math.exp(-(((y - Y - .07) / .004) ** 2)); return zlacz(d, Math.hypot(Math.hypot(x - X - .02, y - Y - .205) - .022, z * .5) - .006, .004); };
  K.bryla(S, g, [X - .11, Y - .23, -.16], [X + .09, Y + .25, .16], [.0135, .024, .036][lod], (x, y) => [G_.dod, G_.czern, Math.abs(y - Y - .07) < .006 ? .6 : 0, 1], 'tors', .03); if (lod < 2) for (const s of [-1, 1]) { const pk = [], c = [-.02, S.bY - .1], n = lod ? 9 : 16; for (let i = 0; i <= n; i++) { const a = 2.45 - i / n * 4.55, d = [Math.cos(a), Math.sin(a)], p = traf(f, c[0] + d[0] * .3, c[1] + d[1] * .3, s * (.1 + (Math.sin(a) < 0 ? -Math.sin(a) * .035 : 0)), -d[0], -d[1], 0, .3); pk.push([p[0] + d[0] * .005, p[1] + d[1] * .005, p[2], d[0], d[1], 0]); } K.rurka(pk, .017, G_.dod, S, 'tors', 6, .3); } return K.gotowe();
}
function kawTorba(pl, gora, lod) {
  const S = SYLW[pl], f = brylaGory(pl, gora).bez, K = new Kawalek(), Y = S.hY + .02, od = GORY[gora].kol === 'klapy' ? .015 : .006, z = traf(f, 0, Y + .05, .4, 0, 0, -1, .4)[2] + .042, g = (x, y, q) => { const u = Math.max(0, Math.abs(x) - .115 + .03 + (y - Y) * .12), v = Math.max(0, Math.abs(y - Y) - .08 + .03), w = Math.max(0, Math.abs(q - z) - .042 + .03); return Math.hypot(u, v, w) - .03 + (Math.abs(y - Y - .012 + x * x * 3) < .004 ? .003 : 0); }; K.bryla(S, g, [-.15, Y - .1, z - .06], [.15, Y + .1, z + .06], [.0115, .021, .034][lod], (x, y) => [G_.dod, G_.metal, Math.hypot(x, y - Y + .002) < .012 ? .9 : 0, 1], 'biodro', .03);
  if (lod < 2) { const n = lod ? 12 : 22; for (const s of [-1, 1]) { const pk = [], a = [s * .1, Y + .06, z], b = [s * .012, S.bY + .035, -S.kark - .05]; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), q = lerp(a[2], b[2], t), d = [s * .9, .12 * t, .32 * (1 - t)], l = Math.hypot(...d), e = d.map(v => v / l), p = traf(f, x + e[0] * .28, y + e[1] * .28, q + e[2] * .28, -e[0], -e[1], -e[2], .28); pk.push(t < .06 ? [x, y, q, ...e] : [p[0] + e[0] * od, p[1] + e[1] * od, p[2] + e[2] * od, ...e]); } K.rurka(pk, .009, G_.dod, S, 'tors', 5, .4); } } return K.gotowe();
}
function kawTelefon(pl) { const S = SYLW[pl], K = new Kawalek(), J = S.J[10], X = new THREE.Vector3(...S.d), Y = new THREE.Vector3(0, S.d[2], -S.d[1]), Q = new THREE.Vector3().crossVectors(X, Y), R = new THREE.Matrix4().makeRotationAxis(X, -.4); Y.applyMatrix4(R); Q.applyMatrix4(R); const c = new THREE.Vector3(...J).addScaledVector(X, .098).addScaledVector(Y, -.047).addScaledVector(Q, -.012), p = (a, b, d) => c.clone().addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Q, d); for (const [N, U, V, h, a, b, g] of [[Y, X, Q, .0045, .074, .037, 1], [X, Y, Q, .074, .0045, .037, 0], [Q, X, Y, .037, .074, .0045, 0]]) for (const s of [-1, 1]) { const k = K.P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = c.clone().addScaledVector(N, s * h).addScaledVector(U, u * a).addScaledVector(V, v * b); K.punkt(q.toArray(), N.clone().multiplyScalar(s).toArray(), g && s < 0 ? G_.bialko : G_.czern, G_.czern, g && s < 0 ? .35 : 0, 1, 10); } K.I.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); } return K.gotowe(); }
function kawSzalik(pl, lod) { const S = SYLW[pl], r = S.kark + .03, Y = S.bY + .062, f = (x, y, z) => { const R = Math.hypot(x + .016, z), h = y - Y + x * .35; let d = Math.hypot(R - r, (h + .012) * .72) - .024; d = zlacz(d, Math.hypot(R - r + .004, (h - .018) * .8) - .019, .006); d = zlacz(d, Math.max(elips(x - .115 + (Y - y) * -.1, y - Y + .13, z - .035, .016, .13, .036), -9), .02); return d - Math.sin(Math.atan2(z, x) * 26 + y * 160) * .0014; }; return new Kawalek().bryla(S, f, [-.15, Y - .28, -.15], [.18, Y + .07, .15], [.0095, .018, .03][lod], () => [G_.akc, G_.akc, 0, 1], 'cialo', .025).gotowe(); }

const kawalek = (n, lod, ...a) => pamiec('k|' + [n, lod, ...a].join('|'), () => ({ glowa: () => kawGlowa(a[0], a[1], lod, a[2]), wlosy: () => kawWlosy(a[0], a[1], a[2], lod), broda: () => kawBroda(a[0], a[1], lod), czapka: () => kawCzapka(a[0], a[1], a[2], lod), okulary: () => kawOkulary(a[0], a[1], a[2], lod), gora: () => kawGora(a[0], a[1], lod), spod: () => kawSpod(a[0], a[1], a[2], lod), dol: () => kawDol(a[0], a[1], lod), nogi: () => kawNogi(a[0], lod), rece: () => kawRece(a[0], lod), dlonie: () => kawDlonie(a[0], lod, a[1]), but: () => kawBut(a[0], a[1], lod), plecak: () => kawPlecak(a[0], a[1], lod), torba: () => kawTorba(a[0], a[1], lod), telefon: () => kawTelefon(a[0]), szalik: () => kawSzalik(a[0], lod) }[n])());

/* ---------- kto idzie: płeć, wiek, twarz, fryzura i strój dobrany do pogody ---------- */
const SKORA = [0xe9bd9f, 0xdfae8c, 0xf1cdb4, 0xd29a76, 0xe6b795, 0xb67c56, 0x7c4e34], WLOSY = [0x2a1b12, 0x4a2f1c, 0x15110f, 0x6f4a2a, 0x9a7142, 0xc39a5c, 0x7a3418], OCZY = [0x4a2f1a, 0x5b7d92, 0x55713f, 0x3a2414, 0x6f8fa8];
const STROJE_L = {
  m: { cieplo: [['tshirt', 'dzinsy', 'sport'], ['tshirt', 'szorty', 'sport'], ['koszula', 'spodnie', 'polbut'], ['bluza', 'dzinsy', 'sport'], ['wiatr', 'spodnie', 'sport'], ['marynarka', 'spodnie', 'polbut'], ['sweter', 'dzinsy', 'polbut']], zimno: [['puch', 'dzinsy', 'botek'], ['plaszcz', 'spodnie', 'polbut'], ['wiatr', 'dzinsy', 'sport'], ['puch', 'spodnie', 'sport']] },
  k: { cieplo: [['tshirt', 'waskie', 'sport'], ['tshirt', 'spodnica', 'sport'], ['koszula', 'dluga', 'polbut'], ['sweter', 'waskie', 'botek'], ['plaszcz', 'waskie', 'botek'], ['marynarka', 'waskie', 'polbut'], ['bluza', 'waskie', 'sport'], ['tshirt', 'szorty', 'sport']], zimno: [['puch', 'waskie', 'botek'], ['plaszcz', 'waskie', 'botek'], ['plaszcz', 'spodnica', 'botek'], ['puch', 'dzinsy', 'sport']] }
};
const KOL_GORY = { puch: [0x23303f, 0x7d2230, 0x2f4a3a, 0x1d1f22, 0xb9812f, 0x8f9aa3], wiatr: [0x2b5c78, 0x3e5a3c, 0xb8482f, 0x33383d, 0xcaa13a], bluza: [0x8a8f93, 0x2a3140, 0x6e2b34, 0x3f5b52, 0xc7bfae], sweter: [0xb9a98c, 0x51302f, 0x2e4152, 0x7f8c6d, 0xd8cdb8], tshirt: [0xe9e7e1, 0x28405c, 0x9e2f35, 0x4d6b4f, 0xd8b24a, 0x1f2124, 0xc98a92], marynarka: [0x28303d, 0x4a4a4d, 0x5c4a3a, 0x1f2023], plaszcz: [0xb08d62, 0x2a2c31, 0x5a5f66, 0x6d2c33, 0x8b8272], koszula: [0xdfe7ee, 0x8fb0cc, 0xe9e3d6, 0xb7c7b0, 0x9c4a45] };
const KOL_DOLU = { spodnie: [0x2d3036, 0x6b5d49, 0x3b4032, 0x8c7c62], dzinsy: [0x2c3f5c, 0x3f5878, 0x1f2a3c, 0x6a83a0], waskie: [0x1d1f24, 0x2f4364, 0x4a3b34, 0x556a86], szorty: [0x8c7c62, 0x2f3a49, 0x5c6350], spodnica: [0x7a2f3a, 0x2b2f3a, 0x8a6a45, 0x3f5a50], dluga: [0x9a5a4a, 0x31465c, 0xb59a6b] };
function losujPostac(o) {
  o = o || {}; const pl = o.pl || (Math.random() < .5 ? 'm' : 'k'), zimno = pogoda.rodzaj === 'snieg' || (pogoda.rodzaj === 'deszcz' && Math.random() < .7), wiek = o.wiek || (Math.random() < .13 ? 'dziecko' : Math.random() < .17 ? 'senior' : 'dorosly'), dz = wiek === 'dziecko', se = wiek === 'senior'; let [g, d, b] = losEl(STROJE_L[pl][zimno ? 'zimno' : 'cieplo']); if (dz || (se && d !== 'waskie')) { if (/plaszcz|marynarka|koszula/.test(g)) g = zimno ? 'puch' : dz ? 'bluza' : g; if (dz) { b = 'sport'; if (d === 'dluga') d = 'spodnica'; } if (se && /szorty|spodnica/.test(d)) d = pl === 'k' ? 'dluga' : 'spodnie'; }
  const nr = Math.floor(Math.random() * 4), sk = Math.random() < .84 ? Math.floor(Math.random() * 5) : 5 + Math.floor(Math.random() * 2), ciem = sk > 4, wl = pl === 'm' ? (se ? losEl(['lysina', 'przedzialek', 'lysina', 'krotkie']) : ciem ? losEl(['jez', 'krecone', 'jez']) : losEl(['krotkie', 'grzywa', 'przedzialek', 'jez', 'krecone', 'grzywa'])) : dz ? losEl(['warkocze', 'kucyk', 'dlugie']).replace('warkocze', 'dziewcz') : se ? losEl(['bob', 'kok', 'bob']) : ciem ? losEl(['afro', 'kok', 'dlugie']) : losEl(['dlugie', 'bob', 'kucyk', 'kok', 'dlugie']), cz = o.czapka || (zimno && pogoda.rodzaj === 'snieg' ? (Math.random() < .75 ? 'zimowa' : '') : pl === 'm' && !/marynarka|koszula/.test(g) && Math.random() < .2 ? 'daszek' : '');
  const bez = !!cz, dod = o.bezDod ? '' : dz ? (Math.random() < .7 ? 'plecak' : '') : pl === 'k' && Math.random() < .55 ? 'torba' : /bluza|wiatr|tshirt|puch/.test(g) && Math.random() < .35 ? 'plecak' : Math.random() < .14 ? 'telefon' : '', gole = !zimno && /szorty|spodnica|dluga/.test(d);
  const p = { pl, wiek, nr, sk: SKORA[sk], fryz: bez ? (/dlugie|bob|dziewcz/.test(wl) ? wl : pl === 'm' ? 'krotkie' : 'dlugie') : wl, gora: g, dol: d, but: b, czapka: cz, dod, zarost: pl === 'm' && !dz ? losEl([0, .5, 1, 1.6]) : 0, broda: pl === 'm' && !dz && !ciem && Math.random() < .28, okulary: Math.random() < (se ? .55 : .14) ? 1 : !zimno && !dz && pogoda.rodzaj === 'slonce' && !pogoda.noc && Math.random() < .16 ? 2 : 0, szalik: zimno && pogoda.rodzaj === 'snieg' && Math.random() < .6, krawat: g === 'marynarka' && pl === 'm' && Math.random() < .6, wys: dz ? losuj(.7, .82) : se ? losuj(.93, .98) : losuj(.955, 1.045) * (pl === 'k' ? .985 : 1), glSk: dz ? 1.2 : 1 };
  const wlK = se ? losEl([0x9b9a97, 0xc9c7c2, 0x77756f]) : ciem ? losEl([0x15110f, 0x1f1612]) : losEl(WLOSY), J = (h, m) => kolLin(h).multiplyScalar(m), K = h => kolLin(h), s = K(p.sk), kg = losEl(KOL_GORY[g]), kd = losEl(KOL_DOLU[d]);
  p.pal = []; const P = p.pal; s.multiplyScalar(.8); P[G_.skora] = s; P[G_.usta] = s.clone().multiply(new THREE.Color(pl === 'k' ? .92 : .86, pl === 'k' ? .42 : .56, pl === 'k' ? .42 : .55)); P[G_.brwi] = J(wlK, se ? .75 : .62); P[G_.wlosy] = K(wlK); P[G_.bialko] = new THREE.Color(.6, .59, .57); P[G_.oko] = K(ciem ? 0x33200f : losEl(OCZY)); P[G_.czern] = K(0x15161a); P[G_.gora] = K(kg); P[G_.spod] = K(g === 'plaszcz' ? losEl([0xe5dfd2, 0x2b2d33, 0x7b3b3b]) : losEl([0xe9edf0, 0xcfdde9, 0xf0ece2])); P[G_.dol] = K(kd); P[G_.but] = K(b === 'sport' ? losEl([0xe6e4de, 0x24262a, 0x9aa2a8, 0x34506e, 0xa8443a]) : losEl([0x1c1917, 0x4a2e1d, 0x6b4527])); P[G_.pod] = K(b === 'sport' ? 0xeceae4 : 0x17130f); P[G_.dod] = K(losEl([0x2a2d33, 0x7a4a2a, 0x8b2f3a, 0x37536b, 0xb58a55])); P[G_.rajst] = gole ? s : K(losEl([0x17181b, 0x2a2422])); P[G_.metal] = K(0x8d9093); P[G_.akc] = K(losEl([0xa33238, 0x2d4a66, 0xd9d2c2, 0x3f5e46, 0xc78f2e, 0x3a3d43])); P[G_.rum] = s.clone().multiply(new THREE.Color(1.02, .62, .56)); P[G_.skoraC] = s.clone().multiplyScalar(.6); return p;
}
const kluczePostaci = p => { const { pl, nr } = p, L = [['glowa', pl, nr, p.zarost], ['gora', pl, p.gora], ['dol', pl, p.dol], ['but', pl, p.but], ['dlonie', pl, p.czapka === 'zimowa' ? 1 : 0]]; if (p.fryz !== 'lysy') L.push(['wlosy', pl, nr, p.fryz]); if (GORY[p.gora].v) L.push(['spod', pl, p.gora, p.krawat ? 1 : 0]); if (GORY[p.gora].rek < 1) L.push(['rece', pl]); if (/szorty|spodnica|dluga/.test(p.dol)) L.push(['nogi', pl]); if (p.broda) L.push(['broda', pl, nr]); if (p.czapka) L.push(['czapka', pl, nr, p.czapka]); if (p.szalik) L.push(['szalik', pl]); if (p.dod === 'plecak' || p.dod === 'torba') L.push([p.dod, pl, p.gora]); return L; };
const drobne = p => { const L = []; if (p.okulary) L.push(['okulary', p.pl, p.nr, p.okulary === 2 ? 1 : 0]); if (p.dod === 'telefon') L.push(['telefon', p.pl]); return L; };
let listaKaw = (p, lod) => [...kluczePostaci(p), ...(lod < 2 ? drobne(p) : [])];
const gotowyKaw = (k, lod) => pam.has('k|' + [k[0], lod, ...k.slice(1)].join('|'));

/* ---------- postać: siatka + szkielet ---------- */
const _pr = new THREE.Vector3(), _pq = new THREE.Matrix4(), _pa = new THREE.Matrix4(), _pb = new THREE.Matrix4(), _pe = new THREE.Euler(), JEDN = new THREE.Matrix4(); let matLudzi = null;
/* poza: kąty stawów w jednej tablicy */
const PZ = { mied: 0, ledz: 3, klatka: 6, szyja: 9, glowa: 12, rL: 15, rP: 20, nL: 25, nP: 31, zz: 37, N: 38 };
class Postac {
  constructor(p, rodzic) {
    if (!matLudzi) matLudzi = new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: .78, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .75 }), matLudzi.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <color_vertex>', 'vColor = color * color;'); q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;'); };
    this.p = p; this.S = SYLW[p.pl]; this.lod = -1; this.geo = [null, null, null]; const b = Array.from({ length: KOSCI_L }, () => new THREE.Bone()), sk = this.szk = new THREE.Skeleton(b, b.map(() => new THREE.Matrix4())); sk.update = function () { if (this.boneTexture) this.boneTexture.needsUpdate = true; };
    const m = this.m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), matLudzi); m.bindMode = 'detached'; m.bind(sk, JEDN); m.castShadow = true; m.receiveShadow = false; m.matrixAutoUpdate = false; m.visible = false; this.kos = Array.from({ length: KOSCI_L }, () => new THREE.Matrix4()); this.poza = new Float32Array(PZ.N); this.cel = new Float32Array(PZ.N); this.ruch = 1; this.t0 = Math.random() * 100; this.styl = { bio: p.pl === 'k' ? 1.35 : .85, rece: losuj(.8, 1.2), krok: losuj(.95, 1.05), pochyl: p.wiek === 'senior' ? .16 : losuj(.0, .05), stopy: losuj(.06, .16), glowa: losuj(-.05, .06) }; (rodzic || scena).add(m);
  }
  geometria(lod) {
    if (this.geo[lod]) return this.geo[lod]; const L = listaKaw(this.p, lod).map(k => kawalek(k[0], lod, ...k.slice(1))), wsp = pamiec('z|' + lod + JSON.stringify(listaKaw(this.p, lod)), () => { let n = 0, q = 0; for (const k of L) { n += k.P.length / 3; q += k.I.length; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Uint8Array(n * 4), W = new Float32Array(n * 4), I = n > 65535 ? new Uint32Array(q) : new Uint16Array(q); let a = 0, i = 0; for (const k of L) { P.set(k.P, a * 3); N.set(k.N, a * 3); S.set(k.S, a * 4); W.set(k.W, a * 4); for (let j = 0; j < k.I.length; j++) I[i++] = k.I[j] + a; a += k.P.length / 3; } return { n, a: { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 3), skinIndex: new THREE.BufferAttribute(S, 4), skinWeight: new THREE.BufferAttribute(W, 4) }, i: new THREE.BufferAttribute(I, 1) }; });
    const g = new THREE.BufferGeometry(), C = new Uint8Array(wsp.n * 3), pal = this.p.pal; let j = 0; const koduj = v => Math.round(255 * Math.sqrt(kl(v, 0, 1))); for (const k of L) for (let i = 0; i < k.A.length; i++) { const a = pal[k.A[i]], b = pal[k.B[i]], t = k.T[i], o = k.O[i]; C[j++] = koduj((a.r + (b.r - a.r) * t) * o); C[j++] = koduj((a.g + (b.g - a.g) * t) * o); C[j++] = koduj((a.b + (b.b - a.b) * t) * o); }
    for (const k in wsp.a) g.setAttribute(k, wsp.a[k]); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setIndex(wsp.i); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.35); return (this.geo[lod] = g);
  }
  ustawLod(l) { if (this.lod === l) return; this.lod = l; this.m.geometry = this.geometria(l); }
  zmien(p) { this.p = p; this.S = SYLW[p.pl]; for (const g of this.geo) if (g) { g.deleteAttribute('position'); g.deleteAttribute('normal'); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.setIndex(null); g.dispose(); } this.geo = [null, null, null]; this.lod = -1; }
  /* przeliczenie pozy na macierze kości; zwraca najniższy punkt stóp */
  kosci(q, y0) {
    const S = this.S, J = S.J, M = this.kos, R = _pa, par = (n, r) => { const p = RODZIC[n], a = J[n], b = p < 0 ? [0, 0, 0] : J[p]; _pb.makeTranslation(a[0] - b[0], a[1] - b[1], a[2] - b[2]).multiply(r); if (p < 0) M[n].copy(_pb); else M[n].multiplyMatrices(M[p], _pb); }, eu = (n, i) => { R.makeRotationFromEuler(_pe.set(q[i], q[i + 1], q[i + 2], 'YXZ')); par(n, R); };
    eu(0, 0); M[0].elements[13] += y0 || 0; M[0].elements[14] += q[PZ.zz]; eu(1, 3); eu(2, 6); eu(3, 9); R.makeRotationFromEuler(_pe.set(q[12], q[13], q[14], 'YXZ')); if (this.p.glSk !== 1) R.scale(_pr.set(this.p.glSk, this.p.glSk, this.p.glSk)); par(4, R);
    for (const s of [0, 1]) { const z = s ? 1 : -1, i = s ? PZ.rP : PZ.rL, n = 5 + s * 3, d = _pr.set(0, S.d[1], z * S.d[2]); R.makeRotationZ(q[i]).multiply(_pq.makeRotationX(z * (A_POZA - q[i + 1]))).multiply(_pq.makeRotationAxis(d, -z * q[i + 2])); par(n, R); d.set(0, z * S.d[2], -S.d[1]); R.makeRotationAxis(d, q[i + 3]); par(n + 1, R); R.makeRotationAxis(d, q[i + 4]); par(n + 2, R); }
    let naj = 9; for (const s of [0, 1]) { const z = s ? 1 : -1, i = s ? PZ.nP : PZ.nL, n = 11 + s * 4; R.makeRotationZ(q[i]).multiply(_pq.makeRotationX(-z * q[i + 1])).multiply(_pq.makeRotationY(-z * q[i + 2])); par(n, R); par(n + 1, R.makeRotationZ(-q[i + 3])); par(n + 2, R.makeRotationZ(q[i + 4])); par(n + 3, R.makeRotationZ(q[i + 5])); const a = J[n + 2], b = J[n + 3], A = M[n + 2].elements, B = M[n + 3].elements; naj = Math.min(naj, A[1] * -.055 + A[5] * -a[1] + A[13], A[1] * (b[0] - a[0]) + A[5] * -a[1] + A[13], B[1] * .06 + B[5] * -b[1] + B[13]); }
    return naj;
  }
  /* zapis do karty graficznej; dy = przesunięcie w pionie */
  wyslij(dy) { const T = this.szk.boneMatrices, J = this.S.J, M = this.kos; for (let n = 0; n < KOSCI_L; n++) { const e = M[n].elements, j = J[n], o = n * 16; for (let i = 0; i < 12; i++) T[o + i] = e[i]; T[o + 12] = e[12] - e[0] * j[0] - e[4] * j[1] - e[8] * j[2]; T[o + 13] = e[13] - e[1] * j[0] - e[5] * j[1] - e[9] * j[2] + dy; T[o + 14] = e[14] - e[2] * j[0] - e[6] * j[1] - e[10] * j[2]; T[o + 15] = 1; } }
  miejsce(M) { this.m.matrix.copy(M); this.m.matrixWorldNeedsUpdate = true; this.m.visible = true; }
}
/* ---------- chód według pomiarów: kąty stawów co 5% cyklu, od postawienia pięty ---------- */
const CHOD_ = { bio: [29, 28.5, 26, 21, 16, 10.5, 5, 0, -5, -9, -11, -9, -3, 6, 15, 23, 29, 32, 32, 30.5], kol: [5, 12, 17, 18, 15, 11, 8, 5, 4, 6, 11, 20, 34, 49, 58, 60, 53, 38, 19, 6], kos: [1, -5, -5, 0, 3, 6, 8, 10, 11, 10, 4, -9, -18, -14, -7, -2, 0, 2, 3, 3], pal: [2, 0, 0, 0, 0, 0, 0, 0, 4, 12, 22, 28, 18, 6, 0, 0, 0, 0, 2, 4] };
const zTab = (T, f) => { f = (f - Math.floor(f)) * 20; const i = Math.floor(f), t = f - i, a = T[(i + 19) % 20], b = T[i], c = T[(i + 1) % 20], d = T[(i + 2) % 20]; return (b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) * Math.PI / 180; };
function pozaChodu(o, faza, q) {
  const s = o.styl, f = faza / TAU, c = Math.cos(faza), n = Math.sin(faza), b = s.bio, dz = o.p.wiek === 'dziecko', sen = o.p.wiek === 'senior', am = (sen ? .8 : 1) * s.krok; q.fill(0);
  q[0] = -.055 * b * n; q[1] = .085 * b * c; q[2] = -.045 - s.pochyl * .5; q[3] = .05 * b * n; q[4] = -.08 * b * c; q[5] = -s.pochyl * .5 + .01; q[6] = .012 * n; q[7] = -.1 * c; q[8] = -s.pochyl * .6 + .015; q[9] = 0; q[10] = .05 * c; q[11] = s.pochyl * .5 - .02; q[13] = .045 * c + Math.sin(o.t0 + ruch.t * .37) * .12; q[14] = s.pochyl * .6 + s.glowa + .015 * Math.cos(faza * 2);
  for (const e of [0, 1]) { const g = f + (e ? 0 : .5), i = e ? PZ.nP : PZ.nL, r = e ? PZ.rP : PZ.rL, w = Math.cos(TAU * (g - .02)); q[i] = zTab(CHOD_.bio, g) * am - q[2] * .6; q[i + 1] = .02 - (e ? -1 : 1) * q[0] * .9 - .015 * b; q[i + 2] = s.stopy; q[i + 3] = zTab(CHOD_.kol, g) * (sen ? .85 : 1) + (sen ? .08 : 0); q[i + 4] = zTab(CHOD_.kos, g) + (sen ? .04 : 0); q[i + 5] = zTab(CHOD_.pal, g); q[r] = .02 - .33 * w * s.rece * (dz ? 1.25 : 1); q[r + 1] = .1 + (o.p.gora === 'puch' ? .07 : 0); q[r + 2] = .12; q[r + 3] = .24 + .2 * (1 - w) * s.rece * (o.p.pl === 'k' ? 1.15 : 1); q[r + 4] = .08; }
  q[PZ.zz] = .017 * n; rekaZajeta(o, q, 1);
}
/* torebka na ramieniu albo telefon w dłoni */
function rekaZajeta(o, q, idzie) { const r = PZ.rP, t = ruch.t + o.t0; if (o.p.dod === 'torba') { q[r] = -.1 + (q[r] - .1) * .2; q[r + 1] = .3; q[r + 2] = .75; q[r + 3] = 2.12; q[r + 4] = .25; } else if (o.p.dod === 'telefon') { q[r] = .52 + q[r] * .06; q[r + 1] = .06; q[r + 2] = -.75; q[r + 3] = 1.62; q[r + 4] = -.12 + Math.sin(t * 5) * .02; q[14] -= .32; q[13] = .12 + q[13] * .2; q[11] -= .1; } }
function pozaStania(o, q) {
  const s = o.styl, t = ruch.t + o.t0, e = Math.sin(t * .23) > 0 ? 1 : -1, k = Math.min(1, Math.abs(Math.sin(t * .23)) * 6) * e, od = Math.sin(t * 1.5) * .012; q.fill(0); q[0] = -.055 * k * s.bio; q[3] = .05 * k * s.bio; q[2] = -.02; q[5] = -s.pochyl * .7 - .01; q[8] = -s.pochyl * .5 + od; q[11] = s.pochyl * .5; q[13] = Math.sin(t * .43) * .5 + Math.sin(t * .91) * .25; q[14] = s.pochyl * .5 + s.glowa; q[10] = q[13] * .35; q[PZ.zz] = .03 * k;
  for (const z of [-1, 1]) { const p = z > 0, i = p ? PZ.nP : PZ.nL, r = p ? PZ.rP : PZ.rL, lu = Math.max(0, -z * k); q[i] = .04 + .2 * lu; q[i + 1] = .06 + z * q[0] * .9 + .03 * z * k * .9; q[i + 2] = .2 + .2 * lu; q[i + 3] = .05 + .34 * lu; q[i + 4] = .02 + .12 * lu; q[r] = .03 + od; q[r + 1] = .12 + (o.p.gora === 'puch' ? .08 : 0); q[r + 2] = .15; q[r + 3] = .26 + (z > 0 ? .1 : 0); q[r + 4] = .08; }
  rekaZajeta(o, q, 0);
}

/* ---------- 46 pieszych ---------- */
function przygotujLudzi() { ludzie = Array.from({ length: LUDZIE_N }, () => null); }
function ubierz(i, o) { const p = losujPostac(o), a = ludzie[i]; if (a) a.zmien(p); else ludzie[i] = new Postac(p); return p; }
function ukryjCzlowieka(i) { if (ludzie[i]) ludzie[i].m.visible = false; }
const _mb = new THREE.Matrix4(), _mc = new THREE.Matrix4(), _md = new THREE.Matrix4(), _psk = new THREE.Vector3(), _pz1 = new Float32Array(PZ.N), _pz2 = new Float32Array(PZ.N);
function ustawCzlowieka(i, x, y, z, k, faza, zamach, sk, zaraz) {
  if (!ludzie[i]) ubierz(i); const o = ludzie[i], s = o.p.wys * sk, dt = kl(ruch.t - (o.tr || 0), 0, .1); o.tr = ruch.t; o.ruch = zaraz ? zamach : o.ruch + kl(zamach - o.ruch, -dt * 3.6, dt * 3.6); const m = o.ruch * o.ruch * (3 - 2 * o.ruch), q = o.poza;
  if (m > .001) pozaChodu(o, faza / o.p.wys, _pz1); if (m < .999) pozaStania(o, _pz2); for (let n = 0; n < PZ.N; n++) q[n] = m >= .999 ? _pz1[n] : m <= .001 ? _pz2[n] : _pz2[n] + (_pz1[n] - _pz2[n]) * m;
  const d = o.kosci(q, 0); o.wyslij(-d); _mb.makeRotationY(-k); _mb.scale(_psk.set(s, s, s)); _mb.setPosition(x, y, z); o.miejsce(_mb);
}
/* człowiek w powietrzu, na ziemi albo podczas wstawania; M = położenie ciała, u = upadek */
function ustawLezacego(p, y, u, kon, lot) {
  const o = ludzie[p.i], s = o.p.wys * p.sk, q = o.poza, C = _pz2; _q1.setFromAxisAngle(_v1.set(u.dz, 0, -u.dx), u.a); _q2.setFromAxisAngle(_v2.set(0, 1, 0), -p.k); _q1.multiply(_q2); _mb.compose(_v1.set(p.x, y + lerp(.93 * s, .15 * s, Math.sin(u.a)), p.z), _q1, _v2.set(s, s, s)); _mb.multiply(_m1.makeTranslation(0, -.93, 0));
  const w = Math.sin(kl(u.a, 0, Math.PI / 2)), b = _mb.elements[1] / s, m = lot ? Math.sin(u.t * 11) : 0, st = u.faza === 'wstaje' ? Math.sin(u.a * 2) : 0; C.fill(0); const R = (r, a, od, l) => { C[r] = a; C[r + 1] = od; C[r + 3] = l; }, N = (n, a, od, k) => { C[n] = a; C[n + 1] = od; C[n + 3] = k; C[n + 4] = -.35 * w; };
  if (lot) { R(PZ.rL, .7 + m * .5, .8, .7); R(PZ.rP, -.3 - m * .5, .9, .5); N(PZ.nL, .7 + m * .35, .15, .9); N(PZ.nP, -.15 - m * .35, .15, .6); C[8] = -.12; C[14] = .1; }
  else { const na = b > .5, pod = b < -.5; /* na plecach, na brzuchu albo na boku */
    if (na) { R(PZ.rL, .1, 1.15, .35); R(PZ.rP, .05, .7, .25); N(PZ.nL, .62, .12, 1.2); N(PZ.nP, .03, .2, .06); C[13] = .5; C[14] = -.1; } else if (pod) { R(PZ.rL, .1, 1.9, 1.1); R(PZ.rP, -.05, .5, .2); N(PZ.nL, .12, .42, .75); N(PZ.nP, -.02, .12, .1); C[13] = .9; } else { R(PZ.rL, .7, .2, 1.1); R(PZ.rP, .9, .15, .9); N(PZ.nL, .55, 0, .95); N(PZ.nP, .28, 0, .6); C[5] = -.12; C[8] = -.12; } }
  if (st) { C[PZ.nL] += 1.1 * st; C[PZ.nL + 3] += 1.5 * st; C[PZ.nP] += .7 * st; C[PZ.nP + 3] += 1.6 * st; C[5] -= .35 * st; C[PZ.rL] += .5 * st; C[PZ.rP] += .5 * st; }
  const t = .16; for (let n = 0; n < PZ.N; n++) q[n] += (C[n] - q[n]) * t; { const naj = o.kosci(q, 0); if (!lot) _mb.elements[13] -= Math.max(0, naj) * s * Math.cos(u.a); } o.wyslij(0); o.miejsce(_mb); o.ruch = 0;
}
/* szczegółowość według odległości; brakujące siatki powstają po trochu, żeby obraz nie szarpał */
let _kolLudzi = [];
function doborLudzi(L, wszystko) {
  const c = kamera.position, F = 46 / kl(kamera.fov, 20, 90), nis = zapis.ust.jakosc === 'niska', W = []; for (const o of L) if (o && o.m.visible) { const e = o.m.matrixWorldNeedsUpdate && o.m.parent === scena ? o.m.matrix.elements : o.m.matrixWorld.elements; W.push([Math.hypot(e[12] - c.x, e[13] + 1 - c.y, e[14] - c.z) / F, o]); } W.sort((a, b) => a[0] - b[0]); let bl = 0;
  W.forEach(([d, o]) => { if (d > 175) { o.m.visible = false; return; } const h = o.lod === 0 ? 1.15 : 1; let l = d < 7.5 * h && bl < 5 && !nis ? 0 : d < (o.lod === 1 ? 25 : 22) ? 1 : 2; if (l === 0) bl++; if (o.lod === l) return; const br = listaKaw(o.p, l).filter(k => !gotowyKaw(k, l)); if (br.length && !wszystko) { for (const k of br) if (!_kolLudzi.some(q => q[1] === l && q[0].join() === k.join())) _kolLudzi.push([k, l]); if (o.lod < 0) { const z = [2, 1, 0].find(n => listaKaw(o.p, n).every(k => gotowyKaw(k, n))); if (z === undefined) o.ustawLod(2); else o.ustawLod(z); } } else o.ustawLod(l); });
}
function krokKolejkiLudzi(ms) { const t = performance.now(); while (_kolLudzi.length && performance.now() - t < ms) { const [k, l] = _kolLudzi.shift(); if (!gotowyKaw(k, l)) kawalek(k[0], l, ...k.slice(1)); } }
const rowerzysci = new Set();
function ludzieGotowi(wszystko) { if (!ludzie) return; krokKolejkiLudzi(wszystko ? 1e9 : 1); doborLudzi([...ludzie, ...rowerzysci], wszystko); }
