// S9 · Scrivo ancora nello stesso campo mentre il mio salvataggio è in viaggio e, in quel momento, salva anche Bruno (in un ALTRO campo).
import { avvia, fine, ripeti, mondo, entra, vai, scrivi, loc, sleep, eGet, eUpd, eTs, PP, A1, video, aspetta, quieto, chiudi, esito, vuole, avvisi, stato, versioni } from './lib25.mjs';
await avvia();
if(vuole('a')) await ripeti('S9a scrivo nello stesso campo durante il mio salvataggio (2 s) e intanto Bruno salva un altro campo', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'ctx'); await vai(B.P, '1a', '', 'ctx'); await scrivi(A.P, 'ctxSez', '.'); await quieto([A, B]);
  let via = 0, fatto = 0; m.rete.set(A.P, r => eUpd(r) && !via ? {dopo:2000, quando:() => { via = Date.now(); }} : (eTs(r) && fatto ? {prima:600} : null));
  await scrivi(A.P, 'ctxSez', ' Prima frase.'); if(!await aspetta(() => via, 15000, 10)) return esito(null, '', 'salvataggio non partito');
  await scrivi(A.P, 'ctxSez', ' SECONDA FRASE.', {d:30}); const scritta = Date.now() - via; fatto = 1; const vb = await video(A.P, 'ctxSez');
  // Bruno: digita e il suo salvataggio cade subito dopo quello di Elena
  let bu = 0; m.rete.set(B.P, r => eUpd(r) ? {poi:() => { bu = Date.now() - via; }} : null); await scrivi(B.P, 'ctxTerr', ' Bruno.', {d:10}); await sleep(9000); await quieto([A, B], 20000);
  const x = {cloud:PP(m.db).ctxSez, video:await video(A.P, 'ctxSez'), a_video_prima:vb, scritta_dopo_ms:scritta, bruno_salva_dopo_ms:bu, avvisi:await avvisi(A.P), stato:await stato(A.P), versioni:versioni(m.db), recuperabile:m.db.t.pee_versioni.some(v => /SECONDA/.test(JSON.stringify(v.data)))}; await chiudi(A, B); return esito(!/SECONDA FRASE/.test(x.cloud), 'la seconda frase c’è', x); });
// b: la riga su cui sto scrivendo scivola: Bruno aggiunge una riga, io ho il cursore nella mia e mi sono fermata a pensare
if(vuole('b')) await ripeti('S9b ho il cursore nella mia riga e mi fermo 4 secondi; arriva la riga di Bruno; riprendo a scrivere: dove finiscono le lettere?', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'staff'); await vai(B.P, '1a', '', 'staff'); await scrivi(A.P, 'tel', '1', {n:0}); await quieto([A, B]);
  const nuova = async P => { await P.locator('button[onclick="staffTabAdd()"]:visible').first().click(); await sleep(250); };
  let ub = 0; m.rete.set(A.P, r => eUpd(r) ? {prima:300} : null); await nuova(B.P); await scrivi(B.P, 'nome', 'Mario Rossi', {n:-1, d:20}); await scrivi(B.P, 'tel', '333111', {n:-1, d:20}); await nuova(A.P); await scrivi(A.P, 'nome', 'Luisa Bianchi', {n:-1, d:20}); await loc(A.P, 'tel').click(); await A.P.keyboard.type('340', {delay:40});
  await aspetta(async () => (await video(A.P, 'staffTab')).some(r => /Mario/.test(r.nome || '')), 20000, 50); await sleep(1800); await A.P.keyboard.type('999', {delay:60}); await sleep(6000); await quieto([A, B]);
  const t = PP(m.db).staffTab.map(r => (r.nome || '') + '/' + (r.tel || '')), x = {cloud:t}; await chiudi(A, B); return esito(!t.includes('Luisa Bianchi/340999') || !t.includes('Mario Rossi/333111'), 'Luisa Bianchi/340999 e Mario Rossi/333111', x); });
await fine();
