/* ============================================================
   TRAWA W ŁODZI: źdźbła, kwiaty i leśne runo wokół auta.
   Każdy kawałek miasta ma małą mapkę tego, co gdzie rośnie:
   trawnik, łąka, boisko, pole albo las. Na jezdniach, chodnikach,
   podwórkach, torach i w wodzie nie rośnie nic.
   ============================================================ */
'use strict';
const LTR = { N: 500, c: null, kol: null }; /* jeden piksel mapki to pół metra */
function LSmaskaTrawy(C) {
  const N = LTR.N, q = N / LK; if (!LTR.c) { const k = document.createElement('canvas'); k.width = k.height = N; LTR.c = k.getContext('2d', { willReadFrequently: true }); }
  const g = LTR.c, d = C.d; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineJoin = 'round';
  const sc = p => { g.beginPath(); for (const o of p) { o.forEach(([x, z], i) => (i ? g.lineTo((x - C.X) * q, (z - C.Z) * q) : g.moveTo((x - C.X) * q, (z - C.Z) * q))); g.closePath(); } }, pola = (l, kol, brzeg) => { for (const p of l || []) { sc(p); g.fillStyle = typeof kol === 'function' ? kol(p) : kol; g.fill('evenodd'); if (brzeg) { g.strokeStyle = g.fillStyle; g.lineWidth = brzeg * 2 * q; g.stroke(); } } }, kod = n => `rgb(0,0,${n * 20})`;
  pola(LSpola(d.f, C.X, C.Z), p => kod(5 + L_KOL.pola.indexOf(LSkolPola(p)))); pola(LSpola(d.m, C.X, C.Z), kod(3)); pola(LSpola(d.t, C.X, C.Z), kod(4)); pola(C.lasy, 'rgb(0,255,0)');
  const X = 'rgb(255,0,0)'; pola(LSpola(d.b, C.X, C.Z), X); pola(LSpola(d.i, C.X, C.Z), X); pola(C.jezd, X, .6); pola(C.serw, X, .45); pola(C.chod, X, .4); pola(C.row, X, .4); pola(C.kos, X, .2); pola(C.polne, X, .1); pola(C.podj, X, .3); pola(C.woda, X, .7);
  g.strokeStyle = X; g.lineWidth = 4.4 * q; for (const t of C.tory || []) { g.beginPath(); t.p.forEach(([x, z], i) => (i ? g.lineTo((x - C.X) * q, (z - C.Z) * q) : g.moveTo((x - C.X) * q, (z - C.Z) * q))); g.stroke(); }
  const D = g.getImageData(0, 0, N, N).data, M = C.maska = new Uint8Array(N * N); for (let i = 0, j = 0; i < M.length; i++, j += 4) M[i] = D[j] > 70 ? 1 : D[j + 1] > 128 ? 2 : Math.round(D[j + 2] / 20); C.gesto = (C.domy ? C.domy.size : 0) > 9;
}
const LSkoloryTrawy = () => { if (!LTR.kol) LTR.kol = [...[L_KOL.trawa, L_KOL.trawa, L_KOL.las, L_KOL.laka, L_KOL.boisko, ...L_KOL.pola].map(h => [...rgb(h)]), [.4, .33, .024]]; };
/* co rośnie w tym miejscu: null = nic, undefined = ten kawałek miasta dopiero się wczytuje */
function LStrawa(x, z) {
  const C = lodz.komorka(x, z); if (!C || !C.gotowa || !C.maska) return undefined; const q = LTR.N / LK, k = C.maska[Math.min(LTR.N - 1, Math.floor((z - C.Z) * q)) * LTR.N + Math.min(LTR.N - 1, Math.floor((x - C.X) * q))]; if (k === 1 || C.zaj(x, z, .4) || LRpusto(x, z, 'drzewo') || LRpusto(x, z, 'mebel')) return null; if (C.tunel && LSnaRampie(x, z, .8, -99, 99)) return null;
  LSkoloryTrawy(); const K = LTR.kol; if (k > 4 && pogoda.rodzaj !== 'snieg' && LSuprawa(x, z)) return null; /* tu stoją uprawy */ if (LRpusto(x, z, 'zima')) return { y: LG, kol: K[K.length - 1], las: 0, h: .8, kw: 0 };
  const sn = pogoda.rodzaj === 'snieg'; if (sn && (k === 4 || k === 0 && (C.gesto || rozsyp(Math.floor(x * 2), Math.floor(z * 2), 9) < .6))) return null; /* równo skoszony trawnik ginie pod śniegiem */
  return { y: LG, kol: K[k] || K[0], las: k === 2 ? 1 : 0, h: sn ? 1.35 : k === 0 ? (C.gesto ? .46 : .74) : k === 4 ? .3 : k === 2 ? .8 : k === 3 ? 1.1 : 1, kw: k === 0 ? (C.gesto ? .05 : .2) : k === 3 ? .34 : k > 4 ? .06 : 0 };
}
