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
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now, data:dati({obiettivi:[ob('a1', 'Formare i Capi Unità', ['formativa']), ob('a2', 'Rinnovare la sede', ['gestionale'])], azioni:[az('z1', 'a1', 'Un weekend di formazione interna', {indicatori:[{id:'n1', testo:'Almeno 8 Capi presenti?'}], indicatore:'Almeno 8 Capi presenti?', mese:'2027-03', chi:['unita'], branche:['E','R'], ref:'Marco Verdi'}), az('z2', 'a1', 'Affiancamento ai nuovi Capi', {indicatore:'Un tutor per ogni nuovo Capo'}), az('z3', 'a2', 'Raccolta fondi per la sede')]})});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2', nome:'Anna Rossi'}, veste:{ruolo:'cg', branca:''},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'oE', ent:'E', nec:'', testo:'Formare i Capi Unità', anni:['2026-27'], idr:[{id:'i1', testo:'Un corso fatto', data:'2027-03-01'}]}],
    percorsi:[{id:'pe', tipo:'E', ob:'oE', obTesto:'Formare i Capi Unità', car:{}, attivita:[{id:'at1', titolo:'Caccia al tesoro di Gruppo', rivolta:['L','E','R'], sinc:true, dal:'2027-01-20', persone:'Anna, Marco', strum:{L:[], E:[], R:[]}, lancio:'', sviluppo:'', conclusione:'', rielTipo:[], riel:{L:'', E:'', R:''}, obU:{L:'', E:'', R:''}, verifica:'VERIFICA-RISERVATA'}, {id:'at2', titolo:'Serata di Gruppo', rivolta:[], sinc:false, dal:'', persone:'', strum:{L:[], E:[], R:[]}, lancio:'', sviluppo:'', conclusione:'', rielTipo:[], riel:{L:'', E:'', R:''}, obU:{L:'', E:'', R:''}, verifica:''}]}, {id:'pa', tipo:'A', ob:'', azioni:[]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});

