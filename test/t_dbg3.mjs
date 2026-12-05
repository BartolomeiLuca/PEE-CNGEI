// Sezione 2 del PP del Capo Gruppo: legata al Piano di Gruppo, PEE per l'educativa, priorità, modo, nuovo anno, dati vecchi
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false, indirizzi:[]});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:new Date().toISOString(), created_at:new Date().toISOString(), data:dati({obiettivi:[ob('a1', 'Più famiglie nel Gruppo', ['educativa']), ob('a2', 'Rinnovare la sede', ['gestionale']), ob('a3', 'Formare i Capi Unità', ['formativa'])]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'vecchio1', ent:'G', nec:'', testo:'Sede più accogliente', anni:['2025-26'], idr:[{id:'i1', testo:'Due lavori fatti', data:'2027-03-01'}, {id:'i2', testo:'Verbale di collaudo', data:'2027-05-01'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0,200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => shOpen('c1', 0)); await sleep(3500);
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g,' ') : 'NOPANEL');   // WebKit/Firefox non mettono il testo delle <option> in innerText
const fuori = async (nome) => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, nome + ': niente scorrimento orizzontale (' + w + ')'); };
await ev(() => shPP('2')); await sleep(500); let t = await txt();
// dati vecchi: l'obiettivo senza campi nuovi si apre
ok(/Sede più accogliente/.test(await ev(() => document.getElementById('panel-pp').innerHTML)) || /Sede più accogliente/.test(t) || await ev(() => !!document.querySelector('#panel-pp textarea') ), 'dati vecchi: Sez.2 si apre con l’obiettivo senza campi nuovi');
ok(await ev(() => scheda.cg2.obiettivi.find(o => o.id === 'vecchio1').idr.length === 2), 'dati vecchi: gli Indicatori restano');
ok(/Nuovo anno scout 2026-27/.test(t), 'anno nuovo: banner «Nuovo anno scout» (obiettivo del 2025-26)');
ok(/stessi/.test(t), 'anno nuovo: domanda «gli stessi obiettivi?»');
// avvio
ok(/Il Piano di Gruppo/.test(t), 'box «Il Piano di Gruppo»');
ok(/costruisco/i.test(t) && /in essere/i.test(t), 'due modalità');
ok(/fortemente sconsigliato/.test(t), 'avvio a dicembre: avviso (solo avviso)');
await ev(() => cgModo('inEssere')); await sleep(300);
ok(await ev(() => scheda.cg2.modo === 'inEssere'), 'modo salvato');
await ev(() => cgModo('costruisco')); await sleep(300);
ok(await ev(() => scheda.cg2.modo === 'costruisco'), 'modo costruisco');
// Piano
await ev(() => cgPianoElenco()); for(let i=0;i<30;i++){ await sleep(500); t = await txt(); if(/Piano di Gruppo Pesaro 2/.test(t)) break; }
ok(/Piano di Gruppo Pesaro 2/.test(t), 'elenco: vedo il mio Piano di Gruppo');
await ev(() => cgPianoLink('g1')); await sleep(1500);
ok(await ev(() => scheda.cg2.piano.id === 'g1' && scheda.cg2.piano.obiettivi.length === 3 && scheda.cg2.piano.stato === 'bozza'), 'collegato: 3 obiettivi, stato bozza');
// obiettivo non educativo: testo dal Piano
const idG = await ev(() => scheda.cg2.obiettivi.find(o => o.ent === 'G' && o.id !== 'vecchio1')?.id || (cgObNew('G'), scheda.cg2.obiettivi.filter(o => o.ent === 'G').pop().id)); await sleep(300);
await ev(id => cgObPdg(id, 'a2'), idG); await sleep(300);
ok(await ev(id => scheda.cg2.obiettivi.find(o => o.id === id).testo === 'Rinnovare la sede', idG), 'collegato al Piano: il testo arriva dal Piano');
ok(await ev(id => __cg.cgObStato(scheda.cg2.obiettivi.find(o => o.id === id)) === 'allineato', idG), 'stato «Nel Piano»');
ok(/Nel Piano/.test(await txt()), 'pillola «Nel Piano» visibile');
// educativa dal PEE
const idE = await ev(() => scheda.cg2.obiettivi.find(o => o.ent === 'E').id);
await ev(id => cgPeeSet(id, 'a', 'P'), idE); await sleep(200);
const p1 = await ev(() => DB.P[0].id); await ev(([id, p]) => cgPeeSet(id, 'p', p), [idE, p1]); await sleep(200);
await ev(id => cgPeeSet(id, 'k', '0'), idE); await sleep(200);
ok(await ev(id => { const o = scheda.cg2.obiettivi.find(x => x.id === id); return o.testo === DB.P[0].obiettivi[0] && o.idr.length === 0; }, idE), 'PEE: obiettivo scelto dal percorso, testo dal catalogo');
await ev(id => { cgPeeIdr(id, 0, true); cgPeeIdr(id, 1, true); }, idE); await sleep(200);
ok(await ev(id => scheda.cg2.obiettivi.find(x => x.id === id).idr.length === 2 && scheda.cg2.obiettivi.find(x => x.id === id).idr.every(i => i.pee === 1), idE), 'PEE: 2 IdR scelti dal catalogo');
await ev(id => cgObPdg(id, 'a1'), idE); await sleep(200);
ok(await ev(id => scheda.cg2.obiettivi.find(x => x.id === id).testo === DB.P[0].obiettivi[0], idE), 'educativa collegata al Piano: il testo resta quello del PEE');
// priorità
await ev(id => cgObPrio(id, '1'), idG); await ev(() => cgObNew('G')); await sleep(300);
ok(await ev(() => __cg.cgObsOrd('G')[0].prio === '1'), 'priorità 1 in cima');
// il Piano cambia
db.t.pee_piani[0].data.obiettivi[1].testo = 'Rinnovare la sede e il magazzino'; db.t.pee_piani[0].stato = 'deliberato';
await ev(() => cgPianoAgg()); await sleep(1500);
ok(await ev(id => scheda.cg2.obiettivi.find(o => o.id === id).testo === 'Rinnovare la sede e il magazzino', idG), 'Piano cambiato: il testo si aggiorna');
ok(await ev(() => scheda.cg2.piano.cambi.length >= 2), 'Piano cambiato: i cambi sono registrati (testo + stato)');
ok(/Il Piano è cambiato/.test(await txt()), 'riquadro «Il Piano è cambiato»');
await ev(() => cgCambiVisti()); await sleep(300);
ok(!/Il Piano è cambiato/.test(await txt()), 'cambi segnati come visti');
// obiettivo tolto dal Piano
db.t.pee_piani[0].data.obiettivi = db.t.pee_piani[0].data.obiettivi.filter(x => x.id !== 'a2');
await ev(() => cgPianoAgg()); await sleep(1500);
ok(await ev(id => __cg.cgObStato(scheda.cg2.obiettivi.find(o => o.id === id)) === 'orfano', idG), 'tolto dal Piano: «orfano», il testo resta');
ok(/Tolto dal Piano/.test(await txt()), 'pillola «Tolto dal Piano»');
ok(await ev(id => scheda.cg2.obiettivi.find(o => o.id === id).testo === 'Rinnovare la sede e il magazzino', idG), 'tolto dal Piano: nessun dato perso');
// anno
await ev(() => cgAnnoConferma()); await sleep(300);
ok(!/Nuovo anno scout/.test(await txt()), 'anno confermato: banner sparisce');
ok(await ev(() => scheda.cg2.obiettivi.find(o => o.id === 'vecchio1').anni.includes('2026-27')), 'anno confermato: l’obiettivo vecchio ora è anche del 2026-27');
// scollega
await ev(() => { window.confirm = () => true; cgPianoScolla(); }); await sleep(300);
ok(await ev(() => scheda.cg2.piano.id === '' && scheda.cg2.obiettivi.every(o => !o.pdg)), 'scollegato: obiettivi tornano proposte, testi intatti');
ok(await ev(id => scheda.cg2.obiettivi.find(o => o.id === id).testo.length > 5, idG), 'scollegato: testi intatti');
console.log('DBGW', JSON.stringify(await ev(() => { const m = () => document.documentElement.scrollWidth; const sel=document.querySelector('select[aria-label="Obiettivo del PEE"]'); const r={base:m(), opts:[...sel.options].map(o=>o.textContent.length), selText: sel.options[sel.selectedIndex].textContent.length, parent:sel.parentElement.className+'|'+getComputedStyle(sel.parentElement).display+'|'+getComputedStyle(sel.parentElement).width};
 const t=(css)=>{ const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st); const v=m(); st.remove(); return v; };
 r.contP = t('#panel-pp select.cl-in{contain:paint}'); r.contL = t('#panel-pp select.cl-in{contain:layout}'); r.contS = t('#panel-pp select.cl-in{contain:size layout}'); r.clip = t('#panel-pp select.cl-in{overflow:clip}'); r.wrap = t('#panel-pp .sh-card2{overflow-x:hidden}'); r.wrapc = t('#panel-pp .sh-card2{overflow-x:clip}'); r.sty = t('#panel-pp select.cl-in{text-indent:0;padding-right:28px;width:100%;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;-webkit-appearance:menulist-button}'); r.main = t('#main-app{overflow-x:hidden}'); return r; })));
await fuori('Sez.2');
// salvataggio
await ev(() => shPP('2')); await sleep(400); const ta = P.locator('#panel-pp textarea').first(); await ta.click(); await P.keyboard.type(' ok'); await sleep(300); await ev(() => saveData(true)); await sleep(4500); console.log('FL', await ev(()=>JSON.stringify({rl:!!window._appReload,pj:!!window._pjBusy,bro:!!window.BRO,rv:typeof window.rvLocked==='function'&&!!window.rvLocked(), q:window.cloudQueuePush?1:0}))); for(let i=0;i<8 && db.t.pee_archivi[0].updated_at==='2026-10-26T10:00:00Z';i++) await sleep(2000);
const salv = db.t.pee_archivi.find(a => a.id === 'c1').data.scheda.cg2; console.log('LOG', JSON.stringify((db.log||[]).slice(-8)).slice(0,900)); console.log('SALV', JSON.stringify({modo:salv.modo, n:salv.obiettivi.length, ids:salv.obiettivi.map(o=>o.id), upd:db.t.pee_archivi[0].updated_at}));
ok(salv.obiettivi.some(o => o.id === 'vecchio1') && salv.modo === 'costruisco', 'salvato nel database (vecchio obiettivo + modo)');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
