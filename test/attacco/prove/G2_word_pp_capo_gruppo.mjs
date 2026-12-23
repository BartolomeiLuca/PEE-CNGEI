// G2 · PP del Capo Gruppo: un segno diverso in ogni campo, poi il Word completo. Il segno c'è? È nella Sezione giusta?
import fs from 'fs'; import { createRequire } from 'module';
import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs';
const require = createRequire('/home/claude/work/libs/'); const JSZip = require('jszip'); await avvia();
const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
await ripeti('G2 Word del PP del Capo Gruppo', async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2; let i = 0; const M = {}; const T = (sez, e) => { const k = 'SEGNO' + String(++i).padStart(3, '0') + 'X'; M[k] = [sez, e]; return k; };
  Object.keys(c.analisi).forEach(r => { c.analisi[r] = {pos:T(1, r + ' positivi'), nec:T(1, r + ' necessità')}; }); ['E', 'F', 'G', 'S', 'T'].forEach(e => { c.scelte[e] = {nec:(c.scelte[e] || {nec:[]}).nec, spieg:T(1, e + ' spiegazione')}; });
  const oE = c.obiettivi.find(o => o.ent === 'E'), oF = c.obiettivi.find(o => o.ent === 'F'); delete oF.idr[2];
  [oE, oF].forEach(o => { o.idr = [1, 2, 3, 4, 5].map(k => ({id:o.id + 'k' + k, testo:T(2, o.ent + ' indicatore ' + k), data:'2027-05-1' + k})); });
  const br = f => ({L:T(3, f + ' L'), E:T(3, f + ' E'), R:T(3, f + ' R')});
  const att = n => ({id:'at' + n, titolo:T(3, 'attività ' + n + ' titolo'), rivolta:['L', 'E', 'R'], sinc:true, dal:'2026-11-10', persone:T(3, 'attività ' + n + ' persone'), strum:{L:['Gioco'], E:[], R:[]}, lancio:T(3, 'lancio ' + n), sviluppo:T(3, 'sviluppo ' + n), conclusione:T(3, 'conclusione ' + n), rielTipo:['cogn', 'emo'], riel:br('rielaborazione ' + n), obU:br('obiettivo Unità ' + n), verifica:T(3, 'esito atteso ' + n), chi:['cg'], ref:T(3, 'referente ' + n), ind:[T(3, 'indicatore attività ' + n)], pdgAz:''});
  const az = (n, kind) => ({id:'az' + n, pdgAz:'', testo:T(3, 'azione ' + n), kind, dal:'2026-12-01', al:'2027-01-15', persone:T(3, 'azione ' + n + ' persone'), rivolta:['L'], tr:{lancio:kind ? T(3, 'az lancio ' + n) : '', sviluppo:kind ? T(3, 'az sviluppo ' + n) : '', conclusione:kind ? T(3, 'az conclusione ' + n) : ''}, f:kind === 'form' ? {scopo:T(3, 'scopo'), gruppo:T(3, 'per chi'), dur:'90', mat:T(3, 'materiali'), att:T(3, 'attenzioni')} : {scopo:'', gruppo:'', dur:'', mat:'', att:''}});
  c.percorsi = [{id:'p1', tipo:'E', ob:oE.id, obTesto:'', attivita:[att(1), att(2)], car:{nuova:{val:'si', note:T(3, 'caratteristica nuova')}}}, {id:'p2', tipo:'A', ob:oF.id, obTesto:'', azioni:[az(1, ''), az(2, 'edu'), az(3, 'form')]}];
  ['at1', 'at2', 'az1', 'az2', 'az3'].forEach(k => { c.verifica[k] = {bene:T(4, k + ' bene'), migliorare:T(4, k + ' migliorare'), aggiustamenti:T(4, k + ' aggiustamenti')}; });
  [oE, oF].forEach(o => o.idr.forEach(x => { c.valutazione.idr[x.id] = {esito:'parz', note:T(5, 'nota esito ' + x.id)}; })); c.valutazione.compl = {E:T(5, 'valutazione E'), A:T(5, 'valutazione A')};
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP CG finto', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000);
  const [d] = await Promise.all([w.P.waitForEvent('download', {timeout:90000}), w.ev(() => { exportCgDocx('completo'); })]); const f = '/tmp/pp' + Date.now() + '.docx'; await d.saveAs(f); await w.ctx.close();
  const x = (await (await JSZip.loadAsync(fs.readFileSync(f))).file('word/document.xml').async('string')).replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '');
  const tag = [1, 2, 3, 4, 5].map(n => x.search(new RegExp('Sezione ' + n + ' — '))); const sezDi = p => tag.filter(t => t >= 0 && t <= p).length;
  const mancano = [], fuori = []; Object.keys(M).forEach(k => { const p = x.indexOf(k); if(p < 0) return mancano.push(M[k][1]); let q = p, ok = false; while(q >= 0){ if(sezDi(q) === M[k][0]) ok = true; q = x.indexOf(k, q + 1); } if(!ok) fuori.push(M[k][1]); });
  const s3 = x.slice(tag[2], tag[3]); const inS3 = [oE, oF].map(o => o.idr.filter(z => s3.includes(z.testo)).length + ' su ' + o.idr.length);
  const s13 = (/Sezione 3[^]*?Indicatori di risultato([^]*?)Attività 1/.exec(x) || [])[1];
  return {atteso:Object.keys(M).length + ' testi, tutti nel Word e nella loro Sezione', ottenuto:`mancano ${mancano.length} ${JSON.stringify(mancano)}; fuori posto ${fuori.length} ${JSON.stringify(fuori)}; Indicatori dell’Obiettivo ripetuti nella Sezione 3: ${inS3.join(' e ')}`, difetto:mancano.length + fuori.length > 0 || /^3 su 5/.test(inS3[0])};
});
await fine();
