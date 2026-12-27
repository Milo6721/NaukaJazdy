/* ============================================================
   GRA — stan jazdy, nawigacja, sterowanie, kamera, pętla główna
   ============================================================ */
'use strict';
const zapis = (() => { const d = { wyniki: {}, testy: [], bledneP: [], znaneP: [], ust: { dzwiek: true, glos: true, trasa: true, jakosc: 'auto', pogoda: 'slonce', noc: false, przepisy: true, skrzynia: 'auto', dzial: 'plac', rejestracja: '', razem: false } }; try { const z = JSON.parse(localStorage.getItem('autoszkola3d') || '{}'); Object.assign(d, z, { ust: Object.assign(d.ust, z.ust) }); } catch (e) { /* tryb prywatny — gramy bez zapisu */ } return d; })();
function zapisz() { try { localStorage.setItem('autoszkola3d', JSON.stringify(zapis)); } catch (e) { /* brak miejsca lub dostępu */ } }
const gra = { stan: 'menu', lekcja: JAZDA_DOWOLNA, nr: -1, czas: 0, celNr: 0, trasa: [], cel: null, kamera: 'za', wstrzas: 0, stoi: 0, dyst: 0, duch: true };
const st = { gaz: 0, ham: 0, skret: 0, recz: false, analog: false }, klaw = {};

