// H1 · «Elimina il piano» con l'Ascolto ancora aperto: la finestra elenca le Carte consegnate dalle altre persone? E dopo, che cosa vede chi ci aveva lavorato?
import { avvia, fine, ripeti, chi, mondoCarta, utente, membro, sleep } from '../lib.mjs';
await avvia();
await ripeti('H1 eliminazione con Ascolto aperto', async () => {
  const {db, cg, cu, p} = mondoCarta(); const v = utente(db, 'bruno@x.it', 'Bruno Finto', 'vcg'); membro(db, p, v, 'cotitolare'); const now = new Date().toISOString();
  db.t.pee_piani_contributi.push({id:'c2', giro_id:'g1', piano_id:'p1', autore_id:v.id, autore_nome:'Bruno', tipo:'carte', data:{x:1}, consegnato:true, consegnato_il:now, created_at:now, updated_at:now});
  const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3500); await w.ev(() => shCdU()); await sleep(1500); await w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
  await w.P.fill('#cdu-r-gs-n', 'Sede umida'); await sleep(2200); await w.P.click('#cdu-go'); await sleep(1500);
  const vere = db.t.pee_piani_contributi.filter(c => c.consegnato && c.autore_id !== cg.id).length;
  const a = await chi(db, cg); await a.ev(() => { pnElimina('p1'); }); await sleep(2500);
  const t = await a.ev(() => (document.getElementById('pn-xd') || {}).innerText.replace(/\s+/g, ' '));
  await a.P.fill('#pn-xd-t2', 'Piano finto'); if(await a.ev(() => !!document.getElementById('pn-xd-av'))) await a.P.check('#pn-xd-av'); await a.P.click('#pn-xd-ok'); await sleep(1500);
  const via = db.t.pee_piani.length === 0 && db.t.pee_piani_contributi.length === 0;
  await w.ev(() => shCdU()); await sleep(1500); const dopo = await w.ev(() => (document.getElementById('cdu-st') || {}).textContent); const mail = db.mails.length;
  await w.ctx.close(); await a.ctx.close();
  const conta = /Cart[ae] di Unità consegnat|cart[ae] di ambito consegnat/.test(t);
  return {atteso:`la finestra dichiara le ${vere} Carte consegnate da altre persone`, ottenuto:`finestra: «${t.slice(0, 330)}…»; le dichiara: ${conta}; eliminato tutto: ${via}; dopo, chi aveva consegnato legge ancora: «${dopo}»; avvisi mandati dall’app: ${mail}`, difetto:!conta};
});
await fine();
