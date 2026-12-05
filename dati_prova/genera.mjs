// Genera lo script SQL dei dati di PROVA (fittizi) e il file JSON usato dai test. Uso: node genera.mjs
import fs from 'fs';
const TIT_PIANO = 'PROVA · Piano di Gruppo (fittizio)', TIT_PP = 'PROVA · PP del Capo Gruppo (fittizio)';
const uid = (() => { let n = 0; return p => p + (++n); })();
const ob = (id, testo, aree, origine, rif, ricadute) => ({id, testo, aree, origine: origine || '', rif: rif || '', ricadute: !!ricadute, indirizzi: []});
const az = (id, o, testo, x) => Object.assign({id, ob: o, testo, inizio: 1, verifica: 'ogni', indicatore: '', indicatori: [], chi: [], ref: '', stato: 'da_iniziare', genitori: false, tipo: 'una', mese: ''}, x, {
  indicatori: (x.ind || []).map((t, k) => ({id: id + '_i' + k, testo: t})), indicatore: (x.ind || [])[0] || ''});
const piano = {
  v: 1, titolareNome: 'Capo Gruppo di prova', sezione: 'Prova', gruppo: 'Prova',
  analisi: [
    {id: 'an1', titolo: 'Numeri del Gruppo', testo: 'Tre Unità: un Branco di 24 Lupetti e Lupette, un Reparto di 22 Esploratori ed Esploratrici, un Clan di 11 Rover. Staff complessivo di 12 persone, 4 appena arrivate.'},
    {id: 'an2', titolo: 'Passaggi di branca', testo: 'Ogni anno perdiamo almeno due persone al passaggio dal Branco al Reparto. Le Unità non si parlano prima del passaggio.'},
    {id: 'an3', titolo: 'Formazione degli adulti', testo: 'Metà dello staff non ha ancora fatto un campo scuola. Le persone appena arrivate non sanno a chi chiedere.'},
    {id: 'an4', titolo: 'Sede e materiali', testo: 'La sede ha un’infiltrazione nel locale del Reparto. Non esiste un inventario dei materiali.'}],
  swot: null,
  obiettivi: [
    ob('a1', 'Rendere più fluidi i passaggi di branca', ['educativa'], 'unita', 'Bisogno emerso nelle Carte di Unità', true),
    ob('a2', 'Far completare il percorso di formazione a tutti gli adulti dello staff', ['formativa'], 'formazione', '', false),
    ob('a3', 'Mettere in ordine materiali e sede', ['gestionale'], 'proprio', '', false),
    ob('a4', 'Far crescere il Branco da 24 a 30 Lupetti e Lupette', ['sviluppo'], 'proprio', '', false),
    ob('a5', 'Fare due attività all’anno aperte al quartiere', ['territorio'], 'sezione', 'Progetto di Sezione', false)],
  azioni: [
    az('z1', 'a1', 'Percorso condiviso di preparazione ai passaggi di branca tra gli staff', {chi: ['unita'], branche: ['L', 'E', 'R'], mese: '2027-03', ref: 'Capi Unità', ind: ['Un incontro tra staff per ogni passaggio, entro marzo', 'Nessuna persona persa al passaggio']}),
    az('z2', 'a1', 'Giornata di passaggio con ospiti delle Branche', {chi: ['cdg', 'unita'], branche: ['L', 'E'], mese: '2027-05', ref: 'Consiglio di Gruppo', ind: ['Giornata fatta con almeno 80% di presenze']}),
    az('z3', 'a2', 'Weekend di formazione interna per gli staff', {chi: ['unita'], branche: ['E', 'R'], mese: '2026-11', stato: 'in_corso', ref: 'Capo Gruppo', ind: ['Almeno 8 persone di staff presenti', 'Un verbale con le idee da portare nelle Unità']}),
    az('z4', 'a2', 'Iscrivere le persone appena arrivate ai campi scuola', {chi: ['cg'], mese: '2027-01', ref: 'Capo Gruppo', ind: ['4 persone iscritte entro gennaio']}),
    az('z5', 'a3', 'Inventario di materiali e sede', {chi: ['cdg', 'cg'], mese: '2026-10', stato: 'fatta', ref: 'Consiglio di Gruppo', ind: ['Elenco consegnato al Consiglio di Gruppo']}),
    az('z6', 'a3', 'Giornata di manutenzione della sede con le famiglie', {chi: ['cdg', 'unita'], branche: ['L', 'E', 'R'], mese: '2027-04', ref: 'Consiglio di Gruppo', ind: ['Infiltrazione riparata', 'Almeno 10 famiglie presenti']}),
    az('z7', 'a4', 'Open day del Gruppo', {chi: ['cdg', 'unita'], branche: ['L'], mese: '2027-02', ref: 'Capi Branco', ind: ['Almeno 15 famiglie all’open day', '6 nuove iscrizioni']}),
    az('z8', 'a5', 'Attività sul territorio: pulizia del parco e festa di quartiere', {chi: ['unita', 'cdg'], branche: ['E', 'R'], tipo: 'cont', mese: '2026-10', fine: 'piano', stato: 'in_corso', ref: 'Consiglio di Gruppo', ind: ['Due attività aperte al quartiere nell’anno']}),
    az('z9', 'a5', 'Incontro con la Sezione e l’Amministrazione comunale', {chi: ['cg'], mese: '2027-03', ref: 'Capo Gruppo', ind: ['Un incontro fatto, con verbale']})],
  uniti: [], spunti: [], disp: [], spg: [], cal: [], persone: {},
  tappe: [{id: 't1', anno: 1, tipo: 'cdg', data: '2026-10-15', fatta: true, note: 'Delibera del Piano'}, {id: 't2', anno: 1, tipo: 'cdg', data: '2027-02-20', fatta: false, note: ''}],
  delibera: {data: '2026-10-15', luogo: 'Sede del Gruppo (prova)'}
};
const risposte = [
  ['z1', 'L', 'programmata', 'Incontro di staff Branco e Reparto sul passaggio', '2027-03-12', ''],
  ['z1', 'E', 'programmata', 'Serata di passaggio con il Branco', '2027-03-20', ''],
  ['z2', 'L', 'programmata', 'Giornata di passaggio al Reparto', '2027-05-08', ''],
  ['z2', 'E', 'non_riusciamo', '', null, 'A maggio il Reparto è al campo di primavera'],
  ['z3', 'E', 'fatta', 'Weekend formativo al campo scuola', '2026-11-14', ''],
  ['z3', 'R', 'non_riusciamo', '', null, 'Troppi impegni di Clan a novembre'],
  ['z6', 'L', 'fatta', 'Mattina di pulizia con le famiglie dei Lupetti', '2026-11-28', ''],
  ['z6', 'E', 'programmata', 'Tinteggiatura del locale del Reparto', '2027-04-10', ''],
  ['z7', 'L', 'programmata', 'Open day con giochi del Branco', '2027-02-06', ''],
  ['z8', 'E', 'fatta', 'Pulizia del parco comunale', '2026-10-18', ''],
  ['z8', 'R', 'programmata', 'Festa di quartiere con la Compagnia', '2027-05-22', '']];
