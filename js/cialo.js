/* ============================================================
   UPADEK CZŁOWIEKA — ciało to bryła z masą i pędem: zderzak podcina
   nogi, tułów kładzie się na masce, a potem spada na jezdnię.
   Ręce, nogi i głowa bujają się na sprężynach. Potem człowiek
   siada, klęka, wstaje i odchodzi o własnych siłach. Bez krwi.
   ============================================================ */
'use strict';
/* punkty styku: [przód, góra, bok] od środka ciała, w metrach dla osoby 1,75 m */
const PKT_CIALA = [[.02, .76, 0], [.1, .42, .1], [.1, .42, -.1], [-.11, .4, .1], [-.11, .4, -.1], [0, .46, .2], [0, .46, -.2], [.1, .04, 0], [-.12, .0, 0], [0, 0, .17], [0, 0, -.17], [.05, -.24, .1], [.05, -.24, -.1], [.05, -.48, .1], [.05, -.48, -.1], [-.04, -.48, .1], [-.04, -.48, -.1], [.1, -.9, .11], [.1, -.9, -.11], [-.06, -.9, .11], [-.06, -.9, -.11]];
const _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cs = new THREE.Vector3(), _cm = new THREE.Matrix4(), OSY = new THREE.Vector3(0, 1, 0);
const obrW = (q, x, y, z) => { const a = q.w * x + q.y * z - q.z * y, b = q.w * y + q.z * x - q.x * z, c = q.w * z + q.x * y - q.y * x, d = -q.x * x - q.y * y - q.z * z; return [a * q.w - d * q.x - b * q.z + c * q.y, b * q.w - d * q.y - c * q.x + a * q.z, c * q.w - d * q.z - a * q.y + b * q.x]; };
/* kształt auta z boku: maska, szyba i dach (wysokość i nachylenie w odległości x od środka) */
function profilAuta(x, dl) { const p = dl / 2, T = [[-p, .95], [-p + .5, 1.02], [-1.25, 1.4], [.1, 1.42], [.95, 1], [p - .22, .8], [p, .6]]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const a = T[i - 1], b = T[i], f = (x - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1], b[1], f), (b[1] - a[1]) / (b[0] - a[0] || 1)]; } return [.6, -1]; }

