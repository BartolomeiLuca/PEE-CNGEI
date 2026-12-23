// K3 · Invio in revisione solo la «Prima consegna · Sezioni 1–3», ma nella Sezione 4 ho una bozza. Chi rivede la può leggere? A video? Con una richiesta diretta?
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia();
await ripeti('K3 bozza di Sezione non inviata', async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cu', 'E'), rv = utente(db, 'luca.bartolomei@cngei.it', 'Revisore finto', 'for'); db.ammessi.push('luca.bartolomei@cngei.it');
  const data = {v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'R', obs:{P1:5}, pris:{}, scheda:{tipoProgetto:'PP', annoScout:'2026-27', pp:{nome:'Anna Finta', mail:{area:'altoadriatico', tutorMail:'luca.bartolomei@cngei.it', cdsMail:'', cgMail:''}}, percorsiExtra:[{id:'P1', attivita:[{testo:'Attività finta', vBene:'', vMigl:'BOZZA-SEZIONE-QUATTRO', vAgg:''}]}]}};
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP finto', meta:{mode:'giovani', fascia:'E', tipo:'PP'}, data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); await w.ev(() => shPP('i')); await sleep(700); await w.ev(() => ppGiroForm(1)); await sleep(1500);
  await w.ev(() => { ppGiroDest(0, 'app', true); [0, 1, 2, 3].forEach(i => { try{ ppGiroDest(i, 'mail', false); }catch(e){} }); }); await sleep(1200); const det = await w.ev(() => (/Stai inviando:[^\n]*/.exec(document.getElementById('pp-giro-ov').innerText) || [''])[0]); await w.P.click('#pp-giro-go'); await sleep(5000); await w.ctx.close();
  const g = db.t.pee_giri[0]; if(!g) return {atteso:'', ottenuto:'giro non partito: ' + det, difetto:null};
  const r = await chi(db, rv); const diretta = await r.ev(async id => { const q = await CL.sb.from('pee_giri').select('data').eq('id', id).maybeSingle(); return JSON.stringify(q).includes('BOZZA-SEZIONE-QUATTRO'); }, g.id);
  await r.ev(id => { ppGiroApriQui(id); }, g.id).catch(() => {}); await sleep(9000); const video = await r.ev(() => ({doc:!!document.getElementById('rv-doc'), si:((document.getElementById('rv-doc') || {}).innerText || '').includes('BOZZA-SEZIONE-QUATTRO')})); await r.ctx.close();
  return {atteso:'la bozza della Sezione 4 non arriva a chi rivede', ottenuto:`modulo: «${det}»; sezioni inviate ${JSON.stringify(g.sezioni)}; con richiesta diretta la legge: ${diretta}; a video: ${JSON.stringify(video)}`, difetto:diretta || video.si}; });
await fine();
