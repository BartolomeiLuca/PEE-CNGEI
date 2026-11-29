// 29/11: calendario unico filtrabile: livelli da accendere e spegnere, inviti, sovrapposizioni.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const br = await launch(process.argv[2] || 'chromium'); const db = new FakeDB();
const U = {}; const prof2 = (k, nome, ruolo, sez, gr, brn) => { U[k] = db.addUser(k + '@x.it', 'password123', nome); db.t.pee_profili.push({user_id:U[k].id, nome, ruolo, branca:brn || '', sezione:sez || 'Pesaro', gruppo:gr || '', area_rcdf:'altoadriatico', dashboard:{}}); };
prof2('cg', 'Carla CG', 'cg', 'Pesaro', 'Pesaro 1'); prof2('cds', 'Dino Commissario', 'cds'); prof2('coords', 'Cora Senior', 'coords'); prof2('snr', 'Sara Senior', 'snr'); prof2('cu', 'Ugo CU', 'cu', 'Pesaro', 'Pesaro 1', 'E');
const now = new Date().toISOString();
const push = (id, own, tipo, d, tit) => db.t.pee_piani.push({id, owner_id:U[own].id, owner_email:own + '@x.it', tipo, titolo:tit, anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:d});
const e = (id, tipo, titolo, d1, d2, extra) => Object.assign({id, tipo, titolo, d1, d2:d2 || '', ris:false, nota:'NOTA SEGRETA'}, extra || {});
push('g1', 'cg', 'gruppo', {cal:[e('a', 'riunione', 'Consiglio di Gruppo di gennaio', '2027-01-20', '', {inv:['Dino'], invm:['cds@x.it', 'cu@x.it'], modo:'online'}), e('b', 'uscita', 'Uscita di Gruppo', '2027-03-06')]}, 'Piano di Gruppo · Pesaro 1');
push('s1', 'cds', 'sezione', {cal:[e('a', 'consiglio', 'Consiglio di Sezione', '2027-01-20'), e('b', 'assemblea', 'Assemblea di Sezione', '2027-03-20')]}, 'Progetto di Sezione · Pesaro');
push('c1', 'coords', 'clan', {cal:[e('a', 'consiglio', 'Riunione di Clan', '2027-02-10')]}, 'Progetto di Clan · Pesaro');
const mk = async k => { const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}}}); await pa.page.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(pa.page, base, U[k]); await sleep(2200); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const errs = [];
const righe = S => S.ev(() => [...document.querySelectorAll('#cs-t')].length ? [...document.getElementById('cs-t').parentNode.querySelectorAll('.cs-r b')].map(b => b.textContent) : []);
let S = await mk('cds'); S.P.on('pageerror', x => errs.push(x.message));
await S.ev(() => calsOpen()); await sleep(1800);
let r = await righe(S);
ok(JSON.stringify(r) === JSON.stringify(['Consiglio di Sezione', 'Consiglio di Gruppo di gennaio', 'Riunione di Clan', 'Uscita di Gruppo', 'Assemblea di Sezione']), 'tutti i livelli accesi: 5 appuntamenti in ordine di data · ' + JSON.stringify(r));
ok(await S.ev(() => ['unita', 'gruppo', 'clan', 'sezione'].every(k => !!document.getElementById('cs-l-' + k)) && document.getElementById('cs-l-gruppo').textContent.includes('(2)') && document.getElementById('cs-l-sezione').textContent.includes('(2)')), 'quattro interruttori con il numero di appuntamenti');
const inv = await S.ev(() => { const x = [...document.querySelectorAll('.cs-r')].find(q => /Consiglio di Gruppo di gennaio/.test(q.textContent)); return x ? x.textContent : ''; });
ok(/Tra gli invitati/.test(inv) && /online/.test(inv) && /Gruppo/.test(inv), 'la riunione a cui sei invitato compare, con «Tra gli invitati» e la modalità');
ok(!(await S.ev(() => /NOTA SEGRETA/.test(document.body.textContent))), 'nessuna nota');
ok(await S.ev(() => { const s = document.getElementById('cs-sov'); return !!s && /Consiglio di Gruppo di gennaio/.test(s.textContent) && /Consiglio di Sezione/.test(s.textContent); }), 'sovrapposizione: stesso giorno tra un tuo piano e un invito');
await S.ev(() => calsLiv('gruppo')); await sleep(300);
r = await righe(S);
ok(!r.includes('Uscita di Gruppo') && !r.includes('Consiglio di Gruppo di gennaio') && r.includes('Consiglio di Sezione') && r.includes('Riunione di Clan') && await S.ev(() => document.getElementById('cs-l-gruppo').getAttribute('aria-pressed') === 'false' && !document.getElementById('cs-sov')), 'Gruppo spento: via gli appuntamenti di Gruppo e la sovrapposizione');
await S.ev(() => { calsLiv('clan'); calsLiv('sezione'); calsLiv('unita'); }); await sleep(300);
ok(await S.ev(() => /Hai spento tutti i livelli/.test(document.body.textContent)), 'tutto spento: messaggio chiaro');
await S.ev(() => { ['unita', 'gruppo', 'clan', 'sezione'].forEach(k => calsLiv(k)); }); await sleep(300);
ok((await righe(S)).length === 5, 'tutto acceso di nuovo');
// linea del tempo, come in dashboard: corsie per livello, segni, zoom
await S.ev(() => calsVista('tempo')); await sleep(600);
ok(await S.ev(() => !!document.getElementById('cs-tl') && document.querySelectorAll('#cs-tl .vis-sc .vis-r').length === 4 && document.getElementById('cs-v-tempo').getAttribute('aria-pressed') === 'true'), 'Linea del tempo: una corsia per livello acceso');
ok(await S.ev(() => document.querySelectorAll('#cs-tl .vis-mk').length === 5 && !!document.querySelector('#cs-tl .vis-zm') && !!document.querySelector('#cs-tl .vis-tdl')), 'cinque segni, barra dello zoom e «oggi»');
ok(await S.ev(() => { const m = [...document.querySelectorAll('#cs-tl .vis-mk')].find(x => /Consiglio di Gruppo di gennaio/.test(x.getAttribute('aria-label'))); return !!m && /Tra gli invitati/.test(m.getAttribute('aria-label')) && /20 gen/.test(m.textContent); }), 'il segno porta titolo, «Tra gli invitati» e la data');
await S.ev(() => document.querySelector('#cs-tl .vis-zb[aria-label="Ingrandisci"]').click()); await sleep(300);
ok(await S.ev(() => (SH.vz || 1) > 1 && /×1\.5/.test(document.querySelector('#cs-tl .vis-zv').textContent)), 'zoom: «+» ingrandisce');
await S.ev(() => { SH.vz = 1; calsLiv('gruppo'); }); await sleep(400);
ok(await S.ev(() => document.querySelectorAll('#cs-tl .vis-sc .vis-r').length === 3 && document.querySelectorAll('#cs-tl .vis-mk').length === 3), 'Gruppo spento: via la corsia e i suoi segni');
await S.ev(() => calsLiv('gruppo')); await sleep(300);
await S.ev(() => { [...document.querySelectorAll('#cs-tl .vis-mk')].find(x => /Consiglio di Sezione/.test(x.getAttribute('aria-label'))).click(); }); await sleep(2200);
ok(await S.ev(() => SH.view === 'piano'), 'un segno di un tuo piano apre quel piano');
await S.ev(() => calsOpen()); await sleep(1800); await S.ev(() => calsVista('lista')); await sleep(300);
await S.ev(() => calsAnno(2027)); await sleep(1200);
ok((await righe(S)).length === 0, 'altro anno scout: nessun appuntamento');
await S.pa.ctx.close();
// Capo Unità invitato: vede la riunione (non è un piano suo)
S = await mk('cu'); S.P.on('pageerror', x => errs.push(x.message)); await S.ev(() => calsOpen()); await sleep(1800); r = await righe(S);
ok(r.includes('Consiglio di Gruppo di gennaio') && r.includes('Uscita di Gruppo'), 'Capo Unità invitato: riunione di Gruppo e parte pubblica · ' + JSON.stringify(r));
await S.pa.ctx.close();
// Coordinatore Senior non invitato: non vede la riunione, vede la sua e la parte pubblica
S = await mk('coords'); await S.ev(() => calsOpen()); await sleep(1800); r = await righe(S);
ok(!r.includes('Consiglio di Gruppo di gennaio') && r.includes('Riunione di Clan'), 'chi non è invitato non vede la riunione');
await S.pa.ctx.close();
// Senior: solo il Clan
S = await mk('snr'); await S.ev(() => calsOpen()); await sleep(1800); r = await righe(S);
ok(JSON.stringify(r) === JSON.stringify(['Riunione di Clan']) && await S.ev(() => document.querySelectorAll('[id^="cs-l-"]').length === 2 && !!document.getElementById('cs-l-clan') && !!document.getElementById('cs-l-sezione')), 'Senior: due interruttori (Clan e Sezione) e, col database di prima, solo il Clan');
await S.pa.ctx.close();
// database non aggiornato per gli inviti: messaggio, il resto funziona
db.sqlInviti = false; S = await mk('cds'); await S.ev(() => calsOpen()); await sleep(1800);
ok(await S.ev(() => /compariranno dopo l’aggiornamento del database/.test(document.body.textContent)) && (await righe(S)).length >= 4 && !(await righe(S)).includes('Consiglio di Gruppo di gennaio'), 'database senza SQL degli inviti: avviso e calendario comunque funzionante');
await S.pa.ctx.close();
ok(errs.length === 0, 'nessun errore di pagina (' + errs.join(' · ') + ')');
await br.close(); process.exit(summary() ? 1 : 0);
