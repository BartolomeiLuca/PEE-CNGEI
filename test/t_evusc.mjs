// 29/11: il verbale dentro la Riunione di staff / Pit stop della scheda (tab «Verbale»)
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
const u = db.addUser('cu@x.it', 'password123', 'Ugo CU'); db.t.pee_profili.push({user_id:u.id, nome:'Ugo CU', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const now = '2026-10-20T10:00:00Z';
const us = (id, testo, tipo, data, o) => Object.assign({id, cr:1, testo, modello:'sede', tipo, dest:'staff', ax:{data, pres:{ad:['Ugo CU', 'Vera Vice']}}, prog:{}}, o || {});
db.t.pee_archivi.push({id:'st1', user_id:u.id, anno:2026, titolo:'Staff 2026-27', meta:{mode:'staff', tipo:'AN', vruolo:'cu', sruolo:'CU'}, data:{v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CU', UNIT_NAME:'', scheda:{tipoProgetto:'AN', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'Pesaro 1'}, veste:{ruolo:'cu', branca:'E'}, uscite:{
  r1:us('r1', 'Riunione di staff di gennaio', 'Riunione di staff', '2027-01-09'),
  p1:us('p1', 'Pit stop invernale', 'Pit stop', '2027-02-13'),
  g1:us('g1', 'Serata con i genitori', 'Riunione con i genitori', '2027-03-04'),
  n1:us('n1', 'Riunione senza data', 'Riunione di staff', '')}}}, created_at:now, updated_at:now});
const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); const P = pa.page, ev = (f, a) => P.evaluate(f, a); const errs = []; P.on('pageerror', x => errs.push(x.message));
await P.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(P, base, u); await sleep(2500);
await ev(() => clOpenProject('st1')); await sleep(4000);
await ev(() => { shSec('usc'); uscOpen('r1', 'campo'); }); await sleep(1200);
ok(await ev(() => /Verbale/.test((document.getElementById('usc-tabs') || {}).textContent || '')), 'Riunione di staff: c’è il tab «Verbale»');
await ev(() => uscTab('verb')); await sleep(800);
ok(await ev(() => /Scrivi il verbale/.test((document.getElementById('usc-root') || document.body).textContent)), 'nel tab: «Scrivi il verbale»');
await ev(() => document.querySelector('[id^="vbi-usc-"]').click()); await sleep(1500);
ok(await ev(() => document.getElementById('vb-titolo').value === 'Riunione di staff di gennaio' && document.getElementById('vb-data').value === '2027-01-09' && document.getElementById('vb-partecipanti').value === 'Ugo CU, Vera Vice' && document.getElementById('vb-tipo').disabled), 'editor dentro l’evento: titolo, data e presenti dell’evento');
ok(await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nessuno sbordo orizzontale con l’editor aperto');
await P.fill('#vb-sintesi', 'Si è parlato del campo.'); await sleep(200);
await ev(() => uscRe()); await sleep(600);
ok(await ev(() => !!document.getElementById('vb-sintesi') && document.getElementById('vb-sintesi').value === 'Si è parlato del campo.'), 'il testo sopravvive al ridisegno della scheda');
await ev(() => document.getElementById('vb-salva').click()); await sleep(1800);
const v = db.t.pee_verbali[0];
ok(db.t.pee_verbali.length === 1 && v.tipo === 'staff' && v.data === '2027-01-09' && v.sintesi === 'Si è parlato del campo.', 'verbale di staff salvato');
await sleep(500);
const sv = () => db.t.pee_archivi[0].data.scheda.uscite.r1.verb;
ok(sv() === v.id, 'il legame è salvato nell’evento della scheda');
ok(await ev(() => /Apri il verbale/.test(document.getElementById('usc-root').textContent) && !document.getElementById('vbi-host')), 'poi: «Apri il verbale»');
await ev(() => { uscOpen('p1', 'campo'); }); await sleep(600);
ok(await ev(() => /Verbale/.test(document.getElementById('usc-tabs').textContent)), 'anche il Pit stop ha il verbale');
await ev(() => { uscOpen('g1', 'campo'); }); await sleep(600);
ok(await ev(() => !/Verbale/.test(document.getElementById('usc-tabs').textContent)), 'la riunione con i genitori no');
await ev(() => { uscOpen('n1', 'campo'); }); await sleep(600); await ev(() => uscTab('verb')); await sleep(500);
ok(await ev(() => /Fissa la data/.test(document.getElementById('usc-root').textContent)), 'senza data: «Fissa la data per poter scrivere il verbale»');
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
