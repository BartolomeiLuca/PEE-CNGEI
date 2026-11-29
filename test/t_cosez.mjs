// 29/11: tabella del Consiglio di Sezione precompilata dai profili registrati (o a mano)
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const engine = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(engine === 'firefox') delete DEV.isMobile;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine); const db = new FakeDB();
const U = {}; const prof2 = (k, nome, ruolo, gr) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:'', sezione:'Pesaro', gruppo:gr || '', stato:'ok'}); };
prof2('cds', 'Dino Commissario', 'cds'); prof2('cg1', 'Carla CG', 'cg', 'Pesaro 1'); prof2('cg2', 'Gino CG', 'cg', 'Pesaro 2'); prof2('co', 'Cora Coordinatrice', 'coords'); prof2('vc', 'Vera Vice', 'vcds'); prof2('pr', 'Paolo Presidente', 'pres'); prof2('te', 'Tina Tesoriera', 'tes');
const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); const P = pa.page, ev = (f, a) => P.evaluate(f, a); const errs = []; P.on('pageerror', e => errs.push(e.message));
await P.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(P, base, U.cds); await sleep(2200);
await ev(() => pnNuovo('sezione')); await sleep(400); await P.click('#pn-n-ok'); await sleep(2200);
await ev(() => pnSez('per')); await sleep(600);
ok(await ev(() => !!document.getElementById('pn-perda-b-cosez') && !!document.getElementById('pn-perda-b-cos')), 'in «Chi fa parte» c’è «Aggiungi dai profili registrati» per il Consiglio di Sezione e per il COS');
await ev(() => document.getElementById('pn-perda-b-cosez').click()); await sleep(900);
const nomi = await ev(() => [...document.querySelectorAll('#pn-perda-cosez label')].map(l => l.querySelector('b').textContent + (l.querySelector('input').checked ? ' ✓' : '')));
ok(JSON.stringify(nomi.sort()) === JSON.stringify(['Carla CG ✓', 'Cora Coordinatrice ✓', 'Gino CG ✓', 'Paolo Presidente', 'Tina Tesoriera', 'Vera Vice ✓'].sort()), 'elenco dei profili della Sezione: spuntati i ruoli del Consiglio di Sezione · ' + JSON.stringify(nomi));
await ev(() => { const l = [...document.querySelectorAll('#pn-perda-cosez label')].find(x => /Gino/.test(x.textContent)); l.querySelector('input').click(); });   // tolgo Gino
await ev(() => document.getElementById('pn-perda-ok').click()); await sleep(500);
let righe = await ev(() => PN.d.persone.cosez.map(r => r.nome + '|' + r.ruolo + '|' + r.mail));
ok(righe.length === 3 && righe.some(r => /^Carla CG\|Capo Gruppo\|cg1@x.it$/.test(r)) && !righe.some(r => /Gino/.test(r)), 'aggiunte solo le persone spuntate, con nome, ruolo ed email dal profilo · ' + JSON.stringify(righe));
ok(await ev(() => document.querySelectorAll('#pn-per-cosez ~ .pn-per-r, section[aria-labelledby="pn-per-cosez"] .pn-per-r').length === 3), 'le righe compaiono nella tabella');
// a mano resta possibile e non si duplica
await ev(() => pnPerAdd('cosez')); await sleep(300);
ok(await ev(() => PN.d.persone.cosez.length === 4), '«+ Una persona» a mano resta');
await ev(() => document.getElementById('pn-perda-b-cosez').click()); await sleep(900);
const gia = await ev(() => [...document.querySelectorAll('#pn-perda-cosez label')].map(l => l.querySelector('b').textContent));
ok(!gia.includes('Carla CG') && gia.includes('Gino CG'), 'chi è già in tabella non si ripropone');
await ev(() => pnPerDaChiudi()); await sleep(200);
ok(await ev(() => !document.getElementById('pn-perda-cosez')), 'Chiudi richiude l’elenco');
// database senza l'elenco
db.sqlPersone = false; await ev(() => document.getElementById('pn-perda-b-cos').click()); await sleep(800);
ok(await ev(() => /serve l’aggiornamento del database del 25 novembre/.test(document.body.innerText)), 'database non aggiornato: messaggio chiaro, si aggiunge a mano');
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
