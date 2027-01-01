/* ============================================================
   TRZCINY — kępy trzcin i pałek wodnych przy brzegach stawów
   w Łodzi i przy rzece w zwykłym mieście. Rosną płatami, więc
   między nimi dalej widać wodę. Nigdy nie stoją na drodze,
   ścieżce ani przy moście. Kołyszą się na wietrze jak drzewa.
   ============================================================ */
'use strict';
function matTrzcin() {
  if (MAT.trzcina) return MAT.trzcina; const S = 512, c = plotno(S * 2, S), g = c.getContext('2d'), los = _lcg(5150), L = (a, b) => a + los() * (b - a), K = (v, r, z, n) => `rgb(${v * r | 0},${v * z | 0},${v * n | 0})`;
  for (let w = 0; w < 2; w++) {
    g.save(); g.beginPath(); g.rect(w * S + 2, 0, S - 4, S); g.clip(); g.translate(w * S, 0); const luk = x => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / S - .5) * 2, 2.6)), .6);
    /* liście: wąskie, zwężone ku górze, część załamana */
    for (let i = 0; i < 190; i++) { const t = i / 190, x = L(34, S - 34), h = L(.34, .97) * S * luk(x), od = L(-95, 95), v = lerp(88, 196, t) * L(.86, 1.1), sz = L(4, 8), kol = los() < .22 ? K(v, .98, .88, .55) : K(v, .66, .84, .40); g.fillStyle = kol; g.beginPath(); g.moveTo(x - sz * .6, S); g.quadraticCurveTo(x - sz * .5 + od * .15, S - h * .6, x + od, S - h); g.quadraticCurveTo(x + sz * .9 + od * .18, S - h * .56, x + sz * .6, S); g.fill(); }
    if (w === 0) /* pałki: brązowe kolby */ for (let i = 0; i < 9; i++) { const x = L(90, S - 90), h = L(.74, .96) * S * (.5 + .5 * luk(x)), od = L(-18, 18), y = S - h; g.strokeStyle = K(170, .72, .84, .44); g.lineWidth = 4; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .5, x + od, y); g.stroke(); g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = '#4a2f1c'; g.beginPath(); g.moveTo(x + od, y + 22); g.lineTo(x + od * .8, y + 74); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#7a5433'; g.beginPath(); g.moveTo(x + od - 2, y + 24); g.lineTo(x + od * .8 - 2, y + 70); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#b9a06a'; g.beginPath(); g.moveTo(x + od, y + 16); g.lineTo(x + od * 1.05, y - 4); g.stroke(); }
    else /* trzciny: pierzaste wiechy */ for (let i = 0; i < 26; i++) { const x = L(60, S - 60), h = L(.7, .93) * S * (.5 + .5 * luk(x)), od = L(-34, 34), v = L(150, 205); g.strokeStyle = K(v, .84, .84, .5); g.lineWidth = 3; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * .5, x + od, S - h); g.stroke(); for (let j = 0; j < 26; j++) { const t = j / 26, y = S - h + t * 74; g.strokeStyle = K(v * L(.62, .95), .94, .78, .6); g.lineWidth = L(1.6, 3); g.beginPath(); g.moveTo(x + od * (1 - t * .1), y); g.lineTo(x + od + L(4, 24) * (od < 0 ? -1 : 1) * (.3 + t), y + L(2, 15)); g.stroke(); } }
    g.restore();
  }
  const t = wycinanka(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return MAT.trzcina = zeSniegiem(new THREE.MeshLambertMaterial({ vertexColors: true, map: t, alphaTest: .36, side: THREE.DoubleSide }), false, true);
}
/* jedna kępa: trzy skrzyżowane płaty */
function kepaTrzcin(P, x, y, z, h, w, los) {
  const r = los() * Math.PI, u0 = los() < .42 ? 0 : .5, v = .7 + los() * .22, k = [v, v * (.96 + los() * .06), v * .94], d = .94 + los() * .12, kol = k.map(q => Math.min(1, q * d)); for (let i = 0; i < 3; i++) { const a = r + i * Math.PI / 3, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, nx = -Math.sin(a) * .35, nz = Math.cos(a) * .35; P.czworokat([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], kol, [u0, 0, u0 + .5, 0, u0 + .5, 1, u0, 1], [nx, .9, nz]); }
}
/* płaty trzcin: im dalej od progu, tym gęściej */
const gestoscTrzcin = (x, z) => { const f = (a, b, s) => Math.sin(x * a + s) * Math.sin(z * b + s * 1.7); return .5 + .25 * f(.071, .083, 1.3) + .17 * f(.19, .16, 4.1) + .1 * f(.47, .52, 2.2); };
/* stawy w Łodzi: brzeg wielokąta, bez linii, na których dzieli go granica komórki */
function LSbrzegi(C) {
  if (!C.woda || !C.woda.length) return 0; const { X, Z } = C, naG = (a, b) => [[0, X], [0, X + LK], [1, Z], [1, Z + LK]].some(([o, v]) => Math.abs(a[o] - v) < .15 && Math.abs(b[o] - v) < .15), los = _lcg(1 + Math.abs(Math.round(X * 7 + Z * 13)) % 99991); matTrzcin(); let n = 0;
  for (const q of C.woda) for (const r of q) for (let i = 0; i < r.length && n < 520; i++) {
    const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3 || naG(a, b)) continue; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    for (let s = los() * .8; s < L && n < 520; s += .62 + los() * .5) { const o = (los() - .5) * 1.5, x = a[0] + (b[0] - a[0]) * s / L + nx * o, z = a[1] + (b[1] - a[1]) * s / L + nz * o, g = gestoscTrzcin(x, z); if (g < .56 || los() > (g - .5) * 9) continue; const d = LSnaj(x, z, 14); if (d && (d.e.h || d.odl < d.e.w + 2.4)) continue; if (LSpola && [C.chod, C.row, C.serw, C.jezd].some(W => W && W.some(w => wWieloboku(w[0], x, z)))) continue; kepaTrzcin(partia('trzcina', X + 1, Z + 1), x, -.12, z, 1.05 + los() * .85 + (g - .5) * .9, 1 + los() * .5, los); n++; }
  }
  return C.trzcin = n;
}
/* rzeka w zwykłym mieście: tam, gdzie brzeg schodzi do lustra wody */
function brzegiRzeki() {
  const los = _lcg(9173); matTrzcin(); let n = 0; for (const b of [-1, 1]) for (let s = 4; s < RZEKA.L - 4; s += .8 + los() * .5) {
    const q = RZEKA.at(s), sn = Math.sin(q.k), cs = Math.cos(q.k), g = gestoscTrzcin(q.x + b * 40, q.z); if (g < .54 || los() > (g - .48) * 7) continue; let o = 0; for (let t = RZEKA_SZER - 7; t < RZEKA_SZER + 9; t += .5) { const T = wysTerenu(q.x - sn * b * t, q.z + cs * b * t); if (T && T.y > -1.62) { o = t; break; } } if (!o) continue;
    const t = o + (los() - .62) * 1.6, x = q.x - sn * b * t, z = q.z + cs * b * t; if (najblizszaDroga(x, z, undefined, 15) || odlegloscOd(KOLEJ, x, z) < 7) continue; const T = wysTerenu(x, z), y = Math.max(-1.75, Math.min(T ? T.y : -1.7, -1.3)) - .1; kepaTrzcin(partia('trzcina', x, z), x, y, z, 1.25 + los() * .9 + (g - .5) * .8, 1.1 + los() * .5, los); n++;
  }
  return brzegiRzeki.n = n;
}
