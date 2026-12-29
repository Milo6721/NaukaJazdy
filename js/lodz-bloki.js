/* ============================================================
   OSIEDLA Z WIELKIEJ PŁYTY (Retkinia, Teofilów, Widzew…):
   klatki schodowe z daszkiem, balkony, pasy koloru po dociepleniu,
   numery na szczytach, place zabaw i strzałki na pasach.
   ============================================================ */
'use strict';
/* pudełko przy ścianie a→c: s wzdłuż od punktu u, w od ściany */
function LSprzySc(M, a, c, u) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]), tx = (c[0] - a[0]) / l, tz = (c[1] - a[1]) / l, q = (s, w, y) => [a[0] + tx * (u + s) + tz * w, y, a[1] + tz * (u + s) - tx * w];
  return (s0, s1, w0, w1, y0, y1, kol, dol) => { M.czworokat(q(s0, w0, y1), q(s1, w0, y1), q(s1, w1, y1), q(s0, w1, y1), odcien(kol, 1.04), undefined, [0, 1, 0]); if (dol) M.czworokat(q(s1, w0, y0), q(s0, w0, y0), q(s0, w1, y0), q(s1, w1, y0), odcien(kol, .72), undefined, [0, -1, 0]); M.czworokat(q(s1, w1, y0), q(s0, w1, y0), q(s0, w1, y1), q(s1, w1, y1), kol); M.czworokat(q(s0, w1, y0), q(s0, w0, y0), q(s0, w0, y1), q(s0, w1, y1), odcien(kol, .9)); M.czworokat(q(s1, w0, y0), q(s1, w1, y0), q(s1, w1, y1), q(s1, w0, y1), odcien(kol, .9)); };
}
const LSodsun = (a, c, w) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), x = (c[1] - a[1]) / l * w, z = -(c[0] - a[0]) / l * w; return [[a[0] + x, a[1] + z], [c[0] + x, c[1] + z]]; };
/* długa ściana bloku: od wejść klatki, z drugiej strony balkony; o: { f, hp, H, kol, pas, wejscia } */
function LSblokBok(C, a, c, l, o) {
  const { X, Z } = C, { f, hp, H, kol, pas } = o, M = partia('mur', X, Z), nis = zapis.ust.jakosc === 'niska', kl2 = odcien(pas, .82);
  if (o.wejscia) {
    const [a1, c1] = LSodsun(a, c, .1); for (let u = 6.4; u < l - 4; u += 12.8) { const B = LSprzySc(M, a, c, u);
      B(-1.3, 1.3, 0, .1, 2.9, H - .15, pas); for (let y = 1; y < f; y++) LSnaScianie('okno2', a1, c1, u, 1 + y * hp - hp / 2 + .55, 1.5, 1.15, 0xffffff, X, Z);
      LSnaScianie('drzwi', a, c, u, .16, 1.7, 2.3, 0xaab4ba, X, Z); B(-1.75, 1.75, 0, 1.75, 2.68, 2.9, kl2, true); B(-1.75, -1.55, 0, 1.55, 0, 2.68, odcien(kol, .94)); if (!nis) B(1.55, 1.75, 0, 1.55, 0, 2.68, odcien(kol, .94)); B(-1.55, 1.55, 0, 1.9, 0, .16, 0xa7a59f); }
    return;
  }
  const co = nis ? 12.8 : 6.4, [a2, c2] = LSodsun(a, c, 1.02); let nr = 0; for (let u = nis ? 6.4 : 3.2; u < l - 2; u += co, nr++) { const B = LSprzySc(M, a, c, u), kb = nr % 2 ? odcien(kol, .84) : pas; for (let y = 1; y < f; y++) { const yb = 1 + y * hp, h = LPlos(a[0] + u, a[1], y); B(-1.45, 1.45, 0, 1.05, yb - .14, yb + .98, kb, true); if (!nis && h < .22) LSnaScianie('okno2', a2, c2, u, yb + .98, 2.86, hp - 1.14, 0xe8eef0, X, Z); } }
}
/* szczyt bez okien: jeden z czterech wzorów docieplenia i miejsce na numer */
function LSblokSzczyt(C, b, a, c, l, o) {
  const { H, kol, pas, wzor } = o, X = C.X, Z = C.Z, M = partia('mur', X, Z), B = LSprzySc(M, a, c, 0), k2 = odcien(pas, 1.12), w = l;
  if (wzor === 0) B(w * .32, w * .68, 0, .04, 1, H - .1, pas); else if (wzor === 1) { B(0, w * .5, 0, .04, 1, H - .1, pas); } else if (wzor === 2) { for (let y = 1 + o.hp; y < H - 1; y += o.hp * 2) B(0, w, 0, .04, y, Math.min(H - .1, y + o.hp), Math.round((y - 1) / o.hp) % 4 === 1 ? pas : k2); } else { B(w * .12, w * .42, 0, .04, 1, H - .1, pas); B(w * .42, w * .56, 0, .04, 1, H - .1, k2); }
  if (b.nr) { if (!C.szczyty) C.szczyty = new Map(); if (!C.szczyty.has(b.nr)) C.szczyty.set(b.nr, []); C.szczyty.get(b.nr).push([a, c, l, H]); }
}
/* duże numery malowane na szczytach; numer z prawdziwego adresu */
function LSnumerSzczyt(C, P, nr, n, dy) {
  const l = C.szczyty && C.szczyty.get(nr); if (!l) return; C.szczyty.delete(nr); if (n.length > 5) return; const K = L_NUM.K;
  for (const [a0, c0, d, H] of l) { const [a, c] = LSodsun(a0, c0, .07), h = Math.min(2, H * .16), w = h * .74; if (n.length * w > d * .9) continue; let s = d / 2 - n.length * w / 2; const y = H - 1 - h, q = (u, v) => { const x = lerp(a[0], c[0], u / d), z = lerp(a[1], c[1], u / d); return [x, v + dy(x, z), z]; }; for (const zn of [...n].reverse()) { const i = Math.max(0, L_NUM.zn.indexOf(zn)); P.czworokat(q(s + w, y), q(s, y), q(s, y + h), q(s + w, y + h), 0xffffff, [(i * K + 3) / 2048, .05, ((i + 1) * K - 3) / 2048, .05, ((i + 1) * K - 3) / 2048, .95, (i * K + 3) / 2048, .95]); s += w; } }
}
function LSobrazSzczytow() {
  if (L_NUM.d) return L_NUM.d; const c = plotno(2048, 64), g = c.getContext('2d'), K = L_NUM.K; g.fillStyle = '#262b31'; g.font = "700 62px 'Barlow Semi Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; [...L_NUM.zn].forEach((z, i) => { g.save(); g.beginPath(); g.rect(i * K, 0, K, 64); g.clip(); g.fillText(z, i * K + K / 2, 36); g.restore(); });
  const D = g.getImageData(0, 0, 2048, 64), d = D.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 38; d[i + 1] = 43; d[i + 2] = 49; d[i + 3] = 1; } g.putImageData(D, 0, 0); const t = tekstura(c, false); t.premultiplyAlpha = false; return L_NUM.d = new THREE.MeshLambertMaterial({ map: t, alphaTest: .4 });
}

