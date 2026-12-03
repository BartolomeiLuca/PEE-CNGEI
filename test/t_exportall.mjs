import { FakeDB, serve, launch, person, sleep, loginAs, ok, summary } from './harness.mjs';
import fs from 'fs';
import JSZip from '/home/claude/work/libs/node_modules/jszip/lib/index.js';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/';
const br = await launch(process.argv[2] || 'chromium');
const db = new FakeDB(); const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}, acceptDownloads:true}}); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const u = db.addUser('anna@x.it', 'password123', 'Anna Verdi');
db.t.pee_profili.push({user_id:u.id, nome:'Anna Verdi', ruolo:'cu', branca:'E', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
const LONG = ' Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.'.repeat(5);
const att = (t, aid, d) => ({testo:t, link:'', lancio:'L ' + t + LONG, sviluppo:'S' + LONG, conclusione:'C' + LONG, vBene:'', vMigl:'', vAgg:'', aid, ax:d ? {data:d} : undefined});
db.t.pee_archivi.push({id:'c1', user_id:u.id, anno:2026, titolo:'Programmazione Annuale 2026-27 · Kontiki', meta:{mode:'giovani', fascia:'E', tipo:'PP'}, data:{v:1, MODE:'giovani', FASCIA:'E', UNIT_NAME:'Kontiki', obs:{}, pris:{P1:true, C1:true, S1:true},
  scheda:{tipoProgetto:'PP', sez3Pri:1, annoScout:'2026-27', pp:{sezione:'Pesaro', gruppo:'1'}, veste:{ruolo:'cu', branca:'E'},
    priorita:[{ambito:'P', necessita:'n', percorso:'P1', obiettivi:[0], idr:[0], tDal:'2026-10', tAl:'2027-01'}, {ambito:'C', necessita:'n', percorso:'C1', obiettivi:[0], idr:[0], tDal:'2026-11', tAl:'2027-02'}, {ambito:'S', necessita:'n', percorso:'S1', obiettivi:[0], idr:[0]}],
    percorsiExtra:[{prioritaIdx:0, percorsoId:'P1', ambito:'P', attivita:[Object.assign(att('Gioco A', 'a1', '2026-11-08'),{vBene:'ok bene P',vMigl:'m'}), att('Gioco B', 'a2', '')]}, {prioritaIdx:1, percorsoId:'C1', ambito:'C', attivita:[att('Gioco C', 'a3', '')]}, {prioritaIdx:2, percorsoId:'S1', ambito:'S', attivita:[att('Veglia', 'a4', '')]}],
    uscite:{u1:{id:'u1', cr:1, testo:'Uscita', modello:'giorno', ax:{data:'2026-11-08', durata:'giorno', pres:{ad:[]}, luogo:{}}, prog:{m1:{k:'att', tipo:'att', pid:'P1', aid:'a1', g:1, f:['lsc','mat']}}, hid:{}, own:{}}}}}, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});

P.on('dialog', d => d.accept().catch(() => {}));
// Giro di tutte le esportazioni (Word, Excel, PDF): ogni pulsante di scaricamento di ogni pagina del menu e dell'evento; i file finiscono in /tmp/exp
fs.mkdirSync('/tmp/exp', {recursive:true});
const errs = []; P.on('pageerror', e => errs.push(String(e)));
await loginAs(P, base, u); await sleep(1200); await ev(() => shOpen('c1', 0)); await sleep(3500);
await ev(() => { SH._ay = [{ci:{nome:'Autunno', txt:'', per:[{pid:'P1', nm:'Corporeità', acts:[]}, {pid:'C1', nm:'Comunicare', acts:[]}]}, data:{scheda:{}, obs:{}}}]; SH._av = {data:{ver:{}}}; });
const pages = ["shDash()","shSub('1a','','occ')","shSub('1b','P')","shSub('1b','C')","shSub('1b','S')","shSub('1s','')","shSub('1c','')","shSub('1d','')","shStaffPage()","shSub('1a','','unit')","shSub('1a','','ctx')","shSub('1a','','staff')","shSec('2')","shPerc('P')","shPerc('C')","shPerc('S')","shVis()","shPF()","shCal()","shEle()","shTip()","shCalUni()","shSec('4')","shSec('5')","shNumAnno()","shBil()","shAnnoV()","shVerb()","shCdU()","shShare()","shSec('chk')","shSrUsc('u1')"];
const RX = /Docx|Xlsx|Excel|Word|Scarica|Pdf|Zip|Esport/i;
const seen = new Set(); let n = 0, bad = 0; const rows = [];
for (const pg of pages) {
  await ev(p => { try { eval(p); } catch (e) { window.__pe = String(e); } }, pg).catch(() => {}); await sleep(1500);
  await ev(() => { document.querySelectorAll('details').forEach(d => d.open = true); }); await sleep(400);
  const btns = await ev(() => [...document.querySelectorAll('button,a')].filter(b => b.offsetParent !== null).map((b, i) => ({i, oc: b.getAttribute('onclick') || '', t: (b.textContent || '').trim().slice(0, 40)})).filter(b => /(Docx|Xlsx|Excel|Word|Pdf|Zip|Scarica|exportScheda|pnScarica)/i.test(b.oc) || /^[↓⤓]|Scarica|Word|Excel/.test(b.t)));
  for (const b of btns) {
    const key = b.oc || b.t; if (seen.has(key)) continue; seen.add(key);
    if (/^(rv|bil|sp)?(Word|Docx)Dock|rvWord|rvStorico/.test(b.oc)) continue;
    if (/staffTabMove|preventDefault/.test(b.oc)) continue;   // frecce di spostamento e azioni senza download: non sono esportazioni
    const isExp = /(Docx|Xlsx|Pdf|Zip|Scarica|exportScheda|pnScarica)/i.test(b.oc); const idx = b.i; const dlp = P.waitForEvent('download', {timeout: isExp ? 12000 : 2500}).catch(() => null);
    await ev(i => { const el = [...document.querySelectorAll('button,a')].filter(b => b.offsetParent !== null)[i]; if (el) el.click(); }, idx).catch(() => {});
    const d = await dlp; n++;
    if (d) { const fn = (pg.replace(/[^A-Za-z0-9]+/g, '_') + '__' + d.suggestedFilename()).slice(0, 150); try { await d.saveAs('/tmp/exp/' + fn); rows.push([pg, b.t, fn, fs.statSync('/tmp/exp/' + fn).size]); } catch (e) { rows.push([pg, b.t, 'ERRSAVE ' + e.message, 0]); bad++; } }
    else { rows.push([pg, b.t + ' ' + b.oc.slice(0, 40), 'nessun file (menu o azione senza download)', 0]); }
    await sleep(300);
  }
}
for (const r of rows) console.log(JSON.stringify(r));
console.log('pulsanti provati', n, 'file', rows.filter(r => r[3] > 0).length, 'errori JS', errs.length, errs.slice(0, 3).join(' | '));
ok(!bad, 'nessun errore nel salvataggio'); ok(errs.length === 0, 'nessun errore JS durante gli scaricamenti: ' + errs.slice(0, 2).join(' | '));
await br.close(); summary(); process.exit(0);
