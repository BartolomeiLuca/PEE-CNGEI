// 29/11: invio manuale del PP — copie scaricabili una per una e registro manuale nello storico
import fs from 'fs';
const JSZip = (await import('/home/claude/work/libs/node_modules/jszip/lib/index.js')).default;
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';

import { devices } from 'playwright';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const engine = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {}); delete DEV.defaultBrowserType; if(engine === 'firefox') delete DEV.isMobile;

process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), L = db.addUser('luca.bartolomei@cngei.it', 'password123', 'Luca Prova');
const br = await launch(engine);
const pa = await person(br, db, {ctx:_prof ? DEV : {viewport:{width:1280, height:900}}}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const LONG = ' Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.'.repeat(5);
const att = (t, aid, d) => ({testo:t, link:'', lancio:'L ' + t + LONG, sviluppo:'S' + LONG, conclusione:'C' + LONG, vBene:'', vMigl:'', vAgg:'', aid, ax:d ? {data:d} : undefined});
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'Programmazione Annuale 2026-27 · Kontiki', meta:{mode:'giovani', fascia:'E', tipo:'PP'}, data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Kontiki', obs:{}, pris:{P1:true, C1:true, S1:true},
  scheda:{tipoProgetto:'PP', sez3Pri:1, annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'1'}, veste:{ruolo:'cu', branca:'E'},
    priorita:[{ambito:'P', necessita:'n', percorso:'P1', obiettivi:[0], idr:[0], tDal:'2026-10', tAl:'2027-01'}, {ambito:'C', necessita:'n', percorso:'C1', obiettivi:[0], idr:[0], tDal:'2026-11', tAl:'2027-02'}, {ambito:'S', necessita:'n', percorso:'S1', obiettivi:[0], idr:[0]}],
    percorsiExtra:[{prioritaIdx:0, percorsoId:'P1', ambito:'P', attivita:[Object.assign(att('Gioco A', 'a1', '2026-11-08'),{vBene:'ok bene P',vMigl:'m'}), att('Gioco B', 'a2', '')]}, {prioritaIdx:1, percorsoId:'C1', ambito:'C', attivita:[att('Gioco C', 'a3', '')]}, {prioritaIdx:2, percorsoId:'S1', ambito:'S', attivita:[att('Veglia', 'a4', '')]}],
    uscite:{u1:{id:'u1', cr:1, testo:'Uscita', modello:'giorno', ax:{data:'2026-11-08', durata:'giorno', pres:{ad:[]}, luogo:{}}, prog:{m1:{k:'att', tipo:'att', pid:'P1', aid:'a1', g:1, f:['lsc','mat']}}, hid:{}, own:{}}}}}, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});

await loginAs(P, base, A); await sleep(1200); await ev(() => shOpen('c1', 0)); await sleep(3500);
// invio solo a mano: nessun destinatario
await ev(() => ppGiroForm(1)); await sleep(800);
await ev(() => { [0, 1, 2, 3].forEach(i => { ppGiroDest(i, 'app', false); ppGiroDest(i, 'mail', false); }); });
await ev(() => ppGiroCongela()); await sleep(2500);
const g1 = await ev(() => { const g = ppGiriList()[0]; return g ? {id:g.id, n:g.n, hist:!!g.hist} : null; });
ok(g1 && !g1.hist && db.t.pee_giri.length === 1, 'l’invio a mano congela una copia vera (pee_giri: ' + db.t.pee_giri.length + ')');
// il progetto cambia dopo l'invio
await ev(() => { scheda.pp.nome = 'Anna Rossi MODIFICATO DOPO'; saveData(true); }); await sleep(400);
await ev(() => { ppGRiscAdd(ppGiriList()[0].id); const g = ppGiriList()[0], rid = Object.keys(ppGiri()[g.id].risc)[0]; ppGRiscSet(g.id, rid, 'da', 'Tutor Marco'); ppGRiscSet(g.id, rid, 'esito', 'da_integrare'); ppGRiscSet(g.id, rid, 'note', 'Riscontro scritto a mano XYZ'); ppIter().apprB1 = {chi:'Tutor Marco', date:'2026-11-12'}; saveData(true); });
await sleep(400);
const card = await ev(() => ppBloccoHTML(1));
ok(/Apri la copia/.test(card) && /Scarica il Word di questa copia/.test(card) && card.includes("ppGiroApri('" + g1.id + "', true)"), 'la scheda del giro ha «Apri la copia» e «Scarica il Word di questa copia»');
const blk = card;
ok(/Word di oggi \(Sezioni 1–3\)/.test(blk) && !/Scarica il Word \(Sezioni/.test(blk), 'il pulsante generico si chiama «Word di oggi»');
const nBtn = (card.match(/Apri la copia/g) || []).length;
const hist = await ev(() => { ppGiri().hx = {id:'hx', n:9, at:'2026-10-01', sez:[1, 2, 3], blk:1, hist:true, dest:[]}; return ppBloccoHTML(1); });
ok((hist.match(/Apri la copia/g) || []).length === nBtn && /segnato a mano/.test(hist), 'un giro storico (senza copia) non offre un pulsante che non può funzionare');
await ev(() => { delete ppGiri().hx; });
// la copia congelata resta quella di allora
const fr = db.t.pee_giri[0]; ok(fr && !/MODIFICATO DOPO/.test(JSON.stringify(fr.data)) , 'la copia congelata non contiene le modifiche successive');
// storico rapido: il Word contiene il registro manuale
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:120000}), ev(() => rvBackupMine(false))]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())), names = Object.keys(z.files);
const wn = names.find(n => /Storico della revisione\.docx$/.test(n)); ok(!!wn, 'lo zip rapido contiene il Word dello storico');
const dz = await JSZip.loadAsync(await z.file(wn).async('nodebuffer')); const xml = await dz.file('word/document.xml').async('string'); const txt = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Registro degli invii/.test(txt) && /Invio 1/.test(txt) && /copia congelata/.test(txt) && /nessuno: registrato senza condividere/.test(txt), 'il Word dello storico contiene l’invio registrato a mano: ' + (txt.match(/Registro degli invii.{0,160}/) || [''])[0]);
ok(/Riscontro scritto a mano XYZ/.test(txt) && /Tutor Marco/.test(txt) && /Da integrare/.test(txt), 'e il riscontro scritto a mano, con chi e l’esito');
ok(/Prima parte approvata da Tutor Marco il 12\/11\/2026/.test(txt), 'e l’approvazione registrata a mano');
const js = JSON.parse(await z.file(names.find(n => /storico_completo\.json$/.test(n))).async('string')); console.log('JSDBG', JSON.stringify({m: !!js.manuale, g: js.manuale && js.manuale.giri.map(x => x.n + ':' + x.hist), c: js.copie.length}));
ok(js.manuale && js.manuale.giri.some(g => !g.hist) && js.copie.length === 1, 'il file dati contiene anche il registro manuale');
// Word di UNA copia: parte e non è il progetto di oggi
const [dw] = await Promise.all([P.waitForEvent('download', {timeout:150000}), ev(g => ppGiroApri(g, true), g1.id)]);
const wz = await JSZip.loadAsync(fs.readFileSync(await dw.path())); const wx = (await wz.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ');
ok(/Anna Rossi/.test(wx) && !/MODIFICATO DOPO/.test(wx), 'il Word di questa copia è quello di allora, non quello di oggi (' + wx.length + ' caratteri)');
await br.close(); summary(); process.exit(0);
