/* ============================================================
   SERWER GRY ONLINE (funkcja Vercela): wyścigi i wspólne miasto
   Baza jest wspólna z innymi projektami, dlatego każda tabela, indeks
   i sekwencja zaczyna się od „autoszkola_”. Ten plik nie czyta ani nie
   zmienia niczego poza nimi.
   ============================================================ */
'use strict';
const { Pool } = require('pg'), { randomBytes, createHash, timingSafeEqual } = require('crypto');

/* adres bazy: Vercel ustawia go sam po podłączeniu bazy do projektu */
function adresBazy(env) {
  const k = ['AUTOSZKOLA_DATABASE_URL', 'autoszkola_DATABASE_URL', 'AUTOSZKOLA_POSTGRES_URL', 'autoszkola_POSTGRES_URL', 'DATABASE_URL', 'POSTGRES_URL'].find(q => env[q]) || Object.keys(env).sort().find(q => /(^|_)(DATABASE_URL|POSTGRES_URL)$/.test(q) && /^postgres(ql)?:/.test(env[q])); if (!k) return null;
  let u = env[k]; /* Supabase podpisuje połączenie własnym certyfikatem; reszta jest sprawdzana normalnie */
  if (/\.supabase\.(com|co)[:/]/.test(u) && !/uselibpqcompat/.test(u)) u = u.replace(/([?&])sslmode=[^&]*/, '$1sslmode=require') + (u.includes('?') ? '&' : '?') + 'uselibpqcompat=true'; return u;
}
let pula = null, gotowe = null;
const baza = () => { if (!pula) { const u = adresBazy(process.env); if (!u) throw new Blad('baza', 503); pula = new Pool({ connectionString: u, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000 }); pula.on('error', () => {}); } return pula; };
const q = (s, p) => baza().query(s, p);
class Blad extends Error { constructor(kod, status) { super(kod); this.kod = kod; this.status = status || 400; } }

const TABELE = `
CREATE TABLE IF NOT EXISTS autoszkola_pokoje (
  kod text PRIMARY KEY, publiczny boolean NOT NULL, tor text NOT NULL, okr int NOT NULL, gospodarz text,
  start_at timestamptz, start_nr int NOT NULL DEFAULT 0, licz_od timestamptz, ruch timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS autoszkola_gracze (
  id text PRIMARY KEY, kod text NOT NULL REFERENCES autoszkola_pokoje(kod) ON DELETE CASCADE, token text NOT NULL,
  nick text NOT NULL, auto text NOT NULL, kolor int NOT NULL, nr bigserial, poz jsonb, wynik real, widziany timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS autoszkola_sygnaly (
  id bigserial PRIMARY KEY, kod text NOT NULL REFERENCES autoszkola_pokoje(kod) ON DELETE CASCADE,
  od text NOT NULL, dokogo text NOT NULL, dane jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS autoszkola_miasto (
  id text PRIMARY KEY, token text NOT NULL, rej text NOT NULL, poz jsonb NOT NULL, widziany timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS autoszkola_miasto_sygnaly (
  id bigserial PRIMARY KEY, od text NOT NULL, dokogo text NOT NULL, dane jsonb NOT NULL, kiedy timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS autoszkola_miasto_dokogo ON autoszkola_miasto_sygnaly (dokogo);
CREATE INDEX IF NOT EXISTS autoszkola_gracze_kod ON autoszkola_gracze (kod);
CREATE INDEX IF NOT EXISTS autoszkola_sygnaly_dokogo ON autoszkola_sygnaly (dokogo);`;
/* tabele tworzą się same przy pierwszym użyciu; blokada pilnuje, żeby dwie funkcje nie robiły tego naraz */
function przygotuj() {
  if (!gotowe) gotowe = (async () => { const c = await baza().connect(); try { await c.query('BEGIN'); await c.query("SELECT pg_advisory_xact_lock(hashtext('autoszkola_tabele'))"); await c.query(TABELE);
    /* rejestracja doszła później, więc do starszej tabeli graczy dopisujemy kolumnę (tylko raz) */
    const { rowCount } = await c.query("SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'autoszkola_gracze' AND column_name = 'rej'"); if (!rowCount) await c.query('ALTER TABLE autoszkola_gracze ADD COLUMN IF NOT EXISTS rej text'); await c.query('COMMIT'); } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } })().catch(e => { gotowe = null; throw e; }); return gotowe;
}

