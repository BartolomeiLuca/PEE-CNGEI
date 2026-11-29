// 29/11: il calendario unico legge gli archivi propri e condivisi: riservati sotto Unità, riunioni di staff sotto «Il mio staff»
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
const engine = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(engine === 'firefox') delete DEV.isMobile;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine); const db = new FakeDB();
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
const mk = async k => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
const apriEv = (S, titolo) => S.ev(t => { const r = [...document.querySelectorAll('.cs-r')].find(q => q.querySelector('b').textContent === t); const b = r && r.querySelector('.cs-apri'); if(!b) return false; b.click(); return true; }, titolo);
// Capo Unità: dall'elenco, clic su «Apri» → si apre il progetto e l'evento
let S = await mk('cu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => calsOpen()); await sleep(2200);
ok(await S.ev(() => document.querySelectorAll('.cs-r .cs-apri').length >= 3), 'ogni evento di scheda ha il pulsante «Apri»');
ok(await apriEv(S, 'Uscita pubblica'), 'clic su «Apri» dell’uscita');
await sleep(5500);
let st = await S.ev(() => ({ctx:CL.ctx && CL.ctx.id, usc:typeof USC_CUR !== 'undefined' ? USC_CUR : null, mode:MODE}));
ok(st.ctx === 'a-cu' && st.usc === 'u1', 'aperto il progetto e l’evento «u1» · ' + JSON.stringify(st));
ok(await S.ev(() => /Uscita pubblica/.test(document.body.innerText)), 'l’evento è sullo schermo');
// Linea del tempo: il segno è un pulsante e porta all'evento riservato
await S.ev(() => calsOpen()); await sleep(2200); await S.ev(() => calsVista('tempo')); await sleep(500);
ok(await S.ev(() => document.querySelectorAll('#cs-tl [role="button"]').length >= 3), 'nella linea del tempo i segni degli eventi di scheda sono pulsanti');
await S.ev(() => { const m = [...document.querySelectorAll('#cs-tl [role="button"]')].find(x => /Uscita riservata/.test(x.getAttribute('aria-label') || x.textContent || x.getAttribute('title') || '')); if(m) m.click(); });
await sleep(5500);
st = await S.ev(() => ({ctx:CL.ctx && CL.ctx.id, usc:USC_CUR}));
ok(st.ctx === 'a-cu' && st.usc === 'u2', 'dalla linea del tempo: evento riservato aperto · ' + JSON.stringify(st));
await S.pa.ctx.close();
// Vice (cotitolare): scheda condivisa, stessa cosa
S = await mk('vcu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => calsOpen()); await sleep(2200);
ok(await apriEv(S, 'Uscita riservata'), 'Vice: clic su «Apri»'); await sleep(5500);
st = await S.ev(() => ({ctx:CL.ctx && CL.ctx.id, usc:USC_CUR, ruolo:CL.ctx && CL.ctx.ruolo}));
ok(st.ctx === 'a-cu' && st.usc === 'u2', 'Vice: aperto l’evento nella scheda condivisa · ' + JSON.stringify(st));
await S.pa.ctx.close();
// Capo Gruppo: scheda dello staff
S = await mk('cg'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => calsOpen()); await sleep(2200);
ok(await apriEv(S, 'Formazione dei Capi'), 'Capo Gruppo: clic su «Apri»'); await sleep(5500);
st = await S.ev(() => ({ctx:CL.ctx && CL.ctx.id, mode:MODE, usc:USC_CUR}));
ok(st.ctx === 'a-cg' && st.mode === 'staff' && st.usc, 'Capo Gruppo: aperta la scheda dello staff sull’evento · ' + JSON.stringify(st));
await S.pa.ctx.close();
// già dentro la scheda: «Tutti i calendari» sotto «Realizzare», clic su «Apri» → si va all'evento senza ricaricare
S = await mk('cu'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => clOpenProject('a-cu')); await sleep(4500);
await S.ev(() => shGrp('Realizzare')); await sleep(400); await S.ev(() => shCalUni()); await sleep(2500);
await S.ev(() => { window.__nr = 1; });
ok(await S.ev(() => { const r = [...document.querySelectorAll('#panel-pp .cs-r')].find(q => q.querySelector('b').textContent === 'Uscita riservata'); const b = r && r.querySelector('.cs-apri'); if(!b) return false; b.click(); return true; }), 'dentro la scheda: clic su «Apri»');
await sleep(1500);
st = await S.ev(() => ({usc:USC_CUR, nr:window.__nr}));
ok(st.usc === 'u2' && st.nr === 1, 'si apre l’evento senza ricaricare l’app · ' + JSON.stringify(st));
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
