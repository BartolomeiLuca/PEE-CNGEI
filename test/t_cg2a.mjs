import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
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
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0,200)));
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
await loginAs(P, base, A); await sleep(1200);
await ev(() => shOpen('c1', 0)); await sleep(3500);
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g,' ') : 'NOPANEL');   // WebKit/Firefox non mettono il testo delle <option> in innerText
let t = await txt(); console.log('HOME:', t.slice(0,300));
ok(/A che punto sei/.test(t), 'home «A che punto sei»');
ok(/Sezione 1 · Osservazione e Analisi delle Minime Entità/.test(t), 'home: 5 Sezioni CG');
ok(await ev(() => isPPR() && szPP()), 'isPPR e szPP');
const menu = await ev(() => Array.from(document.querySelectorAll('#sh-nav button, .sh-nav button, nav button')).map(b => b.innerText.trim()).filter(Boolean).slice(0, 12));
console.log('menu', menu);
const fuori = async (n) => { const r = await ev(() => { const W = window.innerWidth; return {sw: document.documentElement.scrollWidth, W, over: [...document.querySelectorAll('#panel-pp textarea, #panel-pp input, #panel-pp select, #panel-pp button')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > W + 1 || b.left < -1); }).length, small: [...document.querySelectorAll('#panel-pp button, #panel-pp select, #panel-pp input:not([type=checkbox])')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height < 30; }).length}; }); ok(r.sw <= r.W + 1 && r.over === 0, n + ': nulla esce dallo schermo (' + JSON.stringify(r) + ')'); };
// Sezione 1
await ev(() => shPP('1')); await sleep(400); t = await txt();
ok(/Minima Entità Educativa/.test(t) && /Minima Entità Territoriale/.test(t), 'Sez.1: 5 Minime Entità');
const nta = await ev(() => document.querySelectorAll('#panel-pp textarea').length);
ok(nta === 23 * 2 + 5, 'Sez.1: 23 righe x2 + 5 spiegazioni (' + nta + ')');
// compila una necessità e sceglila
await ev(() => { const t = document.querySelectorAll('#panel-pp textarea'); const nec = t[1]; nec.value = 'Poca collaborazione tra Unità'; nec.dispatchEvent(new Event('input', {bubbles:true})); nec.dispatchEvent(new Event('change', {bubbles:true})); });
await sleep(300);
ok(await ev(() => !!document.querySelector('#cg-sc-E input[type=checkbox]')), 'Sez.1: necessità scritta compare tra le scelte');
await ev(() => { document.querySelector('#cg-sc-E input[type=checkbox]').click(); }); await sleep(200);
await ev(() => { const s = document.getElementById('cg-sp-E'); s.value = 'Perché sì'; s.dispatchEvent(new Event('input', {bubbles:true})); });
ok(await ev(() => __cg.cgNecScelte('E').length === 1 && scheda.cg2.scelte.E.spieg === 'Perché sì'), 'Sez.1: scelta e spiegazione salvate');
ok(await ev(() => scheda.cg2.analisi.ce.nec === 'Poca collaborazione tra Unità'), 'Sez.1: testo salvato nei dati');
await fuori('Sez.1'); await ev(() => window.scrollTo(0,0)); await P.screenshot({path:'/tmp/cg_s1.png'});
// digitazione vera (con l'editor del testo dell'app)
{ const ta = P.locator('#panel-pp textarea[aria-label="Aspetti positivi emersi: Contesto Educativo"]'); await ta.scrollIntoViewIfNeeded(); await ta.click(); await P.keyboard.type('Unità affiatate, molta energia'); await P.keyboard.press('Tab'); await sleep(900);
  ok(await ev(() => /Unità affiatate, molta energia/.test(scheda.cg2.analisi.ce.pos)), 'digitazione vera: il testo arriva nei dati');
  await P.screenshot({path:'/tmp/cg_type.png'}); }
// su telefono: il tasto «Sezioni» della barra in basso apre l'elenco
if (await ev(() => window.innerWidth < 900)) { await ev(() => shPP('0')); await sleep(300);
  const bt = P.locator('button', {hasText: /^\s*Sezioni\s*$/}).last(); await bt.click(); await sleep(500);
  const sh = await ev(() => document.body.innerText.replace(/\s+/g, ' '));
  ok(/Obiettivi e Indicatori di Risultato/.test(sh) && /Minime Entità/.test(sh), 'telefono: «Sezioni» mostra le 5 Sezioni del Capo Gruppo');
  await ev(() => { try{ shSheetClose(); }catch(e){} }); }
