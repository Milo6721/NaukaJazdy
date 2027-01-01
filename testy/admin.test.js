/* Sprawdza serwer panelu administratora na bazie udawanej w pamięci.
   Uruchom: node --test testy/admin.test.js */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), http = require('http'), path = require('path');
const BAZA = {}, KLUCZE = new Set();
const wykonaj = ([c, k, ...a]) => {
  KLUCZE.add(k); const h = BAZA[k] || (BAZA[k] = {}); if (c === 'HGETALL') return Object.entries(h).flat(); if (c === 'HSET') { for (let i = 0; i < a.length; i += 2) h[a[i]] = String(a[i + 1]); return 1; } if (c === 'HDEL') { a.forEach(f => delete h[f]); return 1; } if (c === 'HINCRBY') { h[a[0]] = String((+h[a[0]] || 0) + +a[1]); return +h[a[0]]; } if (c === 'PEXPIRE') return 1; throw Error(c);
};
test('panel administratora: dziennik wejść, logowanie i ochrona danych', async t => {
  const s = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => r.end(JSON.stringify(JSON.parse(b).map(x => ({ result: wykonaj(x) }))))); }); await new Promise(q => s.listen(0, q)); t.after(() => s.close());
  Object.assign(process.env, { KV_REST_API_URL: 'http://localhost:' + s.address().port, KV_REST_API_TOKEN: 'x', AUTOSZKOLA_ADMIN_LOGIN: 'szef', AUTOSZKOLA_ADMIN_HASLO: 'tajne-do-testu' }); const api = require(path.join(__dirname, '..', 'api', 'admin.js'));
  const p = async (a, d, ip) => { let st = 200, b = ''; await api({ method: 'POST', headers: { 'x-real-ip': ip || '1.2.3.4', 'x-vercel-ip-country': 'PL' }, body: { a, ...d } }, { setHeader() {}, set statusCode(v) { st = v; }, end(x) { b = x; } }); return { st, ...JSON.parse(b) }; };
  const a = await p('wejscie', { urz: 'iPhone, Safari', co: 'Menu' }), b = await p('wejscie', { rej: 'ALA 1', urz: 'Windows, Chrome', co: 'Łódź', razem: 1 }, '9.9.9.9'); assert.ok(a.ok && b.ok); const wiz = q => ({ id: q.id, dzien: q.dzien, token: q.token });
  assert.ok((await p('jestem', { ...wiz(a), co: 'Jazda dowolna' })).ok); assert.ok(!(await p('jestem', { ...wiz(a), token: 'obcy' })).ok, 'cudzej wizyty nie da się zmienić');
  assert.equal((await p('zaloguj', { login: 'szef', haslo: 'zle' })).st, 401); assert.equal((await p('panel', {})).st, 401); const l = await p('zaloguj', { login: 'Szef ', haslo: 'tajne-do-testu' }); assert.ok(l.ok && l.token, JSON.stringify(l)); assert.equal((await p('panel', { token: l.token.replace(/.$/, c => (c === 'a' ? 'b' : 'a')) })).st, 401);
  const d = await p('panel', { token: l.token, dni: 2 }), bez = d.wejscia.find(w => w.id === a.id), z = d.wejscia.find(w => w.id === b.id); assert.ok(d.ok && d.wejscia.length === 2, JSON.stringify(d)); assert.equal(bez.ip, '1.2.3.4'); assert.equal(bez.co, 'Jazda dowolna'); assert.equal(z.rej, 'ALA 1'); assert.ok(!z.ip, 'z rejestracją adres nie jest pokazywany'); assert.ok(bez.jest && z.jest);
  await p('koniec', wiz(b)); assert.ok(!(await p('panel', { token: l.token, dni: 2 })).wejscia.find(w => w.id === b.id).jest);
  let o; for (let i = 0; i < 9; i++) o = await p('zaloguj', { login: 'x', haslo: 'y' }, '5.5.5.5'); assert.equal(o.st, 429); assert.ok((await p('zaloguj', { login: 'szef', haslo: 'tajne-do-testu' })).ok, 'blokada dotyczy tylko jednego adresu');
  process.env.AUTOSZKOLA_ADMIN_HASLO = 'zmienione'; assert.equal((await p('panel', { token: l.token })).st, 401, 'zmiana hasła kończy stare sesje'); for (const k of KLUCZE) assert.match(String(k), /^autoszkola_/, 'baza jest wspólna z innymi projektami');
});

test('berek: administratorów i stan gry serwer oddaje tylko administratorowi', async t => {
  for (const k in BAZA) delete BAZA[k]; const s = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => r.end(JSON.stringify(JSON.parse(b).map(x => ({ result: wykonaj(x) }))))); }); await new Promise(q => s.listen(0, q)); t.after(() => s.close());
  Object.assign(process.env, { KV_REST_API_URL: 'http://localhost:' + s.address().port, KV_REST_API_TOKEN: 'x', AUTOSZKOLA_ADMIN_LOGIN: 'szef', AUTOSZKOLA_ADMIN_HASLO: 'tajne-do-testu' });
  const p = async (plik, a, d) => { let b = ''; await require(path.join(__dirname, '..', 'api', plik))({ method: 'POST', headers: { 'x-real-ip': '5.5.5.5' }, body: { a, ...d } }, { setHeader() {}, set statusCode(v) {}, end(x) { b = x; } }); return JSON.parse(b); }, poz = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], B = [Date.now(), 1, 0, 1, 0, 1, 0];
  const { token } = await p('admin.js', 'zaloguj', { login: 'szef', haslo: 'tajne-do-testu' }); assert.ok(token); const jazda = (rej, d) => p('wyscig.js', 'jazda', { rej, poz, ...d });
  const A = await jazda('SZEF A', { admin: token, berek: B }), Z = await jazda('ZWYKLY', {}), F = await jazda('OSZUST', { admin: (Date.now() + 1e9) + '.' + 'a'.repeat(40), berek: B }), C = await jazda('SZEF C', { admin: token });
  assert.equal(A.adm, 1); assert.equal(C.adm, 1); const u = C.gracze.find(g => g.rej === 'SZEF A'); assert.equal(u.adm, 1); assert.deepEqual(u.ber, B); for (const n of ['ZWYKLY', 'OSZUST']) assert.ok(!('adm' in C.gracze.find(g => g.rej === n)), n); for (const q of [Z, F]) assert.ok(!/"adm"|"ber"/.test(JSON.stringify(q)), 'zwykły gracz nic nie dostaje'); assert.ok([...KLUCZE].every(k => k.startsWith('autoszkola_')));
});
