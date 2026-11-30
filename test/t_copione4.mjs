// «Giro completo, scelte e osservazioni» — Anna compila osservazione (24 percorsi), priorità, obiettivi, percorsi, verifica
// con clic veri e tastiera; poi: fotografia di ogni pagina PRIMA e DOPO ricarica dal cloud (testo + valori dei campi) e confronto.
// Cattura anche: errori di pagina, pagine che escono dalla larghezza, bottoni distruttivi mai premuti.
// Uso: node t_copione4.mjs [chromium|webkit|firefox] [larghezza] [altezza]
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
const engine = process.argv[2] || 'chromium', W = +process.argv[3] || 1280, H = +process.argv[4] || 800;
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/';
const out = `/tmp/real/scelte_${engine}_${W}`; fs.mkdirSync(out, {recursive:true});
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const pa = await person(br, db, {ctx:{viewport:{width:W, height:H}}}); const P = pa.page; await loginAs(P, base, A); await sleep(2000);
P.on('dialog', d => d.accept().catch(() => {}));
const ev = (f, a) => P.evaluate(f, a);
const citazione = async () => { for(let i = 0; i < 2; i++){ if(await ev(() => { return !!document.getElementById('citation-overlay'); })){ await P.locator('#citation-overlay .citation-btn').first().click({timeout:2000}).catch(() => {}); await sleep(600); } } };
const go = async g => { await ev(g => { try{ shDrawer(false); }catch(e){} (0, eval)(g); }, g); await sleep(700); await citazione(); };

await ev(() => shNew('AN')); await sleep(2500);
await P.getByPlaceholder(/Kontiki/).fill('Reparto Scelte');
await P.locator('button:visible', {hasText:'Crea il progetto'}).first().click(); await sleep(3500); await citazione();
const prj = () => db.t.pee_archivi.find(r => r.user_id === A.id); const pid = (prj() || {}).id; ok(!!pid, 'progetto creato');

// ── Osservare: 24 percorsi, un livello a testa (clic vero sui bottoni) ──
let nObs = 0; const livelli = [1, 2, 3, 4, 5];
for(const [amb, pg] of [['P', "shSub('1b','P')"], ['C', "shSub('1b','C')"], ['S', "shSub('1b','S')"]]){
  await go(pg);
  const ids = await ev(a => [...document.querySelectorAll('main [id^="card-' + a + '"]')].map(c => c.id.replace('card-', '')), amb);
  for(const [i, id] of ids.entries()){
    await ev(id => { const c = document.getElementById('card-' + id); if(c && !c.classList.contains('expanded')) toggleCard(id); }, id);
    const lv = livelli[i % livelli.length];
    const b = P.locator(`#card-${id} button[onclick="setObs('${id}',${lv})"]`).first();
    try{ await b.scrollIntoViewIfNeeded({timeout:1500}); await b.click({timeout:1500}); nObs++; }catch(e){ console.log('  nota: non riesco a cliccare', id, lv); }
  }
}
ok(nObs === 24, 'osservati con clic vero ' + nObs + ' percorsi su 24');
await go("shSub('1b','P')");
ok(await ev(() => /\b8\s*\/\s*8\s+osservati/.test(document.querySelector('main').innerText)), 'Personale: 8 / 8 osservati');
await go("shSub('1c','')");
ok(await ev(() => document.querySelector('main').innerText.length > 300), 'Lettura del gruppo si apre con i dati dell’osservazione');

