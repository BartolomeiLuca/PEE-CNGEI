// «Leggi il percorso»: il Capo Gruppo pubblica nel Piano la copia di sola lettura del suo percorso (4/12)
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
await loginAs(P, base, A); await sleep(1800);
// Piano senza percorso: nessuna scheda
await ev(() => pnOpen('g1')); await sleep(1600); await ev(() => pnSez('pan')); await sleep(500);
ok(await ev(() => !document.getElementById('pn-percg')), 'Piano senza percorso pubblicato: la scheda non compare');
// PP
await ev(() => shOpen('c1', 0)); await sleep(3500); await ev(() => shPP('3')); await sleep(600); let t = await txt();
ok(/Il percorso nel Piano di Gruppo/.test(t) && /Collega il Piano di Gruppo nella Sezione 2/.test(t), 'PP Sez.3: riquadro «Il percorso nel Piano di Gruppo», senza Piano spiega di collegarlo');
await ev(() => cgPianoLink('g1')); for(let i = 0; i < 30; i++){ await sleep(400); if(await ev(() => scheda.cg2.piano.id === 'g1')) break; }
await ev(() => shPP('3')); await sleep(500); t = await txt();
ok(/Pubblica il percorso nel Piano/.test(t) && /non c’è ancora il tuo percorso/.test(t), 'con il Piano collegato: «Pubblica il percorso nel Piano»');
await fuori('Sez.3 con riquadro percorso');
await ev(() => cgPercNelPiano()); for(let i = 0; i < 30; i++){ await sleep(400); if(pct()) break; }
{ const x = pct(); ok(x && x.e.attivita.length === 1 && x.e.attivita[0].titolo === 'Caccia al tesoro di Gruppo' && x.e.attivita[0].lancio === 'Si parte dal fuoco' && x.e.ob.idr.length === 2 && x.e.ob.idr[0].data === '2027-03-01' && x.a.azioni[0].testo === 'Weekend di formazione' && x.a.ob.testo === 'Formare i Capi Unità' && x.da === 'Anna Rossi' && x.aggiornato, 'pubblicato nel Piano: Obiettivi, IdR (testo e data), attività e azioni'); }
{ const j = JSON.stringify(pct()); ok(!/RISERVATA/.test(j) && !/verifica/i.test(Object.keys(pct().e.attivita[0]).join(' ')) && !('car' in pct().e), 'NON pubblicati: verifica dell’attività, 7 caratteristiche, esiti'); }
t = await txt(); ok(/pubblicata il/.test(t) && /È aggiornata/.test(t) && /Aggiorna il percorso nel Piano/.test(t) && /Togli dal Piano/.test(t), 'PP: stato «pubblicata… È aggiornata» e pulsanti «Aggiorna» e «Togli»');
// modifico → copia non aggiornata
await ev(() => cgAttSet('at1', 'conclusione', 'Cerchio finale con le famiglie')); await ev(() => shPP('3')); await sleep(400); t = await txt();
ok(/Dopo hai cambiato qualcosa: aggiorna la copia/.test(t), 'PP: dopo una modifica avvisa che la copia nel Piano è vecchia');
// Piano: lettura
await ev(() => pnOpen('g1')); await sleep(1600); await ev(() => pnSez('pan')); await sleep(500);
ok(await ev(() => { const e = document.getElementById('pn-percg'); return !!e && /Il percorso del Capo Gruppo/i.test(e.innerText) && /Anna Rossi/.test(e.innerText) && /Sola lettura/.test(e.innerText) && /Più collaborazione tra le Unità/.test(e.innerText) && /Una attività insieme per Branca/.test(e.innerText); }), 'Piano (pagina iniziale): scheda «Il percorso del Capo Gruppo» con Obiettivo e IdR');
ok(await ev(() => { const e = document.getElementById('pn-percg'); e.querySelectorAll('details').forEach(d => { d.open = true; }); const t = e.innerText; return /Caccia al tesoro di Gruppo/.test(t) && /Si parte dal fuoco/.test(t) && /Cerchio finale\b/.test(t) && !/con le famiglie/.test(t) && /Il Gioco/.test(t) && /verifica entro 01\/03\/2027/.test(t) && /Weekend di formazione/.test(t); }), 'Piano: attività con Lancio-Sviluppo-Conclusione (la copia è quella pubblicata, non l’ultima modifica) e azioni');
ok(await ev(() => !/RISERVATA/.test(document.getElementById('pn-percg').innerText + document.getElementById('pn-percg').innerHTML)), 'Piano: nessun dato riservato (verifica, caratteristiche)');
await fuori('Piano con scheda del percorso');
// lettore
{ const pb = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}); const Q = pb.page; await loginAs(Q, base, C); await sleep(1800);
  await Q.evaluate(() => pnOpen('g1')); await sleep(1800); await Q.evaluate(() => pnSez('pan')); await sleep(500);
  ok(await Q.evaluate(() => !!document.getElementById('pn-percg') && /Caccia al tesoro/.test(document.getElementById('pn-percg').innerHTML)), 'Lettore del Piano: legge il percorso');
  ok(await Q.evaluate(() => !document.querySelector('#pn-percg button[onclick^="pnPercCgTogli"]')), 'Lettore: nessun pulsante «Togli la copia»');
  await fuori('Lettore', Q); }
