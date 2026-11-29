// 29/11: lettura dei piani senza invito: Progetto di Sezione e di Clan a tutta la Sezione (da deliberato), Piano di Gruppo agli adulti del Gruppo (da deliberato, mai le bozze)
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
const U = {}; const prof2 = (k, nome, ruolo, gr, sez) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:['cu','senior'].includes(ruolo) ? 'E' : '', sezione:sez || 'Pesaro', gruppo:gr || '', stato:'ok'}); };
prof2('co', 'Cora Coordinatrice', 'coords'); prof2('co2', 'Carlo Coordinatore', 'coords'); prof2('sn', 'Sam Senior', 'snr'); prof2('cds', 'Dino Commissario', 'cds'); prof2('cg', 'Carla CG', 'cg', 'Pesaro 1'); prof2('cu', 'Ugo CU', 'cu', 'Pesaro 1'); prof2('sis', 'Sofia SiS', 'senior', 'Pesaro 1'); prof2('cu2', 'Uma CU2', 'cu', 'Pesaro 2'); prof2('te', 'Tina Tesoriera', 'tes'); prof2('fa', 'Fabio Fano', 'cu', 'Pesaro 1', 'Fano');
const now = new Date().toISOString(); let n = 0;
const push = (own, tipo, stato, tit, ob) => { const id = '00000000-0000-4000-8000-00000000' + String(++n).padStart(4, '0'); db.t.pee_piani.push({id, owner_id:U[own].id, owner_email:own + '@x.it', tipo, titolo:tit, anno_inizio:2026, durata:3, stato, archivio_id:null, rev:1, updated_at:now, created_at:now, data:{obiettivi:[{id:'o1', testo:ob, aree:[], indirizzi:[]}], analisi:[], azioni:[]}}); return id; };
const idC = push('co', 'clan', 'deliberato', 'PdC aperto', 'Obiettivo del Clan'); push('co', 'clan', 'bozza', 'PdC bozza', 'Non ancora');
const idS = push('cds', 'sezione', 'deliberato', 'PdS aperto', 'Obiettivo di Sezione'); push('cds', 'sezione', 'bozza', 'PdS bozza', 'Non ancora');
const idG = push('cg', 'gruppo', 'deliberato', 'PdG Pesaro 1', 'Obiettivo del Gruppo 1'); push('cg', 'gruppo', 'bozza', 'PdG bozza', 'Non ancora'); push('fa', 'gruppo', 'deliberato', 'PdG Fano', 'Altra Sezione');
const mk = async k => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
const home = async S => S.ev(() => document.getElementById('sh-piani') ? document.getElementById('sh-piani').innerText : '');
// ── database aggiornato ──
db.sqlLettura = true;
let S = await mk('te'); S.P.on('pageerror', e => errs.push('te: ' + e.message)); await sleep(600);
let t = await home(S);
ok(/PdC aperto/.test(t) && /PdS aperto/.test(t) && !/PdC bozza|PdS bozza|PdG/.test(t), 'Tesoriera: legge Progetto di Clan e di Sezione deliberati, non le bozze, non i Piani di Gruppo · ' + t.replace(/\s+/g, ' ').slice(0, 160));
await S.ev(i => pnOpen(i), idC); await sleep(1800);
ok(await S.ev(() => SH.view === 'piano' && PN.ruolo === 'lettore' && /Obiettivo del Clan/.test(document.body.innerText)), 'apre il Progetto di Clan in sola lettura');
ok(await S.ev(() => /Sola lettura/.test(document.getElementById('pn-st').textContent)), 'si legge «Sola lettura»');
await S.ev(() => pnBack()); await sleep(1200); await S.ev(i => pnOpen(i), idS); await sleep(1800);
ok(await S.ev(() => SH.view === 'piano' && PN.ruolo === 'lettore' && /Obiettivo di Sezione/.test(document.body.innerText)), 'apre il Progetto di Sezione in sola lettura');
await S.pa.ctx.close();
// Senior (Rover): legge anche il Progetto di Sezione
S = await mk('sn'); S.P.on('pageerror', e => errs.push('sn: ' + e.message)); await sleep(600); t = await home(S);
ok(/PdC aperto/.test(t) && /PdS aperto/.test(t), 'Senior: legge Progetto di Clan e di Sezione · ' + t.replace(/\s+/g, ' ').slice(0, 120));
await S.pa.ctx.close();
// adulti del Gruppo: Piano di Gruppo
for(const k of ['cu', 'sis']){ S = await mk(k); S.P.on('pageerror', e => errs.push(k + ': ' + e.message)); await sleep(600); t = await home(S);
  ok(/PdG Pesaro 1/.test(t) && !/PdG bozza|PdG Fano/.test(t) && /PdC aperto/.test(t) && /PdS aperto/.test(t), k + ': legge il Piano di Gruppo deliberato del suo Gruppo (non la bozza, non Fano)');
  if(k === 'cu'){ await S.ev(i => pnOpen(i), idG); await sleep(1800); ok(await S.ev(() => SH.view === 'piano' && PN.ruolo === 'lettore' && /Obiettivo del Gruppo 1/.test(document.body.innerText)), 'il Capo Unità apre il Piano di Gruppo in sola lettura'); }
  await S.pa.ctx.close(); }
S = await mk('cu2'); S.P.on('pageerror', e => errs.push('cu2: ' + e.message)); await sleep(600); t = await home(S);
ok(!/PdG/.test(t) && /PdC aperto/.test(t), 'Capo Unità di un altro Gruppo: nessun Piano di Gruppo, ma Sezione e Clan'); await S.pa.ctx.close();
S = await mk('fa'); S.P.on('pageerror', e => errs.push('fa: ' + e.message)); await sleep(600); t = await home(S);
ok(!/PdC aperto|PdS aperto|PdG Pesaro 1/.test(t), 'altra Sezione: non legge niente di Pesaro'); await S.pa.ctx.close();
// il titolare non si vede doppio
S = await mk('cg'); S.P.on('pageerror', e => errs.push('cg: ' + e.message)); await sleep(600);
ok(await S.ev(() => (document.getElementById('sh-piani').innerText.match(/PdG Pesaro 1/g) || []).length === 1), 'il Capo Gruppo vede il proprio Piano una volta sola'); await S.pa.ctx.close();
// ── database NON aggiornato: come prima ──
db.sqlLettura = false;
S = await mk('sn'); S.P.on('pageerror', e => errs.push('sn old: ' + e.message)); await sleep(600); t = await home(S);
ok(/PdC aperto/.test(t) && !/PdS aperto/.test(t), 'senza SQL del 29/11: il Senior legge ancora il Progetto di Clan (come prima), non quello di Sezione'); await S.pa.ctx.close();
S = await mk('te'); S.P.on('pageerror', e => errs.push('te old: ' + e.message)); await sleep(600); t = await home(S);
ok(!/PdC aperto/.test(t), 'senza SQL del 29/11: la Tesoriera non legge il Progetto di Clan'); await S.pa.ctx.close();
// testi
db.sqlLettura = true;
S = await mk('co2'); S.P.on('pageerror', e => errs.push('co2: ' + e.message)); await sleep(600); t = await home(S);
ok(!/i Gruppi non lo vedono/.test(t) && /lo legge tutta la Sezione/.test(t), 'Progetto di Clan: tolta la frase «i Gruppi non lo vedono» · ' + t.replace(/\s+/g, ' ').slice(0, 200)); await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
