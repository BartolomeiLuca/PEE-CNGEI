// (27/12) Staff: si apre o si ricarica la pagina quando l'accesso non è ancora pronto (rete lenta).
// Prima la tabella dello staff dell'Unità risultava vuota e non si rileggeva più.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
let lento = 0; const vera = db.handle.bind(db); db.handle = async (req, pg) => { if(lento && req.kind === 'me') await sleep(lento); return vera(req, pg); };
const br = await launch(engine); const pa = await person(br, db), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const waitMode = m => P.waitForFunction(m => typeof MODE !== 'undefined' && MODE === m && document.getElementById('main-app').style.display === 'block', m, {timeout: 25000});
const righe = () => ev(() => (ST_UNIT.rows || []).map(r => r.nome).join(',')).catch(() => '');
const finoA = async (f, ms) => { const t0 = Date.now(); while(Date.now() - t0 < ms){ if(await f()) return Date.now() - t0; await sleep(150); } return -1; };
await loginAs(P, base, A);
await ev(() => clOpen()); await sleep(800);
await ev(() => { document.getElementById('cl-nt').value = 'Reparto Falco 2026'; clNew(); }); await sleep(3000);
await ev(() => { window._pjPick = true; selectMode('giovani'); selectFascia('E'); startTool(); }); await sleep(2000);
await ev(() => { UNIT_NAME = 'Reparto Falco'; scheda.pp.sezione = 'Fano'; scheda.pp.gruppo = 'Gruppo Due'; scheda.pp.staffTab = [{ruolo:'VCU', nome:'Lia Verdi', mail:'lia@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); });
await finoA(async () => db.t.pee_archivi.some(r => (((r.data || {}).scheda || {}).pp || {}).staffTab), 15000);
await ev(() => { window._pjPick = true; confirmBackToLanding(); selectMode('staff'); try{ selectRuolo('CU'); }catch(e){} STAFF_RUOLO = STAFF_RUOLO || 'CU'; startTool(); });
await waitMode('staff'); await sleep(3000);
// 1 · l'accesso arriva dopo 4 secondi
lento = 4000; await P.reload({waitUntil:'domcontentloaded'}); await waitMode('staff');
const prima = await ev(() => ({utente: !!CL.user, progetto: !!CL.ctx}));
ok(!prima.utente && prima.progetto, 'la prova è valida: pagina di staff aperta, progetto pronto, accesso non ancora ' + JSON.stringify(prima));
const t1 = await finoA(async () => /Lia Verdi/.test(await righe()), 20000);
ok(t1 >= 0, 'accesso lento: la tabella dello staff dell’Unità arriva da sola (' + t1 + ' ms, «' + await righe() + '»)');
// 2 · accesso scaduto: non si resta in attesa
lento = 0; await ev(() => localStorage.removeItem('fake_sb_session')); await P.reload({waitUntil:'domcontentloaded'}); await sleep(500);
const inStaff = await ev(() => typeof MODE !== 'undefined' && MODE === 'staff').catch(() => false);
const t2 = await finoA(() => ev(() => !ST_UNIT.busy && (ST_UNIT.tried || MODE !== 'staff')).catch(() => false), 9000);
ok(t2 >= 0 && t2 < 5000, 'accesso scaduto: la lettura si chiude subito (' + t2 + ' ms, staff aperto: ' + inStaff + ')');
// 3 · si rientra: la tabella c'è
await ev(u => localStorage.setItem('fake_sb_session', JSON.stringify({user:{id:u.id, email:u.email, user_metadata:u.meta || {}}, access_token:'t'})), A); await P.reload({waitUntil:'domcontentloaded'}); await sleep(1500);
if(await ev(() => MODE === 'staff')) ok(await finoA(async () => /Lia Verdi/.test(await righe()), 15000) >= 0, 'si rientra: la tabella c’è');
ok((db.t.pee_archivi.find(r => r.titolo === 'Reparto Falco 2026').data.scheda.pp.staffTab || []).length === 1, 'la tabella dell’Unità è rimasta com’era');
ok(!pa.errors.length, 'nessun errore JS' + (pa.errors.length ? ': ' + pa.errors.slice(0, 3).join(' | ') : ''));
const f = summary(); await br.close(); process.exit(f ? 1 : 0);
