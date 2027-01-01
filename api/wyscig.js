/* ============================================================
   SERWER GRY ONLINE (funkcja Vercela): wyścigi i wspólne miasto
   Baza to Redis (Upstash) podłączony w panelu Vercela. Jest wspólna
   z innymi projektami, dlatego każdy klucz zaczyna się od „autoszkola_”,
   a funkcja baza() nie przepuści polecenia na żadnym innym kluczu.
   Darmowa baza ma miesięczny limit poleceń, też wspólny. Zwykłe pytanie
   gry kosztuje dwa polecenia, a po przekroczeniu LIMIT_GRY multiplayer
   sam się wyłącza, żeby reszta limitu została dla innych projektów.
   ============================================================ */
'use strict';
const { randomBytes, createHmac, timingSafeEqual } = require('crypto');
const PRE = 'autoszkola_', MIASTO = PRE + 'miasto', PUBLICZNE = PRE + 'publiczne', POLECENIA = new Set(['HGETALL', 'HGET', 'HKEYS', 'HSET', 'HSETNX', 'HDEL', 'HINCRBY', 'PEXPIRE']);
const LIMIT_GRY = +process.env.AUTOSZKOLA_LIMIT || 300000, ZYJE = 20000, POKOJ_MS = 600000, MIEJSC = 6, W_MIESCIE = 150, OBOK = 24;
class Blad extends Error { constructor(kod, status) { super(kod); this.kod = kod; this.status = status || 400; } }

/* adres i hasło bazy: Vercel ustawia je sam po podłączeniu bazy do projektu, czasem z własnym przedrostkiem */
function daneBazy(env) {
  const pary = [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']], ok = (u, t) => /^https?:\/\//.test(env[u] || '') && env[t] && { url: env[u].replace(/\/+$/, ''), token: env[t] };
  for (const p of ['AUTOSZKOLA_', 'autoszkola_', '']) for (const [u, t] of pary) { const w = ok(p + u, p + t); if (w) return w; }
  for (const k of Object.keys(env).sort()) for (const [u, t] of pary) if (k.endsWith('_' + u)) { const w = ok(k, k.slice(0, -u.length) + t); if (w) return w; } return null;
}
const dostep = () => { const d = daneBazy(process.env); if (!d) throw new Blad('baza', 503); return d; };
/* kilka poleceń jednym połączeniem; każde musi dotyczyć naszego klucza */
async function baza(...p) {
  const d = dostep(); for (const [c, k] of p) if (!POLECENIA.has(c) || typeof k !== 'string' || !k.startsWith(PRE)) throw new Error('niedozwolone polecenie: ' + c); let r, j;
  try { r = await fetch(d.url + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + d.token, 'Content-Type': 'application/json' }, body: JSON.stringify(p), signal: AbortSignal.timeout(8000) }); j = await r.json(); } catch (e) { console.error('autoszkola_baza', e.message); throw new Blad('polaczenie', 503); }
  const zle = Array.isArray(j) ? j.find(e => e.error) : j; if (!r.ok || zle) { const t = String((zle && zle.error) || r.status); console.error('autoszkola_baza', t); throw new Blad(/limit exceeded/i.test(t) ? 'limit' : 'polaczenie', 503); } return j.map(e => e.result);
}
const mapa = t => { const m = {}; if (Array.isArray(t)) for (let i = 0; i < t.length; i += 2) m[t[i]] = String(t[i + 1]); else Object.assign(m, t); return m; };

