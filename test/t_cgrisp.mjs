// «Le Branche rispondono al Piano» (4/12 sera): il Capo Unità risponde alle azioni del Piano di Gruppo che nominano la sua Branca; il Piano mostra lo stato per Branca.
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
const engine = _prof ? _prof[0] : _arg; const DEV = Object.assign({acceptDownloads:true}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(engine === 'firefox') delete DEV.isMobile;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/'; const br = await launch(engine);
const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const W = {};
async function entra(chi, nome, ruolo, branca, gruppo){
  const pa = await person(br, db, {ctx:DEV}); const P = pa.page;
  const u = db.addUser(chi + '@x.it', 'password123', nome);
  db.t.pee_profili.push({user_id:u.id, nome, ruolo, branca, sezione:'Pesaro', gruppo, area_rcdf:'altoadriatico', dashboard:{}});
  await loginAs(P, base, u); await sleep(1500);
  W[chi] = {pa, P, u, ev: (f, a) => P.evaluate(f, a), errs:[]}; P.on('pageerror', e => W[chi].errs.push(String(e).slice(0, 200))); return W[chi];
}
const anna = await entra('anna', 'Anna Rossi', 'cg', '', '2'), elena = await entra('elena', 'Elena Verdi', 'cu', 'E', '2'), rocco = await entra('rocco', 'Rocco Neri', 'cu', 'R', '2'), carlo = await entra('carlo', 'Carlo Altro', 'cu', 'E', '3'), lidia = await entra('lidia', 'Lidia Gialli', 'cu', 'L', '2');
const ob = (id, t) => ({id, testo:t, aree:['formativa'], origine:'', rif:'', ricadute:false, indirizzi:[]});
const az = (id, o, t, x) => Object.assign({id, ob:o, testo:t, inizio:1, verifica:'ogni', indicatore:'', chi:['cdg'], ref:'', stato:'in_corso', genitori:false}, x || {});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:anna.u.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:dati({obiettivi:[ob('a1', 'Formare i Capi Unità')], azioni:[az('z1', 'a1', 'Un weekend di formazione interna', {chi:['unita'], branche:['E', 'R']}), az('z2', 'a1', 'Una serata con le famiglie dei Lupetti', {chi:['unita'], branche:['L']}), az('z3', 'a1', 'Affiancamento ai nuovi Capi')]})});
db.t.pee_piani_membri.push({id:'m-el', piano_id:'g1', email:'elena@x.it', ruolo:'lettore', etichetta:'Capo Unità', nome:'Elena Verdi', visto_il:null, invitato_da:anna.u.id, created_at:now});
const GP = () => db.t.pee_piani.find(p => p.id === 'g1');
const R = () => db.t.pee_piani_risposte || [];
const cnt = (w, sel) => w.ev(s => document.querySelectorAll(s).length, sel);
const txt = (w, sel) => w.ev(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const apriPiano = async w => { await w.ev(() => { try{ shGoHome(); }catch(e){} }); await sleep(700); await w.ev(() => pnOpen('g1')); for(let i = 0; i < 25; i++){ await sleep(300); if(await w.ev(() => !!document.getElementById('pn-ob-a1'))) break; }
  await w.ev(() => pnVai('a1')); await sleep(1200); };

// ── 1. Piano in bozza: nessun blocco ──
await apriPiano(anna);
ok(await cnt(anna, '.presp') === 0, 'Piano in bozza: nessun blocco «Risposte delle Branche»');
// deliberato
GP().stato = 'deliberato'; GP().rev++;
await apriPiano(anna);
ok(await cnt(anna, '#presp-z1') === 1 && await cnt(anna, '#presp-z2') === 1 && await cnt(anna, '#presp-z3') === 0, 'Piano deliberato: il blocco compare solo sulle azioni «Unità» con Branche (z1, z2), non su quelle del Consiglio di Gruppo');
let t = await txt(anna, '#presp-z1');
ok(/Esploratori ed Esploratrici: nessuna risposta/.test(t) && /Rover: nessuna risposta/.test(t) && !/Lupetti/.test(t), 'z1: stato per Branca «nessuna risposta» per E e R, non per L');
ok(/Lupetti e Lupette: nessuna risposta/.test(await txt(anna, '#presp-z2')), 'z2: stato per la Branca L');
ok(await cnt(anna, '#presp-z1 button') === 0, 'il Capo Gruppo legge soltanto: nessun pulsante per rispondere');

// ── 2. Il Capo Unità E risponde dalla sua programmazione ──
await elena.ev(() => exStart('PP')); await sleep(3500);
await elena.ev(() => { try{ if(document.querySelector('#g-modal.show .ppb-ask')) _ppbGo(); }catch(e){} }); await sleep(1200);
await elena.ev(() => { window._ctxF = 'pctx'; gGo('1a'); }); await sleep(1500);
for(let i = 0; i < 20 && !(await cnt(elena, '#presp-box #presp-z1')); i++) await sleep(400);
t = await txt(elena, '#presp-box');
ok(/Esploratori ed Esploratrici/.test(t) && /Un weekend di formazione interna/.test(t) && !/serata con le famiglie/.test(t) && !/Affiancamento/.test(t), 'programmazione di E: elenca solo le azioni che nominano la sua Branca');
ok(/Piano di Gruppo Pesaro 2/.test(t) && /Rover: nessuna risposta/.test(t), 'mostra anche lo stato delle altre Branche sulla stessa azione');
await elena.P.locator('#presp-z1 button', {hasText:'Rispondi per la nostra Unità'}).click(); await sleep(400);
ok(await cnt(elena, '#presp-z1 #presp-st') === 1 && await cnt(elena, '#presp-z1 #presp-att') === 1, 'si apre il modulo di risposta (stato e nome dell’attività)');
await elena.P.locator('#presp-z1 button.btn-primary').click(); await sleep(400);
ok(/Scrivi il nome dell’attività/.test(await txt(elena, '#presp-msg')) && R().length === 0, 'senza nome attività: messaggio chiaro, niente salvato');
await elena.P.locator('#presp-att').fill('Caccia ai tesori'); await elena.P.locator('#presp-q').fill('2027-03-14'); await sleep(200);
await elena.P.locator('#presp-z1 button.btn-primary').click(); await sleep(900);
ok(R().length === 1 && R()[0].branca === 'E' && R()[0].stato === 'programmata' && R()[0].attivita === 'Caccia ai tesori' && String(R()[0].quando).slice(0, 10) === '2027-03-14', 'risposta salvata: programmata, attività e data');
t = await txt(elena, '#presp-z1');
ok(/programmata/.test(t) && /Caccia ai tesori/.test(t) && /14\/03\/2027/.test(t) && /Elena Verdi/.test(t) && /Cambia la risposta/.test(t), 'dopo il salvataggio la riga mostra stato, attività, data e chi ha risposto');
// non riusciamo: motivo obbligatorio
await elena.P.locator('#presp-z1 button', {hasText:'Cambia la risposta'}).click(); await sleep(300);
await elena.P.locator('#presp-st').selectOption('non_riusciamo'); await sleep(300);
ok(await cnt(elena, '#presp-mot') === 1 && await cnt(elena, '#presp-att') === 0, '«Non riusciamo»: compare il motivo, sparisce il nome attività');
await elena.P.locator('#presp-z1 button.btn-primary').click(); await sleep(400);
ok(/Scrivi il motivo/.test(await txt(elena, '#presp-msg')) && R()[0].stato === 'programmata', '«Non riusciamo» senza motivo: non salva e lo dice');
await elena.P.locator('#presp-mot').fill('Il Reparto è in campo quel mese'); await elena.P.locator('#presp-z1 button.btn-primary').click(); await sleep(900);
ok(R().length === 1 && R()[0].stato === 'non_riusciamo' && R()[0].attivita === '' && R()[0].quando === null && /Reparto è in campo/.test(R()[0].motivo), 'risposta riscritta (non due righe): non riusciamo con motivo, attività e data svuotate');
const fuori = async (w, n) => { const x = await w.ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(x <= 1, n + ': niente scorrimento orizzontale (' + x + ')'); };
await fuori(elena, 'programmazione di E con le risposte');
// ── 3. Il Piano lo vede ──
await apriPiano(anna);
t = await txt(anna, '#presp-z1');
ok(/Esploratori ed Esploratrici: non riusciamo · Il Reparto è in campo/.test(t) && /Rover: nessuna risposta/.test(t), 'il Piano del Capo Gruppo mostra «non riusciamo» col motivo e le altre Branche senza risposta');
await fuori(anna, 'pagina del Piano con le risposte delle Branche');
ok(!/Caccia ai tesori/.test(await anna.ev(() => document.body.innerText)), 'il Piano non vede la programmazione dell’Unità (solo ciò che è stato scritto come risposta)');
// il Capo Unità E, invitato come lettore, vede il Piano e può rispondere anche da lì
await apriPiano(elena);
ok(await cnt(elena, '#presp-z1 button') >= 1 && await cnt(elena, '#presp-z2 button') === 0, 'dalla pagina del Piano Elena può rispondere per E ma non per la serata dei Lupetti');
// ── 4. Rocco (R): non può toccare la risposta di E, risponde per R ──
await rocco.ev(() => exStart('PP')); await sleep(3500);
await rocco.ev(() => { try{ if(document.querySelector('#g-modal.show .ppb-ask')) _ppbGo(); }catch(e){} }); await sleep(1200);
await rocco.ev(() => { window._ctxF = 'pctx'; gGo('1a'); }); await sleep(1500);
for(let i = 0; i < 20 && !(await cnt(rocco, '#presp-box #presp-z1')); i++) await sleep(400);
t = await txt(rocco, '#presp-box');
ok(/Un weekend di formazione interna/.test(t) && /Esploratori ed Esploratrici: non riusciamo/.test(t) && await cnt(rocco, '#presp-z1 button') === 1, 'Rocco vede la risposta di E, ma ha un solo pulsante: quello per Rover');
const errE = await rocco.ev(async () => { try{ await PIANI.rispondi({piano:'g1', azione:'z1', branca:'E', stato:'fatta', attivita:'Intrusione'}); return ''; }catch(e){ return String(e.message); } });
ok(/Risponde il Capo Unità di questa Branca/.test(errE) && R().filter(r => r.branca === 'E')[0].stato === 'non_riusciamo', 'il database rifiuta la risposta di un Capo Unità per un’altra Branca');
const errZ = await rocco.ev(async () => { try{ await PIANI.rispondi({piano:'g1', azione:'z2', branca:'R', stato:'fatta', attivita:'Serata'}); return ''; }catch(e){ return String(e.message); } });
ok(/non riguarda la tua Branca/.test(errZ), 'il database rifiuta una risposta su un’azione che non nomina la Branca');
await rocco.P.locator('#presp-z1 button', {hasText:'Rispondi per la nostra Unità'}).click(); await sleep(300);
await rocco.P.locator('#presp-st').selectOption('fatta'); await rocco.P.locator('#presp-att').fill('Uscita di formazione'); await rocco.P.locator('#presp-z1 button.btn-primary').click(); await sleep(900);
ok(R().length === 2 && R().find(r => r.branca === 'R').stato === 'fatta', 'Rocco salva «fatta» per Rover; la risposta di E resta intatta');
// togli
await rocco.P.locator('#presp-z1 button', {hasText:'Cambia la risposta'}).click(); await sleep(300);
await rocco.P.locator('#presp-z1 button', {hasText:'Togli la risposta'}).click(); await sleep(900);
ok(R().length === 1 && R()[0].branca === 'E' && /Rover: nessuna risposta/.test(await txt(rocco, '#presp-z1')), '«Togli la risposta»: sparisce solo quella di Rover');
// ── 4b. Lidia (L): vede solo la serata con le famiglie dei Lupetti e risponde per L ──
await lidia.ev(() => exStart('PP')); await sleep(3500);
await lidia.ev(() => { try{ if(document.querySelector('#g-modal.show .ppb-ask')) _ppbGo(); }catch(e){} }); await sleep(1200);
await lidia.ev(() => { window._ctxF = 'pctx'; gGo('1a'); }); await sleep(1500);
for(let i = 0; i < 20 && !(await cnt(lidia, '#presp-box #presp-z2')); i++) await sleep(400);
t = await txt(lidia, '#presp-box');
ok(/Lupetti e Lupette/.test(t) && /serata con le famiglie/.test(t) && !/weekend di formazione/.test(t) && await cnt(lidia, '#presp-z1') === 0, 'programmazione di L: solo l’azione che nomina Lupetti e Lupette');
await lidia.P.locator('#presp-z2 button', {hasText:'Rispondi per la nostra Unità'}).click(); await sleep(300);
await lidia.P.locator('#presp-att').fill('Serata Lupetti e famiglie'); await lidia.P.locator('#presp-z2 button.btn-primary').click(); await sleep(900);
ok(R().some(r => r.azione_id === 'z2' && r.branca === 'L' && r.stato === 'programmata') && R().length === 2, 'Lidia salva «programmata» per L su z2; le altre risposte restano');
const errL = await lidia.ev(async () => { try{ await PIANI.rispondi({piano:'g1', azione:'z1', branca:'L', stato:'fatta', attivita:'X'}); return ''; }catch(e){ return String(e.message); } });
ok(/non riguarda la tua Branca/.test(errL), 'L non può rispondere su un’azione che non la nomina');
// ── 5. Un altro Gruppo non vede nulla ──
await carlo.ev(() => exStart('PP')); await sleep(3500);
await carlo.ev(() => { try{ if(document.querySelector('#g-modal.show .ppb-ask')) _ppbGo(); }catch(e){} }); await sleep(1200);
await carlo.ev(() => { window._ctxF = 'pctx'; gGo('1a'); }); await sleep(2500);
t = await txt(carlo, '#presp-box');
ok(t && /non è ancora deliberato/.test(t) && !/weekend/.test(t), 'un Capo Unità di un altro Gruppo non vede le azioni del Piano');
ok(/Non hai accesso a questo Piano/.test(await carlo.ev(async () => { try{ await PIANI.risposte('g1'); return ''; }catch(e){ return String(e.message); } })), 'e il database gli nega anche la lettura delle risposte');
// ── 6. Database non ancora aggiornato: silenzio ──
db.sqlRisp = false;
await apriPiano(anna);
ok(await cnt(anna, '.presp') === 0, 'senza l’aggiornamento del database: il Piano non mostra nulla e non dà errori');
await elena.ev(() => { PRESP.box = null; PRESP.rows = {}; PRESP.boxAt = 0; gGo('1a'); }); await sleep(2500);
ok(/non sono ancora attive/.test(await txt(elena, '#presp-box') || ''), 'senza l’aggiornamento: nella programmazione dell’Unità un avviso, senza errori');
for(const k of Object.keys(W)) ok(W[k].errs.length === 0, k + ': nessun errore JS ' + W[k].errs.join(' | '));
await br.close(); summary();
process.exit(0);
