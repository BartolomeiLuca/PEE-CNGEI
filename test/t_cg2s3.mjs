// Sezione 3 del PP del Capo Gruppo: due percorsi, attività con Branche e Strumenti, rielaborazione, 7 caratteristiche, azioni
import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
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
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false, indirizzi:[]});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:new Date().toISOString(), created_at:new Date().toISOString(), data:dati({obiettivi:[ob('a1', 'Più famiglie nel Gruppo', ['educativa']), ob('a2', 'Rinnovare la sede', ['gestionale']), ob('a3', 'Formare i Capi Unità', ['formativa'])]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, percorsi:[], obiettivi:[{id:'oE', ent:'E', nec:'', testo:'Più collaborazione tra le Unità', idr:[{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-05-01'}]}, {id:'vecchio1', ent:'G', nec:'', testo:'Sede più accogliente', anni:['2026-27'], idr:[{id:'i1', testo:'Due lavori fatti', data:'2027-03-01'}, {id:'i2', testo:'Verbale di collaudo', data:'2027-05-01'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0,200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => shOpen('c1', 0)); await sleep(3500);
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g,' ') : 'NOPANEL');   // WebKit/Firefox non mettono il testo delle <option> in innerText
const fuori = async (nome) => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, nome + ': niente scorrimento orizzontale (' + w + ')'); };

await ev(() => shPP('3')); await sleep(500); let t = await txt();
ok(/Percorso 1 · Educativo/.test(t) && /Percorso 2 · A scelta/.test(t), 'Sez.3 apre con i due percorsi');
ok(await ev(() => __cg.cgPerc().length === 2 && scheda.cg2.percorsi.length === 2), 'dati di prima (percorsi vuoti): i due percorsi nascono a posto');
ok(await ev(() => __cg.cg2() && document.getElementById('panel-pp').querySelectorAll('select').length >= 2), 'due scelte di Obiettivo');
ok(/Da iniziare/.test(await ev(() => document.getElementById('panel-pp').innerText)), 'stato: da iniziare');
ok(await ev(() => __cg.cgStato(3) === 'Da iniziare'), 'cgStato(3) da iniziare');
// Obiettivo educativo
await ev(() => cgPercOb('E', 'oE')); await sleep(300); t = await txt();
ok(/Una attività insieme per Branca/.test(t) && /Questionario finale/.test(t), 'Obiettivo educativo scelto: compaiono gli Indicatori della Sezione 2');
// attività con gesti veri
await P.locator('button', {hasText: '+ Aggiungi un’attività'}).click(); await sleep(400);
ok(await ev(() => __cg.cgPerc()[0].attivita.length === 1), 'aggiungi attività');
await P.locator('[aria-label="Titolo dell’attività"]').first().fill('Caccia al tesoro di Gruppo'); await sleep(200);
ok(await ev(() => __cg.cgPerc()[0].attivita[0].titolo === 'Caccia al tesoro di Gruppo'), 'titolo scritto davvero');
await P.getByLabel('Lupetti e Lupette').first().check(); await sleep(300);
await P.getByLabel('Rover').first().check(); await sleep(300);
ok(await ev(() => JSON.stringify(__cg.cgPerc()[0].attivita[0].rivolta) === '["L","R"]'), 'Branche scelte in ordine L,R');
ok(/stesso momento per tutte le Unità/.test(await txt()), 'con due Branche compare «stesso momento»');
await P.getByLabel(/Si svolge nello stesso momento/).check(); await sleep(200);
ok(await ev(() => __cg.cgPerc()[0].attivita[0].sinc === true), 'momento di Gruppo spuntato');
// Strumenti del Metodo: apro il riquadro dei Lupetti e spunto il primo
await P.locator('details summary', {hasText: /Strumenti del Metodo · Lupetti e Lupette/}).first().click(); await sleep(200);
await P.locator('details:has(> summary:has-text("Strumenti del Metodo · Lupetti")) input[type=checkbox]').first().check(); await sleep(200);
ok(await ev(() => __cg.cgPerc()[0].attivita[0].strum.L.length === 1 && __cg.cgPerc()[0].attivita[0].strum.L[0] === STRUM_BRANCA.L[0][0]), 'Strumento del Metodo spuntato');
ok(/1 scelti/.test(await txt()), 'conteggio strumenti aggiornato senza ridisegnare');
// testi
for(const [f, v] of [['lancio', 'Il Consiglio di Gruppo presenta la mappa'], ['sviluppo', 'Squadre miste cercano gli indizi'], ['conclusione', 'Cerchio finale con le tre Unità']]) await P.locator('textarea[aria-label="' + f[0].toUpperCase() + f.slice(1) + '"]').first().fill(v);
await P.locator('textarea[aria-label="Rielaborazione Lupetti e Lupette"]').fill('Disegniamo il momento più bello');
await P.getByLabel('Emotiva').check(); await sleep(200);
// obiettivo specifico per Unità (facoltativo): una sola Branca scritta, l'altra vuota
await P.locator('textarea[aria-label="Obiettivo specifico Lupetti e Lupette"]').fill('Imparare a cercare indizi insieme'); await sleep(300);
ok(await ev(() => { const a = __cg.cgPerc()[0].attivita[0]; return a.obU.L === 'Imparare a cercare indizi insieme' && a.obU.R === '' && a.obU.E === ''; }), 'obiettivo specifico per Unità: salvato solo per la Branca scritta');
ok(await ev(() => __cg.cgPercOk(__cg.cgPerc()[0])), 'obiettivo specifico facoltativo: il percorso resta pronto anche se Rover vuoto');
// dati vecchi: attività senza il campo si aprono
ok(await ev(() => { const a = scheda.cg2.percorsi[0].attivita[0]; const keep = a.obU; delete a.obU; const r = __cg.cgPerc()[0].attivita[0].obU; const okk = !!r && JSON.stringify(Object.keys(r)) === '["L","E","R"]'; __cg.cgPerc()[0].attivita[0].obU = keep; return okk; }), 'dati vecchi: attività senza obU normalizzata');
await ev(() => { const a = __cg.cgPerc()[0].attivita[0]; cgAttSet(a.id, 'dal', '2027-02-10'); cgAttSet(a.id, 'persone', 'Anna e i Capi Unità'); }); await sleep(200);
ok(await ev(() => { const a = __cg.cgPerc()[0].attivita[0]; return a.lancio.includes('mappa') && a.conclusione.includes('Cerchio') && a.riel.L.includes('Disegniamo') && a.rielTipo.includes('emo'); }), 'Lancio, Sviluppo, Conclusione e rielaborazione di Branca nei dati');
// tre attività in tutto: nessun blocco, nessun avviso rosso con 1 sola
t = await txt();
ok(/1 attività \(le LG ne indicano 3-4\)/.test(t), 'conteggio neutro «le LG ne indicano 3-4»');
ok(!/meno di 3|attenzione|manca/i.test(t.replace(/non ancora:[^·]*/i, '')), 'nessun avviso «meno di 3»');
ok(/non ancora: Esploratori ed Esploratrici/.test(t), 'dice quale Branca non è ancora toccata (senza bloccare)');
await ev(() => { cgAttNew(); cgAttNew(); }); await sleep(300);
ok(await ev(() => __cg.cgPerc()[0].attivita.length === 3), 'tre attività');
await ev(() => { const A = __cg.cgPerc()[0].attivita; A.slice(1).forEach((a, i) => { Object.assign(a, {titolo:'Attività ' + (i + 2), lancio:'l', sviluppo:'s', conclusione:'c', rivolta:['E'], dal:'2027-03-0' + (i + 1), persone:'Capi'}); a.strum.E = ['Legge']; a.rielTipo = ['cogn']; }); shPP('3'); }); await sleep(300);
ok(await ev(() => __cg.cgPercOk(__cg.cgPerc()[0])), 'percorso educativo pronto');
// 7 caratteristiche
await P.locator('summary', {hasText: /Le 7 caratteristiche/}).click(); await sleep(200);
await P.locator('button', {hasText: /^Sì$/}).first().click(); await sleep(300);
ok(await ev(() => __cg.cgPerc()[0].car.nuova && __cg.cgPerc()[0].car.nuova.val === 'si'), '7 caratteristiche: risposta registrata');
// Percorso 2
ok(!await ev(() => __cg.cgPercOk(__cg.cgPerc()[1])), 'percorso 2 non pronto');
await ev(() => cgPercOb('A', 'vecchio1')); await sleep(300);
{ let tt=''; for(let i=0;i<20;i++){ tt = await txt(); if(/Sede più accogliente/.test(tt) && /Due lavori fatti/.test(tt)) break; await sleep(500); } ok(/Sede più accogliente/.test(tt) && /Due lavori fatti/.test(tt), 'percorso 2: Obiettivo e Indicatori dalla Sezione 2'); }
await P.locator('button', {hasText: '+ Aggiungi un’azione'}).click(); await sleep(300);
await P.locator('textarea[aria-label="Azione"]').fill('Tinteggiare la sede');
await ev(() => { const z = __cg.cgPerc()[1].azioni[0]; cgAzSet(z.id, 'dal', '2027-04-01'); cgAzSet(z.id, 'persone', 'Genitori e Capi'); }); await sleep(200);
// avvisi sulle date degli Indicatori (solo avvisi)
await ev(() => shPP('2')); await sleep(600);
let t2 = await txt();
ok(/prima dell’ultima azione del percorso \(01\/04\/2027\)/.test(t2), 'IdR: avviso se la verifica cade prima dell’ultima azione del percorso');
ok((t2.match(/prima dell’ultima azione/g) || []).length === 2, 'IdR: l’avviso compare solo sugli Indicatori anticipati (2027-03-01, uno per Obiettivo: dall’8/12 anche quelli scritti a mano dell’Educativa si vedono), non su quelli del 2027-05-01');
ok(!/fuori dall’anno scout/.test(t2), 'IdR: date dentro l’anno scout 2026-27, nessun avviso di anno');
await ev(() => { cgIdrSet('vecchio1', 'i2', 'data', '2028-01-10'); shPP('2'); }); await sleep(500); t2 = await txt();
ok(/fuori dall’anno scout 2026-27/.test(t2), 'IdR: data nell’anno dopo → avviso di anno');
ok(await ev(() => scheda.cg2.obiettivi.find(o => o.id === 'vecchio1').idr.find(i => i.id === 'i2').data === '2028-01-10'), 'IdR: la data fuori anno resta salvata (solo avviso, nessun blocco)');
await ev(() => { cgIdrSet('vecchio1', 'i2', 'data', '2027-05-01'); }); await sleep(300);
ok(await ev(() => __cg.cgPercOk(__cg.cgPerc()[1])), 'percorso 2 pronto con un’azione semplice');
ok(await ev(() => __cg.cgStato(3) === 'Completata'), 'Sezione 3 completata');
// azione formativa: serve la traccia
await ev(() => { const z = __cg.cgPerc()[1].azioni[0]; cgAzKind(z.id, 'form'); }); await sleep(300);
ok(!await ev(() => __cg.cgPercOk(__cg.cgPerc()[1])), 'azione formativa senza traccia: percorso non più pronto');
{ const tt = await txt(); ok(/Stessa scheda delle attività formative/.test(tt) && /Materiali/i.test(tt), 'azione formativa: scheda come nel Percorso formativo'); }
await ev(() => { const z = __cg.cgPerc()[1].azioni[0]; cgAzTr(z.id, 'lancio', 'a'); cgAzTr(z.id, 'sviluppo', 'b'); cgAzTr(z.id, 'conclusione', 'c'); }); 
ok(await ev(() => __cg.cgPercOk(__cg.cgPerc()[1])), 'con la traccia torna pronto');
// obiettivo tolto dalla Sezione 2: resta il testo
await ev(() => { scheda.cg2.obiettivi = scheda.cg2.obiettivi.filter(o => o.id !== 'vecchio1'); shPP('3'); }); await sleep(300);
ok(/non c’è più nella Sezione 2/.test(await txt()) && /Sede più accogliente/.test(await txt()), 'Obiettivo tolto dalla Sezione 2: avviso e testo conservato');
// check-list con controlli automatici
await ev(() => shPP('c')); await sleep(300); t = await txt();
ok(/3 attività, rielaborazione scritta in \d/.test(t), 'check-list: controllo automatico delle attività (testo aggiornato 8/12: era «Nell’app: …»)');
ok(/Strumenti del Metodo per ogni Branca scelta/.test(t), 'check-list: controllo Strumenti del Metodo');
ok(/tempistica e persone/.test(t), 'check-list: controllo tempistiche e persone');
ok(/Almeno 3 attività \(le LG indicano 3-4\)/.test(t), 'check-list: voce «almeno 3 attività» (9/12: sotto 3 è solo un avviso, niente tetto)');
// home
await ev(() => shPP('0')); await sleep(300);
ok(/percorsi su 2 pronti|Sezione 3/.test(await txt()), 'home: Sezione 3');
await ev(() => shPP('3')); await sleep(300);
await fuori('Sez.3');
// Word: Sezione 3
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportSchedaDocx('prima'))]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const wt = (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Percorso 1 — Educativo/.test(wt) && /Caccia al tesoro di Gruppo/.test(wt) && /Cerchio finale con le tre Unità/.test(wt), 'Word: Percorso 1 con l’attività scritta');
ok(/Lupetti e Lupette: Disegniamo il momento più bello/.test(wt) && /Strumenti del Metodo/.test(wt), 'Word: rielaborazione e Strumenti per Branca');
ok(/nello stesso momento \(momento di Gruppo\)/.test(wt), 'Word: momento di Gruppo');
ok(/Obiettivo specifico per Unità/.test(wt) && /Lupetti e Lupette: Imparare a cercare indizi insieme/.test(wt), 'Word: obiettivo specifico per Unità');
ok(/Percorso 2 — Obiettivo a scelta/.test(wt) && /Tinteggiare la sede/.test(wt) && /Genitori e Capi/.test(wt), 'Word: Percorso 2 con l’azione');
ok(/Le 7 caratteristiche/.test(wt) && /Nuova/.test(wt), 'Word: 7 caratteristiche');
ok(!/Sezione in preparazione nell’app: si compila/.test(wt), 'Word: niente più segnaposto per la Sezione 3');
// salvataggio con tocco vero
const ta = P.locator('#panel-pp textarea').first(); await ta.click(); await P.keyboard.type(' ok'); await sleep(300);
await ev(() => saveData(true)); await sleep(4500);
for(let i=0;i<6 && db.t.pee_archivi[0].updated_at==='2026-10-26T10:00:00Z';i++) await sleep(2000);
const salv = db.t.pee_archivi.find(a => a.id === 'c1').data.scheda.cg2;
ok(salv.percorsi.length === 2 && salv.percorsi[0].attivita.length === 3 && salv.percorsi[0].attivita[0].rivolta.join() === 'L,R' && salv.percorsi[1].azioni.length === 1, 'salvato nel database');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
