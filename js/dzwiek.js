/* ============================================================
   DŹWIĘK — wszystko syntezowane na żywo: silnik, opony, kierunkowskaz,
   klakson, syrena, deszcz, dzwonek tramwaju, zderzenia, głos.
   ============================================================ */
'use strict';
const dzwiek = {
  ctx: null, glosnosc: 1,
  start() {
    if (this.ctx || !(window.AudioContext || window.webkitAudioContext)) return; try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), G = this.wy = C.createGain(); G.gain.value = 0; G.connect(C.destination);
      const n = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .96 + w * .04; d[i] = w * .35 + b * 3; } this.szum = n;
      const g = v => { const q = C.createGain(); q.gain.value = v; q.connect(G); return q; }, osc = (t, w) => { const o = C.createOscillator(); o.type = t; o.connect(w); o.start(); return o; }, szum = (f, q, w) => { const s = C.createBufferSource(); s.buffer = n; s.loop = true; const fi = C.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = f; fi.Q.value = q; s.connect(fi); fi.connect(w); s.start(); return fi; };
      this.sil = g(0); const lp = this.lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.connect(this.sil); this.o1 = osc('sawtooth', lp); this.o2 = osc('square', lp); this.o3 = osc('triangle', lp);
      this.jazda = g(0); this.fJ = szum(500, .5, this.jazda); this.pisk = g(0); this.fP = szum(1500, 6, this.pisk); this.opad = g(0); szum(2600, .4, this.opad); this.syr = g(0); this.oS = osc('triangle', this.syr); this.kla = g(0); this.k1 = osc('square', this.kla); this.k2 = osc('square', this.kla); this.k1.frequency.value = 415; this.k2.frequency.value = 520;
    } catch (e) { this.ctx = null; }
  },
  wlacz(w) { if (this.ctx) { if (w && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); this.wy.gain.setTargetAtTime(w && zapis.ust.dzwiek ? .5 : 0, this.ctx.currentTime, .08); } },
  krok(g) {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = (p, v) => p.setTargetAtTime(v, t, .05), f = g.obroty / 60, V = Math.abs(g.v); s(this.o1.frequency, f * 2); s(this.o2.frequency, f); s(this.o3.frequency, f * 4.02); s(this.lp.frequency, 240 + g.obroty * .11 + g.gaz * 700); s(this.sil.gain, g.czolg ? 0 : .035 + g.gaz * .05); s(this.jazda.gain, Math.min(.2, V * .006)); s(this.fJ.frequency, 300 + V * 22); s(this.pisk.gain, g.czolg ? 0 : pogoda.rodzaj === 'slonce' ? g.poslizg * .16 : g.poslizg * .05); s(this.opad.gain, pogoda.rodzaj === 'deszcz' ? .09 : 0); s(this.kla.gain, g.klakson ? .1 : 0);
    const k = ruch.karetka; let v = 0; if (k) { const d = Math.hypot(k.x - g.x, k.z - g.z); v = kl(1 - d / 170, 0, 1) ** 2 * .22; s(this.oS.frequency, Math.floor(ruch.t * 1.5) % 2 ? 460 : 615); } s(this.syr.gain, v); const faza = g.kier || g.awar ? performance.now() % 760 < 400 : null; if (faza !== null && faza !== this.fk) this.ton(faza ? 1900 : 1500, .025, .035, 'square'); this.fk = faza;
    for (const q of PRZEJAZDY) if (q.zapory && q.zamkniety && Math.hypot(q.x - g.x, q.z - g.z) < 90) { const m = Math.floor(ruch.t * 2.6); if (m !== this.dz) { this.dz = m; this.ton(1180, .12, .06 * (1 - Math.hypot(q.x - g.x, q.z - g.z) / 90), 'triangle'); } }
  },
  ton(f, dl, gl, typ) { if (!this.ctx) return; const C = this.ctx, o = C.createOscillator(), g = C.createGain(); o.type = typ || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(gl, C.currentTime); g.gain.exponentialRampToValueAtTime(.0001, C.currentTime + dl); o.connect(g); g.connect(this.wy); o.start(); o.stop(C.currentTime + dl + .02); },
  sport() { [220, 330, 440, 660].forEach((f, i) => setTimeout(() => this.ton(f, .16, .05, 'sawtooth'), i * 70)); },
  bieg() { this.ton(170, .05, .1, 'triangle'); setTimeout(() => { this.ton(120, .06, .13, 'triangle'); this.ton(900, .02, .03, 'square'); }, 190); },
  zgrzyt() { for (let i = 0; i < 7; i++) setTimeout(() => this.ton(losuj(320, 560), .04, .05, 'sawtooth'), i * 38); },
  klaks(d) { const g = .12 * kl(1 - d / 60, 0, 1); if (g > 0) for (const f of [392, 494]) { this.ton(f, .34, g, 'square'); setTimeout(() => this.ton(f, .5, g, 'square'), 430); } },
  pech() { [392, 370, 349, 330].forEach((f, i) => setTimeout(() => this.ton(f, i === 3 ? .5 : .18, .07, 'triangle'), i * 190)); },
  /* czołg: niski pomruk silnika i klekot gąsienic; m = głośność 0..1, v = prędkość */
  czolg(m, v) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime; if (!this.cz) { if (!m) return; const G = C.createGain(), f = C.createBiquadFilter(), s = C.createBufferSource(), fs = C.createBiquadFilter(), k = this.czK = C.createGain(), a = this.czA = C.createOscillator(), b = this.czB = C.createOscillator(), l = this.czL = C.createOscillator(), lg = C.createGain(); G.gain.value = 0; G.connect(this.wy); f.type = 'lowpass'; f.frequency.value = 210; f.connect(G); a.type = 'sawtooth'; b.type = 'square'; a.connect(f); b.connect(f); s.buffer = this.szum; s.loop = true; fs.type = 'bandpass'; fs.frequency.value = 700; fs.Q.value = .8; k.gain.value = .3; s.connect(fs); fs.connect(k); k.connect(G); l.type = 'square'; lg.gain.value = .28; l.connect(lg); lg.connect(k.gain); for (const o of [a, b, l, s]) o.start(); this.cz = G; }
    const s = (p, w) => p.setTargetAtTime(w, t, .09), V = Math.abs(v || 0); s(this.cz.gain, m * .5); s(this.czA.frequency, 34 + V * 2.2); s(this.czB.frequency, 51 + V * 3.1); s(this.czL.frequency, 1 + V * 3.4);
  },
  /* gnieciona blacha: trzask i jęk metalu */
  zgniot(s) { if (!this.ctx) return; this.stuk(s * .8); const C = this.ctx, o = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter(), t = C.currentTime, d = losuj(.18, .5); o.type = 'sawtooth'; o.frequency.setValueAtTime(losuj(140, 420), t); o.frequency.exponentialRampToValueAtTime(losuj(60, 190), t + d); f.type = 'bandpass'; f.frequency.value = losuj(500, 1500); f.Q.value = 4; g.gain.setValueAtTime(.16 * s, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(f); f.connect(g); g.connect(this.wy); o.start(); o.stop(t + d + .02); },
  szklo() { this.stuk(.5); for (let i = 0; i < 14; i++) setTimeout(() => this.ton(losuj(2300, 6200), losuj(.05, .2), .035, 'triangle'), i * i * 5 + losuj(0, 40)); },
  /* kwakanie, piski kaczątek i gęganie */
  ptak(t, n) { const p = t === 'kaczatko' ? [2700, .07, .022, 'sine'] : t === 'ges' ? [430, .2, .05, 'sawtooth'] : [330, .13, .04, 'sawtooth']; for (let i = 0; i < (t === 'kaczatko' ? 3 : 1) * (n || 1); i++) setTimeout(() => { this.ton(p[0] * losuj(.93, 1.08), p[1], p[2], p[3]); if (p[3] === 'sawtooth') this.ton(p[0] * 2.4 * losuj(.95, 1.05), p[1] * .7, p[2] * .5, 'square'); }, i * (t === 'kaczatko' ? 120 : 260)); },
  dzwonek() { this.ton(1250, .5, .12, 'triangle'); setTimeout(() => this.ton(1250, .5, .12, 'triangle'), 170); },
  dobrze() { this.ton(660, .18, .12); setTimeout(() => this.ton(990, .3, .12), 130); }, zle() { this.ton(240, .3, .14, 'triangle'); },
  /* walący się budynek: niski huk, a na nim trzask muru */
  zawal(s, d) { if (!this.ctx) return; const C = this.ctx, t = C.currentTime, war = (typ, f0, f1, gl, a, dl) => { const b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; b.loop = true; f.type = typ; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dl); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(gl * s, t + a); g.gain.exponentialRampToValueAtTime(.001, t + dl); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t, Math.random()); b.stop(t + dl + .05); }; war('lowpass', 260, 70, 1.5, .5, d + 1.6); war('bandpass', 900, 380, .35, .25, d); for (let i = 0; i < 9; i++) setTimeout(() => { if (gra.stan === 'jazda') this.stuk(losuj(.3, .9) * s); }, 90 + i * d * 95 + losuj(0, 90)); },
  /* wystrzał i wybuch: trzask, niski huk i pogłos */
  huk(s, d) {
    if (!this.ctx || s <= .01) return; const C = this.ctx, t = C.currentTime, war = (typ, f0, f1, gl, dl) => { const b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; b.loop = true; f.type = typ; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dl); g.gain.setValueAtTime(gl * s, t); g.gain.exponentialRampToValueAtTime(.001, t + dl); b.connect(f); f.connect(g); g.connect(this.wy); b.start(t, Math.random()); b.stop(t + dl + .05); }; war('lowpass', 2600, 240, 1.3, .16 + d * .1); war('lowpass', 420, 45, 1.7, .7 + d * 1.1);
    const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(28, t + .45 + d * .25); g.gain.setValueAtTime(.95 * s, t); g.gain.exponentialRampToValueAtTime(.001, t + .5 + d * .35); o.connect(g); g.connect(this.wy); o.start(t); o.stop(t + 1.6 + d);
  },
  plusk(s) { if (!this.ctx) return; const C = this.ctx, b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(), t = C.currentTime; b.buffer = this.szum; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(500 + s * 1500, t); f.frequency.exponentialRampToValueAtTime(260, t + .5 + s * .7); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.08 + s * .6, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + .35 + s * 1.1); b.connect(f); f.connect(g); g.connect(this.wy); b.start(); b.stop(t + 1.7); },
  stuk(s) { if (!this.ctx) return; const C = this.ctx, b = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); b.buffer = this.szum; f.type = 'lowpass'; f.frequency.value = 900 + s * 1500; g.gain.setValueAtTime(.25 + s * .5, C.currentTime); g.gain.exponentialRampToValueAtTime(.001, C.currentTime + .15 + s * .4); b.connect(f); f.connect(g); g.connect(this.wy); b.start(); b.stop(C.currentTime + .7); },
  /* głos instruktora — działa tam, gdzie przeglądarka ma polski głos */
  powiedz(t) { if (!zapis.ust.glos || !window.speechSynthesis) return; try { const p = speechSynthesis.getVoices().filter(v => /^pl/i.test(v.lang)); if (!p.length) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'pl-PL'; u.voice = p[0]; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* brak głosu nie przeszkadza w jeździe */ } }
};
