// Sezione 1 del PP del Capo Gruppo: domande guida per riga (dalla Scheda) e «porta dalle Carte di Unità».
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
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), EL = db.addUser('elena@x.it', 'password123', 'Elena Verdi'), RO = db.addUser('rocco@x.it', 'password123', 'Rocco Neri');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
const pianoRec = {id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:{v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}};
db.t.pee_piani.push(pianoRec);
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'2'}, veste:{ruolo:'cg', branca:''}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:DEV}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1200);
await ev(() => shOpen('c1', 0)); await sleep(3500);
await ev(() => shPP('1')); await sleep(500);
const panel = () => ev(() => document.getElementById('panel-pp').innerText.replace(/\s+/g, ' '));
const fuori = async n => { const r = await ev(() => { const W = window.innerWidth; return {sw:document.documentElement.scrollWidth, W, over:[...document.querySelectorAll('#panel-pp details, #panel-pp button, #panel-pp textarea')].filter(e => e.getBoundingClientRect().right > W + 1).length}; }); ok(r.sw <= r.W + 1 && r.over === 0, n + ': niente fuori schermo (' + r.sw + '/' + r.W + ', ' + r.over + ')'); };

// ── 1. Domande guida ──
const dom = await ev(() => ({ det:[...document.querySelectorAll('#panel-pp details')].filter(d => /Domande guida/.test(d.querySelector('summary').textContent)).length,
  ent:[...document.querySelectorAll('#panel-pp details')].filter(d => !/Domande guida|Carte di Unità/.test(d.querySelector('summary').textContent)).map(d => d.querySelector('summary').textContent.trim()),
  li:document.querySelectorAll('#panel-pp details li').length }));
