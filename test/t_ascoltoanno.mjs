// Ascolto annuale (5/12): anno scout nel nome, scadenza suggerita al 30 novembre, nuovo Ascolto dopo la chiusura, secondo Ascolto nello stesso anno con avviso, promemoria.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/'; const br = await launch(engine);
const db = new FakeDB(); const U = db.addUser('luca@x.it', 'password123', 'Luca Titolare');
db.t.pee_profili.push({user_id:U.id, nome:'Luca Titolare', ruolo:'cg', branca:null, sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const clock = d => P.context().clock.setFixedTime(new Date(d));
await clock('2026-10-12T10:00:00+02:00');
await loginAs(P, base, U); await sleep(2200);
const txt = sel => ev(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const cnt = sel => ev(s => document.querySelectorAll(s).length, sel);
const pid = await ev(async () => (await PIANI.crea({tipo:'gruppo', titolo:'Piano di prova', anno_inizio:2026, durata:3, data:pnVuoto()})).id);
await ev(i => { pnOpen(i); }, pid); await sleep(1500); await ev(() => pnSez('g-giro')); await sleep(900);

// 1. nessun Ascolto, ottobre 2026
ok(/Per l’anno scout 2026-27 non c’è ancora un Ascolto/.test(await txt('[data-gi-prom="apri"]') || '') && /30 novembre/.test(await txt('[data-gi-prom="apri"]') || ''), 'promemoria: manca l’Ascolto 2026-27, con la scadenza consigliata');
ok((await txt('#pn-sb-g-giro') || '').includes('da aprire'), 'nel menu: «Ascolto · da aprire»');
ok(await ev(() => document.getElementById('gi-sc').value) === '2026-11-30', 'scadenza proposta: 30 novembre');
ok(/Consigliata: 30 novembre/.test(await txt('#gi-sc ~ .sh-hint') || ''), 'avviso: scadenza consigliata e perché');
ok(/Apri l’Ascolto 2026-27/.test(await txt('#gi-apri') || ''), 'il pulsante dice «Apri l’Ascolto 2026-27»');
await ev(() => { const e = document.getElementById('gi-sc'); e.value = '2026-12-20'; e.dispatchEvent(new Event('input', {bubbles:true})); });
ok(/dopo il 30 novembre/.test(await txt('#gi-sc-av') || ''), 'una data dopo il 30 novembre porta un avviso, ma si può scegliere');
await ev(() => giScadUsa('2026-11-30'));
ok(await txt('#gi-sc-av') === '', 'tornando al 30 novembre l’avviso sparisce');
await ev(() => { const e = document.getElementById('gi-rit-x'); });
await P.click('input[name="gi-rit"][value="rapido"]'); await sleep(200);
ok(await ev(() => document.getElementById('gi-sc').value) === '2026-11-30', 'cambiare ritmo non cancella la scadenza consigliata');

// 2. apertura
await P.click('#gi-apri'); await sleep(1800);
ok(db.t.pee_piani_giri.length === 1 && db.t.pee_piani_giri[0].scadenza === '2026-11-30', 'Ascolto aperto con la scadenza del 30 novembre');
ok(/Ascolto 2026-27 · ritmo rapido/.test(await txt('#gi-t') || ''), 'titolo: «Ascolto 2026-27»');
ok(await cnt('[data-gi-prom]') === 0, 'nessun promemoria finché l’Ascolto è nei tempi');

// 3. scaduto (dicembre 2026)
await clock('2026-12-05T10:00:00+01:00'); await ev(() => giCarica()); await sleep(1200);
ok(/La scadenza era il 30\/11\/2026/.test(await txt('[data-gi-prom="scaduto"]') || ''), 'promemoria: scadenza passata, chiudi o sposta');
ok((await txt('#pn-sb-g-giro') || '').includes('scaduto'), 'nel menu: «Ascolto · scaduto»');
ok(await cnt('#gi-nu-t') === 0, 'con l’Ascolto aperto non si propone un nuovo Ascolto');

// 4. chiusura e nuovo Ascolto nello stesso anno
await ev(() => giChiudiDlg()); await sleep(400); await P.click('#gi-ch-ok'); await sleep(1800);
ok(db.t.pee_piani_giri[0].stato === 'chiuso', 'Ascolto chiuso');
ok(await cnt('#gi-nu-t') === 1, 'chiuso: compare «Un nuovo Ascolto»');
ok(/Per l’anno scout 2026-27 c’è già un Ascolto/.test(await txt('[data-gi-stesso]') || '') && /Apri un secondo Ascolto 2026-27/.test(await txt('#gi-apri') || ''), 'secondo Ascolto nello stesso anno: avviso, ma si può');
ok(await cnt('[data-gi-prom="apri"]') === 0, 'nessun «apri» per l’anno che ha già un Ascolto');
ok(/Il 30 novembre è già passato/.test(await txt('#gi-sc ~ .sh-hint') || ''), 'dopo il 30 novembre non si suggerisce una data passata');
await P.click('#gi-apri'); await sleep(1800);
ok(db.t.pee_piani_giri.length === 2 && db.t.pee_piani_giri[1].n === 2, 'il secondo Ascolto si apre (n. 2)');
ok(/Ascolto 2026-27 \(2°\)/.test(await txt('#gi-t') || '') && /Ascolto 2026-27 \(1°\)/.test(await txt('.sh-hint a') || ''), 'i due si distinguono: (1°) e (2°)');
await ev(() => giChiudiDlg()); await sleep(400); await P.click('#gi-ch-ok'); await sleep(1800);

// 5. anno dopo
await clock('2027-10-05T10:00:00+02:00'); await ev(() => giCarica()); await sleep(1200);
ok(/Per l’anno scout 2027-28 non c’è ancora un Ascolto/.test(await txt('[data-gi-prom="apri"]') || ''), 'ottobre 2027: promemoria per l’Ascolto 2027-28');
ok(/Apri l’Ascolto 2027-28/.test(await txt('#gi-apri') || '') && await cnt('[data-gi-stesso]') === 0, 'nessun avviso di secondo Ascolto: è un anno nuovo');
ok(await ev(() => document.getElementById('gi-sc').value) === '2027-11-30', 'scadenza consigliata: 30 novembre 2027');
const prec = await ev(() => { const g = {id:'x', aperto_il:'2027-10-05T08:00:00Z', n:3, stato:'aperto'}; const p = giPrecedente(g, GI.giri); return p ? p.n + '|' + giAnnoG(p) : ''; });
ok(prec === '2|2026-27', 'confronto: l’ultimo Ascolto chiuso dell’anno scout precedente (n. 2, 2026-27): ' + prec);
// luglio-agosto: nessun promemoria
await clock('2027-07-20T10:00:00+02:00'); await ev(() => giCarica()); await sleep(1000);
ok(await cnt('[data-gi-prom]') === 0, 'luglio: nessun promemoria');
// settembre: anno nuovo
ok(await ev(() => [giAnnoScout('2027-08-31T12:00:00'), giAnnoScout('2027-09-01T12:00:00'), giAnnoScout('2027-01-10T12:00:00')].join(',')) === '2026-27,2027-28,2026-27', 'anno scout: settembre-agosto');
ok(pa.errors.length === 0, 'nessun errore di pagina (' + pa.errors.length + ')'); if(pa.errors.length) console.log('  ', pa.errors.slice(0, 2).join(' | ').slice(0, 300));
await br.close(); process.exit(summary() ? 1 : 0);