/* ---------- sprawdzanie danych od graczy ---------- */
const AUTA = ['sokol', 'zefir', 'husaria', 'piorun', 'rekin'], TORY = ['dolina', 'nocne'], MIEJSC = 6, ZYJE = "interval '12 seconds'", ZNAKI = 'ABCDEFGHJKLMNPRSTUWXYZ';
const wsrod = (v, t) => (t.includes(v) ? v : t[0]), okrazen = v => ([1, 3, 5].includes(+v) ? +v : 3), kolor = v => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : 0xc9141a);
const nick = v => { const t = String(v || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 16); if (t.length < 2) throw new Blad('nick'); return t; };
/* rejestracja: dowolny napis do 10 znaków, bez znaków sterujących */
const rej = v => [...String(v === null || v === undefined ? '' : v).normalize('NFC').replace(/[\p{C}\p{M}<>]/gu, '').replace(/\s+/g, ' ').trim().toUpperCase()].slice(0, 10).join('').trim() || 'NAUKA';
const paczka = v => (Array.isArray(v) && v.length === 11 && v.every(Number.isFinite) ? v : null);
const kodPokoju = v => { const t = String(v || '').toUpperCase().trim(); if (!/^[A-Z]{4}$/.test(t)) throw new Blad('nie-ma', 404); return t; };
const skrot = t => createHash('sha256').update(String(t)).digest('hex'), los = n => randomBytes(n).toString('hex');
const nowyKod = () => [...randomBytes(4)].map(b => ZNAKI[b % ZNAKI.length]).join('');
async function kto(d) { const { rows: [g] } = await q('SELECT id, kod, token FROM autoszkola_gracze WHERE id = $1', [String(d.id || '')]); if (!g || g.kod !== String(d.kod || '')) throw new Blad('wyrzucony', 401); const a = Buffer.from(g.token), b = Buffer.from(skrot(d.token || '')); if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Blad('wyrzucony', 401); return g; }

/* w mieście mieści się 150 osób naraz, a każda dostaje 24 najbliższe */
const W_MIESCIE = 150, OBOK = 24;
/* wiadomość, od której zaczyna się łącze bezpośrednie między graczami */
const sygnalP2P = t => { if (!t || !['offer', 'answer'].includes(t.type) || typeof t.sdp !== 'string' || t.sdp.length > 12000) throw new Blad('dane'); return JSON.stringify({ type: t.type, sdp: t.sdp }); };

