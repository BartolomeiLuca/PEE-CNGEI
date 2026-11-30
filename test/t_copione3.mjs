// «Giro completo dell'anno» — Anna (Capo Unità) compila ogni pagina della Programmazione Annuale (Capire → Misurare),
// con scrittura vera nei campi; poi ricarica dal cloud e controlla che NIENTE si sia perso. Bruno (co-titolare) ritrova tutto.
// Uso: node t_copione3.mjs [chromium|webkit|firefox] [larghezza] [altezza]
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
const engine = process.argv[2] || 'chromium', W = +process.argv[3] || 1280, H = +process.argv[4] || 800;
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/';
const out = `/tmp/real/giro_${engine}_${W}`; fs.mkdirSync(out, {recursive:true});
const br = await launch(engine); const db = new FakeDB(); db.sql13 = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi'), B = db.addUser('bruno@x.it', 'password123', 'Bruno Verdi');
for(const [u, n] of [[A, 'Anna Rossi'], [B, 'Bruno Verdi']]) db.t.pee_profili.push({user_id:u.id, nome:n, ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'Pesaro 1', area_rcdf:'altoadriatico', dashboard:{}});
const mk = async (u) => { const pa = await person(br, db, {ctx:{viewport:{width:W, height:H}}}); await loginAs(pa.page, base, u); await sleep(2000); pa.page.on('dialog', d => d.accept().catch(() => {})); return {pa, P:pa.page, ev:(f, a) => pa.page.evaluate(f, a)}; };
const citazione = async X => { for(let i = 0; i < 2; i++){ if(await X.ev(() => { return !!document.getElementById('citation-overlay'); })){ await X.P.locator('#citation-overlay .citation-btn').first().click({timeout:2000}).catch(() => {}); await sleep(700); } } };
const An = await mk(A);
await An.ev(() => shNew('AN')); await sleep(2500);
await An.P.getByPlaceholder(/Kontiki/).fill('Reparto Giro');
await An.P.locator('button:visible', {hasText:'Crea il progetto'}).first().click(); await sleep(3500); await citazione(An);
const prj = () => db.t.pee_archivi.find(r => r.user_id === A.id && r.meta && !r.meta.example) || db.t.pee_archivi.find(r => r.user_id === A.id);
ok(!!prj(), 'progetto creato e salvato'); const pid = (prj() || {}).id;

// pagine della Programmazione Annuale: le leggo dal menu vero
const pagine = await An.ev(() => [...document.querySelectorAll('button.sh-si')].map(b => ({id:b.dataset.id, t:b.textContent.trim(), go:(b.getAttribute('onclick') || '').replace(/^shDrawer\(false\);?/, '')})));
// il menu è a fisarmonica: apro tutti i gruppi uno alla volta per raccogliere gli elementi
const tutte = new Map();
for(const g of await An.ev(() => [...document.querySelectorAll('button.sh-sg')].map((_, i) => i))){
  await An.ev(i => document.querySelectorAll('button.sh-sg')[i].click(), g);
  for(const p of await An.ev(() => [...document.querySelectorAll('button.sh-si')].map(b => ({id:b.dataset.id, t:b.textContent.trim(), go:(b.getAttribute('onclick') || '').replace(/^shDrawer\(false\);?/, '')})))) tutte.set(p.id, p);
}
const lista = [...tutte.values()].filter(p => p.go && !/shGoHome|shShare/.test(p.go));
console.log('pagine trovate:', lista.length, lista.map(p => p.id).join(' '));
ok(lista.length >= 20, 'il menu della Programmazione Annuale ha ' + lista.length + ' pagine');

