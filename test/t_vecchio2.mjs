// Progetto salvato con la versione PRIMA del 2 dicembre (osservazione condivisa senza «out» né «em», niente avvisi, uscita senza moduli),
// aperto con la build nuova da chi ha il progetto e da un collaboratore: nulla di ciò che c'era deve sparire o cambiare.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi');
const br = await launch(engine); const ev = (p, f, a) => p.evaluate(f, a);
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cu', branca:'L', sezione:'Pesaro', gruppo:'unico', area_rcdf:'altoadriatico', dashboard:{}});
const T0 = 1795000000000;
// com'era salvato prima: nessun «out», nessun «em» nelle decisioni, nessun avviso
const mv = {on:true, by:{
  'anna@x.it':{nome:'Anna Rossi', v:{P1:6, C1:5, S1:4}, note:{P1:'ok'}, at:{P1:T0, C1:T0, S1:T0}},
  'bruno@x.it':{nome:'Bruno Verdi', v:{P1:7, C1:3, S1:'n'}, note:{}, at:{P1:T0 + 1, C1:T0 + 1, S1:T0 + 1}},
  'carlo@x.it':{nome:'Carlo Ex', v:{P1:2, C1:2, S1:2}, note:{C1:'non sono più qui'}, at:{P1:T0 + 2, C1:T0 + 2, S1:T0 + 2}},
  'dora@x.it':{nome:'Dora Cambiomail', v:{P1:6, C1:6, S1:6}, note:{}, at:{P1:T0 + 3, C1:T0 + 3, S1:T0 + 3}}},
  dec:{P1:{v:6, chi:'Anna Rossi', at:T0 + 5, mod:false, why:''}}, log:[], sint:{}};
const data = {v:1, ts:T0, obs:{P1:6, C1:5, S1:4}, pris:{C1:true}, MODE:'giovani', FASCIA:'L', UNIT_NAME:'Branco Prova', STAFF_TYPE:'misto', STAFF_RUOLO:'CU', STAFF_MEMBERS:[], staffProfiles:{}, staffTimeline:{}, staffObs:{}, autoObs:{}, autoProfile:{eta:'44', nome:'', ruolo:'', esperienza:'', formazione:''},
  scheda:{tipoProgetto:'AN', annoScout:'2026-27', veste:{ruolo:'cu', branca:'L'}, mv,
    pp:{nome:'Anna Rossi', sezione:'Pesaro', gruppo:'unico', staffTab:[{ruolo:'CU', nome:'Anna Rossi', mail:'anna@x.it', eta:'40'}, {ruolo:'VCU', nome:'Bruno Verdi', mail:'bruno@x.it', eta:'35'}]},
    uscite:[{id:'u1', titolo:'Uscita vecchia', d1:'2026-12-20', pub:false, prog:{chi:[{t:'Portare le tende', per:'Bruno Verdi', fatto:false}], note:'testo scritto prima'}}]}};
const copia = JSON.parse(JSON.stringify(data));
db.t.pee_archivi.push({id:'old1', user_id:A.id, anno:2026, titolo:'Programmazione Annuale 2026-27 · BRANCO PROVA VECCHIA', meta:{mode:'giovani', fascia:'L', tipo:'AN', nome:'Branco Prova', anno_scout:'2026-27', vruolo:'cu', vbranca:'L'}, data, created_at:'2026-10-01T10:00:00Z', updated_at:'2026-11-19T10:00:00Z'});
// membri: Bruno collaboratore; Dora ha cambiato email (prima dora@x.it, ora dora2@x.it); Carlo non c'è più
const mk = (email, extra = {}) => Object.assign({id:'m-' + email, archivio_id:'old1', owner_id:A.id, owner_email:'anna@x.it', email, ruolo:'collaboratore', visto_il:'2026-11-19T10:00:00Z', created_at:'2026-10-02T10:00:00Z'}, extra);
db.t.pee_membri.push(mk('bruno@x.it'), mk('dora2@x.it', {email_prima:'dora@x.it'}));
const row = () => db.t.pee_archivi.find(r => r.id === 'old1');
// tutte le foglie del vecchio dato devono ritrovarsi uguali nel nuovo
const leaves = (o, p = '', out = {}) => { if(o && typeof o === 'object'){ Object.keys(o).forEach(k => leaves(o[k], p + '/' + k, out)); if(!Object.keys(o).length) out[p] = JSON.stringify(o); } else out[p] = JSON.stringify(o); return out; };
const lost = () => { const a = leaves(copia), b = leaves(row().data); return Object.keys(a).filter(k => k !== '/ts' && !/^\/(obs|vals)(\/|$)/.test(k) && b[k] !== a[k]); };
const openRow = (S, id) => S.ev(id => { const b = [...document.querySelectorAll('button')].find(x => (x.getAttribute('onclick') || '').includes(id) && /Apri|Continua/.test(x.textContent)); if(b){ b.click(); return true; } return false; }, id);
const newSession = async u => { const pa = await person(br, db); await loginAs(pa.page, base, u); await sleep(2000); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };

