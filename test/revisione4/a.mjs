import { avvia, fine, ripeti, chi, mondoCarta, carta, sleep, vuole, cp, apriCarta, riapri, apri, stato, toast, toasts, lento, isC, campo, VER } from './base.mjs'; await avvia();
const tocca = w => w.P.keyboard.press('Shift');
const conNec = () => { const m = mondoCarta({scheda:{priorita:[{ambito:'P', necessita:'NEC-VECCHIA', percorso:'P1', obiettivi:[0], idr:[]}, {}, {}]}}); m.db.t.pee_archivi[0].data.pris = {P1:true}; return m; };
const nec = db => ((carta(db) || {}).edu || []).map(x => x.nec).join('|');

if(vuole('a1')) await ripeti('a1 PRIMA consegna su rete lentissima (la richiesta arriva dopo 30 s)', async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'TESTO'); await sleep(1500); await toast(w);
  lento(db, (r, n) => isC(r, 'insert') && n === 0 ? {prima:30000} : null);
  await w.P.click('#cdu-go'); await sleep(27000); const t1 = await toasts(w), arr27 = !!carta(db); await sleep(8000);
  const alGruppo = !!carta(db), st1 = await stato(w), t2 = await toasts(w); await riapri(w); const st2 = await stato(w);
  await tocca(w); await w.ev(() => { scheda.pp.numTot = '31'; saveDataDebounced(); }); await sleep(8000); const n = (carta(db) || {n:{}}).n.tot; await w.ctx.close();
  return {atteso:'se la Carta è al Gruppo, la pagina lo dice e i numeri si aggiornano', ottenuto:`avvisi a 27 s ${JSON.stringify(t1)} (al Gruppo: ${arr27}); a 35 s al Gruppo: ${alGruppo}, avvisi ${JSON.stringify(t2)}; pagina «${st1}»; riaperta «${st2}»; poi cambio i numeri 22→31: al Gruppo ${n}`, difetto:alGruppo && (!/Consegnata/.test(st2) || n !== 31)}; });

if(vuole('a2')) await ripeti('a2 prima «Consegna» lentissima, correggo e riconsegno: quale testo resta al Gruppo?', async () => {
  const {db, cu} = mondoCarta(); const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'PRIMO TESTO'); await sleep(1500); await toast(w);
  lento(db, (r, n) => isC(r, 'select') && /consegnato/.test(r.q.cols || r.q.sel || 'consegnato') && r.q.single && n === 0 ? {dopo:33000} : null);
  await w.P.click('#cdu-go'); await sleep(27000); const dis = await w.ev(() => { const b = document.getElementById('cdu-go'); return b ? b.disabled : null; }); if(dis) { await riapri(w); }
  await w.P.fill(campo, 'TESTO CORRETTO'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(3000); const mezzo = (carta(db) || {r:{}}).r.gs; const st1 = await stato(w); await sleep(9000);
  const f = (carta(db) || {r:{}}).r.gs, st2 = await stato(w), t = await toasts(w); await sleep(1000); await riapri(w); const st3 = await stato(w); await w.ctx.close();
  return {atteso:'resta «TESTO CORRETTO»', ottenuto:`pulsante spento a 27 s: ${dis}; dopo la seconda consegna ${JSON.stringify(mezzo)} «${st1}»; alla fine ${JSON.stringify(f)}, pagina «${st2}», avvisi ${JSON.stringify(t)}; riaperta «${st3}»`, difetto:(f || {}).n !== 'TESTO CORRETTO'}; });

