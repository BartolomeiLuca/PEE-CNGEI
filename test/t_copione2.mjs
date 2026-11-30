// «Copione del tutorial» — collaborazione Capo Unità ↔ staff, guidata dall'interfaccia (come la fa chi usa l'app):
// Anna (Capo Unità) crea la Programmazione, invita Bruno come co-titolare, Bruno la apre dal suo account, ci lavora (Percorso formativo, attività nuova), Anna ritrova tutto.
// Uso: node t_copione2.mjs [chromium|webkit|firefox] [larghezza] [altezza]
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
const engine = process.argv[2] || 'chromium', W = +process.argv[3] || 1440, H = +process.argv[4] || 900;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const out = `/tmp/real/coll_${engine}_${W}`; fs.mkdirSync(out, {recursive:true});
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi');
for(const [u, n] of [[A, 'Anna Rossi'], [B, 'Bruno Verdi']]) db.t.pee_profili.push({user_id:u.id, nome:n, ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const mk = async (u) => { const pa = await person(br, db, {ctx:{viewport:{width:W, height:H}}}); await loginAs(pa.page, base, u); await sleep(2000); pa.page.on('dialog', d => d.accept().catch(() => {})); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const shot = (X, n) => X.P.screenshot({path: `${out}/${n}.png`}).catch(() => {});
const citazione = async X => { if(await X.ev(() => !!document.getElementById('citation-overlay'))){ await X.P.locator('#citation-overlay .citation-btn').click().catch(() => {}); await sleep(700); } };
// ── 1. Anna crea la Programmazione Annuale ──
const An = await mk(A);
await An.ev(() => shNew('AN')); await sleep(2500);
await An.P.getByPlaceholder(/Kontiki/).fill('Reparto Prova'); await shot(An, '01_nuovo_progetto');
await An.P.locator('button:visible', {hasText:'Crea il progetto'}).first().click(); await sleep(3500);
const prj = () => db.t.pee_archivi.find(r => r.user_id === A.id && /Prova/.test(JSON.stringify(r.titolo) + JSON.stringify((r.data || {}).UNIT_NAME || '')) || r.user_id === A.id && r.meta && !r.meta.example);
ok(!!prj(), 'Anna ha creato il progetto e si è salvato nel cloud');
const pid = (prj() || {}).id;
await shot(An, '02_progetto_aperto');
ok(await An.ev(() => !!CL.ctx && !CL.ctx.ruolo), 'Anna è titolare del progetto');
// ── 2. Anna invita Bruno come co-titolare ──
await An.ev(() => shShare()); await sleep(1500); await shot(An, '03_condividi');
const campo = await An.ev(() => !!document.getElementById('cl-inv'));
ok(campo, 'pagina «Condividi con lo staff»: c’è il campo dell’e-mail');
if(campo){
  await An.P.fill('#cl-inv', 'bruno@x.it'); await sleep(300);
  await An.ev(() => { const r = document.getElementById('cl-invr'); if(r){ r.value = 'cotitolare'; r.dispatchEvent(new Event('change', {bubbles:true})); } });
  await shot(An, '04_invito_compilato');
  await An.ev(() => clInvite()); await sleep(2500);
}
const inv = db.t.pee_membri.find(m => m.email === 'bruno@x.it');
ok(inv && inv.archivio_id === pid && inv.ruolo === 'cotitolare', 'l’invito a Bruno come co-titolare è salvato (' + JSON.stringify(inv && inv.ruolo) + ')');
await shot(An, '05_dopo_invito');
// ── 3. Bruno vede l'invito e apre il progetto ──
const Br = await mk(B);
await sleep(2500); await shot(Br, '06_bruno_home');
const per = await Br.ev(() => document.body.innerText.includes('Reparto Prova') || document.body.innerText.includes('Anna Rossi'));
ok(per, 'Bruno trova il progetto condiviso (nome del progetto o di Anna sulla pagina)');
await Br.ev(id => clOpenShared(id), pid); await sleep(3500); await citazione(Br); await shot(Br, '07_bruno_nel_progetto');
ok(await Br.ev(() => CL.ctx && CL.ctx.ruolo === 'cotitolare' && CL.ctx.id), 'Bruno è dentro il progetto come co-titolare');
// ── 4. Bruno lavora: Percorso formativo, attività sua ──
await Br.ev(() => shPF()); await sleep(1500); await shot(Br, '08_bruno_percorso_formativo');
const botton = await Br.ev(() => { const b = [...document.querySelectorAll('.anv-act button')].find(x => /Una mia attività nuova/.test(x.textContent)); if(!b) return null; const r = b.getBoundingClientRect(); return {top:r.top, vis:r.top >= 0 && r.bottom <= innerHeight}; });
ok(botton && botton.vis, 'Percorso formativo: «+ Una mia attività nuova» è subito visibile, senza scorrere (' + JSON.stringify(botton) + ')');
await Br.ev(() => pfOwn()); await sleep(900);
const nome = 'Gioco di fiducia di Bruno';
await Br.P.locator('.pf-c .pf-t').first().fill(nome); await sleep(600);
await shot(Br, '09_bruno_attivita_nuova');
await Br.ev(() => { _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await sleep(3000);
const sc = () => (db.t.pee_archivi.find(r => r.id === pid) || {}).data || {};
const pfS = () => JSON.stringify(sc());
ok(pfS().includes('Gioco di fiducia') || (await Br.ev(() => JSON.stringify(scheda.pf || []).includes('Gioco di fiducia'))), 'l’attività di Bruno è nel percorso formativo' );
await sleep(2500);
ok(pfS().includes('Gioco di fiducia'), 'e si è salvata nel progetto di Anna (cloud)');
// ── 5. Anna ricarica e la ritrova ──
await An.P.reload({waitUntil:'domcontentloaded'}); await sleep(3500); await citazione(An);
await An.ev(id => clOpenProject(id), pid); await sleep(3500); await citazione(An);
await An.ev(() => { try{ shPF(); }catch(e){} }); await sleep(1500); await shot(An, '10_anna_ritrova');
ok(await An.ev(() => [...document.querySelectorAll('.pf-c .pf-t')].some(i => /Gioco di fiducia/.test(i.value))), 'Anna ricarica e nel Percorso formativo trova l’attività di Bruno');
const nerr = An.pa.errors.length + Br.pa.errors.length; ok(nerr === 0, 'nessun errore di pagina (' + nerr + ')'); if(nerr) console.log([...An.pa.errors, ...Br.pa.errors]);
await br.close(); process.exit(summary() ? 1 : 0);
