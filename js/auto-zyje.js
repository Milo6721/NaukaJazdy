/* Auto przy wysiadaniu i wsiadaniu: nadwozie podnosi się na sprężynach, gdy człowiek wstaje z fotela, i kiwa się po trzaśnięciu drzwiami,
   słychać pas, klamkę, uszczelki i zamek, po zmroku zapala się lampka pod sufitem, a po odejściu auto samo się zamyka:
   mruga kierunkowskazami, a światła gasną dopiero po chwili. Wszystko jest doklejone do tego, co robią pieszo.js i drzwi.js. */
'use strict';
const autoZyje = {
  A: null, r: 0, vr: 0, y: 0, vy: 0, lampa: 0, swiatla: 0, mrug: [], po: 0, zamkniete: false, trzask: 0, KIW: .013, WYS: .011,
  /* nowe auto do pilnowania: takie, z którego ktoś właśnie wysiada */
  start(A) { this.wez(A); this.zamkniete = false; this.swiatla = 1; this.dzw('pas'); },
  wez(A) { this.koniec(); this.A = A; const U = A.G.userData; this.wn = U.wnetrze && U.wnetrze.parent === A.G ? [U.wnetrze, U.wnetrze.position.y] : null; this.r = this.vr = this.y = this.vy = 0; this.po = 0; this.mrug = []; },
  /* gracz wybrał inne auto: swoje zostawia zamknięte i zgaszone, a tamto stoi puste, więc już jest podniesione na sprężynach */
  zostaw(A) { this.koniec(); const U = A.G.userData; A.swM = 0; for (const k of ['refl', 'snop']) if (U[k]) U[k].visible = false; },
  przesiadka(A) { this.wez(A); this.r = -A.str * this.KIW; this.y = this.WYS; this.zamkniete = true; this.swiatla = A.swM = 0; },
  /* gracz znów kieruje albo wyszedł ze świata: wszystko wraca na miejsce */
  koniec() {
    const A = this.A; if (!A) return; const U = A.G.userData; this.A = null; if (this.wn) { this.wn[0].position.y = this.wn[1]; this.wn[0].rotation.x = 0; this.wn = null; } U.nadwozie.rotation.x = 0; U.nadwozie.position.y = 0; this.mrug = []; this.kier(U, false); A.swM = 1; if (U.refl) U.refl.visible = true; this.lampa = 0; KAB.u.uLampka.value = 0; if (this.plama) this.plama.visible = false;
  },
  kier(U, w) { for (const k of ['lewy', 'prawy']) if (U[k]) U[k].visible = w; },
  /* pilot: dwa mrugnięcia przy zamykaniu, jedno dłuższe przy otwieraniu */
  pilot(zamknij) { this.zamkniete = zamknij; this.mrug = zamknij ? [[.13, 1], [.14, 0], [.13, 1]] : [[.34, 1]]; this.dzw(zamknij ? 'zamek' : 'odmek'); if (!zamknij) this.swiatla = 1; },
  krok(dt) {
    const A = this.A, P = pieszo; if (!A || !gracz.pieszo) return; const U = A.G.userData, N = U.nadwozie, sc = P.sc, przy = P.stan === 'wysiada' || P.stan === 'wsiada';
    /* ile ciężaru kierowcy dźwiga teraz auto: im bardziej człowiek stoi na własnych nogach, tym mniej */
    const waga = przy && sc ? 1 - sc.w : 0, pcha = przy && sc ? Math.sin(Math.PI * kl(sc.w, 0, 1)) * .35 : 0, cr = -A.str * this.KIW * (1 - waga - pcha), cy = this.WYS * (1 - waga), w2 = 92, tl = 4.6;
    this.vr += ((cr - this.r) * w2 - this.vr * tl) * dt; this.r += this.vr * dt; this.vy += ((cy - this.y) * w2 * 1.2 - this.vy * tl * 1.2) * dt; this.y += this.vy * dt;
    N.rotation.x = this.r; N.position.y = this.y; if (this.wn) { this.wn[0].rotation.x = this.r; this.wn[0].position.y = this.wn[1] + this.y; }
    /* zamykanie z pilota po odejściu i otwieranie, gdy się wraca */
    const d = Math.hypot(gracz.x - A.x, gracz.z - A.z); if (przy) this.po = 0; else this.po += dt; if (!przy && P.stan !== 'idzieDo' && !this.zamkniete && (this.po > 1.5 || this.po > .5 && d > 3.2)) this.pilot(true); if ((P.stan === 'idzieDo' || P.stan === 'wsiada') && this.zamkniete) this.pilot(false);
    if (this.mrug.length) { const m = this.mrug[0]; m[0] -= dt; this.kier(U, !!m[1] && m[0] > 0); if (m[0] <= 0) this.mrug.shift(); if (!this.mrug.length) this.kier(U, false); }
    /* światła odprowadzają jeszcze kilka sekund, a potem łagodnie gasną */
    if (this.zamkniete && this.po > 6) this.swiatla = Math.max(0, this.swiatla - dt * 1.4); A.swM = this.swiatla; if (U.refl) U.refl.visible = this.swiatla > .02; if (U.snop && this.swiatla <= .02) U.snop.visible = false;
    /* lampka pod sufitem: zapala się z drzwiami i gaśnie powoli po ich zamknięciu */
    const mrok = pogoda.noc ? 1 : pogoda.zachod ? .5 : pogoda.rodzaj === 'slonce' ? 0 : .2, otw = drzwi.G === A.G && drzwi.f > .04 || P.stan === 'idzieDo' || P.stan === 'wsiada', cel = otw ? 1 : 0; this.lampa += kl(cel - this.lampa, -dt * (this.po < 1 ? .25 : .7), dt * 5); KAB.u.uLampka.value = this.lampa * mrok; /* światło liczy się w układzie wnętrza, a z zewnątrz nikt inny tego układu nie odświeża */ if (this.lampa > 0 && U.wnetrze) { U.wnetrze.updateMatrixWorld(true); KAB.u.uDoKab.value.copy(U.wnetrze.matrixWorld).invert(); KAB.u.uSlKab.value.copy(swiat.kieSlonca).transformDirection(KAB.u.uDoKab.value); } this.naZiemi(A, this.lampa * mrok * kl((drzwi.G === A.G ? drzwi.f : 0) * 2.5, 0, 1));
  },
  /* ciepły blask, który przez otwarte drzwi pada na ziemię obok auta */
  naZiemi(A, m) {
    if (m < .02) { if (this.plama) this.plama.visible = false; return; }
    if (!this.plama) { const c = plotno(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 63); r.addColorStop(0, 'rgba(255,214,150,.9)'); r.addColorStop(.4, 'rgba(255,200,130,.42)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); this.plama = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.9, 8, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tekstura(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.plama.renderOrder = 3; scena.add(this.plama); }
    const p = this.plama, [x, z] = pieszo.punkt(A.str, .42, -.1); p.visible = true; p.position.set(x, A.wys + .035, z); p.rotation.y = -A.k; p.material.opacity = m * .34;
  },
  /* drzwi ruszyły z miejsca albo się zatrzasnęły */
  otwarte() { this.dzw('klamka'); this.vr += (this.A ? this.A.str : 1) * .012; if (drzwi.gora) this.dzw('silnik'); },
  zatrzasniete() { this.dzw('drzwi'); this.vr -= (this.A ? this.A.str : 1) * (drzwi.gora ? .03 : .075); this.vy -= drzwi.gora ? .01 : .03; this.trzask++; },
  /* ---------- dźwięki składane na żywo ---------- */
  dzw(n) {
    this.ost = n; const C = dzwiek.ctx; if (!C || !dzwiek.szum) return; const t = C.currentTime + .005;
    const szum = (od, dl, typ, f, q, g, nar) => { const b = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(); b.buffer = dzwiek.szum; b.loop = true; F.type = typ; F.frequency.value = f; F.Q.value = q; G.gain.setValueAtTime(.0001, t + od); G.gain.exponentialRampToValueAtTime(g, t + od + (nar || .002)); G.gain.exponentialRampToValueAtTime(.0001, t + od + dl); b.connect(F); F.connect(G); G.connect(dzwiek.wy); b.start(t + od, Math.random()); b.stop(t + od + dl + .02); };
    const ton = (od, dl, a, b, g, typ) => { const o = C.createOscillator(), G = C.createGain(); o.type = typ || 'sine'; o.frequency.setValueAtTime(a, t + od); o.frequency.exponentialRampToValueAtTime(b, t + od + dl); G.gain.setValueAtTime(.0001, t + od); G.gain.exponentialRampToValueAtTime(g, t + od + .004); G.gain.exponentialRampToValueAtTime(.0001, t + od + dl); o.connect(G); G.connect(dzwiek.wy); o.start(t + od); o.stop(t + od + dl + .02); };
    if (n === 'pas') { szum(0, .02, 'bandpass', 2900, 4, .5); szum(.035, .018, 'bandpass', 2100, 4, .32); szum(.09, .5, 'bandpass', 1500, 1.5, .03, .1); szum(.56, .025, 'bandpass', 1700, 3, .16); }
    else if (n === 'zapina') { szum(0, .42, 'bandpass', 1250, 1.4, .035, .16); szum(.5, .018, 'bandpass', 2400, 4, .42); szum(.525, .022, 'bandpass', 3100, 5, .5); }
    else if (n === 'klamka') { szum(0, .022, 'bandpass', 1900, 3, .3); szum(.055, .05, 'bandpass', 820, 2, .42); ton(.055, .07, 190, 105, .16, 'triangle'); /* uszczelka odkleja się od progu */ szum(.07, .2, 'lowpass', 520, .7, .1, .05); }
    else if (n === 'drzwi') { szum(0, .15, 'lowpass', 300, .9, 1); ton(0, .17, 84, 44, .5); szum(.01, .03, 'bandpass', 1350, 2, .3); szum(.045, .07, 'bandpass', 620, 1.5, .13); szum(0, .09, 'lowpass', 1400, .6, .16); }
    else if (n === 'zamek' || n === 'odmek') { const o = n === 'zamek' ? 0 : .02; szum(o, .045, 'bandpass', 640, 2.4, .3); ton(o, .05, 150, 95, .12, 'triangle'); szum(o + .05, .03, 'bandpass', 980, 3, .14); }
    else if (n === 'silnik') { ton(.05, 1.15, 158, 212, .016, 'triangle'); ton(.05, 1.15, 316, 424, .006, 'sawtooth'); szum(.05, 1.15, 'bandpass', 900, 2, .012, .15); }
  }
};
