// Attività formativa unica: stessa scheda nel percorso e nell'evento, copia completa, ritorno dall'evento, momenti di prima
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
import { FakeDB, serve, launch, person, sleep, ok, summary, loginAs } from './harness.mjs';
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
const br = await launch(engine);
const db = new FakeDB(); db.sql13 = true;
const ua = db.addUser('anna@x.it', 'password123', 'Anna Verdi'), uc = db.addUser('carla@x.it', 'password123', 'Carla Neri'), ud = db.addUser('dario@x.it', 'password123', 'Dario Blu');
for (const [u, n] of [[ua, 'Anna Verdi'], [uc, 'Carla Neri'], [ud, 'Dario Blu']]) db.t.pee_profili.push({user_id:u.id, nome:n, ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
const att = (t, d) => ({testo:t, link:'', lancio:'x ' + t, sviluppo:'', conclusione:'', vBene:'', vMigl:'', vAgg:'', ax:d ? {data:d} : undefined});
const us = (id, t, d) => ({id, cr:1, testo:t, modello:'sede', ax:{data:d, durata:'giorno', pres:{ad:[]}, luogo:{}}, prog:{}, hid:{}, own:{}});
const pri = (a, p, d, al) => ({ambito:a, necessita:'n', percorso:p, obiettivi:[0], idr:[0], tempistica:'', tDal:d, tAl:al});
db.t.pee_archivi.push({id:'c1', user_id:ua.id, anno:2026, titolo:'Programmazione Annuale 2026-27 · Reparto', meta:{mode:'giovani', fascia:'E', tipo:'AN', nome:'Reparto'},
  data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto', pris:{P1:true, C1:true, S1:true}, scheda:{tipoProgetto:'AN', annoScout:'2026-27', ciclo:{nome:'I trimestre', dal:'2026-10', al:'2026-12'},
    uscite:{r0:Object.assign(us('r0', 'Prima riunione', '2026-11-07'), {prog:{u1:{k:'nuova', g:1, ord:1, dur:20, t:'Merenda dei ragazzi', f:[]}}}), s1:Object.assign(us('s1', 'Bivacco di staff', '2026-11-22'), {dest:'staff', prog:{x1:{k:'nuova', g:1, ord:1, dur:30, t:'Segreto del programma', f:[]}, x2:{k:'nuova', g:1, ord:2, dur:30, t:'Momento di Carla', aff:'carla@x.it', f:[]}}})}, priorita:[pri('P', 'P1', '2026-10', '2026-12'), pri('C', 'C1', '2026-10', '2026-12'), pri('S', 'S1', '2026-11', '2026-12')],
    pp:{sezione:'Pesaro', gruppo:'1', staffTab:[{ruolo:'CU', nome:'Anna Verdi', mail:'anna@x.it'}, {ruolo:'CU', nome:'Carla Neri', mail:'carla@x.it'}]},
    percorsiExtra:[{prioritaIdx:0, percorsoId:'P1', ambito:'P', attivita:[att('Gioco A', '2026-11-07')]}, {prioritaIdx:1, percorsoId:'C1', ambito:'C', attivita:[att('Cerchio', '2026-11-14')]}, {prioritaIdx:2, percorsoId:'S1', ambito:'S', attivita:[att('Veglia', '2026-11-28')]}]}},
  created_at:'2026-10-12T09:00:00Z', updated_at:'2026-10-12T09:00:00Z'});
db.t.pee_membri.push({id:'m2', archivio_id:'c1', email:'dario@x.it', ruolo:'lettore', owner_id:ua.id, owner_email:'anna@x.it', visto_il:null, email_prima:null, created_at:'2026-10-12T09:30:00Z'}, {id:'m1', archivio_id:'c1', email:'carla@x.it', ruolo:'collaboratore', owner_id:ua.id, owner_email:'anna@x.it', visto_il:null, email_prima:null, created_at:'2026-10-12T09:30:00Z'});
const memb = () => db.t.pee_membri.find(m => m.id === 'm1');


