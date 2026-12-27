/* ============================================================
   OMIJANIE AUT PRZEZ PIESZYCH
   Pieszy idzie po swojej linii (chodnik, przejście). Gdy na tej
   linii stoi auto, obchodzi je bokiem i wraca na linię. Nigdy nie
   przechodzi na wylot, a linia czeka na niego, aż ją dogoni.
   ============================================================ */
const OBEJSCIE = { m: .4, dalej: 1.3 };
/* odcinek a-b przecina prostokąt o połówkach hx, hz: zwraca początek i koniec przecięcia albo null */
function przetnij(ax, az, bx, bz, hx, hz) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (const [p, d, h] of [[ax, dx, hx], [az, dz, hz]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= h) return null; continue; } let a = (-h - p) / d, b = (h - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t1 - t0 < 1e-6) return null; } return [t0, t1];
}
const autaPieszych = (x, z, r) => { const l = []; if (gracz && !gracz.duch && Math.hypot(gracz.x - x, gracz.z - z) < r) l.push(gracz); for (const L of [ruch.goscie, ruch.auta]) for (const a of L) if (Math.abs(a.x - x) < r && Math.abs(a.z - z) < r) l.push(a); return l; };
const doAuta = (a, x, z) => { const c = Math.cos(a.k), s = Math.sin(a.k), dx = x - a.x, dz = z - a.z; return [dx * c + dz * s, -dx * s + dz * c]; }, zAuta = (a, x, z) => { const c = Math.cos(a.k), s = Math.sin(a.k); return [a.x + x * c - z * s, a.z + x * s + z * c]; };
/* najbliższe miejsce tuż przy aucie, na zewnątrz */
function przyAucie(a, x, z, m) { const [lx, lz] = doAuta(a, x, z), hx = a.dl / 2 + m, hz = a.sz / 2 + m, ex = hx - Math.abs(lx), ez = hz - Math.abs(lz); if (ex <= 0 || ez <= 0) return null; return ex < ez ? zAuta(a, (lx < 0 ? -1 : 1) * (hx + .01), lz) : zAuta(a, lx, (lz < 0 ? -1 : 1) * (hz + .01)); }
/* droga dookoła auta w jedną stronę (kier 1 albo -1): kolejne rogi */
function rogiAuta(a, R, E, m, kier) {
  const hx = a.dl / 2 + m, hz = a.sz / 2 + m, K = [[hx, hz], [-hx, hz], [-hx, -hz], [hx, -hz]], r = doAuta(a, ...R), e = doAuta(a, ...E), wolne = (p, q) => !przetnij(p[0], p[1], q[0], q[1], hx - .03, hz - .03); if (wolne(r, e)) return { l: [], d: Math.hypot(r[0] - e[0], r[1] - e[1]) };
  let naj = null; for (let i = 0; i < 4; i++) { if (!wolne(r, K[i])) continue; const l = [K[i]]; let d = Math.hypot(r[0] - K[i][0], r[1] - K[i][1]); for (let n = 0, j = i; n < 3 && !wolne(l[l.length - 1], e); n++) { const k = (j + kier + 4) % 4; d += Math.hypot(K[k][0] - K[j][0], K[k][1] - K[j][1]); l.push(K[k]); j = k; } const o = l[l.length - 1]; if (!wolne(o, e)) continue; d += Math.hypot(o[0] - e[0], o[1] - e[1]); if (l.length === 1) { const w = r[0] * K[i][1] - r[1] * K[i][0]; if (w * kier < -1e-6) continue; } if (!naj || d < naj.d) naj = { l, d }; }
  if (naj) naj.l = naj.l.map(p => zAuta(a, ...p)); return naj;
}
const zajeteDlaPieszego = (x, z, a) => autaPieszych(x, z, 8).some(q => q !== a && wProstokacie(q, x, z, .25)) || przeszkodyPrzy(x, z).some(q => wypchnij(q, x, z, .2));
/* p.x, p.z = miejsce na linii; po wywołaniu prawdziwe miejsce. Zwraca prędkość, z jaką pieszy naprawdę idzie */
function ominAuta(p, v, dt) {
  const N = [p.x, p.z], O = p.ob; if (O && (Math.hypot(O.x - N[0], O.z - N[1]) > 9 || dt > .5)) p.ob = null; let B = p.ob; if (B) B.czeka = false;
  const R = B ? [B.x, B.z] : p.px === undefined || Math.hypot(p.px - N[0], p.pz - N[1]) > .6 ? N.slice() : [p.px, p.pz], ruszyl = p.nx === undefined ? 0 : Math.hypot(N[0] - p.nx, N[1] - p.nz); if (ruszyl > .001 && ruszyl < .6) { p.ux = (N[0] - p.nx) / ruszyl; p.uz = (N[1] - p.nz) / ruszyl; } p.nx = N[0]; p.nz = N[1];
  const L = autaPieszych(N[0], N[1], 8), m = B ? B.m : OBEJSCIE.m + (p.kol || 0) * .42 + (p.str0 < 0 ? .5 : 0); let a = null, E = N, blok = false;
  if (L.length || B) {
    /* auto na linii: cel jest za autem, tam gdzie linia z niego wychodzi */
    let naj = 9; for (const q of L) { const l = doAuta(q, ...N), w = Math.abs(l[0]) < q.dl / 2 + m && Math.abs(l[1]) < q.sz / 2 + m, idzie = v > .1 && p.ux !== undefined; if (!w && !idzie) continue; if (!idzie) { if (naj > 0) { naj = 0; a = q; E = przyAucie(q, N[0], N[1], m) || N; } continue; } const zas = 9, k = doAuta(q, N[0] + p.ux * zas, N[1] + p.uz * zas), t = przetnij(l[0], l[1], k[0], k[1], q.dl / 2 + m, q.sz / 2 + m); if (!t || t[0] * zas > OBEJSCIE.dalej || t[0] * zas >= naj) continue; naj = t[0] * zas; a = q; E = [N[0] + p.ux * (t[1] * zas + .05), N[1] + p.uz * (t[1] * zas + .05)]; }
    if (a && Math.abs(a.v) > .4 && !B) a = przyAucie(a, R[0], R[1], .3) ? a : null;
    if (a && !B) B = p.ob = { x: R[0], z: R[1], m, kier: 0, a: null };
  }
  if (!B) { p.px = p.x; p.pz = p.z; return v; }
  /* auto najechało na pieszego powoli albo pieszy pojawił się pod autem: odsuwa się na bok */
  let X = R[0], Z = R[1], uciek = 0; for (const q of autaPieszych(X, Z, 8)) { const w = przyAucie(q, X, Z, .3); if (w && Math.abs(q.v) < 1) { const d = Math.hypot(w[0] - X, w[1] - Z), k = Math.min(1, 3.2 * dt / d); X += (w[0] - X) * k; Z += (w[1] - Z) * k; uciek = d; } }
  /* droga do celu: prosto albo rogami auta, które stoi pomiędzy */
  let C = E, mam = 1e9; const po = [E[0], E[1]]; let zaw = a; if (!zaw) for (const q of L) { const r = doAuta(q, X, Z), e = doAuta(q, ...po); if (przetnij(r[0], r[1], e[0], e[1], q.dl / 2 + .36, q.sz / 2 + .36)) zaw = q; }
  if (zaw) {
    const M = zaw === a ? m : .4; if (B.a !== zaw) { B.a = zaw; B.kier = 0; } B.t = (B.t || 0) - dt; const dr = [1, -1].map(k => { const w = rogiAuta(zaw, [X, Z], po, M, k); if (w && w.l.some(q => zajeteDlaPieszego(q[0], q[1], zaw))) w.zle = true; return w; }), koszt = w => (w ? w.d + (w.zle ? 40 : 0) : 1e9);
    const i = B.kier ? (B.kier > 0 ? 0 : 1) : koszt(dr[0]) <= koszt(dr[1]) ? 0 : 1; let w = dr[i]; if (!w || w.zle) { if (B.t <= 0) { B.t = 1; B.kier = 0; w = koszt(dr[0]) <= koszt(dr[1]) ? dr[0] : dr[1]; } } else if (!B.kier && w.l.length) B.kier = i ? -1 : 1; if (w && !w.zle) { C = w.l[0] || po; mam = w.d; } else blok = true;
  }
  let dx = C[0] - X, dz = C[1] - Z, d = Math.hypot(dx, dz), vr = 0; if (d > .02 && !blok) { vr = Math.max(p.tempo || 1.3, v) * (a ? 1.12 : 1.3); dx /= d; dz /= d;
    for (const q of autaPieszych(X, Z, 9)) if (Math.abs(q.v) > .4 && wProstokacie(q, X + dx * 1.2, Z + dz * 1.2, .4)) vr = 0;
    /* nie wchodź na plecy temu, kto idzie przed tobą dookoła tego samego auta */
    if (vr) for (const q of ruch.piesi) if (q !== p && q.ob && !q.upadek) { const ex = q.x - X, ez = q.z - Z, f = ex * dx + ez * dz; if (f > .05 && f < .62 && Math.abs(-ex * dz + ez * dx) < .32 && q.ob.dx * dx + q.ob.dz * dz > .3) vr = Math.min(vr, q.ob.v * .9); }
    const k = Math.min(d, vr * dt); X += dx * k; Z += dz * k; B.dx = dx; B.dz = dz; if (dt > 0) vr = Math.min(vr, k / dt); }
  B.v = vr; if (uciek && !vr) vr = 1.2; const zost = Math.hypot(N[0] - X, N[1] - Z); B.x = X; B.z = Z; B.czeka = !a && zost > .5;
  if (vr > .1) { const k = Math.atan2(B.dz || 0, B.dx || 1); B.k = kat((B.k === undefined ? p.k : B.k) + kat(k - (B.k === undefined ? p.k : B.k)) * Math.min(1, dt * 7)); } else if (B.k === undefined) B.k = p.k;
  if (!a && !zaw && zost < .04) { p.ob = null; p.k = B.k; X = N[0]; Z = N[1]; } else p.k = B.k; p.x = p.px = X; p.z = p.pz = Z; return vr;
}
/* stawia pieszego na ekranie; ch = wysokość chodnika */
function postawPieszego(p, v, ch) {
  const N = [p.x, p.z], dt = p.dtR || 0, f = p.faza, vr = ominAuta(p, v, dt); if (p.ob) { p.faza = (p.f0 === undefined ? f : p.f0) + vr * dt * tempoKrokow(vr); if (p.ob.czeka) p.v = 0; } const k = p.o.os.at(p.s).k, b = p.bok - (p.x - N[0]) * Math.sin(k) + (p.z - N[1]) * Math.cos(k); ustawCzlowieka(p.i, p.x, Math.abs(b) > p.o.u.pol ? ch : .01, p.z, p.k, p.faza, vr > 2.6 ? 2 : vr > .1 ? 1 : 0, p.sk);
}
