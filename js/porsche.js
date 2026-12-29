/* ============================================================
   PORSCHE MODE — administrator jeździ srebrnym Porsche: to ten sam
   dokładny model co w ruchu, tylko z wnętrzem, herbem na kierownicy
   i najlepszymi osiągami ze wszystkich aut na ulicach.
   ============================================================ */
'use strict';
/* szybsze od sportowego auta, mocniej trzyma się drogi i lepiej radzi sobie na trawie, bo ma napęd na cztery koła */
OSIAGI.porsche = { moc: 520, gran: 13.5, mu: 1.5, prz: .7, ciag: .42, opor: .00072, zm: 1.45, trawa: .35 };
const TRYBY_AUT = ['czolg', 'heli', 'porsche'];
/* naraz działa jeden z trybów: włączenie jednego wyłącza pozostałe */
function tylkoTryb(k) { for (const q of TRYBY_AUT) if (q !== k) zapis.ust[q] = false; }
const prywatne = {
  Y: .2,
  moze() { const L = gra.lekcja; return !!(zapis.ust.porsche && admin.jest() || kolekcja.porsche()) && !heli.moze() && !pancer.moze() && !L.egzamin && !L.szalona && !naPlacu() && !['gorka', 'kontrola', 'parking', 'zawracanie', 'garaz'].includes(gra.typ); },
  model() {
    if (this.G) return this.G; const G = this.G = zrobAuto('porsche', SUV_KOLOR), U = G.userData, A = gracz.zwykle.userData; for (const k of ['kierownica', 'lewarek', 'wnetrze', 'lustroRT']) U[k] = A[k];
    /* własna kopia siatki: z kabiny część blachy znika i nie może zniknąć innym Porsche na ulicy */
    const c = U.nadwozie; c.geometry = c.geometry.clone(); c.geometry.userData = {}; G.visible = false; scena.add(G); return G;
  },
  /* herb zamiast znaku nauki jazdy na środku kierownicy */
  herb(tak) {
    const ki = gracz.zwykle.userData.kierownica; if (!this.H) { if (!tak) return; const m = new THREE.MeshStandardMaterial({ map: suv.znaczki()[1].map, transparent: true, alphaTest: .3, roughness: .4 }), g = new THREE.PlaneGeometry(.0225, .0285), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, .81 + u.getX(i) * .14); const T = new THREE.Mesh(new THREE.CircleGeometry(.0182, 32), new THREE.MeshStandardMaterial({ color: kolLin(0x1a1c1f), roughness: .5 })), z = new THREE.Mesh(g, m); this.H = new THREE.Group(); T.position.z = .0079; z.position.z = .0083; this.H.add(T, z); this.H.position.y = .002; ki.add(this.H); }
    this.H.visible = tak; const M = kabina.M; M.miekki.color.setRGB(...(tak ? [.93, .80, .70] : [1, 1, 1])); M.skora.color.setRGB(...(tak ? [1.05, .84, .72] : [1, 1, 1]));
  },
  przesiadka(tak) {
    const g = gracz; if (!!g.porsche === tak) return; if (tak) { if (g.sport) g.tryb(false); g.porsche = true; g.zamien(this.model(), OSIAGI.porsche); } else { const u = this.G.userData.nadwozie.geometry.userData; if (u.ixK) this.G.userData.nadwozie.geometry.setIndex(u.ix0); g.porsche = false; g.zamien(g.zwykle, OSIAGI.zwykle); } this.herb(tak);
  },
  /* na starcie jazdy i po przestawieniu dźwigni w pauzie */
  ustaw(start) {
    const m = this.moze(), byl = !!gracz.porsche; this.przesiadka(m); if (byl === m) return; if (!start) { if (!gracz.czolg && !gracz.heli) gracz.manual = zapis.ust.skrzynia === 'man'; gracz.wsteczny = false; gracz.bieg = gracz.nowy = 1; gracz.G.visible = true; dymTrybu(gracz); ustawKamere(gra.kamera); if (m) { dzwiek.sport(); ui.komunikat(['Porsche mode', 'Uwaga, jest naprawdę szybkie.'], 'ok', 4000); } }
  },
  karta() { if (!admin.jest()) return ''; const w = !!zapis.ust.porsche; return `<div class="czolg-w porsche-w ${w ? 'wl' : ''}"><button type="button" data-a="porsche" aria-pressed="${w}"><b>Porsche mode</b><span>${w ? 'Włączony. Jeździsz srebrnym Porsche.' : 'Przesuń dźwignię, a wsiądziesz do srebrnego Porsche.'}</span><i aria-hidden="true"><em></em></i></button>${w ? '<p>Najszybsze auto na ulicach: ponad 300 km/h, mocne hamulce i napęd na cztery koła. Działa w jeździe dowolnej, w lekcjach w mieście, na znanych ulicach i w Łodzi, z każdą skrzynią biegów. Inni gracze w multiplayerze też widzą Porsche. Na egzaminie i na placu wraca elka.</p><button type="button" class="przyc ziel" data-a="dowolna">Jedź</button>' : ''}</div>`; },
  przelacz() { const u = zapis.ust; u.porsche = !u.porsche; if (u.porsche) tylkoTryb('porsche'); zapisz(); const t = ui.$('tresc'), s = t.scrollTop; ui.karta('ust'); t.scrollTop = s; const b = t.querySelector('[data-a=porsche]'); if (b) b.focus({ preventScroll: true }); if (u.porsche) dzwiek.start(); dzwiek.bieg(); }
};
AKCJE.porsche = () => prywatne.przelacz();
