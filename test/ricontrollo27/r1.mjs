// Ricontrollo del 27 dicembre · punto 1: il lavoro fatto senza rete non sparisce, anche chiudendo la scheda.
import { avvia, fine, ripeti, mondo, entra, vai, scrivi, sleep, PP, chiudi, esito, vuole } from '../collaudo25/lib25.mjs';
await avvia();
const giu = r => /archivi|versioni/.test((r.q || {}).table || '') ? {cade:'prima'} : null;
const ind = P => P.evaluate(() => (document.getElementById('save-ind') || {}).innerText || '').catch(() => '');
const K = ['ctxTerr', 'ctxSez'];
async function giro({due, ricarica, gesto, vecchia, presto}){
  const m = mondo(), A = await entra(m, m.cu), B = due ? await entra(m, m.bruno) : null; await vai(A.P, '1a', '', 'ctx'); const url = A.P.url();
  let rete = false; m.rete.set(A.P, r => rete ? null : giu(r));
  if(gesto){ await A.P.evaluate(() => { _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await sleep(2500); }
  if(presto){ await A.P.evaluate(() => { window.__u = CL.user; CL.user = null; }); }   // si scrive quando l'accesso non è ancora pronto
  for(const c of K){ await scrivi(A.P, c, ' ELENA ' + c); await sleep(presto ? 1100 : 1700); }
  if(!presto) await sleep(2500); const i0 = await ind(A.P);
  // come la lasciava la versione di prima: lavoro da mandare, ma nessun elenco dei campi toccati
  if(vecchia) await A.P.evaluate(() => { const c = JSON.parse(localStorage.getItem('bussola_cloud_ctx')); delete c.uv; c.upaths = ['/scheda/pp/ctxTerr']; c.dirty = c.udirty = true; window.clSaveCtx = () => {}; window.addEventListener('pagehide', () => sessionStorage.clear()); localStorage.setItem('bussola_cloud_ctx', JSON.stringify(c)); });
  if(due){ await B.P.evaluate(() => { scheda.pp.provaBruno = 'altrove'; _clTouched = true; _clUserAt = Date.now(); saveData(true); }); await sleep(6000); }
  let P = A.P; if(ricarica){ rete = true; await P.reload({waitUntil:'domcontentloaded'}); } else { await A.P.close({runBeforeUnload:false}); P = await A.ctx.newPage(); rete = true; await P.goto(url, {waitUntil:'domcontentloaded'}); }
  await sleep(15000);
  const cl = K.map(c => PP(m.db)[c] === 'Inizio. ELENA ' + c), sc = await P.evaluate(K => K.map(c => /ELENA/.test(scheda.pp[c] || '')), K).catch(() => []);
  const x = {senza_rete:i0, dopo:await ind(P), nel_cloud:cl, schermo:sc, bruno:due ? !!PP(m.db).provaBruno : '-'}; await A.ctx.close().catch(() => {}); if(B) await chiudi(B);
  return esito(cl.includes(false) || sc.includes(false) || x.bruno === false, 'tutto nel cloud e sullo schermo', x); }
for(const [k, t, o] of [['a', 'in due, due campi, chiude la scheda', {due:true}], ['b', 'in due, due campi, ricarica', {due:true, ricarica:true}], ['c', 'da sola, prima un gesto che non cambia nulla', {gesto:true}], ['d', 'in due, lavoro lasciato in sospeso dalla versione di prima', {due:true, vecchia:true}], ['e', 'in due, scrive quando l’accesso non è ancora pronto', {due:true, presto:true}]])
  if(vuole(k)) await ripeti('R1' + k + ' ' + t, () => giro(o));
await fine();