if(vuole('a3')) await ripeti('a3 tolgo un testo e riconsegno, la risposta non torna; poi cambio un numero: il testo tolto ritorna al Gruppo?', async () => {
  const {db, cu} = conNec(); const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'x'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(3500); const p0 = nec(db);
  await tocca(w); await w.ev(() => { priNec(0, ''); }); await sleep(4500); await riapri(w);
  lento(db, (r, n) => isC(r, 'update') && n === 0 ? {dopo:45000} : null);
  await w.P.click('#cdu-go'); await sleep(27500); const p1 = nec(db);
  await tocca(w); await w.ev(() => { scheda.pp.numTot = '25'; saveDataDebounced(); }); await sleep(8000); const p2 = nec(db), tot = carta(db).n.tot; await w.ctx.close();
  return {atteso:'il testo tolto non torna', ottenuto:`consegnata «${p0}»; dopo la riconsegna senza testo «${p1}»; dopo il cambio di un numero «${p2}» (totale ${tot})`, difetto:/VECCHIA/.test(p0) && !/VECCHIA/.test(p1) ? /VECCHIA/.test(p2) : null}; });

for(const [k, vivo] of [['a4', false], ['a4b', true]]) if(vuole(k)) await ripeti(k + ' due dispositivi: dal computer tolgo un testo e riconsegno; dal telefono (rimasto aperto, ' + (vivo ? 'collegato' : 'risvegliato: canale in diretta fermo') + ') cambio un numero', async () => {
  const {db, cu} = conNec(); const pc = await chi(db, cu); await apriCarta(pc); await pc.P.fill(campo, 'x'); await sleep(1500); await pc.P.click('#cdu-go'); await sleep(5000); const p0 = nec(db);
  const tel = await chi(db, cu); await tel.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4500); if(!vivo) await tel.ev(() => { window.__sbEmit = () => {}; });
  await pc.P.bringToFront(); await tocca(pc); await pc.ev(() => { priNec(0, ''); }); await sleep(1500); await riapri(pc); await pc.P.click('#cdu-go'); await sleep(5000); const p1 = nec(db);
  await tel.P.bringToFront(); await tocca(tel); await tel.ev(() => { scheda.pp.numTot = '25'; saveDataDebounced(); }); let visto = ''; for(let i = 0; i < 24; i++){ await sleep(500); if(/VECCHIA/.test(nec(db))) visto = ((i + 1) / 2) + ' s'; } await sleep(6000);
  const p2 = nec(db), tot = carta(db).n.tot, prog = db.t.pee_archivi[0].data.scheda.priorita[0].necessita; await riapri(pc); const st = await stato(pc); await pc.ctx.close(); await tel.ctx.close();
  return {atteso:'il testo tolto non torna', ottenuto:`«${p0}» → riconsegnata senza «${p1}» → dopo il telefono «${p2}» (totale ${tot}; ricomparso: ${visto || 'mai'}); nel progetto la necessità è «${prog}»; il computer dice «${st}»`, difetto:/VECCHIA/.test(p0) && !/VECCHIA/.test(p1) ? /VECCHIA/.test(p2) : null}; });

// a5: come a4, ma con i tempi di una rete normale del telefono (ms per ogni richiesta)
for(const ms of (process.env.MS || '150,300,600').split(',').map(Number)) if(vuole('a5')) await ripeti('a5 due dispositivi, rete da ' + ms + ' ms a richiesta: dal computer tolgo un testo e riconsegno; dal telefono appena ripreso in mano cambio subito un numero', async () => {
  const {db, cu} = conNec(); const pc = await chi(db, cu); await apriCarta(pc); await pc.P.fill(campo, 'x'); await sleep(1500); await pc.P.click('#cdu-go'); await sleep(5000); const p0 = nec(db);
  const tel = await chi(db, cu); await tel.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4500); await tel.ev(() => { window.__sbEmit = () => {}; });
  await pc.P.bringToFront(); await tocca(pc); await pc.ev(() => { priNec(0, ''); }); await sleep(2500); await riapri(pc); await pc.P.click('#cdu-go'); await sleep(5000); const p1 = nec(db); const n1 = db.t.pee_archivi[0].data.scheda.priorita[0].necessita;
  const h = db.handle.bind(db); db.handle = async (r, p) => { if(p === tel.P) await sleep(ms); return h(r, p); };
  await tel.P.bringToFront(); await tocca(tel); await tel.ev(() => { scheda.pp.numTot = '25'; saveDataDebounced(); }); let visto = ''; for(let i = 0; i < 40; i++){ await sleep(500); if(!visto && /VECCHIA/.test(nec(db))) visto = ((i + 1) / 2) + ' s'; }
  const p2 = nec(db), tot = carta(db).n.tot, prog = db.t.pee_archivi[0].data.scheda.priorita[0].necessita; await riapri(pc); const st = await stato(pc); await pc.ctx.close(); await tel.ctx.close();
  return {atteso:'il testo tolto non torna', ottenuto:`«${p0}» → riconsegnata senza «${p1}» (nel progetto «${n1}») → dopo il telefono «${p2}» (totale ${tot}; ricomparso dopo ${visto || 'mai'}); nel progetto «${prog}»; il computer dice «${st}»`, difetto:/VECCHIA/.test(p0) && !/VECCHIA/.test(p1) ? /VECCHIA/.test(p2) || !!visto : null}; });

