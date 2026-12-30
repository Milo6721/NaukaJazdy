/* ============================================================
   DUŻA MAPA — mała mapka z rogu powiększa się w większy kwadrat.
   Mapę można przesuwać i przybliżać. W jeździe dowolnej kliknięcie
   ulicy daje do wyboru: prowadź tutaj albo zacznij stąd.
   ============================================================ */
'use strict';
/* najkrótsza trasa do punktu, licząc od pasa P; gdy cel został z tyłu, prowadzi objazdem */
function trasaDo(P, cel) {
  if (!P || !cel) return []; const start = { o: P.o, zw: P.zw }; if (!(P.o === cel.o && P.zw === cel.zw && P.s > cel.s + 9)) return wyznaczTrase(start, cel);
  const w = wezelKonca(P.o, P.zw); let naj = null; for (const e of wyjazdy(w, ramieOd(w, P.o))) { const u = wyznaczTrase({ o: e.o, zw: e.zw }, cel), d = u.reduce((a, q) => a + q.o.L, 0); if (u.length && (!naj || d < naj.d)) naj = { d, u }; } return naj ? [start, ...naj.u] : [];
}
/* trasa przez podane odcinki, po kolei; te, które gracz ma już za sobą, pomija */
function trasaPrzez(P, przez, cel) {
  const T = przez.map(([a, b]) => odcinekMiedzy(a, b)), i = T.findIndex(q => q.o === P.o && q.zw === P.zw); if (i >= 0) gra.przezNr = i; let nr = i >= 0 ? i + 1 : Math.min(T.length, gra.przezNr + 1), t = [{ o: P.o, zw: P.zw }];
  for (; nr <= T.length; nr++) { const k = t[t.length - 1], c = nr < T.length ? { ...T[nr], s: 30 } : cel; if (k.o === c.o && k.zw === c.zw) continue; const n = trasaDo(t.length === 1 ? P : { ...k, s: 0 }, c); if (!n.length) return trasaDo(P, cel); t = [...t, ...n.slice(1)]; }
  return t;
}
const dlugoscTrasy = (P, t, cel) => (t.length < 2 ? Math.max(0, cel.s - P.s) : t.slice(1, -1).reduce((a, q) => a + q.o.L, P.o.L - P.s + cel.s));
const metry = d => (d >= 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m');
const duzaMapa = {
  otw: false, e: 0, v: null, cel: null, pkt: null, wsk: new Map(), GR: [-610, 490, -480, 530],
  $: id => document.getElementById(id),
  wolno() { return gra.stan === 'jazda' && !naPlacu() && !gra.mod; },
  otworz(skad) {
    if (this.otw) return; if (gra.stan !== 'jazda') return; if (!this.wolno()) { ui.komunikat('Mapa miasta działa podczas jazdy po mieście.'); return; }
    if (!this.tlo) this.tlo = ui.tloMapy(1.8); const m = this.$('mapka'), r = skad || (this.$('hud').classList.contains('wauto') ? this.$('b-mapa') : m).getBoundingClientRect(); this.r0 = { x: r.left, y: r.top, w: r.width, h: r.height };
    gra.stan = 'pauza'; dzwiek.wlacz(false); for (const k in klaw) klaw[k] = false; this.otw = true; this.zam = false; this.pkt = null; this.wsk.clear(); this.pred = null; this.kotw = null; this.e = 0; this.duzy();
    this.v = { x: gracz.x, z: gracz.z, s: (ui.mapS || 1.7) * .8, k: -(ui.mapK === undefined ? gracz.k : ui.mapK) - Math.PI / 2 }; this.cel = { x: gracz.x, z: gracz.z, s: Math.max(.95, this.sCale()) }; this.v0 = { ...this.v }; if (gracz.heli && gra.celP) this.naTrase([gra.celP]); else if (gra.trasa.length && gra.celP) this.naTrase([gra.celP, ...ui.punktyTrasy()]);
    this.wybor(); this.opis(); const P = this.$('plan'); P.hidden = false; P.classList.remove('gotowy'); this.$('plan-x').focus({ preventScroll: true }); this.t = performance.now(); this.klatka(this.t);
  },
  zamknij(po) { if (!this.otw || this.zam) return; this.zam = true; this.po = po; this.v0 = null; this.$('plan').classList.remove('gotowy'); },
  duzy() { const W = innerWidth, H = innerHeight, m = W < 700 ? 10 : 16, h = Math.min(H - 2 * m, W < 700 ? H * .72 : H * .8, 640), w = Math.min(W - 2 * m, 620, Math.max(h, 320)); const r0 = this.r0, gora = r0.y + r0.h / 2 < H / 2; this.r1 = { x: kl(r0.x, m, W - m - w), y: gora ? Math.max(m, Math.min(r0.y, H - m - h)) : H - m - h, w, h }; },
  /* skala, przy której widać całe miasto */
  sCale() { const [a, b, c, d] = this.GR, r = this.r1; return Math.min(r.w / (b - a), (r.h - 112) / (d - c)); },
  srodek() { return [this.W / 2, 56 * this.e + (this.H - 112 * this.e) / 2]; },
  lec(x, z, s) { this.kotw = null; this.pred = null; const [a, b, c, d] = this.GR; Object.assign(this.cel, { x: kl(x, a, b), z: kl(z, c, d), s: kl(s, this.sCale() * .95, 4) }); },
  cale() { const [a, b, c, d] = this.GR; this.lec((a + b) / 2, (c + d) / 2, this.sCale()); },
  /* całą trasę widać na mapie */
  naTrase(p) { const X = [gracz.x, ...p.map(q => q.x)], Z = [gracz.z, ...p.map(q => q.z)], x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); this.lec((x0 + x1) / 2, (z0 + z1) / 2, Math.min(1.5, this.r1.w / (x1 - x0 + 150), (this.r1.h - 112) / (z1 - z0 + 150))); },
  /* przybliżenie trzyma w miejscu punkt pod kursorem */
  przybliz(f, px, py) { const [mx, my] = this.srodek(); if (px === undefined) { px = mx; py = my; } const w = this.naSwiat(px, py); this.pred = null; this.kotw = { px, py, x: w.x, z: w.z }; this.cel.s = kl(this.cel.s * f, this.sCale() * .95, 4); },
  naSwiat(px, py) { const [mx, my] = this.srodek(), v = this.v, a = (px - mx) / v.s, b = (py - my) / v.s, c = Math.cos(-v.k), s = Math.sin(-v.k); return { x: v.x + a * c - b * s, z: v.z + a * s + b * c }; },
  naEkran(x, z) { const [mx, my] = this.srodek(), v = this.v, a = (x - v.x) * v.s, b = (z - v.z) * v.s, c = Math.cos(v.k), s = Math.sin(v.k); return [mx + a * c - b * s, my + a * s + b * c]; },
  przesun(dx, dy) { const [a, b, c, d] = this.GR, v = this.v; v.x = kl(v.x - dx / v.s, a, b); v.z = kl(v.z - dy / v.s, c, d); this.cel.x = v.x; this.cel.z = v.z; this.cel.s = v.s; this.kotw = null; },
  klatka(t) {
    if (!this.otw) return; const dt = Math.min(.05, Math.max(0, (t - this.t) / 1000)); this.t = t; const v = this.v, c = this.cel, sp = ui.spokojnie;
    this.e = kl(this.e + (this.zam ? -dt / .28 : dt / .42) * (sp ? 99 : 1), 0, 1); if (this.zam && this.e <= 0) { this.koniec(); return; }
    const e = this.e * this.e * (3 - 2 * this.e), q = sp ? 1 : 1 - Math.exp(-dt * 9); v.k = this.zam || this.e < 1 ? lerp(0, this.v0 ? kat(this.v0.k) : v.k, this.v0 ? 1 - e : 1) : 0;
    v.s = Math.exp(lerp(Math.log(v.s), Math.log(c.s), q)); if (this.kotw) { const [mx, my] = this.srodek(), k = this.kotw; const [a, b, g, d] = this.GR; v.x = c.x = kl(k.x - (k.px - mx) / v.s, a, b); v.z = c.z = kl(k.z - (k.py - my) / v.s, g, d); } else { v.x = lerp(v.x, c.x, q); v.z = lerp(v.z, c.z, q); }
    if (this.pred && !this.wsk.size) { const p = this.pred; this.przesun(p[0] * dt, p[1] * dt); const h = Math.exp(-dt * 4.2); p[0] *= h; p[1] *= h; if (Math.hypot(...p) < 8) this.pred = null; }
    const a = this.r0, b = this.r1, P = this.$('plan'), f = k => lerp(a[k], b[k], e); this.W = f('w'); this.H = f('h'); Object.assign(P.style, { left: f('x') + 'px', top: f('y') + 'px', width: this.W + 'px', height: this.H + 'px' }); if (this.e === 1 && !this.zam) P.classList.add('gotowy'); this.rysuj(); requestAnimationFrame(n => this.klatka(n));
  },
  koniec() { this.otw = this.zam = false; this.e = 0; this.$('plan').hidden = true; if (document.activeElement) document.activeElement.blur(); if (gra.stan === 'pauza') wznow(); const f = this.po; this.po = null; if (f) f(); },
  odKogo() { const P = ruch.graczPas || pasGracza(); if (P) return P; const n = najblizszaDroga(gracz.x, gracz.z, gracz.k, 60); if (!n) return null; const zw = n.o.u.jedno || Math.cos(kat(gracz.k - n.k)) >= 0 ? 1 : -1; return { o: n.o, zw, s: zw > 0 ? n.s : n.o.L - n.s }; },
  punkt(o, zw, s) { const a = ramieOd(wezelPoczatku(o, zw), o).S + 9, b = o.L - ramieOd(wezelKonca(o, zw), o).S - 9; s = a < b ? kl(s, a, b) : (a + b) / 2; const q = punktDrogi(o, zw, s, o.u.pol - 1.2); return { o, zw, s, x: q.x, z: q.z, k: q.k }; },
  /* wybrane miejsce: do jazdy liczy się krótsza trasa, a do startu ta strona ulicy, którą kliknięto */
  wybierz(x, z) {
    if (!gra.lekcja.dowolna) return; const n = najblizszaDroga(x, z, undefined, 130); if (!n) { this.pkt = null; this.opis('Tu nie ma ulicy. Kliknij bliżej drogi.'); return; }
    const P = this.odKogo(), k = zw => this.punkt(n.o, zw, zw > 0 ? n.s : n.o.L - n.s), str = [1, -1].filter(zw => wolnoJechac(n.o, zw)); let naj = null; for (const zw of str) { const cel = k(zw), t = trasaDo(P, cel); if (!t.length) continue; const d = dlugoscTrasy(P, t, cel); if (!naj || d < naj.d) naj = { cel, t, d }; }
    const st0 = n.bok >= 0 ? 1 : -1; this.pkt = { o: n.o, start: k(str.includes(st0) ? st0 : str[0]), jazda: naj }; this.linia = naj && ui.punktyTrasy(naj.t, naj.cel); this.opis();
  },
  prowadz() { const j = this.pkt && this.pkt.jazda; if (!j) return; const ul = this.pkt.o.u.nazwa; gra.celP = j.cel; gra.trasa = j.t; gra.podp = {}; ustawZnacznik(j.cel.x, j.cel.z, j.cel.k, 11, 2.5); this.zamknij(() => ui.komunikat(['Prowadzę: ' + ul, metry(j.d) + '. Cel zmienisz na dużej mapie.'], 'ok', 4500)); },
  zacznijStad() {
    const p = this.pkt && this.pkt.start; if (!p) return; const ul = p.o.u.nazwa, L = gra.lekcja, d0 = Math.hypot(p.x - gracz.x, p.z - gracz.z), postaw = () => { gracz.ustaw(p.x, p.z, p.k); gracz.v = 0; gracz.kier = 0; gracz.wys = 0; if (gracz.wsteczny) gracz.wsteczny = false; _wg = null; ruch.graczPas = null; sedzia.wlot = null;
    uruchomRuch(L.ruch, L.piesi, { karetka: L.karetka, rowery: L.rowery }); ustawNaPasie(); ruch.graczPas = pasGracza(); przeliczTrase(); }, powiedz = () => ui.komunikat('Zaczynasz z ulicy: ' + ul + '.', 'ok');
    /* autem Johnny'ego leci się tam tunelem świetlnym */
    if (tunel.mozna()) { this.v0 = null; this.zamknij(() => tunel.lec(ul, d0, null, () => { postaw(); wznow(); kamera.userData.nowa = true; powiedz(); })); return; } postaw(); this.v0 = null; this.lec(gracz.x, gracz.z, 1.6); this.zamknij(powiedz);
  },
  usun() { usunCel(); this.pkt = null; this.opis(); },
  /* lista ulic: druga droga do wyboru celu, wygodna na telefonie i z klawiatury */
  wybor() { const s = this.$('plan-ul'); s.hidden = !gra.lekcja.dowolna; s.innerHTML = '<option value="">Wybierz ulicę</option>' + [...new Set(odcinki.map(o => o.u.nazwa))].sort((a, b) => a.localeCompare(b, 'pl')).map(n => `<option>${n}</option>`).join(''); },
  ulica(n) { const o = odcinki.filter(q => q.u.nazwa === n).sort((a, b) => b.L - a.L)[0]; if (!o) return; const q = o.os.at(o.L / 2); this.wybierz(q.x, q.z); if (this.pkt) this.naTrase([this.pkt.start, ...(this.linia || [])]); },
  opis(t) {
    const D = this.$('plan-dol'), p = this.pkt, b = (a, n, k) => `<button type="button" class="przyc ${k || ''}" data-a="${a}">${n}</button>`; let h;
    if (!gra.lekcja.dowolna) h = `<p>${gra.lekcja.egzamin ? 'Na egzaminie' : 'W tej lekcji'} trasa jest z góry ustalona. Własny cel wybierzesz w jeździe dowolnej.</p>`;
    else if (p) h = `<p><b>${p.o.u.nazwa}</b><span>${p.jazda ? metry(p.jazda.d) + ' stąd' : 'Nie ma stąd dojazdu'}</span></p>${p.jazda ? b('planJedz', 'Prowadź tutaj', 'ziel') : ''}${b('planStart', 'Zacznij stąd', 'drugi')}`;
    else if (gra.celP && !t) h = `<p><b>Cel: ${gra.celP.o.u.nazwa}</b><span>Kliknij inną ulicę, żeby go zmienić.</span></p>${b('planUsun', 'Usuń trasę', 'drugi')}`; else h = `<p>${t || 'Kliknij ulicę, na którą chcesz pojechać albo z której chcesz ruszyć.'}</p>`; D.innerHTML = h;
  },
  napisy(g) {
    const v = this.v, zaj = [], W = this.W, H = this.H, f = kl(11 + v.s * 2.4, 12, 17); g.font = `700 ${f}px 'Barlow Semi Condensed',Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (!this.kol) this.kol = odcinki.slice().sort((a, b) => (b.u.glowna || 0) - (a.u.glowna || 0) || b.L - a.L);
    for (const o of this.kol) { const n = o.u.nazwa, w = g.measureText(n).width; if (o.L * v.s < w * .9) continue; const q = o.os.at(o.L / 2), [x, y] = this.naEkran(q.x, q.z); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue; if (zaj.some(e => Math.hypot(e[0] - x, e[1] - y) < (e[3] === n ? 190 : (e[2] + w) / 2 * .8 + 8))) continue; zaj.push([x, y, w, n]); let k = kat(q.k + v.k); if (Math.abs(k) > Math.PI / 2) k = kat(k + Math.PI); g.save(); g.translate(x, y); g.rotate(k); g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(n, 0, 0); g.fillStyle = '#17212b'; g.fillText(n, 0, 0); g.restore(); }
  },
  rysuj() {
    const c = this.$('plan-c'), Q = Math.min(2, devicePixelRatio || 1), W = this.W, H = this.H, v = this.v, w = Math.round(W * Q), h = Math.round(H * Q); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), zer = () => g.setTransform(Q, 0, 0, Q, 0, 0); zer(); g.setLineDash([]); g.fillStyle = '#dbe3d2'; g.fillRect(0, 0, W, H); const [mx, my] = this.srodek();
    g.translate(mx, my); g.rotate(v.k); g.scale(v.s, v.s); g.translate(-v.x, -v.z); g.drawImage(this.tlo, -750, -700, 1500, 1400); g.lineCap = g.lineJoin = 'round';
    const lin = (p, k) => { if (!p || p.length < 2) return; const d = () => { g.beginPath(); g.moveTo(gracz.x, gracz.z); const i0 = this.poczatek(p); for (let i = i0; i < p.length; i++) g.lineTo(p[i].x, p[i].z); }; d(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(9 / v.s, 8); g.stroke(); d(); g.strokeStyle = k; g.lineWidth = Math.max(5.5 / v.s, 5); g.stroke(); };
    if (gracz.heli && gra.celP) lin([gracz, gra.celP], this.pkt ? '#8b9db3' : '#1f6bff'); else if (gra.trasa.length && gra.celP) { if (this.tr !== gra.trasa) { this.tr = gra.trasa; this.trP = ui.punktyTrasy(); } lin(this.trP, this.pkt ? '#8b9db3' : '#1f6bff'); } if (this.pkt && this.pkt.jazda) lin(this.linia, '#1f6bff');
    zer(); this.napisy(g); const C = this.pkt ? (this.pkt.jazda ? this.pkt.jazda.cel : this.pkt.start) : gra.celP; if (C) { const [x, y] = this.naEkran(C.x, C.z); g.fillStyle = '#14803f'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 4, y - 11, x - 12, y - 15, x - 12, y - 24); g.arc(x, y - 24, 12, Math.PI, 0); g.bezierCurveTo(x + 12, y - 15, x + 4, y - 11, x, y); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 24, 4.5, 0, 7); g.fill(); }
    if (razem.goscie.length) { g.setTransform(1, 0, 0, 1, 0, 0); for (const p of razem.naMapce()) { const [x, y] = this.naEkran(p.x, p.z); razem.kropka(g, x * Q, y * Q, w, h, Q, p); } zer(); }
    if (mgs.ukryta()) return; const [x, y] = this.naEkran(gracz.x, gracz.z); g.translate(x, y); g.rotate(gracz.k + v.k + Math.PI / 2); g.fillStyle = '#c4161c'; g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(0, 4.5); g.lineTo(-9, 9); g.closePath(); g.stroke(); g.fill();
  },
  /* pierwszy punkt trasy przed autem */
  poczatek(p) { let m = 1e9, n = 0; for (let i = 0; i < Math.min(60, p.length); i++) { const d = Math.hypot(p[i].x - gracz.x, p[i].z - gracz.z); if (d < m) { m = d; n = i; } } return Math.min(p.length - 1, n + 1); }
};
/* cel wybrany na mapie w jeździe dowolnej */
function usunCel() { gra.celP = null; gra.trasa = []; gra.man = null; znacznik.visible = false; }
function krokCeluWolnego() { const c = gra.celP, P = ruch.graczPas; if (!c) return; if (P && P.o === c.o && P.zw === c.zw && Math.abs(P.s - c.s) < 13 && Math.abs(gracz.v) < 3.2) { const ul = c.o.u.nazwa; usunCel(); dzwiek.dobrze(); dzwiek.powiedz('Jesteś na miejscu.'); ui.komunikat(['Jesteś na miejscu', ul + '. Nowy cel wybierzesz na dużej mapie.'], 'ok', 5000); } }
Object.assign(AKCJE, { planJedz: () => duzaMapa.prowadz(), planStart: () => duzaMapa.zacznijStad(), planUsun: () => duzaMapa.usun(), planX: () => duzaMapa.zamknij(), planCale: () => duzaMapa.cale(), planJa: () => duzaMapa.lec(gracz.x, gracz.z, 1.5), planPlus: () => duzaMapa.przybliz(1.5), planMinus: () => duzaMapa.przybliz(1 / 1.5), planOtworz: () => duzaMapa.otworz() });
{
  const D = duzaMapa, C = document.getElementById('plan-c'), xy = e => { const r = C.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let ruszone = 0, ost = 0;
  C.addEventListener('pointerdown', e => { if (D.e < 1 || D.zam) return; e.preventDefault(); try { C.setPointerCapture(e.pointerId); } catch (x) { /* nieistotne */ } if (!D.wsk.size) ruszone = 0; else ruszone = 99; D.wsk.set(e.pointerId, xy(e)); D.pred = null; D.kotw = null; Object.assign(D.cel, { x: D.v.x, z: D.v.z, s: D.v.s }); ost = e.timeStamp; C.classList.add('trzyma'); });
  C.addEventListener('pointermove', e => {
    const a = D.wsk.get(e.pointerId); if (!a) return; const b = xy(e), dx = b[0] - a[0], dy = b[1] - a[1]; ruszone += Math.hypot(dx, dy);
    if (D.wsk.size > 1) { const [, q] = [...D.wsk].find(([i]) => i !== e.pointerId), d0 = Math.hypot(a[0] - q[0], a[1] - q[1]), d1 = Math.hypot(b[0] - q[0], b[1] - q[1]), mx = (b[0] + q[0]) / 2, my = (b[1] + q[1]) / 2, w = D.naSwiat((a[0] + q[0]) / 2, (a[1] + q[1]) / 2), [sx, sy] = D.srodek(); D.v.s = kl(D.v.s * d1 / Math.max(20, d0), D.sCale() * .95, 4); D.v.x = w.x - (mx - sx) / D.v.s; D.v.z = w.z - (my - sy) / D.v.s; D.przesun(0, 0); D.pred = null; }
    else if (ruszone > 5) { D.przesun(dx, dy); const dt = Math.max(.004, (e.timeStamp - ost) / 1000), p = D.pred || [0, 0]; D.pred = ui.spokojnie ? null : [lerp(p[0], dx / dt, .4), lerp(p[1], dy / dt, .4)]; } ost = e.timeStamp; D.wsk.set(e.pointerId, b);
  });
  const pusc = e => { if (!D.wsk.delete(e.pointerId)) return; if (D.wsk.size) return; C.classList.remove('trzyma'); if (e.timeStamp - ost > 90) D.pred = null; if (e.type === 'pointerup' && ruszone <= 5) { const p = D.naSwiat(...xy(e)); D.wybierz(p.x, p.z); } }; C.addEventListener('pointerup', pusc); C.addEventListener('pointercancel', pusc);
  C.addEventListener('wheel', e => { e.preventDefault(); if (D.e === 1) D.przybliz(Math.exp(-kl(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0022), ...xy(e)); }, { passive: false });
  document.getElementById('plan-ul').addEventListener('change', e => { if (e.target.value) D.ulica(e.target.value); });
  document.getElementById('mapa').addEventListener('click', () => D.otworz());
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyN' && !e.repeat && !/INPUT|SELECT/.test(e.target.tagName)) { if (D.otw) D.zamknij(); else if (gra.stan === 'jazda') D.otworz(); return; } if (!D.otw || e.target.tagName === 'SELECT') return; const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); const c = D.cel; D.lec(c.x + k[0] * 90 / c.s, c.z + k[1] * 90 / c.s, c.s); } else if (e.key === '+' || e.key === '=') D.przybliz(1.4); else if (e.key === '-') D.przybliz(1 / 1.4); });
  addEventListener('resize', () => { if (D.otw) D.duzy(); });
  /* w widoku kierowcy mapę otwiera kliknięcie ekranu w aucie */
  document.getElementById('scena').addEventListener('click', e => { if (gra.stan !== 'jazda' || gra.kamera !== 'kabina' || !kabina.E) return; const r = new THREE.Raycaster(), O = render.domElement.getBoundingClientRect(); r.setFromCamera({ x: (e.clientX - O.left) / O.width * 2 - 1, y: 1 - (e.clientY - O.top) / O.height * 2 }, kamera); if (!r.intersectObject(kabina.E, true).length) return; kabina.E.updateWorldMatrix(true, false); const p = [[-.146, .0876], [.146, -.0876]].map(([x, y]) => { const q = new THREE.Vector3(x, y, .008).applyMatrix4(kabina.E.matrixWorld).project(kamera); return [O.left + (q.x + 1) / 2 * O.width, O.top + (1 - q.y) / 2 * O.height]; }); duzaMapa.otworz({ left: Math.min(p[0][0], p[1][0]), top: Math.min(p[0][1], p[1][1]), width: Math.abs(p[1][0] - p[0][0]), height: Math.abs(p[1][1] - p[0][1]) }); });
}