const br = await launch(eng);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}, acceptDownloads:true}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
const fuori = async n => { const w = await ev(() => document.documentElement.scrollWidth - window.innerWidth); ok(w <= 1, n + ': niente scorrimento orizzontale (' + w + ')'); };
const txt = () => ev(() => document.getElementById('panel-pp') ? (document.getElementById('panel-pp').innerText + ' ' + [...document.querySelectorAll('#panel-pp option')].map(o => o.textContent).join(' ')).replace(/\s+/g, ' ') : 'NOPANEL');
const GP = () => db.t.pee_piani.find(p => p.id === 'g1');
const AT = id => ev(i => scheda.cg2.percorsi[0].attivita.find(a => a.id === i), id);
const apri = id => ev(i => { const d = document.getElementById('cg-attpn-' + i); if(d){ let e = d; while(e){ if(e.tagName === 'DETAILS') e.open = true; e = e.parentElement; } } }, id);
await loginAs(P, base, A); await sleep(1800);
await ev(() => shOpen('c1', 0)); await sleep(3500); await ev(() => shPP('3')); await sleep(600);
// dati vecchi: i campi nuovi si normalizzano senza perdere nulla
{ const a = await AT('at1'); ok(Array.isArray(a.chi) && a.chi.length === 0 && a.ref === '' && Array.isArray(a.ind) && a.ind.length === 0 && a.pdgAz === '' && a.titolo === 'Caccia al tesoro di Gruppo' && a.persone === 'Anna, Marco', 'dati vecchi: chi, referente, indicatori e collegamento partono vuoti, il resto è intatto'); }
await apri('at1'); let t = await txt();
ok(/Nel Piano di Gruppo/i.test(t) && /Porta nel Piano…/i.test(t) && /Referente \(una persona\)/i.test(t) && /Indicatori \(domande a cui si risponde sì o no\)/i.test(t), 'attività: riquadro «Nel Piano di Gruppo» con chi, referente, indicatori e «Porta nel Piano…»');
ok(/Facoltativo finché non la porti nel Piano/.test(t), 'attività: spiega che i campi sono facoltativi finché non si porta nel Piano');
// senza Piano: «Porta nel Piano» è bloccato e dice perché
await P.locator('#cg-attpn-at1 button', {hasText:'Porta nel Piano…'}).click(); await sleep(500); t = await txt();
ok(/Cosa arriva nel Piano/.test(t) && /Collega il Piano di Gruppo nella Sezione 2/.test(t) && await ev(() => document.querySelector('#cg-porta button.btn-primary').disabled), 'senza Piano: il pannello spiega di collegarlo e il pulsante è spento');
await P.locator('#cg-porta button', {hasText:'Annulla'}).click(); await sleep(300);
// collego Piano e Obiettivo
await ev(() => cgPianoLink('g1')); for(let i = 0; i < 30; i++){ await sleep(400); if(await ev(() => scheda.cg2.piano.id === 'g1')) break; }
await ev(() => shPP('3')); await sleep(400); await apri('at1'); await P.locator('#cg-attpn-at1 button', {hasText:'Porta nel Piano…'}).click(); await sleep(500); t = await txt();
ok(/non è collegato a un Obiettivo del Piano/.test(t) && /Manca il referente/.test(t) && /Manca almeno un indicatore/.test(t), 'Obiettivo non collegato, referente e indicatore mancanti: tutti e tre i motivi sono elencati');
await P.locator('#cg-porta button', {hasText:'Annulla'}).click(); await sleep(300);
await ev(() => cgObPdg('oE', 'a1')); await ev(() => shPP('3')); await sleep(500); t = await txt();
ok(await ev(() => scheda.cg2.piano.azioni.find(z => z.id === 'z1').ref === 'Marco Verdi' && scheda.cg2.piano.azioni.find(z => z.id === 'z1').br.join() === 'E,R' && scheda.cg2.piano.azioni.find(z => z.id === 'z1').chi.join() === 'unita'), 'la copia del Piano porta chi, Branche e referente delle azioni');
ok(/Crea un’attività da un’azione/.test(t) && /Un weekend di formazione interna/.test(t) && /Crea attività/.test(t), 'Percorso 1: elenco «Azioni del Piano» con «Crea attività»');
await fuori('Percorso 1 con elenco azioni');
// creo l'attività dall'azione
await ev(() => cgAttDalPiano('z1')); await sleep(500);
{ const a = await ev(() => scheda.cg2.percorsi[0].attivita.find(x => x.pdgAz === 'z1')); ok(a && a.titolo === 'Un weekend di formazione interna' && a.rivolta.join() === 'E,R' && a.dal === '' && a.persone === '', 'attività creata: titolo dall’azione, Branche dall’azione, senza tempistica né persone'); }
ok(await ev(() => scheda.cg2.percorsi[0].attivita.length === 3), 'ora le attività sono tre');
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); }); t = await txt();
ok(/Collegata all’azione del Piano/.test(t) && /Referente: Marco Verdi/.test(t) && /Chi: Unità \(Esploratori ed Esploratrici, Rover\)/.test(t) && /Almeno 8 Capi presenti\?/.test(t), 'attività collegata: mostra chi, referente e indicatori del Piano (sola lettura)');
ok(!/Un weekend di formazione interna Crea attività/.test(await ev(() => document.getElementById('cg-azpn') ? document.getElementById('cg-azpn').innerText.replace(/\s+/g, ' ') : '')), 'l’azione presa sparisce dall’elenco');
await ev(() => cgAttDalPiano('z1')); ok(await ev(() => scheda.cg2.percorsi[0].attivita.length === 3), 'riprendere la stessa azione non crea doppioni');
// compilo at1 con vere digitazioni
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); });
await P.locator('#cg-attpn-at1 label', {hasText:'Consiglio di Gruppo'}).locator('input').check(); await sleep(200);
await P.locator('#cg-attpn-at1 input[aria-label="Referente"]').fill('Anna Rossi'); await sleep(200);
await P.locator('#cg-attpn-at1 [aria-label="Indicatore 1"]').fill('Hanno partecipato tutte le Unità?'); await sleep(200);
await P.locator('#cg-attpn-at1 button', {hasText:'+ Un altro indicatore'}).click(); await sleep(400);
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); });
await P.locator('#cg-attpn-at1 [aria-label="Indicatore 2"]').fill('Il questionario è stato compilato?'); await sleep(300);
{ const a = await AT('at1'); ok(a.chi.join() === 'cdg' && a.ref === 'Anna Rossi' && a.ind.length === 2 && a.ind[1] === 'Il questionario è stato compilato?', 'campi compilati e tenuti nel PP ' + JSON.stringify([a.chi, a.ref, a.ind])); }
await toccato0();
async function toccato0(){ await P.keyboard.press('Shift'); await sleep(3200); }
{ const s = db.t.pee_archivi.find(x => x.id === 'c1').data.scheda.cg2.percorsi[0].attivita.find(a => a.id === 'at1'); ok(s && s.ref === 'Anna Rossi' && s.ind.length === 2 && s.chi[0] === 'cdg', 'salvati nel database'); }
// Porta nel Piano
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); });
await P.locator('#cg-attpn-at1 button', {hasText:'Porta nel Piano…'}).click(); await sleep(500); t = await txt();
ok(/Cosa arriva nel Piano/.test(t) && /Mese:\s*01\/2027/.test(t) && /Unità \(Lupetti e Lupette, Esploratori ed Esploratrici, Rover\)/.test(t) && !/Manca il referente/.test(t) && !/Manca almeno un indicatore/.test(t), 'pannello: anteprima con mese, chi con le Branche, nessun motivo di blocco');
await P.locator('#cg-porta [aria-label="Testo dell’azione nel Piano"]').fill(''); await sleep(200);
await ev(() => cgPortaVai('at1')); await sleep(400);
ok(/Scrivi il testo dell’azione/.test(await ev(() => document.getElementById('cg-porta-msg').innerText)) && GP().data.azioni.length === 3, 'testo vuoto: non parte e il Piano non cambia');
await P.locator('#cg-porta [aria-label="Testo dell’azione nel Piano"]').fill('Caccia al tesoro di Gruppo per tutte le Branche'); await sleep(200);
const rev0 = GP().rev;
await P.locator('#cg-porta button.btn-primary').click();
for(let i = 0; i < 30; i++){ await sleep(400); if(GP().data.azioni.length === 4) break; }
{ const n = GP().data.azioni.find(a => a.testo === 'Caccia al tesoro di Gruppo per tutte le Branche'); ok(!!n && GP().rev > rev0 && n.ob === 'a1' && n.chi.join() === 'cdg,unita' && n.branche.join() === 'L,E,R' && n.ref === 'Anna Rossi' && n.indicatori.length === 2 && n.indicatore === 'Hanno partecipato tutte le Unità?' && n.mese === '2027-01' && n.tipo === undefined && n.stato === 'da_iniziare', 'Piano: nasce UNA azione con Obiettivo, chi + Unità, tre Branche, referente, due indicatori e mese ' + JSON.stringify(n)); }
ok(await ev(() => { const a = scheda.cg2.percorsi[0].attivita.find(x => x.id === 'at1'); return a.pdgAz && scheda.cg2.piano.azioni.some(z => z.id === a.pdgAz); }), 'PP: l’attività ora è collegata all’azione appena nata');
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); }); t = await txt();
ok(/Referente: Anna Rossi/.test(t) && /Hanno partecipato tutte le Unità\?/.test(t) && /Il questionario è stato compilato\?/.test(t), 'PP: dopo la consegna, referente e indicatori si leggono dal Piano');
ok(await ev(() => !document.getElementById('cg-porta')), 'il pannello si chiude');
{ const dup = GP().data.azioni.filter(a => /Caccia al tesoro/.test(a.testo)).length; ok(dup === 1, 'nessun doppione nel Piano'); }
// altra attività: manca tutto
await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); });
await P.locator('#cg-attpn-at2 button', {hasText:'Porta nel Piano…'}).click(); await sleep(400); t = await txt();
ok(/Manca il referente/.test(t) && /Manca almeno un indicatore/.test(t) && await ev(() => document.querySelector('#cg-porta button.btn-primary').disabled), 'attività senza referente e indicatori: il PP la lascia libera, il pannello la blocca');
await ev(() => { const a = scheda.cg2.percorsi[0].attivita.find(x => x.id === 'at2'); a.ref = 'Luca Bianchi'; a.ind = ['Fatta?']; cgPortaApri('at2'); }); await sleep(300);
// Piano non più in bozza
GP().stato = 'deliberato'; GP().rev++;
await ev(() => cgPortaVai('at2')); await sleep(1500);
ok(/già deliberato|già Deliberato/i.test(await ev(() => document.getElementById('cg-porta-msg') ? document.getElementById('cg-porta-msg').innerText : '')) && GP().data.azioni.length === 4, 'Piano non in bozza: rifiuta con un motivo e non scrive');
GP().stato = 'bozza'; GP().rev++;
// conflitto: qualcuno salva il Piano mentre porto
{ const real = GP(); const orig = real.rev; await ev(() => cgPortaApri('at2')); await sleep(300);
  await ev(() => { window.__dopo = 0; }); }
