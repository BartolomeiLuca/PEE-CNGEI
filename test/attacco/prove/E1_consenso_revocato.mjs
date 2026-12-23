// E1 · PP del Capo Gruppo: tolgo il consenso («Smetti di condividere»). Leggo con calma la domanda di conferma (12 secondi), premo OK, l'app dice che il percorso non è più leggibile, chiudo la pagina.
//      DOPO=1 → dopo la conferma faccio un'altra modifica qualsiasi: basta a recuperare?
//      Chi legge il Piano lo vede ancora?   PAUSA=0 → stessa prova confermando subito (controprova)
import fs from 'fs'; import { avvia, fine, ripeti, chi, utente, piano, membro, sleep, FakeDB } from '../lib.mjs';
const PAUSA = +(process.env.PAUSA ?? 12000); await avvia(); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
export function mondoPP(){ const db = new FakeDB(); db.sql14 = true; const cg = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), le = utente(db, 'carla@x.it', 'Carla Lettrice', 'cds'); const p = piano(db, cg); p.data = JSON.parse(JSON.stringify(D.piano)); membro(db, p, le, 'lettore');
  const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2; c.piano = {id:'p1', titolo:'Piano', stato:'bozza', obiettivi:[], azioni:[], cambi:[], cond:true, letto:'2026-12-01T10:00:00Z'};
  c.percorsi = [{id:'pe', tipo:'E', ob:'xE1', obTesto:'', attivita:[{id:'at1', titolo:'SEGNO-PERCORSO-CONDIVISO', rivolta:['L'], persone:'Nome Finto', lancio:'x', sviluppo:'x', conclusione:'x'}], car:{}}, {id:'pa', tipo:'A', ob:'', obTesto:'', azioni:[]}];
  db.t.pee_archivi.push({id:'c1', user_id:cg.id, anno:2026, titolo:'PP CG finto', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'}); return {db, cg, le, p}; }
const legge = async (db, le) => { const w = await chi(db, le); await w.ev(() => pnOpen('p1')); await sleep(2200); await w.ev(() => pnSez('pan')); await sleep(600); const r = await w.ev(() => /SEGNO-PERCORSO-CONDIVISO/.test((document.getElementById('pn-percg') || {}).innerHTML || '')); await w.ctx.close(); return r; };
await ripeti('E1 consenso tolto leggendo la conferma per ' + PAUSA / 1000 + ' s', async () => {
  const {db, cg, le} = mondoPP(); const w = await chi(db, cg); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000);
  await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.cg2.percorsi[0].attivita[0].ref = 'x'; saveDataDebounced(); }); await sleep(4000);
  const prima = await legge(db, le); await w.ev(() => shPP('3')); await sleep(800);
  w.P.removeAllListeners('dialog'); let dom = ''; w.P.on('dialog', async d => { dom = d.message(); await sleep(PAUSA); await d.accept(); });
  await w.P.click('#cg-percpn button:has-text("Smetti di condividere")', {timeout:60000}); await sleep(7000);
  if(process.env.DOPO){ await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.cg2.percorsi[0].attivita[0].ref = 'altra modifica'; saveDataDebounced(); }); await sleep(6000); }
  const detto = await w.ev(() => ({msg:(document.getElementById('cg-pn-msg') || {}).textContent, stato:(document.querySelector('#save-ind') || {}).textContent, cl:CL.status, pend:CL.pending}));
  await w.ctx.close(); const dopo = await legge(db, le);
  return {atteso:'dopo «Smetti di condividere» la lettrice non vede più il percorso', ottenuto:`prima lo leggeva: ${prima}; l’app dice ${JSON.stringify(detto)}; dopo lo legge ancora: ${dopo}`, difetto:prima ? dopo : null};
});
await fine();
