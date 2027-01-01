/* ============================================================
   TEREN I WODA — auto jedzie po prawdziwym kształcie ziemi,
   krzaki je hamują, a w rzece najpierw pływa, a potem tonie.
   ============================================================ */
'use strict';
const POZIOM_WODY = -1.55;
/* płaskie place, po których można jeździć (np. stacja paliw) */
swiat.plaskie = [];
const naPlaskim = (x, z) => swiat.plaskie.some(q => Math.abs(x - q.x) < 26 && Math.abs(z - q.z) < 26 && wypchnij(q, x, z, .01));
/* wysokość nawierzchni albo ziemi w tym miejscu */
function grunt(x, z) {
  if (Math.abs(x - PLAC.x) < 29.5 && Math.abs(z - PLAC.z) < 24.5) return .03 + (Math.abs(z - PLAC.z - GORKA.z) < GORKA.pol + .6 ? profilGorki(x - PLAC.x) : 0);
  const n = najblizszaDroga(x, z, undefined, 70); let e = 99; if (n) { const u = n.o.u; if (n.odl < u.pol) return 0; const zw = n.bok > 0 ? 1 : -1, g = glebokoscZatoki(n.o, zw, n.s); if (n.odl < u.pol + g) return 0; e = n.odl - u.pol - g - (u.chodnik ? CHOD : 0); if (e < 40 && wezelW(x, z)) return 0; if (u.zamieszkania) for (const w of [wezly[n.o.a], wezly[n.o.b]]) if (w.rodzaj === 'k' && Math.hypot(x - w.x, z - w.z) < 8.5) return 0; if (e < 0) return .13 * wysChodnika(x, z); }
  if (naPlaskim(x, z)) return .04; if (n && e < 1.4 && odlegloscOd(RZEKA, x, z) < RZEKA_SZER + 10) return 0; const T = wysTerenu(x, z); if (!T) return 0; let y = T.y; if (e > 1 && odlegloscOd(KOLEJ, x, z) < 3.2) y = Math.max(y, .14 * gladko(6, 15, Math.min(...PRZEJAZDY.map(q => Math.hypot(q.x - x, q.z - z))))); return e < 1.1 ? lerp(n.o.u.chodnik ? .1 : 0, y, gladko(0, 1.1, e)) : y;
}
/* głębokość wody pod autem; na moście zero */
function glebia(x, z) { if (Math.abs(x) > SWIAT_X / 2 || odlegloscOd(RZEKA, x, z) > RZEKA_SZER + 12) return 0; const y = grunt(x, z); return y < -.6 ? Math.max(0, POZIOM_WODY - y) : 0; }
/* ustawia auto na ziemi czterema kołami */
function poTerenie(g, dt, poza) {
  const c = Math.cos(g.k), s = Math.sin(g.k), K = g.skala || 1, A = g.czolg ? 2.5 : 1.24 * K, B = g.czolg ? 1.45 : .72 * K, o = g.czolg ? 0 : .02 * K, h = (a, b) => { const X = g.x + c * a - s * b, Z = g.z + s * a + c * b, y = grunt(X, Z) + (zawal.l.length ? zawal.wys(X, Z) : 0); if (g.mgs && y < POZIOM_WODY + .14 && glebia(X, Z) > 0) return POZIOM_WODY + .14; return g.czolg && (y < POZIOM_WODY - ZANURZ || g.plynie && y > -.35 && y < .2 && odlegloscOd(RZEKA, X, Z) < RZEKA_SZER - 1) ? POZIOM_WODY - ZANURZ : y; }, pl = h(A + o, -B), pp = h(A + o, B), tl = h(o - A, -B), tp = h(o - A, B), y = (pl + pp + tl + tp) / 4, po = Math.atan2((pl + pp - tl - tp) / 2, 2 * A), pr = -Math.atan2((pp + tp - pl - tl) / 2, 2 * B), f = dt ? Math.min(1, dt * 13) : 1, do0 = (v, w) => { v += (w - v) * f; return Math.abs(v - w) < .0004 ? w : v; };
  g.wys = do0(g.wys || 0, y); g.pochyl = do0(g.pochyl || 0, po); g.bokiem = do0(g.bokiem || 0, pr); g.spad = poza && Math.abs(g.pochyl) > .012 ? Math.sin(g.pochyl) : 0;
}

