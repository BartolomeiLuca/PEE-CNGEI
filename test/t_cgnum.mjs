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
await ev(() => cgCduCarica(true)); await sleep(1500);
const num = r => ev(r0 => { const d = document.querySelector('[data-cg-num="' + r0 + '"]'); return d ? d.textContent.replace(/\s+/g, ' ').trim() : null; }, r);
const T1 = await num('sc');
ok(T1 && /Dati dal Gruppo \(\d+\) · Ascolto 2026-27, chiuso il 01\/12\/2026/.test(T1), 'sotto «Crescita equilibrata» c’è «Dati dal Gruppo» con la fonte e la data: ' + (T1 || '').slice(0, 90));
ok(/Ragazzi e ragazze[^|]*Reparto Aquile 24 \(era 20\)/.test(T1) && /Compagnia Alfa 12/.test(T1) && /36/.test(T1), 'numeri per Unità, «era» dell’anno scorso, totale 36');
ok(/↑ \+4 in più/.test(T1) && /a parità di Unità \(1 su 2\)/.test(T1), 'confronto con l’anno scorso solo a parità di Unità, dichiarato: ' + (T1.match(/↑[^↓]*parità[^)]*\)/) || [''])[0]);
ok(/Dimensione rispetto al Regolamento/.test(T1) && /24 · nell’intervallo 10-36/.test(T1) && /12 · nell’intervallo 6-18/.test(T1), 'intervalli del Regolamento: Reparto 10-36, Compagnia 6-18');
const T2 = await num('pp');
ok(T2 && /Livello medio osservato · Personale/.test(T2) && /Reparto Aquile 6,0/.test(T2), 'sotto «Sviluppo Personale» il livello medio per Unità: ' + (T2 || '').slice(0, 120));
ok(!/Livello medio osservato · Comunitario/.test(T2 || ''), 'ogni ambito sotto la sua riga');
const T3 = await num('fi');
ok(T3 && /con For\.In/.test(T3) && /Reparto Aquile 3/.test(T3), 'sotto «Formazione istituzionale» i conteggi di formazione');
ok(await num('ce') === null && await num('fr') === null && await num('tt') === null, 'nessun «Dati dal Gruppo» dove non c’è un dato strutturato');
// Porta
const val = id => ev(i => document.getElementById(i).value, id);
await ev(() => document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }));
const before = await val('cg-an-sc-pos');
await P.click('[data-cg-num="sc"] button:has-text("Porta tra gli aspetti positivi")'); await sleep(500);
const after = await val('cg-an-sc-pos');
ok(after.startsWith(before) && /Dati dal Gruppo \(Ascolto 2026-27, chiuso il 01\/12\/2026\):/.test(after) && /· Ragazzi e ragazze: 36 \(Reparto Aquile 24, Compagnia Alfa 12\)/.test(after), 'Porta scrive la fonte e le righe: ' + after.slice(0, 160).replace(/\n/g, ' / '));
ok(/a parità di Unità/.test(after) && /rispetto all’Ascolto 2025-26/.test(after), 'e dice con cosa confronta');
await P.click('[data-cg-num="sc"] button:has-text("Porta tra gli aspetti positivi")'); await sleep(400);
ok(await val('cg-an-sc-pos') === after, 'portare due volte non duplica');
await P.click('[data-cg-num="sc"] button:has-text("Porta tra le necessità")'); await sleep(400);
ok((await val('cg-an-sc-nec')).includes('Dati dal Gruppo'), 'si può portare anche tra le necessità: sceglie il Capo Gruppo');
ok(!/Elena|Rocco/.test(after), 'nessun nome di persone: solo le Unità');
await fuori('dati dal Gruppo');
// senza Ascolto precedente
db.t.pee_piani_giri = db.t.pee_piani_giri.filter(g => g.id !== 'gi0'); await ev(() => cgCduCarica(true)); await sleep(1300);
const T4 = await num('sc'); ok(T4 && !/Rispetto all’anno scorso/.test(T4) && !/era 20/.test(T4), 'primo anno: nessuna colonna di confronto');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
