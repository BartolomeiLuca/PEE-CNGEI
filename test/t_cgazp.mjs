// «Prendi dal Piano» per le azioni del Percorso 2 nella Sezione 3 del PP del Capo Gruppo (4/12)
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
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
const az = (id, o, t, x) => Object.assign({id, ob:o, testo:t, inizio:1, verifica:'ogni', indicatore:'', chi:['cdg'], ref:'', stato:'in_corso', genitori:false}, x || {});
const dati = x => Object.assign({v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}, x || {});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('a1', 'Formare i Capi Unità', ['formativa']), ob('a2', 'Rinnovare la sede', ['gestionale'])], azioni:[az('z1', 'a1', 'Un weekend di formazione interna', {indicatori:[{id:'n1', testo:'Almeno 8 Capi presenti'}, {id:'n2', testo:'Questionario compilato'}], indicatore:'Almeno 8 Capi presenti', mese:'2027-03'}), az('z2', 'a1', 'Affiancamento ai nuovi Capi', {indicatore:'Un tutor per ogni nuovo Capo'}), az('z3', 'a2', 'Raccolta fondi per la sede')]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2', nome:'Anna Rossi'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'v1', ent:'F', nec:'', testo:'Formare i Capi Unità', anni:['2026-27'], idr:[{id:'i1', testo:'Un corso fatto', data:'2027-03-01'}, {id:'i2', testo:'Verbale', data:'2027-05-01'}]}],
    percorsi:[{id:'pe', tipo:'E', ob:'', attivita:[], car:{}}, {id:'pa', tipo:'A', ob:'v1', obTesto:'Formare i Capi Unità', azioni:[{id:'vecchia', testo:'Azione scritta a mano prima', dal:'2027-01-10', persone:'Io e il Tutor'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}, acceptDownloads:true}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
const fuori = async n => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, n + ': niente scorrimento orizzontale (' + w + ')'); };
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g, ' ') : 'NOPANEL');
await loginAs(P, base, A); await sleep(1800);
await ev(() => shOpen('c1', 0)); await sleep(3500); await ev(() => shPP('3')); await sleep(600);
let t = await txt();
ok(/Azione scritta a mano prima/.test(await ev(() => document.getElementById('panel-pp').innerHTML)) && await ev(() => scheda.cg2.percorsi[1].azioni[0].pdgAz === ''), 'dati vecchi: l’azione scritta a mano si apre e ha pdgAz vuoto');
ok(/Collega il Piano di Gruppo nella Sezione 2/.test(t), 'senza Piano collegato: spiega di collegarlo');
// collego il Piano e l'Obiettivo
await ev(() => cgPianoLink('g1')); for(let i = 0; i < 30; i++){ await sleep(400); if(await ev(() => scheda.cg2.piano.id === 'g1')) break; }
await ev(() => shPP('3')); await sleep(400); t = await txt();
ok(/non è collegato a un Obiettivo del Piano/.test(t), 'Obiettivo non collegato al Piano: spiega di collegarlo nella Sezione 2');
await ev(() => cgObPdg('v1', 'a1')); await ev(() => shPP('3')); await sleep(500); t = await txt();
ok(await ev(() => scheda.cg2.piano.azioni.length === 3 && scheda.cg2.piano.azioni[1].ind.length === 1), 'la copia del Piano porta le azioni con i loro indicatori (anche quello nel vecchio campo)');
ok(/Azioni del Piano per questo Obiettivo/.test(t) && /Un weekend di formazione interna/.test(t) && /Affiancamento ai nuovi Capi/.test(t), 'elenco: le azioni del Piano per questo Obiettivo');
ok(/Almeno 8 Capi presenti · Questionario compilato/.test(t) && /Un tutor per ogni nuovo Capo/.test(t) && /Nel Piano: 03\/2027/.test(t), 'elenco: indicatori e mese del Piano');
ok(!/Raccolta fondi per la sede/.test(t), 'azioni di un altro Obiettivo del Piano non compaiono');
await fuori('Sez.3 con elenco azioni del Piano');
// prendo la prima
await ev(() => cgAzDalPiano('z1')); await sleep(500); t = await txt();
ok(await ev(() => { const z = scheda.cg2.percorsi[1].azioni; return z.length === 2 && z[1].pdgAz === 'z1' && z[1].testo === 'Un weekend di formazione interna' && z[1].dal === '' && z[1].persone === ''; }), 'presa: nuova azione con testo del Piano e SENZA tempistica né persone');
ok(await ev(() => { const d = document.querySelector('#panel-pp details[open]') || document.querySelector('#panel-pp details'); return [...document.querySelectorAll('#panel-pp details')].some(x => /dal Piano/.test(x.querySelector('summary').innerText)); }), 'intestazione: «dal Piano»');
ok(await ev(() => { const d = [...document.querySelectorAll('#panel-pp details')].find(x => /dal Piano/.test(x.querySelector('summary').innerText)); d.open = true; return !d.querySelector('textarea[aria-label="Azione"]') && /Arriva dal Piano di Gruppo/.test(d.innerText) && /Indicatori \(dal Piano\)/i.test(d.innerText) && !!d.querySelector('input[aria-label="Tempistica: dal"]') && !!d.querySelector('[aria-label="Persone coinvolte"]'); }), 'azione dal Piano: testo e indicatori in sola lettura; tempistica e persone da scrivere');
ok(!/Un weekend di formazione interna/.test(await ev(() => document.getElementById('cg-azpn') ? document.getElementById('cg-azpn').innerText : '')), 'quella presa sparisce dall’elenco');
await ev(() => { const d = [...document.querySelectorAll('#panel-pp details')].find(x => /dal Piano/.test(x.querySelector('summary').innerText)); d.open = true; });
const apriDP = () => ev(() => { const d = [...document.querySelectorAll('#panel-pp details')].find(x => /dal Piano/.test(x.querySelector('summary').innerText)); d.open = true; });
await apriDP(); await P.locator('#panel-pp details[open] input[aria-label="Tempistica: dal"]').last().fill('2027-03-06'); await sleep(300);
await apriDP(); await P.locator('#panel-pp details[open] [aria-label="Persone coinvolte"]').last().fill('Anna e due Capi'); await sleep(2800);
{ const sv = db.t.pee_archivi.find(x => x.id === 'c1').data.scheda.cg2.percorsi[1].azioni.find(x => x.pdgAz === 'z1'); ok(sv && sv.dal === '2027-03-06' && sv.persone === 'Anna e due Capi' && sv.testo === 'Un weekend di formazione interna', 'salvato nel database: pdgAz, testo, tempistica e persone'); }
// prendo tutte (resta una)
await ev(() => shPP('3')); await sleep(400); t = await txt(); ok(!/Prendi tutte/.test(t) && /Affiancamento ai nuovi Capi/.test(t), 'con una sola rimasta non c’è «Prendi tutte»');
await ev(() => cgAzDalPiano('')); await sleep(400); await ev(() => shPP('3')); await sleep(400); t = await txt();
ok(await ev(() => scheda.cg2.percorsi[1].azioni.length === 3) && /Hai già preso tutte le azioni/.test(t), 'prese tutte: messaggio e nessun doppione');
await ev(() => cgAzDalPiano('z1')); ok(await ev(() => scheda.cg2.percorsi[1].azioni.length === 3), 'riprendere la stessa azione non crea doppioni');
// Word
{ const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportSchedaDocx('prima'))]);
  const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const w = (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  ok(/Un weekend di formazione interna/.test(w) && /Indicatori \(dal Piano\)/i.test(w) && /Almeno 8 Capi presenti · Questionario compilato/.test(w) && /Azione scritta a mano prima/.test(w), 'Word: azioni, indicatori del Piano e azione scritta a mano'); }
