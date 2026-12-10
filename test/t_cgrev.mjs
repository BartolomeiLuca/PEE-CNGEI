// Revisione del PP del Capo Gruppo (10/12): pagina Invii con i blocchi, modulo senza Capo Gruppo né griglia, copia con la fotografia dei numeri,
// vista del revisore (Word del Capo Gruppo, check-list ufficiale, nomi delle Sezioni, blu), salto dal commento alla Sezione.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), L = db.addUser('luca.bartolomei@cngei.it', 'password123', 'Luca Prova'), EL = db.addUser('elena@x.it', 'password123', 'Elena Verdi'), RO = db.addUser('rocco@x.it', 'password123', 'Rocco Neri');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:{v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}});
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{nome:'Anna Rossi', sezione:'Pesaro', gruppo:'2', mail:{area:'altoadriatico', tutorMail:'luca.bartolomei@cngei.it', cdsMail:'cds@x.it'}},
  cg2:{analisi:{}, scelte:{}, obiettivi:[{id:'oE', ent:'E', nec:'', testo:'Più collaborazione tra le Unità', idr:[{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-05-01'}]},
    {id:'oG', ent:'G', nec:'', testo:'Gruppo più numeroso', idr:[{id:'g1i', testo:'Almeno 30 ragazzi e ragazze', data:'2027-05-01', ag:{id:'tot', op:'ge', v:'30'}}, {id:'g2i', testo:'Sede in regola', data:'2027-05-01'}]}],
    piano:{id:'g1', titolo:'Piano di Gruppo Pesaro 2', stato:'bozza', obiettivi:[], cambi:[]},
    percorsi:[{id:'pe', tipo:'E', ob:'oE', obTesto:'Più collaborazione tra le Unità', attivita:[
      {id:'a1', titolo:'Caccia al tesoro', rivolta:['L','E'], dal:'2026-10-05', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['cogn']},
      {id:'a2', titolo:'Gioco notturno', rivolta:['E','R'], dal:'2026-11-10', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['emo']},
      {id:'a3', titolo:'Festa di primavera', rivolta:['L','E','R'], dal:'2027-01-15', persone:'Anna', lancio:'l', sviluppo:'s', conclusione:'c', rielTipo:['emo']}]},
      {id:'pa', tipo:'A', ob:'oG', obTesto:'Gruppo più numeroso', azioni:[{id:'z1', testo:'Tinteggiare la sede', dal:'2026-10-20', persone:'Genitori e Capi'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
db.t.pee_piani_giri.push({id:'gi1', piano_id:'g1', n:2, stato:'chiuso', ritmo:'standard', fase:'giro1', scadenza:'2026-11-30', creato_da:A.id, created_at:'2026-10-05T10:00:00Z', aperto_il:'2026-10-05T10:00:00Z', chiuso_il:'2026-12-01T10:00:00Z', chiusura_tipo:'ordinaria'});
const mk = (giro, id, u, nome, b, unita, d) => db.t.pee_piani_contributi.push({id, giro_id:giro, piano_id:'g1', autore_id:u.id, autore_nome:nome, autore_branca:b, tipo:'unita', consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data:Object.assign({v:2, unita, b:{}, s:{}, r:{}, edu:[]}, d)});
mk('gi1', 'c-el', EL, 'Elena Verdi', 'E', 'Reparto Aquile', {n:{tot:24, m:12, f:12, ann:[8, 6, 5, 3], staff:5, ruoli:['CU']}});
mk('gi1', 'c-ro', RO, 'Rocco Neri', 'R', 'Compagnia Alfa', {n:{tot:12, m:6, f:6, ann:[4, 4, 3], staff:3, ruoli:['CC']}});
const br = await launch(eng);
const pa = await person(br, db, {ctx:DEV}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => shOpen('c1', 0)); await sleep(3500);

// ── 1. pagina Invii ──
await ev(() => shPP('i')); await sleep(800); for (let k = 0; k < 20 && !(await ev(() => !!document.getElementById('panel-pp')).catch(() => false)); k++) { await sleep(1000); await ev(() => shPP('i')).catch(() => 0); }
let t = await ev(() => document.getElementById('panel-pp').innerText.replace(/\s+/g, ' '));
ok(/Prima consegna · Sezioni 1–3/.test(t) && /Consegna finale · Sezioni 1–5/.test(t), 'Invii: i due blocchi «Prima consegna» e «Consegna finale»');
ok(!/prossimo aggiornamento/.test(t), 'Invii: tolta la nota «arrivano in un prossimo aggiornamento»');
ok(/CC: Commissario di Sezione e ICdF/.test(t) && !/CC: Capo Gruppo/.test(t), 'Invii: in copia Commissario di Sezione e ICdF, non il Capo Gruppo (l’autore)');
ok(await ev(() => !!document.querySelector('#panel-pp button[onclick^="ppGiroForm(1)"]')), 'Invii: c’è «Invia in revisione»');
ok(/si apre quando la prima parte è approvata/.test(t), 'Invii: la consegna finale si apre dopo l’approvazione della prima parte');

// ── 2. modulo ──
await ev(() => ppGiroForm(1)); await sleep(1200);
t = await ev(() => document.getElementById('pp-giro-ov').innerText.replace(/\s+/g, ' '));
ok(!/Capo Gruppo ·/.test(t) && /Commissario di Sezione/.test(t) && /Tutor/.test(t) && /ICdF/.test(t), 'Modulo: Tutor, ICdF e Commissario di Sezione; nessuna riga «Capo Gruppo»');
ok(!/griglia osservativa/i.test(t), 'Modulo: niente «griglia osservativa»');
ok(/Chi è in copia \(il Commissario di Sezione\)/.test(t), 'Modulo: chi è in copia è il Commissario di Sezione');
ok(await ev(() => window._giroForm.nomi === false && !window._giroForm.dest.some(d => d.k === 'cg')), 'Modulo: nomi false, nessun destinatario «cg»');
await ev(() => ppGiroDest(0, 'email', 'luca.bartolomei@cngei.it')); await sleep(900);
await ev(() => { ppGiroDest(0, 'app', true); [0, 1, 2].forEach(i => ppGiroDest(i, 'mail', false)); }); await sleep(300);
await ev(() => ppGiroCongela()); await sleep(3500);
const g0 = db.t.pee_giri[0];
ok(!!g0 && g0.sezioni.join() === '1,2,3' && g0.nomi_inclusi === false, 'Copia nel cloud, Sezioni 1–3, senza griglia');
ok(g0 && g0.meta.fascia === 'CG', 'meta.fascia = CG (colore blu per chi rivede): ' + (g0 && g0.meta.fascia));
const foto = g0 && g0.data.scheda.cg2.foto;
ok(foto && foto.v === 1 && foto.n === 2 && foto.tab.length > 5, 'La copia porta la fotografia dei numeri (2 Unità, ' + (foto && foto.tab.length) + ' righe)');
ok(foto && foto.ag && foto.ag.g1i && foto.ag.g1i.v === 36, 'La fotografia porta il numero dell’Indicatore agganciato (36): ' + JSON.stringify(foto && foto.ag));
ok(foto && !/Elena Verdi|Rocco Neri|Anna Rossi/.test(JSON.stringify(foto)), 'La fotografia non contiene nomi di persone');
ok(await ev(() => !(scheda.cg2.foto)), 'Il progetto vivo non porta la fotografia');
ok(db.t.pee_giri_dest.some(d => d.email === 'luca.bartolomei@cngei.it' && d.ruolo === 'revisore'), 'Condiviso in app con il revisore ammesso');

// ── 3. il revisore ──
const pl = await person(br, db, {ctx:DEV}), PL = pl.page, el = (f, a) => PL.evaluate(f, a);
const perr = [];
await loginAs(PL, base, L); await sleep(1500);
// i numeri del Piano non si possono più leggere dal revisore: si dimostra togliendo le Carte dal database dopo l'invio
const carte = db.t.pee_piani_contributi.splice(0, db.t.pee_piani_contributi.length);
const [pop] = await Promise.all([PL.context().waitForEvent('page', {timeout:15000}), el(id => rvOpen(id), g0.id)]);
pop.on('pageerror', e => perr.push(String(e).slice(0, 200)));
await pop.waitForLoadState('domcontentloaded'); await sleep(6000); for (let k = 0; k < 40; k++) { const r = await pop.evaluate(() => typeof _rd !== 'undefined' && _rd.anchors && _rd.anchors.length > 0 && !!document.querySelector('#rv-doc .rd-art')).catch(() => false); if (r) break; await sleep(1500); }
const pe = (f, a) => pop.evaluate(f, a);
const doc = await pe(() => (document.querySelector('#rv-doc .rd-art') || {}).innerText || '');
ok(/Sezione 1 —/.test(doc) && /Sezione 2 —/.test(doc) && /Sezione 3 —/.test(doc) && !/Sezione 4 —/.test(doc), 'Revisore: il Word è quello del Capo Gruppo, Sezioni 1–3');
ok(/Minima Entità/.test(doc) && !/Osservazione del Gruppo di Pari/.test(doc), 'Revisore: Minime Entità, non Ambiti del Capo Unità');
ok(/Appendice — Il Gruppo in numeri/.test(doc) && /Reparto Aquile: 24/.test(doc), 'Revisore: l’appendice dei numeri c’è, letta dalla copia (senza le Carte nel database)');
ok(/in tutto il Gruppo: almeno 30; al \d{2}\/\d{2}\/\d{4}: 36, raggiunto/.test(doc), 'Revisore: il numero dell’Indicatore agganciato è quello fotografato');
ok(await pe(() => _rd.anchors.length > 10), 'Revisore: le ancore dei commenti ci sono (' + await pe(() => _rd.anchors.length) + ')');
const lab = await pe(() => ({s2: rvSezL(2), s5: rvSezL(5), n: rvChk().reduce((t, g) => t + g.items.length, 0), ck3: RV_CKSEC('e2'), ck4: RV_CKSEC('v1'), ck5: RV_CKSEC('v2'), br: document.getElementById('rv-doc').style.getPropertyValue('--rd-br')}));
ok(lab.s2 === 'Obiettivi e Indicatori di Risultato' && lab.s5 === 'Valutazione Finale' && lab.n === 15, 'Revisore: nomi delle Sezioni e 15 voci di check-list del Capo Gruppo');
ok(lab.ck3 === 3 && lab.ck4 === 4 && lab.ck5 === 5, 'Revisore: le voci «e» stanno nella Sezione 3, v1 nella 4, v2 nella 5');
ok(lab.br === '#2C3E7A', 'Revisore: il colore è il blu del Capo Gruppo (' + lab.br + ')');
const dock = await pe(() => { const d = document.getElementById('rv-dock'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
ok(/Il Percorso di azioni proposto è utile/.test(dock) || /Osservazione e analisi delle Minime Entità/.test(dock) || dock.length > 50, 'Revisore: il pannello è aperto (' + dock.slice(0, 60) + ')');
ok(perr.length === 0, 'Revisore: nessun errore di pagina ' + perr.join(' | '));
// turno nei due sensi: tocca al revisore → può scrivere; tocca a chi ha scritto il progetto → il revisore legge soltanto
{ const nR0 = db.t.pee_giri_rev.length;
  const w0 = await pe(async () => { await rvStLoad(_rd.g.archivio_id); rvRender(); rvDocPaint(); return {wait:rvWaitC(), cls:!!document.querySelector('.rv-wait')}; });
  ok(w0.wait === false && w0.cls === false, 'Turno: quando tocca al revisore il pannello è libero');
  const rv0 = db.t.pee_revisioni.find(x => x.archivio_id === 'c1'); if (rv0) { rv0.fase = 'compilatore'; rv0.revisore_email = 'luca.bartolomei@cngei.it'; }
  const w1 = await pe(async () => { await rvStLoad(_rd.g.archivio_id); rvRender(); rvDocPaint(); try { const a0 = _rd.anchors.find(x => x.sec === 2 && x.kind === 'row'); rvDocOpen(a0.key); } catch (e) {} await new Promise(r => setTimeout(r, 600)); rvDocPaint(); const tx = Array.from(document.querySelectorAll('#rv-dock textarea, .rv-foot textarea, #rv-doc textarea, .rv-ed textarea')); return {wait:rvWaitC(), cls:!!document.querySelector('.rv-wait'), ro:tx.length ? tx.every(x => x.readOnly || x.disabled) : null, n:tx.length}; });
  ok(w1.wait === true && w1.cls === true, 'Turno: quando tocca a chi ha scritto il progetto il pannello del revisore è bloccato: ' + JSON.stringify(w1));
  ok(w1.ro === true && w1.n > 0, 'Turno: i campi di nota del revisore sono in sola lettura (' + w1.n + ' campi)');
  await pe(() => rvPut('nota', 'c:1|minima-entità-educativa|aspetti-positivi', '', 'Nota che non deve partire')); await sleep(800);
  ok(db.t.pee_giri_rev.length === nR0, 'Turno: nessuna nota del revisore viene salvata mentre tocca al compilatore');
  if (rv0) { rv0.fase = 'revisore'; }
  await pe(async () => { await rvStLoad(_rd.g.archivio_id); rvRender(); rvDocPaint(); });
  ok(await pe(() => !rvWaitC() && !document.querySelector('.rv-wait')), 'Turno: restituito il turno, il pannello si sblocca'); }
db.t.pee_piani_contributi.push(...carte);

// ── 4. il compilatore recepisce: dal commento alla Sezione ──
const rev = {id:'r-1', giro_id:g0.id, user_id:L.id, autore_nome:'Luca Prova', autore_ruolo:'revisore', tipo:'nota', chiave:'c:1|minima-entità-educativa|aspetti-positivi', valore:'', testo:'Manca un esempio concreto', recepita:false, updated_at:now, created_at:now};
db.t.pee_giri_rev.push(rev);
await ev(() => { shPP('i'); }); await sleep(500);
await ev(() => rpLoad()); await sleep(1500);
const pts = await ev(() => (window._rp.pts || []).map(p => ({sec:p.sec, txt:p.txt, t:p.testo})));
ok(pts.length === 1 && pts[0].sec === 1 && /Manca un esempio concreto/.test(pts[0].t), 'Compilatore: il commento del revisore è nella lista, Sezione 1');
await ev(() => rpGo(0)); await sleep(2500);
t = await ev(() => document.getElementById('panel-pp').innerText.replace(/\s+/g, ' '));
ok(/Osservazione e Analisi delle Minime Entità/.test(t), 'Compilatore: il salto dal commento apre la Sezione 1 del Capo Gruppo');
// ── 5. secondo giro: il confronto con il giro precedente segna solo ciò che è cambiato ──
await ev(() => { try { const S = window._rvs[CL.ctx.id]; if (S && S.rev) S.rev.fase = 'compilatore'; } catch (e) {} }); await sleep(200);
await ev(() => { const old = 'Una attività insieme per Branca'; document.querySelectorAll('textarea,input').forEach(e => { if (e.value === old) { e.value = 'Due attività insieme per Branca'; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); } }); __cg.cg2().obiettivi[0].idr[0].testo = 'Due attività insieme per Branca'; saveData(true); }); await sleep(800);
await ev(() => ppGiroForm(1)); await sleep(1000);
await ev(() => { ppGiroDest(0, 'app', true); [0, 1, 2].forEach(i => ppGiroDest(i, 'mail', false)); }); await sleep(300);
await ev(() => ppGiroCongela()); await sleep(3500);
const g1 = db.t.pee_giri[1];
ok(!!g1 && g1.n === 2 && g1.data.scheda.cg2.foto && g1.data.scheda.cg2.foto.n === 2, 'Secondo giro nel cloud, con la sua fotografia');
const carte2 = db.t.pee_piani_contributi.splice(0, db.t.pee_piani_contributi.length);
const [pop2] = await Promise.all([PL.context().waitForEvent('page', {timeout:15000}), el(id => rvOpen(id), g1.id)]);
pop2.on('pageerror', e => perr.push(String(e).slice(0, 200)));
await pop2.waitForLoadState('domcontentloaded'); await sleep(8000); for (let k = 0; k < 40; k++) { const r = await pop2.evaluate(() => typeof _rd !== 'undefined' && !!_rd.diff).catch(() => false); if (r) break; await sleep(1500); }
const pf = (f, a) => pop2.evaluate(f, a);
const dif = await pf(() => ({d: Object.entries((_rd.diff || {})).map(([k, v]) => k + '=' + v), has: !!_rd.diff, n: _rd.anchors.length}));
ok(dif.has, 'Revisore: il confronto con il giro precedente è stato calcolato');
ok(dif.d.some(x => /due-attività|indicator|e1|obiettivo|idr/i.test(x) || /^c:2/.test(x)), 'Revisore: la riga cambiata (Indicatore) risulta modificata: ' + dif.d.join(' ; ').slice(0, 300));
ok(dif.d.length >= 1 && dif.d.length <= 4, 'Revisore: solo poche voci risultano cambiate, non tutto il documento (' + dif.d.length + ')');
db.t.pee_piani_contributi.push(...carte2);
ok(perr.length === 0, 'Revisore: nessun errore di pagina nel secondo giro ' + perr.join(' | '));
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