const nomeBr = {L: 'Capo Unità Lupetti (prova)', E: 'Capo Unità Esploratori (prova)', R: 'Capo Unità Rover (prova)'};
const carteCG = {v: 1, a: {
  educativa: {v: 'Le Unità hanno una bella identità.', c: 'I passaggi di branca sono confusi.', p: 'Un percorso condiviso tra gli staff.', b: false},
  formativa: {v: 'Lo staff è motivato.', c: 'Metà delle persone non ha fatto un campo scuola.', p: 'Weekend di formazione interna.', b: false},
  gestionale: {v: 'Le famiglie aiutano.', c: 'Manca un inventario dei materiali.', p: 'Giornata di manutenzione con le famiglie.', b: false},
  sviluppo: {v: 'Il Branco è affiatato.', c: 'Poche nuove iscrizioni.', p: 'Un open day.', b: false},
  territorio: {v: 'Buon rapporto con il parco.', c: 'Il quartiere ci conosce poco.', p: 'Una festa di quartiere.', b: false}}};
const rr = (p, n) => ({p: p || '', n: n || ''});
const cartaUnita = {
  prova_reparto: {v: 2, unita: 'Reparto Aquile (prova)', b: {b7r: 'Un aiuto per sistemare il locale.', b7o: 'Un weekend di tecniche di campo per tutto il Gruppo.'},
    s: {ce: 'v', pb: 'r', fi: 'r', gr: 'g', gg: 'g', gs: 'r', sg: 'g', cp: 'g'},
    r: {ce: rr('Siamo cresciuti: tre persone nuove da settembre.'), pb: rr('', 'Il passaggio in Compagnia preoccupa le più grandi.'), fi: rr('', 'Servono formatori per le persone appena arrivate.'), gg: rr('', 'Poche famiglie presenti alle riunioni.'), gs: rr('', 'Il locale ha un’infiltrazione.'), sg: rr('', 'Perdiamo ragazzi e ragazze intorno ai 14 anni.'), cp: rr('', 'Una persona con BES: serve un’educatrice di supporto.'),
      pp: {p: 'Tecniche di campo e autonomia delle squadriglie.', n: 'Più fiducia in sé e decisioni condivise.', src: 'pee'}},
    q: {v: 1, liv: {P1: 7, P2: 5, C1: 6, C3: 5, S1: 4}, occ: {kos: 1, man: 1, att: 2, ult: '2026-11-10'}, per: {n: 5, att: 12, cl: {costruita: [2, 2, 1], nuova: [4, 1, 0], stimolante: [3, 2, 0]}}, idr: {tot: 10, val: 6, alti: 2}, usc: {sede: 20, giorno: 3, bivacco: 2, campo: 1, nott: 8, spesa: 1500, ragm: 21}, st: {n: 5, eta: {u30: 2, u50: 2, o50: 1, nd: 0}, prof: [], disp: []}},
    n: {tot: 22, m: 11, f: 11, ann: [8, 6, 5, 3], staff: 5}, form: {tot: 5, dic: 5, c: {for_in: 4, for_m: 2, for_a: 1, for_g: 0, for_c: 0, for_s: 0, pe_fad: 1, nessuna: 1}},
    edu: [{amb: 'Personale', id: 'P1', pri: 'P1 Autonomia', nec: 'Fiducia in sé nelle decisioni', ob: ['Gestire in autonomia un compito assegnato']}, {amb: 'Comunitario', id: 'C3', pri: 'C3 Leadership collaborativa', nec: '', ob: ['Relazionarsi nei gruppi di appartenenza in modo costruttivo.']}], fonte: 'pee'},
  prova_branco: {v: 2, unita: 'Branco Fiore Rosso (prova)', b: {b7r: 'Un percorso condiviso per il passaggio.', b7o: 'Una giornata di giochi aperta alle famiglie.'},
    s: {ce: 'v', pb: 'r', fi: 'g', gg: 'v', gm: 'g', sg: 'v'},
    r: {ce: rr('Siamo 24 tra Lupetti e Lupette; lo staff è completo.'), pb: rr('', 'Il passaggio al Reparto è la nostra preoccupazione principale.'), fi: rr('', 'Due persone di staff devono ancora fare il campo scuola.'), gg: rr('Le famiglie partecipano molto.'), gm: rr('', 'Mancano materiali per i giochi.'), sg: rr('Abbiamo una lista d’attesa di 5 bambini e bambine.')},
    q: {v: 1, liv: {P1: 6, P2: 7, C1: 6, S1: 5}, occ: {kos: 1, man: 0, att: 3, ult: '2026-11-20'}, per: {n: 4, att: 10, cl: {costruita: [1, 2, 1], nuova: [3, 1, 0], stimolante: [2, 2, 0]}}, idr: {tot: 8, val: 4, alti: 1}, usc: {sede: 24, giorno: 4, bivacco: 1, campo: 1, nott: 6, spesa: 1100, ragm: 20}, st: {n: 4, eta: {u30: 1, u50: 2, o50: 1, nd: 0}, prof: [], disp: []}},
    n: {tot: 24, m: 12, f: 12, ann: [8, 7, 5, 4], staff: 4}, form: {tot: 4, dic: 4, c: {for_in: 4, for_m: 2, for_a: 0, for_g: 0, for_c: 0, for_s: 0, pe_fad: 0, nessuna: 0}}, edu: [], fonte: 'libera'},
  prova_clan: {v: 2, unita: 'Compagnia Alfa (prova)', b: {},
    s: {ce: 'v', pb: 'g', fi: 'r', gs: 'g', ti: 'v', cp: 'v'},
    r: {ce: rr('Siamo 11, di cui 3 rover del terzo anno.'), pb: rr('', 'Il passaggio dal Reparto: accoglienza da organizzare.'), fi: rr('', 'Lo staff è giovane e ha poca formazione.'), gs: rr('', 'Una sede propria per le riunioni.'), ti: rr('Collaboriamo con la parrocchia e la biblioteca.'), cp: rr('Tre rover del terzo anno pronti per il servizio in unità.')},
    q: {v: 1, liv: {P1: 5, C1: 7, S1: 6}, occ: {kos: 0, man: 1, att: 1, ult: '2026-11-25'}, per: {n: 2, att: 5, cl: {costruita: [2, 0, 0], nuova: [1, 1, 0], stimolante: [2, 0, 0]}}, idr: {tot: 5, val: 2, alti: 1}, usc: {sede: 14, giorno: 2, bivacco: 2, campo: 0, nott: 4, spesa: 600, ragm: 9}, st: {n: 3, eta: {u30: 2, u50: 1, o50: 0, nd: 0}, prof: [], disp: []}},
    n: {tot: 11, m: 6, f: 5, ann: [4, 4, 3], staff: 3}, form: {tot: 3, dic: 2, c: {for_in: 2, for_m: 0, for_a: 0, for_g: 0, for_c: 0, for_s: 0, pe_fad: 0, nessuna: 1}}, edu: [], fonte: 'libera'}};

