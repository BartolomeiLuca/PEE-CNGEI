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
      pp:{appPdg:'Dal Progetto di Sezione: lavorare sull’inclusione', numTot:'24', numPatt:'5', numM:'12', numF:'12', numAnn:['8', '6', '5', '3'], kosDone:{k1:true, k2:false}, occKos:{k1:{data:'2026-11-10'}}, occMan:[{att:'Cerchio', data:'2026-10-20'}, {att:'', data:''}], attOss:{a1:{stato:'svolta', data:'2026-11-15'}, a2:{stato:'prevista', data:'2026-12-20'}},
        staffTab:[{ruolo:'CU', nome:'Anna Verdi', mail:'anna@x.it', eta:'28', prof:'Insegnante', disp:'Un weekend al mese'}, {ruolo:'VCU', nome:'Marco Bianchi', eta:'55', prof:'Infermiere'}, {ruolo:'CC', nome:'Sara Neri', eta:'41'}, {ruolo:'CG', nome:'', eta:'70', prof:'non conta'}]}}}});
const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(2000);
await ev(() => shOpen('p1', 0)); await sleep(3500);
await ev(() => shCdU()); await sleep(1500);
const det = t => ev(n => { const d = [...document.querySelectorAll('#panel-pp details.pn-det')].find(x => x.querySelector('summary').textContent.trim().startsWith(n)); return d ? {html:d.innerHTML.length, txt:d.textContent.replace(/\s+/g, ' '), li:[...d.querySelectorAll(':scope > ul > li')].map(l => l.textContent.trim())} : null; }, t);
// Contesto Educativo: una sola domanda, con le caratteristiche socio-economiche
const ce = await det('Contesto Educativo');
ok(ce && ce.li.length === 1 && /caratteristiche socio-economiche/.test(ce.li[0]) && !/famiglie/.test(ce.li[0]) && !/numero di adulti/.test(ce.txt), 'ce: una domanda, «caratteristiche socio-economiche»: ' + JSON.stringify(ce && ce.li).slice(0, 120));
// PEE: blocco in sola lettura + domande
const pee = await det('Programmazione Educativa Esperienziale');
ok(pee && /Dalla vostra programmazione \(sola lettura\)/.test(pee.txt), 'pee: blocco in sola lettura');
ok(/Ambiti toccati dalle priorità\s*Personale · non ancora: Comunitario, Spirituale/.test(pee.txt), 'pee: ambiti toccati e non ancora: ' + (pee.txt.match(/Ambiti toccati[^.]{0,80}/) || [''])[0]);
ok(/Personale · /.test(pee.txt) && /Appunti dal Piano di Gruppo e dal Progetto di Sezione/.test(pee.txt) && /lavorare sull’inclusione/.test(pee.txt), 'pee: priorità e Appunti PdG/PdS ricavati');
ok(pee.li.length === 4 && /Ospitate o ospitereste un Rover/.test(pee.li[3]) && !/Quanti Rover del terzo anno/.test(pee.txt), 'pee (Reparto): quattro domande, RIS «ospitate»: ' + pee.li.length);
ok(/Se pensate che un obiettivo possa valere per tutto il Gruppo, scrivetelo/.test(pee.li[2]) && !/State lavorando/.test(pee.txt), 'pee: obiettivo comune facoltativo, niente domanda sul Progetto di Sezione');
ok(await ev(() => !!document.getElementById('cdu-r-pee-p') && !!document.getElementById('cdu-r-pee-n')), 'pee: i campi per scrivere restano');
// Compagnia e Branco: domande RIS diverse (la Carta in sola lettura del form)
const f = br2 => ev(b => cduFormHTML({st:cduVuota(), pre:{br:b, edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}}, fn:'x', px:'z'}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), br2);
const fR = await f('R'), fL = await f('L'), fE = await f('E'), fN = await f('');
ok(/Quanti Rover del terzo anno potrebbero fare il Servizio in Unità/.test(fR) && !/Ospitate o ospitereste/.test(fR), 'Compagnia: «quanti Rover del terzo anno»');
ok(/Ospitate o ospitereste un Rover/.test(fL) && /Ospitate o ospitereste un Rover/.test(fE) && !/Quanti Rover del terzo anno/.test(fL + fE), 'Branco e Reparto: «ospitate»');
ok(/Quanti Rover del terzo anno/.test(fN) && /Ospitate o ospitereste/.test(fN), 'Branca ignota: entrambe le domande');
// pp/pc/ps: due domande
const cnt = (t, x) => t.split(x).length - 1;
ok(cnt(fE, 'Cosa sta funzionando in questo ambito?') === 3 && cnt(fE, 'Di cosa hanno più bisogno ora ragazzi e ragazze? (senza nomi)') === 3 && !/Su cosa lavorate in questo ambito/.test(fE), 'pp, pc, ps: due domande come i due riquadri (3 ambiti)');
// Passaggi: stessa domanda di prima
const pb = await det('Passaggi di Branca');
ok(pb && /Quanti ragazzi e ragazze passano alla Branca successiva a fine anno\?/.test(pb.li[0]), 'pb: domanda invariata');
// Casi particolari: tre domande + avviso nuovo
const cp = await det('Casi particolari');
ok(cp && cp.li.length === 3 && /Scrivete solo il nome, senza cognome/.test(cp.li[0]) && /non la diagnosi/.test(cp.li[1]) && /formazione specifica o un supporto esterno/.test(cp.li[2]), 'cp: tre domande allineate al PP del Capo Gruppo: ' + JSON.stringify(cp && cp.li).slice(0, 200));
ok(/il nome \(senza cognome\) di ragazzi e ragazze e cosa serve fare per accompagnarli; niente diagnosi né dettagli sanitari/.test(cp.txt) && /Non entrano nel Piano né nel Progetto Personale/.test(cp.txt), 'cp: avviso nuovo sui nomi');
// riquadro «Cosa arriva al Gruppo»
const T = (await ev(() => document.getElementById('cdu-ar-h').closest('section').innerText)).replace(/\s+/g, ' ');
ok(/Ambiti toccati dalle priorità Presente · Personale/.test(T) && /Appunti dal Piano di Gruppo e dal Progetto di Sezione Presente · presenti/.test(T) && /dati su 17 sono presenti/.test(T) || /\d+ dati su 17/.test(T), 'riquadro: ambiti toccati e Appunti presenti: ' + (T.match(/\d+ dati su 17/) || [''])[0]);
// dato derivato consegnato
const dv = await ev(() => { const o = cduApplicaDer({v:2, b:{}, s:{}, r:{}}, cduDerivati(cduPre())); return {a:o.appPdg, e:(o.edu || []).length}; });
ok(dv.a === 'Dal Progetto di Sezione: lavorare sull’inclusione' && dv.e === 1, 'la Carta porta gli Appunti PdG/PdS e le priorità: ' + JSON.stringify(dv));
// tolti gli Appunti: spariscono dalla Carta
const dv2 = await ev(() => { scheda.pp.appPdg = ''; const o = cduApplicaDer({v:2, b:{}, s:{}, r:{}, appPdg:'vecchio'}, cduDerivati(cduPre())); return 'appPdg' in o; });
ok(dv2 === false, 'senza Appunti, il dato non resta nella Carta');
// Formativa: fr, fi (blocco dai conteggi o domanda), fp
const g = (b, f) => ev(([b, f]) => cduFormHTML({st:cduVuota(), pre:{br:b, edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}, form:f}, fn:'x', px:'z'}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), [b, f]);
const fF = await g('E', {tot:5, dic:4, c:{for_in:4, for_m:2, for_a:1, for_g:0}}), fG = await g('E', null);
ok(/Come sostenete la crescita nel ruolo di chi è appena arrivato\?/.test(fG) && !/Come accogliete e accompagnate/.test(fG), 'fr: crescita nel ruolo dei neo-inseriti');
ok(/4 persone su 5 hanno indicato la formazione: FOR\.IN 4, FOR\.M 2, FOR\.A 1, FOR\.G 0\. Dato incompleto: mancano 1 persona/.test(fF) && !/A che punto è lo staff nel percorso di formazione/.test(fF), 'fi: con i dati dello staff, blocco con conteggi e senza la prima domanda');
ok(/A che punto è lo staff nel percorso di formazione/.test(fG), 'fi: senza dati, la prima domanda resta');
ok(/non hanno in programma il campo scuola\? Perché\? \(solo i motivi, senza nomi\)/.test(fF) && /Di che supporto avete bisogno dal Gruppo\?/.test(fF) && /verifica e restituzione dopo campi scuola ed eventi formativi\? Funzionano\?/.test(fF), 'fi: campi scuola, Progetto Personale, verifica: allineate alla fonte');
ok(/coordinamenti di Branca regionali e agli eventi nazionali/.test(fG) && /risorse formative online/.test(fG) && /competenze tecniche \(primo soccorso, HACCP…\)\? Chi le ha già\?/.test(fG), 'fp: regionali, risorse online, competenze tecniche');
// Gestionale
const h = (st) => ev(o => cduFormHTML({st:cduVuota(), pre:o, fn:'x', px:'z'}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), st);
const gS = await h({br:'E', edu:null, oss:null, num:{tot:24, m:0, f:0, ann:[], patt:5}, staff:{n:3, ruoli:['CU', 'VCU', 'CC']}, q:{st:{eta:{u30:1, u50:1, o50:0}, prof:['Insegnante'], disp:['Un weekend al mese', 'Estate']}}});
const gN = await h({br:'E', edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}});
ok(/3 persone, ruoli: CU, VCU, CC\. Età indicata per 2 su 3\. 1 professioni e 2 disponibilità indicate\. 1 Vice Capi Reparto con 5 pattuglie \(Regolamento E\.2\.1/.test(gS) && !/Anna|Marco|Insegnante|weekend/.test(gS), 'gr: blocco in sola lettura con conteggi, senza nomi né testi');
ok(/Il numero è adeguato\?/.test(gS) && !/Quante persone adulte ha lo staff/.test(gS), 'gr: con i dati resta solo «Il numero è adeguato?»');
ok(/Quante persone adulte ha lo staff, con quali ruoli, professioni e disponibilità\?/.test(gN), 'gr: senza dati, la domanda intera');
ok(/dei patti chiari con le persone dello staff su impegni e responsabilità/.test(gN) && !/contratti/.test(gN), 'gr: «patti» al posto di «contratti»');
ok(/fondo solidarietà, riduzione quote…\)\? \(senza nomi\)/.test(gN) && /Se c’è una cassa di Gruppo, vi è utile\?/.test(gN) && /Usate fondi di Sezione \(contributo sedi, fondo solidarietà\)\?/.test(gN), 'ge: esempi sulle quote, cassa di Gruppo, fondi di Sezione');
ok(/Vi servono materiali particolari\? Quali sono le priorità\?/.test(gN) && /gestione della sede \(pulizie, manutenzione, accesso\)\?/.test(gN), 'gm e gs: allineate alla fonte');
// Sviluppo
const sN = await h({br:'E', edu:null, oss:null, num:{tot:24, m:12, f:12, ann:[8, 6, 5, 3], patt:5}, staff:{n:0, ruoli:[]}, q:{per:{n:3, att:4, cl:{costruita:[2, 1, 0]}}}});
const sS = await h({br:'E', edu:null, oss:null, num:{tot:40, m:0, f:0, ann:[], patt:0}, staff:{n:0, ruoli:[]}});
const sV = await h({br:'E', edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}});
ok(/24 tra ragazzi e ragazze · nell’intervallo 10-36 del Regolamento \(E\.1\.2\)\. 12 maschi, 12 femmine\. Per anno: 1° 8, 2° 6, 3° 5, 4° 3\. 5 pattuglie/.test(sN), 'sc: blocco con i numeri sull’intervallo del Regolamento');
ok(/Siete cresciuti rispetto all’anno scorso\? Come leggete questi numeri\?/.test(sN) && /distribuzione per età e genere è equilibrata/.test(sN) && !/Quanti siete rispetto agli intervalli/.test(sN), 'sc: con i dati, due domande');
ok(/sopra il massimo di 36 del Regolamento \(E\.1\.2\): ammesso per un breve periodo/.test(sS), 'sc: sopra il massimo, dichiarato senza giudizio');
ok(/Quanti siete rispetto agli intervalli del Regolamento/.test(sV), 'sc: senza dati, la domanda sui numeri resta');
ok(/su 3 percorsi valutati, 2 sì, 1 in parte, 0 no/.test(sN) && !/partecipano attivamente alla co-costruzione/.test(sN), 'sg: co-costruzione dai percorsi, senza domanda');
ok(/partecipano attivamente alla co-costruzione delle attività\?/.test(sV) && /strategie di reclutamento usate o potreste attivare/.test(sV) && /migliorare la ritenzione/.test(sV) && /Come lo misurate\?/.test(sV), 'sg: senza percorsi, la domanda sulla co-costruzione; reclutamento, ritenzione, soddisfazione');
ok(/criticità di sottodimensionamento dello staff/.test(sV) && !/Lo staff è numericamente adeguato/.test(sV) && /strategie di reclutamento di nuovi adulti/.test(sV) && !/pensando di lasciare/.test(sV), 'sa: sottodimensionamento, reclutamento adulti; niente domanda su chi lascia');
ok(/reputazione sul territorio\?/.test(sV) && /newsletter, gruppi WhatsApp, incontri/.test(sV) && /ricambio generazionale a medio termine \(3-5 anni\)/.test(sV), 'se e ss: reputazione, famiglie, ricambio generazionale');
// Territoriale
const tU = await h({br:'E', edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}, q:{usc:{sede:10, giorno:3, bivacco:1, campo:1}}});
const tT = await ev(() => cduFormHTML({st:cduVuota(), pre:{br:'E', edu:null, oss:null, num:null, staff:{n:0, ruoli:[]}}, fn:'x', px:'z'}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
ok(/10 riunioni, 3 uscite in giornata, 1 bivacco, 1 campo/.test(tU) && !/Usate la città per uscite in giornata/.test(tU), 'ti: uscite in giornata dal calendario, senza domanda');
ok(/Usate la città per uscite in giornata ed esplorazione del territorio\?/.test(tT) && /conosciuta e visibile sul territorio\? Ha bisogno di più contatti e visibilità\?/.test(tT) && /Fate almeno due attività all’anno sul territorio\? Quali\?/.test(tT) && /Come integrate il territorio nella programmazione educativa/.test(tT) && /percepita come una risorsa dal territorio/.test(tT), 'ti: senza calendario, domanda sulle uscite; visibilità, due attività, integrazione, risorsa');
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
