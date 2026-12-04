// PP Capo Gruppo (cg2): creazione dalla finestra, elenco progetti, compatibilità con vecchi PP e col PP da Capo Unità
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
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
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), B = db.addUser('bruno@x.it', 'password123', 'Bruno Neri');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_profili.push({user_id:B.id, nome:'Bruno Neri', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
// vecchio PP di un Capo Gruppo, nel formato del Capo Unità: non deve cambiare
const vecchio = {v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2', nome:'Anna Rossi'}, veste:{ruolo:'cg', branca:'E'}}};
db.t.pee_archivi.push({id:'old1', user_id:A.id, anno:2025, titolo:'PP vecchio', meta:{mode:'giovani', tipo:'PP', fascia:'E'}, data:vecchio, created_at:'2026-01-20T10:00:00Z', updated_at:'2026-01-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0,200)));
await loginAs(P, base, A); await sleep(1500);
// finestra «Nuovo progetto»
await ev(() => shNew()); await sleep(400);
let dlg = await ev(() => document.body.innerText.replace(/\s+/g, ' '));
ok(/Progetto Personale da Capo Gruppo \(sul Piano di Gruppo\)/.test(dlg), 'Finestra: c’è «Progetto Personale da Capo Gruppo (sul Piano di Gruppo)»');
ok(!/Progetto Personale da Capo Unità/.test(dlg), 'Finestra: senza Unità non c’è il PP da Capo Unità');
await ev(() => { const r = document.querySelector('input[name=sh-tipo][value=PPG]'); r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true})); }); await sleep(200);
const vis = await ev(() => ({br: !document.getElementById('sh-nbrw') || document.getElementById('sh-nbrw').hidden, un: !document.getElementById('sh-nunw') || document.getElementById('sh-nunw').hidden}));
ok(vis.br && vis.un, 'Finestra: niente Branca e niente Nome Unità');
await ev(() => shCreateAsk()); await sleep(5000);
const creato = db.t.pee_archivi.filter(r => r.id !== 'old1');
ok(creato.length === 1, 'creato un progetto nuovo (' + creato.length + ')');
const c = creato[0] || {data:{scheda:{}}};
ok(c.data.MODE === 'staff' && c.data.STAFF_RUOLO === 'CG' && c.data.scheda.tipoProgetto === 'PP' && c.data.scheda.ppModello === 'cg2', 'dati: staff + CG + PP + cg2');
ok(!c.data.FASCIA && !(c.data.scheda.veste || {}).branca, 'nessuna Branca nei dati');
ok(/Progetto Personale Capo Gruppo/.test(c.titolo || ''), 'titolo: ' + c.titolo);
await sleep(3000);
const t = await ev(() => (document.getElementById('panel-pp') || {innerText:''}).innerText.replace(/\s+/g, ' '));
ok(/A che punto sei/.test(t) && /Sezione 5/.test(t), 'dopo la creazione si apre «A che punto sei»');
// elenco progetti
await ev(() => shGoHome()); await sleep(1500);
const lista = await ev(() => document.body.innerText.replace(/\s+/g, ' '));
ok(/Progetto Personale · Capo Gruppo/.test(lista) || /Progetto Personale Capo Gruppo/.test(lista), 'elenco: il nuovo PP è riconoscibile');
// il vecchio PP resta com'era e si apre come prima
await ev(() => shOpen('old1', 0)); await sleep(6000);
const vi = await ev(() => ({ppr: isPPR(), mode: MODE, f: FASCIA, nav: (shNavItems().map(x => x.id).filter(Boolean).join(','))}));
ok(!vi.ppr && vi.mode === 'giovani' && vi.f === 'E', 'vecchio PP del CG (formato Capo Unità): si apre come prima ' + JSON.stringify(vi));
ok(/pp1/.test(vi.nav) && !/pp0.*Minime/.test(vi.nav), 'vecchio PP: menu del Capo Unità');
const v2 = db.t.pee_archivi.find(r => r.id === 'old1'); ok(JSON.stringify(v2.data) === JSON.stringify(vecchio), 'vecchio PP: dati identici nel database');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
summary(); await br.close(); process.exit(0);