// PP del Capo Gruppo
const A = (pos, nec) => ({pos: pos || '', nec: nec || ''});
const analisi = {
  ce: A('Quartiere ben servito dai trasporti.', 'Poche offerte per le età più alte.'),
  pee: A('Tutte le Unità fanno la programmazione educativa.', 'La fase osservativa finisce spesso a dicembre.'),
  pp: A('Le Unità lavorano sull’autonomia.', ''), pc: A('Buon clima nelle squadriglie e nelle sestiglie.', ''), ps: A('', 'Poco spazio per la dimensione spirituale.'),
  pb: A('Il Branco prepara con cura i passaggi.', 'Perdiamo due persone ogni anno al passaggio tra Branche; le Unità non si parlano prima.'), cp: A('', 'Due persone con bisogni speciali: serve una strategia comune.'),
  fr: A('Chi ha ruoli chiari lavora bene.', 'Le persone appena arrivate non sanno a chi chiedere.'), fi: A('Quattro persone hanno finito il For.M.', 'Metà dello staff non ha fatto un campo scuola.'), fp: A('Partecipiamo al coordinamento regionale.', ''),
  gr: A('Staff di 12 persone, motivato.', 'Il Clan ha pochi adulti.'), gg: A('Famiglie presenti e disponibili.', ''), ge: A('Le quote sono accessibili.', 'Nessuna cassa di Gruppo.'), gm: A('', 'Non c’è un inventario dei materiali.'), gs: A('Sede ampia.', 'Infiltrazione nel locale del Reparto.'),
  sc: A('Branco a 24, Reparto a 22, Clan a 11.', ''), sg: A('Lista d’attesa per il Branco.', 'Poche iscrizioni dopo i 12 anni.'), sa: A('', ''), se: A('Pagina social curata.', ''), ss: A('', 'Non c’è una persona pronta a succedere come Capo Unità del Reparto.'),
  tt: A('La maggior parte dei ragazzi e delle ragazze vive in zona.', ''), ti: A('Collaborazione con la biblioteca.', 'Nessuna attività aperta al quartiere.'), td: A('', '')};
