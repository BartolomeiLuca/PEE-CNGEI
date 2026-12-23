// K1 · Revisione: premo «Invia in revisione» con la rete lenta; mentre aspetto tocco una casella del modulo e ripremo. Quanti giri partono?   K1b: doppio clic veloce.
import fs from 'fs'; import { avvia, fine, ripeti, chi, utente, piano, sleep, FakeDB, VER } from '../lib.mjs'; await avvia();
const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
for(const modo of ['doppio clic', 'casella toccata mentre invia']) for(const tipo of VER === 'nuova' ? ['PP Capo Unità', 'PP Capo Gruppo'] : ['PP Capo Unità']) await ripeti('K1 ' + modo + ' · ' + tipo, async () => {
  const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true; const CGp = tipo === 'PP Capo Gruppo'; const u = utente(db, 'anna@x.it', 'Anna Finta', CGp ? 'cg' : 'cu', CGp ? null : 'E'); db.addUser('luca.bartolomei@cngei.it', 'x', 'Revisore finto'); piano(db, u);
  const data = CGp ? JSON.parse(JSON.stringify(D.datiPP)) : {v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'R', obs:{P1:5}, pris:{}, scheda:{tipoProgetto:'PP', annoScout:'2026-27', pp:{nome:'Anna Finta'}}}; if(CGp) data.scheda.cg2.piano = {id:'p1', titolo:'P', stato:'bozza', obiettivi:[], cambi:[]};
  data.scheda.pp.mail = {area:'altoadriatico', tutorMail:'luca.bartolomei@cngei.it', cdsMail:'cds@x.it', cgMail:''};
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP finto', meta:CGp ? JSON.parse(JSON.stringify(D.metaPP)) : {mode:'giovani', fascia:'E', tipo:'PP'}, data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); await w.ev(() => shPP('i')); await sleep(700); await w.ev(() => ppGiroForm(1)); await sleep(1500);
  await w.ev(() => { ppGiroDest(0, 'app', true); [0, 1, 2, 3].forEach(i => { try{ ppGiroDest(i, 'mail', false); }catch(e){} }); }); await sleep(1200);
  db.delay = 1200; const go = '#pp-giro-go'; const c0 = await w.ev(() => { const b = document.getElementById('pp-giro-go'); return b ? b.textContent + '/' + b.disabled : 'manca'; });
  let ri = '';
  if(modo === 'doppio clic') await w.P.dblclick(go); else { await w.P.click(go); await sleep(500); await w.ev(() => { const c = [...document.querySelectorAll('#pp-giro-ov input[type=checkbox]')].find(x => /ppGiroSez/.test(x.getAttribute('onchange') || '')); if(c) c.click(); }); await sleep(200);
    ri = await w.ev(() => { const b = document.getElementById('pp-giro-go'); return b ? b.textContent + ' · spento: ' + b.disabled : 'manca'; }); await w.ev(() => { const b = document.getElementById('pp-giro-go'); if(b) b.click(); }); }
  await sleep(14000); db.delay = 0; await sleep(1500); const n = db.t.pee_giri.length; await w.ctx.close();
  return {atteso:'un solo giro', ottenuto:`pulsante prima ${c0}; durante l’invio «${ri}»; giri nel database: ${n} (numeri ${db.t.pee_giri.map(g => g.n)}); destinatari ${db.t.pee_giri_dest.length}`, difetto:n === 0 ? null : n > 1};
});
await fine();
