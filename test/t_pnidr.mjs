// Indicatori di Risultato per Obiettivo nel Piano di Gruppo (4/12) e dialogo col PP del Capo Gruppo
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
import fs from 'fs';
import JSZip from '/home/claude/work/libs/node_modules/jszip/lib/index.js';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({acceptDownloads:true}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'); const B = db.addUser('bruno@x.it', 'password123', 'Bruno Titolare');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
db.t.pee_profili.push({user_id:B.id, nome:'Bruno', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'3', area_rcdf:'altoadriatico', dashboard:{}});
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false, indirizzi:[]});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('a1', 'Più famiglie nel Gruppo', ['educativa']), ob('a2', 'Rinnovare la sede', ['gestionale'])]})});
db.t.pee_piani.push({id:'s1', owner_id:A.id, owner_email:'anna@x.it', tipo:'sezione', titolo:'Progetto di Sezione', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('x1', 'Rete tra Gruppi', ['educativa'])]})});
db.t.pee_piani.push({id:'g2', owner_id:B.id, owner_email:'bruno@x.it', tipo:'gruppo', titolo:'Piano di Bruno', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('b1', 'Obiettivo di Bruno', ['educativa'])]})});
db.t.pee_piani_membri.push({id:'m1', piano_id:'g2', email:'anna@x.it', ruolo:'collaboratore', etichetta:'', nome:'Anna', visto_il:now, created_at:now});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'v1', ent:'G', nec:'', testo:'Più famiglie nel Gruppo', anni:['2026-27'], idr:[{id:'i1', testo:'Due lavori fatti', data:'2027-03-01'}, {id:'i2', testo:'Verbale di collaudo', data:'2027-05-01'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}, acceptDownloads:true}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
const fuori = async n => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, n + ': niente scorrimento orizzontale (' + w + ')'); };
await loginAs(P, base, A); await sleep(1800);
const dbIdr = (pid, oid) => (db.t.pee_piani.find(p => p.id === pid).data.obiettivi.find(o => o.id === oid).idr || []);
const apri = () => ev(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); if(typeof pnObTog === 'function') { if(!PN.open['a1']) pnObTog('a1'); }; });
// ===== PIANO DI GRUPPO =====
await ev(() => pnOpen('g1')); await sleep(1600); await ev(() => pnSez('obi')); await sleep(500); await apri(); await sleep(200);
ok(await ev(() => !!document.getElementById('pn-idr-a1')), 'Piano di Gruppo: ogni Obiettivo ha il blocco Indicatori di Risultato');
ok(await ev(() => /Ancora nessuno/.test(document.getElementById('pn-idr-a1').innerText)), 'all’inizio «Ancora nessuno»');
await P.locator('#pn-idr-a1 button', {hasText:'+ Aggiungi un Indicatore di Risultato'}).click(); await sleep(300);
ok(await ev(() => document.activeElement && document.activeElement.id === 'pn-idrt-a1-0'), 'dopo «Aggiungi» il cursore è nel nuovo campo');
await P.keyboard.type('Almeno 20 famiglie alla festa'); await sleep(200);
await P.locator('#pn-idr-a1 input[type=date]').first().fill('2027-06-15'); await sleep(200);
await P.locator('#pn-idr-a1 button', {hasText:'+ Aggiungi un Indicatore di Risultato'}).click(); await sleep(300);
await P.keyboard.type('Un questionario compilato da metà delle famiglie'); await sleep(300);
await fuori('Piano con 2 IdR');
await P.locator('#pn-idr-a1 button[aria-label="Togli l’Indicatore 2"]').click(); await sleep(300);
ok(await ev(() => PN.d.obiettivi.find(o => o.id === 'a1').idr.length === 1), 'tolto il secondo (con conferma): ne resta uno');
await P.locator('#pn-idr-a1 button', {hasText:'+ Aggiungi un Indicatore di Risultato'}).click(); await sleep(200); await P.keyboard.type('Verbale della verifica di giugno'); await sleep(200);
await ev(() => { for(let i = 0; i < 9; i++) pnIdrAdd('a1'); }); await sleep(300);
ok(await ev(() => PN.d.obiettivi.find(o => o.id === 'a1').idr.length === 6) && await ev(() => !document.querySelector('#pn-idr-a1 button[onclick^="pnIdrAdd"]')), 'massimo 6 Indicatori: poi sparisce «Aggiungi»');
await ev(() => { const o = PN.d.obiettivi.find(x => x.id === 'a1'); o.idr = o.idr.slice(0, 2); pnRender(); }); await sleep(300); await apri();
await P.locator('#pn-idrt-a1-1').fill('Verbale della verifica di giugno'); await sleep(3800);
{ const L = dbIdr('g1', 'a1'); ok(L.length === 2 && L.every(x => x.id && typeof x.testo === 'string') && L[0].data === '2027-06-15' && L[0].testo === 'Almeno 20 famiglie alla festa', 'salvato nel database con id, testo e data ' + JSON.stringify(L)); }
ok(await ev(() => !document.querySelector('#pn-idr-a1 textarea').disabled), 'il titolare può scrivere');
// Word
await ev(() => pnSez('pan')); await sleep(400);
{ const [dl] = await Promise.all([P.waitForEvent('download', {timeout:40000}), P.click('button[onclick="pnScarica()"]')]);
  const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const x = await z.file('word/document.xml').async('string');
  const t = x.replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  ok(/Indicatori di Risultato: Almeno 20 famiglie alla festa \(verifica entro 15\/06\/2027\)/.test(t) && /Verbale della verifica di giugno/.test(t), 'Word: Indicatori di Risultato dell’Obiettivo con la data'); }
