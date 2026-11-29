// 29/11: il calendario unico legge gli archivi propri e condivisi: riservati sotto Unità, riunioni di staff sotto «Il mio staff»
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const br = await launch(process.argv[2] || 'chromium'); const db = new FakeDB();
const U = {}; const prof2 = (k, nome, ruolo, gr, brn) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:brn || '', sezione:'Pesaro', gruppo:gr || 'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}}); };
prof2('cu', 'Ugo CU', 'cu', 'Pesaro 1', 'E'); prof2('vcu', 'Vera Vice', 'vcu', 'Pesaro 1', 'E'); prof2('cg', 'Carla CG', 'cg', 'Pesaro 1');
const now = '2026-10-20T10:00:00Z';
const us = (id, testo, o) => Object.assign({id, testo, modello:'giorno', ax:{data:'2027-02-13'}, prog:{}, cr:1}, o || {});
db.t.pee_archivi.push({id:'a-cu', user_id:U.cu.id, anno:2026, titolo:'Programmazione 2026-27 · Reparto', meta:{mode:'giovani', fascia:'E', tipo:'AN', nome:'Reparto'}, data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto Kontiki', scheda:{uscite:{
  u1:us('u1', 'Uscita pubblica', {ax:{data:'2027-01-16'}}),
  u2:us('u2', 'Uscita riservata', {ax:{data:'2027-02-06'}, risSez:true}),
  u3:us('u3', 'Riunione di staff di gennaio', {modello:'sede', tipo:'Riunione di staff', dest:'staff', ax:{data:'2027-01-09'}}),
  u4:us('u4', 'Cancellata', {del:true, ax:{data:'2027-03-01'}})}}}, created_at:now, updated_at:now});
db.t.pee_membri.push({id:'m1', archivio_id:'a-cu', owner_id:U.cu.id, owner_email:'cu@x.it', email:'vcu@x.it', ruolo:'cotitolare', visto_il:null, created_at:now});
db.t.pee_archivi.push({id:'a-cg', user_id:U.cg.id, anno:2026, titolo:'Programmazione formativa 2026-27', meta:{mode:'staff', fascia:'G', tipo:'ST', nome:'Capi Gruppo'}, data:{v:1, MODE:'staff', UNIT_NAME:'Capi Gruppo', scheda:{uscite:{s1:us('s1', 'Formazione dei Capi', {modello:'sede', tipo:'Attività formativa', dest:'staff', ax:{data:'2027-03-06'}})}}}, created_at:now, updated_at:now});
const mk = async k => { const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}}}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
const righe = S => S.ev(() => [...document.querySelectorAll('.cs-r')].map(r => r.querySelector('b').textContent));
let S = await mk('cu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => calsOpen()); await sleep(2200);
let r = await righe(S);
ok(r.includes('Uscita pubblica') && r.includes('Uscita riservata') && r.includes('Riunione di staff di gennaio') && !r.includes('Cancellata'), 'Capo Unità: uscita, riservata e riunione di staff, non la cancellata · ' + JSON.stringify(r));
ok(await S.ev(() => !!document.getElementById('cs-l-staff') && document.getElementById('cs-l-staff').textContent.includes('(1)')), 'interruttore «Il mio staff» con 1 appuntamento');
ok(await S.ev(() => { const x = [...document.querySelectorAll('.cs-r')].find(q => /riservata/.test(q.textContent)); return !!x && /Riservato/.test(x.textContent) && x.getAttribute('data-lv') === 'unita'; }), 'la riservata sta sotto Unità, segnata «Riservato»');
ok(await S.ev(() => { const x = [...document.querySelectorAll('.cs-r')].find(q => /Riunione di staff/.test(q.textContent)); return !!x && x.getAttribute('data-lv') === 'staff' && /Riunione/.test(x.textContent); }), 'la riunione di staff sta sotto «Il mio staff»');
await S.ev(() => calsLiv('staff')); await sleep(300);
r = await righe(S); ok(!r.includes('Riunione di staff di gennaio') && r.includes('Uscita riservata'), '«Il mio staff» spento: via la riunione, resta il resto');
await S.pa.ctx.close();
// Vice con l'archivio condiviso: vede gli stessi appuntamenti con i suoi permessi
S = await mk('vcu'); S.P.on('pageerror', x => errs.push(x.message)); await S.ev(() => calsOpen()); await sleep(2200); r = await righe(S);
ok(r.includes('Uscita riservata') && r.includes('Riunione di staff di gennaio'), 'Vice con la scheda condivisa: vede riservata e riunione di staff · ' + JSON.stringify(r));
await S.pa.ctx.close();
// Capo Gruppo: gli eventi della formativa
S = await mk('cg'); S.P.on('pageerror', x => errs.push(x.message)); await S.ev(() => calsOpen()); await sleep(2200); r = await righe(S);
ok(r.includes('Formazione dei Capi') && !r.includes('Riunione di staff di gennaio') && !r.includes('Uscita riservata'), 'Capo Gruppo: i suoi eventi di formativa; non quelli riservati dell’Unità · ' + JSON.stringify(r));
await S.pa.ctx.close();
// Vice dentro la scheda condivisa: «Tutti i calendari» sotto «Realizzare», con i suoi permessi
S = await mk('vcu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => clOpenShared('a-cu')); await sleep(4500);
await S.ev(() => shGrp('Realizzare')); await sleep(400);
ok(await S.ev(() => document.querySelectorAll('[onclick*="shCalUni()"]').length >= 1), 'scheda condivisa: voce «Tutti i calendari» sotto «Realizzare»');
await S.ev(() => shCalUni()); await sleep(2500);
r = await S.ev(() => [...document.querySelectorAll('#panel-pp .cs-r b')].map(b => b.textContent));
ok(r.includes('Riunione di staff di gennaio') && r.includes('Uscita riservata') && r.includes('Uscita pubblica'), 'nella scheda condivisa il Vice vede tutto ciò che il suo ruolo permette · ' + JSON.stringify(r));
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
