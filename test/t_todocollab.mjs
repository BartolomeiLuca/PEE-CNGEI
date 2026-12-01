// «Cose da fare prima»: il collaboratore incaricato spunta la sua riga, non quelle degli altri
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const br = await launch(engine); const pa = await person(br, db), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e))); P.on('dialog', d => d.accept().catch(() => {}));
await P.setViewportSize({ width: 1280, height: 1000 });
await loginAs(P, base, A); await ev(() => exStart()); await sleep(3000);
await ev(() => { scheda.pp.staffTab = [{ruolo:'CU', nome:'Anna Rossi', mail:'anna@x.it', eta:'34'}, {ruolo:'AC', nome:'Bruno Test', mail:'bruno@x.it', eta:'30'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); });
await ev(() => gGo('usc')).catch(() => {}); await sleep(600);
await ev(() => uscNewStart()); await sleep(300);
await P.fill('#usc-new-t', 'Prova todo'); await P.fill('#usc-new-d1', '2026-12-27'); await P.locator('#usc-new-d1').dispatchEvent('change');
await P.locator('button', { hasText: 'Crea l’uscita' }).click(); await sleep(900);
await ev(() => uscTab('m:chi')).catch(() => {}); await sleep(800);
// due righe: una a me (Anna), una a Bruno
await ev(() => { const u = uscCur(); const m = (u.prog && u.prog.chi) || null; }).catch(() => {});
for (let k = 0; k < 2; k++) { await P.locator('button', { hasText: '+ Aggiungi' }).last().click(); await sleep(300); }
const sels = P.locator('.ax-todo select');
ok(await sels.count() >= 2, 'due righe «Cose da fare»: ' + await sels.count());
const names = await sels.first().evaluate(s => [...s.options].map(o => o.textContent));
console.log('  opzioni:', JSON.stringify(names));
await sels.nth(0).selectOption({ index: 1 }); await sleep(300); await sels.nth(1).selectOption({ index: 2 }); await sleep(300);
await P.locator('.ax-todo .ax-in[placeholder^="es."]').nth(0).fill('Riga mia'); await P.locator('.ax-todo .ax-in[placeholder^="es."]').nth(1).fill('Riga di Bruno');
// da collaboratore
await ev(() => { CL.ctx = Object.assign({}, CL.ctx || {}, { ruolo: 'collaboratore' }); edLock(); }); await sleep(300);
const st = await ev(() => [...document.querySelectorAll('.ax-todo')].map(r => ({ sel: r.querySelector('select').value, cb: r.querySelector('input[type=checkbox]').disabled, tx: r.querySelector(".ax-in").disabled, ss: r.querySelector('select').disabled })));
console.log('  stato:', JSON.stringify(st));
const mine = st.find(x => /Anna/.test(x.sel)), other = st.find(x => /Bruno/.test(x.sel));
ok(mine && mine.cb === false, 'la casella della riga incaricata a me è attiva');
ok(mine && mine.tx === true && mine.ss === true, 'testo e persona della mia riga restano bloccati');
ok(other && other.cb === true && other.tx === true, 'la riga di un altro resta tutta bloccata');
// spunta
await P.locator('.ax-todo').filter({ has: P.locator('select') }).nth(st.findIndex(x => /Anna/.test(x.sel))).locator('input[type=checkbox]').check(); await sleep(300);
ok(await ev(() => JSON.stringify(scheda).includes('"fatto":true')), 'la spunta arriva nei dati');
ok(!errs.length, 'nessun errore JS: ' + errs.slice(0, 2).join(' | '));
const f = summary(); await br.close(); process.exit(f ? 1 : 0);