const scelte = {E: {nec: ['pb'], spieg: 'È il problema che pesa di più e riguarda tutte le Unità.'}, F: {nec: ['fi'], spieg: 'Senza formazione le altre azioni si indeboliscono.'}, G: {nec: ['gm', 'gs'], spieg: 'Sono due necessità concrete e risolvibili in un anno.'}, S: {nec: ['sg'], spieg: 'La lista d’attesa mostra che il Gruppo può crescere.'}};
const pee = {a: 'C', p: 'C3', k: '0'};
const cg2 = {analisi, scelte, percorsi: [], verifica: {}, valutazione: {idr: {}, complessiva: ''}, chk: {formatore: '', rev: '01', items: {}}, piano: {id: '', obiettivi: [], cambi: []},
  obiettivi: [
    {id: 'xE1', ent: 'E', nec: 'pb', testo: 'Relazionarsi nei gruppi di appartenenza in modo costruttivo.', prio: '1', pdg: '', pee, anni: ['2026-27'], idr: [{id: 'xE1i1', testo: 'Partecipano attivamente alle attività dell\'Unità rispettando tempi e regole comuni.', data: '2027-05-31', pee: 1}, {id: 'xE1i2', testo: 'Dividono i compiti tra i membri dell\'Unità, distribuendoli in modo equilibrato.', data: '2027-05-31', pee: 1}]},
    {id: 'xF1', ent: 'F', nec: 'fi', testo: 'Far completare il percorso di formazione a tutti gli adulti dello staff.', prio: '1', pdg: '', pee: null, anni: ['2026-27'], idr: [{id: 'xF1i1', testo: 'Almeno 8 persone di staff hanno partecipato a un campo scuola entro il 31 maggio.', data: '2027-05-31'}, {id: 'xF1i2', testo: 'Ogni persona appena arrivata ha un tutor indicato per iscritto entro il 31 gennaio.', data: '2027-01-31'}, {id: 'xF1i3', testo: 'Persone dello staff con For.In, in tutto il Gruppo: almeno 12', data: '2027-05-31', ag: {id: 'fin', op: 'ge', v: '12', auto: 'Persone dello staff con For.In, in tutto il Gruppo: almeno 12'}}]},
    {id: 'xG1', ent: 'G', nec: 'gm', testo: 'Mettere in ordine materiali e sede.', prio: '1', pdg: '', pee: null, anni: ['2026-27'], idr: [{id: 'xG1i1', testo: 'Esiste un inventario dei materiali approvato dal Consiglio di Gruppo entro il 30 novembre.', data: '2026-11-30'}, {id: 'xG1i2', testo: 'L\'infiltrazione nel locale del Reparto è riparata entro il 30 aprile.', data: '2027-04-30'}, {id: 'xG1i3', testo: 'Uscite in giornata, in tutto il Gruppo: almeno 6', data: '2027-06-30', ag: {id: 'ugi', op: 'ge', v: '6', auto: 'Uscite in giornata, in tutto il Gruppo: almeno 6'}}]},
    {id: 'xS1', ent: 'S', nec: 'sg', testo: 'Far crescere il Branco da 24 a 30 Lupetti e Lupette.', prio: '1', pdg: '', pee: null, anni: ['2026-27'], idr: [{id: 'xS1i1', testo: 'Almeno 6 nuove iscrizioni entro il 31 marzo.', data: '2027-03-31'}, {id: 'xS1i2', testo: 'Almeno 15 famiglie presenti all\'open day.', data: '2027-02-28'}]}]};
