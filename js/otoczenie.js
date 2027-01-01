/* ============================================================
   ODGŁOSY OTOCZENIA — liczone na żywo, bez żadnych nagrań:
   ptaki, świerszcze i koniki polne, wiatr, szum miasta, mijające auta
   oraz szelest zboża pod autem. Zależą od miejsca, pory dnia i pogody.
   ============================================================ */
'use strict';
const otoczenie = {
  B: {}, t: 0, nast: 2, badaj: 0, M: { las: 0, pole: 0, miasto: 0, uprawa: 0 }, glosy: [],
  /* nuta: [początek, długość, częstotliwość od, do, głośność, ile wtóruje druga harmoniczna] */
  nuty: {
    sikorka(L) { const N = [], f = L(.94, 1.06), n = Math.round(L(3, 6)); for (let i = 0; i < n; i++) N.push([i * .36, .1, 5150 * f, 5300 * f, .8, .05], [i * .36 + .15, .13, 3950 * f, 3820 * f, 1, .08]); return N; },
    zieba(L) { const N = [], f = L(.93, 1.07); let t = 0; for (let i = 0; i < 13; i++) { const q = i / 12, F = lerp(5200, 2900, q) * f, d = lerp(.055, .095, q); N.push([t, d, F + 700, F - 400, .5 + .5 * q, .08]); t += d + lerp(.05, .03, q); } N.push([t + .02, .09, 2700 * f, 4700 * f, 1, .1], [t + .12, .16, 4600 * f, 2700 * f, 1, .1]); return N; },
    kos(L) { const N = []; let t = 0, F = L(1900, 2400); for (let i = 0, n = Math.round(L(4, 7)); i < n; i++) { const d = L(.14, .32), G = kl(F * L(.72, 1.34), 1550, 3000); N.push([t, d, F, G, 1, .16]); t += d + L(.02, .09); F = G * L(.86, 1.14); } for (let i = 0; i < 6; i++) { N.push([t, .05, L(4200, 6200), L(4200, 6200), .22, 0]); t += L(.06, .09); } return N; },
    wrobel(L) { const N = []; let t = 0; for (let i = 0, n = Math.round(L(4, 9)); i < n; i++) { const f = L(.9, 1.12); N.push([t, .05, 3300 * f, 4900 * f, .8, .35], [t + .045, .06, 4900 * f, 3000 * f, 1, .35]); t += L(.24, .62); } return N; },
    skowronek(L) { const N = []; let t = 0; while (t < 5.2) { const F = L(3100, 6200), G = F * L(.78, 1.25), d = L(.035, .085), n = Math.round(L(2, 7)), o = d + L(.012, .04); for (let i = 0; i < n; i++) N.push([t + i * o, d, F, G, L(.55, 1), .06]); t += n * o + L(.01, .05); } return N; },
    kukulka(L) { const N = [], f = L(.95, 1.05); for (let i = 0, n = Math.round(L(4, 8)); i < n; i++) N.push([i * 1.28, .17, 668 * f, 655 * f, 1, .1], [i * 1.28 + .34, .27, 545 * f, 528 * f, .95, .1]); return N; },
    sierpowka(L) { const N = [], f = L(.93, 1.07); for (let i = 0, n = Math.round(L(3, 5)); i < n; i++) { const t = i * 1.75; N.push([t, .2, 470 * f, 500 * f, .6, .14], [t + .27, .52, 530 * f, 505 * f, 1, .16], [t + .93, .24, 485 * f, 455 * f, .6, .14]); } return N; }
  },
  nagraj(nazwa, L) { /* z listy nut robi gotowy dźwięk z lekkim pogłosem otwartej przestrzeni */
    const C = dzwiek.ctx, N = this.nuty[nazwa](L), R = C.sampleRate, kon = N.reduce((a, n) => Math.max(a, n[0] + n[1]), 0) + .6, b = C.createBuffer(1, Math.ceil(kon * R), R), d = b.getChannelData(0); for (const [t0, dl, f0, f1, g, h] of N) { let fa = 0; const a = Math.floor(t0 * R), n = Math.floor(dl * R); for (let i = 0; i < n; i++) { const q = i / n, e = Math.sin(Math.PI * Math.pow(q, .8)); fa += TAU * lerp(f0, f1, q) / R; d[a + i] += (Math.sin(fa) + h * Math.sin(fa * 2)) * e * g; } }
    for (const [o, g] of [[.083, .2], [.151, .13], [.237, .08]]) { const p = Math.floor(o * R); for (let i = d.length - 1; i >= p; i--) d[i] += d[i - p] * g; } return b;
  },
  cykady(nocne) { /* pętla bez szwu: nocne świerszcze albo dzienne koniki polne */
    const C = dzwiek.ctx, R = C.sampleRate, D = nocne ? 4 : 5, b = C.createBuffer(1, D * R, R), d = b.getChannelData(0), los = _lcg(nocne ? 321 : 987), L = (x, y) => x + los() * (y - x); if (nocne) for (const [f, co, g, prz] of [[4350, .5, 1, 0], [4710, .571, .6, .19], [4080, .4, .42, .31]]) for (let t = prz; t < D - .12; t += co) for (let p = 0; p < 4; p++) { const a = Math.floor((t + p * .026) * R), n = Math.floor(.019 * R); for (let i = 0; i < n; i++) d[a + i] += Math.sin(TAU * f * i / R) * Math.sin(Math.PI * i / n) * g * .5; }
    else for (let t = .1; t < D - .8; t += L(.5, 1.1)) { const dl = L(.25, .6), g = L(.25, 1), a = Math.floor(t * R), n = Math.floor(dl * R); let y = 0, w0 = 0; for (let i = 0; i < n; i++) { const w = los() * 2 - 1; y = .2 * y + w - w0; w0 = w; d[a + i] += y * .3 * g * Math.sin(Math.PI * i / n) * (.5 + .5 * Math.sin(TAU * 46 * i / R)); } } return b;
  },
  start() {
    const C = dzwiek.ctx; if (this.ctx === C || !C) return; this.ctx = C; const petla = (buf, f) => { const s = C.createBufferSource(), g = C.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; let w = s; for (const [t, fr, q] of f) { const F = C.createBiquadFilter(); F.type = t; F.frequency.value = fr; if (q) F.Q.value = q; w.connect(F); w = F; } w.connect(g); s.start(); return { g, f: w }; };
    this.zew = C.createBiquadFilter(); this.zew.type = 'lowpass'; this.zew.frequency.value = 15000; this.zew.connect(dzwiek.wy); const na = p => { p.g.connect(this.zew); return p; }; this.wiatr = na(petla(dzwiek.szum, [['lowpass', 420]])); this.miasto = na(petla(dzwiek.szum, [['lowpass', 150]])); this.szelest = na(petla(dzwiek.szum, [['highpass', 1800], ['bandpass', 3600, .5]])); this.noc = na(petla(this.cykady(true), [])); this.koniki = na(petla(this.cykady(false), [['highpass', 3800]]));
    this.glosy = [0, 1].map(() => { const p = petla(dzwiek.szum, [['bandpass', 700, .55]]), P = C.createStereoPanner ? C.createStereoPanner() : null; if (P) { p.g.connect(P); P.connect(this.zew); } else p.g.connect(this.zew); return Object.assign(p, { P, kto: null }); }); this.nast = 1.5;
  },
  /* jak tu jest: las, pole czy środek miasta */
  miejsce(x, z) {
    const M = { las: 0, pole: 0, miasto: 0, uprawa: 0 }, lz = gra.mod === lodz, ek = gra.mod === ekspres; if (gra.mod && !lz && !ek) { M.miasto = .5; return M; } const pr = [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22], [16, 16], [-16, -16]];
    for (const [a, b] of pr) { const T = lz ? LStrawa(x + a, z + b) : ek ? trawaE(x + a, z + b) : wysTerenu(x + a, z + b); if (T && T.las > .5) M.las += 1 / pr.length; } const U = lz ? LSuprawa(x, z) : ek ? uprawaE(x, z) : uprawaMiasta(x, z); M.uprawa = U ? 1 : 0; if (ek) { M.pole = 1 - M.las; return M; }
    if (lz) { const C = lodz.komorka(x, z), n = C && C.domy ? C.domy.size : 0; M.miasto = kl((n - 10) / 40, 0, 1); M.pole = kl(1 - n / 14, 0, 1) * (1 - M.las); } else { const s = strefa(x, z); M.miasto = s === 'las' || s === 'pole' ? 0 : .75; M.pole = s === 'pole' ? 1 - M.las : 0; } return M;
  },
  ptaki() { const M = this.M, r = Math.random(); return M.las > .2 ? (r < .22 ? 'kukulka' : r < .5 ? 'zieba' : r < .75 ? 'sikorka' : 'kos') : M.pole > .5 ? (r < .5 ? 'skowronek' : r < .7 ? 'sikorka' : r < .86 ? 'kos' : 'kukulka') : r < .48 ? 'wrobel' : r < .68 ? 'sierpowka' : r < .85 ? 'sikorka' : 'kos'; },
  zaspiewaj(co, gl) { const C = this.ctx, k = co + (Math.random() * 3 | 0), b = this.B[k] || (this.B[k] = this.nagraj(co, (a, e) => a + Math.random() * (e - a))), s = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(), P = C.createStereoPanner ? C.createStereoPanner() : null, dal = Math.random(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = co === 'kukulka' || co === 'sierpowka' ? 1500 : lerp(9000, 4200, dal); g.gain.value = gl * lerp(1, .3, dal) * (co === 'kukulka' ? 1.5 : co === 'skowronek' ? .6 : 1); s.connect(f); f.connect(g); if (P) { P.pan.value = losuj(-.85, .85); g.connect(P); P.connect(this.zew); } else g.connect(this.zew); s.start(); this.ost = co; },
  krok(dt) {
    if (!dzwiek.ctx || !gracz) return; this.start(); const C = this.ctx, g = gracz, T = C.currentTime, s = (p, v, w) => p.setTargetAtTime(v, T, w || .25), V = Math.abs(g.v); this.t += dt; if (this.t > this.badaj) { this.badaj = this.t + .45; this.M = this.miejsce(g.x, g.z); }
    const M = this.M, snieg = pogoda.rodzaj === 'snieg', zle = pogoda.rodzaj === 'burza' || pogoda.rodzaj === 'deszcz', mgla = pogoda.rodzaj === 'mgla', srodek = gra.kamera === 'kabina' && !g.pieszo, cicho = g.pieszo ? 1 : kl(1 - V / 26, .12, 1), zielen = Math.max(M.las, M.pole), wysoko = kl((g.wys || 0) / 40, 0, 1);
    s(this.zew.frequency, srodek ? 1500 : 15000); s(this.wiatr.g.gain, (snieg ? .05 : .03) * (.55 + .45 * Math.sin(this.t * .31) * Math.sin(this.t * .83 + 1)) * (.4 + .6 * zielen + 1.4 * wysoko)); s(this.miasto.g.gain, .013 * M.miasto * (pogoda.noc ? .55 : 1)); s(this.noc.g.gain, (pogoda.noc || pogoda.zachod) && !zle && !snieg ? (pogoda.noc ? .022 : .009) * (.15 + zielen) * cicho : 0, .8); s(this.koniki.g.gain, !pogoda.noc && !zle && !snieg && !mgla ? .05 * M.pole * cicho : 0, .8); s(this.szelest.g.gain, M.uprawa && !snieg && !g.heli && (g.wys || 0) < 1.5 ? Math.min(.16, V * .016) : 0, .08);
    this.nast -= dt; if (this.nast <= 0) { const ile = pogoda.noc ? 0 : zle ? .04 : snieg ? .2 : mgla ? .5 : sezon.jest === 'jesien' ? .4 : 1; this.nast = losuj(1.6, 5.5) / Math.max(.25, .45 + M.las + .5 * M.pole); if (ile && Math.random() < ile && this.wolno !== false) this.zaspiewaj(snieg ? (Math.random() < .6 ? 'wrobel' : 'sikorka') : pogoda.zachod && Math.random() < .6 ? 'kos' : this.ptaki(), .085 * cicho * (srodek ? .6 : 1)); }
    this.mijane(dt, g, s);
  },
  /* szum aut, które mnie mijają: z właściwej strony, wyżej gdy się zbliżają, niżej gdy się oddalają */
  mijane(dt, g, s) {
    const A = [], E = kamera.matrixWorld.elements; const dod = (q, x, z, vx, vz) => { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d > 34) return; const wx = vx - Math.cos(g.k) * g.v, wz = vz - Math.sin(g.k) * g.v, w = Math.hypot(wx, wz); if (w < 3) return; A.push({ q, d, w, zbl: -(dx * wx + dz * wz) / (d || 1), pan: kl((dx * E[0] + dz * E[2]) / Math.max(5, d), -1, 1), m: (1 - d / 34) ** 2 * Math.min(1, w / 26) * (q.rodzaj === 'ciezarowka' || q.rodzaj === 'autobus' ? 1.5 : 1) }); };
    for (const q of ruch.auta) if (!q.wrak) dod(q, q.x, q.z, Math.cos(q.k) * q.v, Math.sin(q.k) * q.v); if (gra.mod === ekspres && EKS.os) for (const q of ekspres.przeciw || []) { const p = q.G.position, k = Math.PI - q.G.rotation.y; if (Math.abs(p.x - g.x) < 36) dod(q, p.x, p.z, -Math.abs(Math.cos(k)) * q.v, 0); } A.sort((a, b) => b.m - a.m); const naj = A.slice(0, 2);
    for (const G of this.glosy) { let a = naj.find(w => w.q === G.kto); if (!a) { a = naj.find(w => !this.glosy.some(o => o.kto === w.q)); G.kto = a ? a.q : null; } s(G.g.gain, a ? .34 * a.m : 0, .06); if (a) { s(G.f.frequency, (430 + a.w * 17) * (343 / (343 - kl(a.zbl, -90, 90))) * (pogoda.mokro ? 1.7 : 1), .05); if (G.P) s(G.P.pan, a.pan * .9, .05); } }
  }
};
