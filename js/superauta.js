/* ============================================================
   SUPERAUTA — modele i osiągi aut z trybu wyścigowego.
   Nazwy i kształty są wymyślone na potrzeby gry.
   ============================================================ */
'use strict';
Object.assign(TYPY, {
  sokol: { sup: { skrzydlo: 1, pasy: 1, wloty: 1, wydech: 2 }, dl: 4.45, sz: 1.98, os: [-1.31, 1.35], kolo: .345, kab: [.98, -.02, -.62, -1.7, 1.13], pas: .8, prof: [[-2.22, .3, .74, .86], [-2.1, .18, .85, .97], [-1.35, .13, .88, .99], [-.2, .11, .78, .93], [.7, .11, .775, .94], [1.36, .12, .75, .985], [1.86, .14, .6, .96], [2.14, .16, .49, .92], [2.22, .21, .43, .84]] },
  piorun: { sup: { skrzydlo: 0, pasy: 0, wloty: 2, wydech: 3, listwa: 1 }, dl: 4.62, sz: 2.0, os: [-1.36, 1.42], kolo: .35, kab: [1.12, .1, -.5, -1.95, 1.11], pas: .79, prof: [[-2.31, .32, .68, .82], [-2.16, .19, .78, .95], [-1.4, .13, .84, 1], [-.2, .11, .76, .93], [.8, .11, .765, .945], [1.45, .12, .74, .99], [1.95, .13, .55, .97], [2.22, .15, .44, .93], [2.31, .2, .38, .85]] },
  husaria: { sup: { skrzydlo: 2, pasy: 2, wloty: 1, wydech: 4 }, dl: 4.56, sz: 2.02, os: [-1.33, 1.4], kolo: .355, kab: [.94, -.04, -.7, -1.6, 1.17], pas: .82, prof: [[-2.28, .3, .8, .88], [-2.16, .18, .9, .99], [-1.35, .13, .92, 1.01], [-.2, .11, .8, .94], [.7, .11, .8, .95], [1.4, .12, .8, 1], [1.92, .14, .68, .98], [2.2, .16, .55, .94], [2.28, .22, .47, .86]] },
  zefir: { sup: { skrzydlo: 1, pasy: 3, wloty: 0, wydech: 1 }, dl: 4.1, sz: 1.9, os: [-1.2, 1.26], kolo: .33, kab: [.94, 0, -.55, -1.42, 1.12], pas: .79, prof: [[-2.05, .3, .72, .82], [-1.94, .18, .81, .92], [-1.25, .13, .84, .945], [-.2, .11, .765, .9], [.7, .11, .76, .905], [1.28, .12, .73, .94], [1.72, .14, .6, .92], [1.97, .16, .5, .88], [2.05, .21, .44, .8]] },
  rekin: { sup: { skrzydlo: 3, pasy: 0, wloty: 2, wydech: 2, pletwa: 1 }, dl: 4.68, sz: 2.04, os: [-1.38, 1.46], kolo: .355, kab: [1.16, .16, -.42, -1.75, 1.14], pas: .8, prof: [[-2.34, .34, .76, .88], [-2.2, .2, .83, .99], [-1.42, .14, .87, 1.02], [-.2, .11, .77, .93], [.82, .11, .77, .95], [1.48, .12, .76, 1.01], [2, .13, .52, .99], [2.26, .15, .4, .96], [2.34, .19, .34, .88]] }
});
/* opływowa kabina: szyba, dach i tył w jednej łagodnej linii */
for (const id of ['sport', 'sokol', 'piorun', 'husaria', 'zefir', 'rekin']) {
  const t = TYPY[id], [a, b, c, d, h] = t.kab, p = t.pas; FELGI[id] = 6;
  Object.assign(t, { linia: [[a + .12, p - .04], [lerp(a, b, .5), lerp(p, h, .6)], [b + .06, h - .04], [b - .22, h], [c + .12, h - .012], [c - .1, h - .055], [lerp(c, d, .55), lerp(h, p, .48)], [d, p + .05], [d - .14, p + .01]], xp: b + .04, xt: c - .12, xk: d + .16, okno: [a - .12, c - .4], sl: [], wb: .9, wt: .64, rog: .12, atrapa: 0 });
}
/* nazwa, opis, kolor fabryczny, osiągi; paski 0–100 pokazujemy przy wyborze */
const SUPERAUTA = [
  { id: 'sokol', nazwa: 'Sokół GT', opis: 'Równe auto do wszystkiego. Dobre na pierwszy wyścig.', kol: 0xc9141a, p: 72, v: 74, t: 74, os: { moc: 445, gran: 13, mu: 1.41, prz: .7, ciag: .37, opor: .00068, zm: 1.45, trawa: 2.4 } },
  { id: 'zefir', nazwa: 'Zefir RS', opis: 'Najlżejszy. W zakrętach jedzie jak po szynach, na prostej traci.', kol: 0xf2b705, p: 66, v: 58, t: 96, os: { moc: 400, gran: 13, mu: 1.49, prz: .74, ciag: .345, opor: .00076, zm: 1.37, trawa: 2.4 } },
  { id: 'husaria', nazwa: 'Husaria V12', opis: 'Mocno przyspiesza z każdego zakrętu i pewnie hamuje.', kol: 0x1c5fd0, p: 88, v: 70, t: 70, os: { moc: 490, gran: 14, mu: 1.39, prz: .7, ciag: .4, opor: .0008, zm: 1.45, trawa: 2.4 } },
  { id: 'piorun', nazwa: 'Piorun R', opis: 'Najszybszy na prostej. Przed zakrętem hamuj wcześniej.', kol: 0xe8eaec, p: 80, v: 98, t: 58, os: { moc: 510, gran: 13, mu: 1.35, prz: .63, ciag: .42, opor: .0006, zm: 1.61, trawa: 2.4 } },
  { id: 'rekin', nazwa: 'Rekin X', opis: 'Potężny silnik i nerwowy tył. Dla odważnych.', kol: 0x14b38a, p: 100, v: 88, t: 50, os: { moc: 560, gran: 14.5, mu: 1.33, prz: .66, ciag: .45, opor: .00068, zm: 1.54, trawa: 2.4 } }
];
const LAKIERY = [0xc9141a, 0xf2b705, 0x1c5fd0, 0xe8eaec, 0x14b38a, 0xf26a1b, 0x7a35c8, 0x16181c];
const superauto = id => SUPERAUTA.find(q => q.id === id) || SUPERAUTA[0];
/* wspólne dla aut sportowych: ciemny pas świateł z tyłu, wloty w zderzaku i na masce, żebra nad silnikiem */
function detaleSport(P, t, S, L, kol) {
  const c = 0x0f1113, gora = x => S.g(x) + .034, Q = lampy(t, S), [, , by, bh] = Q.t, w = S.w(-L) * 1.94; detaleAut.nadkola(P, t, S, kol);
  plaskie(P, -L - .029, by - bh, w, bh * 2, c, -1); plaskie(P, -L - .034, by + bh * .12, w * .985, .03, 0xa31218, -1); plaskie(P, -L - .034, by - bh * .72, w * .985, .008, 0x4a0d10, -1);
  for (const z of [-1, 1]) {
    latka(P, S, L - .42, L - .04, S.d(L) + .035, x => S.d(L) + lerp(.1, .15, (x - L + .42) / .38), z, .008, c); latka(P, S, L - .4, L - .06, S.d(L) + .075, S.d(L) + .083, z, .014, 0x43484c);
    for (let i = 0; i < 3; i++) { const x = t.os[1] - .02 - i * .085, y = gora(x) + .004, z0 = z * .3, z1 = z * .6; kwadA(P, ...(z > 0 ? [[x, gora(x) + .004, z0], [x, gora(x) - .004, z1], [x - .05, y + .006, z1 - .03], [x - .05, y + .006, z0]] : [[x, gora(x) - .004, z1], [x, gora(x) + .004, z0], [x - .05, y + .006, z0], [x - .05, y + .006, z1 + .03]]), c); }
  }
  for (let i = 0; i < 4; i++) { const x = t.kab[3] - .06 - i * .075; if (x > -L + .42) pudloP(P, x, gora(x) - .012, 0, .045, .022, .78 - i * .05, c); }
}
/* końcówka wydechu: rura i ciemny środek */
function wydech(P, x, y, z, r) { walecX(P, x, y, z, r, .12, 0x7d8388); walecX(P, x - .057, y, z, r * .78, .012, 0x070808); }
/* spojlery, wloty, pasy i wydechy dokładane do nadwozia */
function detaleSuper(P, t, S, L, h) {
  const c = 0x121417, f = t.sup, gora = x => S.g(x) + .034;
  for (const z of [-1, 1]) {
    latka(P, S, t.os[0] + t.kolo + .1, t.os[1] - t.kolo - .1, x => S.d(x) + .005, x => S.d(x) + .085, z, .025, c);
    if (f.wloty) { const x0 = -.92, x1 = -.42; latka(P, S, x0, x1, x => .36 + (x - x0) * .1, x => lerp(.68, .5, (x - x0) / (x1 - x0)), z, .009, c); }
    if (f.wloty > 1) latka(P, S, L - .5, L - .16, x => S.d(x) + .06, x => S.d(x) + .19, z, .01, c);
    const n = f.wydech, wy = S.d(-L) + .02; if (n === 1 && z > 0 || n === 3 && z > 0) for (let i = 0; i < n; i++) wydech(P, -L - .035, wy, (i - (n - 1) / 2) * .17, .06); else if (n === 2) wydech(P, -L - .035, wy, z * .52, .06); else if (n === 4) for (const y of [.44, .58]) wydech(P, -L - .035, wy, z * y, .05);
  }
  /* przedni splitter i tylny dyfuzor */
  pudloP(P, L - .1, S.d(L - .12) - .015, 0, .34, .028, t.sz * .9, c); pudloP(P, -L + .06, .17, 0, .2, .12, t.sz * .62, c); for (const z of [-.42, -.14, .14, .42]) pudloP(P, -L + .02, .15, z, .24, .16, .025, 0x23272b);
  if (f.skrzydlo === 1) { pudloP(P, -L + .17, gora(-L + .2) - .01, 0, .26, .055, t.sz * .8, c); }
  else if (f.skrzydlo > 1) { const y = f.skrzydlo === 3 ? .36 : .26, w = t.sz * (f.skrzydlo === 3 ? .94 : .86); for (const z of [-1, 1]) { pudloP(P, -L + .3, gora(-L + .3) - .05, z * .52, .13, y + .04, .035, c); pudloP(P, -L + .22, gora(-L + .3) + y - .07, z * w / 2, .42, .17, .022, c); } pudloP(P, -L + .22, gora(-L + .3) + y, 0, .38, .035, w, c); }
  if (f.pletwa) pudloP(P, -1.1, gora(-1.1) - .02, 0, 1.05, .16, .03, c);
  detaleSport(P, t, S, L, P.lak);
  /* pasy przez maskę i dach */
  const pas = (a, b, k) => { const q = (x0, x1, y0, y1) => kwadA(P, [x1, y1, a], [x1, y1, b], [x0, y0, b], [x0, y0, a], k); for (let x = t.kab[0] + .04; x < L - .16; x += .1) q(x, x + .1, gora(x) + .003, gora(x + .1) + .003); for (let x = t.kab[2] - .04; x < t.kab[1] - .02; x += .08) q(x, x + .08, t.dachY(x) + .031, t.dachY(x + .08) + .031); };
  if (f.pasy === 1) for (const z of [-.2, .2]) pas(z - .09, z + .09, 0xf4f4f0); if (f.pasy === 2) pas(-.26, .26, 0xf4f4f0); if (f.pasy === 3) pas(-.5, -.34, 0x15171a);
}
/* gotowe superauto; z = auto gracza, którego wnętrze i kierownicę przejmuje */
function zrobSuper(id, kol, z) { const G = zrobAuto(id, kol, 'super'), U = G.userData; if (z) for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = z.userData[k]; return G; }
