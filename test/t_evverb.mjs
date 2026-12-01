// 29/11: dal calendario del piano al verbale: bozza con data, titolo e invitati; il legame resta nell'evento.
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
const U = {}; const prof2 = (k, nome, ruolo) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:'', sezione:'Pesaro', gruppo:['cg'].includes(ruolo) ? 'Pesaro 1' : '', stato:'ok'}); };
prof2('cg', 'Carla CG', 'cg'); prof2('cds', 'Dino Commissario', 'cds');
const mk = async k => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
const G = await mk('cg'); G.P.on('pageerror', e => errs.push('cg: ' + e.message));
await G.ev(() => pnNuovo('gruppo')); await sleep(400); await G.P.click('#pn-n-ok'); await sleep(2200);
await G.ev(() => { pnSez('per'); }); await sleep(600); await G.ev(() => pnPerAdd('cdg')); await sleep(300);
await G.ev(() => { const r = PN.d.persone.cdg[0]; pnPerSet('cdg', r.id, 'nome', 'Gino Neri'); pnPerSet('cdg', r.id, 'mail', 'gino@x.it'); });
await G.ev(() => pnSez('cal')); await sleep(500);
await G.ev(() => pnCalAdd('riunione')); await sleep(400);
await G.ev(() => { const e = PN.d.cal[0]; pnCalSet(e.id, 'titolo', 'Consiglio di dicembre', true); });
const BT = '[id^="vbi-piano-"]';
ok(await G.ev(b => !document.querySelector(b) && /Fissa la data/.test(document.querySelector('.pn-ce').textContent), BT), 'senza data: niente pulsante, solo il suggerimento');
await G.ev(() => { const e = PN.d.cal[0]; pnCalSet(e.id, 'd1', '2026-12-15'); pnCalSet(e.id, 'modo', 'online'); }); await sleep(300);
await G.ev(() => pnCalInvTutti(PN.d.cal[0].id)); await sleep(300);
ok(await G.ev(b => /Scrivi il verbale/.test(document.querySelector(b).textContent), BT), 'con la data: «Scrivi il verbale»');
await G.ev(() => pnCalSet(PN.d.cal[0].id, 'tipo', 'uscita')); await sleep(300);
ok(await G.ev(b => !document.querySelector(b), BT), 'un’uscita non ha il verbale');
await G.ev(() => pnCalSet(PN.d.cal[0].id, 'tipo', 'riunione')); await sleep(300);
// il verbale si scrive DENTRO l'evento
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
ok(await G.ev(() => SH.view === 'piano' && !!document.querySelector('.pn-ce #vbi-host #vb-sintesi')), 'l’editor si apre dentro la scheda dell’evento (non su un’altra pagina)');
ok(await G.ev(() => document.getElementById('vb-partecipanti').value === 'Gino Neri' && document.getElementById('vb-titolo').value === 'Consiglio di dicembre' && document.getElementById('vb-data').value === '2026-12-15' && document.getElementById('vb-tipo').disabled), 'campi già compilati dall’evento; il tipo non si cambia');
ok(db.t.pee_verbali.length === 0, 'finché non salvi non c’è nessun verbale');
ok(await G.ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'nessuno sbordo orizzontale con l’editor aperto');
// il testo sopravvive a un ridisegno del piano
await G.P.fill('#vb-sintesi', 'Si è deciso di fare il campo a luglio.'); await sleep(200);
await G.ev(() => { pnCalSet(PN.d.cal[0].id, 'nota', 'una nota', true); }); await sleep(500);
ok(await G.ev(() => document.getElementById('vb-sintesi') && document.getElementById('vb-sintesi').value === 'Si è deciso di fare il campo a luglio.'), 'il testo scritto sopravvive al ridisegno del piano');
await G.ev(() => document.getElementById('vb-salva').click()); await sleep(1800);
const v = db.t.pee_verbali[0];
ok(db.t.pee_verbali.length === 1 && v.tipo === 'cdg' && v.data === '2026-12-15' && v.titolo === 'Consiglio di dicembre' && v.modalita === 'online' && v.partecipanti === 'Gino Neri' && v.sintesi.includes('campo a luglio') && v.stato === 'bozza', 'bozza salvata: tipo Consiglio di Gruppo, data, titolo, modalità, invitati, testo');
await sleep(400);
ok(db.t.pee_piani[0].data.cal[0].verb === v.id, 'il legame è salvato nel piano');
ok(JSON.stringify(v.presenti_mail) === JSON.stringify(['gino@x.it']), 'chi c’era: l’email di Gino (dalla tabella «Chi fa parte») viaggia con il verbale: ' + JSON.stringify(v.presenti_mail));
ok(await G.ev(() => !document.getElementById('vbi-host') && /Apri il verbale/.test(document.querySelector('[id^="vbi-piano-"]').textContent)), 'dopo il salvataggio: «Apri il verbale»');
// riapro: stesso verbale, nessun doppione
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
ok(await G.ev(() => document.getElementById('vb-sintesi').value.includes('campo a luglio')) && db.t.pee_verbali.length === 1, 'riapre lo stesso verbale, nessun doppione');
// chiudere senza salvare
await G.P.fill('#vb-sintesi', 'testo cambiato'); await G.ev(() => document.getElementById('vb-chiudi').click()); await sleep(600);
ok(await G.ev(() => !document.getElementById('vbi-host')) && db.t.pee_verbali[0].sintesi.includes('campo a luglio'), 'chiudi senza salvare: niente cambia');
// elimina dall'evento
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
await G.ev(() => document.getElementById('vb-del').click()); await sleep(1500);
ok(db.t.pee_verbali.length === 0 && !db.t.pee_piani[0].data.cal[0].verb && await G.ev(b => /Scrivi il verbale/.test(document.querySelector(b).textContent), BT), 'elimina: il verbale sparisce e il legame si scioglie');
// database non ancora aggiornato (colonna dei presenti assente): il salvataggio funziona lo stesso
db.sqlPresenti = false;
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
await G.P.fill('#vb-sintesi', 'Senza colonna dei presenti.'); await G.ev(() => document.getElementById('vb-salva').click()); await sleep(1800);
ok(db.t.pee_verbali.length === 1 && db.t.pee_verbali[0].sintesi === 'Senza colonna dei presenti.' && db.t.pee_verbali[0].presenti_mail.length === 0, 'senza la colonna (SQL non ancora eseguito) il verbale si salva comunque');
ok(await G.ev(() => !/errore|non riuscito/i.test(((document.getElementById('toast') || {}).textContent || ''))), 'nessun errore mostrato');
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
await G.P.fill('#vb-sintesi', 'Di nuovo.'); await G.ev(() => document.getElementById('vb-salva').click()); await sleep(1500);
ok(db.t.pee_verbali[0].sintesi === 'Di nuovo.', 'e un secondo salvataggio (senza più ritentare la colonna) funziona');
await G.ev(b => document.querySelector(b).click(), BT); await sleep(1500);
await G.ev(() => document.getElementById('vb-del').click()); await sleep(1500); db.sqlPresenti = true;
// Sezione: la riunione va al COS, il Consiglio al Consiglio di Sezione
const C = await mk('cds'); C.P.on('pageerror', e => errs.push('cds: ' + e.message));
await C.ev(() => pnNuovo('sezione')); await sleep(400); await C.P.click('#pn-n-ok'); await sleep(2200);
await C.ev(() => pnSez('cal')); await sleep(500);
await C.ev(() => { pnCalAdd('riunione'); pnCalAdd('consiglio'); pnCalAdd('assemblea'); PN.d.cal.forEach((e, i) => pnCalSet(e.id, 'd1', '2027-01-1' + (i + 1))); }); await sleep(500);
ok(await C.ev(b => document.querySelectorAll(b).length, BT) === 2, 'Sezione: Assemblea senza verbale (riunione e consiglio sì)');
await C.ev(b => document.querySelectorAll(b)[0].click(), BT); await sleep(1500);
ok(await C.ev(() => SH.view === 'piano' && SH._verb.ed && SH._verb.ed.tipo === 'cos'), 'Sezione: la riunione apre un verbale del COS, nell’evento');
await C.ev(() => verbInlChiudi()); await sleep(400);
await C.ev(b => document.querySelectorAll(b)[1].click(), BT); await sleep(1500);
ok(await C.ev(() => SH._verb.ed && SH._verb.ed.tipo === 'cosez'), 'Sezione: il Consiglio apre un verbale del Consiglio di Sezione');
ok(errs.length === 0, 'nessun errore di pagina · ' + errs.join(' | '));
await br.close(); process.exit(summary() ? 1 : 0);
