/* ============================================================
   DZIENNIK WEJŚĆ I PANEL ADMINISTRATORA (funkcja Vercela)
   Gra zgłasza wejście, potem raz na minutę „nadal tu jestem”, a na końcu
   wyjście. Każdy dzień ma własny klucz, który baza sama kasuje po 30 dniach.
   Adres IP zapisuje się tylko przy graczu bez własnej rejestracji.
   Panel oddaje te dane wyłącznie po zalogowaniu; hasło sprawdza serwer.
   ============================================================ */
'use strict';
const { randomBytes, createHmac, createHash, pbkdf2Sync, timingSafeEqual } = require('crypto');
const { baza, obsluga, Blad, mapa, dostep, miesiac, ID, PRE, MIASTO, LIMIT_GRY, ZYJE } = require('./wyscig.js');
const DOBA = 86400000, DNI = 30, NA_DOBE = 3000, TERAZ_MS = 150000, SESJA = 7 * DOBA, PROB = 8, PROBY_MS = 900000;
/* w kodzie jest tylko skrót hasła. Własne hasło ustawia się w Vercelu zmienną AUTOSZKOLA_ADMIN_HASLO, a login zmienną AUTOSZKOLA_ADMIN_LOGIN */
const SOL = '080adce6dadecfaa9433d666', SKROT = '4a1c124103170c98d93d26f16ad991866b0c7ac59d6ed4c8b87adc57e130ed37', RUND = 210000;
const skrot = (l, h) => pbkdf2Sync(String(l).trim().toLowerCase() + '\n' + h, SOL, RUND, 32, 'sha256');
let wlasny = null; const wzor = () => { const h = process.env.AUTOSZKOLA_ADMIN_HASLO; if (!h) return Buffer.from(SKROT, 'hex'); const k = (process.env.AUTOSZKOLA_ADMIN_LOGIN || 'admin') + '\n' + h; if (!wlasny || wlasny.k !== k) wlasny = { k, s: skrot(process.env.AUTOSZKOLA_ADMIN_LOGIN || 'admin', h) }; return wlasny.s; };
const rowne = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && timingSafeEqual(a, b); }, podpis = t => createHmac('sha256', dostep().token).update(PRE + t).digest('hex').slice(0, 40);
/* sesja administratora: termin ważności i podpis; po zmianie hasła stare sesje przestają działać */
const sesja = doKiedy => doKiedy + '.' + podpis('admin|' + doKiedy + '|' + createHash('sha256').update(wzor()).digest('hex'));
const czyAdmin = t => { t = String(t || ''); const k = +t.split('.')[0]; return k > Date.now() && rowne(t, sesja(k)); };
const pilnuj = d => { if (!czyAdmin(d.token)) throw new Blad('zaloguj', 401); };

