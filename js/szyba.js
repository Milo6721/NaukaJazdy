/* ============================================================
   PRĘDKOŚĆ NA SZYBIE: prędkość, znak z limitem i bieg świecą na tylnej
   szybie auta, a w widoku kierowcy na dole przedniej szyby, jak w nowych
   autach. Włącza się to w ustawieniach, w pauzie albo klawiszem L.
   ============================================================ */
'use strict';
const szyba = {
  /* gdzie jest tylna szyba: środek, pochylenie i rozmiar, policzone z siatki nadwozia */
  tyl(G) {
    const U = G.userData; if (U.szybaT !== undefined) return U.szybaT; const g = U.geoOryg || U.nadwozie.geometry, p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal, I = g.userData.ix0 || g.index, ile = I ? I.count : p.count; let y0 = 9, y1 = -9, x0 = 0, x1 = 0, w = 0;
    for (let i = 0; i < ile; i += 3) { const v = [0, 1, 2].map(k => (I ? I.getX(i + k) : i + k)); if (v.some(k => Math.hypot(c.getX(k) - .0091, c.getY(k) - .0159, c.getZ(k) - .0242) > .004 || n.getX(k) > -.2 || Math.abs(n.getZ(k)) > .5 || p.getX(k) > 0)) continue; for (const k of v) { const y = p.getY(k); if (y < y0) { y0 = y; x0 = p.getX(k); } if (y > y1) { y1 = y; x1 = p.getX(k); } w = Math.max(w, Math.abs(p.getZ(k))); } }
    const h = Math.hypot(x1 - x0, y1 - y0); return (U.szybaT = w > .3 && h > .16 ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2, ux: (x1 - x0) / h, uy: (y1 - y0) / h, h, w: w * 2 } : null);
  },
  zrob() {
    const c = this.C = plotno(640, 240), t = this.T = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; const m = d => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false, ...d }); this.M = new THREE.Mesh(new THREE.PlaneGeometry(1, .375), m({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.M.matrixAutoUpdate = false; this.M.renderOrder = 6; this.klucz = '';
  },
  ustaw(G, przod) {
    const M = this.M; if (M.parent !== G) G.add(M); const kl0 = przod ? 'p' : 't'; if (this.gdzie === G.uuid + kl0) return true; let x, y, z = 0, ux, uy, s; if (przod) { x = .72; y = 1.085 + Math.max(0, G.userData.wnetrze ? G.userData.wnetrze.position.y : 0); z = KAB.zk; ux = .30; uy = .954; s = .25; } else { const t = this.tyl(G); if (!t) return false; x = t.x; y = t.y; ux = t.ux; uy = t.uy; s = Math.min(t.w * .74, t.h * .92 / .375); }
    this.gdzie = G.uuid + kl0; M.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(ux, uy, 0), new THREE.Vector3(-uy, ux, 0)).scale(new THREE.Vector3(s, s, 1)).setPosition(x - uy * .012, y + ux * .012, z); M.matrixWorldNeedsUpdate = true; return true;
  },
  krok() {
    const tak = zapis.ust.szyba && !czolg.film && !czolg.zg && !gracz.czolg && !gracz.heli && !gracz.pieszo && ['jazda', 'wyscig', 'pauza', 'wypadek'].includes(gra.stan) && gra.kamera !== 'maska' && gracz.G; if (!tak) { if (this.M) this.M.visible = false; return; } if (!this.M) this.zrob(); if (!(this.M.visible = this.ustaw(gracz.G, gra.kamera === 'kabina'))) return;
    const v = Math.round(Math.abs(gracz.v) * 3.6), lim = gra.stan === 'wyscig' || gra.lekcja.egzamin && !ui.lim ? 0 : ui.lim || 0, b = gracz.manual ? NAZWA_B(gracz.nowy) : gracz.wsteczny ? 'R' : 'D', r = gracz.manual && Math.abs(gracz.v) > 1 && gra.typ !== 'luk' ? gracz.zalecany(!!(gra.man && gra.man.d < 24 && gra.man.typ !== 'prosto' && gra.man.typ !== 'cel')) : gracz.nowy, st = r > gracz.nowy ? 1 : r < gracz.nowy ? -1 : 0, k = [v, lim, b, gracz.manual ? st : 0].join(); if (k === this.klucz) return; this.klucz = k;
    const g = this.C.getContext('2d'), czc = "'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif", za = lim && v > lim + 3; g.clearRect(0, 0, 640, 240); g.textBaseline = 'middle'; g.textAlign = 'center'; g.shadowColor = 'rgba(0,8,20,.9)'; g.shadowBlur = 16;
    if (lim) { g.fillStyle = '#fff'; g.beginPath(); g.arc(104, 120, 92, 0, TAU); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#d3141b'; g.lineWidth = 24; g.beginPath(); g.arc(104, 120, 80, 0, TAU); g.stroke(); g.fillStyle = '#111'; g.font = `700 ${lim > 99 ? 74 : 94}px ${czc}`; g.fillText(lim, 104, 126); g.shadowBlur = 16; }
    g.fillStyle = za ? '#ff5a4a' : '#fff'; g.font = `700 212px ${czc}`; g.fillText(v, lim ? 362 : 300, 130, 300); g.fillStyle = '#7fe3a5'; g.font = `700 128px ${czc}`; g.fillText(b, 574, st && gracz.manual ? (st > 0 ? 158 : 84) : 124); if (st && gracz.manual) { g.fillStyle = '#ffb02e'; g.beginPath(); const y = st > 0 ? 34 : 208; g.moveTo(536, y + st * 26); g.lineTo(612, y + st * 26); g.lineTo(574, y - st * 26); g.fill(); } this.T.needsUpdate = true;
  }
};
addEventListener('keydown', e => { if (e.code !== 'KeyL' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName) || (gra.stan !== 'jazda' && gra.stan !== 'wyscig')) return; zapis.ust.szyba = !zapis.ust.szyba; zapisz(); ui.komunikat(zapis.ust.szyba ? 'Prędkość na szybie włączona' : 'Prędkość na szybie wyłączona', '', 1600); });
