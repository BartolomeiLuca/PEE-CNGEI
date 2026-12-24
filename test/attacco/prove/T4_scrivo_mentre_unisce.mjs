// T4 · Un'altra persona ha salvato: l'app unisce le due versioni. Se scrivo proprio in quei secondi (rete lenta), ciò che scrivo resta a video e arriva al cloud. Vale per tutte e due le versioni.
import { avvia, fine, ripeti, chi, mondoCarta, utente, piano, testoP, sleep, FakeDB, VER } from '../lib.mjs';
await avvia(); const R = (x, atteso) => ({atteso, ottenuto:JSON.stringify(x), difetto:x._valida ? Object.entries(x).some(([k, v]) => !/^_/.test(k) && v !== true) : null});
const scrivi = async (P, k, v) => { await P.keyboard.press('Shift'); await P.evaluate(([k, v]) => { scheda.pp[k] = v; saveDataDebounced(); }, [k, v]); };
const altra = (db, k, v) => { const a = db.t.pee_archivi.find(x => x.id === 'a1'); a.data = JSON.parse(JSON.stringify(a.data)); a.data.scheda.pp[k] = v; a.updated_at = new Date().toISOString(); };
for(const [nome, mia] of [['ho una modifica mia da unire', true], ['non ho modifiche mie: prendo quelle dell’altra', false]]) for(const dopo of [300, 1700, 3200])
await ripeti(`T4 ${nome}; scrivo ${dopo} ms dopo l’inizio`, async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); await w.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4500);
  if(mia){ altra(db, 'ctxTerr', 'DALL’ALTRA'); await scrivi(w.P, 'ctxSez', 'MIA PRIMA'); db.delay = 1300; }
  else { db.delay = 1300; altra(db, 'ctxTerr', 'DALL’ALTRA'); await w.ev(() => { clPollRemote(); }); }
  await w.ev(() => { const g = window.dbGet || dbGet; window.__m = 0; dbGet = async function(...a){ window.__m = window.__m || Date.now(); return g.apply(this, a); }; });
  let v = false; for(let i = 0; i < 200 && !v; i++){ await sleep(100); v = await w.ev(() => !!window.__m); }
  await sleep(dopo); const occ = await w.ev(() => CL.busy); await scrivi(w.P, 'numPatt', '9'); await sleep(16000); db.delay = 0; await sleep(6000);
  const p = db.t.pee_archivi.find(x => x.id === 'a1').data.scheda.pp, s = await w.ev(() => ({n:scheda.pp.numPatt, t:scheda.pp.ctxTerr, m:scheda.pp.ctxSez, d:CL.ctx.dirty, p:CL.pending})); await w.ctx.close();
  return R({_valida:v, _occupata:occ, mia_a_video:s.n === '9', mia_nel_cloud:p.numPatt === '9', altra_a_video:s.t === 'DALL’ALTRA', altra_nel_cloud:p.ctxTerr === 'DALL’ALTRA', prima_mia:!mia || (p.ctxSez === 'MIA PRIMA' && s.m === 'MIA PRIMA'), _fermo:[s.d, s.p]}, 'tutto vero'); });
if(VER !== 'uso') await ripeti('T4 Piano: scrivo mentre si mette da parte la copia prima di unire', async () => {
  const db = new FakeDB(), u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), p = piano(db, u); p.data.obiettivi = [{id:'o1', testo:'Base', aree:[]}, {id:'o2', testo:'', aree:[]}];
  const w = await chi(db, u); await w.ev(() => pnOpen('p1')); await sleep(1500); await w.ev(() => pnSez('obi')); await sleep(400); await w.ev(() => pnObTutti(true)); await sleep(400);
  await w.ev(() => { const v = PIANI.versione; window.__c = 0; PIANI.versione = async function(...a){ window.__c = 1; await new Promise(r => setTimeout(r, 2500)); return v.apply(this, a); }; });
  const r = db.t.pee_piani[0]; r.data = JSON.parse(JSON.stringify(r.data)); r.data.obiettivi[0].testo = 'Base cambiata da Bruno'; r.rev = (r.rev || 1) + 1; r.updated_at = new Date().toISOString();
  await w.P.click('#pn-obt-o1'); await w.P.keyboard.press('End'); await w.P.keyboard.type(' e Anna'); let v = false; for(let i = 0; i < 80 && !v; i++){ await sleep(100); v = await w.ev(() => !!window.__c); }
  await sleep(300); await w.P.fill('#pn-obt-o1', 'Base e Anna SCRITTO INTANTO', {timeout:1500}).catch(() => {}); const messo = await w.ev(() => PN.d.obiettivi[0].testo); await sleep(12000);
  const db2 = JSON.parse(testoP(db)).obiettivi, vd = await w.ev(() => PN.d.obiettivi.map(o => o.testo)); await w.ctx.close(); return R({_valida:v && /INTANTO/.test(messo), cloud:/INTANTO/.test(db2[0].testo), video:/INTANTO/.test(vd[0]), _t:[vd, db2.map(o => o.testo)]}, 'tutto vero'); });
await fine();
