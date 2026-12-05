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

const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('prima'))]);
await dl.saveAs('/tmp/graf.docx'); const z = await JSZip.loadAsync(fs.readFileSync('/tmp/graf.docx'));
const xml = await z.file('word/document.xml').async('string'); const wt = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const media = Object.keys(z.files).filter(f => /^word\/media\/.*\.png$/i.test(f));
const sz = []; for(const f of media) sz.push((await z.file(f).async('uint8array')).length);
console.log('immagini:', media.length, sz.join(','));
ok(media.length === 6, 'Word: 6 grafici (5 temi, staff in due) inseriti come immagini (' + media.length + ')');
ok(sz.every(n => n > 12000), 'Word: nessun grafico vuoto (dimensioni ' + sz.join(', ') + ')');
const descr = [...xml.matchAll(/descr="([^"]*)"/g)].map(m => m[1]);
ok(descr.length >= 5 && descr.some(d => /Livello medio osservato per ambito/.test(d)) && descr.some(d => /Reparto Aquile: 1° anno 8/.test(d)), 'Word: testo alternativo a parole su ogni grafico (' + descr.length + ')');
ok(descr.some(d => /Reparto Aquile: 1° anno 8, 2° anno 6, 3° anno 5, 4° anno 3, Annata non indicata 2/.test(d) && /Compagnia Alfa: [^;]*Annata non indicata 1/.test(d)), 'grafico dei ragazzi: la differenza tra il totale e le annate si vede («Annata non indicata»)');
ok(descr.some(d => /Adulti dello staff per fascia d’età/.test(d) && /Reparto Aquile: Sotto i 30 anni 2, 30-49 anni 2, 50 anni e oltre 1/.test(d)), 'grafico dello staff: fasce d’età');
ok(/In sintesi, con i grafici/.test(wt) && /non c’è una media del Gruppo/.test(wt), 'Word: titolo e nota sui livelli («nessuna media del Gruppo»)');
const ap = wt.slice(wt.indexOf('Appendice — Il Gruppo in numeri'));
ok(!/Livello medio osservato · /.test(ap) && !/Adulti sotto i 30 anni/.test(ap) && !/Percorsi · /.test(ap) && !/In giornata|Uscite in giornata/.test(ap.replace(/Dato[\s\S]{0,0}/, '')), 'tabelle: le righe che hanno il grafico non si ripetono');
ok(/Ragazzi e ragazze[\s\S]{0,160}Reparto Aquile: 24 \(era 20\)/.test(ap) && /Dimensione rispetto al Regolamento/.test(ap), 'tabelle: restano totali con «era», Regolamento e il resto');
ok(!/Anna Rossi|Rocco|Elena/.test(ap), 'nessun nome di persona');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
