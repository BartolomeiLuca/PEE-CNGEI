// «Leggi il percorso» come collegamento vivo: il Capo Gruppo dà il consenso nel PP, il Piano legge la «vetrina» dal database (4/12)
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({acceptDownloads:true}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'); const C = db.addUser('carla@x.it', 'password123', 'Carla Lettrice'); const B = db.addUser('bruno@x.it', 'password123', 'Bruno Titolare');
db.t.pee_profili.push({user_id:C.id, nome:'Carla', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_piani_membri.push({id:'m1', piano_id:'g1', email:'carla@x.it', ruolo:'lettore', etichetta:'', nome:'Carla', visto_il:new Date().toISOString(), created_at:new Date().toISOString()});
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_profili.push({user_id:B.id, nome:'Bruno', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'3', area_rcdf:'altoadriatico', dashboard:{}});
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false, indirizzi:[]});
const az = (id, o, t, x) => Object.assign({id, ob:o, testo:t, inizio:1, verifica:'ogni', indicatore:'', chi:['cdg'], ref:'', stato:'in_corso', genitori:false}, x || {});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('a1', 'Formare i Capi Unità', ['formativa']), ob('a2', 'Rinnovare la sede', ['gestionale'])], azioni:[az('z1', 'a1', 'Un weekend di formazione interna', {indicatori:[{id:'n1', testo:'Almeno 8 Capi presenti'}, {id:'n2', testo:'Questionario compilato'}], indicatore:'Almeno 8 Capi presenti', mese:'2027-03'}), az('z2', 'a1', 'Affiancamento ai nuovi Capi', {indicatore:'Un tutor per ogni nuovo Capo'}), az('z3', 'a2', 'Raccolta fondi per la sede')]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2', nome:'Anna Rossi'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'oE', ent:'E', nec:'', testo:'Più collaborazione tra le Unità', anni:['2026-27'], idr:[{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-05-01'}]}, {id:'v1', ent:'F', nec:'', testo:'Formare i Capi Unità', anni:['2026-27'], idr:[{id:'i1', testo:'Un corso fatto', data:'2027-03-01'}]}],
    percorsi:[{id:'pe', tipo:'E', ob:'oE', obTesto:'Più collaborazione tra le Unità', car:{x:{val:'si', note:'NOTA-CARATTERISTICA-RISERVATA'}}, attivita:[{id:'at1', titolo:'Caccia al tesoro di Gruppo', rivolta:['L','E','R'], sinc:true, dal:'2027-01-20', persone:'Anna, Marco', strum:{L:['Il Gioco'], E:[], R:[]}, lancio:'Si parte dal fuoco', sviluppo:'Squadre miste', conclusione:'Cerchio finale', rielTipo:['cerchio'], riel:{L:'Disegno', E:'', R:''}, obU:{L:'Collaborare', E:'', R:''}, verifica:'VERIFICA-RISERVATA-ATTIVITA'}]},
      {id:'pa', tipo:'A', ob:'v1', obTesto:'Formare i Capi Unità', azioni:[{id:'az1', testo:'Weekend di formazione', dal:'2027-03-06', persone:'Anna e due Capi', kind:'', tr:{lancio:'', sviluppo:'', conclusione:''}, f:{}}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}, acceptDownloads:true}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
const fuori = async (n, pg) => { const w = await (pg || P).evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, n + ': niente scorrimento orizzontale (' + w + ')'); };
const txt = () => ev(() => document.getElementById('panel-pp') ? document.getElementById('panel-pp').innerText.replace(/\s+/g, ' ') : 'NOPANEL');
const pct = () => db.t.pee_piani.find(p => p.id === 'g1').data.percorsoCG;
const vet = () => { const r = db.t.pee_archivi.find(a => a.id === 'c1'); return (((((r || {}).data || {}).scheda || {}).cg2) || {}).vetrina; };
const toccato = () => P.keyboard.press('Shift');   // il cloud salva solo dopo un gesto vero dell'utente (eventi «trusted»)
const aspetta = async (f, n = 50) => { for(let i = 0; i < n; i++){ if(await f()) return true; await sleep(400); } return false; };
await loginAs(P, base, A); await sleep(1800);
// Piano senza consenso: nessuna scheda
await ev(() => pnOpen('g1')); await sleep(1600); await ev(() => pnSez('pan')); await sleep(500);
ok(await ev(() => !document.getElementById('pn-percg')), 'Piano, nessun consenso: la scheda non compare');
// PP: senza Piano collegato
await ev(() => shOpen('c1', 0)); await sleep(3500); await ev(() => shPP('3')); await sleep(600); let t = await txt();
ok(/Il percorso nel Piano di Gruppo/.test(t) && /Collega il Piano di Gruppo nella Sezione 2/.test(t), 'PP Sez.3: senza Piano spiega di collegarlo');
await ev(() => cgPianoLink('g1')); await aspetta(() => ev(() => scheda.cg2.piano.id === 'g1'), 30);
await ev(() => shPP('3')); await sleep(500); t = await txt();
ok(/Fai leggere il percorso nel Piano/.test(t) && /non è leggibile dal Piano/.test(t) && !/Pubblica il percorso/.test(t), 'con il Piano collegato: «Fai leggere il percorso nel Piano» (niente più copia da pubblicare)');
ok(await ev(() => !scheda.cg2.vetrina), 'senza consenso la vetrina non esiste');
await fuori('Sez.3 con riquadro del percorso');
// consenso
await P.locator('#cg-percpn button', {hasText:'Fai leggere il percorso nel Piano'}).click(); await aspetta(() => ev(() => scheda.cg2.piano.cond === true), 30); await sleep(500);
{ const v = await ev(() => scheda.cg2.vetrina); ok(v && v.e.attivita.length === 1 && v.e.attivita[0].titolo === 'Caccia al tesoro di Gruppo' && v.e.attivita[0].lancio === 'Si parte dal fuoco' && v.e.ob.idr.length === 2 && v.e.ob.idr[0].data === '2027-03-01' && v.a.azioni[0].testo === 'Weekend di formazione' && v.agg, 'consenso: nasce la vetrina con Obiettivo, IdR, attività e azioni'); 
  const j = JSON.stringify(v); ok(!/RISERVATA/.test(j) && !('verifica' in v.e.attivita[0]) && !('car' in v.e) && !('autoreId' in v) && !('da' in v), 'nella vetrina NON ci sono verifica, 7 caratteristiche, esiti, identificativi'); }