class Cialo {
  /* o = postać, s = skala, (x, y, z) = środek ciała, k = kierunek twarzy */
  constructor(o, s, x, y, z, k, vx, vz) {
    Object.assign(this, { o, s, x, y, z, vx, vy: 0, vz, wx: 0, wy: 0, wz: 0, ax: 0, ay: 0, az: 0, q: new THREE.Quaternion().setFromAxisAngle(OSY, -k), t: 0, spok: 0, ziemia: 0, a: 0, los: [0, 0, 0, 0].map(() => losuj(-.3, .3)) });
    this.kon = [PZ.rL, PZ.rP, PZ.nL, PZ.nP].map((i, n) => ({ i, noga: n > 1, a: o.poza[i], od: o.poza[i + 1], el: o.poza[i + 3], va: 0, vo: 0, ve: 0 })); this.kr = { x: 0, z: 0, vx: 0, vz: 0 };
  }
  /* uderzenie w punkcie r z normalną n; pow = prędkość powierzchni */
  impuls(rx, ry, rz, nx, ny, nz, px, py, pz, od, ta, max) {
    const g = obrW(this.q, 0, 1, 0), odw = (x, y, z) => { const d = x * g[0] + y * g[1] + z * g[2], S = 1 / (this.s * this.s); return [((x - d * g[0]) / .21 + d * g[0] / .035) * S, ((y - d * g[1]) / .21 + d * g[1] / .035) * S, ((z - d * g[2]) / .21 + d * g[2] / .035) * S]; };
    const vx = this.vx + this.wy * rz - this.wz * ry - px, vy = this.vy + this.wz * rx - this.wx * rz - py, vz = this.vz + this.wx * ry - this.wy * rx - pz, vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return 0;
    const K = (a, b, c) => { const m = odw(ry * c - rz * b, rz * a - rx * c, rx * b - ry * a); return 1 + (m[1] * rz - m[2] * ry) * a + (m[2] * rx - m[0] * rz) * b + (m[0] * ry - m[1] * rx) * c; }, daj = (a, b, c, J) => { this.vx += a * J; this.vy += b * J; this.vz += c * J; const m = odw(ry * c - rz * b, rz * a - rx * c, rx * b - ry * a); this.wx += m[0] * J; this.wy += m[1] * J; this.wz += m[2] * J; };
    const J = Math.min(max === undefined ? 1e9 : max, -(1 + od) * vn / K(nx, ny, nz)); daj(nx, ny, nz, J); let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const l = Math.hypot(tx, ty, tz); if (l > .02) { tx /= l; ty /= l; tz /= l; daj(tx, ty, tz, -Math.min(ta * J, l / K(tx, ty, tz))); } return -vn;
  }
  krok(dt, auto) {
    this.t += dt; const n = Math.max(1, Math.ceil(dt * 300)), h = dt / n, gr = this.gr = terenPod(this.x, this.z), v0 = [this.vx, this.vy, this.vz]; let naZ = 0, sila = 0, naA = 0; this.uA = null;
    const c = auto ? Math.cos(auto.k) : 1, s = auto ? Math.sin(auto.k) : 0, avx = auto ? (auto.vx !== undefined ? auto.vx : Math.cos(auto.kv) * auto.v) : 0, avz = auto ? (auto.vz !== undefined ? auto.vz : Math.sin(auto.kv) * auto.v) : 0, ay = auto ? auto.wys || 0 : 0;
    for (let i = 0; i < n; i++) {
      this.vy -= 9.81 * h; this.x += this.vx * h; this.y += this.vy * h; this.z += this.vz * h; const w = Math.hypot(this.wx, this.wy, this.wz); if (w > 1e-4) { if (w > 14) { const f = 14 / w; this.wx *= f; this.wy *= f; this.wz *= f; } _cq.setFromAxisAngle(_cv.set(this.wx / w, this.wy / w, this.wz / w), Math.min(w, 14) * h); this.q.premultiply(_cq).normalize(); }
      let px = 0, py = 0, pz = 0, nogi = .36; const miekkie = this.t < .5 && this.a < 1.2;
      for (const PK of PKT_CIALA) { const [a, b, d] = PK;
        const r = obrW(this.q, a * this.s, b * this.s, d * this.s), X = this.x + r[0], Y = this.y + r[1], Z = this.z + r[2];
        if (Y < gr) { naZ++; sila = Math.max(sila, this.impuls(r[0], r[1], r[2], 0, 1, 0, 0, 0, 0, .12, pogoda.rodzaj === 'snieg' ? .35 : .62)); py = Math.max(py, gr - Y); }
        if (!auto || Math.abs(X - auto.x) > 4 || Math.abs(Z - auto.z) > 4) continue; const lx = (X - auto.x) * c + (Z - auto.z) * s, lz = -(X - auto.x) * s + (Z - auto.z) * c, ex = auto.dl / 2 - Math.abs(lx), ez = auto.sz / 2 - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; const [wy, sk] = profilWozu(lx, auto), ey = wy + ay - Y; if (ey <= 0) continue; naA++;
        let N, e, gora = false; if (ey < Math.min(ex * 1.3, ez * 1.3) && Y > ay + .5) { const l = Math.hypot(1, sk); N = [-sk / l * c, 1 / l, -sk / l * s]; e = ey; gora = true; } else if (ex < ez + .25) { const q = Math.sign(lx) || 1; N = [c * q, .06, s * q]; e = ex; } else { const q = Math.sign(lz) || 1; N = [-s * q, .04, c * q]; e = ez; }
        /* nogi uginają się pod zderzakiem, więc tułów z rozpędu kładzie się na masce */ const noga = miekkie && !gora && b < -.2; { const uv = this.impuls(r[0], r[1], r[2], ...N, avx, 0, avz, gora ? .1 : .06, .48, noga ? nogi : undefined) * (PK === PKT_CIALA[0] ? 1.4 : 1); if (uv > (this.uA ? this.uA.v : 1.5)) this.uA = { v: uv, lx, lz, y: Y - ay, gora }; } if (noga) { nogi *= .6; continue; } e = Math.min(e, .05); if (Math.abs(N[0] * e) > Math.abs(px)) px = N[0] * e; if (N[1] * e > py) py = N[1] * e; if (Math.abs(N[2] * e) > Math.abs(pz)) pz = N[2] * e;
      }
      this.x += px * .5; this.y += py * .5; this.z += pz * .5; if (naZ) { const f = Math.exp(-h * 3.4), F = Math.exp(-h * 1.1); this.wx *= f; this.wy *= f; this.wz *= f; this.vx *= F; this.vz *= F; }
    }
    for (const o of przeszkodyPrzy(this.x, this.z)) { const e = wypchnij(o, this.x, this.z, .28); if (e) { this.x += e[0]; this.z += e[1]; const l = Math.hypot(...e) || 1, vn = (this.vx * e[0] + this.vz * e[1]) / l; if (vn < 0) { this.vx -= 1.15 * vn * e[0] / l; this.vz -= 1.15 * vn * e[1] / l; } } }
    if (sila > 1.6 && this.t > .15) { dzwiek.stuk(Math.min(.22, sila * .03)); if (!pogoda.mokro) for (let i = 0; i < 5; i++) czastka(this.x + rozrzut(.4), gr + .08, this.z + rozrzut(.4), rozrzut(.9), losuj(.1, .6), rozrzut(.9), losuj(.5, 1), .2, 1, pogoda.rodzaj === 'snieg' ? K_SNIEG : K_KURZ, .2, 0, 1.4); }
    const g = obrW(this.q, 0, 1, 0), V = Math.hypot(this.vx, this.vy, this.vz), W = Math.hypot(this.wx, this.wy, this.wz); this.a = Math.acos(kl(g[1], -1, 1)); this.ziemia += ((naZ && this.a > 1 ? 1 : 0) - this.ziemia) * Math.min(1, dt * 7); this.spok = naZ && !naA && this.a > 1.05 && V < .5 && W < 1.5 ? this.spok + dt : 0; if (naZ && !naA && this.a > 1.05 && this.t > 2.6) this.spok += dt * .5;
    const t = Math.min(1, dt * 14); this.ax += ((this.vx - v0[0]) / dt - this.ax) * t; this.ay += ((this.vy - v0[1]) / dt - this.ay) * t; this.az += ((this.vz - v0[2]) / dt - this.az) * t; this.konczyny(dt); return this.spok > .25 || this.t > 6;
  }
  /* ręce i nogi zostają w tyle za tułowiem, a na ziemi układają się pod własnym ciężarem */
  konczyny(dt) {
    _cq.copy(this.q).conjugate(); const d = obrW(_cq, -this.ax, -9.81 - this.ay, -this.az), l = Math.hypot(...d) || 1, m = Math.min(1, l / 16) * (1 - this.ziemia), z = this.ziemia, przod = obrW(this.q, 1, 0, 0)[1], bok = obrW(this.q, 0, 0, 1)[1], na = kl(przod, 0, 1), pod = kl(-przod, 0, 1), W = Math.min(1, Math.hypot(this.wx, this.wz) / 6) * (1 - z);
    this.kon.forEach((K, n) => {
      const st = n % 2 ? 1 : -1, L = this.los[n]; let a, od, el; const kx = Math.atan2(d[0], Math.max(.15 * l, -d[1])), kb = Math.atan2(d[2] * st, Math.max(.2 * l, Math.abs(d[1])));
      if (K.noga) { a = lerp(.32 + L * .9, kl(kx, -.5, 1.35), m); od = lerp(.14 + W * .22, kl(kb, 0, .55), m); el = .3 + Math.abs(L) * .8 + W * .3 + Math.max(0, -kx) * m; }
      else { a = lerp(.45 + L + W * .5, kl(kx, -.9, 2.5), m); od = lerp(.35 + W * .7, kl(kb, .05, 1.4), m); el = .5 + Math.abs(L) + W * .4; }
      if (z > .02) { const T = K.noga ? (n === 2 ? [.55 * na + .02 * pod + .45 * Math.abs(bok), .12 + .3 * pod, 1.1 * na + .16 * pod + .9 * Math.abs(bok)] : [.04, .17, .1 + .5 * Math.abs(bok)]) : n === 0 ? [.15 + .5 * Math.abs(bok), 1.05 * na + 1.7 * pod + .1, .4 + .7 * pod + .5 * Math.abs(bok)] : [.05 + .7 * Math.abs(bok), .65 * na + .5 * pod + .1, .3 + .4 * Math.abs(bok)]; a = lerp(a, T[0] + L * .3, z); od = lerp(od, T[1], z); el = lerp(el, T[2] + Math.abs(L) * .3, z); }
      const S = z > .5 ? [60, 13] : [95, 8.5], sp = (x, v, c) => v + ((c - x) * S[0] - v * S[1]) * dt; K.va = sp(K.a, K.va, a); K.vo = sp(K.od, K.vo, od); K.ve = sp(K.el, K.ve, el); K.a = kl(K.a + K.va * dt, K.noga ? -.6 : -1.1, K.noga ? 1.7 : 2.9); K.od = kl(K.od + K.vo * dt, -.05, K.noga ? .9 : 2); K.el = kl(K.el + K.ve * dt, .02, 2.2);
    }); const k = this.kr, cz = kl(d[0] / l, -1, 1) * m * -.42 - .06, cx = kl(d[2] / l, -1, 1) * m * .3; k.vz += ((cz - k.z) * 110 - k.vz * 11) * dt; k.vx += ((cx - k.x) * 110 - k.vx * 11) * dt; k.z = kl(k.z + k.vz * dt, -.7, .4); k.x = kl(k.x + k.vx * dt, -.45, .45);
    const q = this.o.poza; q.fill(0); for (const K of this.kon) { q[K.i] = K.a; q[K.i + 1] = K.od; q[K.i + 2] = K.noga ? .12 : .1; q[K.i + 3] = K.el; q[K.i + 4] = K.noga ? -.35 : .1; } q[2] = k.z * .25; q[5] = k.z * .45; q[8] = k.z * .45; q[14] = k.z * .8 + .05; q[3] = k.x * .4; q[6] = k.x * .4; q[12] = k.x * .7; q[13] = .5 * na * z + .85 * pod * z; q[14] -= .1 * na * z;
  }
  rysuj(y) { rysujCialo(this.o, this.x, this.y + (y || 0), this.z, this.q, this.s, this.gr); }
}
/* zapis postaci na ekran; żadna część ciała nie wchodzi w ziemię */
function rysujCialo(o, x, y, z, q, s, gr) {
  o.kosci(o.poza, 0); _cm.compose(_cv.set(x, y, z), q, _cs.set(s, s, s)).multiply(_m1.makeTranslation(0, -.93, 0)); const e = _cm.elements; let naj = 9; for (const n of [4, 6, 7, 9, 10, 12, 13, 14, 16, 17, 18]) { const k = o.kos[n].elements, Y = e[1] * k[12] + e[5] * k[13] + e[9] * k[14] + e[13]; naj = Math.min(naj, Y - (n === 4 ? .09 : .045)); } o.pod = (o.pod || 0) + (Math.max(0, gr - naj) - (o.pod || 0)) * .3; e[13] += Math.min(.25, o.pod); o.wyslij(0); o.miejsce(_cm); o.ruch = 0;
}
/* wstawanie: usiądzie, podeprze się na kolanie, wstanie; t od 0 do WSTAWANIE; zwraca kierunek twarzy */
const WSTAWANIE = 3.7, POZY_WST = {
  siad: { y: .13, q: { 2: .1, 5: -.22, 8: -.2, 14: -.25, 15: -.62, 16: .32, 18: .12, 20: .55, 21: .1, 23: 1.5, 25: 1.98, 26: .12, 28: 1.2, 31: 1.6, 32: .2, 34: .32 } },
  kolano: { y: .5, q: { 2: -.32, 5: -.2, 8: -.12, 14: .1, 15: .5, 16: .2, 18: .55, 20: .85, 21: .12, 23: .85, 25: 1.65, 26: .06, 28: 1.72, 29: .06, 31: .0, 32: .1, 34: 1.55, 35: -.6 } },
  pion: { y: .93, q: { 2: -.05, 8: -.06, 14: -.18, 15: .1, 16: .14, 18: .3, 20: .7, 21: .2, 23: 1.75, 25: .04, 26: .06, 28: .06, 31: .03, 32: .08, 34: .08 } }
};
function wstawaj(C, u) {
  const t = u.t, o = C.o, s = C.s; if (!u.p0) { u.p0 = Float32Array.from(o.poza); u.q0 = C.q.clone(); u.y0 = C.y - C.gr; const g = obrW(C.q, 0, -1, 0); u.kt = Math.hypot(g[0], g[2]) > .2 ? Math.atan2(g[2], g[0]) : 0; }
  const f = (a, b) => gladko(a, b, t), A = f(0, 1.05), B = f(1.75, 2.6), D = f(2.65, WSTAWANIE - .1), P = POZY_WST, q = o.poza, w = (k, n) => P[k].q[n] || 0; for (let n = 0; n < PZ.N; n++) q[n] = lerp(lerp(lerp(u.p0[n], w('siad', n), A), w('kolano', n), B), w('pion', n), D); q[13] += Math.sin(t * 7) * .22 * A * (1 - f(1.6, 2)) + .1 * Math.sin(t * 2) * D; q[5] += Math.sin(t * 2.6) * .03;
  _cq2.setFromAxisAngle(OSY, -u.kt); _cq2.copy(u.q0).slerp(_cq.setFromAxisAngle(OSY, -u.kt), A); C.q.copy(_cq2); C.y = C.gr + lerp(lerp(lerp(u.y0, P.siad.y * s, A), P.kolano.y * s, B), P.pion.y * s, D); rysujCialo(o, C.x, C.y, C.z, _cq2, s, C.gr); return u.kt;
}
/* spacer postaci spoza listy pieszych */
function idzCzlowiek(o, x, y, z, k, faza, m, s) { if (m > .001) pozaChodu(o, faza / o.p.wys, _pz1); pozaStania(o, _pz2); const q = o.poza; for (let n = 0; n < PZ.N; n++) q[n] = _pz2[n] + (_pz1[n] - _pz2[n]) * m; const d = o.kosci(q, 0); o.wyslij(-d); _mb.makeRotationY(-k); _mb.scale(_psk.set(s, s, s)); _mb.setPosition(x, y, z); o.miejsce(_mb); }

