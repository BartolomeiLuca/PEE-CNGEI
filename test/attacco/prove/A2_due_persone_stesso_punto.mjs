// A2 · Due persone cambiano lo stesso obiettivo. Chi perde il testo lo sa? Si recupera dallo Storico?
import { avvia, fine, ripeti, chi, utente, piano, membro, testoP, sleep, FakeDB } from '../lib.mjs';
await avvia();
await ripeti('A2 due persone sullo stesso obiettivo', async () => {
  const db = new FakeDB(); const a = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), b = utente(db, 'bruno@x.it', 'Bruno Finto', 'vcg');
  const p = piano(db, a); p.data.obiettivi = [{id:'o1', testo:'Testo di partenza', aree:[]}]; membro(db, p, b, 'cotitolare');
  const A = await chi(db, a), B = await chi(db, b);
  for(const w of [A, B]){ await w.ev(() => pnOpen('p1')); } await sleep(1500);
  for(const w of [A, B]){ await w.ev(() => { pnSez('obi'); PN.open.o1 = true; pnRender(); }); } await sleep(400);
  // Bruno inizia a scrivere (modifica in sospeso), poi Anna salva prima di lui
  await A.P.fill('#pn-obt-o1', 'Testo scritto da ANNA'); await sleep(900);
  await B.P.fill('#pn-obt-o1', 'Testo scritto da BRUNO'); await sleep(5000);
  const nelDb = JSON.parse(testoP(db)).obiettivi[0].testo;
  const storico = db.t.pee_piani_versioni.map(v => v.motivo + ':' + ((v.data.obiettivi || [])[0] || {}).testo);
  const avviso = await B.ev(() => [...document.querySelectorAll('.toast,.cl-toast,#cl-toast,[role=status]')].map(e => e.textContent.trim()).filter(t => /unito/.test(t)).join(' | '));
  const perso = nelDb === 'Testo scritto da ANNA' ? 'BRUNO' : 'ANNA'; const recuperabile = storico.some(s => s.includes(perso));
  await A.ctx.close(); await B.ctx.close();
  return {atteso:'il testo che perde resta nello Storico e l’avviso dice di controllare i punti toccati da entrambe', ottenuto:`nel Piano «${nelDb}» · Storico: ${JSON.stringify(storico)} · avviso: «${avviso}»`, difetto:!recuperabile};
});
await fine();