ok(dom.det === 20, 'domande guida su 20 righe (' + dom.det + ')');
ok(dom.ent.length === 3 && /Aspetti positivi e necessità educative/.test(dom.ent[0]) && /Eventi e attività associative/.test(dom.ent[1]) && /Competenze tecniche/.test(dom.ent[2]), 'tre blocchi a livello di Minima Entità: ' + dom.ent.join(' | '));
ok(dom.li === 100, '100 domande in tutto, come nella Scheda (' + dom.li + ')');
const T0 = await ev(() => document.getElementById('panel-pp').textContent.replace(/\s+/g, ' '));
ok(/Quanti sono i lupi e gli esplo che passano alla fine dell'anno\?/.test(T0), 'domanda verbatim (passaggi di branca)');
ok(/Il numero dei ragazzi rispetta gli intervalli del Regolamento\? \[Branco 10-36 · Reparto 10-36 in 2-6 pattuglie · Compagnia 6-18\]/.test(T0) && !/32 Branco/.test(T0), 'domanda sui numeri allineata al Regolamento (crescita equilibrata)');
ok(!(await ev(() => !!document.querySelector('#panel-pp textarea[aria-label="Aspetti positivi emersi: Sviluppo Personale"]') && /Sviluppo Personale\s*Domande guida/.test(document.getElementById('panel-pp').innerText.replace(/\n/g, ' ')))), 'nessuna domanda guida sulle righe Personale/Comunitario/Spirituale (la Scheda non le ha)');
ok(await ev(() => document.querySelectorAll('#panel-pp textarea').length === 23 * 2 + 5), 'campi di scrittura invariati (23 righe x2 + 5 spiegazioni)');
await fuori('domande guida');

// ── 2. Senza Piano collegato ──
ok(/Collega il Piano di Gruppo \(Sezione 2\)/.test(T0), 'senza Piano collegato: invito a collegarlo');
ok(await ev(() => document.querySelectorAll('#panel-pp details').length) === 23, 'senza Piano: nessun blocco «Carte di Unità»');

// ── 3. Piano collegato, Ascolto aperto, Anna non ha ancora consegnato le sue carte ──
await ev(() => { scheda.cg2.piano = {id:'g1', titolo:'Piano di Gruppo Pesaro 2', stato:'bozza', obiettivi:[], cambi:[]}; shPP('1'); }); await sleep(700);
let T = await panel();
ok(/Il Piano di Gruppo non ha ancora un Ascolto/.test(T), 'Piano senza Ascolto: messaggio');
db.t.pee_piani_giri.push({id:'gi1', piano_id:'g1', n:1, stato:'aperto', ritmo:'standard', fase:'giro1', scadenza:null, creato_da:A.id, created_at:now, chiuso_il:null, chiusura_tipo:null});
const carta = (id, u, nome, b, s, n, edu) => ({id, giro_id:'gi1', piano_id:'g1', autore_id:u.id, autore_nome:nome, tipo:'unita', consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data:{v:1, unita:nome === 'Elena Verdi' ? 'Reparto Aquile' : 'Compagnia Alfa', b, s:s || {}, n:n || {}, edu:edu || []}});
db.t.pee_piani_contributi.push(carta('cu-el', EL, 'Elena Verdi', {b1:'Siamo cresciuti', b2:'Il passaggio in Clan preoccupa', b2a:'Tecniche di campo', b3:'Servono formatori', b4:'Poche famiglie presenti', b5:'La sede è umida', b6:'Perdiamo ragazzi a 14 anni', b7r:'Un aiuto con la sede'}, {b3:'r', b4:'g'}, {tot:24, staff:5},
  [{amb:'Personale', pri:'P1 Autonomia', nec:'Fiducia in sé', ob:['Obiettivo uno', 'Obiettivo due']}, {amb:'Comunitario', pri:'C2 Squadriglia', nec:'', ob:[]}]));
db.t.pee_piani_contributi.push(carta('cu-ro', RO, 'Rocco Neri', {b3:'Staff giovane'}, {}, {}, []));
await ev(() => cgCduCarica(true)); await sleep(1200);
T = await panel();
ok(/Le Carte delle Unità si leggono dopo aver consegnato le tue carte/.test(T), 'Ascolto aperto, carte di Anna non consegnate: le Carte di Unità restano chiuse (regola del Piano)');
ok(await ev(() => document.querySelectorAll('#panel-pp details').length) === 23, 'nessun testo delle Unità è visibile');

// ── 4. Anna consegna le sue carte: le Carte di Unità si aprono ──
db.t.pee_piani_contributi.push({id:'ca-anna', giro_id:'gi1', piano_id:'g1', autore_id:A.id, autore_nome:'Anna Rossi', tipo:'carte', consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data:{v:1, a:{}}});
await ev(() => cgCduCarica(true)); await sleep(1200);
T = await panel();
ok(/2 Carte consegnate nell’Ascolto \d{4}-\d{2} \(aperto\)/.test(T), 'ora si leggono 2 Carte: ' + (T.match(/\d Carte? consegnat[ae][^.]*\)/) || [''])[0]);
const n = r => ev(r0 => (document.getElementById('cg-cdu-' + r0).querySelectorAll('div[style*="border-left"]').length), r);
ok(await n('pb') === 1 && await n('pee') === 1 && await n('gr') === 2 && await n('fp') === 2 && await n('gg') === 1 && await n('ge') === 1 && await n('gm') === 1 && await n('gs') === 1 && await n('sg') === 1 && await n('ti') === 1 && await n('sc') === 1, 'blocchi sotto le righe giuste (pb, pee, gr, fp, gg, ge, gm, gs, sg, ti, sc)');
ok(await n('pp') === 1 && await n('pc') === 1 && await n('ps') === 0, 'priorità dalla programmazione sotto Personale e Comunitario, nessuna sotto Spirituale');
ok(await n('ce') === 1 && await n('td') === 0 && await n('se') === 0, 'Carte nel formato precedente: «Contesto Educativo» riceve solo i numeri, le righe senza abbinamento niente');
const gr = await ev(() => document.getElementById('cg-cdu-gr').textContent.replace(/\s+/g, ' '));
ok(/«Reparto Aquile» · Formato precedente · Staff e formazione · ci serve una mano/.test(gr) && /Servono formatori/.test(gr) && /«Compagnia Alfa»/.test(gr) && /Staff giovane/.test(gr), 'riga Risorse Adulte: nome dell’Unità, blocco, segnale a parole e testo');
const sc = await ev(() => document.getElementById('cg-cdu-sc').textContent.replace(/\s+/g, ' '));
ok(/24 tra ragazzi e ragazze, 5 di staff\. Siamo cresciuti/.test(sc), 'riga Crescita equilibrata: numeri + testo (' + sc.slice(0, 120) + ')');
const pp = await ev(() => document.getElementById('cg-cdu-pp').textContent.replace(/\s+/g, ' '));
ok(/P1 Autonomia — Fiducia in sé — Obiettivi: Obiettivo uno; Obiettivo due/.test(pp), 'priorità dalla programmazione con necessità e obiettivi');
ok(!/Poche famiglie/.test(await ev(() => document.getElementById('cg-cdu-gr').textContent)), 'nessun blocco finisce nella riga sbagliata');
await fuori('Carte di Unità');