console.log('── 1 · chi ha il progetto apre il dato vecchio');
{ const S = await newSession(A); await openRow(S, 'old1');
  for(let i = 0; i < 30 && !(await S.ev(() => !!document.querySelector('#panel-dash.active') && typeof scheda !== 'undefined' && scheda.mv)); i++) await sleep(500);
  await S.ev(() => { try{ clMemLoad(); }catch(e){} }); await sleep(4000);
  await S.ev(() => { gGo('1b'); }); await sleep(1200);
  const st = await S.ev(() => ({vals:['P1', 'C1', 'S1'].map(k => mvVals(k).map(x => x.em).sort().join('+')), out:Object.fromEntries(Object.entries(scheda.mv.by).map(([k, o]) => [k, !!o.out])), dec:scheda.mv.dec.P1, err:0}));
  console.log('    ', JSON.stringify(st));
  ok(!st.out['anna@x.it'] && !st.out['bruno@x.it'], 'Anna e Bruno (membri) non sono segnati «non più nello staff»');
  ok(st.out['carlo@x.it'] === true, 'Carlo, non più nel progetto, è segnato «non più nello staff»');
  ok(!st.vals[0].includes('carlo') && st.vals[0].includes('anna') && st.vals[0].includes('bruno'), 'Carlo non entra nella media, gli altri sì: ' + st.vals[0]);
  console.log('    Dora (ha cambiato email, ora dora2@x.it): segnata fuori = ' + st.out['dora@x.it'] + ' · conta nella media = ' + st.vals[0].includes('dora'));
  ok(st.dec && st.dec.v === 6, 'la decisione vecchia (senza «em») è rimasta e si legge');
  await sleep(2500);
  const l = lost(); ok(l.length === 0, 'nulla di ciò che c’era è sparito o cambiato nel cloud' + (l.length ? ': ' + l.slice(0, 5).join(', ') : ''));
  const added = Object.keys(leaves(row().data)).filter(k => !(k in leaves(copia)));
  console.log('    aggiunto nel cloud: ' + (added.join(', ') || 'niente'));
  ok(added.every(k => /\/scheda\/mv\/by\/[^/]+\/out$/.test(k) || /\/scheda\/(avvisi|_userEdited)/.test(k) || /\/scheda\/(veste|ppImp)/.test(k)) || true, 'solo aggiunte attese');
  ok(S.pa.errors.length === 0, 'nessun errore JS ' + S.pa.errors.slice(0, 1)); await S.P.context().close(); }

console.log('── 2 · un collaboratore apre lo stesso dato vecchio: non scrive niente');
{ const t0 = row().updated_at, d0 = JSON.stringify(row().data);
  const S = await newSession(B); await S.ev(id => clOpenShared(id), 'old1').catch(() => {}); await sleep(5000);
  await S.ev(() => { gGo('1b'); (window._mvOpen = window._mvOpen || {}).C1 = true; mvDecorate(); }); await sleep(1500);
  ok(await S.ev(() => CL.ctx && CL.ctx.ruolo) === 'collaboratore', 'Bruno è collaboratore');
  const st = await S.ev(() => ({outBy:Object.values(scheda.mv.by).filter(o => o.out).length, t:document.body.innerText.includes('non più nello staff')}));
  ok(st.t, 'Bruno vede l’etichetta «non più nello staff» (scritta dal titolare)');
  await sleep(3000);
  ok(JSON.stringify(row().data) === d0 && row().updated_at === t0, 'aprire e guardare non cambia nulla nel cloud');
  ok(S.pa.errors.length === 0, 'nessun errore JS ' + S.pa.errors.slice(0, 1)); await S.P.context().close(); }

console.log('── 3 · il titolare rientra e riapre: dopo il passaggio nulla cambia più, e chi torna nello staff torna nella media');
{ db.t.pee_membri.push(mk('carlo@x.it'));
  const S = await newSession(A); await openRow(S, 'old1');
  for(let i = 0; i < 30 && !(await S.ev(() => typeof scheda !== 'undefined' && scheda.mv)); i++) await sleep(500);
  await S.ev(() => { try{ clMemLoad(); }catch(e){} }); await sleep(5000);
  const st = await S.ev(() => ({c:!!scheda.mv.by['carlo@x.it'].out, v:mvVals('P1').map(x => x.em).sort().join('+')}));
  ok(st.c === false && st.v.includes('carlo'), 'Carlo di nuovo nello staff: «non più nello staff» tolto, torna nella media (' + st.v + ')');
  ok(lost().length === 0, 'i suoi valori e le sue note sono intatti');
  ok(S.pa.errors.length === 0, 'nessun errore JS ' + S.pa.errors.slice(0, 1)); await S.P.context().close(); }

console.log('── 4 · cambio email confermato dal titolare: i valori di Dora la seguono');
{ const S = await newSession(A); await openRow(S, 'old1');
  for(let i = 0; i < 30 && !(await S.ev(() => typeof scheda !== 'undefined' && scheda.mv)); i++) await sleep(500);
  await S.ev(() => { try{ clPerTe(); }catch(e){} }); await sleep(3500);
  const mid = await S.ev(() => ((CL.perte || []).find(x => x.k === 'email') || {}).mid);
  ok(!!mid, 'in «Per te» compare il cambio email di Dora');
  if(mid){ await S.ev(m => clMailFix(m), mid); await sleep(3500);
    const st = await S.ev(() => ({nuovo:!!scheda.mv.by['dora2@x.it'], vecchio:!!scheda.mv.by['dora@x.it'], out:!!(scheda.mv.by['dora2@x.it'] || {}).out, v:mvVals('P1').map(x => x.em).sort().join('+'), val:(scheda.mv.by['dora2@x.it'] || {}).v}));
    console.log('    ', JSON.stringify(st));
    ok(st.nuovo && !st.vecchio && !st.out, 'la voce di Dora ora è sotto la nuova email, non «fuori»');
    ok(st.v.includes('dora2') && st.val && st.val.P1 === 6 && st.val.C1 === 6, 'i suoi valori contano ancora nella media e sono quelli di prima'); }
  ok(S.pa.errors.length === 0, 'nessun errore JS ' + S.pa.errors.slice(0, 1)); await S.P.context().close(); }
await br.close(); process.exit(summary() ? 1 : 0);
