// Lo staff è della PE (Programmazione Educativa dell'anno), non del singolo ciclo — sito anteprima.
// Si prova con lo script SQL del 30 novembre «acceso» nel finto database (db.sqlPE) e con una persona per ruolo:
// Anna titolare, Dario co-titolare, Bruno collaboratore, Carla lettrice. Due cicli + la Verifica dell'anno.
// Uso: node t_pe_staff.mjs [chromium|webkit|firefox] [larghezza] [altezza]
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium', W = +process.argv[3] || 1280, H = +process.argv[4] || 800;
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true; db.sqlPE = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), D = db.addUser('dario@x.it', 'password123', 'Dario Blu'), B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi'), C = db.addUser('carla@x.it', 'password123', 'Carla Neri');
for(const [u, n] of [[A, 'Anna Rossi'], [D, 'Dario Blu'], [B, 'Bruno Verdi'], [C, 'Carla Neri']]) db.t.pee_profili.push({user_id:u.id, nome:n, ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const mk = async (u) => { const pa = await person(br, db, {ctx:{viewport:{width:W, height:H}}}); await loginAs(pa.page, base, u); await sleep(2000); pa.page.on('dialog', d => d.accept().catch(() => {})); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const citazione = async X => { for(let i = 0; i < 2; i++){ if(await X.ev(() => !!document.getElementById('citation-overlay'))){ await X.P.locator('#citation-overlay .citation-btn').first().click({timeout:2000}).catch(() => {}); await sleep(700); } } };
const soloEmail = (r) => r.map(x => x.email + ':' + x.ruolo).sort().join(',');
const mem = (aid) => db.t.pee_membri.filter(m => m.archivio_id === aid);

// ── Anna: PE con due cicli e la Verifica dell'anno scritta ──
const An = await mk(A);
await An.ev(() => shNew('AN')); await sleep(2500);
await An.P.getByPlaceholder(/Kontiki/).fill('Reparto PE');
await An.P.locator('button:visible', {hasText:'Crea il progetto'}).first().click(); await sleep(3500); await citazione(An);
const c1 = db.t.pee_archivi.find(r => r.user_id === A.id && r.meta && r.meta.mode === 'giovani'); ok(!!c1, 'Anna: primo ciclo creato');
const C1 = c1.id, Y = c1.anno;
const nuovoCiclo = (nome, dal, al) => An.ev(async ([nome, dal, al, da]) => { const d = {v:1, MODE:'giovani', FASCIA, UNIT_NAME:UNIT_NAME || '', obs:{}, pris:{}, scheda:{tipoProgetto:'AN', annoScout:scheda.annoScout, ciclo:{nome, dal, al}, cicloDa:da}, ts:Date.now()}; const r = await dbInsert(Number(CL.ctx.anno), 'Reparto PE · ' + nome, d, clMeta(d)); return r.id; }, [nome, dal, al, C1]);
const C2 = await nuovoCiclo('Secondo ciclo', '2027-01', '2027-03');
const AN = await An.ev(async () => { const R = await annoRowEnsure(Number(CL.ctx.anno)); R.data.ver.bene = 'TESTO-ANNA-BENE'; R.data.ver.migl = 'TESTO-ANNA-MIGL'; await annoPush(R); return R.id; });
ok(!!C2 && !!AN, 'Anna: secondo ciclo e Verifica dell’anno creati');

// ── inviti: si fanno su un ciclo solo, arrivano su tutta la PE ──
await An.ev(() => shShare()); await sleep(1200);
const invita = async (mail, ruolo) => { await An.P.fill('#cl-inv', mail); await An.ev(r => { const s = document.getElementById('cl-invr'); if(s){ s.value = r; s.dispatchEvent(new Event('change', {bubbles:true})); } }, ruolo); await An.ev(() => clInvite()); await sleep(2200); };
await invita('carla@x.it', 'lettore'); await invita('bruno@x.it', 'collaboratore'); await invita('dario@x.it', 'cotitolare');
for(const [nome, mail, ruolo] of [['Carla', 'carla@x.it', 'lettore'], ['Bruno', 'bruno@x.it', 'collaboratore'], ['Dario', 'dario@x.it', 'cotitolare']])
  ok([C1, C2, AN].every(id => mem(id).some(m => m.email === mail && m.ruolo === ruolo)), `${nome} (${ruolo}) è nello staff dei due cicli e della Verifica dell’anno`);
ok(mem(C2).filter(m => m.visto_il).length === 3 && mem(AN).filter(m => m.visto_il).length === 3, 'gli inviti agli altri cicli arrivano «in silenzio» (una sola notifica per persona)');
ok(await An.ev(() => /Programmazione Educativa dell’anno/.test((document.getElementById('cl-shintro') || {}).textContent || '')), 'pagina «Condividi con lo staff»: dice che lo staff è della PE');

// ── Carla (lettrice) ──
const Ca = await mk(C);
ok(await Ca.ev(() => (CL._inv || []).length) === 1, 'Carla: una sola notifica d’invito (non una per ciclo)');
ok(await Ca.ev(async () => (await dbShared()).length) === 2, 'Carla: «Condivisi con me» elenca i due cicli (la riga dell’anno non compare)');
await Ca.ev(id => clOpenShared(id), C1); await sleep(3500); await citazione(Ca);
ok(await Ca.ev(() => !!window.BRO && !CL.ctx.ruolo), 'Carla: apre il ciclo in sola lettura');
await Ca.ev(() => shAnnoV()); await sleep(2500);
const ca = await Ca.ev(() => ({q:[...document.querySelectorAll('.anv-q textarea')].map(t => ({v:t.value, ro:t.readOnly || t.disabled})), n:document.querySelectorAll('main .sh-card2 h3, #panel-pp .sh-card2 h3').length, bn:(document.querySelector('.av-bn') || {}).textContent || '', sug:document.querySelectorAll('.avsg .sg-add').length}));
ok(ca.q.some(x => x.v === 'TESTO-ANNA-BENE') && ca.q.some(x => x.v === 'TESTO-ANNA-MIGL'), 'Carla: legge la Verifica dell’anno di Anna');
ok(ca.q.length > 0 && ca.q.every(x => x.ro), 'Carla: le domande sono in sola lettura');
ok(/Stai leggendo la Verifica dell’anno di Anna Rossi/.test(ca.bn), 'Carla: il riquadro dice di chi è la verifica (' + ca.bn.slice(0, 70) + ')');
ok(ca.sug === ca.q.length, 'Carla: sotto ogni domanda può suggerire (' + ca.sug + ')');
ok(await Ca.ev(() => [...document.querySelectorAll('#panel-pp .sh-card2 h3')].length) >= 3, 'Carla: vede i cicli dell’anno (anche il secondo, non invitato direttamente)');
await Ca.P.locator('.avsg[id="avsg-bene"] .sg-add').click(); await sleep(500);
await Ca.P.fill('#avsg-nm-bene', 'Carla'); await Ca.P.fill('#avsg-ta-bene', 'Aggiungerei le uscite di Pattuglia SUGG-CARLA'); await Ca.P.locator('.avsg[id="avsg-bene"] button.ok').click(); await sleep(1800);
ok(db.t.pee_suggerimenti.some(s => s.archivio_id === AN && s.percorso === 'ANNO:bene' && /SUGG-CARLA/.test(s.testo)), 'Carla: il suggerimento è salvato sulla Verifica dell’anno');
ok(await Ca.ev(() => /SUGG-CARLA/.test(document.getElementById('avsg-bene').textContent)), 'Carla: lo rivede sotto la domanda');
ok(!db.t.pee_archivi.some(r => r.user_id === C.id), 'Carla: nessuna riga «sua» creata (nessuna Verifica dell’anno fantasma)');
await Ca.ev(() => { annoVerSave('bene', 'MANOMESSO'); }); await sleep(1200);
ok(db.t.pee_archivi.find(r => r.id === AN).data.ver.bene === 'TESTO-ANNA-BENE', 'Carla: non riesce a cambiare la verifica');
// da lì apre il secondo ciclo: è condiviso con lei, sempre in sola lettura
await Ca.ev(id => shGoCycle(id), C2); await sleep(3500); await citazione(Ca);
ok(await Ca.ev(id => !!window.BRO && CL.ctx && CL.ctx.id === id, C2), 'Carla: «Apri il ciclo» porta al secondo ciclo condiviso, in sola lettura');

// ── Bruno (collaboratore) ──
const Bu = await mk(B);
await Bu.ev(id => clOpenShared(id), C2); await sleep(3500); await citazione(Bu);
ok(await Bu.ev(() => CL.ctx && CL.ctx.ruolo === 'collaboratore'), 'Bruno: è dentro come collaboratore (dal secondo ciclo)');
await Bu.ev(() => shAnnoV()); await sleep(2500);
const bu = await Bu.ev(() => ({q:[...document.querySelectorAll('.anv-q textarea')].map(t => ({v:t.value, ro:t.readOnly || t.disabled})), sug:document.querySelectorAll('.avsg .sg-add').length}));
ok(bu.q.some(x => x.v === 'TESTO-ANNA-BENE') && bu.q.every(x => x.ro), 'Bruno: legge la verifica e non la scrive');
ok(bu.sug === bu.q.length, 'Bruno: può suggerire come Carla');
ok(!db.t.pee_archivi.some(r => r.user_id === B.id), 'Bruno: nessuna riga «sua» creata');
await Bu.ev(() => shBil()); await sleep(2000);
ok(!db.t.pee_archivi.some(r => r.user_id === B.id), 'Bruno: nemmeno aprendo il Bilancio si crea righe sue');

// ── Dario (co-titolare) ──
const Da = await mk(D);
await Da.ev(id => clOpenShared(id), C1); await sleep(3500); await citazione(Da);
ok(await Da.ev(() => CL.ctx && CL.ctx.ruolo === 'cotitolare'), 'Dario: è dentro come co-titolare');
await Da.ev(() => shAnnoV()); await sleep(2500);
const da = await Da.ev(() => ({q:[...document.querySelectorAll('.anv-q textarea')].map(t => ({v:t.value, ro:t.readOnly || t.disabled})), sg:document.getElementById('avsg-bene').textContent, bn:(document.querySelector('.av-bn') || {}).textContent || '', add:document.querySelectorAll('.avsg .sg-add').length}));
ok(da.q.length > 0 && da.q.every(x => !x.ro), 'Dario: la Verifica dell’anno si scrive');
ok(/SUGG-CARLA/.test(da.sg) && /da leggere/.test(da.sg), 'Dario: legge il suggerimento di Carla («da leggere»)');
ok(da.add === 0, 'Dario: non ha «Suggerisci» (scrive lui)');
ok(/la scrivi insieme a Anna Rossi/.test(da.bn), 'Dario: il riquadro dice che la scrive con Anna');
await Da.P.locator('#anv-bene').click(); await Da.P.keyboard.press('End'); await Da.P.keyboard.type(' +DARIO', {delay:5}); await sleep(2500);
ok(/TESTO-ANNA-BENE \+DARIO/.test(db.t.pee_archivi.find(r => r.id === AN).data.ver.bene), 'Dario: ciò che scrive finisce nella Verifica dell’anno di Anna');
ok(db.t.pee_archivi.filter(r => r.user_id === D.id).length === 0, 'Dario: nessuna riga «sua» creata');
await Da.P.locator('.avsg[id="avsg-bene"] button.ok').first().click(); await sleep(1500);
ok(db.t.pee_suggerimenti.find(s => /SUGG-CARLA/.test(s.testo)).stato === 'letto', 'Dario: segna come letto il suggerimento');
await Da.ev(id => shGoCycle(id), C2); await sleep(3500); await citazione(Da);
ok(await Da.ev(id => CL.ctx && CL.ctx.id === id && CL.ctx.ruolo === 'cotitolare' && !window.BRO, C2), 'Dario: apre il secondo ciclo come co-titolare (non come titolare)');

// ── ruolo: «il più alto vince», cambio e revoca su un ciclo valgono per tutta la PE ──
await An.ev(() => shShare()); await sleep(1500);
const midC = mem(C2).find(m => m.email === 'carla@x.it').id;
await An.ev(m => dbSetRole(m, 'collaboratore'), midC); await sleep(800);
ok([C1, C2, AN].every(id => mem(id).find(m => m.email === 'carla@x.it').ruolo === 'collaboratore'), 'cambio di ruolo di Carla su un ciclo → vale per tutti');
// un terzo ciclo nuovo eredita lo staff
const C3 = await nuovoCiclo('Terzo ciclo', '2027-04', '2027-06');
ok(soloEmail(mem(C3)) === soloEmail(mem(C1)) && mem(C3).length === 3, 'ciclo nuovo: eredita tutto lo staff con i ruoli di oggi');
// una copia e un progetto indipendente partono senza staff e non entrano nella PE
const copia = await An.ev(async id => { const prima = new Set((await dbList()).map(r => r.id)); await clDup(id, Number(CL.ctx.anno)); await new Promise(r => setTimeout(r, 1500)); return ((await dbList()).find(r => !prima.has(r.id)) || {}).id; }, C1);
ok(!!copia && mem(copia).length === 0, 'copia: parte senza staff e senza inviti');
// la revoca
const midB = mem(C3).find(m => m.email === 'bruno@x.it').id;
await An.ev(m => dbRevoke(m), midB); await sleep(800);
ok(![C1, C2, C3, AN].some(id => mem(id).some(m => m.email === 'bruno@x.it')), 'revoca di Bruno su un ciclo → fuori da tutta la PE');
await Bu.ev(async () => { try{ _shRaw = null; }catch(e){} return 1; });
// sotto carico (Firefox) la sessione di Bruno può essere ancora in ripristino: si attende che CL.user ci sia prima di interrogare
for (let k = 0; k < 30 && !(await Bu.ev(() => !!(typeof CL !== 'undefined' && CL.user)).catch(() => false)); k++) await sleep(500);
ok(await Bu.ev(async () => (await dbShared(true)).length) === 0, 'Bruno: non vede più nulla di Anna');
ok(db.t.pee_archivi.filter(r => r.user_id === A.id).length === 5 && db.t.pee_archivi.find(r => r.id === AN).data.ver.bene.includes('+DARIO'), 'i dati di Anna (3 cicli, la copia e la verifica) sono intatti');

const nerr = [An, Ca, Bu, Da].reduce((n, X) => n + X.pa.errors.length, 0); ok(nerr === 0, 'nessun errore di pagina (' + nerr + ')'); if(nerr) console.log([...An.pa.errors, ...Ca.pa.errors, ...Bu.pa.errors, ...Da.pa.errors].slice(0, 10));
await br.close(); process.exit(summary() ? 1 : 0);