/* ---------- sprawdzanie danych od graczy ---------- */
const AUTA = ['sokol', 'zefir', 'husaria', 'piorun', 'rekin'], TORY = ['dolina', 'nocne'], ZNAKI = 'ABCDEFGHJKLMNPRSTUWXYZ', ID = /^[0-9a-f]{16}$/;
const wsrod = (v, t) => (t.includes(v) ? v : t[0]), okrazen = v => ([1, 3, 5].includes(+v) ? +v : 3), kolor = v => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : 0xc9141a);
const nick = v => { const t = String(v || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 16); if (t.length < 2) throw new Blad('nick'); return t; };
/* rejestracja: dowolny napis do 10 znaków, bez znaków sterujących */
const rej = v => [...String(v === null || v === undefined ? '' : v).normalize('NFC').replace(/[\p{C}\p{M}<>]/gu, '').replace(/\s+/g, ' ').trim().toUpperCase()].slice(0, 10).join('').trim() || 'NAUKA';
const paczka = v => (Array.isArray(v) && [11, 24, 41].includes(v.length) && v.every(Number.isFinite) ? v : null);
/* zawalony budynek: [miejsce, x i z domu, x i z uderzenia, prędkość czołgu]; prędkość zero to trafienie pociskiem; leży, dopóki w tym miejscu jest gracz, który go zburzył */
const DOMY_MS = 10800000, DOMOW = 60, liczbaDomu = n => Number.isFinite(n) && Math.abs(n) < 2e4;
const domyOd = v => (Array.isArray(v) ? v.slice(0, 8).filter(q => Array.isArray(q) && q.length === 7 && q.every(liczbaDomu) && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < 100) : []);
/* gracz ma przy budynku krótki numer, taki sam jak w grze */
const nrGracza = id => parseInt(String(id).slice(0, 8), 16) || 0;
const poleDomu = q => 'd:' + q[0] + ':' + Math.round(q[3] / 4) + ':' + Math.round(q[4] / 4) + (q[5] || q[6] ? '' : ':w');
/* berek autami: o tym, kto jest administratorem, decyduje podpisana sesja z api/admin.js */
const czyAdmin = t => { try { return typeof t === 'string' && t.length < 80 && require('./admin.js').czyAdmin(t); } catch (e) { return false; } };
const stanBerka = v => (Array.isArray(v) && v.length === 7 && v.every(q => Number.isFinite(q) && q >= 0) ? v : null);
const kodPokoju = v => { const t = String(v || '').toUpperCase().trim(); if (!/^[A-Z]{4}$/.test(t)) throw new Blad('nie-ma', 404); return t; };
const los = n => randomBytes(n).toString('hex'), nowyKod = () => [...randomBytes(4)].map(b => ZNAKI[b % ZNAKI.length]).join('');
/* przepustka gracza jest podpisana hasłem bazy, więc nie trzeba jej nigdzie zapisywać ani odczytywać */
const przepustka = (gdzie, id) => createHmac('sha256', dostep().token).update(PRE + gdzie + '|' + id).digest('hex').slice(0, 40);
const zna = (gdzie, id, token) => { if (!ID.test(id) || typeof token !== 'string') return false; const a = Buffer.from(przepustka(gdzie, id)), b = Buffer.from(token); return a.length === b.length && timingSafeEqual(a, b); };
/* wiadomość, od której zaczyna się łącze bezpośrednie między graczami */
const sygnalP2P = t => { if (!t || !['offer', 'answer'].includes(t.type) || typeof t.sdp !== 'string' || t.sdp.length > 12000) throw new Blad('dane'); return { type: t.type, sdp: t.sdp }; };
const poleSygnalu = (dokogo, teraz) => 's:' + dokogo + ':' + teraz + ':' + los(3), czasSygnalu = f => +f.split(':')[2];
const sygnalyDla = (h, id) => Object.keys(h).filter(f => f.startsWith('s:' + id + ':')).sort().map(f => ({ f, ...JSON.parse(h[f]) }));

/* ---------- licznik zużycia: jedno pole na miesiąc, dopisywane raz na minutę przez każdego gracza ---------- */
const miesiac = t => '#' + new Date(t).toISOString().slice(0, 7), minuta = t => Math.floor(t / 60000);
const dolicz = (teraz, przed) => ['HINCRBY', MIASTO, miesiac(teraz), przed ? Math.round(120000 / Math.min(60000, Math.max(300, teraz - przed))) + 3 : 6];
const pilnujLimitu = n => { if (+n >= LIMIT_GRY) throw new Blad('limit', 503); };

/* ---------- pokój wyścigu: jeden klucz, który sam znika 10 minut po ostatnim ruchu ----------
   p: ustawienia, g:<id>: gracz, w:<id>: kiedy widziany, z:<id>: położenie, l: od kiedy odliczanie,
   start:<nr>: chwila startu, r:<nr>:<id>: wynik, s:<do kogo>:<czas>: wiadomość */
