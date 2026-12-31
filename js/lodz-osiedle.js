/* ============================================================
   OSIEDLE Janów 2A–2T: narzędzia do domów, ogrodzeń i ogrodów.
   Układ: s to metry wzdłuż ulicy osiedlowej (na północ), b to metry
   w bok od jej osi (dodatnie na wschód, ujemne na zachód).
   Obrysy domów pochodzą z mapy, wygląd odtworzony ze zdjęć.
   ============================================================ */
'use strict';
const OS = { CS: .55, SS: .835, OX: 10255.9, OZ: -6673.5 }; OS.k = Math.atan2(-OS.SS, OS.CS);
OS.P = (s, b) => [OS.OX + OS.CS * s + OS.SS * b, OS.OZ - OS.SS * s + OS.CS * b];
OS.sb = (x, z) => [OS.CS * (x - OS.OX) - OS.SS * (z - OS.OZ), OS.SS * (x - OS.OX) + OS.CS * (z - OS.OZ)];
OS.pr = (s0, s1, b0, b1) => [OS.P(s0, b0), OS.P(s1, b0), OS.P(s1, b1), OS.P(s0, b1)];
OS.KIER = { E: [0, 1], W: [Math.PI, -1], N: [-Math.PI / 2, -1], S: [Math.PI / 2, 1] };

