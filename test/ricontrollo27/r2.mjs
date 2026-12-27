// Ricontrollo del 27 dicembre · punto 2: chi lavora in un'uscita ci resta, con il cursore al suo posto, quando un'altra persona salva.
import { avvia, fine, ripeti, mondo, entra, sleep, A1, aspetta, chiudi, esito, vuole } from '../collaudo25/lib25.mjs';
await avvia();
export const uscita = () => ({u1:{id:'u1', cr:1, testo:'Bivacco di prova', modello:'biv', tipo:'Bivacco', dest:'', ax:{data:'2027-02-13', dataFine:'2027-02-14', mat:[{cosa:'Fornelletto', q:2, qm:'fissa', prov:'unita'}, {cosa:'Corde', q:3, qm:'fissa', prov:'unita'}], spese:[{voce:'Treno', importo:100, modo:'forfait'}, {voce:'Pullman', importo:50, modo:'forfait'}]}, prog:{b1:{k:'gioco', tipo:'gioco', g:1, t:'Gioco di prova', ora:'15:00', dur:60}}}});
const U = db => A1(db).data.scheda.uscite.u1;
const altrove = async (B, n) => B.P.evaluate(n => { scheda.pp['provaBruno' + n] = 'altrove'; _clTouched = true; _clUserAt = Date.now(); saveData(true); }, n);
async function giro(tab, sel, dove, {nth = 0, seconda = ' ALTRO', prima = ' UNO', cerca} = {}){
  const m = mondo(); A1(m.db).data.scheda.uscite = uscita(); const A = await entra(m, m.cu), B = await entra(m, m.bruno);
  await A.P.evaluate(() => { try{ shCal(); }catch(e){} }); await sleep(800); await A.P.evaluate(t => uscOpen('u1', t), tab); await sleep(1200);
  await A.P.evaluate(() => document.querySelectorAll('#usc-root .ax-mat.cl .ax-mtog').forEach(b => b.click())); await sleep(300);
  const c = A.P.locator(sel).locator('visible=true').nth(nth); await c.click(); await A.P.keyboard.press('End'); await A.P.keyboard.type(prima, {delay:40}); await sleep(3500);
  const passi = []; for(let n = 1; n <= 2; n++){ await altrove(B, n); const ok = await aspetta(() => A.P.evaluate(n => scheda.pp['provaBruno' + n] === 'altrove', n), 80000, 200); await sleep(1200);
    passi.push(await A.P.evaluate(() => { const f = document.activeElement; return {uscita:!!(document.querySelector('.usc-title') || {}).offsetParent, tab:USC_TAB, campo:f && /INPUT|TEXTAREA/.test(f.tagName) ? f.value : 'nessuno'}; })); passi[passi.length - 1].arrivato = !!ok;
    await A.P.keyboard.type(seconda + n, {delay:40}); await sleep(3500); }
  await sleep(4000); const v = dove(U(m.db)), x = {passi, cloud:v}; await chiudi(A, B); return esito(v !== cerca || passi.some(p => !p.uscita || String(p.tab) !== String(tab)), cerca, x); }
if(vuole('a')) await ripeti('R2a sicurezza', () => giro('m:sic', '#usc-root .usc-modpage textarea', u => JSON.stringify(u.ax).match(/UNO ALTRO1 ALTRO2/) ? 'tutto' : JSON.stringify(u.ax).slice(-300), {cerca:'tutto'}));
if(vuole('b')) await ripeti('R2b materiali, nome della seconda riga', () => giro('m:mat', '#usc-root .ax-mat1 :is(input,textarea)', u => u.ax.mat.map(r => r.cosa).join('|'), {nth:1, cerca:'Fornelletto|Corde UNO ALTRO1 ALTRO2'}));
if(vuole('c')) await ripeti('R2c materiali, quantità della prima riga (riga aperta)', () => giro('m:mat', '#usc-root .ax-q', u => u.ax.mat.map(r => r.q).join('|'), {prima:'1', seconda:'', cerca:'2112|3'}));
if(vuole('d')) await ripeti('R2d spese, seconda riga', () => giro('m:trasp', '#usc-root .ax-spesa > :first-child', u => u.ax.spese.map(r => r.voce).join('|'), {nth:1, cerca:'Treno|Pullman UNO ALTRO1 ALTRO2'}));
if(vuole('e')) await ripeti('R2e titolo dell’uscita, giornata 1', () => giro(1, '#usc-root .usc-title', u => u.testo, {cerca:'Bivacco di prova UNO ALTRO1 ALTRO2'}));
if(vuole('f')) await ripeti('R2f l’altra persona toglie l’uscita mentre è aperta', async () => { const m = mondo(); A1(m.db).data.scheda.uscite = uscita(); const A = await entra(m, m.cu), B = await entra(m, m.bruno); await A.P.evaluate(() => uscOpen('u1', 'campo')); await sleep(3000);
  await B.P.evaluate(() => { delete scheda.uscite.u1; _clTouched = true; _clUserAt = Date.now(); saveData(true); }); const via = await aspetta(() => A.P.evaluate(() => !(scheda.uscite || {}).u1), 80000, 200); await sleep(1500);
  const x = await A.P.evaluate(() => ({uscita:!!(document.querySelector('.usc-title') || {}).offsetParent, vuota:document.getElementById('main-app').innerText.trim().length < 80, errori:window.__err || 0})); x.via = !!via; await chiudi(A, B); return esito(x.uscita || x.vuota || !via, 'si torna al Calendario', x); });
await fine();
