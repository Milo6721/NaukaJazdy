/* ============================================================
   PODPOWIEDZI — pomarańczowa ramka pod nawigacją. Mówi, co w tej
   chwili każą przepisy: kogo przepuścić, kiedy stanąć, kiedy włączyć
   kierunkowskaz i jaki wrzucić bieg. Działa razem z ustawieniem
   „Przestrzegaj zasady”; na egzaminie jej nie ma.
   ============================================================ */
'use strict';
const RADA_IK = {
  stop: '<path d="M8.300 3h7.400L21 8.300v7.400L15.700 21H8.300L3 15.700V8.300z"/><path class="w" d="M7.500 12h9"/>',
  uwaga: '<path d="M12 3 22.500 21h-21z"/><path class="w" d="M12 9.500v5.500M12 17.700v.6"/>',
  ok: '<circle cx="12" cy="12" r="9.500"/><path class="w" d="m7.500 12.300 3.200 3.200 6-6.700"/>',
  lewo: '<path d="M11 4 2 12l9 8v-5h11V9H11z"/>', prawo: '<path d="m13 4 9 8-9 8v-5H2V9h11z"/>',
  bieg: '<circle cx="12" cy="12" r="9.500"/><path class="w" d="M7.500 8v8M12 8v8M16.500 8v4h-9"/>', wolniej: '<circle cx="12" cy="12" r="9.500"/><path class="w" d="M12 7v9M8 12.500l4 4 4-4"/>'
};
const rada = {
  jest: () => gra.stan === 'jazda' && !gra.cicho && !gra.lekcja.egzamin && !gracz.pieszo, /* idąc pieszo nie słucha się rad dla kierowcy */
  /* droga, na której trzeba już wiedzieć, co zrobić */
  blisko(d, min) { const v = Math.abs(gracz.v); return d > -1 && d < Math.max(min || 16, v * v / (5 * szalony.sliskosc()) + v * 1.3 + 8); },
  /* wszystkie rady na tę chwilę: najważniejsza, kierunkowskaz oraz prędkość albo bieg */
  licz() { if (czolg.goni) return { glowna: { ik: 'stop', t: 'Czołg jedzie prosto na Ciebie. Uciekaj!', pilne: true }, kier: null, bieg: null }; return { glowna: this.glowna(), kier: this.kierunek(), bieg: this.tempo() }; },
  glowna() {
    const g = gracz, V = Math.abs(g.v), P = ruch.graczPas, R = (ik, t, pilne, k) => ({ ik, t, pilne: !!pilne, k }); if (g.manual && g.zgasl) return R('uwaga', 'Silnik zgasł. Wrzuć jedynkę i ruszaj.', 1, '1');
    if (gra.typ === 'luk') return R('ok', 'Jedź powoli i patrz na linie po obu stronach.'); if (gra.typ === 'gorka') return R('ok', 'Nie pozwól, żeby auto stoczyło się do tyłu.'); if (gra.mod) return this.modul(R); if (gra.typ !== 'miasto' && gra.typ !== 'parking') return null;
    const c = Math.cos(g.k), s = Math.sin(g.k), wzgl = q => { const dx = q.x - g.x, dz = q.z - g.z; return [dx * c + dz * s, -dx * s + dz * c]; }, w = P ? P.wezel : _wg, u = P && P.o.u;
    const K = ruch.karetka; if (K) { const [a] = wzgl(K); if (a < 4 && a > -60 && Math.cos(kat(K.k - g.k)) > .5) return R('uwaga', 'Karetka na sygnale. Zjedź do prawej i ją przepuść.', 1); }
    if (P && u.jedno && P.zw < 0) return R('stop', 'To ulica jednokierunkowa, jedziesz pod prąd. Zatrzymaj się i zawróć.', 1);
    /* ludzie i zwierzęta na jezdni */
    let dz = 99, ile = 0; for (const p of ruch.piesi) { if (!p.jest || p.upadek || p.stan !== 'przechodzi') continue; const [a, b] = wzgl(p), d = a - g.dl / 2 - 1.5; if (a > 0 && Math.abs(b) < 6.5 && this.blisko(d, 13)) { ile++; dz = Math.min(dz, d); } } const zw = ruch.zwierz.some(q => { const [a, b] = wzgl(q); return a > 0 && Math.abs(b) < 6 && this.blisko(a - g.dl / 2 - 1.5, 13); });
    if (zw) return R('stop', 'Zwierzęta na jezdni. Zatrzymaj się i poczekaj, aż zejdą.', 1); if (ile) return R('stop', ile > 3 ? 'Dużo ludzi na jezdni. Zatrzymaj się i poczekaj, aż przejdzie ostatni.' : 'Pieszy na jezdni. Zatrzymaj się i go przepuść.', 1);
    if (P) for (const e of PRZEJAZDY_R) if (e.o === P.o && this.blisko((P.zw > 0 ? e.s : P.o.L - e.s) - P.s - g.dl / 2 - 2, 13) && kolidujeR(e, P.zw)) return R('stop', 'Rowerzysta na przejeździe. Ustąp mu pierwszeństwa.', 1);
    /* przejazd kolejowy */
    if (P) for (const q of PRZEJAZDY) if (q.o === P.o) { const d = (P.zw > 0 ? q.s : P.o.L - q.s) - P.s - g.dl / 2 - 4.4; if (!this.blisko(d, 32)) continue; if (q.zamkniety) return R('stop', 'Rogatki są zamknięte. Stój przed linią, aż się podniosą.', 1); if (!q.zapory && sedzia.toryMin > .35) return R('stop', 'Przejazd bez zapór. Zatrzymaj się przed linią i sprawdź tory.', 1); return R('uwaga', q.zapory ? 'Przejazd kolejowy. Zwolnij i rozejrzyj się.' : 'Nic nie jedzie. Przejedź przez tory bez zatrzymywania.'); }
    /* piesi, którzy dopiero chcą wejść na pasy */
    if (P) for (const z of ruch.zebry) if (z.o === P.o && !z.w.stan && this.blisko((P.zw > 0 ? z.s : P.o.L - z.s) - P.s - g.dl / 2 - 2, 14) && [...z.osoby].some(p => p.stan === 'czeka')) return R('stop', 'Pieszy czeka przy przejściu. Zatrzymaj się i go przepuść.', 1);
    if (g.wsteczny && V > .3 || g.manual && g.nowy < 0) return R('uwaga', 'Cofasz. Patrz za siebie i jedź powoli.', 0, 'V');
    /* pojazd przed nami */
    if (P) {
      let q0 = null, od = 99, zPrz = false; for (const q of [...ruch.goscie, ...ruch.auta]) { const [a, b] = wzgl(q), ck = Math.cos(kat(q.k - g.k)); if (a > 0 && Math.abs(b) < 1.6 && ck > .6) { const e = a - (g.dl + q.dl) / 2; if (e < od) { od = e; q0 = q; } } if (a > 0 && a < 85 && ck < -.6 && b < 0 && b > -7) zPrz = true; }
      const Z = ZWEZENIE; if (P.o === Z.o) { const d = (P.zw > 0 ? Z.od : Z.o.L - Z.do) - P.s - 4; if (this.blisko(d, 45)) return P.zw === Z.zw ? R('uwaga', zPrz ? 'Zwężenie po Twojej stronie. Przepuść auto z przeciwka.' : 'Zwężenie. Z przeciwka pusto, więc omiń je powoli.', zPrz) : R('uwaga', 'Zwężenie. Masz pierwszeństwo, ale zwolnij.'); }
      if (q0 && q0.rodzaj === 'rower' && od < 28) return R('uwaga', zPrz ? 'Rowerzysta przed Tobą, a z przeciwka jedzie auto. Zostań za nim.' : 'Rowerzysta przed Tobą. Omiń go z odstępem co najmniej metra.');
      if (q0 && V > 6 && od < V * .75) return R('uwaga', 'Za blisko auta przed Tobą. Zwiększ odstęp.', 1);
      if (q0 && q0.prz && od < 32) return R('uwaga', q0.prz.rusza || q0.prz.zam ? 'Autobus rusza z przystanku. Zwolnij i pozwól mu odjechać.' : 'Autobus stoi na przystanku. Ktoś może wyjść zza niego na jezdnię, więc poczekaj albo omiń go bardzo powoli.', od < 14);
      if (q0 && q0.v < .3 && (q0.awar || q0.vm === 0 || q0.wrak) && od < 26 && P.d > od + 12) return R('uwaga', zPrz ? 'Auto stoi na Twoim pasie, a z przeciwka ktoś jedzie. Poczekaj.' : 'Auto stoi na Twoim pasie. Omiń je powoli lewą stroną.');
      if (!u.jedno && P.bok < -.55 && V > 1 && P.d > 6 && !wyprzedza(g, V) && !(q0 && od < 12)) return R('uwaga', 'Jesteś na lewym pasie. Wróć na prawy.', 1);
    }
    if (P && w) { const r = this.skrzyzowanie(P, w, R); if (r) return r; }
    if (!P && _wg) { const m = this.dalej(_wg); if (_wg.rodzaj === 'r') return R('ok', 'Jesteś na rondzie i masz pierwszeństwo. Jedź do swojego zjazdu.'); if (m && m.z && pieszyNa(m.z)) return R('stop', 'Skręcasz, a na przejściu są ludzie. Przepuść ich.', 1); return R('ok', 'Przejedź skrzyżowanie bez zatrzymywania.'); }
    const n = gra.man; if (n && n.typ === 'cel' && n.d < 60) return gra.wPolu ? R('ok', 'Dobrze. Stój i poczekaj chwilę.') : R('ok', gra.celPark ? 'Zaparkuj w zielonym polu.' : 'Zjedź do prawej krawędzi i stań w zielonym polu.');
    if (P && V * 3.6 > u.limit + 1.5) return null; return P ? R('ok', V < 1 ? 'Droga wolna. Możesz ruszać.' : 'Droga wolna. Możesz jechać do ' + u.limit + ' km/h.') : null;
  },
  /* lekcje z własną drogą: ekspresówka, zawracanie i garaż same mówią, co robić */
  modul(R) { const V = Math.abs(gracz.v), po = poscig.rada(R); if (po) return po; if (gra.mod === lodz) return lodz.rada(R); if (gra.mod === ekspres) { const f = ekspres.faza; return f === 0 ? R('uwaga', 'Rozpędź się na pasie rozbiegowym i przepuść auta na drodze ekspresowej.') : f < 3 ? R('ok', 'Jedź prawym pasem. Lewy służy tylko do wyprzedzania.') : R('uwaga', 'Hamuj dopiero na pasie do zjazdu.'); } if (gra.mod === ulice) { const s = ulice.s, z = ruch.piesi.some(p => p.stan === 'przechodzi' && p.s > s + 1 && p.s < s + V * 3 + 9); return z ? R('stop', 'Ktoś przechodzi przez ulicę. Zatrzymaj się i poczekaj.', 1) : R('ok', 'Jedź powoli i patrz na ludzi. Tu mogą przejść w każdym miejscu.'); } return R('uwaga', V > 2 ? 'Zwolnij. Ten manewr robi się bardzo powoli.' : 'Rozglądaj się na boki i do tyłu.'); },
  /* ramię, którym wyjeżdżamy ze skrzyżowania */
  dalej(w) { const T = gra.trasa, i = T.findIndex(q => ramieOd(w, q.o) && wezelPoczatku(q.o, q.zw) === w); return i >= 0 ? ramieOd(w, T[i].o) : null; },
  plan(P, w) { const T = gra.trasa, i = T.findIndex(q => q.o === P.o && q.zw === P.zw), n = i >= 0 && T[i + 1]; return n && ramieOd(w, n.o) ? lacznik(w, ramieOd(w, P.o), ramieOd(w, n.o)) : planGracza(); },
  skrzyzowanie(P, w, R) {
    const g = gracz, V = Math.abs(g.v), we = ramieOd(w, P.o), d = P.d, rg = we.regula; if (!this.blisko(d, rg === 'glowna' ? 22 : 32)) return null; const L = this.plan(P, w); if (!L) return null;
    const b = mozeWjechac({ plan: L, rodzaj: 'auto', czekal: 0, v: V, dl: g.dl, sz: g.sz, nr: 0, zatrzymal: true }, Math.max(0, d)), lewo = L.typ === 'lewo', korek = b === 'miejsce';
    if (rg === 'swiatla') {
      const q = w.stan[we.grupa]; if (q === 'czerwone') return R('stop', V > .5 ? 'Czerwone światło. Zatrzymaj się przed linią.' : 'Czerwone światło. Poczekaj na zielone.', V > .5); if (q === 'czerwonezolte') return R('uwaga', 'Zaraz będzie zielone. Przygotuj się, ale jeszcze stój.');
      if (q === 'zolte') return d > V * V / 7 ? R('stop', 'Żółte światło. Zatrzymaj się przed linią.', 1) : R('uwaga', 'Żółte światło, ale jesteś za blisko, żeby stanąć. Przejedź.', 1);
      if (korek) return R('stop', 'Masz zielone, ale za skrzyżowaniem jest korek. Nie wjeżdżaj.', 1); if (b === 'tramwaj') return R('stop', 'Masz zielone, ale tramwaj ma pierwszeństwo. Przepuść go.', 1); if (lewo && b) return R('stop', 'Masz zielone, ale skręcasz w lewo. Przepuść auta z przeciwka.', 1); return R('ok', L.typ === 'prosto' ? 'Masz zielone światło. Jedź.' : 'Masz zielone światło. Jedź i patrz na pieszych za zakrętem.');
    }
    if (rg === 'stop' && sedzia.minV > .35) return R('stop', 'Znak STOP. Zatrzymaj się całkowicie przed linią.', 1);
    if (korek) return R('stop', 'Za skrzyżowaniem jest korek. Poczekaj przed linią.', 1); if (rg === 'glowna') return lewo && b ? R('stop', 'Masz pierwszeństwo, ale skręcasz w lewo. Przepuść auta z przeciwka.', 1) : R('ok', 'Jesteś na drodze z pierwszeństwem. Jedź.');
    const kto = rg === 'rondo' ? 'auta na rondzie' : rg === 'rowne' ? (lewo ? 'auta z prawej i z przeciwka' : 'auta z prawej') : 'auta na drodze z pierwszeństwem', co = rg === 'rondo' ? 'Rondo' : rg === 'rowne' ? 'Skrzyżowanie równorzędne' : rg === 'stop' ? 'Znak STOP' : 'Ustąp pierwszeństwa';
    if (b) return R('stop', co + '. Przepuść ' + kto + '.', 1); return R(V < 9 || d < 12 ? 'ok' : 'uwaga', V < 9 || d < 12 ? co + '. Nikt nie jedzie, więc możesz wjechać.' : co + '. Zwolnij i sprawdź, czy ktoś nie jedzie.');
  },
  kierunek() {
    const g = gracz, V = Math.abs(g.v), P = ruch.graczPas, m = gra.man; if (gra.typ !== 'miasto' && gra.typ !== 'parking') return null; const wl = k => (g.kier === k ? null : { ik: k > 0 ? 'prawo' : 'lewo', t: 'Włącz ' + (k > 0 ? 'prawy' : 'lewy') + ' kierunkowskaz.', k: k > 0 ? 'E' : 'Q', pilne: false });
    if (!P && _wg && _wg.rodzaj === 'r') { const wy = this.dalej(_wg); if (!wy) return null; const a = Math.atan2(g.z - _wg.z, g.x - _wg.x), zost = ((a - wy.kat) % TAU + TAU) % TAU; return zost < 1.35 || zost > 5.9 ? wl(1) : g.kier ? { ik: 'uwaga', t: 'Wyłącz kierunkowskaz, to jeszcze nie Twój zjazd.', k: g.kier > 0 ? 'E' : 'Q' } : null; }
    if (!m || !P) return null; const blisko = m.d < Math.max(40, V * 3.6); if (!blisko) return null; if (m.typ === 'cel') return !gra.wPolu && m.d < 34 ? wl(1) : null; if (m.zjazd) return null; const k = m.typ === 'prawo' ? 1 : m.typ === 'lewo' ? -1 : 0; if (k) return wl(k);
    return g.kier && P.bok > .8 && m.typ === 'prosto' ? { ik: 'uwaga', t: 'Jedziesz prosto. Wyłącz kierunkowskaz.', k: g.kier > 0 ? 'E' : 'Q', pilne: false } : null;
  },
  tempo() {
    const g = gracz, V = Math.abs(g.v), v = V * 3.6, P = ruch.graczPas, lim = gra.mod ? gra.mod.lim() : naPlacu() ? 20 : P ? P.o.u.limit : 0; if (lim && v > lim + 1.5) return { ik: 'wolniej', t: 'Zwolnij do ' + lim + ' km/h.', pilne: v > lim + 8 };
    if (P && !gra.mod) { const T = gra.trasa, i = T.findIndex(q => q.o === P.o && q.zw === P.zw), n = i >= 0 && T[i + 1], l = n && n.o.u.limit; if (l && l < lim && v > l && P.d < Math.max(30, (V * V - (l / 3.6) ** 2) / 3 + V * 1.5)) return { ik: 'wolniej', t: 'Za skrzyżowaniem jest limit ' + l + ' km/h. Zwolnij.', pilne: false }; }
    if (g.manual && !g.zmiana && !g.zgasl && gra.typ !== 'luk') { if (!g.nowy) return { ik: 'bieg', t: 'Skrzynia jest na luzie. Wrzuć jedynkę.', k: '1', pilne: false }; if (g.nowy > 0) { const z = V < 1 ? 1 : g.zalecany(!!_wg && Math.abs(g.skret) > .08); if (z > 0 && z !== g.nowy) return { ik: 'bieg', t: (z > g.nowy ? 'Wrzuć bieg ' : 'Zredukuj do biegu ') + z + '.', k: String(z), pilne: false }; } } return null;
  },
  /* na ekranie: rada zmienia się dopiero, gdy nowa utrzyma się przez chwilę, żeby napisy nie migały */
  wid: {}, zeruj() { this.wid = {}; this.tr = null; },
  hud() {
    const E = ui.$('rada'), H = ui.$('hud'), j = !gra.cicho && !gra.lekcja.egzamin && gra.stan !== 'wyscig'; if (H.classList.contains('zrada') !== j) H.classList.toggle('zrada', j); /* miejsce na podpowiedzi jest stałe, żeby obraz nie skakał */ if (!this.jest()) { if (!E.hidden) { E.hidden = true; this.zeruj(); } return; } if ((this.n = (this.n || 0) + 1) % 5 && this.tr !== null) return; const L = this.licz(), t = gra.czas;
    for (const k of ['glowna', 'kier', 'bieg']) { const n = L[k], o = this.wid[k] || (this.wid[k] = { r: null, t: -9 }), a = n ? n.t : '', b = o.r ? o.r.t : ''; if (a === b) { o.kand = undefined; continue; } if (o.kand !== a) { o.kand = a; o.od = t; } if (n && n.pilne && t - o.od > .08 || t - o.od > (k === 'bieg' ? .35 : .22) && t - o.t > .9 || t < o.t) { o.r = n; o.t = t; o.kand = undefined; } }
    const W = ['glowna', 'kier', 'bieg'].map(k => this.wid[k] && this.wid[k].r).filter(Boolean), h = W.map(r => `<p class="${r.pilne ? 'pilne' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${RADA_IK[r.ik]}</svg><span>${r.t}</span>${r.k && !ui.dotyk() ? `<kbd>${r.k}</kbd>` : ''}</p>`).join(''); if (h !== this.tr) { this.tr = h; E.innerHTML = h; E.hidden = !h; }
  }
};
