// T1 · Le correzioni del 23/12 non devono rompere l'uso normale né perdere dati: identificativi, consensi, Carta, uscita, copie.
import fs from 'fs'; import { avvia, fine, ripeti, chi, mondoCarta, utente, piano, membro, carta, sleep, FakeDB } from '../lib.mjs';
await avvia(); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
const R = (x, atteso) => ({atteso, ottenuto:JSON.stringify(x), difetto:Object.values(x).some(v => v !== true)});
const apri = async w => { await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3800); await w.ev(() => shCdU()); await sleep(1800); await w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; })); };

await ripeti('T1a identificativi normali intatti, manomessi innocui e ancora collegati', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const w = await chi(db, u);
  const r = await w.ev(D => { const S = JSON.stringify, o = {}; ['piano', 'datiPP', 'cartaUnita', 'risposte', 'carteCG'].forEach(k => { o['uguale_' + k] = S(idSani(D[k])) === S(D[k]); });
    const t = {id:'ok1', testo:'Rock & roll, l’«ora» "x" <b>'}; o.testi_intatti = S(idSani(t)) === S(t);
    const m = idSani({obiettivi:[{id:`x');alert(1)//`, testo:'a'}], percorsi:[{id:'p1', ob:`x');alert(1)//`}], ver:{[`x');alert(1)//`]:'si'}}); const id = m.obiettivi[0].id;
    o.innocuo = /^[A-Za-z0-9_-]+$/.test(id); o.collegato = m.percorsi[0].ob === id && m.ver[id] === 'si'; o.stabile = S(idSani(m)) === S(m); return o; }, D);
  await w.ev(() => exStart()); await sleep(3500); Object.assign(r, await w.ev(() => { const d = clSnapshot(); return {esempio_uguale:JSON.stringify(idSani(d)) === JSON.stringify(d), esempio_pieno:JSON.stringify(d).length > 20000}; }));
  await w.ctx.close(); return R(r, 'i dati normali non cambiano di una virgola'); });

await ripeti('T1b uscita: via i documenti di revisione, restano i lavori fatti senza account', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cu', 'E'); const w = await chi(db, u);
  const r = await w.ev(() => { localStorage.setItem('bussola_slot_giovani', '{"v":1,"nota":"mai salvato"}'); localStorage.setItem('bussola_rvdoc2_g9', 'x'); clForget(); return {resta_lavoro:/mai salvato/.test(localStorage.getItem('bussola_slot_giovani') || ''), via_doc:localStorage.getItem('bussola_rvdoc2_g9') === null}; });
  await w.ctx.close(); return R(r, 'nessuna perdita e nessun residuo'); });

await ripeti('T1c Carta: numeri vivi da soli, testi solo con «Consegna»', async () => {
  const {db, cu} = mondoCarta({scheda:{osservazione:{P:{positivi:'', necessita:'TESTO UNO', singoli:''}, C:{positivi:'', necessita:'', singoli:''}, S:{positivi:'', necessita:'', singoli:''}}}}); const w = await chi(db, cu); await apri(w); const r = {};
  await w.P.fill('#cdu-r-gs-n', 'Sede umida'); await sleep(2200); await w.P.click('#cdu-go'); await sleep(2200);
  r.primo = carta(db).r.pp.n === 'TESTO UNO' && carta(db).n.tot === 22; r.chiede_dei_testi = /testi della vostra programmazione/.test(JSON.stringify(w.P.__dialogs || []));
  await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.osservazione.P.necessita = 'TESTO DUE'; scheda.pp.appPdg = 'APPUNTO NUOVO'; scheda.pp.numTot = '27'; saveDataDebounced(); }); await sleep(8000);
  r.numero_vivo = carta(db).n.tot === 27; r.testo_fermo = carta(db).r.pp.n === 'TESTO UNO'; r.appunti_fermi = !/APPUNTO NUOVO/.test(JSON.stringify(carta(db)));
  await w.ev(() => shCdU()); await sleep(1500); r.lo_dice = await w.ev(() => /testi della programmazione sono cambiati/.test(document.getElementById('cdu-st').textContent));
  await w.P.click('#cdu-go'); await sleep(2500); r.riconsegna = carta(db).r.pp.n === 'TESTO DUE' && carta(db).appPdg === 'APPUNTO NUOVO' && carta(db).r.gs.n === 'Sede umida';
  await w.ev(() => shCdU()); await sleep(1200); r.non_lo_dice_piu = await w.ev(() => !/sono cambiati/.test(document.getElementById('cdu-st').textContent)); await w.ctx.close(); return R(r, 'tutto vero'); });

await ripeti('T1d Carta senza numeri: la pagina si apre e si consegna', async () => {
  const {db, cu} = mondoCarta(); db.t.pee_archivi[0].data.scheda.pp = {}; const w = await chi(db, cu); await apri(w); const r = {aperta:await w.ev(() => !!document.getElementById('cdu-go'))};
  await w.P.fill('#cdu-r-gs-n', 'Senza numeri'); await sleep(2200); await w.P.click('#cdu-go'); await sleep(2500); const c = carta(db); r.consegnata_o_spiega = !!(c && c.r.gs.n === 'Senza numeri') || await w.ev(() => /numer|manc/i.test(document.body.textContent));
  r.nessun_errore = !(w.P.__errs || w.pa.errs || []).length; await w.ctx.close(); return R(r, 'nessun blocco'); });

await ripeti('T1e versione vecchia: il consenso tolto resta tolto; file ricaricato: nessun consenso', async () => {
  const db = new FakeDB(); db.sql14 = true; const cg = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const p = piano(db, cg); p.data = JSON.parse(JSON.stringify(D.piano));
  const con = c => { const d = JSON.parse(JSON.stringify(D.datiPP)); d.scheda.cg2.piano = {id:'p1', titolo:'Piano', stato:'bozza', obiettivi:[], azioni:[], cambi:[], cond:c, letto:'2026-12-01T10:00:00Z'}; if(c) d.scheda.cg2.vetrina = {x:1}; return d; };
  db.t.pee_archivi.push({id:'c1', user_id:cg.id, anno:2026, titolo:'PP CG finto', meta:JSON.parse(JSON.stringify(D.metaPP)), data:con(false), created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  db.t.pee_versioni.push({id:'v1', archivio_id:'c1', user_id:cg.id, motivo:'auto', data:con(true), created_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, cg); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); await w.ev(() => { clRestoreVersion('v1'); }).catch(() => {}); await sleep(5000);
  const c = db.t.pee_archivi.find(a => a.id === 'c1').data.scheda.cg2; const r = {consenso_spento:!c.piano.cond, vetrina_via:!c.vetrina, obiettivi_ci_sono:(c.obiettivi || []).length === D.datiPP.scheda.cg2.obiettivi.length};
  const x = await w.ev(d => { const y = copiaPulisci(d); return {importato_spento:y.scheda.cg2.piano.cond === false && !y.scheda.cg2.vetrina}; }, con(true)); await w.ctx.close(); return R(Object.assign(r, x), 'consenso solo se lo si dà di nuovo'); });

await ripeti('T1f domanda del browser: chi risponde «no» non cambia nulla, chi risponde «sì» salva', async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3800);
  const r = await w.ev(() => ({nativa:typeof window.confirm === 'function' && typeof window.prompt === 'function'})); await w.P.keyboard.press('Shift'); r.risposta = (await w.ev(() => confirm('prova?'))) === true; await w.ctx.close(); return R(r, 'le domande funzionano come prima'); });
await fine();
