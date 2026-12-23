// C1 · Carta di Unità: il campo accetta 1200 caratteri. Ne scrivo 900, consegno: al Capo Gruppo arrivano tutti?
import { avvia, fine, ripeti, chi, mondoCarta, carta, sleep, VER } from '../lib.mjs';
await avvia();
await ripeti('C1 testo lungo nella Carta di Unità consegnata', async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3500);
  await w.ev(() => shCdU()); await sleep(1800); await w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
  const sel = VER === 'nuova' ? '#cdu-r-gs-n' : '#cdu-b5'; const max = await w.ev(s => document.querySelector(s).maxLength, sel);
  const testo = ('Il tetto della sede perde e serve un preventivo. '.repeat(40)).slice(0, max >= 900 || max < 0 ? 885 : max - 15) + ' FINE-DEL-TESTO';
  await w.P.fill(sel, testo); await sleep(2500);
  const inCampo = await w.ev(s => document.querySelector(s).value.length, sel);
  await w.P.click('#cdu-go'); await sleep(1800);
  const c = carta(db); const arrivato = VER === 'nuova' ? ((c.r || {}).gs || {}).n || '' : (c.b || {}).b5 || '';
  const msg = await w.ev(() => (document.getElementById('toast') || {}).textContent);
  await w.ctx.close();
  return {atteso:`arrivano tutti i ${testo.length} caratteri`, ottenuto:`limite del campo ${max}; nel campo ${inCampo}; arrivati al Capo Gruppo ${arrivato.length}; c’è la fine: ${/FINE-DEL-TESTO/.test(arrivato)}; messaggio: «${msg}»`, difetto:arrivato !== testo};
});
await fine();