/* ---------- czynności ---------- */
async function sprzataj() { await q("DELETE FROM autoszkola_pokoje WHERE ruch < now() - interval '3 minutes'"); }
async function nowyPokoj(d, publiczny) {
  await sprzataj(); const { rows: [{ n }] } = await q('SELECT count(*)::int AS n FROM autoszkola_pokoje'); if (n >= 200) throw new Blad('tlok', 503);
  for (let i = 0; i < 8; i++) { const kod = nowyKod(), r = await q('INSERT INTO autoszkola_pokoje (kod, publiczny, tor, okr) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING', [kod, publiczny, wsrod(d.tor, TORY), okrazen(d.okr)]); if (r.rowCount) return kod; } throw new Blad('tlok', 503);
}
/* dopisanie gracza; blokada wiersza pokoju nie pozwala przekroczyć limitu miejsc */
async function dopisz(kod, d) {
  const n = nick(d.nick), c = await baza().connect(); try {
    await c.query('BEGIN'); const { rows: [p] } = await c.query('SELECT start_at > now() - interval \'20 minutes\' AS trwa FROM autoszkola_pokoje WHERE kod = $1 FOR UPDATE', [kod]); if (!p) throw new Blad('nie-ma', 404); await c.query(`DELETE FROM autoszkola_gracze WHERE kod = $1 AND widziany < now() - ${ZYJE}`, [kod]);
    const { rows: [{ ile, wolni }] } = await c.query('SELECT count(*)::int AS ile, count(*) FILTER (WHERE wynik IS NULL)::int AS wolni FROM autoszkola_gracze WHERE kod = $1', [kod]); if (ile >= MIEJSC) throw new Blad('pelny', 409); if (p.trwa && wolni) throw new Blad('trwa', 409);
    const id = los(8), token = los(20); await c.query('INSERT INTO autoszkola_gracze (id, kod, token, nick, auto, kolor, rej) VALUES ($1, $2, $3, $4, $5, $6, $7)', [id, kod, skrot(token), n, wsrod(d.auto, AUTA), kolor(d.kolor), rej(d.rej || n)]); await c.query('UPDATE autoszkola_pokoje SET ruch = now(), gospodarz = COALESCE(gospodarz, $2) WHERE kod = $1', [kod, id]); await c.query('COMMIT'); return { pokoj: kod, id, token };
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
const CZYNNOSCI = {
  test: async () => ({}),
  nowy: async d => { nick(d.nick); return dopisz(await nowyPokoj(d, false), d); },
  dolacz: async d => dopisz(kodPokoju(d.kod), d),
  /* szybki wyścig: pokój publiczny, w którym ktoś czeka, a jeśli takiego nie ma, nowy */
  szybki: async d => {
    nick(d.nick); const { rows } = await q(`SELECT p.kod FROM autoszkola_pokoje p JOIN autoszkola_gracze g ON g.kod = p.kod AND g.widziany > now() - ${ZYJE} WHERE p.publiczny AND (p.start_at IS NULL OR p.start_at < now() - interval '20 minutes') GROUP BY p.kod HAVING count(*) < ${MIEJSC} ORDER BY count(*) DESC LIMIT 3`); for (const r of rows) try { return await dopisz(r.kod, d); } catch (e) { if (!(e instanceof Blad)) throw e; } return dopisz(await nowyPokoj(d, true), d);
  },
  stan: async d => {
    const g = await kto(d), poz = paczka(d.poz) && JSON.stringify(d.poz); await q('UPDATE autoszkola_gracze SET widziany = now(), poz = COALESCE($2::jsonb, poz), auto = COALESCE($3, auto), kolor = COALESCE($4, kolor) WHERE id = $1', [g.id, poz, AUTA.includes(d.auto) ? d.auto : null, d.kolor === undefined ? null : kolor(d.kolor)]);
    await q(`DELETE FROM autoszkola_gracze WHERE kod = $1 AND widziany < now() - ${ZYJE}`, [g.kod]); if (d.tor || d.okr) await q('UPDATE autoszkola_pokoje SET tor = $3, okr = $4 WHERE kod = $1 AND gospodarz = $2 AND NOT publiczny', [g.kod, g.id, wsrod(d.tor, TORY), okrazen(d.okr)]);
    /* gospodarzem zostaje najdłużej obecny; wyścig publiczny rusza sam 20 s po dołączeniu drugiego gracza */
    const { rows: [p] } = await q(`UPDATE autoszkola_pokoje p SET ruch = now(), gospodarz = CASE WHEN p.gospodarz IN (SELECT id FROM autoszkola_gracze WHERE kod = p.kod) THEN p.gospodarz ELSE (SELECT id FROM autoszkola_gracze WHERE kod = p.kod ORDER BY nr LIMIT 1) END,
      licz_od = CASE WHEN p.publiczny AND s.n > 1 AND NOT s.jada THEN COALESCE(p.licz_od, now()) END FROM (SELECT count(*)::int AS n, bool_or(q.start_at IS NOT NULL AND g.wynik IS NULL) AS jada FROM autoszkola_gracze g JOIN autoszkola_pokoje q ON q.kod = g.kod WHERE g.kod = $1) s
      WHERE p.kod = $1 RETURNING p.*, extract(epoch FROM now()) * 1000 AS teraz, extract(epoch FROM p.start_at) * 1000 AS start_ms, 20000 - extract(epoch FROM now() - p.licz_od) * 1000 AS za`, [g.kod]); if (!p) throw new Blad('nie-ma', 404); if (p.publiczny && p.licz_od && p.za <= 0) { const s = await ruszaj(g.kod, true); if (s) Object.assign(p, s); }
    const [{ rows: l }, { rows: s }] = await Promise.all([q('SELECT id, nick, auto, kolor, rej, nr::int AS nr, wynik, poz FROM autoszkola_gracze WHERE kod = $1 ORDER BY nr', [g.kod]), q('DELETE FROM autoszkola_sygnaly WHERE dokogo = $1 RETURNING id, od, dane', [g.id])]);
    return { gospodarz: p.gospodarz, tor: p.tor, okr: p.okr, publiczny: p.publiczny, start: p.start_ms ? Math.round(p.start_ms) : null, startNr: p.start_nr, startZa: p.licz_od ? Math.max(0, Math.round(p.za)) : null, gracze: l, sygnaly: s.sort((a, b) => a.id - b.id).map(e => ({ od: e.od, dane: e.dane })) };
  },
  start: async d => { const g = await kto(d), { rows: [p] } = await q('SELECT gospodarz, publiczny, (SELECT count(*)::int FROM autoszkola_gracze WHERE kod = $1) AS n FROM autoszkola_pokoje WHERE kod = $1', [g.kod]); if (!p || p.publiczny || p.gospodarz !== g.id || p.n < 2) throw new Blad('nie-wolno', 403); await ruszaj(g.kod); return {}; },
  sygnal: async d => { const g = await kto(d), t = sygnalP2P(d.dane), r = await q('INSERT INTO autoszkola_sygnaly (kod, od, dokogo, dane) SELECT $1, $2, id, $4 FROM autoszkola_gracze WHERE id = $3 AND kod = $1 AND (SELECT count(*) FROM autoszkola_sygnaly WHERE kod = $1) < 120', [g.kod, g.id, String(d.do || ''), t]); if (!r.rowCount) throw new Blad('dane'); return {}; },
  wynik: async d => { const g = await kto(d), t = +d.wynik; if (!(t > 20 && t < 3600)) throw new Blad('dane'); await q('UPDATE autoszkola_gracze SET wynik = COALESCE(wynik, $2) WHERE id = $1', [g.id, t]); return {}; },
  wyjdz: async d => { const g = await kto(d); await q('DELETE FROM autoszkola_gracze WHERE id = $1', [g.id]); await q('DELETE FROM autoszkola_pokoje p WHERE kod = $1 AND NOT EXISTS (SELECT 1 FROM autoszkola_gracze WHERE kod = p.kod)', [g.kod]); return {}; },
  /* ---------- wspólne miasto: bez pokoi, każdy widzi każdego ----------
     Jedno zapytanie wystarcza do wszystkiego: melduje położenie, dopisuje
     nową osobę i oddaje najbliższych kierowców. Kto zamilknie na 12 s, znika. */
  jazda: async d => {
    const poz = paczka(d.poz); if (!poz) throw new Blad('dane'); const r = rej(d.rej), p = JSON.stringify(poz); let id = String(d.id || ''), token = String(d.token || ''), nowy = false;
    const u = id && token ? await q(`UPDATE autoszkola_miasto SET widziany = now(), poz = $3::jsonb, rej = $4 WHERE id = $1 AND token = $2`, [id, skrot(token), p, r]) : null;
    if (!u || !u.rowCount) {
      await q(`DELETE FROM autoszkola_miasto WHERE widziany < now() - ${ZYJE}`); await q("DELETE FROM autoszkola_miasto_sygnaly WHERE kiedy < now() - interval '1 minute'"); const { rows: [{ n }] } = await q('SELECT count(*)::int AS n FROM autoszkola_miasto'); if (n >= W_MIESCIE) throw new Blad('tlok', 503);
      id = los(8); token = los(20); nowy = true; await q('INSERT INTO autoszkola_miasto (id, token, rej, poz) VALUES ($1, $2, $3, $4::jsonb)', [id, skrot(token), r, p]);
    }
    const [{ rows: l }, { rows: s }] = await Promise.all([q(`SELECT id, rej, poz FROM autoszkola_miasto WHERE widziany > now() - ${ZYJE} AND id <> $1 LIMIT ${W_MIESCIE}`, [id]), q('DELETE FROM autoszkola_miasto_sygnaly WHERE dokogo = $1 RETURNING id, od, dane', [id])]);
    const dal = g => (g.poz[10] === poz[10] ? 0 : 1e6) + Math.hypot(g.poz[1] - poz[1], g.poz[2] - poz[2]); return { id, ...(nowy ? { token } : {}), ile: l.length + 1, gracze: l.sort((a, b) => dal(a) - dal(b)).slice(0, OBOK), sygnaly: s.sort((a, b) => a.id - b.id).map(e => ({ od: e.od, dane: e.dane })) };
  },
  jazdaSygnal: async d => { const r = await q('INSERT INTO autoszkola_miasto_sygnaly (od, dokogo, dane) SELECT a.id, b.id, $4::jsonb FROM autoszkola_miasto a, autoszkola_miasto b WHERE a.id = $1 AND a.token = $2 AND b.id = $3 AND b.id <> a.id AND (SELECT count(*) FROM autoszkola_miasto_sygnaly WHERE dokogo = b.id) < 60', [String(d.id || ''), skrot(d.token || ''), String(d.do || ''), sygnalP2P(d.dane)]); if (!r.rowCount) throw new Blad('dane'); return {}; },
  jazdaWyjdz: async d => { await q('DELETE FROM autoszkola_miasto WHERE id = $1 AND token = $2', [String(d.id || ''), skrot(d.token || '')]); return {}; },
  jazdaIle: async () => { const { rows: [{ n }] } = await q(`SELECT count(*)::int AS n FROM autoszkola_miasto WHERE widziany > now() - ${ZYJE}`); return { ile: n }; }
};
/* wspólny start za 6 sekund; drugi raz w tym samym momencie już się nie wykona */
async function ruszaj(kod, licz) {
  const { rows: [p] } = await q(`UPDATE autoszkola_pokoje SET start_at = now() + interval '6 seconds', start_nr = start_nr + 1, licz_od = NULL WHERE kod = $1 AND (start_at IS NULL OR start_at < now() - interval '8 seconds') ${licz ? "AND licz_od < now() - interval '19 seconds'" : ''} RETURNING start_nr, licz_od, extract(epoch FROM start_at) * 1000 AS start_ms`, [kod]); if (p) await q('UPDATE autoszkola_gracze SET wynik = NULL, poz = NULL WHERE kod = $1', [kod]); return p;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store'); const wyslij = (s, d) => { res.statusCode = s; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(d)); };
  /* otwarcie adresu w przeglądarce sprawdza, czy baza jest podłączona */
  try {
    let d = { a: 'test' }; if (req.method === 'POST') { d = req.body; if (typeof d === 'string' || Buffer.isBuffer(d)) { if (d.length > 20000) throw new Blad('dane', 413); try { d = JSON.parse(d); } catch (e) { throw new Blad('dane'); } } if (!d || typeof d !== 'object') throw new Blad('dane'); } else if (req.method !== 'GET') throw new Blad('dane', 405);
    if (!Object.prototype.hasOwnProperty.call(CZYNNOSCI, d.a)) throw new Blad('dane'); await przygotuj(); const w = await CZYNNOSCI[d.a](d); wyslij(200, { ok: true, teraz: Date.now(), ...(d.a === 'test' ? { baza: 'działa' } : {}), ...w });
  } catch (e) { if (e instanceof Blad) return wyslij(e.status, { ok: false, kod: e.kod }); console.error('autoszkola_wyscig', e.code || '', e.message); wyslij(503, { ok: false, kod: 'baza' }); }
};
module.exports.adresBazy = adresBazy; module.exports.TABELE = TABELE;