/* ---------- materiały: szklany dach, kora, bruk z kostki granitowej i osiem nowych ogrodzeń ---------- */
OS.maty = () => {
  if (MAT.bruk) return; LRmaty(); LSmatDomki(); zrobCegly(); const los = _lcg(9241); los(); const L = (a, b) => a + los() * (b - a), S = 512, La = o => zeSniegiem(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o))), po = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  /* lśniąca dachówka i przezroczyste szyby balustrad */
  MAT.dachG = zeSniegiem(new THREE.MeshStandardMaterial({ vertexColors: true, map: MAT.dachowka.map, roughness: .66, metalness: 0, envMap: MATP.lakier.envMap, envMapIntensity: .3 })); CIEN_RZUCAJA.add('dachG'); TWARDE.add('dachG');
  MAT.szybaP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: 0, envMap: MATP.lakier.envMap, envMapIntensity: 1.1, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });
  /* kora ogrodowa */
  let c = plotno(S), g = c.getContext('2d'); g.fillStyle = '#6a625e'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5200; i++) { const v = L(60, 226) * (i < 2000 ? .7 : 1), w = L(4, 15), h = L(2.4, 6.5), x = L(0, S), y = L(0, S), k = L(0, 3.14); g.fillStyle = `rgb(${v | 0},${v * .9 | 0},${v * .86 | 0})`; for (const [a, b] of [[0, 0], [x > S - 16 ? -S : x < 16 ? S : 0, 0], [0, y > S - 16 ? -S : y < 16 ? S : 0]]) { if ((a || b) || !a && !b) { g.save(); g.translate(x + a, y + b); g.rotate(k); g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-w / 2, h / 2 - 1, w, 1.4); g.restore(); g.fillStyle = `rgb(${v | 0},${v * .9 | 0},${v * .86 | 0})`; } } }
  MAT.kora = La({ map: tekstura(c), ...po });
  /* bruk: nierówna kostka granitowa, 24 kostki na 2,4 m */
  c = plotno(1024); g = c.getContext('2d'); g.fillStyle = '#5d5c52'; g.fillRect(0, 0, 1024, 1024); { const n = 22, q = 1024 / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const v = L(134, 196), x = (i + (j % 2) * .5) * q + L(-2, 2), y = j * q + L(-2, 2), w = q - L(5, 9), h = q - L(5, 9), t = L(-4, 4); for (const a of i < 0 ? [0, 1024] : [0]) { g.fillStyle = `rgb(${v + t | 0},${v | 0},${v - 5 - t | 0})`; g.beginPath(); g.moveTo(x + a + 5, y + 2); g.lineTo(x + a + w - 4, y + L(1, 5)); g.lineTo(x + a + w, y + h - 5); g.lineTo(x + a + L(3, 7), y + h); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + a + 6, y + 4, w - 13, 5); } } ziarnuj(g, 1024, 1024, 26000, ['rgba(40,40,38,.2)', 'rgba(240,238,230,.18)'], 2.6); } MAT.bruk = La({ map: tekstura(c), ...po });
  for (const k of ['kora', 'bruk']) TWARDE.add(k);
  /* ogrodzenia, każde 512 × 512 */
  c = plotno(2048, 1024); g = c.getContext('2d'); const kaf = (i, f) => { g.save(); g.beginPath(); g.rect(i % 4 * S, (i >> 2) * S, S, S); g.clip(); g.translate(i % 4 * S, (i >> 2) * S); f(); g.restore(); };
  /* 0: poziome deski w kolorze miodu między czarnymi słupkami */
  kaf(0, () => { for (let i = 0; i < 10; i++) { const y = i * 51 + 3, v = L(128, 158); g.fillStyle = `rgb(${v + 50 | 0},${v * .84 | 0},${v * .5 | 0})`; g.fillRect(0, y, S, 41); for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(${los() < .5 ? '70,34,12' : '225,150,86'},.13)`; g.fillRect(L(0, S), y + L(0, 39), L(60, 260), 1.6); } g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 37, S, 4); } g.fillStyle = '#17191b'; g.fillRect(0, 0, 12, S); g.fillRect(S - 12, 0, 12, S); });
  /* 1: czarne pręty z grotami ponad górną listwą */
  kaf(1, () => { g.fillStyle = '#17191c'; for (let i = 0; i < 16; i++) { const x = 16 + i * 32; g.fillRect(x - 4, 34, 8, S - 44); g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 9, 24); g.lineTo(x + 4, 40); g.lineTo(x - 4, 40); g.lineTo(x - 9, 24); g.fill(); } g.fillRect(0, 84, S, 13); g.fillRect(0, 436, S, 13); });
  /* 2: kute przęsło z łukiem, medalionem i grotami */
  kaf(2, () => { const f = x => 104 - 62 * Math.sin(x / S * Math.PI); g.fillStyle = g.strokeStyle = '#15171a'; for (let i = 0; i < 15; i++) { const x = 18 + i * 34, y = f(x); g.fillRect(x - 4, y, 8, S - y - 14); g.beginPath(); g.moveTo(x, y - 42); g.lineTo(x + 8, y - 20); g.lineTo(x, y); g.lineTo(x - 8, y - 20); g.fill(); } g.lineWidth = 12; for (const d of [0, 40]) { g.beginPath(); for (let x = 0; x <= S; x += 8) x ? g.lineTo(x, f(x) + d) : g.moveTo(x, f(x) + d); g.stroke(); } g.fillRect(0, S - 34, S, 13); g.fillRect(0, S - 150, S, 10); g.lineWidth = 9; for (const [x, y, r] of [[S / 2, 262, 56], [S / 2, 262, 30], [S * .2, 300, 30], [S * .8, 300, 30]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.lineWidth = 7; for (const s of [-1, 1]) for (const y of [180, 344]) { g.beginPath(); g.arc(S / 2 + s * 40, y, 22, 0, TAU * .8); g.stroke(); } });
  /* 3: grafitowe pręty, co drugi wyższy */
  kaf(3, () => { for (let i = 0; i < 17; i++) { const x = 15 + i * 30; g.fillStyle = i % 2 ? '#3a3f44' : '#33383d'; g.fillRect(x - 5, i % 2 ? 2 : 40, 10, S - 12); g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(x - 5, i % 2 ? 2 : 40, 3, S - 12); } g.fillStyle = '#2d3236'; g.fillRect(0, 78, S, 17); g.fillRect(0, 440, S, 17); });
  /* 4: czarna brama z gęstych pionowych listew */
  kaf(4, () => { g.fillStyle = '#0f1113'; g.fillRect(0, 0, S, 20); g.fillRect(0, S - 26, S, 22); for (let i = 0; i < 20; i++) { const v = L(22, 32) | 0; g.fillStyle = `rgb(${v},${v + 1},${v + 3})`; g.fillRect(i * 25.6 + 2, 4, 19, S - 12); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(i * 25.6 + 2, 4, 3, S - 12); } });
  /* 5: ciemne pręty zamknięte od góry płaską listwą */
  kaf(5, () => { g.fillStyle = '#24282c'; for (let i = 0; i < 18; i++) g.fillRect(10 + i * 28.6, 14, 8, S - 26); g.fillRect(0, 6, S, 18); g.fillRect(0, S - 60, S, 15); });
  /* 6: zielona siatka pleciona na drutach */
  kaf(6, () => { g.strokeStyle = '#51685a'; g.lineWidth = 3; g.beginPath(); for (let i = -S; i < S * 2; i += 23.27) { g.moveTo(i, 0); g.lineTo(i + S, S); g.moveTo(i, S); g.lineTo(i + S, 0); } g.stroke(); g.fillStyle = '#3f5547'; g.fillRect(0, 2, S, 6); g.fillRect(0, S / 2, S, 4); g.fillRect(0, S - 10, S, 6); });
  /* 7: stalowe pręty o kwadratowym przekroju ponad górną listwą (brama i furtka) */
  kaf(7, () => { for (let i = 0; i < 20; i++) { g.fillStyle = '#41474d'; g.fillRect(10 + i * 25.9, 2, 7, S - 10); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(10 + i * 25.9, 2, 2, S - 10); } g.fillStyle = '#373d42'; g.fillRect(0, 74, S, 15); g.fillRect(0, S - 66, S, 15); g.fillRect(0, S - 22, S, 18); g.fillRect(0, 60, 14, S); g.fillRect(S - 14, 60, 14, S); });
  { const D = g.getImageData(0, 0, 2048, 1024), d = D.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = d[i + 1] = d[i + 2] = 58; d[i + 3] = 1; } g.putImageData(D, 0, 0); } { const t = tekstura(c, false); t.premultiplyAlpha = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; MAT.plot3 = La({ map: t, alphaTest: .3, side: THREE.DoubleSide }); CIEN_RZUCAJA.add('plot3'); }
  const m = 'plot3'; Object.assign(LR_PLOTY, { listwy: { m, t: 0, h: 1.5, dl: 2.6 }, groty: { m, t: 1, h: 1.55, dl: 2.3 }, luk: { m, t: 2, h: 1.75, dl: 2.3 }, grafit: { m, t: 3, h: 1.6, dl: 2.2 }, pion: { m, t: 4, h: 1.7, dl: 2.2 }, niski: { m, t: 5, h: 1.25, dl: 2.5 }, siatka: { m, t: 6, h: 1.5, dl: 2.5, slup: { kol: 0x41584a, w: .05, d: .05, h: 1.55 } }, stal: { m, t: 7, h: 1.5, dl: 2.5 } });
};
/* prawdziwe pręty zamiast obrazka, do płotu przy samym domu */
OS.prety = (co, wys, ryg, kol, g) => (R, L, h0, h1, q) => { const P = partia('metal', 0, 0), n = Math.max(1, Math.round(L / co)), y0 = q.y || 0, r = rgb(kol); void r; for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, w = g / 2, y1 = y0 + wys(i); for (const [a, b, c, d] of [[-w, w, w, w], [w, w, w, -w], [w, -w, -w, -w], [-w, -w, -w, w]]) P.czworokat(R.p(x + a, y0, b), R.p(x + c, y0, d), R.p(x + c, y1, d), R.p(x + a, y1, b), kol); } for (const y of ryg) R.pudlo('metal', odcien(kol, .92), 0, y0 + y, 0, L, .04, .035, {}); };

/* ---------- rama w układzie osiedla: wysokości liczone od podłogi domu ---------- */
/* U: układ, w którym liczone są s i b; bez podania to ulica osiedlowa */
class RamaOs extends Rama {
  constructor(C, s, b, k, U) { U = U || OS; const q = U.P(s, b); super(q[0], 0, q[1], U.k + (k || 0)); this.C = C; }
  p(x, y, z) { const q = super.p(x, y, z); if (q[1] > .02) q[1] = LSsur(this.C, q[0], q[2], q[1]); return q; }
}

/* ---------- dom składany z brył, okien, balkonów i belek ---------- */
class OSdom {
  constructor(C, b, o) { OS.maty(); this.C = C; this.b = b; const U = this.U = o && o.U || OS; this.F = new RamaOs(C, 0, 0, 0, U); this.nis = zapis.ust.jakosc === 'niska'; this.w = {}; Object.assign(this, { kol: 0xe9e2d0, cok: 0x6b6e70, cokH: .34, dachK: 0x8a3a34, dachM: 'dachG', drewno: 0x4a3026, rynna: 0x8f9498, okK: 0xf6f6f3, op: 0, szk: 0x2c343a }, o); }
  /* ściana: E, W, N, S i stała współrzędna; x rośnie w prawo, gdy patrzy się z zewnątrz, z na zewnątrz */
  sc(kier, c) { const k = kier + c; if (!this.w[k]) { const [a, zn] = OS.KIER[kier]; this.w[k] = { zn, r: kier === 'E' || kier === 'W' ? new RamaOs(this.C, 0, c, a, this.U) : new RamaOs(this.C, c, 0, a, this.U) }; } return this.w[k]; }
  mur(kier, c, t0, t1, y0, y1, kol, mat, od) { const W = this.sc(kier, c), a = Math.min(W.zn * t0, W.zn * t1), b = Math.max(W.zn * t0, W.zn * t1), m = LSmiara[mat] || 2, z = od || 0; partia(mat || 'mur', 0, 0).czworokat(W.r.p(a, y0, z), W.r.p(b, y0, z), W.r.p(b, y1, z), W.r.p(a, y1, z), kol === undefined ? this.kol : kol, [a / m, y0 / m, b / m, y0 / m, b / m, y1 / m, a / m, y1 / m]); }
  /* element na ścianie: t środek, y dół, z0–z1 odległość od ściany */
  el(W, mat, kol, t, y, w, h, z0, z1, o) { W.r.pudlo(mat, kol, W.zn * t, y, (z0 + z1) / 2, w, h, z1 - z0, o || {}); }
  box(mat, kol, s0, s1, b0, b1, y0, y1, o) { this.F.pudlo(mat, kol, (s0 + s1) / 2, y0, (b0 + b1) / 2, Math.abs(s1 - s0), y1 - y0, Math.abs(b1 - b0), o || {}); }
  /* bryła: s, b — zakresy; E wysokość okapu; bez — strony, których nie widać */
  bryla(o) {
    const [s0, s1] = o.s, [b0, b1] = o.b, S = { S: [s0, b0, b1], N: [s1, b0, b1], W: [b0, s0, s1], E: [b1, s0, s1] }, kol = o.kol === undefined ? this.kol : o.kol; for (const k of 'SNWE') if (!(o.bez || '').includes(k)) { const [c, a, b] = S[k]; this.mur(k, c, a, b, o.y0 || 0, o.E, kol, o.mat); if (!o.y0 && this.cok) this.mur(k, c, a, b, 0, o.cokH || this.cokH, o.cok || this.cok, o.cokM, .03); }
    if (o.h) return this.dach(s0, s1, b0, b1, o.E, o.h, o.kal || 's', o.e || ['g', 'g'], Object.assign({ kolS: kol, matS: o.mat }, o.d)); if (o.at !== undefined) this.plaski(s0, s1, b0, b1, o.E, o.at, o.kolA || 0x3a3e42); return null;
  }
  plaski(s0, s1, b0, b1, y, at, kol, kolD) { this.box('mur', kolD || 0x74716b, s0 + .1, s1 - .1, b0 + .1, b1 - .1, y - .1, y + .02); for (const [a, b, c, d] of [[s0 - .06, s1 + .06, b0 - .06, b0 + .2], [s0 - .06, s1 + .06, b1 - .2, b1 + .06], [s0 - .06, s0 + .2, b0, b1], [s1 - .2, s1 + .06, b0, b1]]) this.box('metal', kol, a, b, c, d, y - .06, y + at); }
  /* dach: kal 's' — kalenica wzdłuż ulicy, 'b' — w poprzek; e: końce od południa / od zachodu */
  dach(s0, s1, b0, b1, E, h, kal, e, o) {
    const wz = kal === 's', w = wz ? s1 - s0 : b1 - b0, d = wz ? b1 - b0 : s1 - s0, r = new RamaOs(this.C, (s0 + s1) / 2, (b0 + b1) / 2, wz ? 0 : Math.PI / 2, this.U), q = Object.assign({ kol: this.dachK, mat: this.dachM, ok: .55, og: .5, sof: this.drewno, wiatr: this.wiatr || this.drewno, rynna: this.rynna, kolS: this.kol }, o); LSdach2(this.C, r, w, d, E, h, { ...q, e });
    /* gąsiory wzdłuż kalenicy i szczytów */ return { r, w, d, E, h, m: wz ? (s0 + s1) / 2 : (b0 + b1) / 2, q };
  }
  /* okno dachowe, kolektor albo panel; str: 1 = wschód / południe, −1 = zachód / północ; x: współrzędna wzdłuż kalenicy */
  polac(D, str, x, t, w, dl, nr, kol) { LSnaPolaci(this.C, D.r, D.d, D.E, D.h, str, x - D.m, t, w, dl, nr, kol); }
  /* okno z ramą, słupkami, szybą, parapetem i opaską */
  okno(W, t, y, w, h, o) {
    o = o || {}; const n = o.n || 2, kr = o.kol === undefined ? this.okK : o.kol, g = o.gr || .075, r = W.r, x = W.zn * t, z = .045, gl = o.gl || this.szk, P = partia('szklo', 0, 0); P.czworokat(r.p(x - w / 2, y, z), r.p(x + w / 2, y, z), r.p(x + w / 2, y + h, z), r.p(x - w / 2, y + h, z), gl);
    const b = (a, c, ww, hh, z1) => r.pudlo('mur', kr, x + a, y + c, (z1 || .075) / 2, ww, hh, z1 || .075, {}); b(0, 0, w, g); b(0, h - g, w, g); b(-w / 2 + g / 2, 0, g, h); b(w / 2 - g / 2, 0, g, h); for (let i = 1; i < n; i++) b(-w / 2 + i * w / n, 0, g * 1.35, h); for (const f of o.szp || []) b(0, h * f, w, g);
    if (o.rol) r.pudlo('mur', o.rol, x, y + h * (1 - (o.rolH || .3)), .04, w - g * 2, h * (o.rolH || .3), .03, {});
    const op = o.op === undefined ? this.op : o.op; if (op) { const u = o.opw || .17, f = (a, c, ww, hh) => r.pudlo('mur', op, x + a, y + c, .055, ww, hh, .11, {}); f(0, h, w + 2 * u, u); f(-w / 2 - u / 2, o.opD === 0 ? 0 : -u, u, h + (o.opD === 0 ? 0 : u)); f(w / 2 + u / 2, o.opD === 0 ? 0 : -u, u, h + (o.opD === 0 ? 0 : u)); if (o.opD !== 0) f(0, -u, w, u); }
    if (o.par !== 0) r.pudlo('mur', o.par || 0xc9c8c3, x, y - .05, .1, w + .14, .05, .2, {});
  }
  /* segmentowa brama garażowa */
  garaz(W, t, w, h, o) { o = o || {}; const k = o.kol || 0xf2f2ef, n = o.n || 5, r = W.r, x = W.zn * t; r.pudlo('mur', odcien(k, .72), x, 0, .035, w, .045, .07, {}); for (let i = 0; i < n; i++) r.pudlo(o.mat || 'mur', odcien(k, i % 2 ? 1 : .985), x, .04 + i * h / n, .03, w, h / n - .018, .06, {}); r.pudlo('mur', odcien(k, .45), x, .03, .014, w, h, .02, {}); if (o.op) { const u = o.opw || .28, z = o.opz || .2, f = (a, c, ww, hh) => r.pudlo('mur', o.op, x + a, c, z / 2, ww, hh, z, {}); f(0, h, w + 2 * u, u); f(-w / 2 - u / 2, 0, u, h); f(w / 2 + u / 2, 0, u, h); } }
  /* drzwi wejściowe; bok: szerokość bocznych doświetli, gora: wysokość naświetla */
  drzwi(W, t, y, w, h, o) {
    o = o || {}; const r = W.r, x = W.zn * t, k = o.kol || 0xf6f6f3, bo = o.bok || 0, go = o.gora || 0, W0 = w + 2 * bo, H0 = h + go, P = partia('szklo', 0, 0); if (bo || go) { P.czworokat(r.p(x - W0 / 2, y, .045), r.p(x + W0 / 2, y, .045), r.p(x + W0 / 2, y + H0, .045), r.p(x - W0 / 2, y + H0, .045), this.szk); const f = (a, c, ww, hh) => r.pudlo('mur', o.rama || k, x + a, y + c, .045, ww, hh, .09, {}); f(0, H0 - .07, W0, .07); f(-W0 / 2 + .035, 0, .07, H0); f(W0 / 2 - .035, 0, .07, H0); if (go) f(0, h, W0, .08); if (bo) for (const s of [-1, 1]) f(s * w / 2, 0, .08, h); }
    r.pudlo('mur', k, x, y, .04, w - .04, h, .08, {}); if (o.typ === 'plyciny') for (const s of [-1, 1]) for (const [a, b] of [[.1, .36], [.52, .4]]) { r.pudlo('mur', odcien(k, .9), x + s * w * .23, y + h * a, .084, w * .36, h * b, .02, {}); r.pudlo('mur', k, x + s * w * .23, y + h * a + .05, .096, w * .36 - .09, h * b - .1, .02, {}); }
    if (o.typ === 'pasek') r.pudlo('szklo', 0x2c343a, x + w * .16, y + h * .12, .085, .16, h * .76, .012, {}); r.pudlo('metal', 0x9aa0a4, x - W.zn * (o.kl || 1) * w * .38, y + 1, .12, .035, o.poch || .16, .07, {});
  }
  /* balustrada: słupki, poręcz i szyby albo pręty */
  porecz(l, y, h, o) {
    o = o || {}; const k = o.kol || 0xb4b9bc, F = this.F; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / (o.co || 1.15))), at = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; for (let j = 0; j <= n; j++) { if (j === n && i < l.length - 1) continue; const q = at(j / n); F.pudlo('metal', k, q[0], y, q[1], .045, h, .045, {}); } this.belka([a[0], y + h, a[1]], [b[0], y + h, b[1]], .05, .045, k, 'metal'); if (o.szk !== 0) for (let j = 0; j < n; j++) { const q = at((j + .07) / n), v = at((j + .93) / n), P = partia('szybaP', 0, 0); P.czworokat(F.p(q[0], y + .1, q[1]), F.p(v[0], y + .1, v[1]), F.p(v[0], y + h - .08, v[1]), F.p(q[0], y + h - .08, q[1]), o.szk || 0xdfe9ea); } else { const m = Math.round(d / .13); for (let j = 1; j < m; j++) { const q = at(j / m); F.pudlo('metal', k, q[0], y + .05, q[1], .018, h - .05, .018, { bezGory: true }); } this.belka([a[0], y + .06, a[1]], [b[0], y + .06, b[1]], .03, .03, k, 'metal'); } }
  }
  /* belka między dwoma punktami [s, y, b] */
  belka(a, b, w, h, kol, mat) { OS.belka(this.F, a, b, w, h, kol, mat); }
  slup(s, b, y0, y1, w, kol, mat, o) { this.F.pudlo(mat || 'mur', kol, s, y0, b, w, y1 - y0, w, o || {}); }
  /* pionowe deski albo blacha na rąbek */
  pion(W, t0, t1, y0, y1, kol, mat, od) { const a = Math.min(W.zn * t0, W.zn * t1), b = Math.max(W.zn * t0, W.zn * t1), z = od === undefined ? .03 : od, r = W.r, m = LSmiara[mat || 'deska'] || 2; partia(mat || 'deska', 0, 0).czworokat(r.p(a, y0, z), r.p(b, y0, z), r.p(b, y1, z), r.p(a, y1, z), kol, [y0 / m, a / m, y0 / m, b / m, y1 / m, b / m, y1 / m, a / m]); }
  /* wielokąt na ścianie: punkty [t, y] w kolejności przeciwnej do ruchu wskazówek zegara, patrząc z zewnątrz */
  wielo(W, l, kol, mat, z, rama) { const p = l.map(q => [W.zn * q[0], q[1]]), P = partia(mat || 'szklo', 0, 0); let pole = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; pole += a[0] * b[1] - b[0] * a[1]; } if (pole < 0) p.reverse(); const f = q => W.r.p(q[0], q[1], z || .05); for (let i = 1; i < p.length - 1; i++) P.trojkat(f(p[0]), f(p[i]), f(p[i + 1]), kol, [p[0][0] / 2, p[0][1] / 2, p[i][0] / 2, p[i][1] / 2, p[i + 1][0] / 2, p[i + 1][1] / 2, p[i + 1][0] / 2, p[i + 1][1] / 2]); if (rama) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; OS.belka(W.r, [a[0], a[1], (z || .05) + .01], [b[0], b[1], (z || .05) + .01], .07, .09, rama); } }
  /* lukarna z własnym daszkiem na połaci wschodniej lub zachodniej: b0 front, b1 miejsce wejścia w dach */
  lukarna(s0, s1, b0, b1, y0, E, h, o) { const wsch = b0 > b1, W = wsch ? 'E' : 'W'; this.mur(W, b0, s0, s1, y0, E, o && o.kol); this.mur('S', s0, b0, b1, y0, E, o && o.kol); this.mur('N', s1, b0, b1, y0, E, o && o.kol); return this.dach(s0, s1, Math.min(b0, b1), Math.max(b0, b1), E, h, 'b', wsch ? ['o', 'g'] : ['g', 'o'], Object.assign({ ok: .3, og: .4, rynna: undefined, kolS: o && o.kol || this.kol }, o && o.d)); }
  /* przeszkoda, która należy do domu */
  prz(s, b, w, d) { const q = this.U.P(s, b); LSprzeszkoda(this.C, { x: q[0], z: q[1], k: this.U.k, w, d, bud: this.b.dom && this.b.dom.rodz, dom: this.b.dom }); }
  rura(W, t, y0, y1, kol) { W.r.pudlo('metal', kol || this.rynna, W.zn * t, y0, .09, .09, y1 - y0, .09, { bezGory: true }); }
  komin(s, b, y0, y1, w, d, kol, mat, o) { o = o || {}; const F = this.F; F.pudlo(mat || 'cegly', kol, s, y0, b, w, y1 - y0, d, { pw: .5, ph: .5 }); F.pudlo('mur', o.cz || 0x4a4846, s, y1, b, w + .16, .08, d + .16, {}); for (const e of o.rury || [-.2, .2]) F.pudlo('metal', 0x8b9094, s + (w > d ? e : 0), y1 + .08, b + (w > d ? 0 : e), .15, .22, .15, {}); }
  /* napis na ścianie */
  napis(W, t, y, w, h, klucz, px, f, z) { const u = LRnapis(klucz, px, Math.round(px * h / w), f), r = W.r, x = W.zn * t, e = z || .035; if (u) partia('napisy', 0, 0).czworokat(r.p(x - w / 2, y, e), r.p(x + w / 2, y, e), r.p(x + w / 2, y + h, e), r.p(x - w / 2, y + h, e), 0xffffff, [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]]); }
  numer(W, t, y, tx, kol, h, z) { h = h || .32; this.napis(W, t, y, h * 1.5, h, 'nr ' + tx + kol, 160, (g, a, b) => { g.clearRect(0, 0, a, b); g.fillStyle = kol; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${b * .92}px Arial, Helvetica, sans-serif`; g.fillText(tx, a / 2, b * .54); }, z); }
  kinkiet(W, t, y, kol) { this.el(W, 'metal', kol || 0x23272a, t, y, .12, .26, 0, .13); this.el(W, 'lampa', 0xffffff, t, y - .02, .09, .03, .02, .11); const q = W.r.p(W.zn * t, 0, 1); this.C.swiatla.push([q[0], 0, q[2], 2.4]); }
  /* płotki przeciwśniegowe nad okapem */
  sniegowe(D, str, x0, x1, kol) { for (const t of [.1, .15]) { const n = Math.ceil((x1 - x0) / 3); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n) - D.m, b = lerp(x0, x1, (i + 1) / n) - D.m, nd = D.d / 2, z = str * nd * (1 - t), y = D.E + D.h * t + .16, r = D.r; OS.belka(r, [a, y, z], [b, y, z], .03, .03, kol, 'metal'); } } for (let x = x0; x <= x1; x += .8) { const nd = D.d / 2, z = str * nd * .875, y = D.E + D.h * .125; D.r.pudlo('metal', kol, x - D.m, y, z, .03, .2, .3, {}); } }
}
/* belka o dowolnym kierunku w podanej ramie: punkty [x, y, z] */
OS.belka = (R, a, b, w, h, kol, mat) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(v => v / l), pz = Math.hypot(t[0], t[2]), s = pz > .02 ? [-t[2] / pz, 0, t[0] / pz] : [1, 0, 0], u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], zn = u[1] < 0 ? -1 : 1, P = partia(mat || 'mur', 0, 0), q = (o, i, j) => R.p(o[0] + s[0] * w / 2 * i + u[0] * zn * h / 2 * j, o[1] + s[1] * w / 2 * i + u[1] * zn * h / 2 * j, o[2] + s[2] * w / 2 * i + u[2] * zn * h / 2 * j), uv = (x, y) => [0, 0, x, 0, x, y, 0, y];
  const sc = (A, B, C, D, x, y) => { const e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2], o = R.p((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); if (n[0] * (m[0] - o[0]) + n[1] * (m[1] - o[1]) + n[2] * (m[2] - o[2]) < 0) P.czworokat(D, C, B, A, kol, uv(x, y)); else P.czworokat(A, B, C, D, kol, uv(x, y)); };
  for (const [i, j, i2, j2, m] of [[-1, 1, 1, 1, w], [1, 1, 1, -1, h], [1, -1, -1, -1, w], [-1, -1, -1, 1, h]]) sc(q(a, i, j), q(b, i, j), q(b, i2, j2), q(a, i2, j2), l / 2, m / 2); sc(q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1), .2, .2); sc(q(b, -1, -1), q(b, 1, -1), q(b, 1, 1), q(b, -1, 1), .2, .2);
};

