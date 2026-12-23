// D2 · La pagina della Carta dice: «Sono solo conteggi: mai nomi né testi dei ragazzi». Dopo la consegna scrivo un nome nell'osservazione dell'Unità: arriva al Capo Gruppo? Da solo?
import { avvia, fine, ripeti, chi, mondoCarta, carta, sleep, VER } from '../lib.mjs';
await avvia();
await ripeti('D2 testi dell’osservazione mandati al Capo Gruppo senza conferma', async () => {
  const {db, cu, cg} = mondoCarta(); const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3500);
  await w.ev(() => shCdU()); await sleep(1800); await w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
  const promessa = await w.ev(() => { const t = document.getElementById('panel-pp').innerText.replace(/\s+/g, ' '); const m = /Sono solo conteggi: mai nomi né testi dei ragazzi/.exec(t); return m ? m[0] : '(frase assente)'; });
  await w.P.fill(VER === 'nuova' ? '#cdu-r-gs-n' : '#cdu-b5', 'Sede umida'); await sleep(2200); await w.P.click('#cdu-go'); await sleep(1800);
  const prima = JSON.stringify(carta(db)); const dial = (w.P.__dialogs || []).length;
  // settimane dopo: chi osserva scrive un appunto nella propria programmazione, senza toccare la Carta
  await w.ev(() => { scheda.osservazione.P.necessita = 'ZAIRA MINORENNEFINTA non dorme e i genitori si separano'; saveDataDebounced(); }); await sleep(7000);
  const dopo = JSON.stringify(carta(db)); const chiesto = (w.P.__dialogs || []).length - dial;
  // e il Capo Gruppo lo legge davvero nella sua pagina?
  Object.assign(db.t.pee_piani_giri[0], {stato:'chiuso', chiuso_il:'2026-12-20T10:00:00Z', chiusura_tipo:'scadenza'});   // l'Ascolto si chiude: ora chi coordina legge le Carte
  const g = await chi(db, cg); await g.ev(() => pnOpen('p1')); await sleep(1800); await g.ev(() => pnSez('g-cdus')); await sleep(1200);
  const letto = await g.ev(() => /ZAIRA MINORENNEFINTA/.test(document.body.textContent));
  await w.ctx.close(); await g.ctx.close();
  return {atteso:'il testo dell’osservazione non lascia l’Unità, oppure prima viene chiesto', ottenuto:`promessa a video: «${promessa}»; prima c’era il nome: ${/MINORENNEFINTA/.test(prima)}; dopo, nella Carta del Gruppo: ${/MINORENNEFINTA/.test(dopo)}; conferme chieste: ${chiesto}; il Capo Gruppo lo legge: ${letto}`, difetto:/MINORENNEFINTA/.test(dopo) && !chiesto};
});
await fine();