const klucz = kod => PRE + 'pokoj:' + kod;
function pokoj(h, teraz) {
  if (!h.p) return null; const P = { ...JSON.parse(h.p), gracze: [], stare: [], nr: 0, start: 0, licz: +h.l || 0 }; for (const f in h) if (f.startsWith('start:') && +f.slice(6) > P.nr) { P.nr = +f.slice(6); P.start = +h[f]; }
  for (const f in h) if (f.startsWith('g:')) { const id = f.slice(2); if (+(h['w:' + id] || 0) < teraz - ZYJE) { P.stare.push(f, 'w:' + id, 'z:' + id); continue; } const z = h['z:' + id] ? JSON.parse(h['z:' + id]) : null, w = P.nr ? h['r:' + P.nr + ':' + id] : null; P.gracze.push({ ...JSON.parse(h[f]), id, wynik: w ? +w : null, poz: z && z.w > P.start - 6000 ? z.p : null }); }
  P.gracze.sort((a, b) => a.nr - b.nr || (a.id < b.id ? -1 : 1)); P.gospodarz = P.gracze.length ? P.gracze[0].id : null; P.jada = !!P.start && teraz - P.start < 1200000 && P.gracze.some(q => q.od < P.start && q.wynik === null); return P;
}
async function nowyPokoj(d, publiczny) {
  const [n] = await baza(['HGET', MIASTO, miesiac(Date.now())]); pilnujLimitu(n); const p = JSON.stringify({ publiczny, tor: wsrod(d.tor, TORY), okr: okrazen(d.okr) });
  for (let i = 0; i < 8; i++) { const kod = nowyKod(), [jest] = await baza(['HSETNX', klucz(kod), 'p', p], ['PEXPIRE', klucz(kod), POKOJ_MS]); if (jest) return kod; } throw new Blad('tlok', 503);
}
const miejsce = (P, pusty) => { if (!P || (!pusty && !P.gracze.length)) throw new Blad('nie-ma', 404); if (P.gracze.length >= MIEJSC) throw new Blad('pelny', 409); if (P.jada) throw new Blad('trwa', 409); };
/* kolejność nadaje baza, więc gdy dwie osoby wejdą naraz na ostatnie miejsce, druga dostaje odmowę */
async function dopisz(kod, d, pusty) {
  const n = nick(d.nick), k = klucz(kod), teraz = Date.now(); miejsce(pokoj(mapa((await baza(['HGETALL', k]))[0]), teraz), pusty); const [nr] = await baza(['HINCRBY', k, 'nr', 1]), id = los(8), g = { nick: n, auto: wsrod(d.auto, AUTA), kolor: kolor(d.kolor), rej: rej(d.rej || n), nr, od: teraz };
  const [, , ile, h] = await baza(['HSET', k, 'g:' + id, JSON.stringify(g), 'w:' + id, teraz], ['PEXPIRE', k, POKOJ_MS], dolicz(teraz), ['HGETALL', k]), P = pokoj(mapa(h), teraz), zle = +ile >= LIMIT_GRY ? 'limit' : !P ? 'nie-ma' : P.gracze.findIndex(q => q.id === id) >= MIEJSC ? 'pelny' : P.jada && g.od > P.start - 6000 ? 'trwa' : '';
  if (zle) { await baza(['HDEL', k, 'g:' + id, 'w:' + id]); throw new Blad(zle, zle === 'limit' ? 503 : 409); } if (P.publiczny) await baza(['HSET', PUBLICZNE, kod, teraz]); return { pokoj: kod, id, token: przepustka(kod, id) };
}
const kto = d => { const kod = kodPokoju(d.kod); if (!zna(kod, d.id, d.token)) throw new Blad('wyrzucony', 401); return { kod, k: klucz(kod), id: d.id }; };
/* wspólny start za 6 sekund; gdy poprosi o niego kilka osób naraz, liczy się pierwsza */
const ruszaj = (k, P, teraz) => ['HSETNX', k, 'start:' + (P.nr + 1), teraz + 6000];