/* ---------- strzałki na pasach przed skrzyżowaniem (P-8) ---------- */
/* dokąd można pojechać z końca ulicy; krótkie odcinki wewnątrz skrzyżowania są pomijane */
function LSkierunki(e, zw) {
  const o = { l: false, s: false, p: false }, k0 = LSjazda(e, zw, e.L).k, byly = new Set([e]);
  const idz = (f, zf, dr) => { for (const [g, zg] of LSwyj(LSkoniec(f, zf), f)) { if (g.kl > 5 || byly.has(g)) continue; const D = dr + g.L; if (g.L < 34 && D < 62 && LSkoniec(g, zg).st.length > 2 && dr < 45) { byly.add(g); idz(g, zg, D); byly.delete(g); continue; } const d = kat(LSjazda(g, zg, Math.min(12, g.L)).k - k0); if (Math.abs(d) < .62) o.s = true; else if (Math.abs(d) < 2.5) o[d > 0 ? 'p' : 'l'] = true; } }; idz(e, zw, 0); return o;
}
function LSstrzalka(P, e, zw, s, b, k) {
  const q = LSjazda(e, zw, s, b), y = (e.h ? LSwys(e, zw > 0 ? s : e.L - s) : 0) + .013, c = Math.cos(q.k), z = Math.sin(q.k), f = (u, v) => [q.x + c * u - z * v, y, q.z + z * u + c * v], cz = (...l) => { P.czworokat(...l.map(v => f(...v)), 0xf1f1ea, undefined, [0, 1, 0]); P.b.push(0, -1, 0, -1, 0, -1, 0, -1); };
  /* wszystkie wierzchołki w kolejności widzianej z góry */
  cz([-5, -.08], [-5, .08], [k.s ? -1.5 : -2.6, .08], [k.s ? -1.5 : -2.6, -.08]); if (k.s) cz([-1.5, -.34], [-1.5, .34], [0, 0], [0, 0]);
  for (const [w, zn] of [[k.p, 1], [k.l, -1]]) if (w) { const t = (...l) => cz(...(zn > 0 ? l : l.map(v => [v[0], -v[1]]).reverse())); t([-3.6, .06], [-2.9, .42], [-2.6, .3], [-3.1, .06]); t([-2.3, .12], [-3.16, .56], [-2.02, .98], [-2.02, .98]); }
}
function LSstrzalki(C, P, wK, zeb) {
  for (const e of C.kr) for (const zw of [1, -1]) {
    if (zw < 0 && e.jedno || e.rondo || e.kl > 4 || e.w < 1.6) continue; const sy = e.syg[zw > 0 ? 1 : 0], dwa = e.dwa, w = LSkoniec(e, zw); if (!sy && !(dwa && w.st.length > 2) || w.rondo) continue; const kon = sy ? sy.s : e.L - e.S[zw > 0 ? 1 : 0], p0 = e.S[zw > 0 ? 0 : 1] + 6; if (kon - p0 < 12) continue;
    const k = LSkierunki(e, zw), ile = +k.l + +k.s + +k.p; if (!ile || !dwa && ile > 2) continue; const pas = dwa ? [[e.w / 2, ile > 1 ? { p: k.p, s: k.s, l: !k.p && !k.s } : k], [-e.w / 2, ile > 1 ? { l: k.l, s: k.s || !k.l, p: false } : k]] : [[e.jedno ? 0 : e.w / 2, k]]; if (dwa && !k.s && k.l && k.p) pas[1][1] = { l: true };
    for (const d of [5, 27, 49]) { const s = kon - d; if (s - 5 < p0) break; const m = zw > 0 ? s : e.L - s; if (!wK(e, m) || zeb(e, m)) continue; const q = LSat(e, m); if (LRpusto(q.x, q.z, 'linia')) continue; for (const [b, kk] of pas) LSstrzalka(P, e, zw, s, b, kk); }
  }
}