const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1400, height:900}}}); const A = pa.page, ea = (f, x) => A.evaluate(f, x);
A.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 250)));
await loginAs(A, base, ua); await sleep(1200); A.evaluate(() => shOpen('c1', 0)).catch(() => {}); await sleep(3000);
await ea(() => { document.querySelectorAll('#g-modal .ppb-c').forEach(c => { c.checked = true; }); if(document.querySelector('#g-modal.show .ppb-ask')) _ppbGo(); }); await sleep(1500);
await ea(() => shPF()); await sleep(1200);
ok(await ea(() => !!document.querySelector('.pf-cols .pf-left .pfx') && !!document.querySelector('.pf-cols .pf-right#pf-mine')), 'la pagina ha due parti: proposte a sinistra, il tuo percorso a destra');
const errs = []; A.on('pageerror', e => errs.push(String(e).slice(0, 200)));
// 1. dal paniere: il record ha tutti i campi e la scheda ha i blocchi
const nome = await ea(() => { pfxSet('mode', 't'); pfxArea(3); return (window._pfL || [])[0]; }); await sleep(300);
await ea(() => pfAddS(0)); await sleep(500);
const R = await ea(() => { const x = pfList()[0]; return {id:x.id, nome:x.nome, scopo:!!x.scopo, dur:x.dur, tt:x.tt.length, mat:x.mat.length, hasV:'vBene' in x}; });
ok(R.scopo && R.dur > 0 && R.hasV, 'il record nasce completo: scopo, durata, verifica a tre campi ' + JSON.stringify(R));
const nb = await ea(() => document.querySelectorAll('.pf-c[data-id] details.pf-b').length);
ok(nb === 7, 'la scheda ha i 7 blocchi (' + nb + ')');
const tit = await ea(() => [...document.querySelectorAll('.pf-c details.pf-b > summary b')].map(b => b.textContent).join('|'));
ok(/Identità\|Perché\|Come si conduce\|Cosa serve\|Cura\|Dove e quando\|Dopo/.test(tit), 'titoli dei blocchi: ' + tit);
ok(await ea(() => document.querySelectorAll('.pf-c textarea.pf-big').length === 3), 'Lancio, Sviluppo, Conclusione sono campi grandi');
// 2. scrivo nella scheda: righe, cura, verifica; poi la metto nell'evento
await ea(id => { pfSet(id, 'sic', 'Attenzione ai sassi'); pfRowAdd(id, 'tt', {dur:7, cosa:'Giro di presentazioni', chi:'Anna'}); pfRowAdd(id, 'mat', {cosa:'Cartoncini', q:5, qm:'fissa', prov:'unita', carico:'ragazzi'}); pfRowAdd(id, 'links', {n:'Guida', u:'https://example.org/g'}); pfPboTog(id, 'pioggia'); pfPbo(id, 'pioggia', 'Dentro in sede'); pfSet(id, 'vBene', 'Buon clima'); pfSet(id, 'vMigl', 'Più tempo'); pfSet(id, 'vAgg', 'Anticipare'); }, R.id); await sleep(300);
await ea(id => pfSet(id, 'ev', 's1', true), R.id); await sleep(500);
const B = await ea(() => { const u = uscMap().s1; const k = Object.keys(u.prog).find(q => u.prog[q].pfId && !u.prog[q].del); const m = u.prog[k]; return {k, f:m.f, lan:!!m.lan || !!m.svi, sic:m.sic, tt:(m.tt || []).map(r => r.cosa), bm:(u.ax.bm[k] || []).map(r => r.cosa), links:(m.links || []).length, pbo:m.pbo, vBene:m.vBene, vMigl:m.vMigl, vAgg:m.vAgg, cresce:m.cresce, pfF:m.pfF, dur:m.dur}; });
ok(B.f.includes('lsn') && B.f.includes('link') && B.f.includes('ver'), 'il blocco dell’evento ha Lancio/Sviluppo/Conclusione, Link e «Dopo»: ' + B.f.join(','));
ok(B.sic === 'Attenzione ai sassi' && B.tt.includes('Giro di presentazioni') && B.bm.includes('Cartoncini') && B.links === 1 && B.pbo.pioggia === 'Dentro in sede', 'la copia nell’evento è completa (sicurezza, scaletta, materiali, link, piano B)');
ok(B.vBene === 'Buon clima' && B.vMigl === 'Più tempo' && B.vAgg === 'Anticipare', 'anche i tre campi di verifica passano nell’evento');
if(process.env.SHOT){ await ea(() => { document.querySelectorAll('.pf-c details.pf-b').forEach(d => { d.open = true; }); }); await sleep(300); await A.setViewportSize({width:1400,height:4200}); await sleep(400); const c = await A.$('.pf-c'); await c.screenshot({path:'/tmp/pf_card.png'}); }
// 3. scrivo nell'evento: torna nel percorso
await ea(k => { uscOpen('s1'); }, B.k); await sleep(600);
await ea(k => { uscBlkSet(k, 'svi', 'Sviluppo scritto nell’evento'); uscBlkSet(k, 'vAgg', 'Aggiusto dall’evento'); uscBlkSet(k, 'cresce', 'Fiducia'); const u = uscCur(); u.ax.bm[k].push({cosa:'Pennarelli', q:3}); uscSave(); }, B.k); await sleep(1200);
const X = await ea(id => { const x = pfList().find(z => z.id === id); return {s:x.sviluppo, a:x.vAgg, o:x.obiettivo, mat:x.mat.map(r => r.cosa)}; }, R.id);
ok(X.s === 'Sviluppo scritto nell’evento' && X.a === 'Aggiusto dall’evento' && X.o === 'Fiducia' && X.mat.includes('Pennarelli'), 'quello che scrivi nell’evento torna nel percorso ' + JSON.stringify(X));
// 4. l'editor dell'evento mostra i campi
const evh = await ea(k => { USC_OPEN[k] = true; USC_FOPEN[k + '|ver'] = true; USC_FOPEN[k + '|lsn'] = true; uscRe(); return (document.getElementById('usc-b-' + k) || document.body).innerText; }, B.k); await sleep(300);
ok(/dopo: come è andata/i.test(evh) && /lancio/i.test(evh), 'nell’evento compaiono «Dopo: come è andata» e Lancio/Sviluppo/Conclusione');
// 5. modifico dalla scheda un'altra volta: l'evento si aggiorna
await ea(id => pfSet(id, 'lancio', 'Nuovo lancio'), R.id); await sleep(300);
ok(await ea(k => uscMap().s1.prog[k].lan === 'Nuovo lancio', B.k), 'cambiando il lancio nella scheda cambia nell’evento');
// 6. record di prima: verifica unica -> «Cosa è andato bene», scopo dal paniere; blocco di prima con passi -> L/S/C
await ea(() => { scheda.pf.push({id:'fold', nome:'Il patto dello staff', cat:'', sit:'', desc:'', obiettivo:'', lancio:'L', sviluppo:'S', conclusione:'C', ev:'', verifica:'andata bene così'}); uscMap().s1.prog.lg = {k:'mf', g:1, ord:9, dur:30, t:'Momento vecchio', f:['sch','scal','mat','sic','ben','pb','chi'], mfScopo:'Scopo vecchio', mfPassi:'Apro\nCentro\nChiudo', sic:'Torcia'}; pfList(); });
const L = await ea(() => { const x = pfList().find(z => z.id === 'fold'); return {vb:x.vBene, ver:x.verifica, scopo:!!x.scopo}; });
ok(L.vb === 'andata bene così' && L.ver === 'andata bene così', 'la verifica di prima diventa «Cosa è andato bene» e il vecchio testo resta');
ok(L.scopo, 'il record di prima prende lo scopo dalla scheda del paniere');
await ea(() => { pfAdoptAll(); }); await sleep(200);
const G = await ea(() => { const m = uscMap().s1.prog.lg; const x = pfList().find(z => z.id === m.pfId); return {pf:!!m.pfId, lan:m.lan, svi:m.svi, con:m.con, passi:m.mfPassi, f:m.f, x:x && {nome:x.nome, lancio:x.lancio, sic:x.sic, scopo:x.scopo, ev:x.ev}}; });
ok(G.pf && G.lan === 'Apro' && G.svi === 'Centro' && G.con === 'Chiudo' && G.passi === 'Apro\nCentro\nChiudo' && G.f.includes('ver'), 'il momento nato nel calendario diventa un’attività del percorso e i passi diventano L/S/C: ' + JSON.stringify(G));
ok(G.x && G.x.nome === 'Momento vecchio' && G.x.lancio === 'Apro' && G.x.sic === 'Torcia' && G.x.scopo === 'Scopo vecchio' && G.x.ev === 's1', 'il nuovo record ha il testo del blocco: ' + JSON.stringify(G.x));
// 7. togliere il blocco dall'evento libera l'attività
await ea(() => { const u = uscMap().s1; u.prog.lg.del = true; uscSave(); }); await sleep(1000);
ok(await ea(() => { const m = uscMap().s1.prog.lg; const x = pfList().find(z => z.id === m.pfId); return x && x.ev === ''; }), 'tolto il blocco dall’evento, l’attività non ci torna da sola');
// 8. Word di una attività
const [dw] = await Promise.all([A.waitForEvent('download', {timeout:60000}), ea(id => pfDocx(id), R.id)]);
ok(/Attivita_formativa_/.test(dw.suggestedFilename()), 'Word di una sola attività: ' + dw.suggestedFilename());
{ const zz = await JSZip.loadAsync(await (await import('fs')).promises.readFile(await dw.path())); const xml = (await zz.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' '); 
  ok(/Scaletta/.test(xml) && /Giro di presentazioni/.test(xml) && /Cartoncini/.test(xml) && /Casco|sassi/.test(xml) && /Dentro in sede/.test(xml) && /Aggiusto|Anticipare/.test(xml), 'il Word contiene scaletta, materiali, sicurezza, Piano B e verifica'); }
// 9. l'altro bottone: Word di tutto il percorso
const [dw2] = await Promise.all([A.waitForEvent('download', {timeout:60000}), ea(() => pfDocx())]);
ok(/Percorso_formativo_/.test(dw2.suggestedFilename()), 'Word di tutto il percorso');
ok(errs.length === 0, 'nessun errore JS ' + errs.join(' | '));
summary(); await br.close(); process.exit(0);