/* ---------- czynności ---------- */
const CZYNNOSCI = {
  test: async () => { const [n] = await baza(['HGET', MIASTO, miesiac(Date.now())]); return { baza: 'działa', zuzyto: +n || 0, limit: LIMIT_GRY }; },
  nowy: async d => { nick(d.nick); return dopisz(await nowyPokoj(d, false), d, true); },
  dolacz: async d => dopisz(kodPokoju(d.kod), d),
  /* szybki wyścig: pokój publiczny, w którym ktoś czeka, a jeśli takiego nie ma, nowy */
  szybki: async d => {
    nick(d.nick); const teraz = Date.now(), h = mapa((await baza(['HGETALL', PUBLICZNE]))[0]), stare = Object.keys(h).filter(q => +h[q] < teraz - 180000); if (stare.length) await baza(['HDEL', PUBLICZNE, ...stare]);
    for (const kod of Object.keys(h).filter(q => !stare.includes(q)).sort((a, b) => h[b] - h[a]).slice(0, 4)) try { return await dopisz(kod, d); } catch (e) { if (!(e instanceof Blad) || e.status === 503) throw e; } return dopisz(await nowyPokoj(d, true), d, true);
  },
  stan: async d => {
    const { k, kod, id } = kto(d), teraz = Date.now(), poz = paczka(d.poz), [t] = await baza(['HGETALL', k], ['HSET', k, 'w:' + id, teraz, ...(poz ? ['z:' + id, JSON.stringify({ w: teraz, p: poz })] : [])]), h = mapa(t), przed = +h['w:' + id] || 0;
    if (!h.p || !h['g:' + id]) { await baza(['HDEL', k, 'w:' + id, 'z:' + id]); throw new Blad('wyrzucony', 401); } h['w:' + id] = teraz; if (poz) h['z:' + id] = JSON.stringify({ w: teraz, p: poz });
    const P = pokoj(h, teraz), ja = P.gracze.find(q => q.id === id), syg = sygnalyDla(h, id), kosz = [...P.stare, ...syg.map(s => s.f)], zapis = [], zm = []; let start = -1;
    if ((AUTA.includes(d.auto) && d.auto !== ja.auto) || (d.kolor !== undefined && kolor(d.kolor) !== ja.kolor)) { if (AUTA.includes(d.auto)) ja.auto = d.auto; if (d.kolor !== undefined) ja.kolor = kolor(d.kolor); const { nick, auto, kolor: kol, rej, nr, od } = ja; zm.push('g:' + id, JSON.stringify({ nick, auto, kolor: kol, rej, nr, od })); }
    if ((d.tor || d.okr) && P.gospodarz === id && !P.publiczny) { const tor = wsrod(d.tor, TORY), okr = okrazen(d.okr); if (tor !== P.tor || okr !== P.okr) { Object.assign(P, { tor, okr }); zm.push('p', JSON.stringify({ publiczny: false, tor, okr })); } }
    /* wyścig publiczny rusza sam 20 s po dołączeniu drugiego gracza */
    if (P.publiczny && P.gracze.length > 1 && !P.jada) { if (!P.licz) { P.licz = teraz; zm.push('l', teraz); } else if (teraz - P.licz >= 20000 && (!P.start || P.start < teraz - 8000)) { start = zapis.push(ruszaj(k, P, teraz), ['HGET', k, 'start:' + (P.nr + 1)]) - 1; kosz.push('l'); } } else if (P.licz) { P.licz = 0; kosz.push('l'); }
    if (zm.length) zapis.push(['HSET', k, ...zm]); if (kosz.length) zapis.push(['HDEL', k, ...kosz]); if (minuta(przed) !== minuta(teraz)) { zapis.push(['PEXPIRE', k, POKOJ_MS], dolicz(teraz, przed)); if (P.publiczny) zapis.push(['HSET', PUBLICZNE, kod, teraz]); }
    const w = zapis.length ? await baza(...zapis) : []; if (start >= 0) { P.start = +w[start]; P.nr++; P.licz = 0; for (const q of P.gracze) q.wynik = q.poz = null; }
    return { gospodarz: P.gospodarz, tor: P.tor, okr: P.okr, publiczny: P.publiczny, start: P.start || null, startNr: P.nr, startZa: P.licz ? Math.max(0, 20000 - (teraz - P.licz)) : null, gracze: P.gracze.map(({ id, nick, auto, kolor, rej, nr, wynik, poz }) => ({ id, nick, auto, kolor, rej, nr, wynik, poz })), sygnaly: syg.map(s => ({ od: s.od, dane: s.dane })) };
  },
  start: async d => { const { k, id } = kto(d), teraz = Date.now(), P = pokoj(mapa((await baza(['HGETALL', k]))[0]), teraz); if (!P || P.publiczny || P.gospodarz !== id || P.gracze.length < 2) throw new Blad('nie-wolno', 403); if (!P.start || P.start < teraz - 8000) await baza(ruszaj(k, P, teraz)); return {}; },
  sygnal: async d => { const { k, id } = kto(d), dane = sygnalP2P(d.dane), kom = String(d.do || ''), [f] = await baza(['HKEYS', k]); if (!f.includes('g:' + id) || !f.includes('g:' + kom) || f.filter(q => q.startsWith('s:')).length >= 120) throw new Blad('dane'); await baza(['HSET', k, poleSygnalu(kom, Date.now()), JSON.stringify({ od: id, dane })]); return {}; },
  wynik: async d => { const { k, id } = kto(d), t = +d.wynik; if (!(t > 20 && t < 3600)) throw new Blad('dane'); const [f] = await baza(['HKEYS', k]), nr = Math.max(0, ...f.filter(q => q.startsWith('start:')).map(q => +q.slice(6))); if (!nr || !f.includes('g:' + id)) throw new Blad('dane'); await baza(['HSETNX', k, 'r:' + nr + ':' + id, t]); return {}; },
  wyjdz: async d => { const { k, kod, id } = kto(d), [, f] = await baza(['HDEL', k, 'g:' + id, 'w:' + id, 'z:' + id], ['HKEYS', k]); if (f.length && !f.some(q => q.startsWith('g:'))) await baza(['PEXPIRE', k, 1], ['HDEL', PUBLICZNE, kod]); return {}; },
  /* ---------- wspólne miasto: bez pokoi, każdy widzi każdego ----------
     Wszyscy są w jednym kluczu: pole gracza to jego położenie, s:<do kogo> to
     wiadomość, a d:<gdzie> to budynek zawalony czołgiem. Dwa polecenia oddają wszystko naraz. Kto zamilknie na 20 s, znika. */
  jazda: async d => {
    const poz = paczka(d.poz); if (!poz) throw new Blad('dane'); const teraz = Date.now(), stary = zna('miasto', d.id, d.token), id = stary ? d.id : los(8), runely = domyOd(d.domy), adm = !!d.admin && czyAdmin(d.admin), ber = adm && stanBerka(d.berek), swieze = new Set(runely.map(poleDomu)), wpis = ['HSET', MIASTO, id, JSON.stringify({ w: teraz, r: rej(d.rej), p: poz, ...(adm ? { a: 1 } : {}), ...(ber ? { b: ber } : {}) }), ...runely.flatMap(q => [poleDomu(q), JSON.stringify({ w: teraz, d: q, o: id })])];
    const h = mapa((await baza(['HGETALL', MIASTO], ...(stary ? [wpis] : [])))[0]), przed = h[id] ? JSON.parse(h[id]).w : 0, M = miesiac(teraz), l = [], syg = sygnalyDla(h, id), kosz = syg.map(s => s.f), zapis = [], domy = [];
    for (const f in h) { if (f.startsWith('d:')) { const q = JSON.parse(h[f]); if (swieze.has(f)) continue; if (q.w < teraz - DOMY_MS) kosz.push(f); else domy.push({ f, ...q }); continue; } if (f[0] === '#') { if (f < M) kosz.push(f); } else if (f.startsWith('s:')) { if (czasSygnalu(f) < teraz - 60000) kosz.push(f); } else if (f !== id) { const q = JSON.parse(h[f]); if (q.w < teraz - ZYJE) kosz.push(f); else l.push({ id: f, rej: q.r, poz: q.p, /* administratorów i berka widzi tylko administrator */ ...(adm && q.a ? { adm: 1, ...(q.b ? { ber: q.b } : {}) } : {}) }); } }
    if (+h[M] >= LIMIT_GRY) { if (stary) await baza(['HDEL', MIASTO, id]); throw new Blad('limit', 503); } if (!stary) { if (l.length >= W_MIESCIE) throw new Blad('tlok', 503); zapis.push(wpis); }
    /* budynek leży tylko tak długo, jak długo jest tu ten, kto go zburzył: jego wyjście, zmiana miejsca albo nowa jazda (odD = 0) go odbudowuje */
    const gdzie = new Map(l.map(g => [g.id, g.poz[10]])); gdzie.set(id, poz[10]); for (let i = domy.length - 1; i >= 0; i--) { const q = domy[i]; if (gdzie.get(q.o) !== q.d[0] || q.o === id && !(+d.odD > 0)) kosz.push(domy.splice(i, 1)[0].f); }
    domy.sort((a, b) => b.w - a.w); for (const q of domy.splice(Math.max(0, DOMOW - swieze.size))) kosz.push(q.f);
    if (kosz.length) zapis.push(['HDEL', MIASTO, ...new Set(kosz)]); if (minuta(przed) !== minuta(teraz)) zapis.push(dolicz(teraz, przed)); if (zapis.length) await baza(...zapis);
    const dal = g => (g.poz[10] === poz[10] ? 0 : 1e6) + Math.hypot(g.poz[1] - poz[1], g.poz[2] - poz[2]); return { id, ...(stary ? {} : { token: przepustka('miasto', id) }), ...(stary && !h[id] ? { wrocil: true } : {}), ...(adm ? { adm: 1 } : {}), ile: l.length + 1, gracze: l.sort((a, b) => dal(a) - dal(b)).slice(0, OBOK), domy: domy.filter(q => q.d[0] === poz[10] && q.w > (+d.odD || 0) - 15000).map(q => [...q.d, nrGracza(q.o)]), pola: domy.filter(q => q.d[0] === poz[10]).map(q => q.f.slice(2)), sygnaly: syg.map(s => ({ od: s.od, dane: s.dane })) };
  },
  jazdaSygnal: async d => { const kom = String(d.do || ''); if (!zna('miasto', d.id, d.token) || !ID.test(kom) || kom === d.id) throw new Blad('dane'); const dane = sygnalP2P(d.dane), [f] = await baza(['HKEYS', MIASTO]); if (!f.includes(d.id) || !f.includes(kom) || f.filter(q => q.startsWith('s:' + kom + ':')).length >= 60) throw new Blad('dane'); await baza(['HSET', MIASTO, poleSygnalu(kom, Date.now()), JSON.stringify({ od: d.id, dane })]); return {}; },
  /* razem z graczem znikają jego zburzone budynki, więc u innych od razu się odbudowują */
  jazdaWyjdz: async d => { if (!zna('miasto', d.id, d.token)) return {}; const h = mapa((await baza(['HGETALL', MIASTO]))[0]); await baza(['HDEL', MIASTO, d.id, ...Object.keys(h).filter(f => f.startsWith('d:') && JSON.parse(h[f]).o === d.id)]); return {}; },
  jazdaIle: async () => { const h = mapa((await baza(['HGETALL', MIASTO]))[0]), teraz = Date.now(); return { ile: Object.keys(h).filter(f => ID.test(f) && JSON.parse(h[f]).w > teraz - ZYJE).length }; }
};