/* ---------- strzałki trasy na jezdni i znacznik celu ---------- */
let strzalki, znacznik, STRZALEK = 44;
function przygotujTrase() {
  const s = new THREE.Shape(); s.moveTo(1.5, 0); s.lineTo(-.4, .85); s.lineTo(-1.3, .85); s.lineTo(.5, 0); s.lineTo(-1.3, -.85); s.lineTo(-.4, -.85); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); strzalki = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: kolLin(0x1f86f0), transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), STRZALEK); strzalki.frustumCulled = false; strzalki.renderOrder = 4; scena.add(strzalki);
  znacznik = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: kolLin(0x23b35b), transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); p.rotation.x = -Math.PI / 2; p.position.y = .04; p.renderOrder = 4; const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: kolLin(0x23b35b), transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); const f = new THREE.Group(); for (let i = 0; i < 4; i++) { const q = r.clone(); q.position.set(i === 0 ? .5 : i === 1 ? -.5 : 0, .5, i === 2 ? .5 : i === 3 ? -.5 : 0); q.rotation.y = i < 2 ? Math.PI / 2 : 0; f.add(q); } znacznik.add(p, f); znacznik.userData = { p, f }; scena.add(znacznik); znacznik.visible = false; strzalki.visible = false;
}
function ustawZnacznik(x, z, k, dl, sz) { znacznik.position.set(x, 0, z); znacznik.rotation.y = -k; znacznik.userData.p.scale.set(dl, sz, 1); znacznik.userData.f.scale.set(dl, .8, sz); znacznik.visible = true; }
const _mm = new THREE.Matrix4(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
function rysujStrzalki() {
  const w = zapis.ust.trasa && !gra.lekcja.egzamin && gra.trasa.length && gra.stan === 'jazda'; strzalki.visible = !!w; if (!w) return; let n = 0; const P = ruch.graczPas, T = gra.trasa; let i = P ? T.findIndex(q => q.o === P.o && q.zw === P.zw) : -1, s = 0; if (i < 0) { i = _wg ? Math.max(0, T.findIndex(q => ramieOd(_wg, q.o) && wezelPoczatku(q.o, q.zw) === _wg)) : 0; } else s = Math.ceil((P.s + 5) / 7) * 7;
  let zost = 190; for (; i < T.length && zost > 0 && n < STRZALEK; i++) { const { o, zw } = T[i], we = ramieOd(wezelPoczatku(o, zw), o), kon = i === T.length - 1 && gra.celP ? gra.celP.s - 3 : o.L - ramieOd(wezelKonca(o, zw), o).S; for (s = Math.max(s, we.S); s < kon && n < STRZALEK && zost > 0; s += 7, zost -= 7) { const q = punktDrogi(o, zw, s, o.u.pas); _mm.makeRotationY(-q.k); _mm.setPosition(q.x, .035, q.z); strzalki.setMatrixAt(n++, _mm); } if (T[i + 1]) { const w = wezelKonca(o, zw), r = T[i + 1], l = lacznik(w, ramieOd(w, o), ramieOd(w, r.o)); for (let d = 3; d < l.L - 2 && n < STRZALEK; d += 6, zost -= 6) { const q = l.at(d); _mm.makeRotationY(-q.k); _mm.setPosition(q.x, .035, q.z); strzalki.setMatrixAt(n++, _mm); } } s = 0; }
  for (; n < STRZALEK; n++) strzalki.setMatrixAt(n, _zero); strzalki.instanceMatrix.needsUpdate = true;
}

/* ---------- start lekcji ---------- */
let autaParking = [];
function zacznij(L, nr) {
  dzwiek.start(); kontrola.sprzataj(); gra.lekcja = L; gra.etapy = etapyLekcji(L); gra.etap = 0; const T = L.trasy ? losEl(LEKCJE.filter(q => q.dz === 'trasy' && !q.kolej)) : L; gra.cele = T.cele || []; gra.start = T.start; gra.nr = nr; gra.czas = 0; gra.celNr = 0; gra.przezNr = -1; gra.stoi = 0; rada.zeruj(); gra.sportP = false; gra.dyst = 0; gra.przezSkrzyzowanie = 0; gra.trasa = []; gra.cel = gra.celP = null; gra.podp = {}; gra.radaT = 6; gra.radaNr = 0; gra.wynik = null; gra.duch = false; gra.trudne = 0; gra.awT = 0; fizyka.odNowa();
  const pg = L.pogoda || zapis.ust.pogoda, noc = L.noc || zapis.ust.noc; if (pogoda.rodzaj !== pg || pogoda.noc !== !!noc || pg === 'snieg') ustawPogode(pg, noc);
  sedzia.zerowanie(); ustawEtap(); if (gra.stan !== 'kontrola') { ui.jazda(L); dzwiek.wlacz(true); }
}
/* „Przestrzegaj zasady” w ustawieniach: po wyłączeniu nikt nie ocenia jazdy. Egzamin, plac i crazy lekcja oceniają zawsze */
function ustalZasady() { gra.cicho = !gra.lekcja.egzamin && !gra.lekcja.szalona && !zapis.ust.przepisy && !naPlacu(); }
/* ustawia auto i ruch do bieżącego zadania: placu albo jazdy po mieście */
function ustawEtap() {
  if (gra.mod && gra.mod.schowaj) gra.mod.schowaj();  const L = gra.lekcja, typ = gra.typ = gra.etapy[gra.etap], M = gra.mod = MODULY[typ] || null; ustalZasady(); gra.luk = L.typ === 'tylem' ? 1 : 0; gra.stoi = 0; gra.celPark = false; gra.trasa = []; gra.cel = gra.celP = gra.man = null; gracz.duch = false; gracz.bezWst = typ === 'gorka';
  if (typ === 'luk') { const q = PLAC.tor.at(gra.luk ? PLAC.tor.L - 2.9 : 2.9); gracz.ustaw(q.x, q.z, q.k); } else if (typ === 'miasto' || typ === 'parking') { const { o, zw } = odcinekMiedzy(gra.start[0], gra.start[1]), q = punktDrogi(o, zw, gra.start[2], o.u.pas); gracz.ustaw(q.x, q.z, q.k); gracz.wys = 0; }
  gracz.manual = zapis.ust.skrzynia === 'man'; if (gracz.manual) { gracz.bieg = gracz.nowy = 0; gracz.galka = [...KULISA[0]]; gracz.galka0 = KULISA[0]; } gra.luzT = 0; gracz.awar = false; gracz.G.visible = true; _wg = null; sedzia.prevD = sedzia.prevO = sedzia.wSkrz = sedzia.wlot = null; ruch.graczPas = null; ruch.graczTrasa = p => { const i = gra.trasa.findIndex(q => q.o === p.o && q.zw === p.zw), n = gra.trasa[i + 1]; return i >= 0 && n ? ramieOd(p.wezel, n.o) : null; };
  const pl = naPlacu(); uruchomRuch(pl ? 0 : L.ruch, pl ? 0 : L.piesi, { kolej: !pl && L.kolej, karetka: !pl && L.karetka, kolejCzas: 7, rowery: !pl && !M && L.rowery, rowerG: L.rowerG }); if (L.karSzybko) ruch.karCzas = 14; if (szalony.jest()) szalony.ustaw();
  parkingowe(L); if (typ === 'gorka') wzniesienie.ustaw(); else if (M) M.ustaw(); else if (pl) poPlacu(gracz); if (typ === 'kontrola') { kontrola.zacznij(L); return; } nastepnyCel(); gra.stan = 'jazda'; ustawKamere(gra.kamera); kamera.userData.nowa = true; ostT = performance.now();
}
function parkingowe(L) {
  autaParking.forEach(a => scena.remove(a)); autaParking = []; const wolny = L.typ === 'parking' ? swiat.miejsca.findIndex(m => m.zatoka === L.zatoka && m.wolne) : -1; for (const [k, t] of siatkaPrzeszkod) siatkaPrzeszkod.set(k, t.filter(q => !q.park));
  let z = 9; const R = () => (z = (z * 16807) % 2147483647) / 2147483647; swiat.miejsca.forEach((m, i) => { if (m.wolne || i === wolny || R() < .18) return; const typy = ['hatch', 'sedan', 'kombi', 'suv'], a = zrobAuto(typy[Math.floor(R() * 4)], KOLORY[Math.floor(R() * KOLORY.length)]), k = m.k + (m.typ === 'prostopadle' && R() < .5 ? Math.PI : 0); a.position.set(m.x, .001, m.z); a.rotation.y = -k; a.userData.refl.visible = false; scena.add(a); autaParking.push(a); dodajPrzeszkode({ x: m.x, z: m.z, k, w: a.userData.dl, d: a.userData.sz, park: 1 }); }); gra.miejsce = wolny >= 0 ? swiat.miejsca[wolny] : null;
}
function nastepnyCel() {
  if (gra.mod) return; const L = gra.lekcja; znacznik.visible = false; if (L.dowolna) return; if (gra.typ === 'luk') { const q = PLAC.tor.at(gra.luk ? 2.9 : PLAC.tor.L - 2.9); ustawZnacznik(q.x, q.z, q.k, 5.2, 3.3); return; }
  if (gra.typ === 'gorka') return; const c = gra.cele[gra.celNr]; gra.celPark = gra.typ === 'parking' || !!c && c.park !== undefined; if (c && c.park !== undefined) gra.miejsce = swiat.miejsca.find(m => m.zatoka === c.park && m.wolne);
  if (gra.celPark) { const m = gra.miejsce; gra.celP = { ...m, s: m.zw > 0 ? 0 : 0 }; const n = najblizszaDroga(m.x, m.z, undefined, 30); gra.celP.s = m.zw > 0 ? n.s : n.o.L - n.s; gra.celP.o = m.o; gra.celP.zw = m.zw; ustawZnacznik(m.x, m.z, m.k, m.dl - .5, m.szer - .1); }
  else { const { o, zw } = odcinekMiedzy(c[0], c[1]), q = punktDrogi(o, zw, c[2], o.u.pol - 1.2); gra.celP = { o, zw, s: c[2], x: q.x, z: q.z, k: q.k }; ustawZnacznik(q.x, q.z, q.k, 11, 2.5); }
  przeliczTrase();
}
function przeliczTrase() { if (!gra.celP) return; const P = ruch.graczPas || pasGracza(); if (!P) return; const t = gra.lekcja.przez ? trasaPrzez(P, gra.lekcja.przez, gra.celP) : trasaDo(P, gra.celP); gra.trasa = t.length ? t : [{ o: P.o, zw: P.zw }]; }

/* ---------- nawigacja: następny manewr ---------- */
const SLOWA = { prawo: 'skręć w prawo', lewo: 'skręć w lewo', prosto: 'jedź prosto', zawracanie: 'zawróć' };
function manewr() {
  const P = ruch.graczPas, T = gra.trasa; if (!P || !T.length) return null; const i = T.findIndex(q => q.o === P.o && q.zw === P.zw); if (i < 0) { if (gra.czas - (gra.przel || -9) > 1.2) { gra.przel = gra.czas; przeliczTrase(); } return null; }
  if (!i && T.length > 2 && T[T.length - 1].o === P.o && T[T.length - 1].zw === P.zw && P.s <= gra.celP.s + 9) { przeliczTrase(); return null; }
  if (i === T.length - 1) { const d = gra.celP.s - P.s; if (d < -11) { przeliczTrase(); return null; } return { typ: 'cel', d: Math.max(0, d) }; } const w = P.wezel, a = ramieOd(w, P.o), b = ramieOd(w, T[i + 1].o), typ = rodzajSkretu(a, b); let zjazd = 0; if (w.rodzaj === 'r') { const n = w.ramiona.length; zjazd = ((a.nr - b.nr) % n + n) % n || n; } return { typ, d: Math.max(0, P.d), zjazd, ulica: T[i + 1].o.u.nazwa, w };
}
function krokNawigacji() {
  const m = gra.man = manewr(); if (!m) return; const L = gra.lekcja, klucz = (m.w ? m.w.id : 'cel') + gra.celNr + (ruch.graczPas ? ruch.graczPas.o.id : ''); const prog = Math.max(70, Math.abs(gracz.v) * 7); if (m.d < prog && gra.podp.k !== klucz) { gra.podp.k = klucz; if (m.typ === 'cel') { if (!gra.celPark) dzwiek.powiedz('Zatrzymaj się przy prawej krawędzi, w zielonym polu.'); else dzwiek.powiedz('Zaparkuj w oznaczonym miejscu.'); } else dzwiek.powiedz(m.zjazd ? 'Na rondzie ' + ['', 'pierwszy', 'drugi', 'trzeci', 'czwarty'][m.zjazd] + ' zjazd.' : 'Na najbliższym skrzyżowaniu ' + SLOWA[m.typ] + '.'); }
}

/* ---------- zaliczanie celu ---------- */
function krokCelu(dt) {
  if (gra.mod) { gra.mod.krok(dt); return; }  if (gra.typ === 'gorka') { wzniesienie.krok(dt); return; } const g = gracz, L = gra.lekcja, c = Math.cos(g.k), s = Math.sin(g.k); if (L.dowolna) { krokCeluWolnego(); return; } const wPolu = (x, z, k, dl, sz, kat0) => { const C = Math.cos(k), S = Math.sin(k); for (const a of [-1, 1]) for (const b of [-1, 1]) { const px = g.x + c * a * g.dl / 2 - s * b * g.sz / 2 - x, pz = g.z + s * a * g.dl / 2 + c * b * g.sz / 2 - z; if (Math.abs(px * C + pz * S) > dl / 2 || Math.abs(-px * S + pz * C) > sz / 2) return false; } return true; };
  let ok = false; if (gra.typ === 'luk') { const q = PLAC.tor.at(gra.luk ? 2.9 : PLAC.tor.L - 2.9); ok = wPolu(q.x, q.z, q.k, 6.1, 3.7); } else if (gra.celPark) { const m = gra.miejsce; ok = wPolu(m.x, m.z, m.k, m.dl + .25, m.szer + .25); } else { const p = gra.celP; ok = wPolu(p.x, p.z, p.k, 12, 4.6) && Math.cos(g.k - p.k) > .8; }
  gra.wPolu = ok; gra.stoi = ok && Math.abs(g.v) < .12 ? gra.stoi + dt : 0; if (gra.stoi < .7) return; gra.stoi = 0;
  if (gra.typ === 'luk' && !gra.luk) { gra.luk = 1; dzwiek.dobrze(); ui.komunikat('Dobrze. Teraz wróć tyłem do pola startowego.', 'ok'); nastepnyCel(); return; }
  if (gra.typ === 'luk') { etapZaliczony(); return; } gra.celNr++; if (gra.celNr < gra.cele.length) { dzwiek.dobrze(); ui.komunikat('Punkt ' + gra.celNr + ' z ' + gra.cele.length + ' zaliczony. Jedź dalej.', 'ok'); nastepnyCel(); return; } zakoncz(true);
}
function zakoncz(dojechal, powod) {
  if (gra.stan === 'koniec') return; const L = gra.lekcja, l = sedzia.lista, kryt = l.some(e => e.kryt), prog = 60, dwa = l.some((e, i) => l.findIndex(q => q.kod === e.kod) !== i), zal = dojechal && (L.egzamin ? !kryt && !dwa : sedzia.pkt >= prog); kontrola.sprzataj(); gra.stan = 'koniec'; gra.wynik = { zal, pkt: sedzia.pkt, czas: gra.czas, dyst: gra.dyst, bledy: l, powod, prog }; gracz.kier = 0; dzwiek.wlacz(false); if (zal && !gra.cicho) { const k = L.nazwa, p = zapis.wyniki[k]; if (!p || p.pkt < sedzia.pkt) zapis.wyniki[k] = { pkt: sedzia.pkt, czas: Math.round(gra.czas) }; } zapisz(); ui.koniec(gra.wynik);
}
gra.poBledzie = e => { dzwiek.zle(); ui.blad(e); if (gra.lekcja.egzamin) { const dwa = sedzia.lista.filter(q => q.kod === e.kod).length > 1; if (e.kryt || dwa) setTimeout(() => { if (gra.stan === 'jazda' || gra.stan === 'kontrola') zakoncz(false, e.kryt ? 'Egzamin przerwany: ' + e.nazwa.toLowerCase() + '.' : 'Dwa razy ten sam błąd: ' + e.nazwa.toLowerCase() + '.'); }, 1600); else if (gra.typ === 'luk') setTimeout(() => { if (gra.stan === 'jazda' && gra.typ === 'luk') { gra.luk = 0; ustawNaPasie(); nastepnyCel(); ui.komunikat('Druga i ostatnia próba. Zacznij od początku.', 'zle', 5000); } }, 1500); } };
gra.wypadek = w => { if (gra.stan !== 'jazda' || gra.lekcja.egzamin && w.wina) return; if (gra.cicho) { if (w.typ === 'rower') ui.komunikat(losEl(['Uważaj na rowerzystę! Na szczęście wstaje.', 'Rowerzysta upadł, ale zaraz pojedzie dalej.']), 'zle'); if (w.typ === 'pieszy') ui.komunikat(losEl(['Uważaj, człowiek! Na szczęście wstaje.', 'Pieszy upadł, ale nic mu nie jest.', 'Oj. Zwolnij przy pieszych.']), 'zle'); return; } gra.stan = 'wypadek'; gra.awaria = w; gra.awT = w.typ === 'pieszy' ? 3.2 : 2.6; gracz.awar = true; };
/* po zderzeniu świat żyje jeszcze chwilę w zwolnionym tempie, a dopiero potem przyjeżdża patrol */
function krokWypadku(dt) { if (gra.awT <= 0) return; gra.awT -= dt; Object.assign(st, { gaz: 0, ham: gra.awT < 2.3 ? 1 : 0, skret: 0, recz: false, obejrz: 0, wstecz: false }); if (gracz.wsteczny && !gracz.manual) { st.gaz = st.ham; st.ham = 0; } gracz.krok(dt, st, false); if (Math.abs(gracz.v) < .3) { gracz.v = 0; if (!gracz.manual) gracz.wsteczny = false; } krokSwiata(dt); sedzia.kolT -= dt; sedzia.zderzenia(dt); efektyJazdy(gracz, dt, false); if (gra.awT <= 0) { dzwiek.wlacz(false); ui.policja(gra.awaria); } }
gra.poWypadku = () => { gracz.awar = false; ustawNaPasie(); gra.stan = 'jazda'; dzwiek.wlacz(true); ostT = performance.now(); };
gra.wylaczKierunek = () => { if (_wg) return; gracz.kier = 0; };
/* odstawia auto na najbliższy pas, z dala od innych pojazdów */
function ustawNaPasie() {
  if (gra.mod) { gra.mod.naPas(); return; }  if (gra.typ === 'luk') { const q = PLAC.tor.at(gra.luk ? PLAC.tor.L - 2.9 : 2.9); gracz.ustaw(q.x, q.z, q.k); return; } if (gra.typ === 'gorka') { wzniesienie.ustaw(); return; } const n = najblizszaDroga(gracz.x, gracz.z, gracz.k, 200); if (!n) return; const zw = n.o.u.jedno || Math.cos(kat(gracz.k - n.k)) >= 0 ? 1 : -1, a = ramieOd(wezelPoczatku(n.o, zw), n.o).S + 5, b = n.o.L - ramieOd(wezelKonca(n.o, zw), n.o).S - 8; let s = kl(zw > 0 ? n.s : n.o.L - n.s, a, b), q; for (let i = 0; i < 12; i++) { q = punktDrogi(n.o, zw, s, n.o.u.pas); if (![...ruch.goscie, ...ruch.auta].some(p => Math.hypot(p.x - q.x, p.z - q.z) < 9)) break; s = s - 9 < a ? b : s - 9; } for (const p of ruch.auta.slice()) if (Math.hypot(p.x - q.x, p.z - q.z) < 8) usun(p); gracz.ustaw(q.x, q.z, q.k); gracz.poslizg = 0; sedzia.prevD = null; sedzia.wSkrz = null; kamera.userData.nowa = true; przeliczTrase();
}

/* ---------- kamera ---------- */
const KAMERY = ['za', 'kabina', 'maska', 'gora'], NAZWY_KAMER = { za: 'Kamera za autem', kabina: 'Widok kierowcy', maska: 'Widok z maski', gora: 'Widok z góry' };
function ustawKamere(k) { gra.kamera = k; const w = k === 'kabina'; kabina.wejdz(w); gracz.G.userData.nadwozie.castShadow = !w; kamera.near = w ? .06 : .3; kamera.updateProjectionMatrix(); kamera.userData.nowa = true; }
/* oczy kierowcy: [x, y, z, pochylenie głowy, kąt widzenia]; na wąskim ekranie kamera odsuwa się, żeby było widać obie ręce */
function okoKierowcy() { const a = kamera.aspect; return a < .8 ? [-.50, 1.235, -.315, 1.75, 84] : a < 1.3 ? [-.36, 1.225, -.34, 1.65, 72] : [KAB.oko[0], KAB.oko[1], KAB.zk, 1.55, 65]; }
const _cel = new THREE.Vector3(), _poz = new THREE.Vector3(); let camK = 0;
function krokKamery(dt) {
  const g = gracz, c = Math.cos(g.k), s = Math.sin(g.k), n = kamera.userData.nowa; kamera.userData.nowa = false; const obr = st.obejrz || 0; kamera.up.set(0, 1, 0);
  if (gra.kamera === 'kabina') { const o = okoKierowcy(), x = o[0], y = o[1] + g.G.userData.wnetrze.position.y, z = o[2], k = g.k + obr * 1.9 + (obr ? 0 : (kabina.obrot || 0) / 4.6 * .22), pd = Math.tan(g.pochyl || 0); kamera.position.set(g.x + c * x - s * z, y + (g.wys || 0) + x * pd, g.z + s * x + c * z); kamera.lookAt(kamera.position.x + Math.cos(k) * 10, kamera.position.y - (obr ? .9 : o[3]) + pd * 10, kamera.position.z + Math.sin(k) * 10); }
  else if (gra.kamera === 'maska') { kamera.position.set(g.x + c * .7, 1.25 + (g.wys || 0), g.z + s * .7); const k = g.k + obr * 2.2; kamera.lookAt(g.x + c * .7 + Math.cos(k) * 10, .8, g.z + s * .7 + Math.sin(k) * 10); }
  else if (gra.kamera === 'gora') { const h = 30 + Math.abs(g.v) * .5; kamera.position.set(g.x + c * 5, h, g.z + s * 5); kamera.up.set(c, 0, s); kamera.lookAt(g.x + c * 5, 0, g.z + s * 5); }
  else { const kc = g.wsteczny && Math.abs(g.v) > .4 ? g.k : g.kv; camK = n ? g.k : kat(camK + kat(kc - camK) * Math.min(1, dt * 3.4)); const kk = camK + obr * 1.6 + (st.wstecz ? Math.PI : 0), d = 6.9 + Math.min(2.6, Math.abs(g.v) * .06), h = 3.05 + (g.wys || 0); _poz.set(g.x - Math.cos(kk) * d, h, g.z - Math.sin(kk) * d); let bl = 1; for (let t = .35; t <= 1; t += .13) { const px = lerp(g.x, _poz.x, t), pz = lerp(g.z, _poz.z, t); if (przeszkodyPrzy(px, pz).some(q => !q.r && !q.park && q.d > 1 && wypchnij(q, px, pz, .4))) { bl = Math.max(.3, t - .13); break; } } kamera.userData.bl = lerp(kamera.userData.bl || 1, bl, bl < (kamera.userData.bl || 1) ? .5 : .06); const b = kamera.userData.bl; kamera.position.set(lerp(g.x, _poz.x, b), h + (1 - b) * 1.4, lerp(g.z, _poz.z, b)); _cel.set(g.x + Math.cos(kk) * 5, 1.15 + (g.wys || 0) * 1.5, g.z + Math.sin(kk) * 5); kamera.lookAt(_cel); }
  { const V = Math.abs(g.v), kab = gra.kamera === 'kabina', cel = (kab ? okoKierowcy()[4] : kamera.userData.fov || 58) + (kab ? 7 : 17) * Math.pow(kl(V / 50, 0, 1), 1.25); if (n) kamera.fov = cel; if (Math.abs(kamera.fov - cel) > .02) { kamera.fov += (cel - kamera.fov) * Math.min(1, dt * 4 + (n ? 1 : 0)); kamera.updateProjectionMatrix(); } if (V > 28 && !ui.spokojnie) { const a = (V - 28) * .0009; kamera.position.y += (Math.random() - .5) * a; kamera.position.x += (Math.random() - .5) * a; } }
  if (gra.wstrzas > .01) { kamera.position.y += (Math.random() - .5) * gra.wstrzas * .3; kamera.position.x += (Math.random() - .5) * gra.wstrzas * .3; gra.wstrzas *= Math.exp(-dt * 6); }
}
/* lusterko wsteczne: osobny, mały obraz odświeżany co kilka klatek */
let kamL = null, lusN = 0;
function lusterko() { if (gra.kamera !== 'kabina' || ++lusN % 3) return; if (!kamL) kamL = new THREE.PerspectiveCamera(22, 384 / 112, .3, 260); const g = gracz, U = g.G.userData, k = g.k + Math.PI; kamL.position.set(g.x + Math.cos(g.k) * -2.1, 1.25, g.z + Math.sin(g.k) * -2.1); kamL.lookAt(kamL.position.x + Math.cos(k) * 10, 1.05, kamL.position.z + Math.sin(k) * 10); U.wnetrze.visible = false; const s = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false; render.setRenderTarget(U.lustroRT); render.render(scena, kamL); render.setRenderTarget(null); render.shadowMap.autoUpdate = s; U.wnetrze.visible = true; }

/* ---------- sterowanie ---------- */
const PRZYPIS = { ArrowUp: 'gaz', KeyW: 'gaz', ArrowDown: 'ham', KeyS: 'ham', ArrowLeft: 'lewo', KeyA: 'lewo', ArrowRight: 'prawo', KeyD: 'prawo', Space: 'recz', KeyH: 'klakson', KeyZ: 'okoL', KeyX: 'okoP', KeyV: 'tyl' };
const dotyk = { gaz: 0, ham: 0, skret: 0 };
/* klawisz działa jak dłoń na kierownicy: skręt narasta i puszcza łagodnie */
let klawSkr = 0;
function czytajSterowanie() {
  let p = null; try { p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.axes.length > 1); } catch (e) { p = null; } const b = i => (p && p.buttons[i] ? p.buttons[i].value : 0), os = p && Math.abs(p.axes[0]) > .08 ? p.axes[0] : 0;
  st.gaz = Math.max(klaw.gaz ? 1 : 0, dotyk.gaz, b(7)); st.ham = Math.max(klaw.ham ? 1 : 0, dotyk.ham, b(6)); const kl0 = (klaw.prawo ? 1 : 0) - (klaw.lewo ? 1 : 0); st.analog = !kl0 && (!!os || !!dotyk.skret); klawSkr += kl(kl0 - klawSkr, -KROK * (kl0 ? 3.4 : 4.6), KROK * (kl0 ? 3.4 : 4.6)); { const u = Math.abs(klawSkr); st.skret = !kl0 && (os || dotyk.skret) || Math.sign(klawSkr) * lerp(u, u * u * (3 - 2 * u), .75); } st.recz = !!klaw.recz || !!dotyk.recz; gracz.klakson = !!klaw.klakson || !!dotyk.klakson; st.obejrz = klaw.okoL ? -1 : klaw.okoP ? 1 : 0; st.wstecz = !!klaw.tyl;
}
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = PRZYPIS[e.code]; if (jedzie()) { if (k) { klaw[k] = true; e.preventDefault(); return; } if (e.repeat) return; const c = /^(?:Digit|Numpad)([0-6])$/.exec(e.code); if (c || e.code === 'KeyB') { e.preventDefault(); zmienBieg(c ? +c[1] : -1); } else if (e.code === 'KeyQ') kierunkowskaz(-1); else if (e.code === 'KeyE') kierunkowskaz(1); else if (e.code === 'KeyC') zmienKamere(); else if (e.code === 'KeyR') naDroge(); else if (e.code === 'KeyM') { zapis.ust.dzwiek = !zapis.ust.dzwiek; zapisz(); dzwiek.wlacz(true); ui.komunikat(zapis.ust.dzwiek ? 'Dźwięk włączony' : 'Dźwięk wyłączony'); } else if (e.code === 'Escape' || e.code === 'KeyP') pauza(); } else if (gra.stan === 'pauza' && (e.code === 'Escape' || e.code === 'KeyP')) wznow(); });
addEventListener('keyup', e => { const k = PRZYPIS[e.code]; if (k) klaw[k] = false; }); addEventListener('blur', () => { for (const k in klaw) klaw[k] = false; if (jedzie() && !gra.test && !(gra.stan === 'wyscig' && wyscig.online)) pauza(); });
/* zmiana biegu z klawiatury albo dźwigni na ekranie */
const jedzie = () => gra.stan === 'jazda' || gra.stan === 'wyscig'; function naDroge() { if (gra.stan === 'wyscig') wyscig.naTor(); else ustawNaPasie(); }
function zmienBieg(b) { if (!jedzie()) return; if (!gracz.manual) { ui.komunikat(gra.stan === 'wyscig' ? 'Jedziesz automatem. Skrzynię manualną wybierzesz w garażu.' : 'Jedziesz automatem. Skrzynię manualną wybierzesz w menu, przed jazdą.'); return; } const p = gracz.wrzuc(b); if (p) ui.komunikat(p, 'zle', 2400); }
/* podpowiedzi, gdy auto nie jedzie, bo nie ma biegu albo zgasł silnik */
function pilnujSkrzyni(dt) { const g = gracz; if (!g.manual) return; const zle = g.zgasl ? 'zgasl' : !g.nowy && g.gaz > .3 && Math.abs(g.v) < 1 ? 'luz' : ''; gra.luzT = zle ? gra.luzT + dt : 0; if (zle && (gra.luzT > .5 && gra.luzN !== zle)) { gra.luzN = zle; if (!rada.jest()) ui.komunikat(zle === 'zgasl' ? 'Silnik zgasł. Ruszaj z jedynki: naciśnij 1.' : 'Skrzynia jest na luzie. Naciśnij 1, żeby ruszyć.', 'zle', 3600); } if (!zle) gra.luzN = ''; }
function kierunkowskaz(k) { if (gra.stan === 'wyscig') return; gracz.kier = gracz.kier === k ? 0 : k; } function zmienKamere() { ustawKamere(KAMERY[(KAMERY.indexOf(gra.kamera) + 1) % KAMERY.length]); ui.komunikat(NAZWY_KAMER[gra.kamera]); }
function pauza() { if (gra.stan === 'wyscig') { if (wyscig.menu) wyscig.dalej(); else wyscig.pauza(); return; } if (gra.stan !== 'jazda') return; gra.stan = 'pauza'; dzwiek.wlacz(false); ui.pauza(); } function wznow() { if (duzaMapa.otw) { duzaMapa.zamknij(); return; } if (gra.stan !== 'pauza') return; if (gra.wroc === 'wyscig') { wyscig.dalej(); return; } gra.stan = 'jazda'; ostT = performance.now(); ui.wznow(); dzwiek.wlacz(true); }
function doMenu() { kontrola.sprzataj(); if (gra.mod && gra.mod.schowaj) gra.mod.schowaj(); gra.mod = null; gra.stan = 'menu'; gra.typ = ''; dzwiek.wlacz(false); if (window.speechSynthesis) speechSynthesis.cancel(); zatrzymajRuch(); tloMenu(); ui.menu(); }

