// D3 · Computer condiviso: chi rivede apre un giro di revisione (il documento contiene un nome finto), torna indietro ed esce dall'account. Il documento resta nel browser?
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia();
await ripeti('D3 documento di revisione nel browser dopo l’uscita', async () => {
  const db = new FakeDB(); const cu = utente(db, 'elena@x.it', 'Elena Finta', 'cu', 'E'), rv = utente(db, 'bruno@x.it', 'Bruno Revisore', 'for');
  const data = {v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Reparto finto', obs:{}, pris:{}, scheda:{annoScout:'2026-27', _userEditedA:{P_pos:true, P_neg:true}, pp:{nome:'Elena', branca:'E'}, osservazione:{P:{positivi:'Bene', necessita:'ZAIRA MINORENNEFINTA è in difficoltà', singoli:''}, C:{positivi:'', necessita:'', singoli:''}, S:{positivi:'', necessita:'', singoli:''}}}};
  db.t.pee_archivi.push({id:'a1', user_id:cu.id, anno:2026, titolo:'PP finto', meta:{mode:'giovani', fascia:'E', nome:'Reparto finto', pp:true}, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z', data});
  db.t.pee_giri.push({id:'gr1', archivio_id:'a1', owner_id:cu.id, owner_email:'elena@x.it', owner_nome:'Elena Finta', titolo:'PP finto', n:1, sezioni:[1,2], messaggio:'', data:JSON.parse(JSON.stringify(data)), meta:{mode:'giovani', fascia:'E', nome:'Reparto finto', pp:true}, created_at:'2026-10-01T10:00:00Z'});
  db.t.pee_giri_dest.push({id:'gd1', giro_id:'gr1', email:'bruno@x.it', ruolo:'revisore', visto_il:null, created_at:'2026-10-01T10:00:00Z'}); db.ammessi.push('bruno@x.it');
  const w = await chi(db, rv); await w.ev(() => { ppGiroApriQui('gr1'); }).catch(() => {}); await sleep(9000);
  const ch = () => { const f = s => Object.keys(s).filter(k => /MINORENNEFINTA/.test(s.getItem(k) || '')); return {ls:f(localStorage), ss:f(sessionStorage), doc:!!document.getElementById('rv-doc')}; };
  const dentro = await w.ev(ch); await w.ev(() => { try{ roExit(); }catch(e){} }).catch(() => {}); await sleep(3500); await w.ev(() => { try{ clLogout(); }catch(e){} }).catch(() => {}); await sleep(4000); const dopo = await w.ev(ch); await w.ctx.close();
  return {atteso:'dopo l’uscita nessuna chiave del browser contiene il nome', ottenuto:`dentro ${JSON.stringify(dentro)}; dopo l’uscita ${JSON.stringify(dopo)}`, difetto:!dentro.ls.some(k => /rvdoc2/.test(k)) ? null : dopo.ls.some(k => /rvdoc2/.test(k))};
});
await fine();