const obsluga = CO => async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store'); const wyslij = (s, d) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(d)); };
  /* otwarcie adresu w przeglądarce sprawdza, czy baza jest podłączona */
  try {
    let d = { a: 'test' }; if (req.method === 'POST') { d = req.body; if (typeof d === 'string' || Buffer.isBuffer(d)) { if (d.length > 20000) throw new Blad('dane', 413); try { d = JSON.parse(d); } catch (e) { throw new Blad('dane'); } } if (!d || typeof d !== 'object') throw new Blad('dane'); } else if (req.method !== 'GET') throw new Blad('dane', 405);
    if (!Object.prototype.hasOwnProperty.call(CO, d.a)) throw new Blad('dane'); const w = await CO[d.a](d, req); wyslij(200, { ok: true, teraz: Date.now(), ...w });
  } catch (e) { if (e instanceof Blad) return wyslij(e.status, { ok: false, kod: e.kod, ...(e.kod === 'baza' ? { opis: 'Brak zmiennych KV_REST_API_URL i KV_REST_API_TOKEN. Podłącz bazę Upstash for Redis do tego projektu w Vercelu i wdróż stronę jeszcze raz.' } : {}) }); console.error('autoszkola_wyscig', e.message); wyslij(503, { ok: false, kod: 'polaczenie' }); }
};
/* z tych samych części korzysta api/admin.js */
module.exports = Object.assign(obsluga(CZYNNOSCI), { daneBazy, baza, obsluga, Blad, mapa, dostep, miesiac, ID, PRE, MIASTO, LIMIT_GRY, ZYJE });