/* ---------- krzaki: szeleszczą i hamują ---------- */
const krzaki = new Map();
function dodajKrzak(x, z, r) { for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) { const k = i + ':' + j; if (!krzaki.has(k)) krzaki.set(k, []); krzaki.get(k).push([x, z, r]); } }
function wKrzakach(g, dt) {
  const V = Math.abs(g.v); if (V < .4 || !swiat.miasto.visible) return; for (const [x, z, r] of kola3(g)) for (const q of krzaki.get(Math.floor(x / 8) + ':' + Math.floor(z / 8)) || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2] * .8 + r * .8) { g.v *= Math.exp(-dt * (1.6 + V * .05)); if (Math.random() < dt * (4 + V)) { for (let i = 0; i < 4; i++) czastka(q[0] + rozrzut(.6), (g.wys || 0) + losuj(.3, 1.1), q[1] + rozrzut(.6), rozrzut(1.2) + Math.cos(g.kv) * g.v * .2, losuj(.6, 2.2), rozrzut(1.2) + Math.sin(g.kv) * g.v * .2, losuj(.8, 1.7), losuj(.07, .13), .08, K_LISC, 1, 2.4, 1.4); if (Math.random() < .4) dzwiek.stuk(.05); } return; }
}

/* ---------- rzeka: rozbryzg, pływanie, tonięcie ---------- */
function rozbryzg(x, z, sila, vx, vz) { const n = Math.min(90, 10 + sila * 7 | 0); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = losuj(.4, 1) * (1 + sila * .32); czastka(x + Math.cos(a) * losuj(.3, 1.3), POZIOM_WODY + .1, z + Math.sin(a) * losuj(.3, 1.3), Math.cos(a) * v + (vx || 0) * .4, losuj(.5, 1) * (1.4 + sila * .42), Math.sin(a) * v + (vz || 0) * .4, losuj(.6, 1.5), losuj(.1, .3), losuj(.4, 1.1), i % 3 ? K_WODA : K_SNIEG, .6, 8.5, .6, POZIOM_WODY + .02); } }
const ZANURZ = 1.02; // czołg pływa: tyle kadłuba jest pod wodą
function plywaCzolg(g, dt) {
  const c = Math.cos(g.k), s = Math.sin(g.k), V = Math.abs(g.v), gl = glebia(g.x, g.z), p = glebia(g.x + c * 2.9, g.z + s * 2.9), W = p > .15 || gl > .15; if (!W) { g.mokre = 0; g.plynie = 0; g.suchy = [g.x, g.z]; return; }
  const zn = Math.sign(g.v) || 1, x1 = g.x + c * zn * 3.4, z1 = g.z + s * zn * 3.4; if (!g.mokre) { g.mokre = 1; rozbryzg(g.x + c * 3, g.z + s * 3, 5 + V * 1.3, c * g.v, s * g.v); rozbryzg(g.x + c * 3.4, g.z + s * 3.4, 4 + V, c * g.v, s * g.v); dzwiek.plusk(1); gra.wstrzas = Math.max(gra.wstrzas || 0, Math.min(.6, V / 14)); }
  const pl = gl > ZANURZ * .8; if (pl && !g.plynie) { g.plynie = 1; ui.komunikat(['Czołg płynie', 'Steruj jak na lądzie. Wyjedź na brzeg, gdzie jest łagodnie.'], 'ok', 3600); }
  /* pod most się nie zmieści */
  if (pl && glebia(x1, z1) < .1 && grunt(x1, z1) > -.35) { const n = najblizszaDroga(x1, z1, undefined, 12); if (n && n.odl < n.o.u.pol + 1.6) { g.x -= c * g.v * dt * 1.6; g.z -= s * g.v * dt * 1.6; if (V > 1.5) { dzwiek.stuk(.6); iskry(x1, .1, z1, -c * zn, -s * zn, 5); gra.wstrzas = .4; } g.v *= -.15; } }
  g.v *= Math.exp(-dt * (pl ? .55 + V * .11 : .5)); if (pl && V > 6.5) g.v *= Math.exp(-dt * 1.4); const t = gra.czas; g.falaY = pl ? Math.sin(t * 1.9) * .045 + Math.sin(t * 3.1 + 1) * .02 : 0; g.falaP = pl ? Math.sin(t * 1.5) * .012 - Math.min(.05, g.gaz * .035) * zn * -1 : 0;
  /* odkos przed dziobem, piana za gąsienicami */
  if (V > .7) { for (const b of [-1, 1]) { if (Math.random() < dt * (10 + V * 7)) czastka(g.x + c * zn * 3.5 - s * b * 1.5, POZIOM_WODY + .08, g.z + s * zn * 3.5 + c * b * 1.5, c * g.v * .45 - s * b * losuj(.8, 2.2), losuj(.4, 1.1 + V * .16), s * g.v * .45 + c * b * losuj(.8, 2.2), losuj(.6, 1.2), .16, losuj(.5, 1), K_SNIEG, .5, 5, .8, POZIOM_WODY + .02); if (Math.random() < dt * (14 + V * 6)) czastka(g.x - c * zn * 3.7 - s * b * 1.35 + rozrzut(.3), POZIOM_WODY + .05, g.z - s * zn * 3.7 + c * b * 1.35 + rozrzut(.3), -c * zn * 1.4 + rozrzut(.5), 0, -s * zn * 1.4 + rozrzut(.5), losuj(1.8, 3.4), .35, losuj(1.1, 2), K_SNIEG, .34, 0, .7, POZIOM_WODY + .03); } if (Math.random() < dt * 1.4) dzwiek.plusk(.16 + V * .03); }
}
function krokWody(g, dt) {
  if (g.czolg) { g.falaY = g.falaP = 0; plywaCzolg(g, dt); return; }
  const w = g.tonie; if (!w) {
    const c = Math.cos(g.k), s = Math.sin(g.k), a = glebia(g.x + c * 1.7, g.z + s * 1.7), b = glebia(g.x, g.z), V = Math.abs(g.v); if (a <= .02 && b <= .02) { g.mokre = 0; return; } const d = Math.max(b, a * .6);
    if (!g.mokre) { g.mokre = 1; rozbryzg(g.x + c * 1.8, g.z + s * 1.8, V, c * g.v, s * g.v); dzwiek.plusk(Math.min(1, .25 + V / 14)); gra.wstrzas = Math.min(.6, V / 18); } g.v *= Math.exp(-dt * (1.2 + d * 3)); if (V > 1 && Math.random() < dt * 30) rozbryzg(g.x + c * 1.6 + rozrzut(.8), g.z + s * 1.6 + rozrzut(.8), V * .18, c * g.v, s * g.v);
    if (b > .72) { g.tonie = { t: 0, y: g.wys, p: g.pochyl || 0, b: g.bokiem || 0, vx: Math.cos(g.kv) * g.v, vz: Math.sin(g.kv) * g.v }; g.awar = true; rozbryzg(g.x, g.z, 6 + V, 0, 0); dzwiek.plusk(1); ui.komunikat(['Auto wpadło do rzeki!', 'Silnik zgasł, woda wlewa się do środka.'], 'zle', 4200); } return;
  }
  w.t += dt; g.v = 0; g.zgasl = true; const pl = gladko(1.6, 5.2, w.t), h = Math.exp(-dt * .8), dno = grunt(g.x, g.z); w.vx *= h; w.vz *= h; if (pl < .8) { let naj = 0, m = 1e9, sx = 0, sz = 0; for (let i = 0; i < RZEKA.p.length; i += 3) { const d = (RZEKA.p[i][0] - g.x) ** 2 + (RZEKA.p[i][1] - g.z) ** 2; if (d < m) { m = d; naj = RZEKA.d[i]; sx = RZEKA.p[i][0] - g.x; sz = RZEKA.p[i][1] - g.z; } } const k = RZEKA.at(naj).k; w.vx += Math.cos(k) * .35 * dt; w.vz += Math.sin(k) * .35 * dt; const l = Math.hypot(sx, sz); if (l > 2) { w.vx += sx / l * .75 * dt; w.vz += sz / l * .75 * dt; } }
  const nx = g.x + w.vx * dt, nz = g.z + w.vz * dt; if (glebia(nx, nz) > .5) { g.x = nx; g.z = nz; } else w.vx = w.vz = 0; g.k = kat(g.k + dt * .07 * (1 - pl)); g.kv = g.k; const fala = Math.sin(w.t * 2.4) * .06 * (1 - pl), unosi = POZIOM_WODY - .42 + fala, cel = Math.max(dno, lerp(unosi, dno, pl)); w.y += (cel - w.y) * Math.min(1, dt * 4); g.wys = w.y; const f = Math.min(1, dt * 1.6); w.p += (-(.16 * gladko(.4, 2.5, w.t) + .1 * pl) * (1 - gladko(4.4, 5.6, w.t) * .7) - w.p) * f; w.b += (Math.sin(w.t * 1.7) * .05 - w.b) * f; g.pochyl = w.p; g.bokiem = w.b; g.spad = 0;
  if (Math.random() < dt * (8 + 26 * pl)) czastka(g.x + rozrzut(1.3), POZIOM_WODY + .04, g.z + rozrzut(1.1), rozrzut(.2), losuj(.1, .7), rozrzut(.2), losuj(.3, .8), .06, losuj(.14, .34), K_SNIEG, .55, 1.4, 1, POZIOM_WODY + .02); if (Math.random() < dt * 2.2) dzwiek.plusk(.12);
  if (w.t > 6.2 && !w.koniec) { w.koniec = true; if (gra.cicho || gra.lekcja.egzamin || gra.stan !== 'jazda') { if (gra.lekcja.egzamin) sedzia.blad('woda', null, 5); if (gra.stan === 'jazda') { ustawNaPasie(); g.awar = false; ui.komunikat('Strażacy wyciągnęli auto z rzeki. Jedź dalej.', '', 4200); } } else { sedzia.blad('woda', null, 5); if (gra.stan === 'jazda') { gra.wypadek({ typ: 'woda', wina: true }); gra.awT = .05; } } }
}
/* fale na wodzie: mapa nierówności, która powoli płynie z prądem */
function texFale() {
  const N = 256, c = plotno(N), g = c.getContext('2d'), I = g.createImageData(N, N), F = []; let z = 77; const R = () => (z = z * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = R() * TAU, k = 2 + R() * R() * 26; F.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), R() * TAU, 1 / (1 + k * .55)]); }
  const H = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0; for (const [a, b, f, w] of F) h += Math.sin((a * x + b * y) / N * TAU + f) * w; H[y * N + x] = h; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], f = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x], l = Math.hypot(e * 1.6, f * 1.6, 1), i = (y * N + x) * 4; I.data[i] = (-e * 1.6 / l * .5 + .5) * 255; I.data[i + 1] = (f * 1.6 / l * .5 + .5) * 255; I.data[i + 2] = (1 / l * .5 + .5) * 255; I.data[i + 3] = 255; } g.putImageData(I, 0, 0); const t = tekstura(c, true); t.encoding = THREE.LinearEncoding; t.repeat.set(1.7, 1.7); return t;
}
function plynieWoda(dt) { const m = MAT.woda; if (m && m.normalMap) { m.normalMap.offset.x = (m.normalMap.offset.x + dt * .021) % 1; m.normalMap.offset.y = (m.normalMap.offset.y + dt * .034) % 1; } const e = document.getElementById('podwoda'), p = kamera.position, w = swiat.miasto && swiat.miasto.visible && p.y < POZIOM_WODY + .02 && odlegloscOd(RZEKA, p.x, p.z) < RZEKA_SZER + 12; if (e && e.hidden === w) e.hidden = !w; }
/* wszystko, co stoi na wysokości zderzaka, jest twarde: przybudówki, schody, ławki */
function utwardz(R, W, D, fn) {
  const q0 = R.prz, dom = { x: R.x, z: R.z, k: R.k, y: R.y, rodz: q0 && q0.bud, q: [], p: q0 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const e = R.p(a * q0.w / 2, 0, b * q0.d / 2); return [e[0], e[2]]; }) : null }; if (q0 && R.stoi) { q0.dom = dom; dom.q.push(q0); } const zap = Rama.zapis, L = Rama.zapis = []; if (q0) zapamietajDom(dom, fn); else fn(); if (q0 && W) cienPrzyScianie([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const e = R.p(a * W / 2, 0, b * D / 2); return [e[0], e[2]]; }), (x, z) => Math.max(grunt(x, z), R.y) + .03, 1, R.x, R.z); Rama.zapis = zap; if (zap) zap.push(...L); for (const q of L) { if (q.r !== R && q.r.k !== R.k) continue; const w = q.x1 - q.x0, d = q.z1 - q.z0; if (q.y0 > 1 || q.y1 < .42 || w * d < .015) continue; if (W && q.x0 > -W / 2 - .2 && q.x1 < W / 2 + .2 && q.z0 > -D / 2 - .2 && q.z1 < D / 2 + .2) continue; const m = q.r.p((q.x0 + q.x1) / 2, 0, (q.z0 + q.z1) / 2); const e = { x: m[0], z: m[2], k: q.r.k, w: Math.max(w, .08), d: Math.max(d, .08) }; if (q0) { e.dom = dom; dom.q.push(e); } dodajPrzeszkode(e); }
}
