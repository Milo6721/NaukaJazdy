/* ============================================================
   KURS — droga helikoptera do celu. W powietrzu nie ma ulic, więc
   do celu prowadzi jedna prosta linia na niebie, a miejsce lądowania
   pokazuje zielone koło i słup światła. Celem może być każdy punkt
   mapy, także dach, park albo podwórko.
   ============================================================ */
'use strict';
const KURS = { kolo: 16, widac: 1300, slup: 170 };
const kurs = {
  t: 0, nad: null, G: null, pod: null, podT: 0,
  rady: ['Otwórz mapę (klawisz N) i kliknij dowolne miejsce. Poprowadzi do niego prosta linia na niebie.', 'Klawisz C zmienia kamerę. Z kabiny widać zegary i zielony znacznik celu.'],
  /* ---------- cel ---------- */
  cel() { const M = gra.mod; return !gracz.heli ? null : M === lodz ? lodz.celP : M === ulice ? ulice.cel : gra.celP; },
  odl: c => Math.hypot(c.x - gracz.x, c.z - gracz.z),
  metry: d => (d >= 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m'),
  nazwa(c) { return c.nazwa || (c.e ? LSn(c.e) : c.o ? c.o.u.nazwa : gra.mod === ulice ? 'koniec ulicy' : 'wybrane miejsce'); },
  /* nazwa miejsca to najbliższa ulica, a gdy jej nie ma, to dzielnica */
  miejsce(x, z) {
    if (gra.mod === lodz) { const n = LSnaj(x, z, 170, e => e.kl < 7 && e.n >= 0) || LSnaj(x, z, 170, e => e.kl < 7), dz = lodz.dzielnica(x, z); if (!n) return { nazwa: dz }; const zw = n.e.jedno || n.bok >= 0 ? 1 : -1; return { nazwa: n.e.n >= 0 ? LSn(n.e) : dz, e: n.e, zw, s: zw > 0 ? n.s : n.e.L - n.s }; }
    const n = najblizszaDroga(x, z, undefined, 130); if (!n) return { nazwa: 'wybrane miejsce' }; const zw = n.bok >= 0 && wolnoJechac(n.o, 1) || !wolnoJechac(n.o, -1) ? 1 : -1; return { nazwa: n.o.u.nazwa, o: n.o, zw, s: zw > 0 ? n.s : n.o.L - n.s };
  },
  ustaw(x, z) { const c = { ...this.miejsce(x, z), x, z, k: 0, lot: true }; gra.celP = c; gra.trasa = []; gra.man = null; if (gra.mod === lodz) { lodz.celP = c; lodz.trasa = lodz.trL = lodz.man = null; } znacznik.visible = false; this.nad = null; this.t = 0; return c; },
  usun() { if (gra.mod === lodz) lodz.usunCel(); else usunCel(); },
  /* po wyjściu z helikoptera cel wraca na ulicę i znów prowadzi do niego droga */
  naDroge() {
    if (this.G) this.G.visible = false; if (gra.mod === lodz) { const c = lodz.celP; if (!c) return; const C = c.lot ? c.e && lodz.punktC(c.e, c.zw, c.s) : c, q = LSnaj(gracz.x, gracz.z, 300, f => f.kl < 7); if (!C || !q) { lodz.usunCel(); return; } const zw = q.e.jedno || Math.cos(LSat(q.e, q.s).k - gracz.k) >= 0 ? 1 : -1, s = zw > 0 ? q.s : q.e.L - q.s, T = LStrasa({ e: q.e, zw, s, d: q.e.L - s }, C); if (T) lodz.prowadz(C, T); else lodz.usunCel(); return; }
    const c = gra.celP; if (gra.mod || !c) return; if (c.lot) { if (!c.o) { usunCel(); return; } const C = gra.celP = duzaMapa.punkt(c.o, c.zw, c.s); ustawZnacznik(C.x, C.z, C.k, 11, 2.5); } znacznik.visible = true; ruch.graczPas = pasGracza(); przeliczTrase();
  },
  /* ---------- lądowanie w zielonym kole ---------- */
  krok(dt) {
    const c = this.cel(); if (!c || dzialo.roz) { this.t = 0; return; } const d = this.odl(c), w = d < KURS.kolo, woda = heli.pod && heli.pod.woda && heli.h < 4 && Math.abs(gracz.v) < 3; if (w && !heli.ziemia && this.nad !== c) { this.nad = c; dzwiek.powiedz('Jesteś nad celem. Możesz lądować.'); } this.t = w && (heli.ziemia || woda) ? this.t + dt : 0; if (this.t < .5) return; this.t = 0;
    if (gra.mod === ulice) { zakoncz(true); return; } if (!gra.lekcja.dowolna) { celZaliczony(); return; } const n = this.nazwa(c); this.usun(); dzwiek.dobrze(); dzwiek.powiedz('Jesteś na miejscu.'); ui.komunikat(['Jesteś na miejscu', n + '. Nowy cel wybierzesz na dużej mapie.'], 'ok', 5000);
  },
  /* pasek nad mapą: w którą stronę obrócić maszynę i ile zostało w linii prostej */
  kat(c) { return kat(Math.atan2(c.z - gracz.z, c.x - gracz.x) - gracz.k); },
  opis(c) {
    const d = this.odl(c), a = this.kat(c), b = Math.abs(a), n = this.nazwa(c), w = 'wysokość ' + Math.round(Math.max(0, heli.h)) + ' m'; if (d < KURS.kolo) return [heli.ziemia ? 'Jesteś na miejscu' : 'Jesteś nad celem', heli.ziemia ? n : ui.dotyk() ? 'W dół: wyląduj w kole' : 'Q: wyląduj w kole', 'cel', 0];
    const s = a > 0 ? 'w prawo' : 'w lewo'; return [(b < .16 ? 'Prosto ' : b < .8 ? 'Lekko ' + s + ', ' : b < 2.5 ? (a > 0 ? 'W prawo, ' : 'W lewo, ') : 'Zawróć, ') + this.metry(d), heli.ziemia ? n : (gra.mod === lodz ? Lskrot(n) : n) + ', ' + w, 'prosto', a];
  },
  /* prosta linia na mapce i na dużej mapie; P zamienia metry na punkty rysunku */
  kreska(g, c, P, w, kol) { const [x, y] = P(gracz.x, gracz.z), [X, Y] = P(c.x, c.z); for (const [k, s] of [['#fff', w * 1.7], [kol || '#1f6bff', w]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.strokeStyle = k; g.lineWidth = s; g.stroke(); } },
  /* ---------- linia i słup światła w świecie ---------- */
  zrob() {
    const G = this.G = new THREE.Group(), N = 56, P = new Float32Array((N + 1) * 6), I = []; for (let i = 0; i <= N; i++) { const t = i / N; P.set([t, -1, 0, t, 1, 0], i * 6); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    this.u = { A: { value: new THREE.Vector3() }, B: { value: new THREE.Vector3() }, L: { value: 1 }, T: { value: 0 }, M: { value: 1 }, Z: { value: 1 } };
    const m = (gl, moc) => new THREE.ShaderMaterial({ uniforms: { ...this.u, M: { value: moc } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, depthFunc: gl, vertexShader: 'uniform vec3 A, B; uniform float L; varying float s, v, w; void main(){ float t = position.x * position.x; s = L * t; v = position.y; vec3 d = (B - A) / max(L, .01), p = A + d * s, k = cameraPosition - p; vec3 b = cross(d, k); float n = length(b); b = n > 1e-4 ? b / n : vec3(0.); w = min(.42 + length(k) * .0062, 5.); gl_Position = projectionMatrix * viewMatrix * vec4(p + b * v * w, 1.); }',
      fragmentShader: 'uniform float T, M, L, Z; varying float s, v, w; void main(){ float a = abs(v), e = smoothstep(.72, .8, a), q = fract((s + a * w * 1.1 - T * 26.) / 15.), c = smoothstep(0., .03, q) * (1. - smoothstep(.22, .25, q)) * (1. - smoothstep(110., 240., s)) * (1. - e); vec3 k = mix(vec3(.09, .4, 1.), vec3(1.), max(e, c)); float o = smoothstep(0., 5., s) * mix(1., .55, smoothstep(150., 700., s)) * (Z > .5 ? 1. - smoothstep(L * .7, L, s) : 1.); gl_FragColor = vec4(k, o * M * (1. - smoothstep(.93, 1., a))); }' });
    for (const [gl, moc, r] of [[THREE.GreaterDepth, .3, 5], [THREE.LessEqualDepth, .92, 6]]) { const q = new THREE.Mesh(g, m(gl, moc)); q.frustumCulled = false; q.renderOrder = r; G.add(q); }
    /* słup światła nad celem */
    const cy = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); cy.translate(0, .5, 0); this.S = new THREE.Mesh(cy, new THREE.ShaderMaterial({ uniforms: { T: this.u.T }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float h; varying vec3 n, k; void main(){ h = position.y; vec4 p = modelMatrix * vec4(position, 1.); n = normalize(vec3(position.x, 0., position.z)); k = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'uniform float T; varying float h; varying vec3 n, k; void main(){ float r = abs(dot(n, k)); gl_FragColor = vec4(mix(vec3(.1, .78, .36), vec3(.8, 1., .86), r * r * .5), (.12 + .5 * r) * pow(1. - h, 1.4) * (.88 + .12 * sin(h * 60. - T * 7.))); }' })); this.S.frustumCulled = false; this.S.renderOrder = 5; G.add(this.S);
    /* koło do lądowania */
    const c = plotno(256, 256), q = c.getContext('2d'); q.translate(128, 128); q.fillStyle = 'rgba(20,128,63,.42)'; q.beginPath(); q.arc(0, 0, 118, 0, 7); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 9; q.beginPath(); q.arc(0, 0, 112, 0, 7); q.stroke(); q.strokeStyle = '#1fae55'; q.lineWidth = 9; q.beginPath(); q.arc(0, 0, 101, 0, 7); q.stroke(); q.fillStyle = '#fff'; q.fillRect(-44, -56, 21, 112); q.fillRect(23, -56, 21, 112); q.fillRect(-24, -10, 48, 20);
    const t = tekstura(c, false), H = this.H = new THREE.Mesh(new THREE.CircleGeometry(8.2, 40), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); H.rotation.x = -Math.PI / 2; H.renderOrder = 4; G.add(H); scena.add(G);
  },
  klatka(dt) {
    const c = this.cel(), w = !!c && gra.stan === 'jazda' && !dzialo.roz; if (!w) { if (this.G) this.G.visible = false; return; } if (!this.G) this.zrob(); const g = gracz, d = this.odl(c), u = this.u, y = g.wys || 0; this.G.visible = true; znacznik.visible = false; u.T.value = (u.T.value + dt) % 1000;
    /* miejsce lądowania: ziemia albo dach, liczone od nowa co chwilę, bo domy dalej od nas jeszcze się wczytują */
    if (this.podC !== c || (this.podT -= dt) < 0) { this.podC = c; this.podT = 1; let h = 0; if (d < 420) { h = heli.teren(c.x, c.z)[0]; for (const [a, b] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) { const D = heli.dach(c.x + a, c.z + b); if (D && D.h > h) h = D.h; } } this.pod = h; }
    const h = this.pod, tr = WYS.wl ? WYS.d(c.x, c.z) : 0, f = kl((d - 60) / 170, 0, 1), A = u.A.value, B = u.B.value, kx = (c.x - g.x) / (d || 1), kz = (c.z - g.z) / (d || 1), od = Math.min(gra.kamera === 'kabina' ? 8 : 6, d * .4); A.set(g.x + kx * od, y + (gra.kamera === 'kabina' ? .8 : 1.3), g.z + kz * od);
    /* z daleka linia biegnie na wysokości lotu, a przy celu schodzi prosto do koła */
    B.set(c.x, h + tr + lerp(.6, Math.max(y - tr + 1.3 - h, 32), f * f * (3 - 2 * f)), c.z); let L = A.distanceTo(B); const z = L > KURS.widac; if (z) { B.sub(A).multiplyScalar(KURS.widac / L).add(A); L = KURS.widac; } u.L.value = L; u.Z.value = z ? 1 : 0; const lin = zapis.ust.trasa && d > 9; this.G.children[0].visible = this.G.children[1].visible = lin;
    this.S.visible = this.H.visible = d < KURS.widac + 200; const r = kl(d / 130, .5, 9); this.S.scale.set(r, KURS.slup, r); this.S.position.set(c.x, h + tr, c.z); this.H.position.set(c.x, h + .12, c.z);
  }
};
/* ---------- duża mapa: helikopter może polecieć wszędzie, nie tylko na ulicę ---------- */
{
  const D = duzaMapa, org = {}, zam = (n, f) => { org[n] = D[n]; D[n] = function (...a) { return gracz.heli && gra.lekcja.dowolna ? f.apply(this, a) : org[n].apply(this, a); }; };
  zam('wybierz', function (x, z) { const [a, b, c, d] = this.GR; x = kl(x, a, b); z = kl(z, c, d); if (heli.poza(x, z)) { this.pkt = null; this.opis('Tam nie ma już mapy. Wybierz miejsce bliżej.'); return; } const m = kurs.miejsce(x, z), cel = { x, z, k: 0 }; this.pkt = { lot: true, e: m.e, o: { u: { nazwa: m.nazwa } }, start: m.e ? lodz.punktC(m.e, m.zw, m.s) : m.o ? this.punkt(m.o, m.zw, m.s) : null, jazda: { cel, t: [], d: kurs.odl(cel) } }; this.linia = [{ x: gracz.x, z: gracz.z }, cel]; this.opis(); });
  zam('prowadz', function () { const p = this.pkt; if (!p) return; const { cel, d } = p.jazda, c = kurs.ustaw(cel.x, cel.z); this.zamknij(() => { dzwiek.powiedz('Leć prosto wzdłuż niebieskiej linii.'); ui.komunikat(['Kurs: ' + kurs.nazwa(c), kurs.metry(d) + ' w linii prostej. Leć wzdłuż niebieskiej linii.'], 'ok', 4500); }); });
  zam('opis', function (t) {
    const p = this.pkt, c = kurs.cel(), b = (a, n, k) => `<button type="button" class="przyc ${k || ''}" data-a="${a}">${n}</button>`; this.$('plan-dol').innerHTML = p ? `<p><b>${esc(p.o.u.nazwa)}</b><span>${kurs.metry(p.jazda.d)} w linii prostej</span></p>${b('planJedz', 'Leć tutaj', 'ziel')}${p.start ? b('planStart', 'Zacznij stąd', 'drugi') : ''}` : c && !t ? `<p><b>Cel: ${esc(kurs.nazwa(c))}</b><span>Kliknij inne miejsce, żeby go zmienić.</span></p>${b('planUsun', 'Usuń cel', 'drugi')}` : `<p>${t || 'Kliknij dowolne miejsce, do którego chcesz polecieć. Może to być też dach albo park.'}</p>`;
  });
}
