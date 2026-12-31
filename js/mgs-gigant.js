/* ============================================================
   MGS VISION, moc 8: GIGANT. Na 10 sekund auto rośnie dwa razy
   i jedzie jak potwór: zgniata auta, przewraca drzewa, płoty
   i latarnie, a w ściany domów wjeżdża na wylot. Potem maleje.
   Zgniatanie liczy ten sam kod co w czołgu (jazda-czolg.js).
   ============================================================ */
'use strict';
const GIGANT = { razy: 2, rosnie: .8, vMax: 55 };
/* czołg i auto w rozmiarze gigant: wszystko, co zgniata, zamiast się zderzać */
const ciezki = g => !!(g && (g.czolg || g.wielki));
Object.assign(mgs, {
  gigant() {
    this.zg0 = pancer.zgniecione; [82, 110, 165, 220].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .5, .11, 'sawtooth'), i * 120)); dzwiek.ton(48, 1.2, .2, 'sine'); this.pierscien(gracz.x, gracz.wys || 0, gracz.z, 16, .9); this.iskierki(40, 7); gra.wstrzas = Math.max(gra.wstrzas || 0, .6); this.raz(MGS_NR.gigant, ['Gigant', 'Przez 10 sekund zgniatasz wszystko, co stoi na drodze.']);
  },
  krokGiganta(dt) {
    const g = gracz, U = g.G.userData, chce = !!g.mgs && !g.pieszo && this.tr[MGS_NR.gigant] > 0, p0 = this.rosT || 0; if (!chce && !p0) return;
    if (!chce && p0 === 1) { [220, 165, 110].forEach((f, i) => setTimeout(() => dzwiek.ton(f, .3, .07, 'triangle'), i * 100)); this.pierscien(g.x, (g.wys || 0) + this.y, g.z, 9, .6); const n = pancer.zgniecione - this.zg0; if (n > 0) ui.komunikat('Zgniecione auta: ' + n, 'ok', 2200); }
    const p = this.rosT = kl(p0 + (chce ? dt : -dt) / GIGANT.rosnie, 0, 1); if (!p) { this.malej(); return; }
    /* rośnie z lekkim odbiciem, jak sprężyna */
    const e = chce ? 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2 : p * p * (3 - 2 * p), s = g.skala = 1 + (GIGANT.razy - 1) * e; g.dl = U.dl * s; g.sz = U.sz * s; g.wysC = s - 1; g.wielki = s > 1.35 && !(this.y > .3); U.pancerny = true; g.uszk = 0;
    /* za szybki gigant przeskakiwałby nad tym, co ma zgnieść */
    dzialo.oslona = Math.max(dzialo.oslona || 0, .25); if (Math.abs(g.v) > GIGANT.vMax) g.v = Math.sign(g.v) * Math.max(GIGANT.vMax, Math.abs(g.v) - 90 * dt);
  },
  /* od razu wraca do zwykłej wielkości */
  malej() {
    const g = gracz, G = this.G; this.rosT = 0; this.tr[MGS_NR.gigant] = 0; if (g.skala === undefined && !g.wielki) return; g.skala = undefined; g.wielki = false; if (!G) return; const U = G.userData; delete U.pancerny; G.scale.set(1, 1, 1); if (g.G === G && !g.pieszo) { g.dl = U.dl; g.sz = U.sz; g.wysC = 0; }
  }
});