/* ---------- tło menu: miasto widziane z przelotu ---------- */
const UJECIA = [['B', 'C', 40, 'C'], ['N', 'L', 130, 'L'], ['H', 'J', 40, 'J'], ['C', 'D', 30, 'D'], ['R', 'P', 40, 'P']]; let menuPrzes = false; let ujT = 0, ujN = 0;
function tloMenu() { const u = UJECIA[ujN], { o, zw } = odcinekMiedzy(u[0], u[1]), q = punktDrogi(o, zw, u[2] + 30, 0); gracz.duch = true; gra.duch = true; gracz.x = q.x; gracz.z = q.z; gracz.v = 0; gracz.G.visible = false; strzalki.visible = znacznik.visible = false; ruch.graczTrasa = null; sedzia.zerowanie(); uruchomRuch(18, 26, { rowery: 4 }); if (kamera.near !== .3) { kamera.near = .3; kamera.updateProjectionMatrix(); } }
function kameraMenu(dt) { ujT += dt; if (ujT > 17) { ujT = 0; ujN = (ujN + 1) % UJECIA.length; tloMenu(); } const u = UJECIA[ujN], { o, zw } = odcinekMiedzy(u[0], u[1]), r = ui.spokojnie ? 0 : ujT * 1.5, q = punktDrogi(o, zw, u[2] + r, 1.4), c = punktDrogi(o, zw, Math.min(o.L, u[2] + r + 34), 0); kamera.up.set(0, 1, 0); kamera.position.set(q.x, 5.2 + r * .04, q.z); kamera.lookAt(c.x, 2.2, c.z); const W = innerWidth, H = innerHeight, m = W > 760 ? 600 : 0; if (m) { kamera.setViewOffset(W, H, -m / 2, 0, W, H); menuPrzes = true; } }