const datiPP = {v: 1, MODE: 'staff', STAFF_TYPE: 'misto', STAFF_RUOLO: 'CG', UNIT_NAME: '', obs: {}, pris: {}, scheda: {tipoProgetto: 'PP', ppModello: 'cg2', annoScout: '2026-27', pp: {sezione: 'Prova', gruppo: 'Prova'}, veste: {ruolo: 'cg', branca: ''}, cg2}};
const metaPP = {mode: 'staff', tipo: 'PP', ppr: 'cg2'};
fs.writeFileSync(new URL('./dati.json', import.meta.url), JSON.stringify({TIT_PIANO, TIT_PP, piano, risposte, carteCG, cartaUnita, datiPP, metaPP}, null, 1));

const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const J = o => '$j$' + JSON.stringify(o) + '$j$::jsonb';
const sql = `-- ══ DATI DI PROVA (fittizi) · 5 dicembre 2026 ══
-- Crea nel tuo account: un Piano di Gruppo deliberato, un PP del Capo Gruppo (Sezioni 1 e 2), un Ascolto aperto con le tue carte e una Carta di Unità,
-- e le risposte di alcune Branche. Titoli «PROVA · …»: non tocca nessun altro progetto. Si può rilanciare: ricrea da capo gli stessi due progetti di prova.
-- Per toglierli: dall'app, elimina il Piano e il progetto «PROVA · …».
-- 1) scrivi qui sotto la tua email (e, se vuoi più Unità, l'email di altri tre account di prova già registrati: Branco, Compagnia e Reparto: le loro Carte di Unità compaiono come altre Unità)
do $$
declare
  v_email  text := 'INSERISCI-LA-TUA-EMAIL';
  v_email2 text := '';   -- facoltativa: un altro account già registrato (consegna la Carta del «Branco Fiore Rosso (prova)»)
  v_email3 text := '';   -- facoltativa: un altro account già registrato (consegna la Carta della «Compagnia Alfa (prova)»)
  v_email4 text := '';   -- facoltativa: un quarto account già registrato (consegna la Carta del «Reparto Aquile (prova)» al posto tuo)
  v_uid uuid; v_u2 uuid; v_u3 uuid; v_u4 uuid; v_piano uuid; v_giro uuid; v_pp uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(trim(v_email));
  if v_uid is null then raise exception 'Nessun account con l''email «%»: scrivi la tua email esatta nella riga v_email.', v_email; end if;
  if v_email2 <> '' then select id into v_u2 from auth.users where lower(email) = lower(trim(v_email2)); end if;
  if v_email3 <> '' then select id into v_u3 from auth.users where lower(email) = lower(trim(v_email3)); end if;
  if v_email4 <> '' then select id into v_u4 from auth.users where lower(email) = lower(trim(v_email4)); end if;

  -- pulizia di una prova precedente (solo i due titoli di prova)
  delete from public.pee_piani   where owner_id = v_uid and titolo = ${q(TIT_PIANO)};
  delete from public.pee_archivi where user_id  = v_uid and anno = 2026 and titolo = ${q(TIT_PP)};

  insert into public.pee_piani (owner_id, owner_email, tipo, titolo, anno_inizio, durata, stato, data, updated_by_nome)
  values (v_uid, lower(trim(v_email)), 'gruppo', ${q(TIT_PIANO)}, 2026, 3, 'deliberato', ${J(piano)}, 'Dati di prova') returning id into v_piano;

  insert into public.pee_archivi (user_id, anno, titolo, meta, data)
  values (v_uid, 2026, ${q(TIT_PP)}, ${J(metaPP)}, ${J(datiPP)}) returning id into v_pp;

  -- risposte delle Branche (senza autore reale: i nomi sono di prova)
${risposte.map(r => `  insert into public.pee_piani_risposte (piano_id, azione_id, branca, stato, attivita, quando, motivo, autore_nome) values (v_piano, ${q(r[0])}, ${q(r[1])}, ${q(r[2])}, ${q(r[3])}, ${r[4] ? q(r[4]) + '::date' : 'null'}, ${q(r[5])}, ${q(nomeBr[r[1]])});`).join('\n')}

  -- Ascolto aperto: le tue carte (consegnate: così puoi leggere le Carte di Unità) e la Carta del «Reparto Aquile (prova)»
  insert into public.pee_piani_giri (piano_id, n, ritmo, fase, stato, aperto_da) values (v_piano, 1, 'standard', 'giro1', 'aperto', v_uid) returning id into v_giro;
  insert into public.pee_piani_contributi (giro_id, piano_id, autore_id, autore_nome, tipo, data, consegnato) values (v_giro, v_piano, v_uid, 'Capo Gruppo di prova', 'carte', ${J(carteCG)}, true);
  insert into public.pee_piani_contributi (giro_id, piano_id, autore_id, autore_nome, autore_branca, tipo, data, consegnato) values (v_giro, v_piano, coalesce(v_u4, v_uid), 'Capo Unità del Reparto (prova)', 'E', 'unita', ${J(cartaUnita.prova_reparto)}, true);
  if v_u2 is not null then
    insert into public.pee_piani_contributi (giro_id, piano_id, autore_id, autore_nome, autore_branca, tipo, data, consegnato) values (v_giro, v_piano, v_u2, 'Capo Unità del Branco (prova)', 'L', 'unita', ${J(cartaUnita.prova_branco)}, true);
  end if;
  if v_u3 is not null then
    insert into public.pee_piani_contributi (giro_id, piano_id, autore_id, autore_nome, autore_branca, tipo, data, consegnato) values (v_giro, v_piano, v_u3, 'Capo Unità del Clan (prova)', 'R', 'unita', ${J(cartaUnita.prova_clan)}, true);
  end if;
  raise notice 'Fatto. Piano % · PP % · Ascolto %', v_piano, v_pp, v_giro;
end $$;
`;
fs.writeFileSync(new URL('../supabase_dati_di_prova_5dicembre.sql', import.meta.url), sql);
console.log('SQL', sql.length, 'caratteri');