await ev(() => shPP('3')); await sleep(400); t = await txt();
ok(/Il percorso è leggibile da chi legge il Piano/.test(t) && /Controlla cosa vede il Piano/.test(t) && /Smetti di condividere/.test(t), 'PP: stato «leggibile» e pulsanti «Controlla» e «Smetti»');
// il cloud riceve la vetrina
ok(await aspetta(() => !!vet(), 60), 'il progetto salvato nel cloud contiene la vetrina');
await ev(() => cgPercVerifica()); await sleep(1200); t = await txt();
ok(/Il Piano ha il tuo percorso, aggiornato il/.test(t), '«Controlla cosa vede il Piano»: il Piano ha il percorso (testo del 6/12)');
// Piano (titolare): lettura
await ev(() => pnOpen('g1')); await sleep(2000); await ev(() => pnSez('pan')); await sleep(600);
ok(await ev(() => { const e = document.getElementById('pn-percg'); return !!e && /Il percorso del Capo Gruppo/i.test(e.innerText) && /Il percorso di Anna Rossi/.test(e.innerText) && /Sola lettura, sempre aggiornato/.test(e.innerText) && /Più collaborazione tra le Unità/.test(e.innerText) && /Una attività insieme per Branca/.test(e.innerText) && /verifica entro 01\/03\/2027/.test(e.innerText); }), 'Piano: scheda «Il percorso di Anna Rossi» con Obiettivo e IdR');
ok(await ev(() => { const e = document.getElementById('pn-percg'); e.querySelectorAll('details').forEach(d => { d.open = true; }); const x = e.innerText; return /Caccia al tesoro di Gruppo/.test(x) && /Si parte dal fuoco/.test(x) && /Weekend di formazione/.test(x); }), 'Piano: attività e azioni leggibili');
ok(await ev(() => !/RISERVATA/.test(document.getElementById('pn-percg').innerText + document.getElementById('pn-percg').innerHTML)), 'Piano: nessun dato riservato');
ok(await ev(() => !document.querySelector('#pn-percg [onclick^="pnPercCgTogli"]')), 'Piano: senza vecchia copia non c’è nessun pulsante «Togli»');
await fuori('Piano con scheda del percorso');
// lettore
{ const pb = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}); const Q = pb.page; await loginAs(Q, base, C); await sleep(1800);
  await Q.evaluate(() => pnOpen('g1')); await sleep(2000); await Q.evaluate(() => pnSez('pan')); await sleep(600);
  ok(await Q.evaluate(() => !!document.getElementById('pn-percg') && /Caccia al tesoro/.test(document.getElementById('pn-percg').innerHTML) && /Il percorso di Anna Rossi/.test(document.getElementById('pn-percg').innerText)), 'Lettore del Piano: legge il percorso');
  await fuori('Lettore', Q); await pb.ctx.close().catch(() => {}); }
