import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
// «Dati dal Gruppo» sotto le righe della Sezione 1 del PP del Capo Gruppo: numeri delle Unità, anno scorso, «Porta» con la fonte.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), EL = db.addUser('elena@x.it', 'password123', 'Elena Verdi'), RO = db.addUser('rocco@x.it', 'password123', 'Rocco Neri');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
const pianoRec = {id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:{v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}};
db.t.pee_piani.push(pianoRec);
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:DEV}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1200);
await ev(() => shOpen('c1', 0)); await sleep(3500);
await ev(() => shPP('1')); await sleep(500);
const panel = () => ev(() => document.getElementById('panel-pp').innerText.replace(/\s+/g, ' '));
const fuori = async n => { const r = await ev(() => { const W = window.innerWidth; return {sw:document.documentElement.scrollWidth, W, over:[...document.querySelectorAll('#panel-pp details, #panel-pp button, #panel-pp textarea')].filter(e => e.getBoundingClientRect().right > W + 1).length}; }); ok(r.sw <= r.W + 1 && r.over === 0, n + ': niente fuori schermo (' + r.sw + '/' + r.W + ', ' + r.over + ')'); };


// Piano collegato con due Ascolti chiusi (2025-26 e 2026-27) e Carte con il quadro dei numeri
await ev(() => { scheda.cg2.piano = {id:'g1', titolo:'Piano di Gruppo Pesaro 2', stato:'bozza', obiettivi:[], cambi:[]}; shPP('1'); }); await sleep(600);
db.t.pee_piani_giri.push({id:'gi0', piano_id:'g1', n:1, stato:'chiuso', ritmo:'standard', fase:'giro1', scadenza:'2025-11-30', creato_da:A.id, created_at:'2025-10-05T10:00:00Z', aperto_il:'2025-10-05T10:00:00Z', chiuso_il:'2025-12-01T10:00:00Z', chiusura_tipo:'ordinaria'});
db.t.pee_piani_giri.push({id:'gi1', piano_id:'g1', n:2, stato:'chiuso', ritmo:'standard', fase:'giro1', scadenza:'2026-11-30', creato_da:A.id, created_at:'2026-10-05T10:00:00Z', aperto_il:'2026-10-05T10:00:00Z', chiuso_il:'2026-12-01T10:00:00Z', chiusura_tipo:'ordinaria'});
const mk = (giro, id, u, nome, b, unita, data) => db.t.pee_piani_contributi.push({id, giro_id:giro, piano_id:'g1', autore_id:u.id, autore_nome:nome, autore_branca:b, tipo:'unita', consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data:Object.assign({v:2, unita, b:{}, s:{}, r:{}, edu:[]}, data)});
const qE = {v:1, liv:{P1:7, P2:5, C1:6, S1:4}, occ:{kos:1, man:1, att:2, ult:'2026-11-10'}, per:{n:5, att:12, cl:{costruita:[2, 2, 1]}}, idr:{tot:10, val:6, alti:2}, usc:{sede:20, giorno:3, bivacco:2, campo:1, nott:8, spesa:1500, ragm:22}, st:{n:5, eta:{u30:2, u50:2, o50:1, nd:0}, prof:[], disp:[]}};
mk('gi1', 'c-el', EL, 'Elena Verdi', 'E', 'Reparto Aquile', {n:{tot:24, m:12, f:12, ann:[8, 6, 5, 3], staff:5, ruoli:['CU']}, form:{tot:5, dic:5, c:{for_in:3, for_m:2, for_a:1, for_g:0, nessuna:1}}, q:qE});
mk('gi1', 'c-ro', RO, 'Rocco Neri', 'R', 'Compagnia Alfa', {n:{tot:12, m:6, f:6, ann:[4, 4, 3], staff:3, ruoli:['CC']}});
mk('gi0', 'p-el', EL, 'Elena Verdi', 'E', 'Reparto Aquile', {n:{tot:20, m:10, f:10, ann:[6, 6, 5, 3], staff:4, ruoli:[]}, q:Object.assign({}, qE, {usc:Object.assign({}, qE.usc, {campo:0})})});
// Word del PP del Capo Gruppo: appendice «Il Gruppo in numeri» (le Carte non sono ancora state caricate nella pagina: il Word le legge da solo)
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('prima'))]);
await dl.saveAs('/tmp/cgword.docx'); const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const xml = await z.file('word/document.xml').async('string'); const wt = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Appendice — Il Gruppo in numeri/.test(wt), 'Word: c’è l’appendice «Il Gruppo in numeri»');
ok(/Ascolto 2026-27, chiuso il 01\/12\/2026/.test(wt) && /2 Unità hanno consegnato la Carta/.test(wt), 'Word: fonte e numero di Unità: ' + (wt.match(/Ascolto 2026-27[^.]{0,80}/) || [''])[0]);
ok(/Minima Entità Educativa/.test(wt.slice(wt.indexOf('Appendice'))) && /Minima Entità Formativa/.test(wt.slice(wt.indexOf('Appendice'))) && /Minima Entità Gestionale/.test(wt.slice(wt.indexOf('Appendice'))), 'Word: una tabella per Minima Entità (Educativa, Formativa, Gestionale)');
const ap = wt.slice(wt.indexOf('Appendice — Il Gruppo in numeri'));
ok(/Ragazzi e ragazze[\s\S]{0,120}Reparto Aquile: 24 \(era 20\)/.test(ap) && /Compagnia Alfa: 12/.test(ap) && /\b36\b/.test(ap), 'Word: ragazzi per Unità con «era», totale 36');
ok(/Anno scorso/.test(ap) && /a parità di Unità: 1 su 2/.test(ap) && /↑ \+4 in più/.test(ap), 'Word: colonna «Anno scorso» a parità di Unità (1 su 2), ↑ +4');
ok(/Dimensione rispetto al Regolamento[\s\S]{0,200}nell’intervallo 10-36/.test(ap) && /nell’intervallo 6-18/.test(ap), 'Word: dimensioni sugli intervalli del Regolamento');
ok(/non c’è una media del Gruppo/.test(ap) && !/Livello medio osservato · /.test(ap), 'Word: i livelli osservati si leggono per Unità, senza media del Gruppo (nota sul grafico)');
ok(!/Anna Rossi|Rocco|Elena/.test(ap), 'Word: nessun nome di persona nell’appendice');
ok(!/Professioni|disponibilit/i.test(ap), 'Word: niente professioni né disponibilità degli adulti');
// senza Piano collegato: il Word esce lo stesso, senza appendice
await ev(() => { scheda.cg2.piano = {}; });
const [d2] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('prima'))]);
const z2 = await JSZip.loadAsync(fs.readFileSync(await d2.path())); const w2 = (await z2.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(!/Appendice — Il Gruppo in numeri/.test(w2) && /Progetto Personale - Capo Gruppo del Gruppo 2, Sezione di Pesaro/.test(w2) && /Sezione 1/.test(w2), 'Word senza Piano collegato: nessuna appendice, il resto c’è; intestazione senza nome ma con Gruppo e Sezione');
// 8/12: intestazione «Progetto Personale. Nome - Capo Gruppo [del Gruppo N], Sezione di X» e sottotitolo con data, senza «Generato il»
await ev(() => { scheda.pp.nome = 'Anna Rossi'; });
const [d3] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('completo'))]);
const z3 = await JSZip.loadAsync(fs.readFileSync(await d3.path())); const w3 = (await z3.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const h3 = (await z3.file('word/header1.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Progetto Personale\. Anna Rossi - Capo Gruppo del Gruppo 2, Sezione di Pesaro/.test(w3), 'Word: intestazione con nome, Capo Gruppo, Gruppo e Sezione');
ok(/Progetto Personale di Anna Rossi · versione completa \(Sezioni 1–5\) · \d{1,2} \w+ 20\d\d/.test(w3) && /Sezione 4 —/.test(w3) && /Sezione 5 —/.test(w3) && !/Generato|in preparazione/.test(w3), 'Word completo: sottotitolo «versione completa (Sezioni 1–5) · data», Sezioni 4 e 5 presenti, senza «Generato il» e senza segnaposto');
ok(/Progetto Personale\. Anna Rossi - Capo Gruppo del Gruppo 2/.test(h3), 'Word: anche l’intestazione di pagina porta lo stesso testo');
await ev(() => { scheda.pp.gruppo = 'unico'; });
const [d4] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('prima'))]);
const z4 = await JSZip.loadAsync(fs.readFileSync(await d4.path())); const w4 = (await z4.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/prima consegna \(Sezioni 1–3\)/.test(w4) && !/Sezione 4 —/.test(w4), 'Word prima consegna: Sezioni 1–3, senza la 4 e la 5');
ok(/Progetto Personale\. Anna Rossi - Capo Gruppo, Sezione di Pesaro/.test(w4) && !/Monogruppo\s*·|del Gruppo unico/.test(w4.split('Sezione 1')[0].replace(/Gruppo\s+Monogruppo/, '')), 'Word: Monogruppo → nessuna indicazione del Gruppo nell’intestazione');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
