// S2 · Elenchi (tabella dello staff): righe raddoppiate, righe mescolate, falsi avvisi.
import { avvia, fine, ripeti, mondo, entra, vai, scrivi, loc, sleep, eGet, eUpd, eTs, PP, video, aspetta, quieto, chiudi, esito, vuole, avvisi, stato, versioni, spia, diario } from './lib25.mjs';
await avvia();
const righe = t => (t || []).map(r => [r.nome || '', r.mail || '', r.tel || '', r.car || ''].join('/'));
const nuova = async P => { await P.locator('button[onclick="staffTabAdd()"]:visible').first().click(); await sleep(250); };
const conta = (t, x) => righe(t).filter(r => r.includes(x)).length;
// a: tutti e due aggiungono una riga; Elena sta ancora completando la sua mentre l'app unisce
if(vuole('a')) await ripeti('S2a due persone aggiungono una riga ciascuna; una sta ancora scrivendo la sua mentre l’app unisce', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'staff'); await vai(B.P, '1a', '', 'staff');
  let su = 0; m.rete.set(B.P, r => eUpd(r) ? {poi:() => { su++; }} : null); await nuova(B.P); await scrivi(B.P, 'nome', 'Mario Rossi', {n:-1}); await scrivi(B.P, 'tel', '333111', {n:-1}); await aspetta(() => su && conta(PP(m.db).staffTab, 'Mario Rossi') && conta(PP(m.db).staffTab, '333111'), 15000, 20);
  let via = 0; m.rete.set(A.P, r => eUpd(r) && !via ? {prima:2500, quando:() => { via = Date.now(); }} : {prima:80});
  await nuova(A.P); await scrivi(A.P, 'nome', 'Luisa', {n:-1}); const v = await aspetta(() => via, 25000, 20); if(!v) return esito(null, '', 'l’unione non è partita');
  await scrivi(A.P, 'nome', ' Bianchi', {n:-1, d:60}); const c0 = righe(await video(A.P, 'staffTab')); await sleep(9000); await quieto([A, B], 25000);
  const t = PP(m.db).staffTab, x = {cloud:righe(t), a_video_di_Elena:righe(await video(A.P, 'staffTab')), mentre_scriveva:c0, avvisi:await avvisi(A.P), versioni:versioni(m.db)}; await chiudi(A, B);
  return esito(!(t.length === 3 && conta(t, 'Mario Rossi') === 1 && conta(t, 'Luisa Bianchi') === 1 && conta(t, 'Luisa') === 1 && righe(t).some(r => /Mario Rossi.*333111/.test(r))), 'tre righe: Elena Finta, Mario Rossi (333111), Luisa Bianchi', x); });
if(vuole('e')) await ripeti('S2e come S2a, ma guardo SOLO la riga di Bruno (Mario Rossi, 333111) e i doppioni', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); await vai(A.P, '1a', '', 'staff'); await vai(B.P, '1a', '', 'staff');
  let su = 0; m.rete.set(B.P, r => eUpd(r) ? {poi:() => { su++; }} : null); await nuova(B.P); await scrivi(B.P, 'nome', 'Mario Rossi', {n:-1}); await scrivi(B.P, 'tel', '333111', {n:-1}); await aspetta(() => su && conta(PP(m.db).staffTab, 'Mario Rossi') && conta(PP(m.db).staffTab, '333111'), 15000, 20);
  let via = 0; m.rete.set(A.P, r => eUpd(r) && !via ? {prima:2500, quando:() => { via = Date.now(); }} : {prima:80});
  await nuova(A.P); await scrivi(A.P, 'nome', 'Luisa', {n:-1}); const v = await aspetta(() => via, 25000, 20); if(!v) return esito(null, '', 'l’unione non è partita');
  await scrivi(A.P, 'nome', ' Bianchi', {n:-1, d:60}); const c0 = righe(await video(A.P, 'staffTab')); await sleep(9000); await quieto([A, B], 25000);
  const t = PP(m.db).staffTab, x = {cloud:righe(t), a_video_di_Elena:righe(await video(A.P, 'staffTab')), mentre_scriveva:c0, avvisi:await avvisi(A.P), versioni:versioni(m.db)}; await chiudi(A, B);
  return esito(!righe(t).some(r => /^Mario Rossi\/\/333111/.test(r)) || conta(t, 'Luisa') > 1, 'la riga di Bruno è intatta e Luisa compare una volta sola', x); });
