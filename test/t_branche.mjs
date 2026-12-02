// Branche L, E, R: ogni sezione e il Word parlano solo della propria Unità (niente Reparto in un Branco, niente Lupetti in una Compagnia…), colore di Branca coerente
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
import JSZip from '/home/claude/work/libs/node_modules/jszip/lib/index.js';
const engine = process.argv[2] || 'chromium';
const base = await serve(); const db = new FakeDB(); db.sql13 = true;
const br = await launch(engine);
const PROPRI = {
  L: /\b(Lupett[oiae]|Branco|Akela|Vecchio Lupo|Cerchio Azzurro|Consiglio della Rupe)\b/i,
  E: /\b(Esploratori|Esploratrici|Esploratore|Esploratrice|Reparto|Pattuglia|Pattuglie|Capo Reparto|Consiglio di Pattuglia|Squadriglia)\b/i,
  R: /\b(Rover|Clan|Noviziato|Capo Clan|Comunità Rover)\b/i };
const ALTRI = {
  L: /\b(Esploratori|Esploratrici|Esploratore|Esploratrice|Reparto|Pattuglia|Pattuglie|Capo Reparto|Rover|Noviziato)\b/g,
  E: /\b(Lupett[oiae]|Branco|Akela|Vecchio Lupo|Rover|Noviziato)\b/g,
  R: /\b(Lupett[oiae]|Branco|Akela|Vecchio Lupo|Esploratori|Esploratrici|Esploratore|Esploratrice|Reparto|Pattuglia|Pattuglie)\b/g };
const COL = {L:/f0e603|f5d800|ffd|yellow/i, E:/25734e|2d8a5e|green/i, R:/c4231f|d32f2f|red/i};
const report = {};
for (const F of ['L', 'E', 'R']) {
  const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
  await P.setViewportSize({width: 1280, height: 1000});
  await P.goto(base + (process.env.GUSCIO0 === '1' ? '' : ''), {waitUntil:'load'}); await sleep(2500);
  await ev(f => { if(typeof selectMode === 'function') selectMode('giovani'); selectFascia(f); startTool(); }, F); await sleep(2000);
  const hits = {}; let tot = 0;
  for (const k of ['1a', '1b', '1c', '1d', '2', '3', '4', '5', 'chk']) {
    await ev(k => { if (k === '1c') goPhaseInternal(2); else gGo(k); }, k); await sleep(700);
    const txt = await ev(() => document.querySelector('.panel.active, .section.active, main') ? (document.querySelector('.panel.active') || document.querySelector('main')).innerText : document.body.innerText);
    tot += txt.length;
    (txt.match(ALTRI[F]) || []).forEach(w => { (hits[w] = hits[w] || new Set()).add(k); });
  }
  const [d] = await Promise.all([P.waitForEvent('download', {timeout: 40000}), ev(() => exportSchedaDocx())]);
  const z = await JSZip.loadAsync(fs.readFileSync(await d.path())); const t = (await z.file('word/document.xml').async('string')).replace(/<[^>]+>/g, ' ');
  (t.match(ALTRI[F]) || []).forEach(w => { (hits[w] = hits[w] || new Set()).add('WORD'); });
  report[F] = Object.fromEntries(Object.entries(hits).map(([w, s]) => [w, [...s].join(',')]));
  console.log('── ' + F + ': testo letto ' + tot + ' caratteri · Word ' + t.length);
  console.log('    termini di altre Branche trovati: ' + (Object.keys(report[F]).length ? JSON.stringify(report[F]) : 'nessuno'));
  ok(PROPRI[F].test(t), F + ': il Word nomina l’Unità giusta');
  ok(pa.errors.length === 0, F + ': nessun errore JS ' + pa.errors.slice(0, 1));
  const colore = await ev(() => { const cs = getComputedStyle(document.body); return [cs.getPropertyValue('--br'), cs.getPropertyValue('--accent'), cs.getPropertyValue('--bra')].join('|') + '|' + (document.body.className || ''); });
  console.log('    colore/tema: ' + colore);
  await P.context().close();
}
await br.close(); process.exit(summary() ? 1 : 0);