/* ---------- pisak ogrodowy: rzeczy ustawiane w układzie osiedla ---------- */
class OSpisak {
  constructor(T, U) { OS.maty(); this.T = T; this.C = T.C; this.U = U || OS; }
  w(s, b) { return this.T.w(...this.U.P(s, b)); }
  h(s, b, n) { return this.T.h(Math.round(s * 20), Math.round(b * 20), n); }
  /* rzecz rysowana w całości przez tę komórkę mapy, w której stoi; prz: przeszkoda */
  /* razem: { drz: drzewo, na którym wisi; slup, konce, D: słupy i przęsła wiaty } — wtedy cała rzecz przewraca się naraz */
  rz(s, b, kat, f, prz, razem) {
    const q = this.U.P(s, b); if (!this.T.w(...q)) return; const R = this.T.rama(q[0], q[1], this.U.k + (kat || 0)), G = razem && { ...razem, x: q[0], z: q[1], k: R.k, l: [], miekkie: !!razem.drz, drz: razem.drz && this.U.P(...razem.drz) }; if (G) grupy.nagraj(this.C, G, () => f(R)); else f(R);
    if (prz) for (const e of Array.isArray(prz) ? prz : [prz]) { const v = R.p(e.dx || 0, 0, e.dz || 0), o = { ...e, x: v[0], z: v[2], k: R.k }; if (G) { o.grupa = G; G.l.push(o); } this.T.prz(o); }
  }
  pla(mat, l, kol, y, sk, post) { this.T.plama(mat, l.map(q => this.U.P(...q)), kol, y === undefined ? undefined : LG + y, sk, post); }
  pro(mat, s0, s1, b0, b1, kol, y, sk) { /* prostokąt, dzielony na kawałki, żeby każda komórka mapy rysowała swoje */ const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 14)), m = Math.max(1, Math.ceil(Math.abs(b1 - b0) / 14)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) this.T.plama(mat, this.U.pr(lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), lerp(b0, b1, j / m), lerp(b0, b1, (j + 1) / m)), kol, y === undefined ? undefined : LG + y, sk, 0); }
  podj(mat, l, kol, sk) { this.T.podjazd(mat, l.map(q => this.U.P(...q)), kol, sk); }
  elipsa(s, b, rs, rb, n, f) { const O = []; for (let i = 0; i < (n || 18); i++) { const a = i / (n || 18) * TAU, q = 1 + (f || 0) * Math.sin(a * 3 + s); O.push([s + Math.cos(a) * rs * q, b + Math.sin(a) * rb * q]); } return O; }
  plot(l, typ, o) { this.T.plot(l.map(q => this.U.P(...q)), typ, o); }
  zyw(l, h, g, o) { this.T.zywoplot(l.map(q => this.U.P(...q)), h, g, o); }
  ziele(l, ...r) { this.T.ziele(l.map(q => this.U.P(...q)), ...r); }
  ro(t, s, b, o) { this.T.roslina(t, ...this.U.P(s, b), o); }
  rzad(t, a, b, co, o) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / co)); for (let i = 0; i <= n; i++) { const s = lerp(a[0], b[0], i / n), q = lerp(a[1], b[1], i / n), h = this.h(s, q, 3), g = this.h(s, q, 4), roz = o.roz || 0; this.ro(t, s + (h - .5) * roz, q + (g - .5) * roz, { ...o, s: (o.s || 1) * (.92 + .16 * h), sy: (o.sy || o.s || 1) * (.9 + .2 * g) }); } }
  /* czarna latarnia osiedlowa: cokół, smukły słup, szklany walec i płaski talerz */
  latarnia(s, b) { this.rz(s, b, 0, R => { const K = 0x1b1e20; R.walec('metal', K, 0, -.1, 0, .13, .16, .35, 10); R.walec('metal', K, 0, .25, 0, .075, .1, .55, 10); R.walec('metal', K, 0, .8, 0, .1, .1, .07, 10); R.walec('metal', K, 0, .87, 0, .035, .05, 2.75, 8); R.walec('metal', K, 0, 2.2, 0, .06, .06, .06, 8); R.walec('metal', K, 0, 3.62, 0, .13, .07, .1, 10); R.walec('lampa', 0xffffff, 0, 3.72, 0, .11, .11, .34, 10); for (const a of [0, 1, 2]) R.pudlo('metal', K, Math.cos(a * 2.09) * .125, 3.72, Math.sin(a * 2.09) * .125, .016, .36, .016, { bezGory: true }); R.walec('metal', K, 0, 4.06, 0, .1, .4, .05, 14); R.walec('metal', K, 0, 4.11, 0, .03, .1, .12, 8); const q = R.p(0, 0, 0); this.C.swiatla.push([q[0], 0, q[2], 6]); }, { r: .13, h: 4.2, zas: .5 }); }
  /* niska lampa ogrodowa z nierdzewnej rurki */
  slupek(s, b) { this.rz(s, b, 0, R => { R.walec('metal', 0xaeb2b3, 0, -.05, 0, .04, .04, .6, 8); R.walec('lampa', 0xffffff, 0, .55, 0, .038, .038, .1, 8); R.walec('metal', 0xc4c8c9, 0, .65, 0, .045, .045, .025, 8); }, { r: .06, h: .7 }); }
  /* szafka: przyłącze, gaz, woda */
  szafka(s, b, w, h, d, kol, kat, o) { o = o || {}; this.rz(s, b, kat || 0, R => { R.pudlo('mur', odcien(kol, .72), 0, -.1, 0, w - .04, .24, d - .04, {}); R.pudlo('mur', kol, 0, .14, 0, w, h - .14, d, {}); R.pudlo('mur', odcien(kol, .9), 0, h, 0, w + .06, .05, d + .06, {}); const n = o.n || 1; for (let i = 0; i < n; i++) { R.pudlo('mur', odcien(kol, 1.05), -w / 2 + (i + .5) * w / n, .2, d / 2 + .006, w / n - .05, h - .28, .012, {}); R.pudlo('metal', 0x4a4e52, -w / 2 + (i + .9) * w / n, h * .55, d / 2 + .02, .03, .09, .02, {}); } }, { w, d, h, stos: .5, tw: 0, kol }); }
  /* okrągły głaz lub kula */
  kula(s, b, r, kol, spl) { this.rz(s, b, 0, R => { const P = partia('mur', 0, 0), n = 10, m = 6; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const f = (a, c) => { const u = a / n * TAU, v = (c / m - .5) * Math.PI; return R.p(Math.cos(u) * Math.cos(v) * r, (Math.sin(v) + .8) * r * (spl || 1), Math.sin(u) * Math.cos(v) * r); }; P.czworokat(f(i + 1, j), f(i, j), f(i, j + 1), f(i + 1, j + 1), kol); } }, r > .3 ? { r: r * .8, h: r * 1.6, stos: .5 } : { r, h: r }); }
  belka(R, a, b, w, h, kol, mat) { OS.belka(R, a, b, w, h, kol, mat); }
  /* zaparkowane auto; typ: numer modelu z L_TYPY */
  auto(s, b, k, typ) { const [x, z] = this.U.P(s, b); this.T.auto(x, z, this.U.k + k, typ); }
  /* brama: str −1 posesja po zachodniej, 1 po wschodniej stronie; otwiera się dopiero przed autem, które w nią skręca */
  brama(typ, s0, s1, b, str, h, o) { o = o || {}; const l = s1 - s0, q = this.U.P(s0, b), e = this.U.P(s1, b), c = this.U.P((s0 + s1) / 2, b + str * 4.4), t = { srodek: c, typ, R: 7.2, powt: 1 }; if (o.dwa) this.T.brama({ ...t, skrzydla: [[...q, this.U.k, l / 2 - .02, str * Math.PI / 2 * .97, h], [...e, this.U.k + Math.PI, l / 2 - .02, -str * Math.PI / 2 * .97, h]] }); else this.T.brama({ ...t, przesuw: (o.w || 1) * l * .96, skrzydla: [[...this.U.P(s0, b + str * .13), this.U.k, l, 0, h]] }); }
  /* kilka drzew w stałych, przypadkowych miejscach prostokąta */
  las(s0, s1, b0, b1, ile, typy, o) { o = o || {}; for (let i = 0; i < ile; i++) { const n = Math.ceil(Math.sqrt(ile * Math.abs((s1 - s0) / (b1 - b0)))), m = Math.ceil(ile / n), a = i % n, c = Math.floor(i / n), h = j => this.h(s0 + i * 1.7, b0 + i * 2.3, j), s = lerp(s0, s1, (a + .15 + .7 * h(1)) / n), b = lerp(b0, b1, (c + .15 + .7 * h(2)) / m); if (o.nie && o.nie(s, b)) continue; const t = typy[Math.floor(h(3) * typy.length)], q = (o.s || 1) * (.8 + .45 * h(4)); this.ro(t, s, b, { s: q, sy: q * (.9 + .3 * h(5)) * (o.sy || 1) }); } }
  /* zwarta tuja: trzy obrócone krzewy jeden w drugim */
  tuja(s, b, h, r, c) { for (let i = 0; i < 3; i++) this.ro('tuja', s + (i % 2) * .09 - .04, b + (i >> 1) * .1 - .05, { s: r / .56 * (1 - i * .12), sy: h / 3.5 * (1 - i * .13), a: i * 2.1 + s, c: c || [.7, .8, .68] }); }
  tuje(a, b, co, h, r, c) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / co)); for (let i = 0; i <= n; i++) { const s = lerp(a[0], b[0], i / n), q = lerp(a[1], b[1], i / n); this.tuja(s, q, h * (.88 + .22 * this.h(s, q, 6)), r * (.92 + .14 * this.h(s, q, 7)), c); } }
  dom(l, h, rysuj, o) { this.T.budynek({ p: l.map(q => this.U.P(...q)), h, rd: 0, o: { rysuj, ...o } }); }
  /* krawężnik wzdłuż łamanej */
  kraw(l, kol) { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 6)); for (let j = 0; j < n; j++) { const s = lerp(a[0], b[0], (j + .5) / n), q = lerp(a[1], b[1], (j + .5) / n); this.rz(s, q, Math.atan2(b[1] - a[1], b[0] - a[0]), R => R.pudlo('mur', kol || 0xbcbab2, 0, -.12, 0, d / n, .2, .13, {})); } } }
  /* skraj drogi: piach schodzący z pobocza na asfalt; str 1 albo −1 mówi, po której stronie łamanej jest pobocze */
  brzeg(l, str, kol) { for (let i = 1; i < l.length; i++) { const [a, c] = [l[i - 1], l[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(d / 3)), k = Math.atan2(c[1] - a[1], c[0] - a[0]), f = (x, z, y) => [x, y, z * str]; for (let j = 0; j < n; j++) { const m = (j + .5) / n, s = lerp(a[0], c[0], m), b = lerp(a[1], c[1], m), L = d / n / 2 + .02, u = v => -.14 - .22 * this.h(Math.round((a[0] + (c[0] - a[0]) * v) * 10), Math.round((a[1] + (c[1] - a[1]) * v) * 10), 4), K = odcien(kol || 0xa89f8e, .9 + .16 * this.h(s, b, 5)); this.rz(s, b, k, R => { const P = partia('zwir', 0, 0), a0 = u(j / n), a1 = u((j + 1) / n); /* stromy brzeg, a za nim płaski pasek, spod którego nie wystaje teren */ for (const [c0, c1, d0, d1, y0, y1] of [[a0, a1, .05, .05, -.088, .026], [.05, .05, .3, .3, .026, .03]]) { const q = [f(-L, c0, y0), f(L, c1, y0), f(L, d1, y1), f(-L, d0, y1)].map(v => R.p(...v)), w = [s - L, c0, s + L, c1, s + L, d1, s - L, d0].map(v => v / 2.4); if (str < 0) P.czworokat(q[0], q[1], q[2], q[3], K, w, [0, 1, 0]); else P.czworokat(q[1], q[0], q[3], q[2], K, [w[2], w[3], w[0], w[1], w[6], w[7], w[4], w[5]], [0, 1, 0]); } }); } } }
  /* kałuża i mokra plama */
  kaluza(s, b, rs, rb, y) { y = y || 0; const n = 28, q = a => 1 + .16 * Math.sin(a * 3 + s) + .07 * Math.sin(a * 5 + b) + .04 * Math.sin(a * 9 + s * b); this.pla('lata', Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [s + Math.cos(a) * rs * q(a) * 1.13, b + Math.sin(a) * rb * q(a) * 1.13]; }), 0xc2bdb6, -.09 + y, 4, 0); this.rz(s, b, 0, R => { const P = partia('szklo', 0, 0), f = i => { const a = i / n * TAU; return R.p(Math.cos(a) * rs * q(a), -.045 + y, Math.sin(a) * rb * q(a)); }; for (let i = 0; i < n; i++) P.trojkat(f(i + 1), f(i), R.p(0, -.045 + y, 0), 0x66717a); }); }
}
/* na zdjęciach osiedle leży płasko po obu stronach ulicy, a ulica łagodnie opada na północ */
{
  const L = [[-110, 233.4], [-81, 232.27], [-60, 231.12], [-40, 229.86], [-18, 228.5], [-8, 227.85], [0, 227.4], [12, 226.95], [30, 226.45], [60, 225.75], [90, 225.12], [120, 224.49], [160, 224.01], [200, 223.69], [250, 223.45], [300, 223.2], [400, 223]], g = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  WYS.rowne.push((x, z, h) => { const dx = x - 10255.9, dz = z + 6673.5; if (Math.abs(dx) > 420 || Math.abs(dz) > 420) return h; const [s, b] = OS.sb(x, z), w = g(-92, -58, s) * g(385, 335, s) * g(-88, -52, b) * g(96, 56, b); if (w <= 0) return h; let i = 1; while (i < L.length - 1 && L[i][0] < s) i++; const [a, c] = [L[i - 1], L[i]], y = lerp(a[1], c[1], (s - a[0]) / (c[0] - a[0])); return lerp(h, y, w); });
}