await ev(() => cgPortaVai('at2')); for(let i = 0; i < 30; i++){ await sleep(400); if(GP().data.azioni.length === 5) break; }
ok(GP().data.azioni.length === 5 && GP().data.azioni.some(a => a.ref === 'Luca Bianchi' && (a.chi || []).length === 0 && (a.branche || []).length === 0), 'seconda attività (senza Branche): nasce nel Piano senza «Unità» né Branche');
// il Piano mostra le Branche
await ev(() => pnOpen('g1')); await sleep(1800); await ev(() => pnSez('obi')); await sleep(600);
await ev(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); if(typeof pnObTog === 'function' && !PN.open['a1']) pnObTog('a1'); }); await sleep(400);
{ const tp = await ev(() => document.body.innerText.replace(/\s+/g, ' ')); ok(/Branche coinvolte/.test(tp), 'Piano: l’azione per l’Unità mostra «Branche coinvolte»'); }
const idN = GP().data.azioni.find(a => /Caccia al tesoro/.test(a.testo)).id;
ok(await ev(i => { const e = document.getElementById('pn-az-' + i); return !!e && [...e.querySelectorAll('.pn-chip.on')].some(c => /Lupetti e Lupette/.test(c.innerText)) && [...e.querySelectorAll('.pn-chip.on')].some(c => /Rover/.test(c.innerText)); }, idN), 'Piano: le tre Branche risultano spuntate');
await P.locator('#pn-az-' + idN + ' label.pn-chip', {hasText:'Rover'}).last().click(); await sleep(300);
ok(await ev(i => PN.d.azioni.find(a => a.id === i).branche.join() === 'L,E', idN), 'Piano: tolgo Rover, restano Lupetti ed Esploratori');
await P.locator('#pn-az-' + idN + ' label.pn-chip', {hasText:'Rover'}).last().click(); await sleep(300);
ok(await ev(i => PN.d.azioni.find(a => a.id === i).branche.join() === 'L,E,R', idN), 'Piano: rimetto Rover, l’ordine resta L,E,R');
await fuori('Piano con Branche coinvolte');
// tolgo «Unità»: le Branche spariscono dalla vista
await P.locator('#pn-az-' + idN + ' label.pn-chip', {hasText:'Unità'}).first().click(); await sleep(400);
ok(await ev(i => { const e = document.getElementById('pn-az-' + i); return !!e && !/Branche coinvolte/.test(e.innerText); }, idN), 'Piano: senza «Unità» non si chiedono le Branche');
await P.locator('#pn-az-' + idN + ' label.pn-chip', {hasText:'Unità'}).first().click(); await sleep(400);
ok(await ev(i => PN.d.azioni.find(a => a.id === i).branche.join() === 'L,E,R', idN), 'rimettendo «Unità» le Branche scelte tornano (non si perdono)');
// salvo il Piano da qui (titolare)
await ev(() => { PN.dirty = true; }); await P.keyboard.press('Shift'); await sleep(200);
// il Piano cambia: referente
{ const a = GP().data.azioni.find(x => x.id === idN); a.ref = 'Marco Verdi'; GP().rev++; }
await ev(() => shOpen('c1', 0)); await sleep(3000); await ev(() => cgPianoAgg()); await sleep(1500); await ev(() => shPP('2')); await sleep(500); t = await txt();
ok(await ev(() => scheda.cg2.piano.cambi.some(x => x.t === 'att')) && /collegata a una tua attività è cambiata/.test(t), 'il Piano cambia referente: il PP lo segnala');
ok(await ev(() => scheda.cg2.percorsi[0].attivita.find(a => a.id === 'at1').titolo === 'Caccia al tesoro di Gruppo'), 'il titolo dell’attività nel PP non viene riscritto');
await ev(() => shPP('3')); await sleep(400); await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); });
ok(/Referente: Marco Verdi/.test(await txt()), 'PP: il referente nuovo si legge dal Piano');
// Word
{ const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => exportSchedaDocx('prima'))]);
  const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const w = (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  ok(/Chi \(nel Piano\)/.test(w) && /Referente/.test(w) && /Marco Verdi/.test(w) && /Hanno partecipato tutte le Unità\?/.test(w) , 'Word: attività con chi, referente e indicatori (dal Piano)'); }