// non c'è nel Progetto di Sezione
await ev(() => pnOpen('s1')); await sleep(1600); await ev(() => pnSez('obi')); await sleep(500); await ev(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); { if(!PN.open['x1']) pnObTog('x1'); }; }); await sleep(200);
ok(await ev(() => !document.getElementById('pn-idr-x1') && !!document.getElementById('pn-ob-x1') || !document.getElementById('pn-idr-x1')), 'Progetto di Sezione: nessun blocco Indicatori di Risultato (solo Piano di Gruppo)');
// ===== PP =====
await ev(() => shOpen('c1', 0)); await sleep(3500); await ev(() => shPP('2')); await sleep(500);
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g, ' ') : 'NOPANEL');
await ev(() => cgPianoLink('g1')); for(let i = 0; i < 30; i++){ await sleep(400); if(await ev(() => scheda.cg2.piano.id === 'g1')) break; }
await ev(() => cgObPdg('v1', 'a1')); await sleep(500); let t = await txt();
ok(await ev(() => scheda.cg2.piano.obiettivi.find(o => o.id === 'a1').idr.length === 2), 'PP: la copia del Piano porta le definizioni degli Indicatori');
ok(/Indicatori di Risultato nel Piano/.test(t) && /Almeno 20 famiglie alla festa/.test(t) && /verifica entro/.test(t), 'PP: l’Obiettivo collegato mostra gli Indicatori del Piano con la data');
ok(/Prendi dal Piano \(2\)/.test(t) && /Porta nel Piano \(2\)/.test(t), 'PP: «Prendi dal Piano (2)» e «Porta nel Piano (2)»');
ok(!/esito|valutazione/i.test(await ev(() => document.querySelector('#panel-pp [onclick^="cgIdrDalPiano"]').closest('div[style*="dashed"]').innerText)), 'PP: il riquadro non mostra esiti né valutazione');
await fuori('PP con box IdR del Piano');
// prendo dal Piano
await ev(() => cgIdrDalPiano('v1')); await sleep(400); t = await txt();
ok(await ev(() => scheda.cg2.obiettivi[0].idr.map(i => i.testo).join('|') === 'Due lavori fatti|Verbale di collaudo|Almeno 20 famiglie alla festa|Verbale della verifica di giugno') && await ev(() => scheda.cg2.obiettivi[0].idr[2].data === '2027-06-15'), 'PP: gli Indicatori del Piano si aggiungono ai miei (con la data), nulla va perso');
ok(!/Prendi dal Piano/.test(t) && /Porta nel Piano \(2\)/.test(t), 'PP: «Prendi» sparisce, resta «Porta» per i miei due');
await ev(() => cgIdrDalPiano('v1')); await sleep(300);
ok(await ev(() => scheda.cg2.obiettivi[0].idr.length === 4), 'PP: ripetere «Prendi» non crea doppioni');
// porto nel Piano
const rev0 = db.t.pee_piani.find(p => p.id === 'g1').rev;
await ev(() => cgIdrNelPiano('v1')); for(let i = 0; i < 20; i++){ await sleep(400); if(dbIdr('g1', 'a1').length > 2) break; }
{ const L = dbIdr('g1', 'a1'); ok(L.length === 4 && L.map(x => x.testo).join('|') === 'Almeno 20 famiglie alla festa|Verbale della verifica di giugno|Due lavori fatti|Verbale di collaudo' && L[2].data === '2027-03-01' && L.every(x => x.id), 'PP→Piano: i miei Indicatori sono nel Piano, con data e id ' + JSON.stringify(L.map(x => x.testo))); }
ok(db.t.pee_piani.find(p => p.id === 'g1').rev > rev0, 'PP→Piano: salvato con versione nuova (rev)');
t = await txt(); ok(!/Porta nel Piano/.test(t) && !/Prendi dal Piano/.test(t) && /portati nel Piano/.test(t), 'PP: dopo il passaggio i due elenchi coincidono e il messaggio lo dice');
ok(await ev(() => scheda.cg2.piano.cambi.length === 0), 'PP→Piano: i miei passaggi non diventano «il Piano è cambiato»');
// il Piano cambia per conto suo → avviso nel PP
db.t.pee_piani.find(p => p.id === 'g1').data.obiettivi.find(o => o.id === 'a1').idr.push({id:'zz', testo:'Una nuova indicazione del Consiglio', data:'2027-07-01'}); db.t.pee_piani.find(p => p.id === 'g1').rev++;
await ev(() => cgPianoAgg()); await sleep(1200); t = await txt();
ok(/Il Piano è cambiato/.test(t) && /Indicatori di Risultato di un Obiettivo collegato sono cambiati nel Piano \(da 4 a 5\)/.test(t), 'PP: «Aggiorna dal Piano» segnala gli Indicatori cambiati');
ok(/Prendi dal Piano \(1\)/.test(t), 'PP: il nuovo Indicatore del Piano si può prendere con un clic');
ok(await ev(() => scheda.cg2.obiettivi[0].idr.length === 4), 'PP: nulla è entrato da solo nel mio PP');
// Piano non più bozza: non si scrive
await ev(() => cgIdrNew('v1')); await ev(() => { const o = scheda.cg2.obiettivi[0]; o.idr[o.idr.length - 1].testo = 'Solo mio'; }); 
db.t.pee_piani.find(p => p.id === 'g1').stato = 'deliberato'; await ev(() => cgPianoAgg()); await sleep(1200); t = await txt();
ok(/non è più una bozza/.test(t) && !/Porta nel Piano/.test(t), 'PP: Piano deliberato → niente «Porta nel Piano», spiega di proporre al Consiglio');
await ev(() => cgIdrNelPiano('v1')); await sleep(600);
ok(dbIdr('g1', 'a1').length === 5, 'PP: con Piano deliberato nulla viene scritto nel Piano anche forzando la funzione');
ok(/già deliberato|già Deliberato/i.test(await txt()) || /già/.test(await ev(() => (document.getElementById('cg-pn-msg')||{}).textContent)), 'PP: messaggio chiaro se si forza');
// permesso: Piano di un altro dove sono collaboratrice
await ev(() => cgPianoScolla()); await sleep(300);
await ev(() => cgPianoLink('g2')); for(let i = 0; i < 30; i++){ await sleep(400); if(await ev(() => scheda.cg2.piano.id === 'g2')) break; }
await ev(() => { scheda.cg2.obiettivi.push({id:'v2', ent:'G', nec:'', testo:'', anni:['2026-27'], idr:[{id:'k1', testo:'Mio indicatore', data:''}]}); }); await ev(() => cgObPdg('v2', 'b1')); await sleep(400);
await ev(() => cgIdrNelPiano('v2')); await sleep(900);
ok(dbIdr('g2', 'b1').length === 0 && /permesso/.test(await ev(() => (document.getElementById('cg-pn-msg')||{}).textContent)), 'PP: collaboratore del Piano di un altro → non scrive, dice di proporre al titolare');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