// aggiornamento automatico: nessuna pubblicazione
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => shPP('3')); await sleep(500);
await toccato(); await ev(() => cgAttSet('at1', 'conclusione', 'Cerchio finale con le famiglie'));
ok(await aspetta(() => (JSON.stringify(vet() || {}).includes('con le famiglie')), 60), 'una modifica al PP arriva da sola alla vetrina nel cloud (nessun «aggiorna»)');
await ev(() => pnOpen('g1')); await sleep(2000); await ev(() => pnSez('pan')); await sleep(500); await ev(() => pnPercRicarica()); await sleep(900);
ok(await ev(() => { const e = document.getElementById('pn-percg'); e.querySelectorAll('details').forEach(d => { d.open = true; }); return /con le famiglie/.test(e.innerText); }), 'Piano: dopo «Ricarica» vede la modifica');
// revoca del consenso
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => shPP('3')); await sleep(500);
await toccato(); await P.locator('#cg-percpn button', {hasText:'Smetti di condividere'}).click(); await sleep(500);
ok(await ev(() => scheda.cg2.piano.cond === false && !scheda.cg2.vetrina), '«Smetti di condividere»: consenso tolto e vetrina cancellata dal PP');
ok(await aspetta(() => !vet(), 60), 'anche nel cloud la vetrina è sparita');
await ev(() => pnOpen('g1')); await sleep(2000); await ev(() => pnSez('pan')); await sleep(500); await ev(() => pnPercRicarica()); await sleep(900);
ok(await ev(() => !document.getElementById('pn-percg')), 'Piano: tolto il consenso, la scheda sparisce');
// il PP non ha perso nulla
ok(await ev(() => scheda.cg2.percorsi[0].attivita[0].titolo === 'Caccia al tesoro di Gruppo' && scheda.cg2.percorsi[0].attivita[0].verifica === 'VERIFICA-RISERVATA-ATTIVITA'), 'il PP non ha perso nulla');
// scollegare il Piano toglie anche il consenso
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => shPP('3')); await sleep(400);
await ev(() => cgPercCond(true)); await aspetta(() => ev(() => !!scheda.cg2.vetrina), 30);
await ev(() => cgPianoScolla()); await sleep(500);
ok(await ev(() => !scheda.cg2.piano.cond && !scheda.cg2.vetrina && !scheda.cg2.piano.id), 'Scollegare il Piano toglie anche consenso e vetrina');
await ev(() => cgPianoLink('g1')); await aspetta(() => ev(() => scheda.cg2.piano.id === 'g1'), 30);
ok(await ev(() => !scheda.cg2.piano.cond), 'ricollegando il Piano il consenso NON torna da solo');
// ruolo: un collaboratore non può dare il consenso
{ const g = db.t.pee_piani.find(p => p.id === 'g1'); g.owner_id = B.id; g.owner_email = 'bruno@x.it'; db.t.pee_piani_membri.push({id:'m9', piano_id:'g1', email:'anna@x.it', ruolo:'collaboratore', etichetta:'', nome:'Anna', visto_il:now, created_at:now});
  await ev(() => shPP('3')); await sleep(300); await ev(() => cgPercCond(true)); await sleep(1500);
  ok(await ev(() => !scheda.cg2.piano.cond && /titolare o co-titolare/.test(document.getElementById('cg-pn-msg').textContent)), 'Collaboratore del Piano: non può far leggere il percorso, messaggio chiaro');
  g.owner_id = A.id; g.owner_email = 'anna@x.it'; db.t.pee_piani_membri = db.t.pee_piani_membri.filter(m => m.id !== 'm9'); }
// database non aggiornato
db.sqlPercg = false;
await ev(() => shPP('3')); await sleep(300); await ev(() => cgPercCond(true)); await aspetta(() => ev(() => scheda.cg2.piano.cond === true), 30);
await ev(() => cgPercVerifica()); await sleep(1200);
ok(/Manca ancora un aggiornamento del database/.test(await ev(() => document.getElementById('cg-pn-msg').textContent)), 'senza SQL: «Controlla» spiega che manca l’aggiornamento del database');
await ev(() => pnOpen('g1')); await sleep(2000); await ev(() => pnSez('pan')); await sleep(500);
ok(await ev(() => !document.getElementById('pn-percg')), 'senza SQL: il Piano si apre lo stesso, senza la scheda e senza errori');
db.sqlPercg = undefined;
// vecchia copia (build 202612041830): ancora leggibile e rimovibile
{ const g = db.t.pee_piani.find(p => p.id === 'g1'); g.data.percorsoCG = {v:1, anno:'2026-27', da:'Anna Rossi', autoreId:A.id, aggiornato:now, e:{ob:{testo:'Vecchio Obiettivo', ent:'Educativa', idr:[]}, attivita:[{titolo:'Attività della vecchia copia', rivolta:['L'], sinc:false, dal:'', persone:'', strum:{L:[], E:[], R:[]}, lancio:'', sviluppo:'', conclusione:'', rielTipo:[], riel:{L:'', E:'', R:''}, obU:{L:'', E:'', R:''}}]}, a:{ob:null, azioni:[]}}; g.rev++; }
await ev(() => cgPercCond(false)); await sleep(400);
await ev(() => pnOpen('g1')); await sleep(2000); await ev(() => pnSez('pan')); await sleep(600);
ok(await ev(() => { const e = document.getElementById('pn-percg'); return !!e && /Vecchia copia di Anna Rossi/.test(e.innerText) && /non si aggiorna più/.test(e.innerText) && /Attività della vecchia copia/.test(e.innerHTML); }), 'vecchia copia: resta leggibile, con l’avviso che non si aggiorna');
ok(await ev(() => !!document.querySelector('#pn-percg [onclick^="pnPercCgTogli"]')), 'vecchia copia: il titolare ha «Togli la vecchia copia dal Piano»');
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => cgPianoAgg()); await sleep(1500); await ev(() => shPP('3')); await sleep(500);
ok(/vecchia copia/i.test(await txt()), 'PP: avvisa della vecchia copia nel Piano');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
