// 2/12: il Capo Gruppo si invita da «Condividi»: vede tutto il progetto E usa i nomi dello staff, in un gesto solo.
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
const base = (await serve()) + (process.env.TESTROOT === '1' ? '' : 'anteprima/');
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true; db.sqlStaff = true;
const U = {}; const add = (k, nome) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); };
add('cu', 'Ugo CU'); add('cg', 'Carla CG'); add('vc', 'Vera Vice'); add('co', 'Cosimo Cotit');
const errs = [];
const mk = async (k) => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:!DEV.viewport ? {width:1280, height:900} : DEV.viewport, acceptDownloads:true})}); pa.page.on('pageerror', e => errs.push(k + ': ' + e.message)); await loginAs(pa.page, base, U[k]); await sleep(2200); return {P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const box = S => S.ev(() => { const b = document.getElementById('cg-box'); return b ? b.innerText : ''; });
const cons = () => db.t.pee_staff_consensi.map(r => r.email).sort();
const mem = () => db.t.pee_membri.map(r => r.email).sort();
const apri = async S => { await S.ev(() => { window.shShare ? window.shShare() : clShow('share'); }); await sleep(1800); };

const C = await mk('cu');
await C.ev(() => exStart()); await sleep(2500);
await C.ev(() => { window.confirm = () => true; scheda.pp.staffTab = [{ruolo:'CU', nome:'Ugo CU', mail:'cu@x.it'}, {ruolo:'CG', nome:'Carla CG', mail:'Cg@x.it'}, {ruolo:'VCU', nome:'Bea Verdi', mail:'bea@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); gGo('1a'); }); await sleep(900);

console.log('── 1 · la vecchia casella non c’è più sotto la tabella');
ok(await C.ev(() => !document.getElementById('cons-box') && !document.getElementById('cg-box') && !/Chi vede la tabella del mio staff/.test(document.body.textContent)), 'sezione 1a: nessuna casella sul consenso');

console.log('── 2 · in Condividi: email presa dalla tabella, niente da scrivere');
await apri(C);
ok(await C.ev(() => !!document.getElementById('cg-box')), 'blocco «Capo Gruppo» presente in Condividi');
let b = await box(C);
ok(/Capo Gruppo/.test(b) && /Carla CG/.test(b) && /cg@x\.it/.test(b) && /Non ha ancora accesso/.test(b), 'mostra nome ed email dalla tabella (minuscole) · ' + b.replace(/\s+/g, ' ').slice(0, 200));
ok(/anche le bozze non ancora consegnate/.test(b), 'avvisa che vede anche le bozze');
ok(await C.ev(() => !document.getElementById('cg-mail')), 'nessun campo email da riempire');
ok(await C.ev(() => !/Carla CG/.test((document.getElementById('cl-sp-list') || {textContent:''}).textContent) && /Bea Verdi/.test((document.getElementById('cl-sp-list') || {textContent:''}).textContent)), 'l’elenco «Dallo staff» non ripete il Capo Gruppo, ma le altre persone sì');
ok(await C.ev(() => { const bs = [...document.querySelectorAll('#cg-box button')].map(x => x.textContent.trim()); return bs.includes('Invita il Capo Gruppo') && !bs.includes('Togli'); }), 'un solo pulsante: «Invita il Capo Gruppo»');

console.log('── 3 · un gesto: invito + autorizzazione');
await C.ev(() => cgInvita()); await sleep(2200);
ok(mem().includes('cg@x.it') && cons().includes('cg@x.it'), 'invitato come membro E autorizzato sullo staff');
ok(db.t.pee_membri.find(r => r.email === 'cg@x.it').ruolo === 'lettore', 'ruolo: lettore');
b = await box(C);
ok(/Vede tutto/.test(b) && /Vede tutto il progetto e usa i nomi del tuo staff/.test(b) && /Togli/.test(b) && !/Invita il Capo Gruppo/.test(b.replace(/Invita il Capo Gruppo$/, '')) , 'stato «Vede tutto» con «Togli» · ' + b.replace(/\s+/g, ' ').slice(0, 260));
ok(await C.ev(() => /cg@x\.it/.test(document.getElementById('cl-mem').textContent)), 'compare anche nell’elenco «Hanno accesso»');
await C.ev(() => cgInvita()); await sleep(1200);
ok(mem().filter(e => e === 'cg@x.it').length === 1 && cons().length === 1, 'secondo clic: nessun doppione');

console.log('── 4 · lato Capo Gruppo: vede il progetto e i nomi');
const G = await mk('cg'); await sleep(1200);
ok(await G.ev(async () => { const l = await dbShared(); return l.some(x => /Esempio/.test(x.titolo || x.title || '')); }), 'il progetto compare in «Condivisi con me»');
ok(await G.ev(async () => { const r = await CL.sb.rpc('pee_staff_unita_visibili', {p_anno:null}); return Array.isArray(r.data) && r.data.length > 0; }), 'il Capo Gruppo legge lo staff dell’Unità (RPC)');
const gp = await C.ev(() => CL.ctx.id); await G.ev(id => clOpenShared(id), gp).catch(() => {}); await sleep(3000); await apri(G);
ok(await G.ev(() => CL.ctx && !!(window.BRO || CL.ctx.ruolo) && !document.getElementById('cg-box') && /Il titolare di questo progetto è/.test(document.body.innerText)), 'il Capo Gruppo (lettore) non vede il blocco di invito');

console.log('── 5 · Togli: tutti e due insieme');
await C.ev(() => cgTogli('cg@x.it')); await sleep(2200);
ok(!mem().includes('cg@x.it') && !cons().includes('cg@x.it'), 'tolti accesso al progetto e autorizzazione');
b = await box(C); ok(/Non ha ancora accesso/.test(b), 'torna allo stato iniziale');

console.log('── 6 · stati a metà (dati già salvati prima di oggi)');
await C.ev(() => CL.sb.rpc('pee_staff_consenso_imposta', {p_email:'cg@x.it', p_on:true})); await C.ev(() => { CONS.st = ''; cgRefresh(); }); await sleep(1500); await apri(C);
b = await box(C);
ok(/non vede ancora il progetto/.test(b) && /Invita anche al progetto/.test(b), 'solo autorizzazione sullo staff (come prima di oggi): propone di invitarlo anche al progetto');
await C.ev(() => cgInvita()); await sleep(2000);
ok(mem().includes('cg@x.it') && cons().length === 1 && /Vede tutto/.test(await box(C)), 'completato: membro + autorizzato, nessuna autorizzazione persa');
// solo membro (invitato prima da elenco), senza autorizzazione
await C.ev(() => CL.sb.rpc('pee_staff_consenso_imposta', {p_email:'cg@x.it', p_on:false})); await C.ev(() => { CONS.st = ''; cgRefresh(); }); await sleep(1500); await apri(C);
b = await box(C);
ok(/non l’autorizzazione per i nomi dello staff/.test(b) && /Autorizza anche lo staff/.test(b), 'solo invito al progetto: propone «Autorizza anche lo staff»');
await C.ev(() => cgInvita()); await sleep(1800);
ok(cons().includes('cg@x.it') && mem().filter(e => e === 'cg@x.it').length === 1, 'completato senza reinvitare');
// «Togli accesso» dall’elenco membri lascia l’autorizzazione: il blocco lo dice
const mid = db.t.pee_membri.find(r => r.email === 'cg@x.it').id;
await C.ev(id => clRevoke(id), mid); await sleep(1800);
ok(!mem().includes('cg@x.it') && cons().includes('cg@x.it') && /non vede ancora il progetto/.test(await box(C)), 'revoca dall’elenco membri: il blocco mostra lo stato a metà');

console.log('── 7 · altre persone autorizzate e campo «un’altra persona»');
await C.ev(() => { document.getElementById('cons-mail').value = ' Vice@x.it '; consAutorizza(); }); await sleep(1800);
ok(cons().includes('vice@x.it'), 'si autorizza un’altra persona (solo staff)');
b = await box(C); ok(/altre persone/i.test(b) && /vice@x\.it/.test(b), 'compare in «Altre persone che usano i nomi del tuo staff»');
await C.ev(() => { document.getElementById('cons-mail').value = 'non-una-mail'; consAutorizza(); }); await sleep(500);
ok(/Controlla l’email/.test(await box(C)), 'email non valida: rifiutata');
await C.ev(() => { document.getElementById('cons-mail').value = 'cu@x.it'; consAutorizza(); }); await sleep(1500);
ok(/Non puoi autorizzare te stesso/.test(await box(C)), 'non ci si autorizza da soli');
await C.ev(() => consTogli('vice@x.it')); await sleep(1500);
ok(!cons().includes('vice@x.it'), 'tolta');

console.log('── 8 · CG senza email nella tabella');
await C.ev(() => { scheda.pp.staffTab = [{ruolo:'CU', nome:'Ugo CU', mail:'cu@x.it'}, {ruolo:'CG', nome:'Carla CG', mail:''}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await apri(C);
b = await box(C);
ok(/manca l’email di Carla CG/.test(b) && await C.ev(() => !!document.getElementById('cg-mail')), 'manca l’email: chiede di scriverla');
await C.ev(() => { document.getElementById('cg-mail').value = 'storto'; cgInvita(); }); await sleep(500);
ok(/Controlla l’email/.test(await box(C)) && !mem().includes('storto'), 'email non valida: nessun invito');
await C.ev(() => { document.getElementById('cg-mail').value = 'cu@x.it'; cgInvita(); }); await sleep(500);
ok(/tuo indirizzo/.test(await box(C)), 'la propria email: rifiutata');
await C.ev(() => { document.getElementById('cg-mail').value = ' CG@x.it '; cgInvita(); }); await sleep(2500);
ok(mem().includes('cg@x.it') && cons().includes('cg@x.it'), 'email scritta a mano: invito + autorizzazione');
ok(await C.ev(() => (scheda.pp.staffTab.find(r => r.ruolo === 'CG') || {}).mail === 'cg@x.it'), 'l’email viene aggiunta alla tabella dello staff');
// nessuna riga CG
await C.ev(() => { scheda.pp.staffTab = [{ruolo:'CU', nome:'Ugo CU', mail:'cu@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await apri(C);
ok(/non c’è ancora il Capo Gruppo/.test(await box(C)), 'nessun Capo Gruppo in tabella: campo email');

console.log('── 9 · il Capo Gruppo sei tu');
await C.ev(() => { scheda.pp.staffTab = [{ruolo:'CG', nome:'Ugo CU', mail:'CU@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await apri(C);
b = await box(C); ok(/il Capo Gruppo sei tu/.test(b) && !/Invita il Capo Gruppo/.test(b), 'email uguale alla tua: nessun invito proposto');

console.log('── 10 · solo il titolare');
await C.ev(() => { scheda.pp.staffTab = [{ruolo:'CU', nome:'Ugo CU', mail:'cu@x.it'}, {ruolo:'CG', nome:'Carla CG', mail:'cg@x.it'}, {ruolo:'VCU', nome:'Cosimo', mail:'co@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); });
await C.ev(async () => { await dbInvite(CL.ctx.id, 'co@x.it', 'cotitolare'); }); await sleep(600);
const pid = await C.ev(() => CL.ctx.id);
const K = await mk('co'); await sleep(1200); await K.ev(id => clOpenShared(id), pid).catch(() => {}); await sleep(3000);
ok(await K.ev(() => CL.ctx && CL.ctx.ruolo) === 'cotitolare', 'il co-titolare apre il progetto');
await apri(K);
ok(await K.ev(() => !document.getElementById('cg-box') && !!document.getElementById('cl-mem')), 'il co-titolare vede Condividi ma non il blocco Capo Gruppo (l’autorizzazione è dell’account del titolare)');

console.log('── 11 · progetto personale: niente blocco');
const P2 = await mk('vc'); await P2.ev(() => exStart()); await sleep(2000);
await P2.ev(() => { scheda.tipoProgetto = 'PP'; }); await apri(P2);
ok(await P2.ev(() => !document.getElementById('cg-box')), 'Progetto Personale: nessun blocco Capo Gruppo');

ok(errs.length === 0, 'nessun errore di pagina · ' + errs.join(' | ').slice(0, 300));
const f = summary(); await br.close(); process.exit(f ? 1 : 0);