// ── Priorità: una per ambito, max 3 ──
await go("shSub('1d','')");
const sceltePri = async () => { console.log('  pri-item visibili:', await P.locator('.pri-item:visible').count(), 'totali', await P.locator('.pri-item').count()); for(const a of ['P', 'C', 'S']){ const it = P.locator(`.pri-item[id^="pri-${a}"]:visible`).first(); await it.click({timeout:2000}).catch(e => console.log('  click pri err', a, String(e).slice(0, 300))); await sleep(250); console.log('  dopo clic', a, await ev(() => JSON.stringify({sel:document.querySelectorAll('.pri-item.sel').length, pris:Object.keys(pris).filter(k => pris[k])}))); } };
await sceltePri();
let nSel = await ev(() => document.querySelectorAll('.pri-item.sel').length); ok(nSel === 3, 'priorità: 3 selezionate, una per ambito (' + nSel + ')');
await P.locator('.pri-item[id^="pri-P"]:visible').nth(1).click({timeout:2000}).catch(() => {}); await sleep(300);
nSel = await ev(() => document.querySelectorAll('.pri-item.sel').length); const selP = await ev(() => [...document.querySelectorAll('.pri-item.sel')].filter(e => e.id.startsWith('pri-P')).length);
ok(nSel <= 3 && selP <= 1, 'priorità: una seconda nello stesso ambito non ne aggiunge una quarta (tot ' + nSel + ', P ' + selP + ')');
const priPre = await ev(() => [...document.querySelectorAll('.pri-item.sel')].map(e => e.id).sort().join(','));

// ── fotografia/interazione generica di ogni pagina ──
const pagine = new Map();
for(const g of await ev(() => [...document.querySelectorAll('button.sh-sg')].map((_, i) => i))){
  await ev(i => document.querySelectorAll('button.sh-sg')[i].click(), g);
  for(const p of await ev(() => [...document.querySelectorAll('button.sh-si')].map(b => ({id:b.dataset.id, go:(b.getAttribute('onclick') || '').replace(/^shDrawer\(false\);?/, '')})))) pagine.set(p.id, p);
}
const lista = [...pagine.values()].filter(p => p.go && !/shGoHome|shShare|shNew|shPrev/.test(p.go));
const BRUTTI = /elimina|cancella|svuota|azzera|reset|rimuovi|togli|invia|pubblica|chiudi|esci|logout|disconnetti|scarica|esporta|word|excel|pdf|stampa|nuovo progetto|duplica|sposta|condividi|invita|revoca|ripristina/i;
async function tocca(tag){
  const log = {chk:0, sel:0, txt:0, btn:0};
  for(const [i, t] of (await P.locator('main :is(input[type=text],input:not([type]),textarea):visible:not([readonly]):not([disabled])').all().then(a => a.slice(0, 8))).entries()){ try{ await t.scrollIntoViewIfNeeded({timeout:800}); await t.click({timeout:800}); await P.keyboard.press('End'); await P.keyboard.type(` ${tag}n${i}`, {delay:2}); log.txt++; }catch(e){} }
  // caselle e scelte
  for(const c of await P.locator('main input[type=checkbox]:visible:not([disabled]), main input[type=radio]:visible:not([disabled])').all().then(a => a.slice(0, 6))){ try{ await c.scrollIntoViewIfNeeded({timeout:800}); await c.click({timeout:800}); log.chk++; }catch(e){} }
  for(const s of await P.locator('main select:visible:not([disabled])').all().then(a => a.slice(0, 6))){ try{ const n = await s.locator('option').count(); if(n > 1) await s.selectOption({index:Math.min(2, n - 1)}, {timeout:800}); log.sel++; }catch(e){} }
  return log;
}
const errIni = pa.errors.length; let sommario = [];
for(const p of lista){
  const e0 = pa.errors.length; await go(p.go); const l = await tocca('Z' + p.id.replace(/\W/g, ''));
  // navigazione "avanti/indietro" interna: apro i pannelli richiudibili
  await ev(() => document.querySelectorAll('main details:not([open])').forEach(d => { if(d.offsetParent) d.open = true; }));
  if(pa.errors.length > e0) console.log('  ✗ errori in', p.id, pa.errors.slice(e0).map(String).slice(0, 2));
  sommario.push(p.id + ':' + JSON.stringify(l));
}
console.log(sommario.join('\n'));
await sleep(1500); await ev(() => { try{ saveData(true); }catch(e){} }); await sleep(4000);