/* ---------- pętla ---------- */
let ostT = 0, zalegle = 0, klatki = 0, czasFps = 0, skala = 1; const KROK = 1 / 60;
/* gdy zasady są wyłączone, kto przekroczy limit o ponad 12 km/h, jedzie sportowym autem; na egzaminie i na placu nie */
const TRYB_OD = 12; let trybT = 0, trybLim = 50;
function pilnujTrybu(dt) {
  const g = gracz, P = ruch.graczPas; if (naPlacu() || gra.typ === 'zawracanie' || gra.stan !== 'jazda') { trybT = 0; return; } if (!gra.cicho) { trybT = 0; if (gracz.sport) { gracz.tryb(false); dymTrybu(gracz); } const L = gra.lekcja; gra.sportT = P && !gra.mod && !L.egzamin && !L.szalona && Math.abs(g.v) * 3.6 > P.o.u.limit + 25 ? (gra.sportT || 0) + dt : 0; if (gra.sportT > 1.2 && !gra.sportP) { gra.sportP = true; ui.komunikat(['Chcesz sportowe auto?', 'Wyłącz „Przestrzegaj zasady” w pauzie albo w ustawieniach.'], '', 5000); } return; } if (P) trybLim = P.o.u.limit; if (gra.mod) trybLim = 120; const nad = Math.abs(g.v) * 3.6 - trybLim;
  trybT = (g.sport ? nad < 2 : nad > TRYB_OD && !g.wsteczny) ? trybT + dt : 0; if (trybT < (g.sport ? 1.6 : .3)) return; trybT = 0; g.tryb(!g.sport); dymTrybu(g); if (g.sport) { dzwiek.sport(); ui.komunikat('Tryb sportowy!', 'ok', 3200); } else ui.komunikat('Zwykła jazda. Znów masz elkę.', '', 2200);
}
/* lekcja z własnym światem sama prowadzi ruch */
const krokSwiata = dt => (gra.mod && gra.mod.ruchy ? gra.mod.ruchy(dt) : krokRuchu(dt));
function krokGry(dt) {
  const M = gra.mod, wl = M && M.swiat;  if (gra.pilot) gra.pilot(); else czytajSterowanie(); gra.czas += dt; const P = ruch.graczPas, poza = wl ? M.poza(gracz) : !naPlacu() && !_wg && P && P.odl > P.o.u.pol + .4 && !swiat.miejsca.some(m => Math.hypot(m.x - gracz.x, m.z - gracz.z) < 6); gracz.krok(dt, st, poza); gra.dyst += Math.abs(gracz.v) * dt; efektyJazdy(gracz, dt, poza); szalony.krok(dt); pilnujTrybu(dt); pilnujSkrzyni(dt); if (naPlacu()) poPlacu(gracz); else gracz.wys = !wl && poza && P.o.u.chodnik ? .13 : 0; krokSwiata(dt); if (!wl && !ruch.graczPas && !_wg && !naPlacu()) { const n = najblizszaDroga(gracz.x, gracz.z, undefined, 60); if (!n || n.odl > 45) { ui.komunikat('Wracamy na drogę.'); ustawNaPasie(); } }
  sedzia.krok(dt); if (!M) krokNawigacji(); krokCelu(dt); for (const z of ruch.zdarzenia.splice(0)) if (z.typ === 'dzwonek' && Math.hypot(z.x - gracz.x, z.z - gracz.z) < 60) dzwiek.dzwonek();
}
function klatka(t) {
  requestAnimationFrame(klatka); let dt = Math.min(.1, (t - ostT) / 1000 || 0); ostT = t; if (gra.test) return; if (Math.abs(dt - KROK) < .004) dt = KROK; obraz(dt);
  /* automatyczna jakość: gdy brakuje płynności, zmniejszamy rozdzielczość, a potem cienie */
  if (jedzie() || gra.stan === 'menu') { klatki++; czasFps += dt; if (czasFps > 2.5) { const f = klatki / czasFps; klatki = 0; czasFps = 0; ui.fps = f; if (zapis.ust.jakosc === 'auto') { if (f < 34 && skala > .5) ustawSkale(skala - .15); else if (f > 57 && skala < 1) ustawSkale(Math.min(1, skala + .1)); } } }
}
function ustawSkale(s) { skala = s; const j = zapis.ust.jakosc, b = Math.min(devicePixelRatio || 1, j === 'niska' ? .8 : 1.75); render.setPixelRatio(b * (j === 'auto' ? s : 1)); const c = j === 'niska' || (j === 'auto' && s < .6) ? 1024 : 2048; if (slonce.shadow.mapSize.x !== c) { slonce.shadow.mapSize.set(c, c); if (slonce.shadow.map) { slonce.shadow.map.dispose(); slonce.shadow.map = null; } } dopasujObraz(); }
/* Fizyka liczy 60 kroków na sekundę, a ekran odświeża się po swojemu. Między krokami auto i kamera
   są rysowane w położeniu pośrednim, więc obraz nie szarpie. */
