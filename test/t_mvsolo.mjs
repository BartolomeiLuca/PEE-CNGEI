// Osservazione condivisa: il titolare può chiudere il valore anche con la sola sua voce (30/11)
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/'; const db = new FakeDB();
const u = db.addUser('anna@x.it', 'password123', 'Anna Verdi');
db.t.pee_profili.push({user_id:u.id, nome:'Anna Verdi', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_archivi.push({id:'pe', user_id:u.id, anno:2026, titolo:'Programmazione Annuale 2026-27 · Reparto', meta:{mode:'giovani', fascia:'E', tipo:'AN', nome:'Reparto'}, data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto', scheda:{tipoProgetto:'AN', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'1'}}}, created_at:'2026-10-21T10:00:00Z', updated_at:'2026-10-21T10:00:00Z'});
const br = await launch(process.argv[2] || 'chromium');
const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
await loginAs(P, base, u); await sleep(1200); P.evaluate(() => shOpen('pe', 0)).catch(() => {}); await sleep(3500);

const card = id => ev(i => mvCardHTML({id: i}), id);
const st = id => ev(i => mvState(i).k, id);
await ev(() => { mvM(); mvSetMode(true); setObs('P1', 6); setObs('C1', 'n'); mvRecompute(); });
let h = await card('P1');
ok(await st('P1') === 'solo' && /solo la tua risposta/.test(h), 'da solo: «per ora c\'è solo la tua risposta»');
ok(/id="mvsolo-P1"[^>]*>Chiudi con il mio valore/.test(h), 'il titolare vede «Chiudi con il mio valore»');
// collaboratore e lettore non decidono
await ev(() => { CL.ctx = Object.assign({}, CL.ctx || {}, {ruolo: 'collaboratore'}); });
ok(!/mvsolo-P1/.test(await card('P1')), 'il collaboratore non vede il pulsante');
await ev(() => { CL.ctx = Object.assign({}, CL.ctx || {}, {ruolo: 'cotitolare'}); });
ok(/mvsolo-P1/.test(await card('P1')), 'il co-titolare lo vede');
await ev(() => { CL.ctx = null; });
// chiudo con il mio valore, senza motivazione
await ev(() => { const b = document.createElement('div'); b.innerHTML = mvCardHTML({id:'P1'}); const btn = b.querySelector('#mvsolo-P1'); const m = /mvDecide\('P1',([^)]*)\)/.exec(btn.getAttribute('onclick')); window._cl = m[1]; });
ok(await ev(() => window._cl) === '6', 'il pulsante chiude con il valore 6');
ok(await ev(() => mvDecide('P1', 6)) === true, 'chiusura accettata senza motivazione (valore = media)');
ok(await st('P1') === 'dec' && await ev(() => obs.P1) === 6, 'stato «deciso», valore 6');
h = await card('P1'); ok(/Deciso da/.test(h) && !/mvsolo-P1/.test(h), 'la scheda dice «Deciso da…» e il pulsante sparisce');
// «Non osservato» da solo si chiude con 'n'
ok(/mvDecide\('C1','n'\)/.test(await card('C1')), 'anche «Non osservato» si può chiudere');
// più avanti arriva Carla con un valore diverso: «da riguardare»
await ev(() => { scheda.mv.by['carla@x.it'] = {nome:'Carla', v:{P1:9}, note:{}, at:{P1: Date.now() + 5000}}; });
ok(await st('P1') === 'rev', 'se arriva un valore diverso dopo la chiusura: «da riguardare»');
await br.close(); summary(); process.exit(0);
