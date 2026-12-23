// M1 · Un collaboratore scrive dentro un identificativo del progetto un pezzo di codice (richiesta diretta al database, che lo accetta). Quando un'altra persona apre il progetto, il codice parte con il suo account?
import fs from 'fs'; import { avvia, fine, ripeti, chi, utente, piano, membro, sleep, FakeDB, VER } from '../lib.mjs'; await avvia(); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
const X = `x"><img src=x onerror="window.__preso=1">`;
if(VER === 'nuova') await ripeti('M1 PP del Capo Gruppo', async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2; c.obiettivi[1].id = X; c.obiettivi[1].idr[0].id = X;
  c.percorsi = [{id:'pe', tipo:'E', ob:'xE1', attivita:[{id:X, titolo:'a', rivolta:['L']}]}, {id:'pa', tipo:'A', ob:'', azioni:[{id:X, testo:'z'}]}];
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); const r = {};
  for(const s of ['0', '1', '2', '3', '4', '5']){ await w.ev(s => { window.__preso = 0; shPP(s); }, s).catch(() => {}); await sleep(700); r[s] = await w.ev(() => window.__preso === 1); }
  await w.ctx.close(); return {atteso:'il codice non parte in nessuna Sezione', ottenuto:JSON.stringify(r), difetto:Object.values(r).some(Boolean)};
});
await ripeti('M1 Piano di Gruppo', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const p = piano(db, u); p.data = JSON.parse(JSON.stringify(D.piano)); p.data.obiettivi[0].id = X; p.data.azioni[0].ob = X; p.data.azioni[0].id = X; p.data.analisi[0].id = X; p.data.obiettivi[1].idr = [{id:X, testo:'i', data:''}];
  const w = await chi(db, u); await w.ev(() => pnOpen('p1')); await sleep(1800); const r = {};
  for(const s of ['pan', 'ana', 'obi', 'qua', 'ver', 'cal']){ await w.ev(s => { window.__preso = 0; try{ pnSez(s); pnObTutti(true); }catch(e){} }, s); await sleep(600); r[s] = await w.ev(() => window.__preso === 1); }
  await w.ctx.close(); return {atteso:'il codice non parte', ottenuto:JSON.stringify(r), difetto:Object.values(r).some(Boolean)};
});
await fine();
