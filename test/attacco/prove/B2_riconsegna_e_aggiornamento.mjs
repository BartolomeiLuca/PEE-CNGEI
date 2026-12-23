// B2 · Correggo la Carta già consegnata e premo di nuovo «Consegna» proprio mentre l'aggiornamento automatico dei numeri è in viaggio (rete a 600 ms per richiesta).
//      Al Capo Gruppo arriva il testo nuovo o torna il vecchio?  La prova osserva quando parte l'aggiornamento automatico (senza cambiarlo) e preme «Consegna» subito dopo.
import { avvia, fine, ripeti, chi, mondoCarta, carta, sleep } from '../lib.mjs'; await avvia(); const RETE = +(process.env.RETE || 600);
for(const dopo of [100, 1.2 * RETE]) await ripeti('B2 riconsegna ' + dopo + ' ms dopo la partenza dell’aggiornamento automatico', async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); const apri = () => w.ev(() => document.querySelectorAll('#panel-pp details').forEach(x => { x.open = true; }));
  await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4000); await w.ev(() => shCdU()); await sleep(1800); await apri();
  await w.P.fill('#cdu-r-gs-n', 'TESTO VECCHIO'); await sleep(2500); await w.P.click('#cdu-go'); await sleep(4500); await apri();
  await w.ev(() => { const g = PIANI.giri; window.__sync = 0; PIANI.giri = function(...a){ if(!window.__sync) window.__sync = Date.now(); return g.apply(this, a); }; });
  db.delay = RETE; await w.ev(() => { scheda.pp.numTot = '25'; }); await w.P.fill('#cdu-r-gs-n', 'TESTO NUOVO');
  let k = 0; while(!(await w.ev(() => window.__sync)) && k++ < 200) await sleep(50); await sleep(dopo); await w.P.click('#cdu-go'); await sleep(9000); db.delay = 0; await sleep(5000);
  const c = carta(db), st = await w.ev(() => ({t:document.getElementById('cdu-st').textContent, v:document.getElementById('cdu-r-gs-n').value})); await w.ctx.close();
  return {atteso:'al Gruppo arriva «TESTO NUOVO»', ottenuto:`al Gruppo «${((c.r || {}).gs || {}).n}» (numeri ${c.n.tot}); l’Unità vede «${st.v}» e «${st.t}»`, difetto:k >= 200 ? null : ((c.r || {}).gs || {}).n !== 'TESTO NUOVO'}; });
await fine();
