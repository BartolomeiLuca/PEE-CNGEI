// Modifiche contemporanee: due persone sullo stesso progetto (titolare + co-titolare), anche con una scheda rimasta ferma ("vecchia").
// Si controlla che nessuna modifica vada persa in silenzio: campi diversi si sommano, liste si uniscono, sullo stesso campo vince l'ultima
// e la versione sostituita resta in «Versioni precedenti».
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi');
const br = await launch(engine); const ev = (p, f, a) => p.evaluate(f, a);

// ── preparazione: Anna ha il progetto, Bruno è co-titolare ──
const pa = await person(br, db); await loginAs(pa.page, base, A);
await ev(pa.page, () => exStart()); await sleep(2500);
await ev(pa.page, () => { scheda.pp.staffTab = [{ruolo:'CU',nome:'Anna Rossi',mail:'anna@x.it',eta:'40'},{ruolo:'VCU',nome:'Bruno Verdi',mail:'bruno@x.it',eta:'35'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); gGo('1a'); });
await sleep(800);
await pa.page.click('#prog-mode >> text=Programmazione condivisa'); await sleep(800);
await pa.page.locator('#staff-tab .st-acc').nth(0).click();
await pa.page.waitForSelector('.sp-chk:checked', {timeout:8000});
await pa.page.evaluate(() => { const c = document.querySelector('.sp-chk:checked'); const s = document.getElementById('sp-ru-' + c.dataset.i); if(s) s.value = 'cotitolare'; });
await pa.page.evaluate(() => clStaffBulk()); await sleep(1800);
await pa.page.evaluate(() => { try{ clClose(); }catch(e){} try{ gGo('1a'); }catch(e){} }); await sleep(600);
const row = () => db.t.pee_archivi.find(r => /Esempio/.test(r.titolo));
const pid = row().id;
const pb = await person(br, db); await loginAs(pb.page, base, B); await sleep(1500);
await ev(pb.page, id => clOpenShared(id), pid).catch(() => {}); await sleep(3000);
ok(await ev(pb.page, () => CL.ctx && CL.ctx.ruolo) === 'cotitolare', 'Bruno è co-titolare');
const P = (p) => p; // alias
// utente "vero": segna la modifica come fatta da una persona, poi salva
const edit = (p, fn, arg) => ev(p, ([src, a]) => { _clTouched = true; _clUserAt = Date.now(); (new Function('a', 'return (' + src + ')(a)'))(a); saveData(true); }, [fn.toString(), arg]);
// rende la scheda di una persona "ferma": non riceve le novità finché non la sblocco
const freeze = p => ev(p, () => { window.__rc0 = window.clRemoteChanged; window.clRemoteChanged = function(){}; });
const thaw = p => ev(p, () => { if(window.__rc0) window.clRemoteChanged = window.__rc0; });
const dbpp = () => row().data.scheda.pp;
const snaps = () => db.t.pee_versioni.filter(v => v.archivio_id === pid);
const bothClean = async () => { for(let i = 0; i < 20; i++){ const s = await Promise.all([pa.page, pb.page].map(p => ev(p, () => !!(CL.pending || CL.busy)))); if(!s[0] && !s[1]) return true; await sleep(700); } return false; };
await sleep(2500);

console.log('── 1 · campi diversi toccati nello stesso momento (la scheda di Bruno è ferma)');
await freeze(pb.page);
await edit(pa.page, () => { scheda.pp.cognomeProvaA = 'testo di Anna'; }); await sleep(3500);
ok(dbpp().cognomeProvaA === 'testo di Anna', 'Anna ha salvato');
await edit(pb.page, () => { scheda.pp.cognomeProvaB = 'testo di Bruno'; }); await sleep(6000);
ok(dbpp().cognomeProvaA === 'testo di Anna' && dbpp().cognomeProvaB === 'testo di Bruno', 'nel cloud ci sono tutte e due le modifiche: ' + JSON.stringify({a:dbpp().cognomeProvaA, b:dbpp().cognomeProvaB}));
ok(await ev(pb.page, () => scheda.pp.cognomeProvaA) === 'testo di Anna', 'la pagina di Bruno ha ricevuto anche quella di Anna');
await thaw(pb.page); await sleep(3500);
ok(await ev(pa.page, () => scheda.pp.cognomeProvaB) === 'testo di Bruno', 'la pagina di Anna ha ricevuto quella di Bruno');
ok(await bothClean(), 'nessun salvataggio rimasto in sospeso');

console.log('── 2 · stesso campo toccato da tutte e due (la scheda di Bruno è ferma)');
const n0 = snaps().length;
await freeze(pb.page);
await edit(pa.page, () => { scheda.pp.ctxSez = 'Versione di Anna'; }); await sleep(3500);
await edit(pb.page, () => { scheda.pp.ctxSez = 'Versione di Bruno'; }); await sleep(6000);
ok(dbpp().ctxSez === 'Versione di Bruno', 'sullo stesso campo vince chi ha salvato per ultimo: ' + dbpp().ctxSez);
const sn = snaps(); const hasA = sn.some(v => JSON.stringify(v.data).includes('Versione di Anna'));
ok(hasA, 'la versione di Anna è rimasta in «Versioni precedenti» (' + (sn.length - n0) + ' nuove versioni)');
ok(dbpp().cognomeProvaA === 'testo di Anna' && dbpp().cognomeProvaB === 'testo di Bruno', 'il resto del progetto non è stato toccato');
await thaw(pb.page); await sleep(3500);
ok(await ev(pa.page, () => scheda.pp.ctxSez) === 'Versione di Bruno', 'Anna vede la versione di Bruno dopo l’aggiornamento');
ok(await bothClean(), 'nessun salvataggio in sospeso');

console.log('── 3 · due persone aggiungono una riga alla stessa lista');
await freeze(pb.page);
await edit(pa.page, () => { scheda.pp.staffTab.push({ruolo:'AC', nome:'Carla Nuova', mail:'carla@x.it'}); }); await sleep(3500);
await edit(pb.page, () => { scheda.pp.staffTab.push({ruolo:'AC', nome:'Dario Nuovo', mail:'dario@x.it'}); }); await sleep(6000);
const nomi = dbpp().staffTab.map(r => r.nome);
ok(nomi.includes('Carla Nuova') && nomi.includes('Dario Nuovo') && nomi.includes('Anna Rossi') && nomi.includes('Bruno Verdi'), 'nella tabella staff ci sono tutte le persone: ' + nomi.join(', '));
ok(nomi.filter(n => n === 'Carla Nuova').length === 1 && nomi.filter(n => n === 'Dario Nuovo').length === 1, 'nessun doppione');
await thaw(pb.page); await sleep(3000); ok(await bothClean(), 'nessun salvataggio in sospeso');

console.log('── 4 · una persona toglie una riga mentre l’altra ne modifica un’altra');
await freeze(pb.page);
await edit(pa.page, () => { scheda.pp.staffTab = scheda.pp.staffTab.filter(r => r.nome !== 'Carla Nuova'); }); await sleep(3500);
await edit(pb.page, () => { const r = scheda.pp.staffTab.find(r => r.nome === 'Dario Nuovo'); r.eta = '29'; }); await sleep(6000);
const st4 = dbpp().staffTab;
ok(st4.find(r => r.nome === 'Dario Nuovo' && r.eta === '29'), 'la modifica di Bruno su Dario c’è');
ok(st4.find(r => r.nome === 'Anna Rossi') && st4.find(r => r.nome === 'Bruno Verdi'), 'le persone che nessuno ha toccato ci sono ancora');
console.log('    (Carla ' + (st4.find(r => r.nome === 'Carla Nuova') ? 'è tornata' : 'è rimasta tolta') + '; versioni salvate: ' + snaps().length + ')');
ok(!st4.find(r => r.nome === 'Carla Nuova'), 'la riga tolta da Anna resta tolta (26/12: prima tornava, perché le righe si univano per posizione)');
await thaw(pb.page); await sleep(3000); ok(await bothClean(), 'nessun salvataggio in sospeso');

console.log('── 5 · scheda ferma per molte modifiche altrui, poi la persona scrive');
await freeze(pb.page);
for(const k of ['A1', 'A2', 'A3']){ await edit(pa.page, k => { scheda.pp['multi' + k] = 'valore ' + k; }, k); await sleep(2500); }
await edit(pb.page, () => { scheda.pp.multiB = 'valore B'; }); await sleep(6000);
const d5 = dbpp();
ok(['A1', 'A2', 'A3'].every(k => d5['multi' + k] === 'valore ' + k) && d5.multiB === 'valore B', 'nel cloud ci sono le tre modifiche di Anna e quella di Bruno');
await thaw(pb.page); await sleep(3000); ok(await bothClean(), 'nessun salvataggio in sospeso');

console.log('── 6 · salvataggi in volo nello stesso istante (database lento)');
db.delay = 900;
await Promise.all([
  edit(pa.page, () => { scheda.pp.volo1 = 'da Anna'; }),
  sleep(300).then(() => edit(pb.page, () => { scheda.pp.volo2 = 'da Bruno'; })),
]);
await sleep(4000); db.delay = 0; await sleep(9000);
const d6 = dbpp();
ok(d6.volo1 === 'da Anna' && d6.volo2 === 'da Bruno', 'tutte e due le modifiche arrivate: ' + JSON.stringify({a:d6.volo1, b:d6.volo2}));
ok(await bothClean(), 'nessun salvataggio rimasto in sospeso');
ok(await ev(pa.page, () => scheda.pp.volo2) === 'da Bruno' && await ev(pb.page, () => scheda.pp.volo1) === 'da Anna', 'le due pagine mostrano la stessa cosa');

console.log('── 7 · coerenza finale');
const fa = await ev(pa.page, () => JSON.stringify(scheda.pp)), fb = await ev(pb.page, () => JSON.stringify(scheda.pp));
const ordina = v => Array.isArray(v) ? v.map(ordina) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordina(v[k])])) : v, norm = s => JSON.stringify(ordina(JSON.parse(s)));   // 26/12: il database riordina le chiavi
ok(norm(fa) === norm(fb), 'le due pagine hanno lo stesso contenuto del Progetto');
ok(norm(fa) === norm(JSON.stringify(dbpp())), 'e coincide con il cloud');
ok(pa.errors.length === 0 && pb.errors.length === 0, 'nessun errore JS ' + [...pa.errors, ...pb.errors].slice(0, 2).map(e => String(e).split('\n')[0]));
await br.close(); process.exit(summary() ? 1 : 0);
