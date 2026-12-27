// Ricontrollo del 27 dicembre · punti 10 (avviso solo a chi ha scritto), 13 (niente codici sullo schermo, solo anteprima), 14 (_sync fuori dal file con tutti i progetti).
import { avvia, fine, ripeti, mondo, mondoCarta, carta, chi, entra, vai, scrivi, sleep, PP, A1, aspetta, quieto, chiudi, esito, vuole, VER } from '../collaudo25/lib25.mjs';
import { apriCarta, campo } from '../revisione4/base.mjs';
await avvia();
const riq = P => P.evaluate(() => { const b = document.getElementById('cl-confbar'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; }).catch(() => '?');
if(vuole('a')) await ripeti('R4a Elena e Bruno scrivono nello stesso campo; Carla ha solo il progetto aperto', async () => {
  const m = mondo(), A = await entra(m, m.cu), B = await entra(m, m.bruno), C = await entra(m, m.carla); for(const w of [A, B, C]) await vai(w.P, '1a', '', 'ctx');
  await Promise.all([scrivi(A.P, 'ctxTerr', ' Questa è la frase lunga che scrive Elena senza fermarsi mai', {d:140}), (async () => { await sleep(500); await scrivi(B.P, 'ctxTerr', ' Testo di Bruno', {d:30}); })()]); await sleep(4000); await quieto([A, B, C], 60000); await sleep(4000);
  const vince = /Elena/.test(PP(m.db).ctxTerr) ? 'Elena' : 'Bruno', x = {cloud:PP(m.db).ctxTerr, vince, Elena:await riq(A.P), Bruno:await riq(B.P), Carla:await riq(C.P)}; await chiudi(A, B, C); const perde = vince === 'Elena' ? x.Bruno : x.Elena;
  return esito(!!x.Carla || !/tuo testo/i.test(perde), 'avviso a chi ha scritto, nessun avviso a Carla', x); });
if(vuole('b') && VER === 'nuova') await ripeti('R4b Carta: due dispositivi della stessa persona consegnano a poca distanza', async () => {
  const {db, cu} = mondoCarta(), T = await chi(db, cu), W = await chi(db, cu); await apriCarta(T); await apriCarta(W); const visti = [];
  await T.P.fill(campo, 'Testo dal telefono'); await sleep(300); await W.P.fill(campo, 'Testo dal computer'); await sleep(1200); const b = [T, W].map(w => w.P.click('#cdu-go', {timeout:8000}).catch(e => visti.push('clic: ' + String(e).slice(0, 60)))); await Promise.all(b);
  for(let i = 0; i < 60; i++){ for(const w of [T, W]){ const r = await riq(w.P); if(r && !visti.includes(r)) visti.push(r); } await sleep(500); }
  const x = {visti, gruppo:JSON.stringify(carta(db) || {}).match(/Testo dal \w+/g)}; await chiudi(T, W); return esito(visti.some(v => /[a-z0-9]{12,}/.test(v) && /\b(?=[a-z0-9]*\d[a-z]*\d)[a-z0-9]{12,}\b/.test(v)) || !x.gruppo, 'nessun codice nel riquadro', x); });
if(vuole('c')) await ripeti('R4c «Scarica tutti i miei progetti» dopo un salvataggio', async () => { const m = mondo(), A = await entra(m, m.cu); await vai(A.P, '1a', '', 'ctx'); await scrivi(A.P, 'ctxTerr', ' ciao'); await sleep(5000); const c = !!A1(m.db).data._sync;
  const [d] = await Promise.all([A.P.waitForEvent('download', {timeout:20000}), A.P.evaluate(() => clBackupAll())]); const fs = await import('fs'), t = fs.readFileSync(await d.path(), 'utf8'); await chiudi(A); return esito(/_sync/.test(t) || !/ ciao/.test(t) || !c, 'il testo c’è, _sync no', {nel_cloud_c_era:c, nel_file:/_sync/.test(t), testo:/ ciao/.test(t)}); });
await fine();
