// (nel Word le emoji si tolgono per scelta: non si contano) G1 · Piano: metto un segno diverso in ogni campo scrivibile, scarico Word ed Excel e cerco i segni uno per uno.
import fs from 'fs'; import { createRequire } from 'module';
import { avvia, fine, ripeti, chi, utente, piano, sleep, FakeDB, VER } from '../lib.mjs';
const require = createRequire('/home/claude/work/libs/'); const JSZip = require('jszip');
await avvia(); const testo = async f => { const z = await JSZip.loadAsync(fs.readFileSync(f)); let t = ''; for(const n of Object.keys(z.files)) if(/\.xml$/.test(n)) t += (await z.file(n).async('string')).replace(/<[^>]+>/g, '') + '\n'; return t; };
const N = VER === 'nuova';
export const riempi = d => { let i = 0; const M = {}; const T = e => { const k = 'SEGNO' + String(++i).padStart(3, '0') + 'X'; M[k] = e; return k; };
  d.analisi = [{id:'an1', titolo:T('analisi: titolo'), testo:T('analisi: testo') + ' con <maggiore> & «virgolette» 😀\nseconda riga ' + T('analisi: seconda riga')}];
  d.obiettivi = [1, 2].map(n => Object.assign({id:'o' + n, testo:'Obiettivo ' + 'lungo '.repeat(20) + T('obiettivo ' + n + ': testo'), aree:['educativa'], origine:n === 1 ? 'proprio' : '', rif:T('obiettivo ' + n + ': a quale obiettivo risponde' + (n === 2 ? ' (senza «Da dove viene»)' : '')), ricadute:true, indirizzi:[]}, N ? {idr:[1, 2, 3, 4, 5, 6].map(k => ({id:'i' + n + k, testo:T('obiettivo ' + n + ': Indicatore di Risultato ' + k), data:'2027-05-0' + k}))} : {}));
  d.azioni = [1, 2, 3].map(n => { const ind = N ? [1, 2, 3, 4, 5, 6].map(k => T('azione ' + n + ': indicatore ' + k)) : [T('azione ' + n + ': indicatore')]; return Object.assign({id:'z' + n, ob:n < 3 ? 'o1' : 'o2', testo:T('azione ' + n + ': testo'), inizio:1, verifica:'ogni', chi:['unita'], ref:T('azione ' + n + ': referente'), stato:'da_iniziare', genitori:true, tipo:'una', mese:'2027-03', indicatore:ind[0]}, N ? {indicatori:ind.map((t, k) => ({id:'q' + n + k, testo:t})), branche:['L', 'E']} : {}); });
  d.tappe = [{id:'t1', anno:1, tipo:'meta', data:'2027-02-01', fatta:true, note:T('verifica: cosa è emerso')}]; d.spunti = [{id:'s1', da:T('spunto: da chi'), testo:T('spunto: testo')}]; d.uniti = [{id:'u1', testo:T('obiettivi uniti: nota')}];
  return M; };
await ripeti('G1 Word ed Excel del Piano', async () => {
  const db = new FakeDB(); db.sqlLettura = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const p = piano(db, u, {stato:'deliberato'}); const M = riempi(p.data); p.data.delibera = {data:'2026-12-01', luogo:'Sede SEGNODELIBERA'};
  db.t.pee_piani_risposte = N ? [{id:'r1', piano_id:'p1', azione_id:'z1', branca:'L', stato:'fatta', attivita:'SEGNORISPOSTA', quando:'2027-03-03', motivo:'', autore_nome:'x', updated_at:'2026-12-01'}] : [];
  const w = await chi(db, u); await w.ev(() => pnOpen('p1')); await sleep(2000);
  const giu = async f => { const [d] = await Promise.all([w.P.waitForEvent('download', {timeout:90000}), w.ev(f)]); const p = '/tmp/' + VER + Date.now() + '.bin'; await d.saveAs(p); return testo(p); };
  const word = await giu(() => { pnScarica(); }), xls = await giu(() => { pnQExcel(); });
  await w.ctx.close();
  const mW = Object.keys(M).filter(k => !word.includes(k)).map(k => M[k]), mX = Object.keys(M).filter(k => !xls.includes(k)).map(k => M[k]);
  const extra = [/&lt;maggiore&gt;/.test(word), /😀/.test(word), /SEGNODELIBERA/.test(word), !N || /SEGNORISPOSTA/.test(word), !N || /SEGNORISPOSTA/.test(xls)];
  return {atteso:'ogni testo scritto è nel Word (e nell’Excel ciò che riguarda azioni e obiettivi)', ottenuto:`nel Word mancano ${mW.length}: ${JSON.stringify(mW)} · nell’Excel mancano ${mX.length}: ${JSON.stringify(mX)} · simboli, delibera, risposte delle Branche ${JSON.stringify(extra)}`, difetto:mW.length > 0 || mX.some(x => /^(obiettivo|azione)/.test(x)) || extra.filter((_, i) => i !== 1).includes(false)};
});
await fine();
