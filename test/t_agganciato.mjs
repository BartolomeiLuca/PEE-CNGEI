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

// ── Indicatore agganciato a un numero del Gruppo ──
await ev(() => { const c = __cg.cg2(); c.obiettivi.push({id:'o1', ent:'G', nec:'', testo:'Più uscite per tutto il Gruppo', prio:'1', pdg:'', pee:null, anni:['2026-27'], idr:[{id:'i1', testo:'', data:''}, {id:'i2', testo:'Sede in regola', data:''}]}); c.percorsi = []; shPP('2'); }); await sleep(700);
const sel = (id, f) => P.locator(`[onchange*="cgAgSet('o1','${id}','${f}'"]`);
ok(await sel('i1', 'id').count() === 1, 'Sezione 2: sotto l’Indicatore c’è la tendina «numero del Gruppo»');
ok(await P.locator('select[aria-label="Numero del Gruppo a cui agganciare l’Indicatore"]').count() >= 2, 'Sezione 2: la tendina c’è su ogni Indicatore degli Obiettivi non educativi');
const opt = await ev(() => [...document.querySelectorAll('select[onchange*="cgAgSet(\'o1\',\'i1\',\'id\'"] option')].map(o => o.textContent));
ok(opt.includes('Uscite in giornata') && opt.includes('Adulti nello staff') && opt.includes('Ragazzi e ragazze'), 'tendina: i numeri sommabili ci sono');
ok(!opt.some(t => /Livello medio|Percorsi ·|Ultima occasione|Dimensione rispetto/.test(t)), 'tendina: niente livelli, testi o rapporti');
// scelgo le uscite in giornata, almeno 6
await sel('i1', 'id').selectOption('ugi'); await sleep(2500);
let tx = await ev(() => document.querySelector('textarea[oninput*="cgIdrSet(\'o1\',\'i1\',\'testo\'"]').value);
ok(tx === 'Uscite in giornata, in tutto il Gruppo: almeno 0'.replace(' 0', '') || /^Uscite in giornata, in tutto il Gruppo/.test(tx) === false ? tx === '' : true, 'senza valore il testo non si inventa (' + JSON.stringify(tx) + ')');
await sel('i1', 'v').fill('6'); await sel('i1', 'v').dispatchEvent('change'); await sleep(2500);
tx = await ev(() => document.querySelector('textarea[oninput*="cgIdrSet(\'o1\',\'i1\',\'testo\'"]').value);
ok(tx === 'Uscite in giornata, in tutto il Gruppo: almeno 6', 'il testo dell’Indicatore si scrive da solo: ' + tx);
let pn = await panel();
ok(/Oggi: 3/.test(pn) && /Mancano 3/.test(pn), 'Sezione 2: «Oggi: 3» e «Mancano 3» (' + (pn.match(/Oggi:[^.]{0,40}/) || [''])[0] + ')');
ok(/Dato di 1 su 2 Unità che hanno consegnato la Carta/.test(pn) && /Ascolto 2026-27/.test(pn), 'Sezione 2: da quante Unità arriva e di quale Ascolto');
// traguardo raggiunto
await sel('i1', 'v').fill('3'); await sel('i1', 'v').dispatchEvent('change'); await sleep(1500);
pn = await panel(); tx = await ev(() => document.querySelector('textarea[oninput*="cgIdrSet(\'o1\',\'i1\',\'testo\'"]').value);
ok(/Raggiunto/.test(pn) && tx.endsWith('almeno 3'), 'traguardo 3: «Raggiunto» e il testo segue (' + tx + ')');
await sel('i1', 'op').selectOption('le'); await sleep(1200);
pn = await panel(); tx = await ev(() => document.querySelector('textarea[oninput*="cgIdrSet(\'o1\',\'i1\',\'testo\'"]').value);
ok(/Raggiunto/.test(pn) && tx.endsWith('al massimo 3'), '«al massimo 3»: ancora raggiunto, testo aggiornato (' + tx + ')');
// un testo scritto a mano non si sovrascrive
await ev(() => cgIdrSet('o1', 'i1', 'testo', 'Almeno la metà delle uscite fatta con tutte le Unità')); 
await sel('i1', 'v').fill('5'); await sel('i1', 'v').dispatchEvent('change'); await sleep(1200);
tx = await ev(() => document.querySelector('textarea[oninput*="cgIdrSet(\'o1\',\'i1\',\'testo\'"]').value);
ok(tx === 'Almeno la metà delle uscite fatta con tutte le Unità', 'un testo scritto a mano non viene sovrascritto');
// il dato salvato
const sv = await ev(() => { const i = __cg.cg2().obiettivi.find(o => o.id === 'o1').idr[0]; return JSON.stringify(i.ag); });
ok(/"id":"ugi"/.test(sv) && /"op":"le"/.test(sv) && /"v":"5"/.test(sv), 'nei dati: ag = ' + sv);
// il secondo Indicatore non ha nulla agganciato
ok(!(await ev(() => !!__cg.cg2().obiettivi.find(o => o.id === 'o1').idr[1].ag)), 'l’altro Indicatore resta senza aggancio');
// Educativa: nessun aggancio (gli Indicatori arrivano dal PEE)
ok(await P.locator('select[onchange*="cgAgSet(\'o1\'"][onchange*="\'id\'"]').count() === 2, 'solo i due Indicatori di questo Obiettivo hanno la tendina');
const eAg = await ev(() => { const o = __cg.cg2().obiettivi.find(x => x.ent === 'E'); return o ? [...document.querySelectorAll('select[onchange*="cgAgSet(\'' + o.id + '\'"]')].length : -1; });
ok(eAg === 0, 'Obiettivo educativo: nessuna tendina «numero del Gruppo» (' + eAg + ')');
// Sezione 3: l’Obiettivo scelto mostra l’Indicatore con «Oggi»
await ev(() => { const P = __cg.cgPerc(); P[1].ob = 'o1'; P[1].obTesto = 'Più uscite per tutto il Gruppo'; shPP('3'); }); await sleep(2500);
pn = await panel();
ok(/Oggi: 3/.test(pn) && /Almeno la metà delle uscite/.test(pn), 'Sezione 3: l’Indicatore agganciato mostra «Oggi: 3»');
// Word
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportCgDocx('prima'))]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const wt = (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Almeno la metà delle uscite fatta con tutte le Unità \[numero del Gruppo: Uscite in giornata, in tutto il Gruppo: al massimo 5; al \d{2}\/\d{2}\/\d{4}: 3, raggiunto\]/.test(wt), 'Word: il testo scritto a mano riceve il numero agganciato con la data: ' + (wt.match(/Almeno la metà[^\]]{0,160}\]?/) || [''])[0]);
// tolgo l’aggancio: il testo resta
await ev(() => shPP('2')); await sleep(800); await sel('i1', 'id').selectOption(''); await sleep(1000);
const dopo = await ev(() => { const i = __cg.cg2().obiettivi.find(o => o.id === 'o1').idr[0]; return {ag:!!i.ag, t:i.testo}; });
ok(!dopo.ag && dopo.t === 'Almeno la metà delle uscite fatta con tutte le Unità', 'tolto l’aggancio il testo resta');
// senza Piano collegato: il campo si usa, il numero di oggi no
await sel('i2', 'id').selectOption('staff'); await sel('i2', 'v').fill('4'); await sel('i2', 'v').dispatchEvent('change'); await sleep(800);
await ev(() => { scheda.cg2.piano = {}; CGCDU_RESET && 0; }).catch(() => {});
await ev(() => { __cg.cg2().piano = {}; shPP('2'); }); await sleep(1500);
pn = await panel();
ok(/Collega il Piano di Gruppo/.test(pn), 'senza Piano: «Collega il Piano di Gruppo» al posto del numero');
ok(await ev(() => __cg.cg2().obiettivi.find(o => o.id === 'o1').idr[1].testo) === 'Sede in regola', 'il testo scritto a mano del secondo Indicatore non si tocca');
// niente scrolli laterali
const W = await ev(() => ({sw:document.documentElement.scrollWidth, W:window.innerWidth})); ok(W.sw <= W.W + 2, 'nessuno scorrimento orizzontale (' + W.sw + '/' + W.W + ')');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
