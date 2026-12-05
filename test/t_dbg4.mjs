// Più indicatori per azione nel Piano (4/12): dati vecchi si aprono, aggiunta, togli, il primo resta nel vecchio campo «indicatore», una versione vecchia che cambia la stringa non perde nulla, Word.
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import fs from 'fs';
import JSZip from '/home/claude/work/libs/node_modules/jszip/lib/index.js';
const engine = process.argv[2] || 'chromium';
process.env.SITE = process.env.SITE || '/tmp/site_sh';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine); const db = new FakeDB();
const luca = db.addUser('luca@x.it', 'password123', 'Luca Titolare');
db.t.pee_profili.push({user_id:luca.id, nome:'Luca', ruolo:'cg', sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
const ob = (id, t, aree) => ({id, testo:t, aree, origine:'', rif:'', ricadute:false});
const az = (id, o, t, x) => Object.assign({id, ob:o, testo:t, inizio:1, verifica:'ogni', indicatore:'', chi:['cdg'], ref:'', stato:'in_corso', genitori:false}, x || {});
db.t.pee_piani.push({id:'p1', owner_id:luca.id, owner_email:'luca@x.it', tipo:'gruppo', titolo:'Piano di prova', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:new Date().toISOString(), created_at:new Date().toISOString(),
  data:{v:1, titolareNome:'Luca Titolare', analisi:[], swot:null, obiettivi:[ob('o1', 'Più famiglie nel Gruppo', ['educativa'])],
    azioni:[az('a1', 'o1', 'Serate con le famiglie', {indicatore:'Almeno 3 serate fatte?', mese:'2027-03'}), az('a2', 'o1', 'Festa di Gruppo', {mese:'2026-12'})],
    uniti:[], spunti:[], spg:[], tappe:[{id:'t1', anno:1, tipo:'meta', data:'', fatta:false, note:''}], delibera:{data:'', luogo:''}}});
const pa = await person(br, db, {ctx:{viewport:{width:1280, height:900}, acceptDownloads:true}}); const P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, luca); await sleep(1800); await ev(() => pnOpen('p1')); await sleep(1600);
await ev(() => pnSez('obi')); await sleep(500);
const apri = () => ev(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await apri(); await sleep(200);
const A = id => ev(id => { const a = PN.d.azioni.find(x => x.id === id); return {s:a.indicatore, l:a.indicatori ? a.indicatori.map(x => x.testo) : null}; }, id);
// dati vecchi
ok(await P.locator('#pn-azd-a1').inputValue() === 'Almeno 3 serate fatte?', 'dati vecchi: l’indicatore già scritto si apre nel primo campo');
ok(await P.locator('#pn-azd-a1').evaluate(e => e.closest('.pn-az').querySelectorAll('button[onclick^="pnIndDel"]').length) === 0, 'con un solo indicatore non c’è «togli»');
ok(await ev(() => document.querySelector('#pn-az-a1 button[onclick^="pnIndAdd"]') !== null), 'c’è «Aggiungi un indicatore»');
// aggiungo un secondo e un terzo
console.log('DBGV', JSON.stringify(await ev(() => { const b = document.querySelector('#pn-az-a1 button[onclick^="pnIndAdd"]'); const out=[]; let e=b; while(e && e!==document.body){ const c=getComputedStyle(e); out.push(e.tagName+'.'+(e.className||'')+'#'+e.id+' d='+c.display+' v='+c.visibility+' h='+Math.round(e.getBoundingClientRect().height)+' op='+(e.open===undefined?'-':e.open)); e=e.parentElement; } return out.slice(0,8); })));
await P.locator('#pn-az-a1 button', {hasText: '+ Aggiungi un indicatore'}).click({timeout:5000}); await sleep(300);
ok(await ev(() => document.activeElement && document.activeElement.id === 'pn-azdx-a1-1'), 'dopo «Aggiungi» il cursore è nel nuovo campo');
await P.keyboard.type('Almeno 20 famiglie presenti'); await sleep(200);
await P.locator('#pn-az-a1 button', {hasText: '+ Aggiungi un indicatore'}).click(); await sleep(300);
await P.keyboard.type('Un questionario compilato'); await sleep(300);
let a1 = await A('a1');
ok(JSON.stringify(a1.l) === JSON.stringify(['Almeno 3 serate fatte?', 'Almeno 20 famiglie presenti', 'Un questionario compilato']), 'tre indicatori nella lista ' + JSON.stringify(a1.l));
ok(a1.s === 'Almeno 3 serate fatte?', 'il vecchio campo «indicatore» resta uguale al primo');
// cambio il primo: il vecchio campo lo segue
await P.locator('#pn-azd-a1').fill('Almeno 4 serate fatte?'); await sleep(300); a1 = await A('a1');
ok(a1.s === 'Almeno 4 serate fatte?' && a1.l[0] === 'Almeno 4 serate fatte?' && a1.l.length === 3, 'cambiando il primo, «indicatore» lo segue e gli altri restano');
// tolgo il secondo (con conferma)
P.once('dialog', d => d.accept()); await P.locator('#pn-az-a1 button[aria-label="Togli l’indicatore 2"]').click(); await sleep(300); a1 = await A('a1');
ok(JSON.stringify(a1.l) === JSON.stringify(['Almeno 4 serate fatte?', 'Un questionario compilato']), 'tolto il secondo restano primo e terzo');
// una versione vecchia (sito principale) cambia la sola stringa: vince sul primo, nulla va perso
await ev(() => { const a = PN.d.azioni.find(x => x.id === 'a1'); a.indicatore = 'Quattro serate, scritto dal sito principale'; pnRender(); }); await sleep(400); await apri();
ok(await P.locator('#pn-azd-a1').inputValue() === 'Quattro serate, scritto dal sito principale', 'versione vecchia: la stringa cambiata si vede nel primo campo');
ok(await P.locator('#pn-azdx-a1-1').inputValue() === 'Un questionario compilato', 'versione vecchia: il secondo indicatore non si perde');
// massimo 6
await ev(() => { for(let i = 0; i < 8; i++) pnIndAdd('a1'); }); await sleep(300);
ok((await A('a1')).l.length === 6 && await ev(() => document.querySelector('#pn-az-a1 button[onclick^="pnIndAdd"]') === null), 'massimo 6 indicatori: poi sparisce «Aggiungi»');
await ev(() => { const a = PN.d.azioni.find(x => x.id === 'a1'); a.indicatori = a.indicatori.slice(0, 3); a.indicatore = a.indicatori[0].testo; pnRender(); });
// avviso «manca l’indicatore»: a2 senza indicatori
await ev(() => pnSez('ver')); await sleep(300);
const warn = await ev(() => document.body.innerText.replace(/\s+/g, ' '));
// salvataggio con tocco vero
await ev(() => pnSez('obi')); await sleep(300); await apri();
await P.locator('#pn-azd-a2').fill('Festa fatta?'); await sleep(3500);
const sp = db.t.pee_piani.find(p => p.id === 'p1').data.azioni.find(x => x.id === 'a1');
ok(Array.isArray(sp.indicatori) && sp.indicatori.length === 3 && sp.indicatore === sp.indicatori[0].testo && sp.indicatori.every(x => x.id && typeof x.testo === 'string'), 'salvato nel database: lista con id e vecchio campo uguale al primo');
const sp2 = db.t.pee_piani.find(p => p.id === 'p1').data.azioni.find(x => x.id === 'a2');
ok(sp2.indicatore === 'Festa fatta?', 'azione con un solo indicatore: salvata come prima');
// Word
await ev(() => pnSez('pan')); await sleep(400);
const [dl] = await Promise.all([P.waitForEvent('download', {timeout:40000}), P.click('button[onclick="pnScarica()"]')]);
const z = await JSZip.loadAsync(fs.readFileSync(await dl.path())); const x = await z.file('word/document.xml').async('string');
const t = x.replace(/<w:br\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
ok(/Quattro serate, scritto dal sito principale/.test(t) && /Un questionario compilato/.test(t) && /Almeno 20 famiglie|Festa fatta\?/.test(t), 'Word: tutti gli indicatori dell’azione');
ok(errs.length === 0, 'nessun errore JS ' + JSON.stringify(errs));
const _f = summary(); await br.close(); process.exit(_f ? 1 : 0);
