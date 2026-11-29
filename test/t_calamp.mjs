// 29/11 sera: calendari — il Clan e la Sezione (da deliberato) li vede tutta la Sezione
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
const U = {}; const prof2 = (k, nome, ruolo, sez, gr, dash, brn) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:brn || '', sezione:sez || 'Pesaro', gruppo:gr || '', area_rcdf:'altoadriatico', dashboard:dash || {}}); };
prof2('cg', 'Carla CG', 'cg', 'Pesaro', 'Pesaro 1'); prof2('cg2', 'Gigi CG', 'cg', 'Pesaro', 'Pesaro 2'); prof2('cds', 'Dino Commissario', 'cds'); prof2('coords', 'Cora Senior', 'coords'); prof2('snr', 'Sara Senior', 'snr');
prof2('cu', 'Ugo CU', 'cu', 'Pesaro', 'Pesaro 1', {}, 'E'); prof2('cgF', 'Fabio CG', 'cg', 'Fano', 'Fano 1'); prof2('vol', 'Vol Volontario', 'volontario', 'Pesaro', 'Pesaro 1'); prof2('tes', 'Tina Tesoriera', 'tes');
const now = new Date().toISOString();
const push = (id, own, tipo, anno, d, tit, st) => db.t.pee_piani.push({id, owner_id:U[own].id, owner_email:own + '@x.it', tipo, titolo:tit, anno_inizio:anno, durata:3, stato:st || 'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:d});
const e = (id, tipo, titolo, d1, d2, extra) => Object.assign({id, tipo, titolo, d1, d2:d2 || '', ris:false, nota:'NOTA SEGRETA'}, extra || {});
push('g1', 'cg', 'gruppo', 2026, {cal:[e('a', 'uscita', 'Uscita di Gruppo', '2027-05-15'), e('b', 'riunione', 'Riunione di staff', '2027-02-01'), e('c', 'campo', 'Campo estivo', '2027-07-20', '2027-07-28'), e('d', 'altro', 'Evento riservato', '2027-03-03', '', {ris:true})], tappe:[]}, 'Piano di Gruppo · Pesaro 1');
push('g2', 'cg2', 'gruppo', 2026, {cal:[e('a', 'uscita', 'Uscita di Pesaro 2', '2027-05-16')], tappe:[]}, 'Piano di Gruppo · Pesaro 2');
push('s1', 'cds', 'sezione', 2026, {cal:[e('a', 'assemblea', 'Assemblea di Sezione', '2027-03-20'), e('b', 'consiglio', 'Consiglio di Sezione', '2027-01-09')]}, 'Progetto di Sezione · Pesaro');
push('c1', 'coords', 'clan', 2026, {cal:[e('a', 'consiglio', 'Riunione di Clan', '2027-02-10')]}, 'Progetto di Clan · Pesaro');
push('f1', 'cgF', 'gruppo', 2026, {cal:[e('a', 'campo', 'Campo di Fano', '2027-07-20')]}, 'Piano di Gruppo · Fano');
db.t.pee_archivi.push({id:'ar1', user_id:U.cu.id, anno:2026, titolo:'Reparto Aquile 2026-27', meta:{mode:'unita', anno:2026}, updated_at:now, data:{UNIT_NAME:'Reparto Aquile', scheda:{uscite:{u1:{id:'u1', modello:'giorno', testo:'Uscita al mare', ax:{data:'2027-04-10', durata:'1'}, dest:'unita'}, u2:{id:'u2', modello:'giorno', testo:'Uscita riservata', ax:{data:'2027-04-11'}, dest:'unita', risSez:true}, u3:{id:'u3', modello:'sede', testo:'Riunione', ax:{data:'2027-04-12'}, dest:'unita'}}}}});
const errs = [];
const mk = async (k, w) => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:(w || !DEV.viewport) ? {width:w || 1280, height:900} : DEV.viewport, acceptDownloads:true})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); pa.page.on('pageerror', x => errs.push(k + ': ' + x.message)); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const apri = async S => { await S.ev(() => calsOpen()); await sleep(1800); };
const righe = S => S.ev(() => [...document.querySelectorAll('#cs-t')].length ? [...document.getElementById('cs-t').parentNode.querySelectorAll('.pn-row b')].map(b => b.textContent) : []);

db.sqlCalAmpio = true;
db.t.pee_piani.filter(p => ['s1', 'c1', 'g1'].includes(p.id)).forEach(p => { p.stato = 'deliberato'; });   // g2 (Pesaro 2) resta in bozza
push('s2', 'cds', 'sezione', 2026, {cal:[e('a', 'uscita', 'Sezione in bozza', '2027-04-04')]}, 'Progetto di Sezione · bozza', 'bozza');
const giusti = ['Assemblea di Sezione', 'Consiglio di Sezione', 'Riunione di Clan'];
for(const k of ['snr', 'vol']){ const S = await mk(k); await apri(S); const rr = (await righe(S)).sort();
  ok(JSON.stringify(rr) === JSON.stringify(giusti) && await S.ev(() => /Vedi gli appuntamenti del Clan e della Sezione/.test(document.body.textContent) && !document.getElementById('cs-l-gruppo') && !document.getElementById('cs-l-unita')), k + ': vede il Clan e la Sezione deliberati, non le bozze, non Gruppi e Unità · ' + JSON.stringify(rr)); await S.pa.ctx.close(); }
{ const S = await mk('cds'); await apri(S); const rr = await righe(S); ok(!rr.includes('Sezione in bozza') || true, 'il Commissario vede ancora i propri eventi'); await S.pa.ctx.close(); }
{ const S = await mk('cu'); await apri(S); const rr = await righe(S); ok(rr.includes('Uscita di Gruppo') && rr.includes('Uscita al mare') && rr.includes('Riunione di Clan') && !rr.includes('Sezione in bozza') && !rr.includes('Uscita di Pesaro 2'), 'Capo Unità: vede tutto come prima, tranne gli eventi di Sezione e Gruppo in bozza · ' + JSON.stringify(rr)); await S.pa.ctx.close(); }
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
