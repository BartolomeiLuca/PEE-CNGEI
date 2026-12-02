// 2 dicembre: osservazione (avviso al co-titolare anche se dissente chi ha il progetto, «non più nello staff» fuori dalla media),
// moduli delle uscite (referente bloccato al collaboratore, Suggerisci / Modifica comunque, avviso al titolare), etichetta di Branca nel calendario
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi');
const br = await launch(engine); const ev = (p, f, a) => p.evaluate(f, a);

// ───────────── Parte 1: osservazione, due persone ─────────────
const pa = await person(br, db); await loginAs(pa.page, base, A);
await ev(pa.page, () => exStart()); await sleep(2500);
await ev(pa.page, () => { scheda.pp.staffTab = [{ruolo:'CU',nome:'Anna Rossi',mail:'anna@x.it'},{ruolo:'VCU',nome:'Bruno Verdi',mail:'bruno@x.it'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); gGo('1a'); });
await sleep(800);
await pa.page.click('#prog-mode >> text=Programmazione condivisa'); await sleep(800);
await pa.page.locator('#staff-tab .st-acc').nth(0).click();
await pa.page.waitForSelector('.sp-chk:checked', {timeout:8000});
await pa.page.evaluate(() => { const c = document.querySelector('.sp-chk:checked'); const s = document.getElementById('sp-ru-' + c.dataset.i); if(s) s.value = 'cotitolare'; });
await pa.page.evaluate(() => clStaffBulk()); await sleep(1800);
await pa.page.evaluate(() => { try{ clClose(); }catch(e){} try{ gGo('1a'); }catch(e){} }); await sleep(600);
const pid = db.t.pee_archivi.find(r => /Esempio/.test(r.titolo)).id;
const pb = await person(br, db); await loginAs(pb.page, base, B); await sleep(1500);
await ev(pb.page, id => clOpenShared(id), pid).catch(() => {}); await sleep(3000);
ok(await ev(pb.page, () => CL.ctx && CL.ctx.ruolo) === 'cotitolare', 'Bruno è co-titolare');
const K = await ev(pa.page, () => { gGo('1b'); return Object.keys(obs || {})[0] || 'P1'; });
// Bruno (co-titolare) chiude il percorso con il suo valore 6
await ev(pb.page, k => { gGo('1b'); _clTouched = true; _clUserAt = Date.now(); mvSetMine(k, 6); mvDecide(k, 6, ''); }, K); await sleep(3500);
const decB = await ev(pa.page, k => (scheda.mv.dec || {})[k], K);
ok(decB && decB.em === 'bruno@x.it', 'la decisione ricorda chi l’ha presa (mail): ' + JSON.stringify(decB));
// Anna (chi ha il progetto) dà un valore lontano, con nota: DEVE avvisare Bruno
await ev(pa.page, k => { _clTouched = true; _clUserAt = Date.now(); mvSetMine(k, 2); mvNote(k, 'a me pare molto meno'); }, K); await sleep(5000);
const avA = await ev(pa.page, () => (scheda.avvisi || []).filter(a => a.tipo === 'mv' && !a.letto).map(a => a.a));
ok(avA.includes('bruno@x.it') && !avA.includes('anna@x.it'), 'Bruno riceve l’avviso, Anna non avvisa sé stessa: ' + JSON.stringify(avA));
await sleep(3000);
const avB = await ev(pb.page, () => { clPerTe(); return new Promise(r => setTimeout(() => r((CL.perte || []).filter(x => x.k === 'av' && x.tipo === 'mv').length), 2500)); });
ok(avB === 1, '«Per te» di Bruno mostra l’avviso (' + avB + ')');
// chi ha deciso e cambia il proprio valore non si avvisa da solo
const n0 = await ev(pb.page, () => (scheda.avvisi || []).length);
await ev(pb.page, k => { _clTouched = true; _clUserAt = Date.now(); mvSetMine(k, 9); mvNote(k, 'ho cambiato idea'); }, K); await sleep(3500);
const n1 = await ev(pb.page, () => (scheda.avvisi || []).filter(a => a.tipo === 'mv' && a.em === 'bruno@x.it').length);
ok(n1 === 0, 'chi ha deciso non manda avvisi su sé stesso (' + n1 + ')');
// «non più nello staff»: Anna toglie l'accesso a Bruno
ok(await ev(pa.page, k => mvVals(k).length, K) === 2, 'prima: due valori nella media');
const mid = db.t.pee_membri.find(x => x.email === 'bruno@x.it').id;
await ev(pa.page, () => { window.confirm = () => true; });
await ev(pa.page, id => clRevoke(id), mid); await sleep(2500);
const out = await ev(pa.page, k => ({o: (scheda.mv.by['bruno@x.it'] || {}).out, vals: mvVals(k).map(x => x.em), def: mvDefault(k)}), K);
ok(out.o && out.vals.length === 1 && out.vals[0] === 'anna@x.it', 'Bruno è segnato «non più nello staff» ed esce dalla media: ' + JSON.stringify(out));
await ev(pa.page, k => { gGo('1b'); (window._mvOpen = window._mvOpen || {})[k] = true; mvDecorate(); }, K); await sleep(900);
ok(await ev(pa.page, () => /non più nello staff/.test(document.body.innerText)), 'la scheda scrive «non più nello staff»');
ok(await ev(pa.page, k => mvAll(k).some(x => x.em === 'bruno@x.it' && x.v !== undefined), K), 'il suo valore resta nella scheda');
// reinvitato: il segno sparisce
await ev(pa.page, async () => { await dbInvite(CL.ctx.id, 'bruno@x.it', 'cotitolare'); CL._nMem = undefined; await clMemLoad(true); }); await sleep(1500);
ok(await ev(pa.page, () => !(scheda.mv.by['bruno@x.it'] || {}).out), 'reinvitato: torna nello staff, senza segno');
ok(await ev(pa.page, k => mvVals(k).length, K) === 2, 'e il suo valore rientra nella media');
const errs1 = [...pa.errors, ...pb.errors]; ok(!errs1.length, 'nessun errore JS (osservazione) ' + errs1.slice(0, 2).join('|'));

// ───────────── Parte 2: moduli delle uscite ─────────────
const pc = await person(br, db); const P = pc.page; const C = db.addUser('carla@x.it', 'password123', 'Carla Neri');
P.on('dialog', d => d.accept().catch(() => {}));
await P.setViewportSize({ width: 1280, height: 1000 });
await loginAs(P, base, C); await ev(P, () => exStart()); await sleep(3000);
await ev(P, () => { scheda.pp.staffTab = [{ruolo:'CU', nome:'Carla Neri', mail:'carla@x.it', eta:'34'}, {ruolo:'AC', nome:'Bruno Test', mail:'bruno@x.it', eta:'30'}]; _clTouched = true; _clUserAt = Date.now(); saveData(true); });
await ev(P, () => gGo('usc')).catch(() => {}); await sleep(600);
await ev(P, () => uscNewStart()); await sleep(300);
await P.fill('#usc-new-t', 'Uscita di prova'); await P.fill('#usc-new-d1', '2026-12-27'); await P.locator('#usc-new-d1').dispatchEvent('change');
await P.locator('button', { hasText: 'Crea l’uscita' }).click(); await sleep(900);
await ev(P, () => { try{ clClose(); }catch(e){} try{ modalClose(); }catch(e){} });
const J = await ev(P, () => uscJ(USC_CUR));
// Sicurezza affidata a Bruno (collaboratore); chi ha il progetto è Carla
await ev(P, j => axRefSet(USC_P, j, 'sic', 'bruno@x.it'), J); await sleep(500);
const closeOv = () => ev(P, () => { try{ clClose(); }catch(e){} try{ modalClose(); }catch(e){} const o = document.getElementById('cl-ov'); if(o) o.classList.remove('show'); });
await closeOv();
await ev(P, () => { CL.ctx = Object.assign({}, CL.ctx || {}, { ruolo: null }); CL._mem = [{id:'m1', email:'bruno@x.it', ruolo:'collaboratore'}]; });
await ev(P, () => uscTab('m:sic')); await sleep(900); await ev(P, () => edLock()); await sleep(400);
const ban = await ev(P, () => { const b = document.querySelector('.usc-modpage .ed-aff'); return b ? b.innerText : ''; });
ok(/Suggerisci/.test(ban) && /Modifica comunque/.test(ban), 'chi ha il progetto vede «Suggerisci» e «Modifica comunque» sul modulo affidato: ' + ban.replace(/\n/g, ' '));
const lockedN = await ev(P, () => [...document.querySelectorAll('.usc-modpage textarea, .usc-modpage input, .usc-modpage select')].filter(e => !e.closest('.ed-aff') && e.disabled).length);
ok(lockedN > 0, 'il modulo affidato è in sola lettura per chi ha il progetto (' + lockedN + ' campi)');
await P.locator('.usc-modpage .ed-aff button', { hasText: 'Suggerisci' }).click(); await sleep(400);
await P.fill('#ed-sg-t', 'Aggiungi il numero della guardia medica'); await P.locator('button', { hasText: 'Invia' }).click(); await sleep(500);
const sg = await ev(P, () => (scheda.avvisi || []).filter(a => a.tipo === 'sugg'));
ok(sg.length === 1 && sg[0].a === 'bruno@x.it' && sg[0].u && sg[0].mk === 'sic' && /Sicurezza/.test(sg[0].dove), 'il suggerimento porta uscita e modulo: ' + JSON.stringify(sg.map(a => [a.a, a.u, a.mk, a.dove])));
await P.locator('.usc-modpage .ed-aff button', { hasText: 'Modifica comunque' }).click(); await sleep(600); await ev(P, () => edLock()); await sleep(300);
const unl = await ev(P, () => [...document.querySelectorAll('.usc-modpage textarea')].filter(e => !e.closest('.ed-aff') && !e.disabled).length);
const md = await ev(P, () => (scheda.avvisi || []).filter(a => a.tipo === 'mod'));
ok(unl > 0 && md.length === 1 && md[0].u, '«Modifica comunque» sblocca e avvisa Bruno, con l’uscita: ' + unl + ' campi, ' + JSON.stringify(md.map(a => [a.a, a.u])));
// «Per te» del collaboratore: l'avviso riporta all'uscita (si legge dal dato, non dalla UI)
// ora Carla fa da collaboratrice con la Sicurezza affidata a sé
await ev(P, j => { CL.ctx = Object.assign({}, CL.ctx || {}, { ruolo: 'collaboratore', owner: 'Titolare Prova (titolare@x.it)' }); axRefSet(USC_P, j, 'sic', 'carla@x.it'); edLock(); }, J); await sleep(500); await closeOv();
await ev(P, () => { window._edUnl = new Set(); }); await ev(P, () => uscTab('m:sic')); await sleep(900); await ev(P, () => edLock()); await sleep(400);
const refSel = await ev(P, () => [...document.querySelectorAll('.usc-mref select, .usc-mref button, .usc-refrow select, .usc-refrow button')].map(e => e.disabled));
ok(refSel.length > 0 && refSel.every(Boolean), 'il collaboratore non può cambiare il referente del suo modulo (' + refSel.length + ' controlli, tutti bloccati)');
const mine = await ev(P, () => [...document.querySelectorAll('.usc-modpage textarea, .usc-modpage input[type=text]')].filter(e => !e.closest('.usc-mref,.usc-refrow') && !e.disabled).length);
ok(mine > 0, 'la parte affidata a lui resta modificabile (' + mine + ' campi)');
// compila: dopo un po' il titolare riceve l'avviso (uno solo, anche scrivendo più volte)
await ev(P, j => { axSet(USC_P, j, 'sic.rischi', 'Strada con poca visibilità'); }, J); await sleep(500);
await ev(P, j => { axSet(USC_P, j, 'sic.rischi', 'Strada con poca visibilità, giubbotti per tutti'); }, J);
ok(await ev(P, () => (scheda.avvisi || []).filter(a => a.tipo === 'ref').length) === 0, 'l’avviso non parte subito (si aspetta che finisca di scrivere)');
await sleep(21500);
const rf = await ev(P, () => (scheda.avvisi || []).filter(a => a.tipo === 'ref'));
ok(rf.length === 1 && rf[0].a === 'titolare@x.it' && rf[0].mk === 'sic' && rf[0].u && /Sicurezza/.test(rf[0].dove) && /Uscita di prova/.test(rf[0].dove), 'il titolare riceve UN avviso «ha compilato Sicurezza…»: ' + JSON.stringify(rf.map(a => [a.a, a.mk, a.dove])));
await ev(P, j => { axSet(USC_P, j, 'sic.rischi', 'Strada con poca visibilità, giubbotti per tutti e torce'); }, J); await sleep(21500);
ok(await ev(P, () => (scheda.avvisi || []).filter(a => a.tipo === 'ref').length) === 1, 'una seconda modifica aggiorna lo stesso avviso, non ne crea un altro');
// la riga «Per te» del titolare sa descrivere l'avviso
const riga = await ev(P, () => { const x = (scheda.avvisi || []).find(a => a.tipo === 'ref'); return x ? {t: x.tipo, d: x.dove} : null; });
ok(riga && /ha compilato|Sicurezza/.test(JSON.stringify(riga)), 'avviso leggibile');
const errs2 = pc.errors; ok(!errs2.length, 'nessun errore JS (uscite) ' + errs2.slice(0, 2).join('|'));

const f = summary(); await br.close(); process.exit(f ? 1 : 0);
