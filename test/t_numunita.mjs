// Quadro dei numeri dell’Unità (5/12): ciò che la Carta consegnata porta con sé per i «Numeri del Gruppo» (campo q).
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
      pp:{numTot:'24', numM:'12', numF:'12', numAnn:['8', '6', '5', '3'], kosDone:{k1:true, k2:false}, occKos:{k1:{data:'2026-11-10'}}, occMan:[{att:'Cerchio', data:'2026-10-20'}, {att:'', data:''}], attOss:{a1:{stato:'svolta', data:'2026-11-15'}, a2:{stato:'prevista', data:'2026-12-20'}},
        staffTab:[{ruolo:'CU', nome:'Anna Verdi', mail:'anna@x.it', eta:'28', prof:'Insegnante', disp:'Un weekend al mese'}, {ruolo:'VCU', nome:'Marco Bianchi', eta:'55', prof:'Infermiere'}, {ruolo:'CC', nome:'Sara Neri', eta:'41'}, {ruolo:'CG', nome:'', eta:'70', prof:'non conta'}]}}}});
const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(2000);
await ev(() => shOpen('p1', 0)); await sleep(3500);
const q = await ev(() => cduQuadro());
ok(q && q.v === 1, 'il quadro si calcola dalla programmazione: ' + JSON.stringify(q).slice(0, 120));
ok(q.liv && q.liv.P1 === 7 && q.liv.S1 === 4 && q.liv.S2 === undefined, 'livelli osservati dei percorsi (solo quelli > 0)');
ok(q.occ && q.occ.kos === 1 && q.occ.man === 1 && q.occ.att === 1 && q.occ.ult === '2026-11-15', 'occasioni osservative: 1 KOS, 1 manuale, 1 attività svolta; ultima 15/11: ' + JSON.stringify(q.occ));
ok(q.per && q.per.n === 2 && q.per.att === 2 && q.per.cl.costruita.join() === '1,0,1' && q.per.cl.nuova.join() === '0,1,0' && q.per.cl.educativa.join() === '1,0,0', 'percorsi: 2, attività scritte 2, caratteristiche Sì/In parte/Non ancora: ' + JSON.stringify(q.per));
ok(q.idr && q.idr.tot === 2 && q.idr.val === 3, 'indicatori di risultato: 2 scelti, 3 valutati: ' + JSON.stringify(q.idr));
ok(q.usc && q.usc.sede === 1 && q.usc.giorno === 1 && q.usc.campo === 1 && q.usc.nott === 3 && q.usc.ragm === 22, 'uscite: 1 sede, 1 giorno, 1 campo, 3 notti, media 22 presenti, una cancellata esclusa: ' + JSON.stringify(q.usc));
ok(q.st && q.st.n === 3 && q.st.eta.u30 === 1 && q.st.eta.u50 === 1 && q.st.eta.o50 === 1 && q.st.prof.join() === 'Insegnante,Infermiere' && q.st.disp.join() === 'Un weekend al mese', 'staff: 3 adulti con nome, età, professioni e disponibilità: ' + JSON.stringify(q.st));
ok(!JSON.stringify(q).match(/Anna|Marco|Bianchi|Neri|Sara|non conta/), 'nel quadro non compare nessun nome');
// consegna e aggiornamento automatico
await ev(() => shCdU()); await sleep(1500);
await ev(() => document.querySelectorAll('#panel-pp details.pn-det').forEach(x => { x.open = true; })); await P.fill('#cdu-r-sc-p', 'Sono arrivati sette ragazzi dal Branco'); await sleep(400); await P.click('#cdu-go'); await sleep(1800);
let cu = db.t.pee_piani_contributi.find(c => c.tipo === 'unita');
ok(cu && cu.consegnato && cu.data.q && cu.data.q.liv.P1 === 7 && cu.data.q.usc.campo === 1, 'la Carta consegnata porta il quadro (q)');
ok(cu.autore_branca === 'E', 'e la Branca di chi la consegna');
await ev(() => { scheda.uscite.u5 = {id:'u5', modello:'bivacco', ng:2, cr:5, ax:{pres:{rag:30}}}; saveDataDebounced(); }); await sleep(6000);
cu = db.t.pee_piani_contributi.find(c => c.tipo === 'unita');
ok(cu.data.q.usc.bivacco === 1 && cu.data.q.usc.nott === 4, 'una nuova uscita aggiorna da sola il quadro della Carta consegnata: ' + JSON.stringify(cu.data.q.usc));
db.t.pee_piani_giri[0].stato = 'chiuso';
await ev(() => { scheda.uscite.u6 = {id:'u6', modello:'sede', ng:1, cr:6, ax:{}}; saveDataDebounced(); }); await sleep(6000);
cu = db.t.pee_piani_contributi.find(c => c.tipo === 'unita');
ok(cu.data.q.usc.sede === 1, 'con l’Ascolto chiuso il quadro è fermo (fotografia dell’anno)');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
