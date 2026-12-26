// S1 · Una persona comincia a scrivere proprio mentre l'app sta leggendo dal cloud il lavoro dell'altra.
import { avvia, fine, ripeti, mondo, entra, vai, scrivi, sleep, eGet, eUpd, PP, video, aspetta, quieto, chiudi, esito, vuole, avvisi, stato, diario } from './lib25.mjs';
await avvia();
// a: ho una modifica mia da unire e la rete è normale (la lettura dura 1,2 s, il resto 80 ms)
if(vuole('a')) await ripeti('S1a unione con una mia modifica: scrivo durante la lettura', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'ctx'); await vai(B.P, '1a', '', 'ctx');
  let via = 0; m.rete.set(A.P, r => eGet(r) && !via ? {prima:1200, quando:() => { via = Date.now(); }} : {prima:80});
  let su = 0; m.rete.set(B.P, r => eUpd(r) ? {poi:() => { su = 1; }} : null); await scrivi(B.P, 'ctxTerr', 'Testo di Bruno.'); await aspetta(() => su, 15000, 20);   // Bruno ha appena salvato
  await scrivi(A.P, 'ctxSez', 'Prima frase.');   // Elena scrive: ha una modifica sua da unire
  const v = await aspetta(() => via, 25000, 20); if(!v) return esito(null, '', 'la lettura non è partita ' + JSON.stringify(await stato(A.P)) );
  await scrivi(A.P, 'ctxSez', ' PAROLE NUOVE', {d:55}); const durata = Date.now() - via; const aVideo0 = await A.P.evaluate(() => document.activeElement.value);
  await sleep(6000); await quieto([A, B], 20000); const x = {cloud:PP(m.db).ctxSez, video:await video(A.P, 'ctxSez'), bruno:PP(m.db).ctxTerr, finito_di_scrivere_dopo_ms:durata, a_video_prima:aVideo0, avvisi:await avvisi(A.P), diario:diario(m, via-300)}; await chiudi(A, B);
  return esito(!/PAROLE NUOVE/.test(x.cloud || '') || !/PAROLE NUOVE/.test(x.video || ''), 'le parole nuove restano a video e nel cloud', x); });
// b: ho scritto una parola e l'ho cancellata (nessuna modifica vera): poi arriva il lavoro dell'altra persona mentre comincio a scrivere
if(vuole('b')) await ripeti('S1b avevo scritto e cancellato una parola; arriva il lavoro dell’altra mentre scrivo (lettura 3 s)', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'ctx'); await vai(B.P, '1a', '', 'ctx');
  await scrivi(A.P, 'ctxSez', 'x'); await sleep(6000); await A.P.keyboard.press('Backspace'); await sleep(6000);   // primo salvataggio normale
  await scrivi(A.P, 'ctxSez', 'abc'); await sleep(1000); for(let i = 0; i < 3; i++) await A.P.keyboard.press('Backspace'); await sleep(5000); const s0 = await stato(A.P);
  let via = 0; m.rete.set(A.P, r => eGet(r) && !via ? {prima:3000, quando:() => { via = Date.now(); }} : {prima:80});
  await scrivi(B.P, 'ctxTerr', 'Testo di Bruno.'); const v = await aspetta(() => via, 25000, 20); if(!v) return esito(null, '', 'la lettura non è partita ' + JSON.stringify(s0));
  await scrivi(A.P, 'ctxSez', 'Una frase lunga che scrivo adesso', {d:75}); const durata = Date.now() - via; await sleep(7000); await quieto([A, B], 20000);
  const x = {cloud:PP(m.db).ctxSez, video:await video(A.P, 'ctxSez'), bruno:PP(m.db).ctxTerr, finito_di_scrivere_dopo_ms:durata, prima:s0, avvisi:await avvisi(A.P)}; await chiudi(A, B);
  return esito((x.cloud || '') !== 'Inizio.Una frase lunga che scrivo adesso', 'la frase resta intera', x); });
// c: come b, ma senza aver mai scritto (percorso clAdoptRemote): controllo
if(vuole('c')) await ripeti('S1c controllo: non avevo modificato niente; arriva il lavoro dell’altra mentre scrivo (lettura 3 s)', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'ctx'); await vai(B.P, '1a', '', 'ctx');
  let via = 0; m.rete.set(A.P, r => eGet(r) && !via ? {prima:3000, quando:() => { via = Date.now(); }} : {prima:80});
  await scrivi(B.P, 'ctxTerr', 'Testo di Bruno.'); const v = await aspetta(() => via, 25000, 20); if(!v) return esito(null, '', 'la lettura non è partita');
  await scrivi(A.P, 'ctxSez', 'Una frase lunga che scrivo adesso', {d:75}); await sleep(7000); await quieto([A, B], 20000);
  const x = {cloud:PP(m.db).ctxSez, video:await video(A.P, 'ctxSez'), bruno:PP(m.db).ctxTerr}; await chiudi(A, B); return esito(x.cloud !== 'Inizio.Una frase lunga che scrivo adesso' || !x.bruno, 'la frase resta intera', x); });
await fine();