// b: persona SOLA; la risposta del salvataggio si perde (rete che cade a metà), lei continua a scrivere nella stessa riga
if(vuole('b')) await ripeti('S2b persona sola: la rete cade a metà di un salvataggio e lei continua a scrivere nella riga nuova', async () => {
  const m = mondo(), A = await entra(m, m.cu); await vai(A.P, '1a', '', 'staff'); await scrivi(A.P, 'tel', '1', {n:0}); await quieto([A]); await sleep(1500); 
  let perse = 0; m.rete.set(A.P, r => eUpd(r) && !perse ? {cade:'dopo', quando:() => { perse++; }} : null);
  await nuova(A.P); await scrivi(A.P, 'nome', 'Luisa', {n:-1}); if(!await aspetta(() => perse, 15000, 20)) return esito(null, '', 'nessun salvataggio'); await sleep(300);
  await scrivi(A.P, 'nome', ' Bianchi', {n:-1, d:60}); await sleep(12000); await quieto([A], 40000);
  const t = PP(m.db).staffTab, x = {cloud:righe(t), a_video:righe(await video(A.P, 'staffTab')), avvisi:await avvisi(A.P), versioni:versioni(m.db), diario:diario(m, 0) + ' // ' + (0)}; await chiudi(A);
  return esito(t.length !== 2 || conta(t, 'Luisa') !== 1, 'due righe: Elena Finta, Luisa Bianchi', x); });
// c: persona SOLA, testo semplice: stessa caduta, avviso falso?
if(vuole('c')) await ripeti('S2c persona sola: la rete cade a metà, continua a scrivere nello stesso campo: avviso di conflitto con sé stessa?', async () => {
  const m = mondo(), A = await entra(m, m.cu); await vai(A.P, '1a', '', 'ctx'); await scrivi(A.P, 'ctxSez', '.'); await quieto([A]); await sleep(1500);
  let perse = 0; m.rete.set(A.P, r => eUpd(r) && !perse ? {cade:'dopo', quando:() => { perse++; }} : null);
  await scrivi(A.P, 'ctxSez', ' Prima parte'); if(!await aspetta(() => perse, 15000, 20)) return esito(null, '', 'nessun salvataggio'); await sleep(300); await scrivi(A.P, 'ctxSez', ' e seconda', {d:60}); await sleep(12000); await quieto([A], 40000);
  const x = {cloud:PP(m.db).ctxSez, avvisi:await avvisi(A.P), versioni:versioni(m.db)}; await chiudi(A); return esito(x.avvisi.some(t => /avevate cambiato/.test(t)) || !/Prima parte e seconda/.test(x.cloud), 'testo intero e nessun avviso di conflitto', x); });
// d: persona SOLA: ricarica con il salvataggio a metà (la scrittura arriva, la risposta no), poi l'invio riparte
if(vuole('d')) await ripeti('S2d persona sola: aggiunge una riga, il salvataggio è in viaggio, scrive ancora e ricarica la pagina', async () => {
  const m = mondo(), A = await entra(m, m.cu); await vai(A.P, '1a', '', 'staff'); await scrivi(A.P, 'tel', '1', {n:0}); await quieto([A]); await sleep(1500);
  let via = 0; m.rete.set(A.P, r => eUpd(r) && !via ? {dopo:4000, quando:() => { via++; }} : null);
  await nuova(A.P); await scrivi(A.P, 'nome', 'Luisa', {n:-1}); if(!await aspetta(() => via, 15000, 20)) return esito(null, '', 'nessun salvataggio');
  await scrivi(A.P, 'nome', ' Bianchi', {n:-1, d:60}); await sleep(1200); await A.P.reload({waitUntil:'domcontentloaded'}); await sleep(1500); await spia(A.P); await sleep(12000); await quieto([A], 40000);
  const t = PP(m.db).staffTab, x = {cloud:righe(t), a_video:righe(await video(A.P, 'staffTab')), avvisi:await avvisi(A.P), versioni:versioni(m.db)}; await chiudi(A);
  return esito(t.length !== 2 || conta(t, 'Luisa') !== 1 || !conta(t, 'Luisa Bianchi'), 'due righe: Elena Finta, Luisa Bianchi', x); });
await fine();