// il Piano toglie l'azione
{ const pz = GP(); pz.data.azioni = pz.data.azioni.filter(x => x.id !== idN); pz.rev++; }
await ev(() => cgPianoAgg()); await sleep(1500); await ev(() => shPP('2')); await sleep(400); t = await txt();
ok(/collegata a una tua attività non c’è più/.test(t), 'il Piano toglie l’azione: avviso nel box del Piano');
await ev(() => shPP('3')); await sleep(400); await ev(() => { document.querySelectorAll('#panel-pp details').forEach(d => { d.open = true; }); }); t = await txt();
ok(/non c’è più/.test(t) && /Tienila come attività mia/.test(t) && await ev(() => scheda.cg2.percorsi[0].attivita.find(a => a.id === 'at1').ref === 'Anna Rossi'), 'attività orfana: resta, con i suoi campi, e si può tenere come propria');
await P.locator('button', {hasText:'Tienila come attività mia'}).first().click(); await sleep(400);
ok(await ev(() => scheda.cg2.percorsi[0].attivita.find(a => a.id === 'at1').pdgAz === ''), '«Tienila come attività mia»: il collegamento si scioglie');
// vetrina: chi, referente, indicatori
await ev(() => { scheda.cg2.piano.cond = true; cgVetrinaAgg(); });
{ const v = await ev(() => scheda.cg2.vetrina); const a = v && v.e.attivita.find(x => x.titolo === 'Caccia al tesoro di Gruppo'); ok(a && a.ref === 'Anna Rossi' && a.chi.join() === 'cdg' && a.ind.length === 2 && !('verifica' in a), 'vetrina: porta chi, referente e indicatori, mai la verifica'); }
await ev(() => cgPianoScolla.call(null)); 
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
