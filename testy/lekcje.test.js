/* Automatyczny kierowca przejeżdża lekcje drogowe według przepisów. Ruch jest losowy, więc lekcja ma do trzech prób. */
'use strict';
const test = require('node:test'), assert = require('node:assert'), http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { LEKCJE } = require('../js/lekcje.js'), DOM = path.join(__dirname, '..'), ile = Math.max(1, Math.min(4, require('os').cpus().length));
test('każdą lekcję da się przejechać i zaliczyć', async t => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(DOM, q.url.split('?')[0].replace(/\/$/, '/index.html')), (e, d) => { const x = path.extname(q.url); r.writeHead(e ? 404 : 200, { 'content-type': x === '.js' ? 'text/javascript' : x === '.css' ? 'text/css' : 'text/html; charset=utf-8' }); r.end(e ? '' : d); })).listen(0), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const kol = LEKCJE.map((l, i) => i).filter(i => LEKCJE[i].typ !== 'parking'), wyn = [];
  await Promise.all(Array.from({ length: ile }, async () => { const p = await b.newPage(); if (process.env.TRZY) await p.route(/cdnjs/, r => r.fulfill({ path: process.env.TRZY, contentType: 'text/javascript' })); await p.route(/fonts\.g/, r => r.abort()); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction('window.gotowe', null, { timeout: 60000 }); await p.addScriptTag({ path: path.join(__dirname, 'pilot.js') }); while (kol.length) { const n = kol.shift(); let r; for (let k = 0; k < 3; k++) { r = await p.evaluate(n => pilotLekcja(n, 420), n); r.proby = k + 1; if (r.zal) break; } wyn.push(r); } }));
  await b.close(); srv.close(); for (const r of wyn.sort((a, c) => a.nr - c.nr)) await t.test(`${r.nr}. ${r.n}: ${r.pkt} pkt, ${r.t} s, prób ${r.proby}`, () => assert.ok(r.zal, JSON.stringify(r)));
});
