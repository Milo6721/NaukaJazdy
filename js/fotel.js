/* Fotele w aucie: jedna gładka bryła z siedziskiem, oparciem, bocznymi poduszkami i zagłówkiem. Fotel pasażera widać zawsze,
   a fotel kierowcy dopiero przez otwarte drzwi, bo zza kierownicy zasłaniałby obraz. Przy słupku wisi wtedy też odpięty pas. */
'use strict';
const fotel = {
  /* początek układu: miejsce, na którym się siedzi; x do przodu, y w górę */
  bryla(x, y, z) {
    const az = Math.abs(z), b = (cx, cy, cz, hx, hy, hz, r, a, zz) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy, px = Math.abs(dx * c + dy * s) - hx + r, py = Math.abs(-dx * s + dy * c) - hy + r, pz = Math.abs(zz - cz) - hz + r; return Math.hypot(Math.max(px, 0), Math.max(py, 0), Math.max(pz, 0)) + Math.min(Math.max(px, py, pz), 0) - r; }, s = (p, q, k) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k / 4; };
    /* przeszycia: płytkie fałdy w poprzek siedziska i oparcia */ const fx = .0032 * Math.abs(Math.sin((x + .03) * 52)), fy = .0032 * Math.abs(Math.sin((y + .01) * 46)), sr = az < .15 ? 1 : Math.max(0, 1 - (az - .15) / .012);
    let d = b(.10, -.075, 0, .275, .07, .185, .05, .085, z) + fx * sr; d = s(d, b(.085, -.05, .212, .255, .078, .05, .042, .085, az), .03);
    let o = b(-.225, .245, 0, .058, .335, .178, .05, .21, z) + fy * sr; o = s(o, b(-.172, .215, .205, .072, .27, .05, .044, .21, az), .03); o = s(o, b(-.262, .47, .165, .055, .085, .055, .045, .21, az), .03);
    return Math.min(s(d, o, .035), b(-.325, .705, 0, .046, .088, .128, .042, .12, z));
  },
  geo() {
    if (this.g) return this.g; const q = siatkaBryly(this.bryla, [-.43, -.16, -.285], [.41, .82, .285], .0125), g = new THREE.BufferGeometry(), C = [], k1 = rgb(0x3a4047), k2 = rgb(0x666e79), k3 = rgb(0x1f2226), k4 = rgb(0x24282d);
    for (let i = 0; i < q.P.length; i += 3) { const x = q.P[i], y = q.P[i + 1], az = Math.abs(q.P[i + 2]), sz = Math.abs(az - .157) < .007, sr = az < .157 && (q.N[i + 1] > .35 && y > -.12 || q.N[i] > .35 && y > -.05) && y < .6, k = y < -.135 ? k3 : sz && (q.N[i + 1] > .3 || q.N[i] > .3) ? k4 : sr ? k2 : k1; C.push(k[0], k[1], k[2]); }
    g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(q.T); return this.g = g;
  },
  zrob(mat, pol) { const G = new THREE.Group(), m = new THREE.Mesh(this.geo(), mat), B = new Partia(); m.receiveShadow = m.castShadow = true; G.add(m); for (const s of [-.055, .055]) B.siatka(new THREE.CylinderGeometry(.006, .006, .12, 10), mac(-.315, .60, s), 0xb4bac0); /* podstawa i zamek pasa */ pudR(B, .05, -.15, 0, .36, .05, .30, .015, 0x15171a); pudR(B, -.13, .0, .285, .035, .10, .026, .008, 0x17191c, [0, 0, -.25]); pudR(B, -.117, .052, .285, .022, .008, .016, .003, 0xd8331f, [0, 0, -.25]); const p = new THREE.Mesh(B.geometria(), pol); G.add(p); return G; },
  /* fotel kierowcy i pas: wstawiane na czas otwartych drzwi, na wysokości, na której naprawdę siedzi człowiek */
  przyDrzwiach(A) {
    this.schowaj(); const U = A.G.userData, W = U.wnetrze; if (!W || U.mg) return; const F = this.kier || (this.kier = this.zrob(kabina.M.miekki, kabina.M.polysk)), M = wysiadka.miary(A), P = drzwi.P, O = noweAuta.obrysAuta(U), t = U.t; if (F.parent !== W) W.add(F);
    /* siedzisko nie może wejść w podłogę */ const pod = drzwi.pd ? drzwi.pd.position.y + .125 : 0; F.position.set(-.215, (Math.max(M.hs - .085, pod) - W.position.y) / W.scale.y, -.36); F.visible = true;
    /* odpięty pas zwisa przy słupku za otwartymi drzwiami */ const B = new Partia(), x = P.x0 + .035, y1 = t.kab[4] - .26, y0 = P.y0 + .16, z = y => A.str * ((O ? O.bok(x, y) : P.h) - .075), n = 7; for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n), q = [[x - .023, a, z(a)], [x + .023, a, z(a)], [x + .023, b, z(b)], [x - .023, b, z(b)]]; B.czworokat(...q, 0x24272b); B.czworokat(q[1], q[0], q[3], q[2], 0x24272b); }
    const ym = lerp(y0, y1, .46); pudR(B, x, ym, z(ym), .058, .03, .012, .004, 0x17191c); pudR(B, x, ym - .028, z(ym), .026, .034, .004, .0015, 0xb9bfc5); pudR(B, x, y1 + .01, z(y1), .06, .07, .03, .012, 0x1b1d20); this.pas = new THREE.Mesh(B.geometria(), kabina.M.miekki); U.nadwozie.add(this.pas);
  },
  schowaj() { if (this.kier) this.kier.visible = false; if (this.pas) { this.pas.parent.remove(this.pas); this.pas.geometry.dispose(); this.pas = null; } }
};