const MK = {}; let nCampi = 0;
// scrive in ogni campo di testo visibile con la tastiera vera (un marcatore univoco per campo)
async function compila(X, p, tag){
  const campi = await X.P.locator('main :is(input[type=text],input:not([type]),textarea):visible:not([readonly]):not([disabled]):not(#new-member-input)').all();   // «Nome e cognome» si salva solo premendo Aggiungi
  const lim = Math.min(campi.length, 12); const marchi = [];
  for(let i = 0; i < lim; i++){
    const m = `${tag}${p.id.replace(/\W/g, '')}n${i}`;
    try{ await campi[i].scrollIntoViewIfNeeded({timeout:1500}); await campi[i].click({timeout:1500}); await X.P.keyboard.press('End'); await X.P.keyboard.type(' ' + m, {delay:2}); marchi.push(m); nCampi++; }catch(e){}
  }
  MK[p.id] = marchi; console.log('   ', p.id, 'campi', campi.length, 'scritti', marchi.length);
}
const errPrima = () => An.pa.errors.length;
for(const p of lista){
  const e0 = errPrima();
  await An.ev(g => { try{ shDrawer(false); }catch(e){} try{ (0, eval)(g); }catch(e){ window.__goerr = String(e); } }, p.go); await sleep(900); await citazione(An);
  await compila(An, p, 'Q');
  if(errPrima() > e0) console.log('  errori in', p.id, An.pa.errors.slice(e0));
}
await sleep(1500);
console.log('campi scritti:', nCampi);
ok(nCampi > 20, 'ho scritto a tastiera in ' + nCampi + ' campi su ' + lista.length + ' pagine');
// salvo e aspetto il cloud
await An.ev(() => { try{ saveData(true); }catch(e){} }); await sleep(5000);
const blob = () => JSON.stringify(db.t);   // tutto il finto cloud: la «Verifica dell’anno» sta in un record a parte
let persi = [], tot = 0;
for(const [id, ms] of Object.entries(MK)) for(const m of ms){ tot++; if(!blob().includes(m)) persi.push(id + ':' + m); }
ok(persi.length === 0, `tutti i ${tot} testi scritti sono nel cloud (mancanti: ${persi.length}) ${persi.slice(0, 8).join(' ')}`);

// ricarica e riapre: i testi devono essere ancora lì, pagina per pagina
await An.P.reload({waitUntil:'domcontentloaded'}); await sleep(3500); await citazione(An);
await An.ev(id => clOpenProject(id), pid); await sleep(3500); await citazione(An);
let mancanti = [];
for(const p of lista){
  if(!MK[p.id] || !MK[p.id].length) continue;
  await An.ev(g => { try{ shDrawer(false); }catch(e){} try{ (0, eval)(g); }catch(e){} }, p.go); await sleep(700); await citazione(An);
  const txt = await An.ev(() => [...document.querySelectorAll('main :is(input,textarea)')].map(i => i.value).join('\n') + '\n' + document.querySelector('main').innerText);
  for(const m of MK[p.id]) if(!txt.includes(m)) mancanti.push(p.id + ':' + m);
}
ok(mancanti.length === 0, `dopo la ricarica ogni testo è tornato nella sua pagina (mancanti: ${mancanti.length}) ${mancanti.slice(0, 8).join(' ')}`);

// Bruno (co-titolare) apre lo stesso progetto e vede lo stesso
await An.ev(() => shShare()); await sleep(1200);
await An.P.fill('#cl-inv', 'bruno@x.it'); await An.ev(() => { const r = document.getElementById('cl-invr'); if(r){ r.value = 'cotitolare'; r.dispatchEvent(new Event('change', {bubbles:true})); } });
await An.ev(() => clInvite()); await sleep(2500);
const Br = await mk(B); await Br.ev(id => clOpenShared(id), pid); await sleep(3500); await citazione(Br);
ok(await Br.ev(() => CL.ctx && CL.ctx.ruolo === 'cotitolare'), 'Bruno è dentro come co-titolare');
let mancB = [];
for(const p of lista){
  if(!MK[p.id] || !MK[p.id].length || p.id === 'm-anno') continue;   // la Verifica dell’anno è della persona titolare del ciclo: nei progetti condivisi non si mescola (scelta di progetto)
  await Br.ev(g => { try{ shDrawer(false); }catch(e){} try{ (0, eval)(g); }catch(e){} }, p.go); await sleep(600); await citazione(Br);
  const txt = await Br.ev(() => [...document.querySelectorAll('main :is(input,textarea)')].map(i => i.value).join('\n') + '\n' + document.querySelector('main').innerText);
  for(const m of MK[p.id]) if(!txt.includes(m)) mancB.push(p.id + ':' + m);
}
ok(mancB.length === 0, `Bruno vede gli stessi testi in tutte le pagine (mancanti: ${mancB.length}) ${mancB.slice(0, 8).join(' ')}`);
await Br.P.screenshot({path:`${out}/bruno_ultima.png`}).catch(() => {});
const nerr = An.pa.errors.length + Br.pa.errors.length; ok(nerr === 0, 'nessun errore di pagina (' + nerr + ')'); if(nerr) console.log([...An.pa.errors, ...Br.pa.errors].slice(0, 10));
await br.close(); process.exit(summary() ? 1 : 0);