// ── 5. Porta: aggiunge, non sovrascrive, non duplica ──
const val = (r, f) => ev(([r0, f0]) => document.getElementById('cg-an-' + r0 + '-' + f0).value, [r, f]);
const dat = (r, f) => ev(([r0, f0]) => (scheda.cg2.analisi[r0] || {})[f0] || '', [r, f]);
await ev(() => { const t = document.getElementById('cg-an-gr-nec'); t.value = 'Appunto mio'; t.dispatchEvent(new Event('input', {bubbles:true})); });
await ev(() => document.querySelector('#cg-cdu-gr details:not([data-cg-num])').open = true);
const bt = (r, i, f) => P.locator('#cg-cdu-' + r + ' div[style*="border-left"]').nth(i).locator('button', {hasText: f === 'pos' ? 'aspetti positivi' : 'necessità'});
await bt('gr', 1, 'nec').click(); await sleep(300);
ok(await val('gr', 'nec') === 'Appunto mio\n«Reparto Aquile»: Servono formatori', 'Porta tra le necessità: aggiunge sotto al testo che c’è già (' + JSON.stringify(await val('gr', 'nec')) + ')');
ok(await dat('gr', 'nec') === await val('gr', 'nec'), 'il testo portato è nei dati');
await bt('gr', 1, 'nec').click(); await sleep(300);
ok(await val('gr', 'nec') === 'Appunto mio\n«Reparto Aquile»: Servono formatori', 'secondo clic: nessun duplicato');
await bt('gr', 0, 'pos').click(); await sleep(300);
ok(await val('gr', 'pos') === '«Compagnia Alfa»: Staff giovane' && (await val('gr', 'nec')).startsWith('Appunto mio'), 'Porta tra gli aspetti positivi: riga vuota → solo la riga portata; l’altro campo resta com’è');
await bt('gr', 0, 'nec').click(); await sleep(300);
ok((await val('gr', 'nec')).split('\n').length === 3, 'più Unità nello stesso campo: una riga ciascuna');
ok(await ev(() => document.getElementById('cg-bd-G').textContent.trim()) !== 'Da iniziare', 'lo stato della Minima Entità si aggiorna');
await ev(() => document.querySelector('#cg-cdu-gr details:not([data-cg-num])').open = true);
await fuori('dopo il porta');
// il salvataggio nel cloud
await ev(() => { try{ saveDataDebounced(); }catch(e){} }); await sleep(3500);
const arch = db.t.pee_archivi.find(x => x.id === 'c1');
ok(arch && /Servono formatori/.test(JSON.stringify(arch.data)), 'salvato nel progetto');
// il testo delle Carte non si tocca
ok(db.t.pee_piani_contributi.find(c => c.id === 'cu-el').data.b.b3 === 'Servono formatori', 'la Carta dell’Unità resta com’è');