/* ---------- pieszy ---------- */
function powalPieszego(p, vx, vz, auto) { p.ob = null; p.px = p.nx = undefined;
  if (p.upadek) return; const V = Math.hypot(vx, vz) || .1; if (p.zebra) { p.zebra.osoby.delete(p); p.zebra = null; } if (!ludzie[p.i]) ubierz(p.i); p.rea = null; gubiRzeczy(p, vx, vz, V); const o = ludzie[p.i], s = o.p.wys * p.sk, v = p.v || 0, C = new Cialo(o, s, p.x, terenPod(p.x, p.z) + .94 * s, p.z, p.k || 0, Math.cos(p.k || 0) * v, Math.sin(p.k || 0) * v);
  p.upadek = { t: 0, faza: 'lot', C, a: 0, lez: losuj(1.3, 2.2) + kl(V - 5, 0, 22) * .2, auto: auto || gracz, vx, vz, V }; C.gr = .01; p.v = 0; p.dl = p.sz = 1.9; ruch.leza.add(p);
}
/* wrak ma inny zapis prędkości niż auto gracza */
const bylaAuta = a => (!a ? null : a.wrak ? { x: a.x, z: a.z, k: a.k, dl: a.dl, sz: a.sz, G: a.G, vx: a.wrak.vx, vz: a.wrak.vz } : a === gracz ? (a.duch ? null : a) : a.tor ? { x: a.x, z: a.z, k: a.k, dl: a.dl, sz: a.sz, G: a.G, vx: Math.cos(a.k) * a.v, vz: Math.sin(a.k) * a.v } : null);
/* leżący albo wstający człowiek nie wchodzi pod stojące auto */
function odsun(C, a, dt) { if (!a || !wProstokacie(a, C.x, C.z, .55)) return false; const c = Math.cos(a.k), s = Math.sin(a.k), lx = (C.x - a.x) * c + (C.z - a.z) * s, lz = -(C.x - a.x) * s + (C.z - a.z) * c, ex = a.dl / 2 - Math.abs(lx), ez = a.sz / 2 - Math.abs(lz), m = 3.4 * dt; if (ex < ez) { const q = Math.sign(lx) || 1; C.x += c * q * m; C.z += s * q * m; } else { const q = Math.sign(lz) || 1; C.x -= s * q * m; C.z += c * q * m; } return true; }
function krokUpadku(p, dt) {
  const u = p.upadek, C = u.C; if (dt <= 0) return; u.t += dt;
  if (u.faza === 'lot') { const k = C.krok(dt, bylaAuta(u.auto)); if (C.uA) sladNaAucie(u, C); u.a = Math.max(u.a, C.a); p.x = C.x; p.z = C.z; C.rysuj(); if (k) { const g = bylaAuta(u.auto); if (g && wProstokacie(g, C.x, C.z, .1) && C.t < 9) { odsun(C, g, dt); C.y = Math.min(C.y, C.gr + .2); } else { u.faza = 'lezy'; u.t = 0; } } }
  else if (u.faza === 'lezy') { C.ax = C.az = 0; C.ay = 0; C.konczyny(dt); C.o.poza[13] += Math.sin(u.t * 1.7) * .12; C.o.poza[PZ.rP + 3] += .25 * gladko(.6, 1.2, u.t); C.rysuj(); if (odsun(C, bylaAuta(gracz), dt)) u.t = Math.min(u.t, .5); p.x = C.x; p.z = C.z; if (u.t > u.lez) { u.faza = 'wstaje'; u.t = 0; } }
  else if (u.faza === 'wstaje') { p.k = wstawaj(C, u); odsun(C, bylaAuta(gracz), dt); p.x = C.x; p.z = C.z; if (u.t > WSTAWANIE) { if (u.V > 3.5) C.o.kul = losuj(5, 9) + u.V * .4; if (poWstaniu(p)) return; u.faza = 'idzie'; u.t = 0; if (u.V > 3.5) C.o.kul = losuj(5, 9) + u.V * .4; const n = najblizszaDroga(p.x, p.z, undefined, 60), m = n || { o: p.o, s: p.s, bok: p.bok }; p.o = m.o; p.s = m.s; p.bok = m.bok; p.str = m.bok < 0 ? -1 : 1; if (!m.o.u.chodnik) p.od = 1.6; } }
  else { const cel = p.str * (p.o.u.pol + (p.od || 1.4)), d = cel - p.bok, v = p.tempo * lerp(.55, 1.1, gladko(0, 2.5, u.t)); p.bok += kl(d, -v * dt, v * dt); const q = p.miejsce(p.bok); p.x = q.x; p.z = q.z; p.k = kat(p.k + kat(p.o.os.at(p.s).k + (d > 0 ? 1 : -1) * Math.PI / 2 - p.k) * Math.min(1, dt * 4)); p.faza += v * dt * 4.1; if (u.V > 3.5) ludzie[p.i].gest = 'boli'; ustawCzlowieka(p.i, p.x, Math.abs(p.bok) > p.o.u.pol && p.o.u.chodnik ? .14 : .01, p.z, p.k, p.faza, 1, p.sk); if (Math.abs(d) < .08) { p.upadek = null; ruch.leza.delete(p); if (p.o.u.chodnik) { p.stan = 'idzie'; p.kier = Math.random() < .5 ? 1 : -1; } else p.stan = 'stoi'; } }
}

