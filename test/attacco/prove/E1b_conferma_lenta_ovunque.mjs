// E1b · Stessa radice di E1, ma su una funzione che c'è in tutte e due le versioni: elimino un'uscita e leggo la conferma per PAUSA ms. Arriva al cloud?
import { avvia, fine, ripeti, chi, mondoCarta, sleep } from '../lib.mjs'; await avvia(); const PAUSA = +(process.env.PAUSA ?? 12000);
await ripeti('E1b conferma letta per ' + PAUSA / 1000 + ' s', async () => {
  const {db, cu} = mondoCarta({scheda:{uscite:{u1:{id:'u1', testo:'Uscita finta', modello:'giorno', ax:{data:'2027-03-01'}}}}}); const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4000);
  w.P.removeAllListeners('dialog'); let dom = ''; w.P.on('dialog', async d => { dom = d.message(); await sleep(PAUSA); await d.accept(); });
  await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.pp.ctxSez = 'prima modifica'; saveDataDebounced(); }); await sleep(4000);   // una modifica normale già salvata, come in una sessione vera
  await w.P.keyboard.press('Shift'); await w.ev(() => { USC_CUR = 'u1'; uscDel(); }); await sleep(6000); const st = await w.ev(() => ({cl:CL.status, mem:!!scheda.uscite.u1.del})); await w.ctx.close(); const r = !!db.t.pee_archivi[0].data.scheda.uscite.u1.del;
  return {atteso:'l’eliminazione arriva al cloud', ottenuto:`domanda «${dom.slice(0, 50)}»; a video eliminata: ${st.mem}, stato «${st.cl}»; nel cloud eliminata: ${r}`, difetto:!st.mem ? null : !r}; });
await fine();