// ── 6. Ascolto chiuso: si leggono anche senza consegna ──
db.t.pee_piani_contributi = db.t.pee_piani_contributi.filter(c => c.id !== 'ca-anna');
await ev(() => cgCduCarica(true)); await sleep(1000);
ok(/Le Carte delle Unità si leggono dopo aver consegnato/.test(await panel()), 'senza la mia consegna, con Ascolto aperto: chiuso');
db.t.pee_piani_giri.find(g => g.id === 'gi1').stato = 'chiuso';
await ev(() => cgCduCarica(true)); await sleep(1000);
ok(/2 Carte consegnate nell’Ascolto \d{4}-\d{2} \(chiuso\)/.test(await panel()), 'Ascolto chiuso: le Carte si leggono');
ok(await n('gr') === 2, 'e i blocchi tornano sotto le righe');

// ── 7. Database non aggiornato / altra pagina ──
db.sqlGiri = false; await ev(() => { PIANI.giriOk = undefined; });
await ev(() => cgCduCarica(true)); await sleep(800);
ok(/dopo l’aggiornamento del database/.test(await panel()) || /Manca ancora un aggiornamento/.test(await panel()), 'database senza giri: messaggio chiaro, nessun errore');
db.sqlGiri = true; await ev(() => { PIANI.giriOk = undefined; });
await ev(() => shPP('2')); await sleep(400); await ev(() => shPP('1')); await sleep(600);
ok(await n('gr') === 2, 'tornando alla Sezione 1 le Carte restano lì (già lette)');

// ── 8. Carte nel formato 2: stesse righe del PP, colore e sigla della Branca, formazione, obiettivi comuni ──
db.t.pee_piani_contributi = db.t.pee_piani_contributi.filter(c => c.tipo !== 'unita');
db.t.pee_piani_giri.find(g => g.id === 'gi1').stato = 'chiuso';
const c2 = (id, u, nome, brn, d) => ({id, giro_id:'gi1', piano_id:'g1', autore_id:u.id, autore_nome:nome, autore_branca:brn, autore_etichetta:'Capo Unità', tipo:'unita', consegnato:true, consegnato_il:now, created_at:now, updated_at:now, data:Object.assign({v:2, b:{}, s:{}, r:{}}, d)});
db.t.pee_piani_contributi.push(c2('n-el', EL, 'Elena Verdi', 'E', {unita:'Reparto Aquile', s:{gr:'r', fi:'g', cp:'v'}, n:{tot:24, m:12, f:12, ann:[7,6,6,5], staff:5},
  r:{gr:{p:'Staff affiatato', n:'Serve formare due persone'}, cp:{p:'', n:'Un caso BES: bisogno di un’educatrice di supporto'}, pp:{p:'Collaborano bene', n:'Ascoltarsi di più', src:'pee'}},
  form:{tot:5, dic:5, c:{for_in:4, for_m:2, for_a:1, for_g:0}},
  appPdg:'Dal Progetto di Sezione: lavorare sull’inclusione',
  edu:[{amb:'Personale', id:'P1', pri:'P1 - Autonomia', nec:'', ob:['Ob A', 'Ob B']}, {amb:'Comunitario', id:'C2', pri:'C2 - Squadriglia', nec:'', ob:[]}]}));
db.t.pee_piani_contributi.push(c2('n-ro', RO, 'Rocco Neri', 'R', {unita:'Compagnia Alfa', s:{gr:'v'}, n:{tot:12, m:6, f:6, ann:[4,4,4], staff:3}, r:{gr:{p:'Pochi ma validi', n:''}},
  form:{tot:3, dic:2, c:{for_in:2, for_m:0, for_a:0, for_g:0}}, edu:[{amb:'Personale', id:'P1', pri:'P1 - Autonomia', nec:'', ob:['Ob A']}]}));
