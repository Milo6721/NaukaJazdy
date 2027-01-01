/* ============================================================
   ŚLADY KÓŁ — w Łodzi jezdnie są jednym kawałkiem, więc ślady
   leżą na nich jako osobne, przezroczyste wstęgi wzdłuż torów,
   po których naprawdę jeżdżą auta, także przez skrzyżowania.
   Na suchym to przybrudzony środek pasa, na śniegu dwie
   czarne koleiny z szarą breją między nimi.
   ============================================================ */
'use strict';
const SLAD_SZ = 1.34;
function zrobMatSladow() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.defines = { USE_UV: '' }; zeSniegiem(m);
  const st = m.onBeforeCompile; m.onBeforeCompile = s => {
    st(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `{ float u = (vUv.x - .5) * ${(SLAD_SZ * 2).toFixed(2)}, n1 = szum(vWp.xz * .55 + 4.), n2 = szum(vWp.xz * 2.3), n3 = szum(vWp.xz * 5.3);
      float ko = abs(abs(u) - .76) + (n2 - .5) * .16 + (n1 - .5) * .14, tr = 1. - smoothstep(.06, .44, ko), sr = 1. - smoothstep(.08, .46, abs(u)), br = 1. - smoothstep(.85, ${SLAD_SZ.toFixed(2)}, abs(u) + (n1 - .5) * .3);
      /* sucho: krople oleju pośrodku pasa i wytarte ślady opon */
      vec3 k0 = vec3(.012, .012, .013); float a0 = sr * (.05 + .2 * n1) * (.6 + .6 * n2) + tr * .07; a0 *= 1. - .35 * uMokro;
      /* śnieg: mokry asfalt w koleinach, między nimi szara breja */
      float a1 = max(tr * (.52 + .5 * n1 + .16 * (n3 - .5)), br * (.28 + .42 * n1)); vec3 k1 = mix(vec3(.36, .355, .35), vec3(.04, .042, .047), smoothstep(.15, .9, tr * (.66 + .5 * n2)));
      diffuseColor.rgb = mix(k0, k1, uSnieg); diffuseColor.a = clamp(mix(a0, a1, uSnieg), 0., .93) * vUv.y; }
      #include <alphatest_fragment>`);
  }; m.customProgramCacheKey = () => 'slady'; return m;
}
/* wstęga wzdłuż punktów [x, y, z, kierunek, widoczność] */
function wstegaSladu(P, L) { let a = null; for (const [x, y, z, k, w] of L) { const s = Math.sin(k) * SLAD_SZ, c = Math.cos(k) * SLAD_SZ, q = [[x + s, y, z - c], [x - s, y, z + c], w]; if (a) P.czworokat(a[0], a[1], q[1], q[0], 0xffffff, [0, a[2], 1, a[2], 1, q[2], 0, q[2]], [0, 1, 0]); a = q; } }
function LSslady(C) {
  if (!MAT.slady) MAT.slady = zrobMatSladow(); const P = partia('slady', C.X, C.Z), w = (x, z) => x >= C.X && x < C.X + LK && z >= C.Z && z < C.Z + LK, Y = .007, dwa = e => e.dwa && !e.rondo, nis = zapis.ust.jakosc === 'niska';
  /* dokąd prowadzi pas: lista łuków przez skrzyżowanie */
  const luki = (e, zw, pas) => { const W = LSkoniec(e, zw), o = [], k0 = LSjazda(e, zw, e.L).k; for (const [f, zf] of LSwyj(W, e)) { if (f.kl > 5) continue; const sk = kat(LSjazda(f, zf, 2).k - k0); if (pas && (!dwa(f) || sk > .6)) continue; const l = Lluk(e, zw, pas, f, zf, dwa(f) ? (dwa(e) ? pas : sk < -.6 ? 1 : 0) : 0); if (l.typ !== 'zawracanie' && l.L < 60) o.push(l); } return o; };
  const wjazd = (e, zw, pas) => { const W = LSpocz(e, zw); return W.st.some(([f, z]) => f !== e && f.kl < 6 && !(f.jedno && z > 0) && (!pas || dwa(f) && Math.abs(kat(LSjazda(f, -z, f.L).k - LSjazda(e, zw, 0).k)) < .6)); };
  for (const e of C.kr) {
    if (e.kl > 5) continue; for (const zw of e.jedno ? [1] : [1, -1]) for (const pas of dwa(e) ? [0, 1] : [0]) {
      const a = LodS(e, zw), b = LdoS(e, zw), wy = nis ? [] : luki(e, zw, pas), A = !nis && wjazd(e, zw, pas), B = wy.length > 0; if (b - a < 7 && !A && !B) continue;
      /* koniec bez dalszej drogi gaśnie stopniowo */
      const o = Lpas(e, pas), S = new Set([a, b]), n = Math.max(1, Math.ceil((b - a) / 6)); for (let i = 1; i < n; i++) S.add(lerp(a, b, i / n)); const wid = s => (A ? 1 : kl((s - a) / 7, 0, 1)) * (B ? 1 : kl((b - s) / 7, 0, 1)) * (pas ? .7 : 1); let L = []; for (const s of [...S].sort((x, y) => x - y)) { const q = LSjazda(e, zw, s, o), j = w(q.x, q.z); if (j || L.length) L.push([q.x, (e.h ? LSwys(e, zw > 0 ? s : e.L - s) : 0) + Y, q.z, q.k, wid(s)]); if (!j && L.length) { wstegaSladu(P, L); L = []; } } wstegaSladu(P, L);
      const W = LSkoniec(e, zw); if (w(W.x, W.z)) for (const l of wy) { const n = Math.max(2, Math.ceil(l.L / (Math.abs(l.sk) < .2 ? 6 : 1.6))), K = [], m = (l.typ === 'prosto' ? 1 : .72) * (pas ? .7 : 1); for (let i = 0; i <= n; i++) { const q = l.at(l.L * i / n); K.push([q.x, (q.y || 0) + Y, q.z, q.k, m]); } wstegaSladu(P, K); }
    }
  }
}
