// 29/11: piani e verbali di un tipo che il ruolo attuale non scrive più → sola lettura, senza perdere nulla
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
const now = '2026-10-20T10:00:00Z';
const mk = (k, ruolo, gr) => { const u = db.addUser(k + '@x.it', 'password123', 'Persona ' + k); db.t.pee_profili.push({user_id:u.id, nome:'Persona ' + k, ruolo, branca:'', sezione:'Pesaro', gruppo:gr || '', area_rcdf:'altoadriatico', dashboard:{}}); return u; };
const a = mk('a', 'cds'), b = mk('b', 'cg', 'Pesaro 1'), c = mk('c', 'cu', 'Pesaro 1');
const piano = (id, u, tipo, tit) => db.t.pee_piani.push({id, owner_id:u.id, owner_email:u.email || 'x@x.it', tipo, titolo:tit, anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:{obiettivi:[], azioni:[]}});
piano('p-vecchio', a, 'gruppo', 'Piano di Gruppo di quando ero Capo Gruppo');   // il Commissario era Capo Gruppo
piano('p-giusto', a, 'sezione', 'Progetto di Sezione');
piano('p-cg', b, 'gruppo', 'Piano di Gruppo');
const v = (id, u, tipo, titolo, o) => db.t.pee_verbali.push(Object.assign({id, owner_id:u.id, tipo, data:'2026-11-05', titolo, modalita:'presenza', luogo:'', partecipanti:'', odg:'', sintesi:'x', decisioni:'', azioni:[], prossima:null, stato:'condiviso', approvato_il:null, sez:false, created_at:now, updated_at:now}, o || {}));
v('v-cdg', c, 'cdg', 'Consiglio vecchio del Capo Unità');   // il Capo Unità non scrive il Consiglio di Gruppo
v('v-staff', c, 'staff', 'Staff di novembre');
const errs = [];
const sess = async (u) => { const pa = await person(br, db, {ctx:Object.assign({}, DEV, {viewport:DEV.viewport || {width:1280, height:900}})}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); pa.page.on('pageerror', x => errs.push(x.message)); await loginAs(pa.page, base, u); await sleep(2500); return {pa, P:pa.page, ev:(f, x) => pa.page.evaluate(f, x)}; };
// 1) Commissario: il piano di Gruppo di prima è in sola lettura; il Progetto di Sezione no
let S = await sess(a);
await S.ev(() => pnOpen('p-vecchio')); await sleep(1900);
ok(await S.ev(() => PN.ruolo === 'lettore'), 'piano di un tipo non più del ruolo: sola lettura');
ok(await S.ev(() => /sola lettura/i.test(document.body.innerText) && !!document.getElementById('pn-tit').disabled), 'avviso chiaro e titolo non modificabile');
await S.ev(() => pnBack()); await sleep(800); await S.ev(() => pnOpen('p-giusto')); await sleep(1900);
ok(await S.ev(() => PN.ruolo === 'titolare' && !document.getElementById('pn-tit').disabled), 'il Progetto di Sezione resta modificabile');
await S.pa.ctx.close();
// 2) Capo Gruppo: il suo piano resta suo
S = await sess(b); await S.ev(() => pnOpen('p-cg')); await sleep(1900);
ok(await S.ev(() => PN.ruolo === 'titolare'), 'Capo Gruppo: il Piano di Gruppo resta modificabile');
await S.pa.ctx.close();
// 3) Capo Unità: verbale cdg solo da leggere, verbale staff modificabile
S = await sess(c); await S.ev(() => verbOpen()); await sleep(1800);
await S.ev(() => verbApri('v-cdg')); await sleep(300);
ok(await S.ev(() => !document.getElementById('vb-mod') && !!document.getElementById('vb-rotipo')), 'verbale di tipo non più scrivibile: niente «Modifica», c’è la nota');
await S.ev(() => verbModifica('v-cdg')); await sleep(200);
ok(await S.ev(() => !document.getElementById('vb-salva')), 'neppure per chiamata diretta si apre l’editor');
await S.ev(() => verbApri('v-staff')); await sleep(300);
ok(await S.ev(() => !!document.getElementById('vb-mod') && !document.getElementById('vb-rotipo')), 'verbale di staff: «Modifica» presente');
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