// Sezione 2
await ev(() => shPP('2')); await sleep(400); t = await txt();
ok(/Minima Entità Formativa/.test(t) && /Indicatori di Risultato/.test(t), 'Sez.2 apre');
ok(await ev(() => scheda.cg2.obiettivi.length === 5), 'Sez.2: un obiettivo vuoto per entità');
await ev(() => { const c = scheda.cg2; const o = c.obiettivi.find(x => x.ent === 'E'); if(!o.idr.length){ cgIdrNew(o.id); cgIdrNew(o.id); } cgObSet(o.id, 'testo', 'Più collaborazione'); cgIdrSet(o.id, o.idr[0].id, 'testo', 'A'); cgIdrSet(o.id, o.idr[0].id, 'data', '2027-05-01'); cgIdrSet(o.id, o.idr[1].id, 'testo', 'B'); cgIdrSet(o.id, o.idr[1].id, 'data', '2027-06-01'); });
ok(await ev(() => __cg.cgStato(2) === 'In corso' && __cg.cgObOk(scheda.cg2.obiettivi.find(x => x.ent === 'E'))), 'Sez.2: stato e obiettivo valido');
await ev(() => cgObNew('G')); await sleep(300);
ok(await ev(() => scheda.cg2.obiettivi.filter(o => o.ent === 'G').length === 2), 'Sez.2: aggiungi obiettivo');
await ev(() => { const o = scheda.cg2.obiettivi.find(x => x.ent === 'G'); cgIdrSet(o.id, o.idr[0].id, 'data', '2035-01-01'); shPP('2'); }); await sleep(300);
ok((await txt()).includes('Oltre i 3 anni'), 'Sez.2: avviso oltre 3 anni');
await fuori('Sez.2'); await ev(() => window.scrollTo(0,0)); await P.screenshot({path:'/tmp/cg_s2.png'});
// check-list
await ev(() => shPP('c')); await sleep(300); t = await txt(); await fuori('Check-list');
ok(/Check-list del progetto/.test(t) && /Nell’app: 1 Minime Entità su 5/.test(t.replace(/\s+/g,' ')) || /Nell’app/.test(t), 'Checklist con controlli automatici');
{ const n = await ev(() => document.querySelectorAll('#panel-pp textarea[oninput^="cgChk("]').length); ok(n === 15, 'Checklist: 15 voci (' + n + ')'); }
// stub e invii
for (const s of ['3','4','5']) { await ev((s) => shPP(s), s); await sleep(200); }
await ev(() => shPP('i')); await sleep(300); t = await txt(); await fuori('Invii');
ok(/Commissario di Sezione come tutor locale/.test(t) && /FOR-G/.test(t) && !/Capo Gruppo mentore/.test(t), 'Invii: testi del Capo Gruppo (FOR-G, Commissario tutor locale)');
await ev(() => { ppMailOpen('avvio'); }); await sleep(300);
const ml = await ev(() => ({ov: document.getElementById('pp-mail-ov') && document.getElementById('pp-mail-ov').innerText.replace(/\s+/g,' '), body: document.getElementById('pp-mail-body').value, sub: document.getElementById('pp-mail-sub').value}));
ok(!/CC: Capo Gruppo/.test(ml.ov) && /CC: Commissario di Sezione/.test(ml.ov), 'Mail: niente campo «CC: Capo Gruppo», c’è il Commissario');
ok(/FOR-G/.test(ml.body) && /Sono Capo Gruppo/.test(ml.body) && !/Unità/.test(ml.body), 'Mail avvio: testo del Capo Gruppo');
ok(/Avvio Progetto Personale/.test(ml.sub), 'Mail avvio: oggetto');
await ev(() => { ppMailSet('tutorMail','tutor@x.it',1); ppMailSet('cdsMail','cds@x.it',1); ppMailSet('area','altoadriatico'); });
const em = await ev(() => ppMailEmails());
ok(em.to[0] === 'tutor@x.it' && em.cc.includes('cds@x.it') && !em.cc.some(x => /rcdf/.test(x)), 'Mail avvio: A Tutor, CC Commissario, ICdF no (' + JSON.stringify(em) + ')');
await ev(() => { ppMailClose(); ppMailOpen('prima'); }); await sleep(300);
const em2 = await ev(() => ppMailEmails()); ok(em2.cc.some(x => /rcdf/.test(x)), 'Mail primo invio: ICdF in CC');
const b2 = await ev(() => document.getElementById('pp-mail-body').value); ok(/fino alla Sezione 3/.test(b2) && /Piano di Gruppo/.test(b2), 'Mail primo invio: testo');
await ev(() => ppMailClose());
// Word
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportSchedaDocx('prima'))]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const xml = await z.file('word/document.xml').async('string'); const wt = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Scheda di Programmazione del Piano di Gruppo/.test(wt) && /Minima Entità Territoriale/.test(wt) && /Poca collaborazione tra Unità/.test(wt) && /Più collaborazione/.test(wt), 'Word: Sezioni 1 e 2 con i dati');
ok(/Aspetti positivi emersi/.test(wt) && /Priorità 1/.test(wt) && /Indicatori di risultato/.test(wt), 'Word: tabelle come da LG');
console.log('FILE', dl.suggestedFilename());
// persistenza: salva e riapri
await ev(() => saveData(true)); await sleep(4500);
const saved = db.t.pee_archivi.find(r => r.id === 'c1');
ok(saved && saved.data.scheda.cg2 && saved.data.scheda.cg2.analisi.ce.nec === 'Poca collaborazione tra Unità', 'salvato nel database');
ok(saved.data.scheda.ppModello === 'cg2' && saved.data.MODE === 'staff', 'campi di base intatti');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
await P.screenshot({path:'/tmp/cg2_home.png'});
summary(); await br.close(); process.exit(0);
