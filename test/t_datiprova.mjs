// I dati di PROVA (stessi JSON dello script SQL): si aprono senza errori e fanno vedere ciò che funziona.
import fs from 'fs';
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const eng = process.argv[2] || 'chromium';
const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
const base = (await serve()) + 'anteprima/'; const br = await launch(eng);
const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:D.TIT_PIANO, anno_inizio:2026, durata:3, stato:'deliberato', archivio_id:null, rev:1, updated_at:now, created_at:now, data:D.piano});
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:D.TIT_PP, meta:D.metaPP, data:D.datiPP, created_at:now, updated_at:now});
db.t.pee_piani_risposte = D.risposte.map(r => ({piano_id:'g1', azione_id:r[0], branca:r[1], stato:r[2], attivita:r[3], quando:r[4], motivo:r[5], autore_id:null, autore_nome:'Prova', updated_at:now}));
db.t.pee_piani_giri.push({id:'gi1', piano_id:'g1', n:1, stato:'aperto', ritmo:'standard', fase:'giro1', scadenza:null, creato_da:A.id, created_at:now, chiuso_il:null, chiusura_tipo:null});
const U2 = db.addUser('u2@x.it', 'password123', 'U2'), U3 = db.addUser('u3@x.it', 'password123', 'U3');
const c = (id, u, nome, tipo, data, br) => db.t.pee_piani_contributi.push({id, giro_id:'gi1', piano_id:'g1', autore_id:u.id, autore_nome:nome, autore_branca:br || '', tipo, consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data});
c('k1', A, 'Capo Gruppo di prova', 'carte', D.carteCG); c('k2', A, 'Capo Unità del Reparto (prova)', 'unita', D.cartaUnita.prova_reparto, 'E'); c('k3', U2, 'Capo Unità del Branco (prova)', 'unita', D.cartaUnita.prova_branco, 'L'); c('k4', U3, 'Capo Unità del Clan (prova)', 'unita', D.cartaUnita.prova_clan, 'R');
const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}}}); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1500);
// Piano
await ev(() => pnOpen('g1')); for(let i = 0; i < 25; i++){ await sleep(400); if(await ev(() => !!document.getElementById('pn-ob-a1'))) break; }
ok(await ev(() => /Rendere più fluidi i passaggi di branca/.test(document.body.innerText) && /Far crescere il Branco da 24 a 30/.test(document.body.innerText)), 'Piano: gli Obiettivi si vedono');
await ev(() => pnSez('qua')); await sleep(1500);
const righe = await ev(() => [...document.querySelectorAll('#pn-qb tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
ok(righe.length >= 10, 'Quadro: 9 azioni + intestazione (' + righe.length + ')');
ok(righe.some(r => /Percorso condiviso/.test(r) && /Lupetti e Lupette: programmata/.test(r) && /Rover: nessuna risposta/.test(r)), 'Quadro: z1 con due risposte e una mancante');
ok(righe.some(r => /Weekend di formazione/.test(r) && /Rover: non riusciamo · Troppi impegni di Clan/.test(r)), 'Quadro: z3 con «non riusciamo» e motivo');
ok(righe.some(r => /Inventario/.test(r) && !/nessuna risposta/.test(r)), 'Quadro: azione del Consiglio senza righe di Branca');
// PP
await ev(() => { try{ shGoHome(); }catch(e){} }); await sleep(800);
await ev(() => shOpen('c1', 0)); await sleep(3500);
await ev(() => shPP('1')); await sleep(600);
const pill = k => ev(k0 => document.getElementById('cg-bd-' + k0).textContent.trim(), k);
ok(await pill('E') === 'Pronta' && await pill('F') === 'Pronta' && await pill('G') === 'Pronta' && await pill('S') === 'Pronta' && await pill('T') === 'In corso', 'PP Sez.1: E, F, G, S pronte; T in corso');
ok(await ev(() => document.querySelectorAll('#panel-pp details').length) >= 23, 'PP Sez.1: domande guida presenti');
// collega il Piano (dalla Sezione 2)
await ev(() => shPP('2')); await sleep(600);
ok(await ev(() => /Collega|Piano di Gruppo/.test(document.getElementById('panel-pp').innerText)), 'PP Sez.2: invito a collegare il Piano');
await ev(() => cgPianoElenco()); await sleep(1500);
await ev(() => cgPianoLink('g1')); await sleep(2000);
ok(await ev(() => scheda.cg2.piano.id === 'g1' && scheda.cg2.piano.obiettivi.length === 5), 'PP Sez.2: Piano collegato con i suoi 5 Obiettivi');
await ev(() => shPP('1')); await sleep(2500);
// Anna ha consegnato le sue carte: si leggono le tre Unità
const top = await ev(() => document.getElementById('cg-cdu-top').innerText.replace(/\s+/g, ' '));
ok(/3 Carte consegnate/.test(top), 'PP Sez.1: «3 Carte consegnate» (' + top.slice(0, 80) + ')');
ok(await ev(() => document.querySelectorAll('#cg-cdu-pb div[style*="border-left"]').length) === 3, 'PP Sez.1: Passaggi di Branca ← 3 Unità');
await ev(() => document.querySelector('#cg-cdu-pb details').open = true);
await P.locator('#cg-cdu-pb div[style*="border-left"]', {hasText: 'Reparto Aquile'}).first().locator('button', {hasText: 'necessità'}).click(); await sleep(300);
ok(await ev(() => /«Reparto Aquile \(prova\)»: Il passaggio in Compagnia preoccupa/.test(scheda.cg2.analisi.pb.nec) && /Perdiamo due persone/.test(scheda.cg2.analisi.pb.nec)), 'PP Sez.1: «porta» aggiunge senza cancellare il testo già scritto');
const pb9 = await ev(() => document.getElementById('cg-cdu-pb').innerText.replace(/\s+/g, ' '));
ok(/dal Branco al Reparto: 4/.test(pb9) && /dal Reparto alla Compagnia: 3/.test(pb9), 'PP Sez.1: conteggio di chi passa a fine anno (Branco 4, Reparto 3): ' + pb9.slice(0, 160));
const cp9 = await ev(() => document.getElementById('cg-cdu-pee').innerText.replace(/\s+/g, ' '));
ok(/3 rover al terzo anno/.test(cp9) && /non è obbligatorio/.test(cp9), 'PP Sez.1: conteggio RIS (rover del terzo anno): ' + cp9.slice(0, 160));
ok(errs.length === 0, 'nessun errore di pagina' + (errs.length ? ': ' + errs.join(' | ') : ''));
await br.close(); process.exit(summary() ? 1 : 0);
