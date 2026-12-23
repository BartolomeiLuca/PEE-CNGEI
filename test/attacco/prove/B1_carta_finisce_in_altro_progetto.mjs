// B1 · La Carta consegnata si aggiorna da sola in sottofondo. Se intanto apro un altro progetto, la Carta finisce nel progetto sbagliato?
import { avvia, fine, ripeti, chi, mondoCarta, sleep } from '../lib.mjs';
await avvia();
await ripeti('B1 aggiornamento in sottofondo e cambio di progetto', async i => {
  const {db, cu} = mondoCarta(); const A = db.t.pee_archivi[0];
  db.t.pee_archivi.push({id:'a2', user_id:cu.id, anno:2026, titolo:'Il mio Progetto Personale', meta:{mode:'giovani', fascia:'E', tipo:'PP', nome:'PP'}, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z', data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Altra', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', annoScout:'2026-27', pp:{}}}});
  const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(3500);
  await w.ev(() => shCdU()); await sleep(1800); await w.ev(() => { scheda.cdu = scheda.cdu || {v:2, b:{}, s:{}, n:{}, r:{}}; scheda.cdu.b = Object.assign({}, scheda.cdu.b, {b7r:'RICHIESTA DEL REPARTO'}); saveDataDebounced(); }); await sleep(1500);
  await w.P.click('#cdu-go'); await sleep(1800);
  db.delay = 800; await w.ev(() => { scheda.pp.numTot = '25'; saveDataDebounced(); }); await sleep(3600 + i * 300);
  await w.ev(() => { shOpen('a2', 0); }).catch(() => {}); await sleep(9000); db.delay = 0; await sleep(3000);
  const a2 = JSON.stringify(db.t.pee_archivi.find(x => x.id === 'a2').data); const a1 = JSON.stringify(A.data);
  await w.ctx.close();
  return {atteso:'nel secondo progetto non compare la Carta del Reparto', ottenuto:`nel secondo progetto: ${/RICHIESTA DEL REPARTO/.test(a2)}; nel primo resta: ${/RICHIESTA DEL REPARTO/.test(a1)}, numeri aggiornati: ${/"numTot":"25"/.test(a1)}`, difetto:/RICHIESTA DEL REPARTO/.test(a2) || !/"numTot":"25"/.test(a1)};
});
await fine();