/* ---------- place zabaw między blokami ---------- */
/* szuka wolnego trawnika 15 × 11 m; wybór zależy tylko od mapy, więc każdy gracz ma plac w tym samym miejscu */
function LSmiejscePlacu(C) {
  if (!C.bazy || C.bazy.filter(b => b.rd === 1 && b.h > 9).length < 3) return null; const B = [...C.domy || []].filter(d => d.rodz === 2); if (!B.length) return null; let naj = null, oc = 1e9; const pola = [C.jezd, C.serw, C.chod, C.row || [], C.woda, C.lasy, C.polne || []];
  const wolne = (x, z) => !pola.some(t => t.some(p => LSwPolu(p, x, z))) && !C.zaj(x, z, 1.1) && !B.some(d => wWieloboku(d.p, x, z));
  for (let i = 0; i < 27; i++) for (let j = 0; j < 27; j++) { const x = C.X + 21 + i * 8, z = C.Z + 21 + j * 8; if (!wolne(x, z) || LRpusto(x, z, 'drzewo')) continue; let d0 = 1e9, D = null; for (const d of B) { const m = Math.hypot(d.x - x, d.z - z); if (m < d0) { d0 = m; D = d; } } if (d0 > 75) continue; const o = Math.abs(d0 - 26) + LPlos(x, z, 4) * 14; if (o >= oc) continue; const c = Math.cos(D.k), s = Math.sin(D.k); let ok = true; for (let u = -8; u <= 8 && ok; u += 2) for (let v = -6; v <= 6; v += 2) if (!wolne(x + c * u - s * v, z + s * u + c * v)) { ok = false; break; } if (ok) { oc = o; naj = { x, z, k: D.k, c, s }; } }
  return naj;
}
const LSnaPlacu = (C, x, z) => { const p = C.placyk; if (!p) return false; const u = (x - p.x) * p.c + (z - p.z) * p.s, v = -(x - p.x) * p.s + (z - p.z) * p.c; return Math.abs(u) < 9.6 && Math.abs(v) < 7.6; };
function LSplacZabaw(C) {
  const M = C.placyk; if (!M) return; const T = new LRpisak(C, {}), P = (u, v) => [M.x + M.c * u - M.s * v, M.z + M.s * u + M.c * v], pr = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], KOL = [[0xd8402f, 0xf2b81d, 0x2c78c4], [0x2f9a52, 0xf2b81d, 0xd8402f], [0x2c78c4, 0xe8762c, 0x4aa54a]][Math.floor(LPlos(M.x, M.z, 9) * 3)], [k1, k2, k3] = KOL, S = 0x8b9196;
  const rz = (u, v, kt, f, prz) => { const [x, z] = P(u, v), R = T.rama(x, z, M.k + kt), G = { x, z, k: R.k, l: [], id: 'plac' + x + z + u }; grupy.nagraj(C, G, () => f(R)); for (const e of prz) { const q = R.p(e.dx || 0, 0, e.dz || 0), o = { ...e, x: q[0], z: q[2], k: R.k, grupa: G }; G.l.push(o); T.prz(o); } };
  T.plama('zwir', pr(-7.4, 7.4, -5.4, 5.4), 0xe6d6b2, LG + .03, 2.4, 0); T.plama('lata', pr(-7, -.4, -4.9, 4.9), 0xe59a86, LG + .045, 3, 0); T.plama('lata', pr(.2, 7, .6, 4.9), 0x9cc79c, LG + .045, 3, 0);
  T.plot([P(-1.2, 5.6), P(-7.6, 5.6), P(-7.6, -5.6), P(7.6, -5.6), P(7.6, 5.6), P(1.2, 5.6)], 'panel', { h: 1.05 });
  /* wieża z daszkiem, zjeżdżalnią i drabinką */
  rz(-4.4, -1.6, 0, R => {
    for (const x of [-.65, .65]) for (const z of [-.65, .65]) R.walec('mur', k3, x, 0, z, .055, .055, 2.75, 8); R.pudlo('mur', 0x9a7a55, 0, 1.3, 0, 1.36, .07, 1.36, {}); for (const [x, z, a, d] of [[0, -.67, 1.3, .04], [-.67, 0, .04, 1.3]]) R.pudlo('mur', k1, x, 1.37, z, a, .62, d, {}); { const Q = partia('mur', 0, 0), t = R.p(0, 3.45, 0), w = [[-.95, -.95], [.95, -.95], [.95, .95], [-.95, .95]].map(q => R.p(q[0], 2.65, q[1])); for (let i = 0; i < 4; i++) { const a = w[i], b = w[(i + 1) % 4]; Q.trojkat(b, a, t, i % 2 ? k2 : odcien(k2, .88)); Q.trojkat(a, b, t, odcien(k2, .6)); } }
    const sl = [[.68, 1.36], [1.5, .86], [2.5, .34], [3.1, .24]]; for (let i = 1; i < sl.length; i++) { const a = sl[i - 1], b = sl[i]; OS.belka(R, [a[0], a[1], 0], [b[0], b[1], 0], .56, .035, k2); for (const e of [-.29, .29]) OS.belka(R, [a[0], a[1] + .1, e], [b[0], b[1] + .1, e], .035, .2, k1); } for (const x of [2.5, 3]) R.walec('metal', S, x, 0, 0, .03, .03, .3, 6);
    for (const e of [-.26, .26]) OS.belka(R, [e, 0, 1.25], [e, 1.95, .62], .045, .045, k1); for (let i = 1; i < 6; i++) OS.belka(R, [-.26, i * .235, 1.25 - i * .076], [.26, i * .235, 1.25 - i * .076], .035, .035, S, 'metal');
  }, [{ w: 1.4, d: 1.4, h: 2.8, tw: 1, kol: k3 }, { dx: 1.9, w: 2.4, d: .6, h: .8, zas: 1 }]);
  /* podwójna huśtawka */
  rz(-3.7, 3, 0, R => {
    OS.belka(R, [-1.75, 2.2, 0], [1.75, 2.2, 0], .09, .09, k3); for (const x of [-1.75, 1.75]) for (const z of [-.85, .85]) OS.belka(R, [x, 2.24, 0], [x, 0, z], .075, .075, k3); for (const [x, kk] of [[-.8, k1], [.8, 0x24282c]]) { for (const e of [-.2, .2]) OS.belka(R, [x + e, 2.16, 0], [x + e, .5, 0], .016, .016, S, 'metal'); R.pudlo('mur', kk, x, .46, 0, .48, .05, .2, {}); if (kk === k1) for (const z of [-.13, .13]) R.pudlo('mur', kk, x, .5, z, .46, .24, .03, {}); }
  }, [{ dx: -1.75, w: .12, d: 1.7, h: 2.2, zas: 1 }, { dx: 1.75, w: .12, d: 1.7, h: 2.2, zas: 1 }]);
  /* sześciokątna piaskownica */
  rz(3.4, -2.7, 0, R => { const r = 1.7, p = i => [Math.cos(i / 6 * TAU) * r, .16, Math.sin(i / 6 * TAU) * r]; for (let i = 0; i < 6; i++) OS.belka(R, p(i), p(i + 1), .3, .3, i % 2 ? k1 : k2); }, [{ r: 1.8, h: .3 }]); { const O = []; for (let i = 0; i < 6; i++) O.push(P(3.4 + Math.cos(i / 6 * TAU) * 1.6, -2.7 + Math.sin(i / 6 * TAU) * 1.6)); T.plama('zwir', O, 0xf0dcae, LG + .16, 1.8, 0); }
  /* karuzela i bujaki na sprężynach */
  rz(4.9, 2.9, 0, R => { R.walec('metal', S, 0, 0, 0, .09, .12, .95, 8); R.walec('mur', k1, 0, .16, 0, .95, .95, .06, 18); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = Math.cos(a), s = Math.sin(a); OS.belka(R, [c * .08, .86, s * .08], [c * .8, .86, s * .8], .04, .04, k2); R.walec('metal', S, c * .8, .2, s * .8, .022, .022, .66, 6); } }, [{ r: .95, h: .95 }]);
  for (const [u, v, kt, kk] of [[1.5, 2.1, .5, k3], [1.6, 3.9, -.4, k2]]) rz(u, v, kt, R => { for (let i = 0; i < 4; i++) R.walec('metal', 0x2b2f33, 0, .05 + i * .1, 0, .1, .1, .05, 8); R.pudlo('mur', kk, 0, .44, 0, .8, .34, .06, {}); R.pudlo('mur', kk, .34, .62, 0, .26, .3, .06, {}); R.pudlo('mur', 0x24282c, -.08, .78, 0, .3, .05, .22, {}); OS.belka(R, [.2, .86, -.18], [.2, .86, .18], .035, .035, S, 'metal'); }, [{ r: .4, h: .9 }]);
  /* ławki, kosz i tablica z regulaminem */
  for (const [u, v, kt] of [[3.4, -5, 0], [-6.9, 1.2, -Math.PI / 2]]) rz(u, v, kt, R => { for (const x of [-.65, .65]) R.pudlo('metal', 0x3a3d40, x, 0, 0, .06, .44, .42, {}); for (const z of [-.13, .02, .17]) R.pudlo('mur', 0x9a6b41, 0, .44, z, 1.7, .04, .12, {}); for (const y of [.62, .78]) R.pudlo('mur', 0x9a6b41, 0, y, -.22, 1.7, .11, .035, {}); }, [{ w: 1.7, d: .5, h: .85 }]); rz(5.2, -5, 0, R => { R.walec('mur', 0x3f6b4a, 0, .12, 0, .2, .17, .62, 10); R.walec('metal', 0x3a3d40, 0, 0, 0, .04, .04, .2, 6); }, [{ r: .2, h: .8 }]);
  { const q = P(2.1, 6.1); T.tablica('plac zabaw regulamin', q[0], q[1], M.k + Math.PI / 2, 1.05, .8, 1, 256, (g, w, h) => { g.fillStyle = '#1f6fb2'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w * .05, h * .24, w * .9, h * .71); g.textAlign = 'center'; g.font = `700 ${h * .12}px 'Barlow Semi Condensed',sans-serif`; g.fillText('PLAC ZABAW', w / 2, h * .16); g.fillStyle = '#2b3036'; g.font = `600 ${h * .075}px 'Barlow Semi Condensed',sans-serif`; ['Regulamin', 'Dzieci do lat 7 tylko', 'pod opieką dorosłych', 'Dbaj o porządek', 'Telefon alarmowy 112'].forEach((t, i) => g.fillText(t, w / 2, h * (.36 + i * .13))); }); }
  T.koniec();
}
