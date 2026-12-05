// Riquadro «Cosa arriva al Gruppo» nella Carta di Unità (5/12): sola lettura, dato per dato presente/manca con rimando.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/'; const br = await launch(engine);
const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const L = db.addUser('luca@x.it', 'password123', 'Luca Titolare'), A = db.addUser('anna@x.it', 'password123', 'Anna Verdi');
db.t.pee_profili.push({user_id:L.id, nome:'Luca Titolare', ruolo:'cg', branca:null, sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_profili.push({user_id:A.id, nome:'Anna Verdi', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
const now = '2026-11-20T10:00:00Z';
db.t.pee_piani.push({id:'g1', owner_id:L.id, owner_email:'luca@x.it', tipo:'gruppo', titolo:'Piano di prova', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:{v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}});
db.t.pee_piani_membri.push({id:'m1', piano_id:'g1', email:'anna@x.it', ruolo:'lettore', etichetta:'Capo Unità', nome:'Anna Verdi', visto_il:null, invitato_da:L.id, created_at:now});
db.t.pee_piani_giri.push({id:'gi1', piano_id:'g1', n:1, stato:'aperto', ritmo:'standard', fase:'giro1', scadenza:'2026-11-30', creato_da:L.id, created_at:now, aperto_il:now, chiuso_il:null, chiusura_tipo:null});
db.t.pee_archivi.push({id:'p1', user_id:A.id, anno:2026, titolo:'Programmazione 2026-27', meta:{mode:'giovani', fascia:'E', tipo:'AN', nome:'Reparto Aquile'},
  data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto Aquile', obs:{P1:7, P2:5, C1:6, S1:4, S2:0}, pris:{P1:true},
    scheda:{tipoProgetto:'AN', priorita:[{ambito:'P', pid:'P1', necessita:'Lavorare in squadra', obiettivi:[0], idr:['a', 'b'], percorso:'', tempistica:''}],
      percorsiExtra:[{percorsoId:'P1', prioritaIdx:0, attivita:[{testo:'Gioco di squadra'}, {testo:''}], checklist:{costruita:{val:'si'}, nuova:{val:'parte'}, educativa:{checked:true}}}, {percorsoId:'C1', prioritaIdx:null, attivita:[{lancio:'x'}], checklist:{costruita:{val:'no'}}}],
      idrRaggiunto:{P1:{0:9, 1:true, 2:3}},
      uscite:{u1:{id:'u1', modello:'sede', ng:1, cr:1, ax:{pres:{rag:20}}}, u2:{id:'u2', modello:'giorno', ng:1, cr:2, ax:{pres:{rag:24}}}, u3:{id:'u3', modello:'campo', ng:4, cr:3, ax:{pres:{rag:22}}}, u4:{id:'u4', modello:'sede', ng:1, cr:4, del:true, ax:{}}},
      pp:{numTot:'24', numPatt:'5', numM:'12', numF:'12', numAnn:['8', '6', '5', '3'], kosDone:{k1:true, k2:false}, occKos:{k1:{data:'2026-11-10'}}, occMan:[{att:'Cerchio', data:'2026-10-20'}, {att:'', data:''}], attOss:{a1:{stato:'svolta', data:'2026-11-15'}, a2:{stato:'prevista', data:'2026-12-20'}},
        staffTab:[{ruolo:'CU', nome:'Anna Verdi', mail:'anna@x.it', eta:'28', prof:'Insegnante', disp:'Un weekend al mese'}, {ruolo:'VCU', nome:'Marco Bianchi', eta:'55', prof:'Infermiere'}, {ruolo:'CC', nome:'Sara Neri', eta:'41'}, {ruolo:'CG', nome:'', eta:'70', prof:'non conta'}]}}}});
const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(2000);
await ev(() => shOpen('p1', 0)); await sleep(3500);
await ev(() => shCdU()); await sleep(1500);
const T = await ev(() => { const s = document.querySelector('#cdu-ar-h'); return s ? s.closest('section').innerText : ''; });
ok(/Cosa arriva al Gruppo/.test(T), 'il riquadro c’è: ' + T.slice(0, 60));
const pos = await ev(() => { const a = document.getElementById('cdu-ar-h'), b = document.getElementById('cdu-h'); return a && b ? !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) : null; });
ok(pos === true, 'è in cima, prima di «Compilala con lo staff»');
ok(/Quanti siete\s*Presente · 24 tra ragazzi e ragazze/.test(T.replace(/\n/g, ' ').replace(/\t/g, ' ')) || /Quanti siete[\s\S]{0,12}Presente[\s\S]{0,10}24 tra ragazzi/.test(T), 'numeri presenti: 24');
ok(/Pattuglie o equipaggi[\s\S]{0,12}Presente[\s\S]{0,6}5 pattuglie/.test(T), 'pattuglie presenti (Reparto)');
ok(/Presente[\s\S]{0,6}12 maschi, 12 femmine/.test(T) && /1° 8, 2° 6, 3° 5, 4° 3/.test(T), 'maschi/femmine e per anno');
ok(/Persone dello staff e ruoli[\s\S]{0,40}3 persone, ruoli: CU, VCU, CC/.test(T), 'staff e ruoli (senza nomi)');
ok(!/Anna|Marco|Bianchi|Neri|Sara/.test(T), 'nel riquadro non compare nessun nome');
ok(/Uscite e riunioni[\s\S]{0,60}Presente/.test(T) && /Indicatori di risultato[\s\S]{0,40}2 scelti, 3 valutati/.test(T), 'uscite e indicatori presenti');
ok(!/Manca/.test(T) || /Manca · si compila in/.test(T), 'se qualcosa manca, c’è il rimando');
// tolgo i numeri: deve passare a «Manca» con il rimando alla pagina giusta
await ev(() => { scheda.pp.numTot = ''; scheda.pp.numM = ''; scheda.pp.numF = ''; scheda.pp.numAnn = ['', '', '', '']; saveDataDebounced(); shCdU(); }); await sleep(1200);
const T2 = (await ev(() => document.getElementById('cdu-ar-h').closest('section').innerText)).replace(/\s+/g, ' ');
ok(/Quanti siete Manca · si compila in «La mia unità»/.test(T2) && /Quanti per anno Manca · si compila in «La mia unità»/.test(T2), 'numeri tolti: Manca + rimando a «La mia unità»: ' + T2.slice(0, 260));
ok(/dati su 17 sono presenti/.test(T2), 'il conteggio dei dati presenti si aggiorna: ' + (T2.match(/\d+ dati su 17/) || [''])[0]);
// sola lettura: nessun campo nel riquadro
const nin = await ev(() => document.getElementById('cdu-ar-h').closest('section').querySelectorAll('input,textarea,select,button').length);
ok(nin === 0, 'è in sola lettura: nessun campo né pulsante');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
