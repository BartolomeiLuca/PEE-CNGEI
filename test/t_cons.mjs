// 29/11: Consiglio di Gruppo come tipo di evento; Riunione di Clan (verbale «clan», lo legge tutta la Sezione salvo «Riservato»); traccia di riapertura; Disponibilità con date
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
prof2('cg', 'Carla CG', 'cg', 'Pesaro 1'); prof2('co', 'Cora Coordinatrice', 'coords'); prof2('sn', 'Sam Senior', 'snr'); prof2('cds', 'Dino Commissario', 'cds');
const mk = async k => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
// 1) Capo Gruppo: «Consiglio di Gruppo» tra i tipi di evento → verbale del Consiglio di Gruppo
let S = await mk('cg'); S.P.on('pageerror', e => errs.push('cg: ' + e.message));
await S.ev(() => pnNuovo('gruppo')); await sleep(400); await S.P.click('#pn-n-ok'); await sleep(2200);
await S.ev(() => pnSez('cal')); await sleep(500);
await S.ev(() => pnCalAdd('consiglio')); await sleep(400);
ok(await S.ev(() => [...document.querySelectorAll('.pn-ce select')].some(s => [...s.options].some(o => o.textContent === 'Consiglio di Gruppo'))), 'tra i tipi di evento del Gruppo c’è «Consiglio di Gruppo»');
await S.ev(() => { const e = PN.d.cal[0]; pnCalSet(e.id, 'titolo', 'Consiglio di gennaio', true); pnCalSet(e.id, 'd1', '2027-01-20'); }); await sleep(400);
ok(await S.ev(() => !!document.querySelector('[id^="vbi-piano-"]') && /Scrivi il verbale/.test(document.querySelector('[id^="vbi-piano-"]').textContent)), 'il Consiglio di Gruppo ha «Scrivi il verbale»');
await S.ev(() => document.querySelector('[id^="vbi-piano-"]').click()); await sleep(1500);
ok(await S.ev(() => document.getElementById('vb-tipo').value === 'cdg'), 'il verbale è del tipo «Consiglio di Gruppo»');
await S.pa.ctx.close();
// 2) Coordinatore Senior: Progetto di Clan → Riunione di Clan, riservato, traccia
S = await mk('co'); S.P.on('pageerror', e => errs.push('co: ' + e.message));
await S.ev(() => pnNuovo('clan')); await sleep(400); await S.P.click('#pn-n-ok'); await sleep(2200);
await S.ev(() => pnSez('cal')); await sleep(500);
await S.ev(() => pnCalAdd('consiglio')); await sleep(400);
await S.ev(() => { const e = PN.d.cal[0]; pnCalSet(e.id, 'titolo', 'Riunione di Clan di febbraio', true); pnCalSet(e.id, 'd1', '2027-02-10'); }); await sleep(400);
await S.ev(() => document.querySelector('[id^="vbi-piano-"]').click()); await sleep(1500);
ok(await S.ev(() => document.getElementById('vb-tipo').value === 'clan' && /Riunione di Clan/.test(document.getElementById('vb-tipo').selectedOptions[0].textContent)), 'dal Clan nasce una «Riunione di Clan» (non più «staff»)');
ok(await S.ev(() => /tutta la Sezione/.test(document.getElementById('vb-chi').textContent) && !!document.getElementById('vb-ris')), 'si dice che lo legge tutta la Sezione; c’è «Riservato»');
await S.ev(() => { document.getElementById('vb-sintesi').value = 'Si parla del bivacco di Clan'; verbSet('sintesi', 'Si parla del bivacco di Clan'); verbSet('stato', 'condiviso', true); }); await sleep(200);
await S.ev(() => verbSalva()); await sleep(1500);
ok(db.t.pee_verbali.length === 1 && db.t.pee_verbali[0].tipo === 'clan' && db.t.pee_verbali[0].riservato === false, 'salvato: tipo «clan», non riservato');
await S.pa.ctx.close();
// 3) Senior: lo legge; poi il Coordinatore lo segna Riservato e sparisce
let T = await mk('sn'); T.P.on('pageerror', e => errs.push('sn: ' + e.message));
await T.ev(() => verbOpen()); await sleep(1800);
ok(await T.ev(() => /Riunione di Clan di febbraio/.test(document.body.innerText)), 'il Senior legge la Riunione di Clan');
await T.pa.ctx.close();
db.t.pee_verbali[0].riservato = true;
T = await mk('sn'); T.P.on('pageerror', e => errs.push('sn2: ' + e.message)); await T.ev(() => verbOpen()); await sleep(1800);
ok(await T.ev(() => !/Riunione di Clan di febbraio/.test(document.body.innerText)), 'segnato «Riservato»: il Senior non lo vede');
await T.pa.ctx.close();
// 3b) il Capo Gruppo (non è un Senior, ma il Clan è di tutta la Sezione): riservato no, non riservato sì
T = await mk('cg'); T.P.on('pageerror', e => errs.push('cg2: ' + e.message)); await T.ev(() => verbOpen()); await sleep(1800);
ok(await T.ev(() => !/Riunione di Clan di febbraio/.test(document.body.innerText)), 'segnato «Riservato»: nemmeno il Capo Gruppo lo vede');
await T.pa.ctx.close();
db.t.pee_verbali[0].riservato = false;
T = await mk('cg'); T.P.on('pageerror', e => errs.push('cg3: ' + e.message)); await T.ev(() => verbOpen()); await sleep(1800);
ok(await T.ev(() => /Riunione di Clan di febbraio/.test(document.body.innerText) && /lo legge tutta la Sezione/.test(document.body.innerText)), 'non riservato: lo legge anche il Capo Gruppo');
await T.pa.ctx.close(); db.t.pee_verbali[0].riservato = true;
// 4) Il Commissario lo legge anche se riservato
T = await mk('cds'); T.P.on('pageerror', e => errs.push('cds: ' + e.message)); await T.ev(() => verbOpen()); await sleep(1800);
ok(await T.ev(() => /Riunione di Clan di febbraio/.test(document.body.innerText) && /riservato/.test(document.body.innerText)), 'il Commissario lo legge anche se riservato');
await T.pa.ctx.close();
// 5) Riapertura: approvo, riapro → traccia nel dettaglio
db.t.pee_verbali[0].riservato = false;
S = await mk('co'); S.P.on('pageerror', e => errs.push('co2: ' + e.message)); const id = db.t.pee_verbali[0].id;
await S.ev(() => verbOpen()); await sleep(1800);
db.t.pee_verbali[0].stato = 'approvato'; db.t.pee_verbali[0].approvato_il = '2027-02-12';
await S.ev(() => verbOpen()); await sleep(1500); await S.ev(i => verbApri(i), id); await sleep(300);
ok(await S.ev(() => !!document.getElementById('vb-riapri') && !document.getElementById('vb-riap')), 'approvato: «Riapri per modificare», ancora nessuna traccia');
await S.ev(i => verbRiapri(i), id); await sleep(1500);
ok(await S.ev(() => /Riaperto dopo l’approvazione/.test(document.body.innerText) && /era approvato il/.test(document.getElementById('vb-riap').textContent)), 'dopo la riapertura compare la traccia con il giorno dell’approvazione di prima');
ok(db.t.pee_verbali[0].riaperture.length === 1, 'la traccia è nel database (1)');
await S.pa.ctx.close();
// 6) Disponibilità con date vere
S = await mk('co'); S.P.on('pageerror', e => errs.push('co3: ' + e.message));
await S.ev(() => { const l = document.querySelector('[onclick*="pnOpen("]'); if(l) l.click(); }); await sleep(1800);
await S.ev(() => pnSez('dis')); await sleep(500);
await S.ev(() => pnDisAdd('Persone per i campi estivi')); await sleep(400);
ok(await S.ev(() => !!document.querySelector('[id^="pn-dpd-"]') && document.querySelector('[id^="pn-dpd-"]').type === 'date'), '«Quando» ha le date (calendario)');
await S.ev(() => { const q = PN.d.disp[0]; pnDisSet(q.id, 'da', '2027-07-10'); }); await sleep(300);
await S.ev(() => { const q = PN.d.disp[0]; pnDisSet(q.id, 'a', '2027-07-20'); }); await sleep(300);
await S.ev(() => { const q = PN.d.disp[0]; pnDisSet(q.id, 'qtxt', 'a turno'); });
let q = await S.ev(() => PN.d.disp[0]);
ok(q.quando === 'dal 10 luglio 2027 al 20 luglio 2027 · a turno' || /dal .*2027 al .*2027 · a turno/.test(q.quando), 'il testo «Quando» si compone da solo · ' + q.quando);
await S.ev(() => { const q = PN.d.disp[0]; pnDisSet(q.id, 'a', '2027-07-01'); });
q = await S.ev(() => PN.d.disp[0]); ok(q.da && !q.a || (q.a >= q.da), 'una data di fine prima dell’inizio non resta');
await S.ev(() => { PN.d.disp.push({id:'old', cosa:'Vecchia voce', quanti:'3', quando:'in estate', note:''}); pnRender(); }); await sleep(300);
const vals = await S.ev(() => [...document.querySelectorAll('[aria-label="Quando, a parole"]')].map(i => i.value));
ok(vals.includes('in estate'), 'una voce già scritta con «Quando» a parole resta com’era · ' + JSON.stringify(vals));
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
