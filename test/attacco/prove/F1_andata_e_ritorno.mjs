// F1 · Dati vecchi: un progetto ricco nato nella versione in uso → aperto, sfogliato e salvato nella nuova → riaperto e salvato nella vecchia. Sparisce qualcosa?
// F2 · Lo stesso per un Piano di Gruppo e per il PP del Capo Gruppo (che nella versione in uso non esiste): i campi nuovi sopravvivono a un salvataggio fatto con la vecchia?
import fs from 'fs';
import { avvia, fine, ripeti, chi, utente, piano, sleep, FakeDB, base } from '../lib.mjs';
await avvia();
const foglie = (o, p = '', out = {}) => { if(o && typeof o === 'object'){ const K = Object.keys(o); if(!K.length) out[p] = JSON.stringify(o); K.forEach(k => foglie(o[k], p + '/' + k, out)); } else out[p] = JSON.stringify(o); return out; };
const vuoto = v => v === undefined || v === '""' || v === '[]' || v === '{}' || v === 'null' || v === 'false' || v === '0';
const perse = (a, b) => { const A = foglie(a), B = foglie(b); return Object.keys(A).filter(k => !/^\/ts$/.test(k) && !vuoto(A[k]) && B[k] !== A[k]).map(k => k + ': ' + String(A[k]).slice(0, 60) + ' → ' + String(B[k]).slice(0, 60)); };
const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
for(const [kind, f] of [['PE', 'E'], ['PE', 'L'], ['PP', 'R']]) await ripeti('F1 andata e ritorno ' + kind + ' Branca ' + f, async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'elena@x.it', 'Elena Finta', 'cu', f);
  const v = await chi(db, u, 'uso');
  const ricco = await v.ev(([kind, f]) => { window.saveDataDebounced = () => {}; exReset(); MODE = 'giovani'; FASCIA = f; window._exKind = kind; if(kind === 'PP') exBuildPP(f); else exBuild(f); saveData(true); return JSON.parse(localStorage.getItem(LSK)); }, [kind, f]).catch(e => ({err:String(e)}));
  if(ricco.err || !ricco.scheda) return {difetto:null, ottenuto:JSON.stringify(ricco).slice(0, 300)};
  await v.ctx.close(); delete ricco.scheda.esempio; const orig = JSON.parse(JSON.stringify(ricco));
  db.t.pee_archivi.length = 0; db.t.pee_archivi.push({id:'r1', user_id:u.id, anno:2026, titolo:'Progetto ricco finto', meta:{mode:'giovani', fascia:f, tipo:kind === 'PP' ? 'PP' : 'AN', nome:'Unità finta'}, data:ricco, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const dati = () => JSON.parse(JSON.stringify(db.t.pee_archivi.find(x => x.id === 'r1').data));
  const giro = async ver => { const w = await chi(db, u, ver); await w.ev(() => { shOpen('r1', 0); }).catch(() => {}); await sleep(4000);
    for(const p of ['0', '1', '2', '3', '4', '5', 'c', 'i']){ await w.ev(p => { try{ shPP(p); }catch(e){} }, p); await sleep(250); }
    await w.ev(() => { try{ shCdU(); }catch(e){} }); await sleep(400);
    await w.P.keyboard.press('Shift');   // l'app manda al cloud solo dopo un gesto vero
    await w.ev(v => { scheda.pp.ctxSez = String(scheda.pp.ctxSez || '') + ' [' + v + ']'; saveDataDebounced(); }, ver); await sleep(4500); const err = w.pa.errors.slice(0, 2); await w.ctx.close(); return err; };
  const e1 = await giro('nuova'); const d1 = dati(); const p1 = perse(orig, d1).filter(x => !/^\/scheda\/pp\/ctxSez/.test(x));
  const e2 = await giro('uso'); const d2 = dati(); const p2 = perse(d1, d2).filter(x => !/^\/scheda\/pp\/ctxSez/.test(x));
  const salv = /\[nuova\] \[uso\]/.test(d2.scheda.pp.ctxSez);
  return {atteso:'nessun valore perso o cambiato nei due passaggi', ottenuto:`${Object.keys(foglie(orig)).length} valori; salvataggi riusciti: ${salv}; persi nella nuova: ${p1.length} ${JSON.stringify(p1.slice(0, 6))}; persi tornando alla vecchia: ${p2.length} ${JSON.stringify(p2.slice(0, 6))}; errori pagina ${JSON.stringify(e1.concat(e2)).slice(0, 200)}`, difetto:!salv ? null : p1.length + p2.length > 0};
});
await ripeti('F2 Piano con campi nuovi salvato dalla vecchia', async () => {
  const db = new FakeDB(); const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const p = piano(db, u); p.data = JSON.parse(JSON.stringify(D.piano)); p.data.obiettivi[0].idr = [{id:'i1', testo:'Indicatore di risultato nuovo', data:'2027-05-01'}, {id:'i2', testo:'Secondo', data:''}];
  const o = JSON.parse(JSON.stringify(p.data));
  for(const ver of ['nuova', 'uso', 'nuova']){ const w = await chi(db, u, ver); await w.ev(() => pnOpen('p1')); await sleep(1500);
    for(const s of ['ana', 'obi', 'qua', 'ver', 'cal', 'del', 'pan']){ await w.ev(s => { try{ pnSez(s); }catch(e){} }, s); await sleep(200); }
    await w.ev(v => { PN.d.analisi[0].testo += ' [' + v + ']'; pnTouch(); }, ver); await sleep(2600); await w.ctx.close(); }
  const L = perse(o, p.data).filter(x => !/^\/(analisi\/0\/testo|titolareNome|sezione|gruppo)/.test(x)); const salv = /\[nuova\] \[uso\] \[nuova\]/.test(p.data.analisi[0].testo);
  return {atteso:'Indicatori di Risultato, indicatori delle azioni e Branche restano', ottenuto:`salvataggi ${salv}; persi ${L.length} ${JSON.stringify(L.slice(0, 5))}`, difetto:!salv ? null : L.length > 0};
});
await ripeti('F3 PP del Capo Gruppo aperto e salvato dalla vecchia', async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const data = JSON.parse(JSON.stringify(D.datiPP)); const o = JSON.parse(JSON.stringify(data));
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP CG finto', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u, 'uso'); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000); const vista = await w.ev(() => ({modo:MODE, tit:(document.querySelector('.sh-dh h1') || {}).textContent, pp:typeof isPPR}));
  await w.P.keyboard.press('Shift'); await w.ev(() => { scheda.pp.ctxSez = 'toccato dalla vecchia'; saveDataDebounced(); }); await sleep(3500); await w.ctx.close();
  const r = db.t.pee_archivi[0]; const L = perse(o, r.data);
  return {atteso:'nessun dato del PP sparisce', ottenuto:`vista ${JSON.stringify(vista)}; persi ${L.length} ${JSON.stringify(L.slice(0, 5))}; etichetta del progetto dopo: ${JSON.stringify(r.meta)}`, difetto:!/toccato/.test(JSON.stringify(r.data)) ? null : L.length > 0};
});
await fine();