// il Piano cambia: testo e indicatori
{ const pz = db.t.pee_piani.find(p => p.id === 'g1'); const a = pz.data.azioni.find(x => x.id === 'z1'); a.testo = 'Un weekend di formazione per Capi Unità'; a.indicatori.push({id:'n3', testo:'Tre nuove idee per l’anno'}); pz.rev++; }
await ev(() => cgPianoAgg()); await sleep(1200); await ev(() => shPP('3')); await sleep(400);
ok(await ev(() => scheda.cg2.percorsi[1].azioni.find(z => z.pdgAz === 'z1').testo === 'Un weekend di formazione per Capi Unità'), 'Aggiorna dal Piano: il testo dell’azione si allinea al Piano');
ok(await ev(() => scheda.cg2.piano.cambi.some(x => x.t === 'az')), 'Aggiorna dal Piano: segna il cambio');
await ev(() => shPP('2')); await sleep(400); t = await txt(); ok(/Un’azione presa dal Piano è cambiata/.test(t), 'il cambio compare nel box «Il Piano è cambiato» della Sezione 2');
ok(await ev(() => scheda.cg2.percorsi[1].azioni.find(z => z.pdgAz === 'z1').dal === '2027-03-06'), 'tempistica e persone dell’azione restano quelle scritte');
// il Piano toglie un'azione
{ const pz = db.t.pee_piani.find(p => p.id === 'g1'); pz.data.azioni = pz.data.azioni.filter(x => x.id !== 'z2'); pz.rev++; }
await ev(() => cgPianoAgg()); await sleep(1200); t = await txt(); ok(/Un’azione presa dal Piano non c’è più/.test(t), 'azione tolta dal Piano: avviso');
await ev(() => shPP('3')); await sleep(500);
ok(await ev(() => { const d = [...document.querySelectorAll('#panel-pp details')].find(x => /Affiancamento ai nuovi Capi/.test(x.innerText)); if(!d) return false; d.open = true; return /non c’è più nel Piano/.test(d.innerText) && !!d.querySelector('textarea[aria-label="Azione"]'); }), 'azione tolta dal Piano: resta scritta, modificabile, con avviso');
await ev(() => { const z = scheda.cg2.percorsi[1].azioni.find(x => x.pdgAz === 'z2'); cgAzScolla(z.id); }); await sleep(300);
ok(await ev(() => scheda.cg2.percorsi[1].azioni.every(z => z.pdgAz !== 'z2') && scheda.cg2.percorsi[1].azioni.some(z => z.testo === 'Affiancamento ai nuovi Capi')), '«Tienila come proposta»: il testo resta, il legame si scioglie');
// scollego il Piano
await ev(() => shPP('2')); await sleep(300); await ev(() => cgPianoScolla()); await sleep(300);
ok(await ev(() => scheda.cg2.percorsi[1].azioni.every(z => z.pdgAz === '') && scheda.cg2.percorsi[1].azioni.length === 3), 'Scollega il Piano: le azioni restano, tornano proposte');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
