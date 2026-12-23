// D1 · Computer condiviso: apro in sola lettura il progetto di un'Unità (con nomi di ragazzi finti), torno indietro ed esco dall'account. Che cosa resta nel browser?
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs';
await avvia();
await ripeti('D1 nomi di minori nel browser dopo l’uscita', async () => {
  const db = new FakeDB(); const cu = utente(db, 'elena@x.it', 'Elena Finta', 'cu', 'E'), cg = utente(db, 'anna@x.it', 'Anna Finta', 'cg');
  db.t.pee_archivi.push({id:'a1', user_id:cu.id, anno:2026, titolo:'Programmazione Reparto finto', meta:{mode:'giovani', fascia:'E', nome:'Reparto finto'}, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z',
    data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto finto', obs:{}, pris:{}, scheda:{annoScout:'2026-27', pp:{}, osservazione:{P:{positivi:'', necessita:'ZAIRA MINORENNEFINTA è in difficoltà'}}}}});
  db.t.pee_membri.push({id:'mm1', archivio_id:'a1', owner_id:cu.id, owner_email:'elena@x.it', email:'anna@x.it', ruolo:'lettore', visto_il:'2026-10-26T10:00:00Z', created_at:'2026-09-20T10:00:00Z'});
  const w = await chi(db, cg);
  const aperto = 'sola lettura (clOpenShared)'; await w.ev(() => { clOpenShared('a1'); }).catch(() => {}); await sleep(3500);
  const dentro = await w.ev(() => ({bro:!!window.BRO, ls:Object.keys(localStorage).filter(k => /MINORENNEFINTA/.test(localStorage.getItem(k) || '')), ss:Object.keys(sessionStorage).filter(k => /MINORENNEFINTA/.test(sessionStorage.getItem(k) || ''))}));
  // «Torna al mio lavoro» (chiudo la sola lettura), poi uscita vera, con la stessa funzione del pulsante «Esci»
  await w.ev(() => { try{ roExit(); }catch(e){} }).catch(() => {}); await sleep(3000);
  await w.ev(() => { try{ clLogout(); }catch(e){} }).catch(() => {}); await sleep(3500);
  const dopo = await w.ev(() => ({utente:localStorage.getItem('fake_sb_session'), bro:!!window.BRO, ls:Object.keys(localStorage).filter(k => /MINORENNEFINTA/.test(localStorage.getItem(k) || '')), ss:Object.keys(sessionStorage).filter(k => /MINORENNEFINTA/.test(sessionStorage.getItem(k) || ''))}));
  await w.ctx.close();
  return {atteso:'dopo l’uscita nessuna chiave del browser contiene il nome', ottenuto:`aperto con ${aperto}; dentro ${JSON.stringify(dentro)}; dopo l’uscita ${JSON.stringify(dopo)}`, difetto:!dentro.ls.length ? null : dopo.ls.length + dopo.ss.length > 0};
});
await fine();