// ── Variante 2: il PP come file JSON (si carica da «Carica un progetto (JSON)») e lo script con SOLO il Piano ──
fs.writeFileSync(new URL('./PROVA_PP_Capo_Gruppo.json', import.meta.url), JSON.stringify({app: 'PEE CNGEI', esportato: '2026-12-05T08:00:00.000Z', progetti: [{anno: 2026, titolo: TIT_PP, meta: metaPP, data: datiPP}]}, null, 1));
const sql2 = `-- ══ DATI DI PROVA (fittizi) · solo il Piano di Gruppo · 5 dicembre 2026 ══
-- Crea nel tuo account il Piano «${TIT_PIANO}», già deliberato (5 Obiettivi, 9 Azioni, alcune con le Branche). Niente Ascolto, niente Carte, niente risposte delle Branche:
-- quelle si fanno dal vivo con gli altri account. Si può rilanciare: ricrea da capo solo questo Piano.
-- Scrivi la tua email (l'account che fa il Capo Gruppo) nella riga v_email.
do $$
declare
  v_email text := 'INSERISCI-LA-TUA-EMAIL';
  v_uid uuid; v_piano uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(trim(v_email));
  if v_uid is null then raise exception 'Nessun account con l''email «%»: scrivi la tua email esatta nella riga v_email.', v_email; end if;
  delete from public.pee_piani where owner_id = v_uid and titolo = ${q(TIT_PIANO)};
  insert into public.pee_piani (owner_id, owner_email, tipo, titolo, anno_inizio, durata, stato, data, updated_by_nome)
  values (v_uid, lower(trim(v_email)), 'gruppo', ${q(TIT_PIANO)}, 2026, 3, 'deliberato', ${J(piano)}, 'Dati di prova') returning id into v_piano;
  raise notice 'Fatto. Piano %', v_piano;
end $$;
`;
fs.writeFileSync(new URL('../supabase_dati_di_prova_5dicembre_solo_piano.sql', import.meta.url), sql2);
console.log('SQL2', sql2.length);
