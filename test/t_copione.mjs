// «Copione del tutorial» — Capo Unità: giro di tutte le pagine del progetto annuale (PEE) con controlli su ognuna e uno screenshot per pagina.
// Uso: node t_copione.mjs [chromium|webkit|firefox] [larghezza] [altezza]   (screenshot in /tmp/real/tour_<motore>_<larghezza>/)
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
const engine = process.argv[2] || 'chromium', W = +process.argv[3] || 1440, H = +process.argv[4] || 900;
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const out = `/tmp/real/tour_${engine}_${W}`; fs.mkdirSync(out, {recursive:true});
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const pa = await person(br, db, {ctx:{viewport:{width:W, height:H}}}); const P = pa.page; const ev = (f, a) => P.evaluate(f, a);
const cons = []; P.on('console', m => { if(m.type() === 'error') cons.push(m.text().slice(0, 200)); });
await loginAs(P, base, A); await sleep(2000);
// ── 1. nuovo progetto (esempio compilato: serve per vedere tutte le pagine piene) ──
await ev(() => exStart('AN')); await sleep(3500);
ok(await ev(() => !!document.querySelector('.sh-dh, main, #main-app')), 'progetto di esempio aperto');
// ── 2. giro delle pagine del menu ──
const GRUPPI = ['Dashboard', 'Capire', 'Osservare', 'Progettare', 'Realizzare', 'Misurare', 'Conservare', 'Condividere'];
let tot = 0; const visti = new Set();
for(const g of GRUPPI){
  if(g !== 'Dashboard'){ await ev(g => { const b = [...document.querySelectorAll('button.sh-sg')].find(x => x.textContent.trim() === g); if(b && b.getAttribute('aria-expanded') !== 'true') b.click(); }, g); await sleep(400); }
  const voci = await ev(() => [...document.querySelectorAll('button.sh-si[data-id]')].filter(b => b.offsetParent).map(b => ({id:b.dataset.id, t:b.textContent.trim().replace(/\s+/g, ' '), go:(b.getAttribute('onclick') || '').replace(/^shDrawer\(false\);/, '')})).filter(v => v.go));
  for(const v of voci){
    if(visti.has(v.id)) continue; visti.add(v.id); tot++;
    const before = cons.length, errBefore = pa.errors.length;
    try{ await ev(go => { (0, eval)(go); }, v.go); }catch(e){ ok(false, g + ' › ' + v.t + ': non si apre (' + String(e).slice(0, 100) + ')'); continue; }
    await sleep(900);
    // la «pagina della citazione» (tra una fase e l'altra) copre tutto: si prosegue come farebbe chi usa l'app
    if(await ev(() => !!document.getElementById('citation-overlay'))){ await P.locator('#citation-overlay .citation-btn').click().catch(() => {}); await sleep(900); (v.cit = true); }
    const r = await ev(() => { const t = (document.querySelector('main') || document.body).innerText.trim(); return {len:t.length, bad:(t.match(/undefined|NaN|\[object Object\]/g) || []).slice(0, 3), ovx:document.documentElement.scrollWidth - innerWidth, ovEl:[...document.querySelectorAll('main *')].filter(x => x.offsetParent && x.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(x).position !== 'fixed' && (() => { for(let e = x.parentElement; e && e !== document.body; e = e.parentElement){ const o = getComputedStyle(e).overflowX; if(o === 'auto' || o === 'scroll' || o === 'hidden') return false; } return true; })()).length}; });
    await P.screenshot({path: `${out}/${g}_${v.id.replace(/[^\w-]/g, '_')}.png`}).catch(() => {});
    ok(r.len > 60 && !r.bad.length && r.ovx <= 1 && r.ovEl === 0 && pa.errors.length === errBefore && cons.length === before,
      `${g} › ${v.t}${v.cit ? ' (dopo la citazione)' : ''}: pagina piena, senza «undefined/NaN», senza scorrimento laterale, senza errori (testo ${r.len}${r.bad.length ? ', ' + r.bad : ''}${r.ovx > 1 ? ', largh. +' + r.ovx : ''}${r.ovEl ? ', ' + r.ovEl + ' elementi fuori' : ''}${pa.errors.length > errBefore ? ', ERRORE PAGINA ' + pa.errors.slice(errBefore).join('|').slice(0, 200) : ''}${cons.length > before ? ', CONSOLE: ' + cons.slice(before).join(' | ') : ''})`);
  }
}
ok(tot >= 25, 'pagine visitate: ' + tot);
await br.close(); process.exit(summary() ? 1 : 0);
