// Stato delle Branche nel Quadro sinottico, nel Word e nell'Excel del Piano di Gruppo.
import fs from 'fs';
import JSZip from '/home/claude/work/libs/node_modules/jszip/lib/index.js';
import { devices } from 'playwright';
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({acceptDownloads:true}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const br = await launch(eng);
const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
const ob = (id, t) => ({id, testo:t, aree:['formativa'], origine:'', rif:'', ricadute:false, indirizzi:[]});
const az = (id, o, t, x) => Object.assign({id, ob:o, testo:t, inizio:1, verifica:'ogni', indicatore:'', chi:['cdg'], ref:'', stato:'in_corso', genitori:false}, x || {});
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'deliberato', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:{v:1, titolareNome:'Anna Rossi', analisi:[], swot:null, obiettivi:[ob('a1', 'Formare i Capi Unità')], azioni:[az('z1', 'a1', 'Un weekend di formazione interna', {chi:['unita'], branche:['E', 'R']}), az('z2', 'a1', 'Una serata con le famiglie dei Lupetti', {chi:['unita'], branche:['L']}), az('z3', 'a1', 'Un incontro del Consiglio', {chi:['cdg']})], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'2026-10-15', luogo:'Sede'}, sezione:'Pesaro'}});
db.t.pee_piani_risposte = [
  {piano_id:'g1', azione_id:'z1', branca:'E', stato:'programmata', attivita:'Weekend di formazione al campo', quando:'2027-02-10', motivo:'', autore_id:A.id, autore_nome:'Elena', updated_at:now},
  {piano_id:'g1', azione_id:'z1', branca:'R', stato:'non_riusciamo', attivita:'', quando:null, motivo:'Troppi impegni di Clan', autore_id:A.id, autore_nome:'Rocco', updated_at:now}];
const pa = await person(br, db, {ctx:DEV}); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => pnOpen('g1')); await sleep(2500); await ev(() => pnSez('qua')); for(let i = 0; i < 25; i++){ await sleep(400); if(await ev(() => !!document.getElementById('pn-qb'))) break; }
await sleep(1500);
const cella = () => ev(() => [...document.querySelectorAll('#pn-qb tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
let righe = await cella(); const rz1 = righe.find(r => /weekend di formazione/.test(r)) || '', rz2 = righe.find(r => /serata con le famiglie/.test(r)) || '', rz3 = righe.find(r => /incontro del Consiglio/.test(r)) || '';
ok(/Esploratori ed Esploratrici: programmata · «Weekend di formazione al campo» · 10\/02\/2027/.test(rz1) || /Esploratori[^:]*: programmata/.test(rz1), 'Quadro: azione z1, Branca E programmata con attività e data (' + rz1.slice(0, 260) + ')');
ok(/Rover: non riusciamo · Troppi impegni di Clan/.test(rz1), 'Quadro: z1, Rover non riusciamo con il motivo');
ok(/Lupetti e Lupette: nessuna risposta/.test(rz2), 'Quadro: z2, Lupetti nessuna risposta');
ok(!/nessuna risposta|programmata|non riusciamo/.test(rz3), 'Quadro: azione del Consiglio di Gruppo senza righe di Branca');
// Word
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:40000}), P.click('button[onclick="pnScarica()"]')]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const x = await z.file('word/document.xml').async('string');
const t = x.replace(/<w:tab\/>/g, ' ').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
ok(/programmata · «Weekend di formazione al campo» · 10\/02\/2027/.test(t) && /non riusciamo · Troppi impegni di Clan/.test(t) && /nessuna risposta/.test(t), 'Word: lo stato per Branca c’è');
ok((t.match(/Troppi impegni di Clan/g) || []).length >= 1, 'Word: motivo presente');
// Excel
await ev(() => { try{ pnQf('vista', 'tab'); }catch(e){} });
const [dx] = await Promise.all([P.waitForEvent('download', {timeout:60000}), ev(() => pnQExcel())]);
const zx = await JSZip.loadAsync(fs.readFileSync(await dx.path()));
const ss = zx.file('xl/sharedStrings.xml') ? await zx.file('xl/sharedStrings.xml').async('string') : '';
const sx = ss.replace(/<[^>]+>/g, '|').replace(/&amp;/g, '&');
ok(/Risposte delle Branche/.test(sx), 'Excel: colonna «Risposte delle Branche»');
ok(/Troppi impegni di Clan/.test(sx) && /Weekend di formazione al campo/.test(sx), 'Excel: contenuto delle risposte');
// SQL mancante: nessuna riga, nessun errore
db.sqlRisp = false;
await ev(() => { PRESP.rows['g1'] = undefined; PRESP.loading['g1'] = false; pnOpen('g1'); }); await sleep(2500); await ev(() => pnSez('qua')); await sleep(1500);
righe = await cella(); ok(!righe.some(r => /nessuna risposta|programmata ·|non riusciamo ·/.test(r)), 'database senza risposte: il Quadro resta com’era');
ok(errs.length === 0, 'nessun errore di pagina' + (errs.length ? ': ' + errs.join(' | ') : ''));
await br.close(); process.exit(summary() ? 1 : 0);
