// A1 · Piano: scrivo mentre il salvataggio è in viaggio (rete a 700 ms) e poi mi fermo. Il testo resta a video con scritto «Salvato», ma arriva al database?
// RETE=250 → stessa prova con una rete normale
import { avvia, fine, ripeti, chi, utente, piano, testoP, sleep, FakeDB } from '../lib.mjs';
await avvia(); const RETE = +(process.env.RETE || 700);
await ripeti('A1 testo scritto durante un salvataggio del Piano', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg');
  const p = piano(db, u); p.data.obiettivi = [{id:'o1', testo:'', aree:[]}];
  const w = await chi(db, u); await w.ev(() => pnOpen('p1')); await sleep(1500); await w.ev(() => pnSez('obi')); await sleep(400);
  db.delay = RETE;
  await w.P.click('#pn-obt-o1'); await w.P.keyboard.type('Prima parte.');
  await sleep(1200 + Math.min(250, RETE * .4));                                // la pausa fa partire il salvataggio (1200 ms); siamo dentro i 700 ms di rete
  const durante = await w.ev(() => document.getElementById('pn-st').textContent);
  await w.P.keyboard.type(RETE < 500 ? '!' : ' Seconda parte.');
  await sleep(6000); db.delay = 0; await sleep(3000);
  const video = await w.ev(() => ({t:document.getElementById('pn-obt-o1').value, st:document.getElementById('pn-st').textContent}));
  await w.ev(() => pnBack()); await sleep(1200);              // esco dal Piano come farebbe una persona
  const nelDb = JSON.parse(testoP(db)).obiettivi[0].testo;
  await w.ev(() => pnOpen('p1')); await sleep(1500); const ri = await w.ev(() => PN.d.obiettivi[0].testo);
  await w.ctx.close();
  return {atteso:'nel database ciò che si vede a video', ottenuto:`durante=«${durante}» · a video «${video.t}», stato «${video.st}» · nel database «${nelDb}» · riaprendo «${ri}»`, difetto:nelDb !== video.t};
});
await fine();
