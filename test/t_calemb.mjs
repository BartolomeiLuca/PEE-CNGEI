// 29/11: «Tutti i calendari» dentro i progetti (menu del piano e voce nelle schede)
import { devices } from 'playwright';
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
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
const U = {}; const prof2 = (k, nome, ruolo, sez, gr, brn) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:brn || '', sezione:sez || 'Pesaro', gruppo:gr || '', area_rcdf:'altoadriatico', dashboard:{}}); };
prof2('cg', 'Carla CG', 'cg', 'Pesaro', 'Pesaro 1'); prof2('cds', 'Dino Commissario', 'cds'); prof2('cu', 'Ugo CU', 'cu', 'Pesaro', 'Pesaro 1', 'E'); prof2('rover', 'Rita Rover', 'rover', 'Pesaro', 'Pesaro 1', 'R');
const now = new Date().toISOString();
const push = (id, own, tipo, d, tit) => db.t.pee_piani.push({id, owner_id:U[own].id, owner_email:own + '@x.it', tipo, titolo:tit, anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:d});
const e = (id, tipo, titolo, d1) => ({id, tipo, titolo, d1, d2:'', ris:false, nota:'NOTA SEGRETA'});
push('g1', 'cg', 'gruppo', {cal:[e('a', 'uscita', 'Uscita di Gruppo', '2027-03-06')]}, 'Piano di Gruppo · Pesaro 1');
push('s1', 'cds', 'sezione', {cal:[e('a', 'consiglio', 'Consiglio di Sezione', '2027-01-20')]}, 'Progetto di Sezione · Pesaro');
const mk = async k => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
// Commissario: dentro il Progetto di Sezione
let S = await mk('cds'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(id => pnOpen(id), db.t.pee_piani.find(p => p.id === 's1').id); await sleep(2500);
ok(await S.ev(() => !!document.querySelector('#sh-root [onclick*="pnSez(\'cals\')"]')), 'menu del piano: voce «Tutti i calendari»');
await S.ev(() => pnSez('cals')); await sleep(2200);
ok(await S.ev(() => PN.sez === 'cals' && !!document.getElementById('cs-t') && !!document.getElementById('cs-l-sezione') && /Consiglio di Sezione/.test(document.getElementById('sh-root').textContent)), 'il calendario unico è dentro il piano');
ok(await S.ev(() => !document.getElementById('cs-m') && !/NOTA SEGRETA/.test(document.body.textContent)), 'senza riquadro dei piani e senza note');
await S.ev(() => calsLiv('sezione')); await sleep(400);
ok(await S.ev(() => PN.sez === 'cals' && document.getElementById('cs-l-sezione').getAttribute('aria-pressed') === 'false'), 'gli interruttori funzionano restando nel piano');
await S.ev(() => calsVista('tempo')); await sleep(600);
ok(await S.ev(() => PN.sez === 'cals' && !!document.getElementById('cs-tl')), 'la linea del tempo funziona dentro il piano');
await S.ev(() => pnSez('cal')); await sleep(500);
ok(await S.ev(() => PN.sez === 'cal' && !document.getElementById('cs-t')), 'si torna al calendario del piano');
await S.pa.ctx.close();
// Capo Unità: voce nella scheda, sotto «Realizzare»
S = await mk('cu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => shGrp('Realizzare')); await sleep(400);
ok(await S.ev(() => document.querySelectorAll('[onclick*="shCalUni()"]').length >= 1), 'scheda: voce «Tutti i calendari» sotto «Realizzare»');
await S.ev(() => shCalUni()); await sleep(2200);
ok(await S.ev(() => { const p = document.getElementById('panel-pp'); return p && p.classList.contains('active') && !!p.querySelector('#cs-t') && /Uscita di Gruppo/.test(p.textContent); }), 'scheda: il calendario unico si apre nel pannello');
await S.ev(() => calsLiv('gruppo')); await sleep(400);
ok(await S.ev(() => document.getElementById('panel-pp').querySelector('#cs-l-gruppo').getAttribute('aria-pressed') === 'false'), 'scheda: gli interruttori ridisegnano il pannello');
await S.pa.ctx.close();
// Rover: nessuna voce
S = await mk('rover'); await S.ev(() => shGrp('Realizzare')); await sleep(300);
ok(await S.ev(() => document.querySelectorAll('[onclick*="shCalUni()"]').length === 0), 'ruolo senza accesso: nessuna voce');
await S.pa.ctx.close();

// Verbali dentro i progetti
db.t.pee_verbali.push({id:'v-1', owner_id:U.cds.id, tipo:'cosez', data:'2026-12-01', titolo:'Consiglio di dicembre', modalita:'presenza', luogo:'', partecipanti:'', odg:'', sintesi:'Sintesi A', decisioni:'', azioni:[], prossima:null, stato:'condiviso', approvato_il:null, sez:false, created_at:now, updated_at:now});
db.t.pee_verbali.push({id:'v-2', owner_id:U.cds.id, tipo:'staff', data:'2026-11-05', titolo:'Staff del Commissario', modalita:'presenza', luogo:'', partecipanti:'', odg:'', sintesi:'', decisioni:'', azioni:[], prossima:null, stato:'bozza', approvato_il:null, sez:false, created_at:now, updated_at:now});
S = await mk('cds'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(id => pnOpen(id), 's1'); await sleep(2500);
ok(await S.ev(() => !!document.getElementById('pn-sb-vbl')), 'piano: voce «Verbali» nel menu');
await S.ev(() => pnSez('vbl')); await sleep(2000);
let t = await S.ev(() => document.getElementById('sh-root').textContent);
ok(/Consiglio di dicembre/.test(t) && !/Staff del Commissario/.test(t), 'nel Progetto di Sezione: solo i verbali di Sezione (non lo staff)');
ok(await S.ev(() => !!document.getElementById('vbe-nuovo')), 'pulsante «Nuovo verbale»');
await S.ev(() => document.querySelector('.vbe-r button').click()); await sleep(2500);
ok(await S.ev(() => SH.view === 'verbali' && SH._verb.ed && SH._verb.ed.id === 'v-1' && /torna al progetto/.test(document.getElementById('vb-annulla').textContent)), 'l’apertura porta al verbale (bozza propria: editor), con «Annulla e torna al progetto»');
await S.ev(() => document.getElementById('vb-annulla').click()); await sleep(3500);
ok(await S.ev(() => SH.view === 'piano' && PN.sez === 'vbl' && /Consiglio di dicembre/.test(document.getElementById('sh-root').textContent)), '«Torna al progetto» riporta all’elenco dei verbali del piano');
await S.ev(() => document.getElementById('vbe-nuovo').click()); await sleep(2500);
ok(await S.ev(() => SH.view === 'verbali' && SH._verb.ed && !SH._verb.ed.id && SH._verb.ed.tipo === 'cosez'), 'nuovo verbale: editor aperto sul tipo giusto');
await S.pa.ctx.close();
// Scheda dello staff/CU: solo staff
S = await mk('cds'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => shVerb()); await sleep(2000);
t = await S.ev(() => (document.getElementById('panel-pp') || {}).textContent || '');
ok(/Verbali/.test(t) && /Staff del Commissario|Consiglio di dicembre/.test(t), 'scheda: elenco dei verbali nel pannello · ' + t.slice(0, 80));
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