// a6: il caso più fedele: telefono in tasca (canale in diretta caduto), lo riprendo (evento «pagina visibile»), dopo S secondi scrivo il numero con la tastiera nel campo vero
for(const [ms, att] of (process.env.CASI || '150:1,150:3,300:1').split(',').map(x => x.split(':').map(Number))) if(vuole('a6')) await ripeti('a6 telefono ripreso in mano: rete ' + ms + ' ms, scrivo il numero dopo ' + att + ' s', async () => {
  const {db, cu} = conNec(); const pc = await chi(db, cu); await apriCarta(pc); await pc.P.fill(campo, 'x'); await sleep(1500); await pc.P.click('#cdu-go'); await sleep(5000); const p0 = nec(db);
  const tel = await chi(db, cu); await tel.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4500); let sel = ''; for(const v of ['0', '0u', '1', '1a', '1b', 'un', 'ctx', '2']){ await tel.ev(v => { try{ shPP(v); }catch(e){ try{ gGo(v); }catch(x){} } }, v).catch(() => {}); await sleep(500); sel = await tel.ev(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); const e = [...document.querySelectorAll('input')].find(e => /numTot/.test((e.getAttribute('oninput') || '') + (e.getAttribute('onchange') || '')) && e.offsetParent); if(e){ e.id = e.id || 'x-numtot'; return '#' + e.id; } return ''; }); if(sel) break; }
  if(!sel) return {difetto:null, ottenuto:'campo del totale non trovato'}; await tel.ev(() => { window.__sbEmit = () => {}; }); await sleep(3000);
  await pc.P.bringToFront(); await tocca(pc); await pc.ev(() => { priNec(0, ''); }); await sleep(2500); await riapri(pc); await pc.P.click('#cdu-go'); await sleep(5000); const p1 = nec(db);
  const h = db.handle.bind(db); db.handle = async (r, p) => { if(p === tel.P) await sleep(ms); return h(r, p); };
  await tel.P.bringToFront(); await tel.ev(() => document.dispatchEvent(new Event('visibilitychange'))); await sleep(att * 1000); const c = await tel.P.$(sel); if(!c) return {difetto:null, ottenuto:'il campo è sparito (pagina aggiornata prima)'}; await c.click({clickCount:3}).catch(() => {}); await tel.P.keyboard.type('25', {delay:120}); let visto = ''; for(let i = 0; i < 40; i++){ await sleep(500); if(!visto && /VECCHIA/.test(nec(db))) visto = ((i + 1) / 2) + ' s'; }
  const p2 = nec(db), tot = carta(db).n.tot, prog = db.t.pee_archivi[0].data.scheda.priorita[0].necessita; await pc.ctx.close(); await tel.ctx.close();
  return {atteso:'il testo tolto non torna', ottenuto:`«${p0}» → riconsegnata senza «${p1}» → dopo il telefono «${p2}» (totale al Gruppo ${tot}; ricomparso dopo ${visto || 'mai'}); nel progetto la necessità è «${prog}»`, difetto:/VECCHIA/.test(p0) && !/VECCHIA/.test(p1) ? /VECCHIA/.test(p2) || !!visto : null}; });
await fine();