// ── foto prima/dopo ──
const foto = async () => { const o = {}; for(const p of lista){ await go(p.go); await sleep(400);
  o[p.id] = await ev(() => { document.querySelectorAll('#main-app details[open]').forEach(d => { d.open = false; }); const pn = document.querySelector('#main-app > .panel.active') || [...document.querySelectorAll('main .panel')].find(x => x.offsetParent && x.innerText.length > 40) || document.querySelector('main');
    const v = [...pn.querySelectorAll('input,textarea,select')].map(i => i.type === 'checkbox' || i.type === 'radio' ? (i.checked ? '☑' : '☐') : (i.value || '')).join('|');
    const t = pn.innerText.replace(/\d{1,2}:\d{2}/g, '').replace(/Salvato.*$/gm, '').replace(/\s+/g, ' ');
    return {v, t}; }); } return o; };
const prima = await foto();
const dbPre = JSON.stringify((prj() || {}).data || {});
await P.reload({waitUntil:'domcontentloaded'}); await sleep(3500); await citazione();
await ev(id => clOpenProject(id), pid); await sleep(3500); await citazione();
const dopo = await foto();
fs.writeFileSync(out + '/prima.json', JSON.stringify(prima, null, 1)); fs.writeFileSync(out + '/dopo.json', JSON.stringify(dopo, null, 1));
let diff = [];
for(const p of lista){
  if(['dash', 'r-ele', 'r-bil', 'm-anno'].includes(p.id)) continue; // banner, filtri di vista e testo «Si salva da solo» cambiano per definizione // banner «Eri rimasto a» e filtro di vista: cambiano per definizione
  if(prima[p.id].v !== dopo[p.id].v){ const A = prima[p.id].v.split('|'), B = dopo[p.id].v.split('|'); const k = A.findIndex((x, i) => x !== B[i]); diff.push(p.id + ' (campo ' + k + ': «' + (A[k] || '').slice(0, 40) + '» ≠ «' + (B[k] || '').slice(0, 40) + '»; n ' + A.length + '/' + B.length + ')'); }
  else if(prima[p.id].t !== dopo[p.id].t){ const a = prima[p.id].t, b = dopo[p.id].t; let i = 0; while(i < a.length && a[i] === b[i]) i++; diff.push(p.id + ' (testo @' + i + ': «' + a.slice(i, i + 40) + '» ≠ «' + b.slice(i, i + 40) + '»)'); }
}
ok(diff.length === 0, `dopo la ricarica tutte le ${lista.length} pagine sono identiche a prima (diverse: ${diff.length}) ${diff.slice(0, 8).join(' ; ')}`);
await go("shSub('1d','')");
const priPost = await ev(() => [...document.querySelectorAll('.pri-item.sel')].map(e => e.id).sort().join(','));
ok(priPost === priPre, 'le 3 priorità sono le stesse dopo la ricarica (' + priPre + ' → ' + priPost + ')');
await go("shSub('1b','P')"); ok(await ev(() => /\b8\s*\/\s*8\s+osservati/.test(document.querySelector('main').innerText)), 'dopo la ricarica: Personale 8 / 8 osservati');
// larghezza: niente esce dalla pagina
let largo = [];
for(const p of lista){ await go(p.go); const w = await ev(() => { const d = document.documentElement; const out = []; if(d.scrollWidth > innerWidth + 2) out.push('pagina ' + d.scrollWidth + '>' + innerWidth); return out; }); if(w.length) largo.push(p.id + ' ' + w.join()); }
ok(largo.length === 0, 'nessuna pagina esce dalla larghezza a ' + W + 'px' + (largo.length ? ': ' + largo.join(' ; ') : ''));
const nerr = pa.errors.length; ok(nerr === 0, 'nessun errore di pagina (' + nerr + ')'); if(nerr) console.log(pa.errors.slice(0, 10).map(String));
await P.screenshot({path:`${out}/fine.png`}).catch(() => {});
await br.close(); process.exit(summary() ? 1 : 0);
