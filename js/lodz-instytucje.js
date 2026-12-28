/* ============================================================
   ŁÓDŹ: szkoły, przedszkola, uczelnie, szpitale, biura, hotele i urzędy.
   Rodzaj budynku jest z mapy (typ 1–7), a wygląd z kilku stylów, które
   naprawdę stoją w mieście. Ten sam budynek zawsze wygląda tak samo.
   ============================================================ */
'use strict';
const L_INST = {
  /* tło ściany, szczyt i pas, rama okna */
  szkola: [[0xf0e4c4, 0xd9a066, 0xcf9455], [0xf2f0ea, 0x7fa3bd, 0x6f95b3], [0xefe6cf, 0xb9c98a, 0xa3b673], [0xe9e4da, 0xc4694f, 0xb65a42], [0xf4ead0, 0xe2b84e, 0xd3a63c], [0xdfe3e4, 0x8c979e, 0x77838b], [0xeadcc6, 0xb98a68, 0xa67857], [0xf1ede4, 0x86b0a2, 0x74a091]],
  dzieci: [[0xf6e7a8, 0xe58a3c, 0x4f9bc4], [0xf4f0e2, 0x7db35a, 0xe2b13a], [0xf3dcc0, 0xd96b4a, 0x5fa39a], [0xe6eef0, 0x4f93c0, 0xe5a53a], [0xf5ecd2, 0xc9617a, 0x6fae6a]],
  szpital: [[0xf0eee6, 0x8fb3a6, 0x7fa598], [0xefe7d2, 0xc9a56a, 0xb8945a], [0xf2f2ef, 0x7f9fb8, 0x6d90ab], [0xe6ddca, 0xa98a6c, 0x99795c]],
  urzad: [[0xe9dfc6, 0xd2bf97, 0xf4efe2], [0xefece4, 0xc9c3b4, 0xffffff], [0xd9cdb6, 0xb6a583, 0xf1e8d6], [0xe2d3bd, 0xb58e6c, 0xf4ead8]],
  biuro: [[0xeceeef, 0x3a3f44, 0x9ba3a9], [0xd8dcde, 0x5a6269, 0x7d868c], [0xf1efe9, 0x4a4f54, 0xb7a27e], [0xc9ced2, 0x33383d, 0x8b949a], [0xe4d9c6, 0x574c44, 0xa88b6a]]
};
/* zwraca wejście (dla tabliczki z numerem) albo null, gdy budynek jest za mały */
function LSinst(C, b, R, typ, los, sc) {
  const p = b.p, el = t => t[Math.floor(los() * t.length)], obw = p.length, mas = b.mas || 0, pole = R.w * R.d * R.f, X = C.X, Z = C.Z, dl = R.w > R.d * 1.6, tyl = (nx, nz) => Math.abs(nx * Math.cos(R.k) + nz * Math.sin(R.k)) > .8;
  /* front: najdłuższa ściana od ulicy, a jak żadna nie patrzy na ulicę, to po prostu najdłuższa */
  let fr = -1, m = 0; for (const w of [1, 0]) { if (fr >= 0) break; for (let i = 0; i < obw; i++) { const a = p[i], c = p[(i + 1) % obw], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l > m && (!w || mas >> i & 1) && l > 6) { m = l; fr = i; } } }
  const pi = b.fl >> 5 & 15, hala = typ < 4 && !pi && b.h > 6 && b.h < 13 && pole > 280 && R.f > .85 && R.w < R.d * 2.3 && los() < (pole < 900 ? .55 : .3), hp = typ === 2 ? 3.1 : typ === 6 ? 3 : typ === 5 ? 3.5 : 3.35, f = Math.max(1, pi && Math.abs(pi * hp + .8 - b.h) < 5 ? pi : Math.round((b.h - .7) / hp)), H = hala ? b.h : .75 + f * hp, st = los(), dach = b.kD || el([0x5a5c5e, 0x6b6a66, 0x4c4e50, 0x77756f]);
  const na = [], ile = Math.min(7, 1 + Math.floor(pole / 260)); for (let i = 0; i < ile; i++) { const r = new Rama(R.x, 0, R.z, R.k), q = r.p((los() - .5) * R.w * .8, 0, (los() - .5) * R.d * .5), k = el(typ > 3 ? ['klima', 'klima', 'bud', 'swietlik'] : ['komin', 'komin', 'swietlik', 'bud']); if (LSwPolu([p], q[0], q[2])) na.push([q[0], q[2], k, 3 + los() * 2, 2.6 + los()]); }
  const o = { H, dach, naDachu: na, cok: [.75, 0x7d7a72] }, dz = b.dz || []; let kol, k2, k3, rz, mur;
  const piet = (r, od, wys) => { const t = []; for (let i = od || 0; i < f; i++) t.push(Object.assign({ y: .75 + i * hp + (wys === undefined ? .95 : wys) }, r)); return t; };
  if (hala) { [kol, k2, k3] = el(L_INST.szkola); o.kol = kol; o.att = [.4, k3]; mur = (i, l) => ({ rz: l > 9 ? [{ nr: st < .5 ? LE.luksfery : LE.jasne, y: H * .52, h: H * .34, w: 2.6, co: 4.4, od: 1.5, do: 1.5 }] : [], pasy: [[H * .46, .22, k3], [H * .9, .22, k3]] }); }
  else if (typ === 1 || typ === 3 && st < .4) {
    [kol, k2, k3] = el(L_INST.szkola); o.kol = kol; o.att = [.35, k2]; const pasy = los() < .6, wst = los() < .3, sl = los() < .5;
    mur = (i, l, nx, nz) => { const bok = dl && tyl(nx, nz) && l < 17; if (bok) return { kol: k2, rz: l > 5 ? piet({ nr: LE.waskie, h: 1.7, w: 1.3, co: 99, od: l * .3, do: l * .3 }) : [] }; const r = wst ? piet({ nr: LE.szkolne, h: 1.95, w: 2.9, ciag: 1, od: 1.1, do: 1.1 }) : piet({ nr: LE.szkolne, h: 2.05, w: 2.7, co: 3.35, od: .9, do: .9 }); const q = []; if (pasy && l > 5) for (let j = 1; j < f; j++) q.push([.75 + j * hp - .32, .5, k3]); return { rz: r, pasy: q, kol: sl && l > 8 && l < 13 ? k3 : kol }; };
  } else if (typ === 2) {
    [kol, k2, k3] = el(L_INST.dzieci); o.kol = kol; o.att = [.3, k3];
    mur = (i, l, nx, nz) => ({ kol: dl && tyl(nx, nz) && l < 16 ? k2 : kol, rz: piet({ nr: LE.szkolne, h: 1.95, w: 2.3, co: 3.5, od: .9, do: .9, glab: .1, rama: i % 2 ? k3 : k2 }, 0, .7), pasy: l > 6 ? [[H - .7, .28, k3], ...(f > 1 ? [[.75 + hp - .4, .24, k2]] : [])] : [] });
  } else if (typ === 4) {
    [kol, k2, k3] = el(L_INST.szpital); o.kol = kol; o.att = [.4, k3]; const wst = los() < .5; mur = (i, l, nx, nz) => { const bok = dl && tyl(nx, nz) && l < 18; if (bok) return { kol: k2, rz: l > 6 ? piet({ nr: LE.waskie, h: 1.9, w: 1.5, co: 99, od: l * .35, do: l * .35 }) : [] }; const q = []; for (let j = 0; j <= f; j++) if (l > 4) q.push([.75 + j * hp - .28, .46, j ? k3 : k2]); return { rz: wst ? piet({ nr: LE.szkolne, h: 1.75, w: 2.8, ciag: 1, od: .7, do: .7 }) : piet({ nr: LE.szkolne, h: 1.8, w: 2.2, co: 3.1, od: .7, do: .7 }), pasy: q }; };
  } else if (typ === 7 || typ === 3 && st > .72) {
    [kol, k2, k3] = el(L_INST.urzad); o.kol = kol; o.att = [.55, k2]; mur = (i, l) => ({ rz: piet({ nr: LE.waskie, h: 1.95, w: 1.4, co: 2.75, od: .8, do: .8, glab: .09, rama: k3 }), pasy: l > 3 ? [[H - .4, .4, k2, .18], ...(f > 1 ? [[.75 + hp - .2, .22, k2, .1]] : [])] : [] });
  } else if (typ === 6) {
    [kol, k2, k3] = el(L_INST.biuro); o.kol = kol; o.att = [.6, k2]; mur = (i, l) => ({ rz: [{ nr: LE.witryna, y: .75, h: hp - .5, w: 3, ciag: 1, od: .6, do: .6 }, ...piet({ nr: LE.pion, h: 1.95, w: 1.35, co: 2.9, od: .9, do: .9, glab: .08, rama: k2 }, 1, .65)], pasy: l > 3 ? [[.75 + hp - .5, .4, k2, .1]] : [] });
  } else { /* biura i nowe uczelnie: szkło, wstęgi okien, okna w ciemnych ramach albo szkło między słupami */
    [kol, k2, k3] = el(L_INST.biuro); const s = typ === 3 ? st * 1.6 % 1 : st; o.att = [.6, k2]; o.kol = kol; o.cok = [.45, 0x4a4d50];
    if (s < .24 && f > 1) { o.kol = k2; const nr = los() < .5 ? LE.szklo : LE.jasne; mur = (i, l) => ({ rz: [{ nr, y: .5, h: H - .6, w: 3.2, ciag: 1, war: f, od: .25, do: .25 }] }); }
    else if (s < .52) { const kas = los() < .6; mur = (i, l) => ({ mat: kas ? 'kaseton' : 'mur', rz: piet({ nr: LE.ciemne, h: 1.85, w: 3, ciag: 1, od: .5, do: .5 }, 0, .8) }); }
    else if (s < .76) { mur = (i, l) => ({ rz: piet({ nr: LE.biuro, h: 1.9, w: 2.5, co: 3.5, od: .8, do: .8, glab: .07, rama: k2 }, 0, .8), pasy: l > 4 && f > 1 ? [[.75 + hp - .25, .3, k3]] : [] }); }
    else mur = (i, l) => ({ rz: [{ nr: LE.szklo, y: .75, h: H - 1.1, w: 2.4, co: 3.1, war: f, od: .7, do: .7 }] });
  }
  o.sciana = (i, l, nx, nz, a, c) => {
    const S = mur(i, l, nx, nz) || {}; if (i !== fr) return S; const w = Math.min(typ === 2 ? 2.4 : 3.4, l * .5), u = l * (.32 + .36 * ((Math.abs(Math.round(a[0] * 3)) % 10) / 10)), kD = k2 || 0x5a6269;
    S.wlasne = () => { const e = .13, h = Math.min(2.9, H - .7); LRok(C, typ > 4 ? LE.wejscie : LE.wejscieB, a, c, u, .12, w, h, { od: e, glab: e, rama: 0xc9c6be }); LRdaszek(C, a, c, u, h + .16, w + 1.3, 1.7, kD, f > 1 && typ !== 2); return u; };
    /* okna parteru nie wchodzą na drzwi */ for (const r of S.rz || []) if (r.y < 3.2 && !r.war && !r.ciag) { const x0 = r.od === undefined ? .8 : r.od, x1 = l - (r.do === undefined ? .8 : r.do), L = x1 - x0, n = Math.max(1, Math.floor((L - r.w) / r.co) + 1), s0 = (x0 + x1) / 2 - (n - 1) * r.co / 2; r.bez = []; for (let j = 0; j < n; j++) if (Math.abs(s0 + j * r.co - u) < (w + r.w) / 2 + .1) r.bez.push(j); }
    return S;
  };
  const wej = LRblok(C, b, R, o); if (dz.length) sc((a, c, l, i) => { if (i < 0) { LSsciana('mur', a, c, 0, H, o.kol, 0, 0, 0, X, Z); if (l > 3) for (const r of piet({ h: 1.8, w: 2.2, nr: LE.szkolne })) { const n = Math.max(1, Math.floor((l - .6) / 3.2)); for (let j = 0; j < n; j++) LRok(C, r.nr, a, c, l * (j + .5) / n, r.y, r.w, r.h); } } });
  return wej;
}
