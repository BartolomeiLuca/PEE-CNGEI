// 1/12: titolo dell'evento non schiacciato (blocco titolo `flex:1 1 260px`) a tutte le larghezze, iPad in orizzontale compreso
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const engine = process.argv[2] || 'chromium';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine); const db = new FakeDB();
const u = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
const pa = await person(br, db); const P = pa.page, ev = (f, a) => P.evaluate(f, a); const errs = []; P.on('pageerror', x => errs.push(x.message));
await P.clock.setFixedTime(new Date('2026-12-10T10:00:00+01:00')); await loginAs(P, base, u); await sleep(2500);
await ev(() => exStart()); await sleep(3000);
await ev(() => { shSec('usc'); }); await sleep(900);
await ev(() => uscNewStart()); await sleep(400);
await P.fill('#usc-new-t', 'Riunione di prova');
await P.fill('#usc-new-d1', '2026-12-15'); await P.locator('#usc-new-d1').dispatchEvent('change'); await sleep(200);
await P.locator('button', {hasText:'Crea l’uscita'}).click(); await sleep(1200);
for(const w of [390, 600, 700, 768, 812, 900, 1024, 1100, 1180, 1280, 1440]){
  await P.setViewportSize({width:w, height:900}); await sleep(500); await ev(() => uscRe()); await sleep(900);
  const r = await ev(() => { const f = document.querySelector('.usc-hrow>div:first-child'); const t = document.querySelector('.usc-hero .usc-title'); return f && t ? [Math.round(f.getBoundingClientRect().width), Math.round(t.getBoundingClientRect().width), Math.round(f.getBoundingClientRect().height)] : null; });
  ok(r && r[0] >= Math.min(240, w - 80) && r[1] <= r[0] + 2, 'larghezza ' + w + ': blocco titolo largo ' + (r && r[0]) + ' px (titolo ' + (r && r[1]) + '), alto ' + (r && r[2]) + ' px');
}
ok(errs.length === 0, 'nessun errore JS ' + errs.join('|'));
summary(); process.exit(0);
