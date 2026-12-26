// S3 · Stesso campo, stesso momento: chi vince, chi lo sa, si recupera?
import { avvia, fine, ripeti, mondo, entra, vai, scrivi, loc, sleep, eGet, eUpd, eTs, PP, video, aspetta, quieto, chiudi, esito, vuole, avvisi, stato, versioni } from './lib25.mjs';
await avvia();
const inVersioni = (db, x) => db.t.pee_versioni.some(v => JSON.stringify(v.data).includes(x));
if(vuole('a')) await ripeti('S3a stesso campo, stesso momento, rete normale: chi perde viene avvisato e recupera?', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); for(const w of [A, B]) await vai(w.P, '1a', '', 'ctx'); m.rete.set(A.P, () => ({prima:100})); m.rete.set(B.P, () => ({prima:100}));
  await Promise.all([scrivi(A.P, 'ctxSez', ' TESTO DI ELENA', {d:60}), scrivi(B.P, 'ctxSez', ' TESTO DI BRUNO', {d:60})]); await quieto([A, B], 30000); await sleep(2000);
  const c = PP(m.db).ctxSez, perde = /ELENA/.test(c) && /BRUNO/.test(c) ? null : /ELENA/.test(c) ? ['BRUNO', B] : ['ELENA', A], x = {cloud:c, video:[await video(A.P, 'ctxSez'), await video(B.P, 'ctxSez')], avvisi_Elena:await avvisi(A.P), avvisi_Bruno:await avvisi(B.P), versioni:versioni(m.db)};
  if(perde){ x.perde = perde[0]; x.recuperabile = inVersioni(m.db, 'TESTO DI ' + perde[0]); x.chi_perde_lo_sa = (await avvisi(perde[1].P)).some(t => /stessa cosa|sostituit|Versioni/.test(t)); } await chiudi(A, B);
  return esito(!!perde && (!x.recuperabile || !x.chi_perde_lo_sa), 'il testo che perde si recupera e chi l’ha scritto lo viene a sapere', x); });
if(vuole('b')) await ripeti('S3b come sopra, ma Elena scrive in un altro campo mentre l’app unisce: l’avviso di conflitto arriva ancora?', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno); for(const w of [A, B]) await vai(w.P, '1a', '', 'ctx');
  let su = 0; m.rete.set(B.P, r => eUpd(r) ? {poi:() => { su = 1; }} : null); await scrivi(B.P, 'ctxSez', ' TESTO DI BRUNO'); await aspetta(() => /BRUNO/.test(PP(m.db).ctxSez), 15000, 20);
  let via = 0; m.rete.set(A.P, r => eUpd(r) && !via ? {prima:2500, quando:() => { via = Date.now(); }} : {prima:80}); await scrivi(A.P, 'ctxSez', ' TESTO DI ELENA');
  if(!await aspetta(() => via, 25000, 20)) return esito(null, '', 'unione non partita'); await scrivi(A.P, 'ctxTerr', ' altro', {d:60}); await sleep(6000); await quieto([A, B], 30000);
  const x = {cloud:PP(m.db).ctxSez, altro:PP(m.db).ctxTerr, avvisi_Elena:await avvisi(A.P), avvisi_Bruno:await avvisi(B.P), versioni:versioni(m.db), recuperabile:inVersioni(m.db, 'TESTO DI BRUNO')}; await chiudi(A, B);
  return esito(!x.avvisi_Elena.some(t => /stessa cosa/.test(t)), 'almeno chi ha «vinto» viene avvisato, come prima', x); });
if(vuole('c')) await ripeti('S3c tre persone nello stesso momento, campi diversi e uno in comune', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno), C = await entra(m, m.carla), W = [A, B, C]; for(const w of W){ await vai(w.P, '1a', '', 'ctx'); m.rete.set(w.P, () => ({prima:120 + Math.random() * 200})); }
  await Promise.all([scrivi(A.P, 'sedeVia', 'ELENA-1', {d:60}), scrivi(B.P, 'sedeCitta', 'BRUNO-1', {d:60}), scrivi(C.P, 'sedeSito', 'CARLA-1', {d:60})]); await sleep(1500);
  await Promise.all([scrivi(A.P, 'ctxTerr', 'ELENA-2', {d:60}), scrivi(B.P, 'ctxSez', 'BRUNO-2', {d:60}), scrivi(C.P, 'sedeSocial', 'CARLA-2', {d:60})]); await quieto(W, 60000); await sleep(3000);
  const p = PP(m.db), k = {sedeVia:'ELENA-1', sedeCitta:'BRUNO-1', sedeSito:'CARLA-1', ctxTerr:'ELENA-2', ctxSez:'BRUNO-2', sedeSocial:'CARLA-2'}, persi = Object.keys(k).filter(q => !String(p[q] || '').includes(k[q])), x = {persi, valori:Object.keys(k).map(q => p[q])}; for(const w of W) x[w.P.__nome] = (await avvisi(w.P)).length; await chiudi(...W);
  return esito(persi.length > 0, 'sei testi su sei nel cloud', x); });
await fine();