const POZA_AUTA = ['x', 'z', 'k', 'kv', 'skret'], pozaP = {};
function zapamietajPoze() { for (const q of POZA_AUTA) pozaP[q] = gracz[q]; pozaP.jest = true; }
function pozaPosrednia() { if (gra.stan !== 'jazda' || !pozaP.jest || Math.hypot(pozaP.x - gracz.x, pozaP.z - gracz.z) > 2.5) { pozaP.jest = false; return null; } const a = kl(zalegle / KROK, 0, 1), o = {}; for (const q of POZA_AUTA) { const v = o[q] = gracz[q]; gracz[q] = q === 'k' || q === 'kv' ? kat(pozaP[q] + kat(v - pozaP[q]) * a) : pozaP[q] + (v - pozaP[q]) * a; } return o; }
function obraz(dt) {
  razem.klatka(dt); if (gra.stan === 'nauka') return; const wys = gra.stan === 'wyscig', gar = gra.stan === 'garaz'; if (wys) { zalegle = Math.min(.1, zalegle + dt); while (zalegle >= KROK) { wyscig.krok(KROK); zalegle -= KROK; if (gra.stan !== 'wyscig') break; } } if (gra.stan === 'jazda') { zalegle = Math.min(.1, zalegle + dt); while (zalegle >= KROK) { zapamietajPoze(); krokGry(KROK); zalegle -= KROK; if (gra.stan !== 'jazda') break; } } else if (gra.stan === 'wypadek') { zalegle = Math.min(.1, zalegle + dt * .62); while (zalegle >= KROK && gra.awT > 0) { krokWypadku(KROK); zalegle -= KROK; } } else if (gra.stan === 'menu') krokRuchu(Math.min(dt, .05)); if (gra.stan === 'menu') kameraMenu(dt); else if (gar) wyscig.kameraGarazu(dt); else if (gra.stan === 'kontrola') kontrola.krok(dt); else { if (menuPrzes) { kamera.clearViewOffset(); menuPrzes = false; } const poz = pozaPosrednia(); gracz.pokaz(jedzie() || gra.stan === 'wypadek' && gra.awT > 0 ? dt : 0); krokKamery(dt); if (poz) Object.assign(gracz, poz); rysujStrzalki(); }
  krokCzastek(gra.stan === 'pauza' ? 0 : gra.stan === 'wypadek' ? dt * .62 : dt); if (swiat.miasto.visible) krokTrawy(dt, gra.stan === 'menu' ? kamera.position.x : gracz.x, gra.stan === 'menu' ? kamera.position.z : gracz.z, kamera.userData.trawa !== gra.stan + gra.nr); kamera.userData.trawa = gra.stan + gra.nr;
  if (znacznik.visible) znacznik.userData.f.children[0].material.opacity = .13 + .06 * Math.sin(performance.now() / 350); aktualizujPogode(gra.stan === 'pauza' ? 0 : dt, gra.stan === 'menu' ? kamera.position.x : gracz.x, gra.stan === 'menu' ? kamera.position.z : gracz.z); if (jedzie() || gra.stan === 'wypadek' && gra.awT > 0) { lusterko(); dzwiek.krok(gracz); if (gra.stan === 'wyscig') racingUI.hud(); else ui.hud(); } render.render(scena, kamera);
}
async function uruchom() {
  try { inicjujScene(); } catch (e) { ui.brakGrafiki(); return; } const G = swiat.miasto = new THREE.Group(); scena.add(G); const ch = () => new Promise(r => setTimeout(r, 15)); try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load("700 40px 'Barlow Semi Condensed'"), document.fonts.load("400 20px 'Barlow'")]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* zostają czcionki systemowe */ }
  for (let i = 0; i < ETAPY_BUDOWY.length; i++) { ui.ladowanie(ETAPY_BUDOWY[i][0], (i + 1) / (ETAPY_BUDOWY.length + 1)); await ch(); ETAPY_BUDOWY[i][1](G); } G.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } }); await wczytajAtlas(); przygotujMatPojazdow(); przygotujLudzi(); przygotujTrase(); gracz = new AutoGracza(); gracz.wys = 0; scena.add(gracz.G); ustawPogode(zapis.ust.pogoda, zapis.ust.noc); sedzia.zerowanie(); parkingowe({}); ustawSkale(1); tloMenu(); ui.gotowe(); requestAnimationFrame(klatka); window.gotowe = true;
}