/* ---------- rowerzysta: spada z roweru, rower ślizga się osobno; potem go podnosi i jedzie dalej ---------- */
function przewrocRower(p, vx, vz, auto) {
  if (p.upadek) return; if (p.obcy && !wspolny.zSieci) wspolny.wez(p); const U = p.G.userData, V = Math.hypot(vx, vz) || .1, bok = -vx * Math.sin(p.k) + vz * Math.cos(p.k), st = bok < 0 ? -1 : 1, o = U.osoba, vr = p.v || 0, rx = Math.cos(p.k) * vr, rz = Math.sin(p.k) * vr; const C = new Cialo(o, o.p.wys, p.x - Math.cos(p.k) * .22, (p.wys || 0) + 1.02, p.z - Math.sin(p.k) * .22, p.k, rx + vx * .3, rz + vz * .3); C.gr = p.wys || 0; C.vy = Math.min(1.6, V * .1); C.wx = Math.cos(p.k) * st * Math.min(2.5, V * .2); C.wz = Math.sin(p.k) * st * Math.min(2.5, V * .2);
  U.W.remove(o.m); scena.add(o.m); const f = Math.min(1, 13 / V); p.upadek = { t: 0, faza: 'lot', C, auto: auto || gracz, st, vx: rx * .4 + vx * f * .8, vz: rz * .4 + vz * f * .8, om: rozrzut(.8) - st * Math.min(3.5, V * .28) * losuj(.5, 1), fi: 0, rv: st * (1.2 + Math.min(5, V * .35)), kola: vr, lez: losuj(1, 1.7), k: p.k }; p.v = 0; ruch.leza.add(p); dzwiek.stuk(Math.min(.5, .15 + V * .02));
}
/* rowerzysta wraca do swojego roweru na scenie */
function naRower(p) { const U = p.G.userData, o = U.osoba; if (o && o.m.parent !== U.W) { if (o.m.parent) o.m.parent.remove(o.m); U.W.add(o.m); } }
function krokUpadkuR(p, dt, cel) {
  const u = p.upadek, U = p.G.userData, C = u.C, o = C.o, y = p.wys || 0; if (dt <= 0) return; u.t += dt; p.v = 0;
  if (u.faza !== 'jedzie') { /* rower: ślizg, obrót i odbicie od jezdni */
    const lezy = Math.abs(u.fi) > 1.2, v = Math.hypot(u.vx, u.vz), n = Math.max(0, v - (lezy ? 6.4 : 1.4) * dt) / (v || 1); u.vx *= n; u.vz *= n; u.om *= Math.exp(-dt * (lezy ? 2.6 : .8)); p.x += u.vx * dt; p.z += u.vz * dt; u.k = kat(u.k + u.om * dt); u.kola *= Math.exp(-dt * .5); for (const w of U.kola) w.k.rotation.z -= u.kola * dt / .34; const a = bylaAuta(u.auto);
    if (a && wProstokacie(a, p.x, p.z, .35)) { const avx = a.vx !== undefined ? a.vx : Math.cos(a.kv) * a.v, avz = a.vz !== undefined ? a.vz : Math.sin(a.kv) * a.v; if (Math.hypot(avx, avz) > .4) { u.vx = avx * 1.04; u.vz = avz * 1.04; } odsun(p, a, dt); }
    if (!u.pod) { u.rv += Math.sin(u.fi || .001 * u.st) * 11 * dt; u.fi += u.rv * dt; if (Math.abs(u.fi) > 1.43) { u.fi = Math.sign(u.fi) * 1.43; if (Math.abs(u.rv) > 1.2) { dzwiek.stuk(.16); if (v > 3) iskry(p.x, y + .05, p.z, 0, 0, 2); } u.rv = Math.abs(u.rv) > .7 ? -u.rv * .22 : 0; } }
    if (lezy && v > 3 && Math.random() < dt * 14) iskry(p.x + rozrzut(.4), y + .04, p.z + rozrzut(.4), u.vx * .03, u.vz * .03, .3); if (swiat.miasto.visible) for (const q of przeszkodyPrzy(p.x, p.z)) { const e = wypchnij(q, p.x, p.z, .4); if (e) { p.x += e[0]; p.z += e[1]; u.vx *= .4; u.vz *= .4; } }
  }
  if (u.faza === 'lot') { if (C.krok(dt, bylaAuta(u.auto))) { u.faza = 'lezy'; u.t = 0; } C.rysuj(); }
  else if (u.faza === 'lezy') { C.ax = C.ay = C.az = 0; C.konczyny(dt); C.o.poza[13] += Math.sin(u.t * 1.7) * .12; C.rysuj(); if (odsun(C, bylaAuta(gracz), dt)) u.t = Math.min(u.t, .4); if (u.t > u.lez) { u.faza = 'wstaje'; u.t = 0; } }
  else if (u.faza === 'wstaje') { u.ko = wstawaj(C, u); odsun(C, bylaAuta(gracz), dt); if (u.t > WSTAWANIE) { u.faza = 'idzie'; u.t = 0; u.kr = 0; } }
  else if (u.faza === 'idzie') { /* podchodzi do roweru od lewej strony i stawia go na koła */
    const tx = p.x + Math.sin(u.k) * .52, tz = p.z - Math.cos(u.k) * .52, dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz), v = Math.min(1.45, d * 3), blisko = d < .12 || u.t > 14; if (!u.pod && !blisko) { C.x += dx / d * v * dt; C.z += dz / d * v * dt; u.kr += v * dt * 4.1; } const ck = blisko || u.pod ? u.k + Math.PI / 2 : Math.atan2(dz, dx); u.ko = kat(u.ko + kat(ck - u.ko) * Math.min(1, dt * 6)); u.m = lerp(u.m === undefined ? 0 : u.m, blisko || u.pod ? 0 : 1, Math.min(1, dt * 6)); C.gr += (grunt(C.x, C.z) - C.gr) * Math.min(1, dt * 8);
    if (blisko && !u.pod) { u.pod = .001; u.f0 = u.fi; } if (u.pod) { u.pod += dt; u.fi = u.f0 * (1 - gladko(.35, 1.25, u.pod)); } idzCzlowiek(o, C.x, C.gr, C.z, u.ko, u.kr, u.m, o.p.wys); if (u.pod) { const h = Math.sin(kl(u.pod / 1.3, 0, 1) * Math.PI), q = o.poza; q[2] = -.75 * h; q[5] = -.35 * h; q[PZ.rL] = q[PZ.rP] = 1.1 * h + .75 * gladko(.6, 1.3, u.pod); q[PZ.rL + 3] = q[PZ.rP + 3] = .5; q[PZ.nL] = q[PZ.nP] = .75 * h; q[PZ.nL + 3] = q[PZ.nP + 3] = .5 * h; const n = o.kosci(q, 0); o.wyslij(-n); }
    if (u.pod > 1.45) { if (Math.hypot(p.x - gracz.x, p.z - gracz.z) < 3.4 && !gracz.duch) u.pod = 1.4; else { u.faza = 'jedzie'; u.t = 0; u.x0 = p.x; u.z0 = p.z; naRower(p); } } }
  else { const q = cel(), f = gladko(0, 1.6, u.t); u.fi = 0; p.x = lerp(u.x0, q.x, f); p.z = lerp(u.z0, q.z, f); u.k = kat(u.k + kat(q.k - u.k) * Math.min(1, dt * 3 + f * .3)); pedaluj(U, dt * 1.2); if (u.t > 1.6) { p.k = q.k; p.upadek = null; U.pada = 0; U.W.rotation.x = 0; U.W.position.y = 0; ruch.leza.delete(p); } }
  if (p.upadek) { p.k = u.k; U.W.rotation.x = u.fi; U.W.position.y = .1 * Math.sin(Math.min(1.5, Math.abs(u.fi))); } p.G.position.set(p.x, y, p.z); p.G.rotation.y = -p.k;
}
