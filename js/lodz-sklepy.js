/* ============================================================
   SKLEPY — markety i stacje paliw w barwach swoich sieci: elewacja
   z płyt, pas i portal w kolorze sieci, duży szyld, przeszklone
   wejście, wiata na wózki, rampa dostaw i pylon przy ulicy.
   Rysunek jest własny: kolory i nazwy sieci, bez plików z logo.
   ============================================================ */
'use strict';
/* sc: ściany, pas: attyka, akc: listwa, por: portal wejścia, nap: napis na szyldzie, tl i li: tło i litery szyldu */
const L_MARKET = [
  [/^netto\b|nettó/i, { nap: 'NETTO', tl: '#f7c81e', li: '#1a1a18', sc: 0xe6e7e5, pas: 0x2f3337, akc: 0xf7c81e, por: 0x2b2e31, cok: 0x3f4448, pies: 1 }],
  [/biedronka/i, { nap: 'Biedronka', tl: '#d5222b', li: '#ffe14a', sc: 0xf1ebdc, pas: 0xe9e2d0, akc: 0xd5222b, por: 0xd5222b, cok: 0x8a5a48 }],
  [/lidl/i, { nap: 'Lidl', tl: '#0a50a1', li: '#0a50a1', sc: 0xf0f1f0, pas: 0xc9ced1, akc: 0x0a50a1, por: 0xe4e7e8, cok: 0x6d7276, krag: 1, szkla: 1 }],
  [/^aldi/i, { nap: 'ALDI', tl: '#0b2a66', li: '#ffffff', sc: 0xeff0ef, pas: 0x33383d, akc: 0x3fa9d6, por: 0x33383d, cok: 0x55595d, szkla: 1 }],
  [/^dino\b/i, { nap: 'DINO', tl: '#c8102e', li: '#ffffff', sc: 0xf3efe6, pas: 0xc8102e, akc: 0xf3efe6, por: 0xf3efe6, cok: 0x55514c }],
  [/stokrotka/i, { nap: 'Stokrotka', tl: '#0f8a45', li: '#ffffff', sc: 0xf0f0ea, pas: 0x0f8a45, akc: 0xffd84a, por: 0x0f8a45, cok: 0x6d7276 }],
  [/kaufland/i, { nap: 'Kaufland', tl: '#e10915', li: '#ffffff', sc: 0xe6e6e4, pas: 0xd2d4d4, akc: 0xe10915, por: 0xe10915, cok: 0x55595d, szkla: 1 }],
  [/carrefour/i, { nap: 'Carrefour', tl: '#ffffff', li: '#0f4ea0', sc: 0xeff0f0, pas: 0x0f4ea0, akc: 0xd5222b, por: 0x0f4ea0, cok: 0x6d7276 }],
  [/pepco/i, { nap: 'PEPCO', tl: '#0f4ea0', li: '#ffffff', sc: 0xe9eaea, pas: 0x3a3f44, akc: 0x0f4ea0, por: 0x0f4ea0, cok: 0x55595d }],
  [/leroy merlin/i, { nap: 'LEROY MERLIN', tl: '#66a832', li: '#ffffff', sc: 0xe9eaea, pas: 0x66a832, akc: 0xffffff, por: 0x66a832, cok: 0x55595d }],
  [/castorama/i, { nap: 'castorama', tl: '#0a5fae', li: '#ffd800', sc: 0xe9eaea, pas: 0x0a5fae, akc: 0xffd800, por: 0x0a5fae, cok: 0x55595d }],
  [/^obi\b/i, { nap: 'OBI', tl: '#f57c14', li: '#ffffff', sc: 0xeceae4, pas: 0xf57c14, akc: 0xf57c14, por: 0xf57c14, cok: 0x55595d }],
  [/^ikea/i, { nap: 'IKEA', tl: '#0b57a4', li: '#ffda1a', sc: 0x0b57a4, pas: 0x0b57a4, akc: 0xffda1a, por: 0xffda1a, cok: 0x0a4a8c }],
  [/media ?markt/i, { nap: 'MediaMarkt', tl: '#df0000', li: '#ffffff', sc: 0xe6e6e4, pas: 0xdf0000, akc: 0xdf0000, por: 0xdf0000, cok: 0x55595d }],
  [/decathlon/i, { nap: 'DECATHLON', tl: '#0a6fb8', li: '#ffffff', sc: 0xe6e9ea, pas: 0x0a6fb8, akc: 0xffffff, por: 0x0a6fb8, cok: 0x55595d }],
  [/^jysk/i, { nap: 'JYSK', tl: '#143c78', li: '#ffffff', sc: 0xeceeee, pas: 0x143c78, akc: 0xffffff, por: 0x143c78, cok: 0x55595d }],
  [/^auchan/i, { nap: 'Auchan', tl: '#ffffff', li: '#d5222b', sc: 0xeceeee, pas: 0xd5222b, akc: 0x2f9a4a, por: 0xd5222b, cok: 0x55595d }],
  [/^makro|selgros/i, { nap: '', tl: '#1b3f8a', li: '#ffe14a', sc: 0xdfe3e6, pas: 0x1b3f8a, akc: 0xffe14a, por: 0x1b3f8a, cok: 0x55595d }],
  [/action/i, { nap: 'ACTION', tl: '#0b5fb8', li: '#ffffff', sc: 0xe9eaea, pas: 0x3a3f44, akc: 0x0b5fb8, por: 0x0b5fb8, cok: 0x55595d }],
  [/intermarch/i, { nap: 'Intermarché', tl: '#e2001a', li: '#ffffff', sc: 0xeceae6, pas: 0x3a3f44, akc: 0xe2001a, por: 0xe2001a, cok: 0x55595d }],
  [/rossmann/i, { nap: 'ROSSMANN', tl: '#c3002d', li: '#ffffff', sc: 0xeceeee, pas: 0xc3002d, akc: 0xffffff, por: 0xc3002d, cok: 0x55595d }]
];
const L_STACJE = [[/orlen/i, 0xd5001c, 0xffffff], [/shell/i, 0xf7c600, 0xc81414], [/^bp\b/i, 0x0f8a3c, 0xffe14a], [/circle k|statoil/i, 0xd3202a, 0xf2f2ee], [/moya/i, 0x0f3f8a, 0xf2f2ee], [/amic|lukoil/i, 0xc8102e, 0xf2f2ee], [/lotos/i, 0x0f3f8a, 0xe2001a], [/^mol\b/i, 0xd3202a, 0x1a9a3c], [/avia/i, 0xc8102e, 0xf2f2ee], [/./, 0x2f5f8a, 0xf2f2ee]];
/* ---------- szyldy sieci i plakaty: jeden obrazek na całą grę ---------- */
const L_ZNAK = { gdzie: new Map(), W: 4, H: 8 };
function LSpiesek(g, x, y, s) { /* mały czarny terier, własny rysunek */ g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); for (const [a, b] of [[-36, 34], [-37, 4], [-39, -8], [-45, -32], [-40, -36], [-33, -16], [-24, -15], [4, -14], [9, -22], [11, -38], [16, -50], [21, -38], [25, -37], [28, -48], [33, -36], [56, -27], [58, -14], [54, 2], [47, 8], [43, -2], [35, 0], [33, 12], [33, 34], [19, 34], [17, 22], [8, 26], [0, 22], [-8, 26], [-16, 21], [-21, 25], [-22, 34]]) g.lineTo(a, b); g.closePath(); g.fill(); g.restore(); }
function LSznakSieci(M) {
  const T = L_ZNAK; if (!T.m) { T.c = plotno(2048, 2048); T.g = T.c.getContext('2d'); T.t = tekstura(T.c, false); T.t.generateMipmaps = true; T.m = zDziurami(new THREE.MeshLambertMaterial({ map: T.t, emissive: 0xffffff, emissiveMap: T.t, emissiveIntensity: pogoda.noc ? .85 : .06 })); T.n = 1; const g = T.g; /* pole 0: dwa plakaty i czysta biel */
    for (const [x, tl, a, b] of [[0, '#ffd23f', 'NOWE', 'NISKIE CENY'], [170, '#e8f0e4', 'ŚWIEŻE', 'OWOCE I WARZYWA'], [340, '#f6f4ee', 'GODZINY', 'PN–SB 6–22']]) { g.fillStyle = tl; g.fillRect(x, 0, 170, 256); g.fillStyle = '#23272b'; g.textAlign = 'center'; g.font = "700 40px 'Barlow Semi Condensed',sans-serif"; g.fillText(a, x + 85, 64); g.font = "700 22px 'Barlow Semi Condensed',sans-serif"; g.fillText(b, x + 85, 96); for (let i = 0; i < 5; i++) { g.fillStyle = ['#c8432b', '#e9a020', '#6f9a3a', '#c8432b', '#d9b45a'][(i + x) % 5]; g.beginPath(); g.arc(x + 34 + i * 26, 168 + (i % 2) * 24, 21, 0, TAU); g.fill(); } } }
  const kl1 = M.nap; let i = T.gdzie.get(kl1); if (i !== undefined) return i; if (T.n >= 32) return 1; i = T.n++; T.gdzie.set(kl1, i); const g = T.g, x = (i % 4) * 512, y = (i >> 2) * 256; g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.translate(x, y); g.fillStyle = M.tl; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.textBaseline = 'middle';
  const pis = (t, X, Y, r, sz, k) => { g.fillStyle = k || M.li; g.font = `800 ${r}px 'Barlow Semi Condensed','Arial Black',sans-serif`; const w = g.measureText(t).width; g.save(); g.translate(X, Y); g.scale(Math.min(1.25, sz / w), 1); g.fillText(t, 0, 0); g.restore(); };
  if (M.krag) { g.fillStyle = '#ffe600'; g.beginPath(); g.arc(256, 128, 116, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = '#e2001a'; g.stroke(); pis(M.nap, 256, 134, 128, 176); } else if (M.pies) { pis(M.nap, 316, 134, 158, 350); g.fillStyle = M.li; LSpiesek(g, 82, 134, 1.45); } else pis(M.nap, 256, 134, 150, 456);
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 250); g.restore(); T.t.needsUpdate = true; return i;
}
/* szyldy z danych mapy: które budynki to markety i jakie sieci w nich są */
function LSmarki(C) {
  const m = C.marki = new Map(), st = C.stac = [], d = C.d; if (!d.R) return; const c = new Czytnik(d.R); while (c.jest) { const nr = c.n(), [x, z] = c.p(1, C.X, C.Z)[0], k = c.n() / 40, sz = c.n() / 10, rz = c.n(), typ = c.n(), n = d.T[c.n()].split('|')[0]; if (typ === 12 && !/paczka/i.test(n)) st.push({ x, z, n }); if (!nr) continue; if (!m.has(nr)) m.set(nr, []); const M = L_MARKET.find(q => q[0].test(n)); m.get(nr).push({ x, z, k, sz, typ, n, M: M && { ...M[1], nap: M[1].nap || n } }); }
}
const LSzMarket = C => C.zn || (C.zn = new Partia());
function LStab(C, r, x, y, z, w, h, nr, cz) { const U = (nr % 4) / 4, V = 1 - ((nr >> 2) + 1) / 8, [a, b] = cz || [0, 1], p = (X, Y) => { const q = r.p(X, 0, z); return [q[0], LSwyz(C, q[0], q[2], Y), q[2]]; }; LSzMarket(C).czworokat(p(x + w / 2, y), p(x - w / 2, y), p(x - w / 2, y + h), p(x + w / 2, y + h), 0xffffff, [U + a / 4 + .002, V + .002, U + b / 4 - .002, V + .002, U + b / 4 - .002, V + .123, U + a / 4 + .002, V + .123]); }
/* siatka szyldów nie przechodzi przez LSnaTerenie, więc sama dolicza różnicę terenu */
const LSwyz = (C, x, z, y) => (C.dyT ? y + C.dyT(x, z) : y);
function LSmarket(C, b, p, R, los, el, sc, marki) {
  LSmatDomki(); const { X, Z } = C, n = p.length, G = marki.filter(q => q.M), gl = G.find(q => !/pepco|action|rossmann/i.test(q.n)) || G[0], M = gl.M, H = kl(Math.max(b.h, 5), 5, 9), K = []; sc((a, c, l, i) => K.push({ a, c, l, i, nx: (c[1] - a[1]) / l, nz: -(c[0] - a[0]) / l, aut: 0, W: [] })); const P = Xz => partia(Xz, X, Z);
  /* dokąd patrzy wejście: tam, gdzie stoją auta na parkingu, a przy remisie tam, gdzie mapa ma szyld */
  if (!C.miejsca) { C.miejsca = []; const c = new Czytnik(C.d.C); while (c.jest) { C.miejsca.push(c.p(1, X, Z)[0]); c.n(); } }
  for (const k of K) if (k.l > 6) { const mx = (k.a[0] + k.c[0]) / 2, mz = (k.a[1] + k.c[1]) / 2; for (const [x, z] of C.miejsca) { const o = (x - mx) * k.nx + (z - mz) * k.nz, u = Math.abs((x - mx) * -k.nz + (z - mz) * k.nx); if (o > 2 && o < 34 && u < k.l / 2 + 8) k.aut++; } }
  const odl = (k, q) => { const tx = (k.c[0] - k.a[0]) / k.l, tz = (k.c[1] - k.a[1]) / k.l, u = kl((q.x - k.a[0]) * tx + (q.z - k.a[1]) * tz, 0, k.l); return [Math.hypot(k.a[0] + tx * u - q.x, k.a[1] + tz * u - q.z), u]; };
  const bylo = new Set(); for (const q of [gl, ...G]) { if (bylo.has(q.M.nap) || bylo.size > 3) continue; bylo.add(q.M.nap); let m = null; for (const k of K) { if (k.l < 7.5 || k.i < 0) continue; const [d, u] = odl(k, q), w = k.aut * 1.1 - d * .9 + Math.min(k.l, 30) * .15 - k.W.length * 30; if (!m || w > m.w) m = { w, k, u }; } if (m) m.k.W.push({ q, u: m.u }); }
  for (const k of K) { /* ściany: cokół, płyty, listwa i attyka */
    LSmur(C, 'mur', k.a, k.c, 0, .5, M.cok, .02); LSmur(C, 'panel', k.a, k.c, .45, H - .85, M.sc); LSmur(C, 'panel', k.a, k.c, H - .85, H + .35, M.pas, .04); LSpas(k.a, k.c, H - 1.02, .17, .07, M.akc, X, Z); LSpas(k.a, k.c, H + .3, .09, .12, odcien(M.pas, .8), X, Z);
    if (!k.W.length && k.l > 5) { /* zaplecze: drzwi i bramy dostaw */ const m = Math.floor(k.l / 9); if (!k.aut && k.l > 12 && !C.rampa) { C.rampa = 1; const u = k.l * .72, [A, B] = LSodc(k.a, k.c, u - 2.2, u + 2.2), r = new Rama((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2, Math.atan2(k.c[1] - k.a[1], k.c[0] - k.a[0])); LSnak(C, LD.garB, k.a, k.c, u, 1.05, 3.2, 3, 2); LSplyta(C, r, -2.4, 2.4, -1.6, 0, 1, 'mur', 0x9a9a96); r.pudlo('mur', 0x33383d, 0, 4.25, -1.1, 4.6, .16, 2.2, {}); for (const s of [-1.75, 1.75]) r.pudlo('mur', 0x1b1d1f, s, .5, -1.65, .3, .4, .12, {}); LSprzeszkoda(C, { x: r.p(0, 0, -.8)[0], z: r.p(0, 0, -.8)[2], k: r.k, w: 4.8, d: 1.7 }); } for (let q = 0; q < m; q++) if (los() < .3) LSnak(C, LD.drzG, k.a, k.c, (q + .5) * k.l / m, .1, 1.1, 2.1, 1); if (M.szkla && k.aut && k.l > 9) for (let u = 2; u < k.l - 2; u += 2.6) LSnak(C, LD.jedG, k.a, k.c, u, H - 2.6, 2.4, 1.1); }
  }
  /* drugi szyld na ścianie widocznej z ulicy */
  let bo = 0; for (const k of K) { if (k.W.length || k.l < 11 || bo > 1) continue; const mx = (k.a[0] + k.c[0]) / 2, mz = (k.a[1] + k.c[1]) / 2; for (const e of LSprzy(mx, mz, 45)) { if (e.kl > 5 || e.kl < 1) continue; const q = LSrzut(e, mx, mz); if (q.odl > 45) continue; const w = LSat(e, q.s), dx = w.x - mx, dz = w.z - mz, d = Math.hypot(dx, dz) || 1; if ((dx * k.nx + dz * k.nz) / d < .75) continue; bo++; const zn = LSznakSieci(M), hs = kl(H * .32, 1.4, 2.4), r = new Rama(mx, 0, mz, Math.atan2(k.c[1] - k.a[1], k.c[0] - k.a[0])); LStab(C, r, 0, H - 1.25 - hs, -.12, hs * (M.krag ? 1.9 : 2.5), hs, zn); break; } }
  C.rampa = 0; for (const k of K) k.W.forEach(w => LSwejscie(C, k, w, H, los)); LSplaski(p, b.dz, H, b.kD || 0xa9aaa8, X, Z); LSnadach(C, R, H, los, 3, p);
  for (let i = 0; i < 6; i++) { const r = new Rama(R.x, 0, R.z, R.k), u = (i - 2.5) * R.w / 7, v = R.d * .22 * (i % 2 ? 1 : -1), q = r.p(u, 0, v); if (LSwPolu([p], q[0], q[2])) r.pudlo('metal', i % 3 ? 0xc9cdd0 : 0xe6eef2, u, H + .02, v, 1.5, i % 3 ? .75 : .35, i % 3 ? 1 : 1.5, {}); }
  LSpylon(C, gl.M, p, R); b.market = 1;
}
/* portal, szklane drzwi, witryny, daszek, wózki i stojak na rowery */
function LSwejscie(C, k, w, H, los) {
  const { X, Z } = C, M = w.q.M, duze = k.l > 15, wp = duze ? 7.4 : Math.min(6, k.l - .8), u = kl(w.u, wp / 2 + .3, k.l - wp / 2 - .3), gl = 1.15, t = [(k.c[0] - k.a[0]) / k.l, (k.c[1] - k.a[1]) / k.l], r = new Rama(k.a[0] + t[0] * u, 0, k.a[1] + t[1] * u, Math.atan2(t[1], t[0])), Hp = H + .9, zn = LSznakSieci(M), dz = 2.75, wo = Math.min(4.4, wp - 1.4), Por = M.por;
  /* rama portalu: dwa słupy i nadproże, w środku cofnięte drzwi */
  const sl = (wp - wo) / 2; for (const s of [-1, 1]) r.pudlo('mur', Por, s * (wp - sl) / 2, 0, -gl / 2, sl, dz + .1, gl, {}); r.pudlo('mur', Por, 0, dz, -gl / 2, wp, Hp - dz, gl, { kolGory: 0x55595d }); r.pudlo('metal', M.akc, 0, dz - .02, -gl - .02, wp + .04, .12, .06, {});
  const A = r.p(-wo / 2, 0, -.12), B = r.p(wo / 2, 0, -.12); LSnak(C, LD.sklep, [A[0], A[2]], [B[0], B[2]], wo / 2, .04, wo, dz - .04, 2); r.pudlo('kostka', 0x55585b, 0, .03, -1.4, wo, .03, 2.2, {});
  const hs = Math.min(wp * .42, Hp - dz - .5, 2.1), ws = Math.min(wp - .5, hs * 2.9 > wp - .5 ? wp - .5 : hs * (M.krag ? 1.9 : 2.7)); LStab(C, r, 0, dz + (Hp - dz - hs) / 2 + .02, -gl - .06, ws, hs, zn); for (const s of [-1, 1]) r.pudlo('lampa', 0xffffff, s * wo * .28, dz - .06, -gl * .5, .5, .04, .25, {});
  C.swiatla.push([...r.p(0, 0, -3), 5]);
  /* w którą stronę jest więcej ściany, tam idą witryny */
  const pr = k.l - u - wp / 2, le = u - wp / 2, s = pr >= le ? 1 : -1, wolne = Math.max(pr, le), m = Math.min(5, Math.floor((wolne - 1) / 3)); for (let i = 0; i < m; i++) { const v = u + s * (wp / 2 + 1.75 + i * 3); LSnak(C, LD.sklep, k.a, k.c, v, .45, 2.8, 2.35); if (i % 2) LStab(C, r, s * (wp / 2 + 1.75 + i * 3) - .6, 1.05, -.1, .85, 1.25, 0, [(i >> 1) % 3 / 3, ((i >> 1) % 3 + 1) / 3]); }
  if (m) { const d = m * 3 + .3, x = s * (wp / 2 + d / 2 + .1); r.pudlo('mur', 0x33383d, x, 3.05, -.75, d, .16, 1.5, {}); r.pudlo('mur', M.akc, x, 3.05, -1.52, d, .16, .05, {}); }
  /* wiata na wózki przy dłuższej ścianie */
  const x0 = s * (wp / 2 + m * 3 + 3.6), sw = r.p(x0, 0, -1.6); if (duze && wolne > m * 3 + 6.5 && !LSnaDrodze(C, sw[0], sw[2])) { const F = new Rama(sw[0], 0, sw[2], r.k); F.pudlo('metal', 0x3a3f44, 0, 2.25, 0, 5, .1, 2.6, {}); for (const a of [-2.4, 2.4]) for (const q of [-1.2, 1.2]) F.pudlo('metal', 0x3a3f44, a, 0, q, .07, 2.3, .07, {}); F.pudlo('metal', 0xa9bcc6, 0, .3, -1.24, 4.7, 1.6, .03, {}); F.pudlo('mur', M.akc, 0, 2.25, -1.33, 5, .22, .05, {}); for (const q of [-.6, .55]) LSwozki(C, F, q); LSprzeszkoda(C, { x: F.x, z: F.z, k: F.k, w: 5, d: 2.6 }); }
  /* stojak na rowery z drugiej strony */
  const xr = -s * (wp / 2 + 1.7), q = r.p(xr, 0, -1); if (Math.min(pr, le) > 3.4 && !LSnaDrodze(C, q[0], q[2])) { for (let i = 0; i < 4; i++) { r.pudlo('metal', 0x9aa0a4, xr - 1.05 + i * .7, 0, -.75, .05, .8, .05, {}); r.pudlo('metal', 0x9aa0a4, xr - 1.05 + i * .7, 0, -1.35, .05, .8, .05, {}); r.pudlo('metal', 0x9aa0a4, xr - 1.05 + i * .7, .77, -1.05, .05, .05, .65, {}); } LSprzeszkoda(C, { x: q[0], z: q[2], k: r.k, w: 2.4, d: .8 }); }
}
const LSnaDrodze = (C, x, z) => C.jezd.some(p => LSwPolu(p, x, z));
function LSwozki(C, F, z) { /* rząd wsuniętych w siebie wózków */ for (let i = 0; i < 12; i++) { const x = -1.9 + i * .3; F.pudlo('metal', 0xb9bfc3, x, .35, z, .05, .62, .52, { bezGory: true }); F.pudlo('metal', 0xd2232a, x - .1, 1, z, .05, .05, .56, {}); } F.pudlo('metal', 0x8b9094, -.2, .42, z, 3.8, .05, .5, {}); F.pudlo('metal', 0x8b9094, -.2, .16, z, 3.8, .04, .42, {}); for (let i = 0; i < 5; i++) for (const s of [-.2, .2]) F.pudlo('mur', 0x16181a, -1.8 + i * .85, 0, z + s, .12, .13, .05, {}); }
/* pylon przy najbliższej ulicy, zawsze poza jezdnią, chodnikiem i parkingiem */
function LSpylon(C, M, p, R) {
  const L = LSprzy(R.x, R.z, 75); let m = null; for (const e of L) { if (e.kl > 6 || e.kl < 1 || e.h) continue; const q = LSrzut(e, R.x, R.z); if (!m || q.odl - (6 - e.kl) * 5 < m.w) m = { w: q.odl - (6 - e.kl) * 5, e, q }; } if (!m) return; const { e, q } = m, bok = q.bok >= 0 ? 1 : -1;
  for (const ds of [0, 7, -7, 14, -14, 21, -21, 30, -30, 40, -40, 52, -52]) for (const o of [2.6, 4, 5.5, 7.5, 10]) { const a = LSat(e, kl(q.s + ds, 6, e.L - 6)), x = a.x - Math.sin(a.k) * bok * (e.w + o), z = a.z + Math.cos(a.k) * bok * (e.w + o); if (x < C.X + 1 || x > C.X + LK - 1 || z < C.Z + 1 || z > C.Z + LK - 1) continue; if ([C.jezd, C.serw, C.chod].some(t => t.some(w => [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(v => LSwPolu(w, x + v[0], z + v[1])))) || LSwPolu([p], x, z) || C.zaj(x, z, 1.6)) continue;
    const st = C.dyT; C.dyT = null; const r = new Rama(x, 0, z, a.k + Math.PI / 2); C.pylony = C.pylony || []; (C.pylonyXZ = C.pylonyXZ || []).push([x, z]); C.pylony.push(() => { for (const s of [-.95, .95]) r.pudlo('metal', 0x3a3f44, s, 0, 0, .16, 5.2, .22, {}); r.pudlo('mur', parseInt(M.tl.slice(1), 16), 0, 4.2, 0, 2.9, 1.9, .34, {}); const zn = LSznakSieci(M); LStab(C, r, 0, 4.42, -.18, 2.75, 1.45, zn); LStab(C, new Rama(x, 0, z, r.k + Math.PI), 0, 4.42, -.18, 2.75, 1.45, zn); LSprzeszkoda(C, { x, z, k: r.k, w: 2.2, d: .3 }); }); C.dyT = st; return; }
}
/* zadaszenie stacji paliw: pas w barwach sieci, słupy i dystrybutory */
function LSstacja(C, b, p, R, H, sc, st) {
  const { X, Z } = C, [, k1, k2] = L_STACJE.find(q => q[0].test(st.n)), hh = Math.max(4.9, Math.min(H, 5.6)); LSplaski(p, [], hh + .85, 0xb9bcbd, X, Z); LSplaski(p.slice().reverse(), [], hh, 0xeef0f0, X, Z); sc((a, c) => { LSsciana('mur', a, c, hh, hh + .85, k1, 0, 0, 0, X, Z); LSpas(a, c, hh + .3, .24, .03, k2, X, Z); });
  const r = new Rama(R.x, 0, R.z, R.k), m = Math.max(1, Math.round(R.w / 8.5)), rz = R.d > 11 ? [-R.d * .22, R.d * .22] : [0]; for (let i = 0; i < m; i++) for (const v of rz) { const u = (i + .5 - m / 2) * R.w / m, q = r.p(u, 0, v); if (!LSwPolu([p], q[0], q[2])) continue; r.pudlo('mur', 0xe6e8e8, u, 0, v, .42, hh, .42, {}); r.pudlo('kostka', 0xb9b9b4, u, .02, v, 4.6, .16, 1.15, {}); for (const s of [-1.3, 1.3]) { r.pudlo('mur', k1, u + s, .16, v, .85, 1.75, .5, {}); r.pudlo('mur', 0x16181a, u + s, 1.2, v, .62, .42, .54, {}); r.pudlo('mur', 0xf2f2ee, u + s, .5, v, .7, .5, .53, {}); } r.pudlo('lampa', 0xffffff, u, hh - .05, v + 1.6, 1.1, .04, .6, {}); r.pudlo('lampa', 0xffffff, u, hh - .05, v - 1.6, 1.1, .04, .6, {}); LSprzeszkoda(C, { x: q[0], z: q[2], k: R.k, w: 4.4, d: 1 }); C.swiatla.push([q[0], 0, q[2], 7]); }
}
/* na końcu budowy komórki: pylony i siatka z szyldami sieci */
function LSsklepy(C) { for (const f of C.pylony || []) f(); C.pylony = null; if (!C.zn || !C.zn.i.length) return; const m = new THREE.Mesh(C.zn.geometria(), L_ZNAK.m); m.matrixAutoUpdate = false; m.receiveShadow = true; C.G.add(m); C.zn = null; }
/* wymalowane miejsca parkingowe po obu stronach stojących aut */
function LSmiejsca(C, x, z, k) { const L = partia('linie', C.X, C.Z), c = Math.cos(k), s = Math.sin(k), y = .035; for (const b of [-1.36, 1.36]) { const q = (u, v) => [x + c * u - s * v, y, z + s * u + c * v]; L.czworokat(q(-2.5, b + .055), q(2.5, b + .055), q(2.5, b - .055), q(-2.5, b - .055), 0xdededa, undefined, [0, 1, 0]); } }