// aggiorno la copia
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => shPP('3')); await sleep(500);
await ev(() => cgPercNelPiano()); for(let i = 0; i < 30; i++){ await sleep(400); if(/con le famiglie/.test(JSON.stringify(pct()))) break; }
ok(/con le famiglie/.test(JSON.stringify(pct())), 'Aggiorna il percorso: la copia nel Piano ora ha la modifica');
t = await txt(); ok(/È aggiornata/.test(t), 'PP: di nuovo «È aggiornata»');
// Piano non in bozza
db.t.pee_piani.find(p => p.id === 'g1').stato = 'deliberato'; db.t.pee_piani.find(p => p.id === 'g1').rev++;
{ const prima = JSON.stringify(pct()); await ev(() => cgAttSet('at1', 'conclusione', 'Terza versione')); await ev(() => cgPercNelPiano()); await sleep(900); ok(JSON.stringify(pct()) === prima && /già/i.test(await ev(() => document.getElementById('cg-pn-msg') ? document.getElementById('cg-pn-msg').textContent : '')), 'Piano deliberato: non si pubblica, lo dice'); }
db.t.pee_piani.find(p => p.id === 'g1').stato = 'bozza'; db.t.pee_piani.find(p => p.id === 'g1').rev++;
// togli dal Piano (dal PP)
await ev(() => cgPercTogliDalPiano()); for(let i = 0; i < 30; i++){ await sleep(400); if(!pct()) break; }
ok(!pct() && await ev(() => !scheda.cg2.piano.perc), 'Togli dal Piano: sparisce dal Piano, il PP resta com’è');
ok(await ev(() => scheda.cg2.percorsi[0].attivita[0].titolo === 'Caccia al tesoro di Gruppo' && scheda.cg2.percorsi[0].attivita[0].verifica === 'VERIFICA-RISERVATA-ATTIVITA'), 'il PP non ha perso nulla');
// ripubblico e tolgo dal Piano (lato Piano)
await ev(() => cgPercNelPiano()); for(let i = 0; i < 30; i++){ await sleep(400); if(pct()) break; }
await ev(() => pnOpen('g1')); await sleep(1600); await ev(() => pnSez('pan')); await sleep(500);
await P.locator('#pn-percg button', {hasText:'Togli la copia dal Piano'}).click(); await sleep(3800);
ok(!pct(), 'Dal Piano: «Togli la copia dal Piano» la elimina (salvata)');
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => shPP('2')); await sleep(400); await ev(() => cgPianoAgg()); await sleep(1200);
ok(await ev(() => !scheda.cg2.piano.perc), 'PP: «Aggiorna dal Piano» si accorge che la copia non c’è più');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
