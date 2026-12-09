// Sezione 3 del PP del Capo Gruppo: due percorsi, attività con Branche e Strumenti, rielaborazione, 7 caratteristiche, azioni
import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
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
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false, indirizzi:[]});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:new Date().toISOString(), created_at:new Date().toISOString(), data:dati({obiettivi:[ob('a1', 'Più famiglie nel Gruppo', ['educativa']), ob('a2', 'Rinnovare la sede', ['gestionale']), ob('a3', 'Formare i Capi Unità', ['formativa'])]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{nome:'Anna Rossi', sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'oE', ent:'E', nec:'', testo:'Più collaborazione tra le Unità', idr:[{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-05-01'}]}, {id:'g1o', ent:'G', nec:'', testo:'Sede più accogliente', anni:['2026-27'], idr:[{id:'i1', testo:'Due lavori fatti', data:'2027-03-01'}, {id:'i2', testo:'Verbale di collaudo', data:'2027-05-01'}]}],
    percorsi:[{id:'pe', tipo:'E', ob:'oE', obTesto:'Più collaborazione tra le Unità', attivita:[
      {id:'a1', titolo:'Caccia al tesoro', rivolta:['L','E'], dal:'2026-10-05', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['cogn']},
      {id:'a2', titolo:'Gioco notturno', rivolta:['E','R'], dal:'2026-11-10', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['emo']},
      {id:'a3', titolo:'Festa di primavera', rivolta:['L','E','R'], dal:'2027-01-15', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['emo']}]},
      {id:'pa', tipo:'A', ob:'g1o', obTesto:'Sede più accogliente', azioni:[{id:'z1', testo:'Tinteggiare la sede', dal:'2026-10-20', persone:'Genitori e Capi'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0,200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => shOpen('c1', 0)); await sleep(3500);
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g,' ') : 'NOPANEL');   // WebKit/Firefox non mettono il testo delle <option> in innerText
const fuori = async (nome) => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, nome + ': niente scorrimento orizzontale (' + w + ')'); };

const clickBtn = async (re) => { await P.locator('#panel-pp button', {hasText: re}).first().click(); await sleep(300); };
// ── Sez.4 ──
ok(await ev(() => __cg.cgStato(4) === 'Da iniziare' && __cg.cgStato(5) === 'Da iniziare'), 'dati di prima: Sez.4 e 5 da iniziare');
ok(await ev(() => __cg.cgVerItems().length === 4), 'tre attività e un’azione da verificare');
await ev(() => shPP('4')); await sleep(500); let t = await txt();
ok(/Verifica delle Azioni/.test(t) && /Attività 1 — Caccia al tesoro/.test(t) && /Attività 3 — Festa di primavera/.test(t) && /Azione 1 — Tinteggiare la sede/.test(t), 'Sez.4: attività e azione elencate');
ok(/analisi oggettiva/i.test(t) && /ruolo di educatore e di formatore/.test(t), 'Sez.4: criteri delle Linee Guida');
ok(/cosa è andato bene/i.test(t) && /cosa è da migliorare/i.test(t) && /aggiustamenti necessari/i.test(t), 'Sez.4: i tre campi');
ok(/Fatte: 0 su 4/.test(t), 'Sez.4: contatore a 0');
await fuori('Sez.4');
const f4 = async (aid, f, v) => { await P.locator('#panel-pp details:has(textarea[oninput*="' + aid + "','" + f + '"]) textarea[oninput*="\'' + f + '\'"]').first().fill(v); await sleep(150); };
await f4('a1', 'bene', 'I ragazzi si sono divertiti'); await f4('a1', 'migliorare', 'Poco tempo per le squadre');
ok(/In corso/.test(await ev(() => document.getElementById('cg-vp-a1').innerText)), 'a metà: In corso (senza ridisegnare)');
await f4('a1', 'aggiustamenti', 'Nessuno, scritto apposta');
ok(/Completa/.test(await ev(() => document.getElementById('cg-vp-a1').innerText)), 'tre campi: Completa');
ok(/1 su 4/.test(await ev(() => document.getElementById('cg-vt').innerText)), 'contatore a 1 su 4');
ok(await ev(() => { const v = scheda.cg2.verifica.a1; return v.bene === 'I ragazzi si sono divertiti' && v.aggiustamenti === 'Nessuno, scritto apposta'; }), 'verifica salvata nei dati');
ok(await ev(() => __cg.cgStato(4) === 'In corso'), 'Sez.4 in corso');
for(const id of ['a2', 'a3', 'z1']){ await f4(id, 'bene', 'ok ' + id); await f4(id, 'migliorare', 'da vedere ' + id); await f4(id, 'aggiustamenti', 'nessuno ' + id); }
ok(await ev(() => __cg.cgStato(4) === 'Completata'), 'Sez.4 completata');
// nota sulla data futura (solo nota)
await ev(() => { scheda.cg2.percorsi[0].attivita[2].dal = '2099-01-01'; shPP('4'); }); await sleep(400);
ok(/è fissata per il 01\/01\/2099/.test(await txt()), 'attività nel futuro: solo una nota');
ok(await ev(() => __cg.cgStato(4) === 'Completata'), 'la nota non blocca lo stato');
await ev(() => { scheda.cg2.percorsi[0].attivita[2].dal = '2027-01-15'; shPP('4'); }); await sleep(300);
// ── Sez.5 ──
await ev(() => shPP('5')); await sleep(600); t = await txt();
ok(/Valutazione Finale/.test(t) && /Indicatore 1/.test(t) && /Una attività insieme per Branca/.test(t) && /Verbale di collaudo/.test(t), 'Sez.5: Indicatori dei due percorsi');
ok(/Onestà/.test(t) && /miglioramento continuo/.test(t), 'Sez.5: criteri delle Linee Guida');
ok(/Raggiunto/.test(t) && /Parzialmente raggiunto/.test(t) && /Non raggiunto/.test(t), 'Sez.5: i tre esiti');
await fuori('Sez.5');
await P.locator('#panel-pp button[onclick*="cgValEsito(\'e1\',\'si\')"]').click(); await sleep(300);
ok(await ev(() => scheda.cg2.valutazione.idr.e1.esito === 'si' && document.querySelector('button[onclick*="cgValEsito(\'e1\',\'si\')"]').getAttribute('aria-pressed') === 'true'), 'esito scelto e salvato');
await P.locator('#panel-pp button[onclick*="cgValEsito(\'e1\',\'si\')"]').click(); await sleep(300);
ok(await ev(() => scheda.cg2.valutazione.idr.e1.esito === ''), 'secondo tocco: togli l’esito');
await P.locator('#panel-pp button[onclick*="cgValEsito(\'e1\',\'parz\')"]').click(); await sleep(300);
ok(/spiegare perché/.test(await txt()), 'parziale senza note: suggerimento (non blocco)');
await P.locator('textarea[aria-label="Note sull’esito dell’Indicatore 1"]').first().fill('Una sola Branca ha partecipato'); await sleep(250);
ok(await ev(() => scheda.cg2.valutazione.idr.e1.note === 'Una sola Branca ha partecipato'), 'note salvate');
for(const [id, e] of [['e2', 'si'], ['i1', 'no'], ['i2', 'si']]){ await P.locator('#panel-pp button[onclick*="cgValEsito(\'' + id + '\',\'' + e + '\')"]').click(); await sleep(250); }
ok(await ev(() => __cg.cgStato(5) === 'In corso'), 'senza valutazioni complessive: In corso');
await P.locator('textarea[aria-label="Valutazione complessiva del percorso"]').nth(0).fill('Obiettivo raggiunto a metà'); await sleep(200);
await P.locator('textarea[aria-label="Valutazione complessiva del percorso"]').nth(1).fill('Sede sistemata, collaudo ok'); await sleep(250);
ok(await ev(() => scheda.cg2.valutazione.compl.E === 'Obiettivo raggiunto a metà' && scheda.cg2.valutazione.compl.A === 'Sede sistemata, collaudo ok'), 'una valutazione per percorso, salvata');
ok(await ev(() => __cg.cgStato(5) === 'Completata'), 'Sez.5 completata');
// home e check-list
await ev(() => shPP('0')); await sleep(400); t = await txt();
ok(/Sezione 4 · Verifica delle Azioni[^·]*· completata/.test(t) && /Sezione 5 · Valutazione Finale[^·]*· completata/.test(t), 'home: Sezioni 4 e 5 completate');
await ev(() => shPP('c')); await sleep(400); t = await txt();
ok(/Sezioni 1–3 · prima di realizzare il percorso/.test(t) && /Sezioni 4 e 5 · dopo aver realizzato il percorso/.test(t), 'check-list: due schede');
ok(!/in preparazione nell’app/.test(t), 'check-list: via il «in preparazione»');
ok(/Verifica di ogni attività e azione/.test(t) && /Esito di ogni Indicatore di Risultato/.test(t) && /Valutazione complessiva di ogni percorso/.test(t), 'check-list: tre voci nuove');
ok(await ev(() => __cg.cgChecks().filter(x => x.sez >= 4).every(x => x.ok)), 'check-list: voci 4-5 tutte a posto');
// ── avvisi: sotto 3 attività, sei mesi ──
await ev(() => shPP('3')); await sleep(500); t = await txt();
ok(!/Meno di 3 attività/.test(t), '3 attività: nessun avviso');
await ev(() => { scheda.cg2.percorsi[0].attivita.pop(); scheda.cg2.obiettivi[0].idr[1].data = '2027-02-01'; scheda.cg2.obiettivi[1].idr[1].data = '2027-02-01'; shPP('3'); }); await sleep(400); t = await txt();
ok(/Meno di 3 attività/.test(t) && /solo un avviso/.test(t), 'sotto 3: avviso morbido');
ok(await ev(() => !!document.getElementById('cg-avv-att')), 'avviso presente');
ok(/passano meno di sei mesi/.test(t), 'verifica finale a meno di sei mesi dalla prima azione: avviso');
ok(!/Da 3 a 4 attività/.test(t), 'niente tetto a 4 attività');
await ev(() => { scheda.cg2.obiettivi[0].idr[1].data = '2027-06-30'; shPP('3'); }); await sleep(300);
ok(!/passano meno di sei mesi/.test(await txt()), 'verifica oltre i sei mesi: avviso sparito');
await ev(() => { scheda.cg2.percorsi[0].attivita[0].dal = '2026-10-05'; scheda.cg2.percorsi[1].azioni[0].dal = '2027-09-10'; shPP('3'); }); await sleep(300);
ok(/dopo la fine dell’anno scout/.test(await txt()), 'azione oltre il 31/08: avviso sull’anno scout');
await ev(() => { scheda.cg2.percorsi[1].azioni[0].dal = '2026-10-20'; scheda.cg2.percorsi[0].attivita.push({id:'a3', titolo:'Festa di primavera', rivolta:['L','E','R'], dal:'2027-01-15', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['emo']}); shPP('3'); }); await sleep(300);
// ── Sez.1: dicitura ──
await ev(() => shPP('1')); await sleep(500); t = await txt();
ok(/almeno sei mesi, entro l’anno scout/.test(t), 'Sez.1: «almeno sei mesi, entro l’anno scout»');
ok(!/nei sei mesi seguenti|nei prossimi sei mesi/.test(t), 'Sez.1: via le vecchie diciture');
// ── IdR Educativa personalizzabile ──
await ev(() => shPP('2')); await sleep(500);
const peeIds = await ev(() => { const a = 'P'; return {a, p: DB[a][0].id, n: (DB[a][0].idr || []).length}; });
ok(peeIds.n >= 2, 'il PEE ha Indicatori da scegliere');
await ev((x) => { cgPeeSet('oE', 'a', x.a); cgPeeSet('oE', 'p', x.p); cgPeeSet('oE', 'k', '0'); }, peeIds); await sleep(500);
ok(await ev(() => scheda.cg2.obiettivi[0].idr.length === 2 && scheda.cg2.obiettivi[0].idr.every(i => !i.pee)), 'scelta del PEE su dati di prima: gli Indicatori già scritti restano');
await ev(() => { scheda.cg2.obiettivi[0].idr = []; shPP('2'); }); await sleep(300);
await ev(() => { cgPeeIdr('oE', 0, true); cgPeeIdr('oE', 1, true); }); await sleep(500);
const peeT = await ev(() => scheda.cg2.obiettivi[0].idr.map(i => i.orig));
ok(await ev(() => scheda.cg2.obiettivi[0].idr.length === 2 && scheda.cg2.obiettivi[0].idr.every(i => i.pee === 1 && i.orig === i.testo)), 'due Indicatori del PEE scelti, con il riferimento all’originale');
await P.locator('textarea[aria-label^="Il tuo testo per l’Indicatore del PEE 1"]').first().fill('Una attività insieme per Branca, adattata al nostro Gruppo'); await sleep(250);
ok(await ev(() => { const i = scheda.cg2.obiettivi[0].idr[0]; return i.testo.endsWith('adattata al nostro Gruppo') && i.orig && i.orig !== i.testo; }), 'testo adattato, originale conservato');
ok(/Ripristina il testo del PEE/.test(await txt()), 'compare «Ripristina il testo del PEE»');
await P.locator('#panel-pp button', {hasText: 'Ripristina il testo del PEE'}).first().click(); await sleep(400);
ok(await ev(() => { const i = scheda.cg2.obiettivi[0].idr[0]; return i.testo === i.orig; }), 'ripristinato');
await P.locator('textarea[aria-label^="Il tuo testo per l’Indicatore del PEE 1"]').first().fill('Versione mia'); await sleep(200);
await ev(() => { cgIdrSet('oE', scheda.cg2.obiettivi[0].idr[0].id, 'data', '2027-04-01'); cgIdrNew('oE'); }); await sleep(500);
ok(await ev(() => scheda.cg2.obiettivi[0].idr.length === 3 && !scheda.cg2.obiettivi[0].idr[2].pee), 'Indicatore tuo aggiunto accanto a quelli del PEE');
await P.locator('textarea[aria-label^="Indicatore di Risultato 1"]').first().fill('Un Indicatore scritto da me'); await sleep(200);
await ev(() => { const x = scheda.cg2.obiettivi[0].idr[2]; cgIdrSet('oE', x.id, 'data', '2027-05-01'); });
await ev((x) => cgPeeSet('oE', 'k', '1'), peeIds); await sleep(500);
ok(await ev(() => { const L = scheda.cg2.obiettivi[0].idr; return L.length === 1 && !L[0].pee && L[0].testo === 'Un Indicatore scritto da me'; }), 'cambio Obiettivo (con conferma): quelli del PEE si tolgono, quello scritto da te resta');
ok(await ev(() => !/Alcuni Indicatori non vengono dal PEE/.test(document.getElementById('panel-pp').innerText)), 'via l’avviso «non vengono dal PEE»');
// vecchi dati: Indicatore del PEE senza «orig» si apre e si può togliere
await ev(() => { const o = scheda.cg2.obiettivi[0]; o.pee.k = '0'; o.idr = [{id:'vec', testo:DB[o.pee.a][0].idr[0], data:'', pee:1}]; shPP('2'); }); await sleep(400);
ok(await ev(() => document.querySelectorAll('textarea[aria-label^="Il tuo testo per l’Indicatore del PEE 1"]').length === 1), 'dati salvati prima (senza «orig»): l’Indicatore si riconosce e si può adattare');
// ── etichetta 7-8 ──
await ev(() => { cgPeeSet; }); 
// dati salvati in forma vecchia: esito come semplice testo e valutazione complessiva unica
await ev(() => { scheda.cg2.valutazione.idr.vecchio9 = 'raggiunto'; scheda.cg2.valutazione.complessiva = 'Testo vecchio della valutazione'; shPP('5'); }); await sleep(500);
ok(await ev(() => [...document.querySelectorAll('#panel-pp textarea')].some(t => t.value === 'Testo vecchio della valutazione') && __cg.cgValGet('vecchio9').esito === ''), 'dati in forma vecchia: si aprono senza errori, il testo di prima resta visibile e modificabile');
// ── Word ──
await ev(() => { const o = scheda.cg2.obiettivi[0]; o.pee = undefined; o.idr = [{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-06-30'}]; });
const dlw = async (m) => { const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev((x) => exportSchedaDocx(x), m)]); const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); return (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
let wt = await dlw('completo');
ok(/Sezione 4 — Verifica delle Azioni/.test(wt) && /Sezione 5 — Valutazione Finale/.test(wt), 'Word completo: Sezioni 4 e 5');
ok(!/Sezione in preparazione nell’app/.test(wt), 'Word: niente segnaposto');
ok(/Cosa è andato bene/.test(wt) && /I ragazzi si sono divertiti/.test(wt) && /Nessuno, scritto apposta/.test(wt), 'Word: verifica di un’attività');
ok(/Azione 1 — Tinteggiare la sede/.test(wt) && /da vedere z1/.test(wt), 'Word: verifica dell’azione');
ok(/Esito: Parzialmente raggiunto/.test(wt) && /Una sola Branca ha partecipato/.test(wt) && /Esito: Non raggiunto/.test(wt) && /Esito: Raggiunto/.test(wt), 'Word: esiti e note degli Indicatori');
ok(/Valutazione complessiva/.test(wt) && /Obiettivo raggiunto a metà/.test(wt) && /Sede sistemata, collaudo ok/.test(wt), 'Word: valutazione complessiva per percorso');
ok(/versione completa \(Sezioni 1–5\)/.test(wt), 'Word: sottotitolo «versione completa (Sezioni 1–5)»');
ok(/Valutazione complessiva scritta in precedenza/.test(wt) && /Testo vecchio della valutazione/.test(wt), 'Word: la valutazione scritta in precedenza non si perde');
wt = await dlw('parziale');
ok(!/Sezione 4 —/.test(wt) && /prima consegna \(Sezioni 1–3\)/.test(wt), 'Word prima consegna: senza Sezioni 4–5');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