/* Vercel sam wpisuje te nagłówki, więc gracz nie może podać cudzego adresu */
const adres = q => { const h = (q && q.headers) || {}, t = String(h['x-real-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim(); return /^[0-9a-f.:]{3,45}$/i.test(t) ? t : 'nieznany'; };
const kraj = q => { const t = String(((q && q.headers) || {})['x-vercel-ip-country'] || ''); return /^[A-Z]{2}$/.test(t) ? t : ''; };
const napis = (v, n) => [...String(v === null || v === undefined ? '' : v).normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('');
const dzien = t => new Date(t).toISOString().slice(0, 10), klucz = d => PRE + 'wejscia:' + d, licz = n => ['HINCRBY', MIASTO, miesiac(Date.now()), n];
/* ostatni znak życia: czas, własna rejestracja albo adres, co robi, czy ma multiplayer, czy wyszedł */
const slad = (d, q, koniec) => { const r = napis(d.rej, 10).toUpperCase(); return JSON.stringify({ w: Date.now(), r, ...(r ? {} : { ip: adres(q) }), m: napis(d.co, 40), ...(d.razem ? { o: 1 } : {}), ...(koniec ? { k: 1 } : {}) }); };
const wpis = d => { const k = String(d.dzien || ''); if (!/^\d{4}-\d\d-\d\d$/.test(k) || !ID.test(d.id) || !rowne(d.token || '', podpis('wejscie|' + k + '|' + d.id))) throw new Blad('dane', 401); return klucz(k); };

const CZYNNOSCI = {
  wejscie: async (d, q) => {
    const t = Date.now(), dz = dzien(t), k = klucz(dz), id = randomBytes(8).toString('hex'), kr = kraj(q), [ile, , , n] = await baza(['HINCRBY', k, 'n', 1], ['HSET', k, id, JSON.stringify({ t, u: napis(d.urz, 40), ...(kr ? { c: kr } : {}) }), 'w:' + id, slad(d, q)], ['PEXPIRE', k, DNI * DOBA], licz(4));
    if (ile > NA_DOBE || n >= LIMIT_GRY) { await baza(['HDEL', k, id, 'w:' + id]); throw new Blad('limit', 503); } return { id, dzien: dz, token: podpis('wejscie|' + dz + '|' + id) };
  },
  jestem: async (d, q) => { const k = wpis(d); if (Date.now() - Date.parse(d.dzien) > 3 * DOBA) throw new Blad('dane', 401); const [, n] = await baza(['HSET', k, 'w:' + d.id, slad(d, q)], licz(2)); if (n >= LIMIT_GRY) throw new Blad('limit', 503); return {}; },
  koniec: async (d, q) => { await baza(['HSET', wpis(d), 'w:' + d.id, slad(d, q, true)], licz(2)); return {}; },
  /* po ośmiu nieudanych próbach z jednego adresu logowanie zamyka się na kwadrans */
  zaloguj: async (d, q) => {
    const k = PRE + 'proby:' + podpis('ip|' + adres(q)).slice(0, 20), [n] = await baza(['HINCRBY', k, 'n', 1], ['PEXPIRE', k, PROBY_MS], licz(3)); if (n > PROB) throw new Blad('za-duzo', 429);
    if (typeof d.haslo !== 'string' || d.haslo.length > 200 || !timingSafeEqual(skrot(napis(d.login, 60), d.haslo.trim()), wzor())) throw new Blad('haslo', 401); await baza(['HDEL', k, 'n']); return { token: sesja(Date.now() + SESJA) };
  },
  panel: async d => {
    pilnuj(d); const teraz = Date.now(), dni = Math.min(DNI, Math.max(1, Math.round(+d.dni) || 7)), K = Array.from({ length: dni }, (_, i) => klucz(dzien(teraz - i * DOBA))), [m, ...h] = await baza(['HGETALL', MIASTO], ...K.map(k => ['HGETALL', k]), licz(dni + 2)), M = mapa(m), wejscia = [];
    for (const x of h.slice(0, dni)) { const D = mapa(x); for (const f in D) if (ID.test(f)) { const a = JSON.parse(D[f]), w = D['w:' + f] ? JSON.parse(D['w:' + f]) : { w: a.t }; wejscia.push({ id: f, od: a.t, do: w.w, rej: w.r || '', ip: w.ip || '', co: w.m || '', urz: a.u || '', kraj: a.c || '', razem: !!w.o, jest: !w.k && w.w > teraz - TERAZ_MS }); } }
    const gracze = Object.keys(M).filter(f => ID.test(f)).map(f => ({ id: f, ...JSON.parse(M[f]) })).filter(q => q.w > teraz - ZYJE).map(q => ({ id: q.id, rej: q.r, poz: q.p })); return { wejscia: wejscia.sort((a, b) => b.od - a.od), gracze, zuzyto: +M[miesiac(teraz)] || 0, limit: LIMIT_GRY, dni };
  }
};
module.exports = Object.assign(obsluga(CZYNNOSCI), { czyAdmin });
