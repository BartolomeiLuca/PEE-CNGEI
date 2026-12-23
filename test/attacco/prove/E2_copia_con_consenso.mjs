// E2 · Il Capo Gruppo fa leggere il suo percorso nel Piano, poi preme «Duplica» sul progetto (stesso anno, tutto selezionato). Nell'originale toglie il consenso, con calma e aspettando «Salvato».
//      La copia ha ereditato il consenso?  La lettrice lo legge ancora?
import fs from 'fs'; import { avvia, fine, ripeti, chi, utente, piano, membro, sleep, FakeDB } from '../lib.mjs';
await avvia(); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
const legge = async (db, le) => { const w = await chi(db, le); await w.ev(() => pnOpen('p1')); await sleep(2200); await w.ev(() => pnSez('pan')); await sleep(600); const r = await w.ev(() => ({copie:document.querySelectorAll('#pn-percg .pn-percg-a').length, letto:/SEGNO-PERCORSO-CONDIVISO/.test((document.getElementById('pn-percg') || {}).innerHTML || '')})); await w.ctx.close(); return r; };
await ripeti('E2 consenso tolto dopo aver duplicato il progetto', async () => {
  const db = new FakeDB(); db.sql14 = true; const cg = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), le = utente(db, 'carla@x.it', 'Carla Lettrice', 'cds'); const p = piano(db, cg); p.data = JSON.parse(JSON.stringify(D.piano)); membro(db, p, le, 'lettore');
  const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2; c.piano = {id:'p1', titolo:'Piano', stato:'bozza', obiettivi:[], azioni:[], cambi:[], cond:true, letto:'2026-12-01T10:00:00Z'};
  c.percorsi = [{id:'pe', tipo:'E', ob:'xE1', obTesto:'', attivita:[{id:'at1', titolo:'SEGNO-PERCORSO-CONDIVISO', rivolta:['L'], persone:'Nome Finto', lancio:'x', sviluppo:'x', conclusione:'x'}], car:{}}, {id:'pa', tipo:'A', ob:'', obTesto:'', azioni:[]}];
  db.t.pee_archivi.push({id:'c1', user_id:cg.id, anno:2026, titolo:'PP CG finto', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, cg); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.cg2.percorsi[0].attivita[0].ref = 'x'; saveDataDebounced(); }); await sleep(4000);
  await w.ev(async () => { SH.rows = await dbList(); shDup('c1'); }); await sleep(600); await w.P.click('.dup button:has-text("Crea la copia")'); await sleep(2500); await w.ev(() => { try{ shOpen('c1', 0); }catch(e){} }).catch(() => {}); await sleep(4000); const copie = db.t.pee_archivi.filter(a => a.user_id === cg.id).length;
  const prima = await legge(db, le); await w.ev(() => shPP('3')); await sleep(800); await w.P.click('#cg-percpn button:has-text("Smetti di condividere")', {timeout:60000}); await sleep(7000);
  const detto = await w.ev(() => ({msg:(document.getElementById('cg-pn-msg') || {}).textContent, stato:(document.querySelector('#save-ind') || {}).textContent})); const org = db.t.pee_archivi.find(a => a.id === 'c1').data.scheda.cg2; await w.ctx.close(); const dopo = await legge(db, le);
  return {atteso:'tolto il consenso, la lettrice non legge più nessun percorso', ottenuto:`progetti dopo «Duplica»: ${copie}; la lettrice vede ${JSON.stringify(prima)}; l’app dice ${JSON.stringify(detto)}; nell’originale il consenso è ${org.piano.cond}; la lettrice vede ancora ${JSON.stringify(dopo)}`, difetto:copie === 2 && org.piano.cond === false ? dopo.letto : null};
});
await fine();