await ev(() => cgCduCarica(true)); await sleep(1200);
const rows = await ev(() => [...document.querySelectorAll('[id^="cg-cdu-"]')].map(e => e.id.slice(7)).filter(k => k !== 'top'));
const rk = await ev(() => window.CDU_RIGHE.map(x => x.k));
ok(rows.length === 23 && rk.length === 22 && rows.filter(k => !rk.includes(k)).join() === 'td' && rk.every(k => rows.includes(k)), 'aderenza 1:1: le 22 righe della Carta sono le righe del PP (tutte tranne «Interazioni con la Dirigenza di Sezione e il CoSez»)');
const g8 = await ev(() => document.getElementById('cg-cdu-gr').textContent.replace(/\s+/g, ' '));
ok(/E · Reparto/.test(g8) && /R · Compagnia/.test(g8) && g8.indexOf('E · Reparto') < g8.indexOf('R · Compagnia'), 'riga Risorse Adulte: ogni Unità con colore e sigla della Branca, nell’ordine L, E, R (' + g8.slice(0, 160) + ')');
ok(/Cosa funziona · Staff affiatato/.test(g8) && /Cosa serve · Serve formare due persone/.test(g8) && /■ ci serve una mano/.test(g8) && /● tutto a posto/.test(g8), 'testo e semaforo (segno + parola) di ciascuna Unità');
ok(/● 1 tutto a posto · ■ 1 ci serve una mano/.test(g8), 'riepilogo per riga sul titolo: ' + (g8.match(/Dalle Carte di Unità \(\d\)[^«]*/) || [''])[0].slice(0, 90));
await ev(() => { document.querySelectorAll('#cg-cdu-gr details, #cg-cdu-pp details, #cg-cdu-cp details').forEach(d => { d.open = true; }); });
await ev(() => { const t = document.getElementById('cg-an-gr-nec'); t.value = ''; t.dispatchEvent(new Event('input', {bubbles:true})); const q = document.getElementById('cg-an-gr-pos'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles:true})); });
await P.locator('#cg-cdu-gr div[style*="border-left"] button', {hasText:'necessità'}).first().click(); await sleep(250);
await P.locator('#cg-cdu-gr div[style*="border-left"] button', {hasText:'aspetti positivi'}).first().click(); await sleep(250);
ok(await val('gr', 'nec') === '«Reparto Aquile»: Serve formare due persone' && await val('gr', 'pos') === '«Reparto Aquile»: Staff affiatato', 'Porta: «Cosa serve» va nelle necessità, «Cosa funziona» negli aspetti positivi, stessa riga');
const cp8 = await ev(() => document.getElementById('cg-cdu-cp').textContent.replace(/\s+/g, ' '));
ok(/Un caso BES/.test(cp8) && /non si portano/.test(cp8) && await ev(() => document.querySelectorAll('#cg-cdu-cp button').length) === 0, 'Casi particolari: si leggono, ma nessun pulsante «Porta» e avviso');
const pp8 = await ev(() => document.getElementById('cg-cdu-pp').textContent.replace(/\s+/g, ' '));
ok(/Dalla programmazione/.test(pp8) && /Collaborano bene/.test(pp8) && /Ascoltarsi di più/.test(pp8), 'Sviluppo Personale: la tabella delle osservazioni della programmazione, con «Dalla programmazione»');
const ce8 = await ev(() => document.getElementById('cg-cdu-ce').textContent.replace(/\s+/g, ' '));
ok(/24 tra ragazzi e ragazze \(12 maschi, 12 femmine\)/.test(ce8), 'Contesto Educativo: i numeri dell’Unità');
const fi8 = await ev(() => document.getElementById('cg-cdu-fi').textContent.replace(/\s+/g, ' '));
ok(/Formazione degli staff/.test(fi8) && /4 su 5/.test(fi8) && /Tutto il Gruppo/.test(fi8) && /6 su 8/.test(fi8) && /2 su 3 hanno indicato la formazione: dato incompleto/.test(fi8) && !/Anna|Marco/.test(fi8), 'Formazione istituzionale: barre per Unità e per il Gruppo, dato incompleto dichiarato, nessun nome (' + fi8.slice(0, 200) + ')');
const pe8 = await ev(() => document.getElementById('cg-cdu-pee').textContent.replace(/\s+/g, ' '));
ok(/Obiettivi educativi comuni/.test(pe8) && /P1 - Autonomia · in comune \(2 Unità su 2\)/.test(pe8) && /Ob A · in comune/.test(pe8) && !/C2 - Squadriglia · in comune/.test(pe8) && /Ob B/.test(pe8), 'Programmazione Educativa: percorsi e obiettivi in comune incrociati (' + pe8.slice(0, 220) + ')');
ok(/Appunti dal Piano di Gruppo e dal Progetto di Sezione/.test(pe8) && /lavorare sull’inclusione/.test(pe8) && /Reparto Aquile/.test(pe8), 'Gli Appunti dal Piano di Gruppo e dal Progetto di Sezione dell’Unità arrivano alla riga PEE del Capo Gruppo');
await P.locator('#cg-cdu-pee button', {hasText:'Porta tra le necessità'}).first().click(); await sleep(250);
ok(/Obiettivo educativo comune: P1 - Autonomia \(Reparto Aquile, Compagnia Alfa\)/.test(await val('pee', 'nec')), 'Porta l’obiettivo comune tra le necessità');
const pbx = await ev(() => document.getElementById('cg-cdu-pb').innerText.replace(/\s+/g, ' '));
ok(/Chi passa alla Branca successiva/.test(pbx) && /dal Reparto alla Compagnia: 5/.test(pbx) && !/dal Branco al Reparto/.test(pbx) && /Reparto Aquile: 5 passano in Compagnia/.test(pbx), 'Passaggi di Branca: chi è all’ultimo anno del Reparto passa in Compagnia (' + pbx.slice(0, 140) + ')');
const cpx = await ev(() => document.getElementById('cg-cdu-pee').innerText.replace(/\s+/g, ' ')), cpy = await ev(() => document.getElementById('cg-cdu-cp').innerText.replace(/\s+/g, ' '));
ok(/Rover che potrebbero fare Servizio in Unità \(RIS\)/.test(cpx) && /4 rover al terzo anno in Compagnia Alfa/.test(cpx) && /non è obbligatorio/.test(cpx) && /da due a tre mesi/.test(cpx) && /entro aprile/.test(cpx), 'Programmazione Educativa: RIS = rover del terzo anno, 2-3 mesi, entro aprile (' + cpx.slice(0, 160) + ')');
ok(!/Servizio in Unità/.test(cpy), 'Il RIS non sta più sotto i Casi particolari');
const gq = await ev(() => { const g = r => { const t = document.getElementById('cg-an-' + r + '-pos'), c = t && t.closest('div[style*="border-top"]'); return c ? c.textContent : ''; }; return {pee:g('pee'), cp:g('cp')}; });
ok(/Quanti sono i rover che possono fare Servizio in Unità \(RIS\)/.test(gq.pee) && !/Servizio in Unità/.test(gq.cp), 'Le domande guida del PP sul RIS stanno sotto la Programmazione Educativa, uniformi alla Carta di Unità (' + gq.pee.length + ' / ' + gq.cp.length + ')');
await fuori('formato 2');
ok(errs.length === 0, 'nessun errore di pagina' + (errs.length ? ': ' + errs.join(' | ') : ''));
await br.close(); process.exit(summary() ? 1 : 0);
