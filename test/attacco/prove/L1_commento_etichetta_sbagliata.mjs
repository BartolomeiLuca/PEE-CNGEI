// L1 · Revisione del PP del Capo Gruppo: il commento del revisore su un Obiettivo. In lista chi ha scritto legge lo stesso numero di «Priorità» che il revisore vede nel Word? E il salto porta alla scheda giusta?
//      Situazione normale: per la Minima Entità c'è ancora la scheda vuota creata dall'app e sotto un Obiettivo scritto.
import fs from 'fs'; import { createRequire } from 'module'; import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia();
const JSZip = createRequire('/home/claude/work/libs/')('jszip'); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
await ripeti('L1 numero di Priorità diverso tra Word del revisore e lista di chi ha scritto', async () => {
  const db = new FakeDB(); db.sql14 = true; const u = utente(db, 'anna@x.it', 'Anna Finta', 'cg'); const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2;
  const F = c.obiettivi.find(o => o.ent === 'F'); F.prio = ''; const sec = JSON.parse(JSON.stringify(F)); sec.id = 'xF2'; sec.testo = 'SECONDO OBIETTIVO SCRITTO'; sec.idr = sec.idr.map((x, i) => Object.assign({}, x, {id:'xF2i' + i}));
  c.obiettivi = c.obiettivi.filter(o => o.ent !== 'F').concat([{id:'xF0', ent:'F', nec:'', testo:'', prio:'', pdg:'', pee:null, anni:['2026-27'], idr:[{id:'v1', testo:'', data:''}]}, F, sec]);
  db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'PP', meta:JSON.parse(JSON.stringify(D.metaPP)), data, created_at:'2026-09-20T10:00:00Z', updated_at:'2026-10-01T10:00:00Z'});
  const w = await chi(db, u); await w.ev(() => { shOpen('c1', 0); }).catch(() => {}); await sleep(4000);
  const [d] = await Promise.all([w.P.waitForEvent('download', {timeout:90000}), w.ev(() => { exportCgDocx('parziale'); })]); const f = '/tmp/l1' + Date.now() + '.docx'; await d.saveAs(f);
  const x = (await (await JSZip.loadAsync(fs.readFileSync(f))).file('word/document.xml').async('string'));
  const pz = x.split('pee_ob_').slice(1).map(s => [s.slice(0, s.indexOf('"')), (/Priorità \d+/.exec(s.replace(/<[^>]+>/g, '')) || [])[0]]).filter(z => /^xF/.test(z[0]));
  const lista = await w.ev(ids => ids.map(i => [i, cgKeyLab('ob_' + i)]), pz.map(z => z[0])); await w.ctx.close();
  const dif = pz.filter((z, i) => z[1] !== lista[i][1]);
  return {atteso:'stesso numero nei due posti', ottenuto:`nel Word del revisore ${JSON.stringify(pz)}; nella lista di chi ha scritto ${JSON.stringify(lista)}`, difetto:!pz.length ? null : dif.length > 0};
});
await fine();
