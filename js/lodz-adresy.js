/* ============================================================
   ADRESY — prawdziwe numery domów: tabliczki na ścianach i przy
   bramach, adres na pasku nawigacji i szukanie adresu.
   Dane: Overture Maps (adresy z polskiego rejestru PRG).
   ============================================================ */
'use strict';
/* wspólny obrazek ze znakami; tabliczka to rząd kafelków, więc nic się na siebie nie nakłada */
const L_NUM = { zn: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ/-', K: 48 };
function LSobrazNumerow() {
  if (L_NUM.m) return L_NUM.m; const c = plotno(2048, 64), g = c.getContext('2d'), K = L_NUM.K, N = '#12438f'; g.fillStyle = N; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 2048, 3); g.fillRect(0, 61, 2048, 3); g.font = "700 52px 'Barlow Semi Condensed',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...L_NUM.zn].forEach((z, i) => { g.save(); g.beginPath(); g.rect(i * K, 4, K, 56); g.clip(); g.fillText(z, i * K + K / 2, 35); g.restore(); }); const e = L_NUM.zn.length * K; g.fillRect(e + K / 2, 0, 3, 64); g.fillRect(e + K * 1.5 - 3, 0, 3, 64);
  const t = tekstura(c, false); t.generateMipmaps = true; return L_NUM.m = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12 });
}
function LSnumery(C) {
  const { X, Z, d } = C; C.adresy = []; if (!d.A) return; const c = new Czytnik(d.A), P = new Partia(), PS = new Partia(), K = L_NUM.K, il = L_NUM.zn.length, nis = zapis.ust.jakosc === 'niska', zrob = new Set();
  while (c.jest) {
    const nr = c.n(); let [x, z] = c.p(1, X, Z)[0], k = c.n() / 40; const n = d.U[c.n()], u = d.U[c.n()], B = nr ? C.bazy[nr - 1] : null; if (nr) { C.adresy.push({ x, z, n, u }); LSnumerSzczyt(C, PS, nr, n, C.bazy[nr - 1] && WYS.H ? (a, b) => C.bazy[nr - 1].m - WYS.m(a, b) : () => 0); } if (nis && !nr || LRpusto(x, z, 'numer')) continue;
    let y = nr ? 1.75 : .82, s = nr ? 1 : .85; if (B && B.rd >= 1 && B.rd <= 4) { y = 2.75; s = 1.5; } if (B && B.h < 3.6) y = Math.min(y, 1.7);
    if (B && B.wej && !zrob.has(nr)) { const w = B.wej, q = kl(w.u, .25, w.l - .25) / w.l; x = lerp(w.a[0], w.c[0], q); z = lerp(w.a[1], w.c[1], q); k = Math.atan2(-(w.c[0] - w.a[0]), w.c[1] - w.a[1]); } else if (zrob.has(nr) && nr) y += .32 * s; zrob.add(nr);
    const nx = Math.cos(k), nz = Math.sin(k), tx = -nz, tz = nx, h = .24 * s, w1 = h * .72, br = h * .22, od = nr ? .075 : .03, dy = B && WYS.H ? (a, b) => B.m - WYS.m(a, b) : () => 0; let a = -(n.length * w1 + 2 * br) / 2;
    /* patrząc na ścianę z zewnątrz, w prawo idzie się w kierunku −t */
    const kaf = (w, u0, u1) => { const p = (b, v) => { const X0 = x + nx * od - tx * b, Z0 = z + nz * od - tz * b; return [X0, v + dy(X0, Z0), Z0]; }; P.czworokat(p(a, y), p(a + w, y), p(a + w, y + h), p(a, y + h), 0xffffff, [u0 / 2048, 0, u1 / 2048, 0, u1 / 2048, 1, u0 / 2048, 1]); a += w; };
    kaf(br, il * K + K / 2, il * K + K / 2 + 14); for (const q of n) { const i = Math.max(0, L_NUM.zn.indexOf(q)); kaf(w1, i * K + 3, (i + 1) * K - 3); } kaf(br, il * K + K * 1.5 - 14, il * K + K * 1.5);
  }
  C.szczyty = null; if (PS.i.length) { const m = new THREE.Mesh(PS.geometria(), LSobrazSzczytow()); m.matrixAutoUpdate = false; m.receiveShadow = true; C.G.add(m); }
  if (!P.i.length) return; const m = new THREE.Mesh(P.geometria(), LSobrazNumerow()); m.matrixAutoUpdate = false; m.receiveShadow = true; C.G.add(m);
}
/* adres domu, przy którym stoi auto: „Janów 2F” */
lodz.adres = function (x, z, R) {
  let m = R || 27, o = null; const a = Math.floor(x / LK), b = Math.floor(z / LK); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const C = this.kom.get((a + i) + '|' + (b + j)); if (!C || !C.adresy) continue; for (const q of C.adresy) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; o = q; } } } return o ? Lskrot(o.u) + ' ' + o.n : '';
};
/* „Pankiewicza 12”, „Janów 2f”: [nazwa, x, z] albo null */
lodz.szukajAdresu = async function (t) {
  const r = t.trim().match(/^(.*?\D)[\s,]+(\d+\s?[a-zA-Z]{0,2}(?:\/\d+[a-zA-Z]?)?)$/); if (!r) return null; if (typeof LODZ_ADRESY === 'undefined') await wczytajSkrypt('js/lodz/adresy.js');
  const q = Lprosto(r[1]), n = r[2].replace(/\s/g, '').toUpperCase(), M = []; for (const u in LODZ_ADRESY) { const p = Lprosto(u), w = p === q ? 3 : p.endsWith(' ' + q) ? 2 : p.startsWith(q) || p.split(/[ -]/).some(s => s.startsWith(q)) && q.length > 3 ? 1 : 0; if (w) M.push([w, u]); } M.sort((a, b) => b[0] - a[0]);
  let bl = null; for (const [w, u] of M) { const [l, g] = LODZ_ADRESY[u], c = new Czytnik(g), L = l.split(','); let x = 0, z = 0; for (const s of L) { x += c.z(); z += c.z(); if (s === n) return { nazwa: u + ' ' + s, ul: u, x, z }; const d = Math.abs(parseInt(s) - parseInt(n)); if (w > 1 && (!bl || d < bl.d)) bl = { d, nazwa: u + ' ' + s, ul: u, x, z, blisko: true }; } } return bl;
};
