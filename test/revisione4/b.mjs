import { avvia, fine, ripeti, chi, mondoCarta, carta, sleep, vuole, cp, apriCarta, riapri, apri, stato, toast, toasts, lento, isC, campo, VER } from './base.mjs'; await avvia();
const tocca = w => w.P.keyboard.press('Shift');
const conNec = (o = {}) => { const m = mondoCarta({scheda:Object.assign({priorita:[{ambito:'P', necessita:'Con spazi di silenzio', percorso:'P1', obiettivi:[0], idr:[]}, {}, {}]}, o)}); m.db.t.pee_archivi[0].data.pris = {P1:true}; return m; };
// b1: consegna dal sito di oggi, poi si apre la nuova versione senza aver cambiato niente
if(vuole('b1')) await ripeti('b1 Carta consegnata dal sito di oggi e poi aperta con l’anteprima, senza cambiare niente', async () => {
  const {db, cu} = conNec(); let w = await chi(db, cu, 'uso'); await apriCarta(w); await w.P.fill('#cdu-b5', 'RIGA A MANO'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(4000); const c0 = cp(carta(db)); await w.ctx.close();
  w = await chi(db, cu); await apriCarta(w); const st = await stato(w); await sleep(6000); const st1 = await stato(w); await riapri(w); const st2 = await stato(w); const c1 = carta(db); await w.ctx.close();
  const testi = c => JSON.stringify([c.b, c.r || {}, (c.edu || []).map(x => x.nec)]);
  return {atteso:'nessun avviso: i testi sono gli stessi', ottenuto:`testi al Gruppo prima e dopo uguali: ${testi(c0) === testi(c1)}; pagina «${st}»; dopo 6 s «${st1}»; riaperta «${st2}»`, difetto:/diversi/.test(st) || /diversi/.test(st1)}; });
// b2: tolgo una priorità e apro la Carta
if(vuole('b2')) await ripeti('b2 tolgo una priorità e apro subito la Carta: l’avviso resta anche quando il Gruppo si è già allineato', async () => {
  const {db, cu} = conNec(); const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'x'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(4000);
  await tocca(w); await w.ev(() => { delete pris.P1; try{ priAlign(); }catch(e){} saveDataDebounced(); }); await sleep(900); await riapri(w, 1200); const s1 = await stato(w); await sleep(9000); const s2 = await stato(w), e = JSON.stringify(carta(db).edu || []); await riapri(w); const s3 = await stato(w); await w.ctx.close();
  return {atteso:'a Gruppo allineato, nessun avviso', ottenuto:`subito «${s1}»; dopo 9 s «${s2}» (priorità al Gruppo: ${e}); riaperta «${s3}»`, difetto:e === '[]' && /diversi/.test(s2)}; });
// b3: riordino la tabella dello staff
if(vuole('b3')) await ripeti('b3 scambio due righe della tabella dello staff', async () => {
  const {db, cu} = conNec(); db.t.pee_archivi[0].data.scheda.pp.staffTab = [{ruolo:'CU', nome:'Elena Finta', mail:'elena@x.it', prof:'Insegnante'}, {ruolo:'VCU', nome:'Bruno Finto', mail:'b@x.it', prof:'Idraulico'}]; const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'x'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(4000);
  await tocca(w); await w.ev(() => { scheda.pp.staffTab.reverse(); saveDataDebounced(); }); await sleep(6000); await riapri(w); const s = await stato(w), p = JSON.stringify(carta(db).q.st.prof); await w.ctx.close(); return {atteso:'gli stessi testi in altro ordine: nessun avviso', ottenuto:`al Gruppo ${p}; «${s}»`, difetto:/diversi/.test(s)}; });
// b4: cambio il nome dell'Unità
if(vuole('b4')) await ripeti('b4 cambio il nome dell’Unità dopo la consegna', async () => {
  const {db, cu} = conNec(); const w = await chi(db, cu); await apriCarta(w); await w.P.fill(campo, 'x'); await sleep(1500); await w.P.click('#cdu-go'); await sleep(4000);
  await tocca(w); await w.ev(() => { setUnitName('Reparto Nuovo Nome'); scheda.pp.numTot = '24'; saveDataDebounced(); }); await sleep(8000); await riapri(w); const s = await stato(w), c = carta(db); await w.ctx.close(); return {atteso:'nome aggiornato, oppure la pagina dice che è diverso', ottenuto:`al Gruppo «${c.unita}» con ${c.n.tot} ragazzi; pagina «${s}»`, difetto:c.unita !== 'Reparto Nuovo Nome' && !/diversi|di nuovo/.test(s)}; });
// b5: due dispositivi: dal primo cambio il totale, dal secondo le pattuglie, quasi insieme. Alla fine Gruppo = progetto? E quante scritture?
if(vuole('b5')) for(const vivo of [true, false]) await ripeti('b5 due dispositivi cambiano numeri diversi quasi insieme (' + (vivo ? 'collegati' : 'il secondo non riceve gli aggiornamenti in diretta') + ')', async () => {
  const {db, cu} = conNec(); const a = await chi(db, cu); await apriCarta(a); await a.P.fill(campo, 'x'); await sleep(1500); await a.P.click('#cdu-go'); await sleep(5000); const b = await chi(db, cu); await b.ev(() => { shOpen('a1', 0); }).catch(() => {}); await sleep(4500); if(!vivo) await b.ev(() => { window.__sbEmit = () => {}; });
  let sc = 0; const h = db.handle.bind(db); db.handle = (r, p) => { if(isC(r, 'update')) sc++; return h(r, p); };
  await a.P.bringToFront(); await tocca(a); await a.ev(() => { scheda.pp.numTot = '30'; saveDataDebounced(); }); await sleep(300); await b.P.bringToFront(); await tocca(b); await b.ev(() => { scheda.pp.numPatt = '4'; saveDataDebounced(); }); await sleep(30000); const s30 = sc; await sleep(20000);
  const g = carta(db).n, p = db.t.pee_archivi[0].data.scheda.pp; await a.ctx.close(); await b.ctx.close(); const ok = g.tot === +p.numTot && (g.patt || 0) === +(p.numPatt || 0);
  return {atteso:'Gruppo uguale al progetto, poche scritture', ottenuto:`progetto totale ${p.numTot}, pattuglie ${p.numPatt}; al Gruppo totale ${g.tot}, pattuglie ${g.patt || 0}; scritture dell’aggiornamento: ${s30} in 30 s, ${sc} in 50 s`, difetto:!ok || sc > 6}; });
// b6: rete lenta (ogni richiesta 3 s): l'aggiornamento si rincorre?
if(vuole('b6')) await ripeti('b6 due schede che consegnano e aggiornano con rete a 2 s per richiesta: si rincorrono?', async () => {
  const {db, cu} = conNec(); const a = await chi(db, cu); await apriCarta(a); await a.P.fill(campo, 'UNO'); await sleep(1500); await a.P.click('#cdu-go'); await sleep(5000);
  const P2 = await a.ctx.newPage(); await P2.goto(a.P.url()); await sleep(3500); const b = {P:P2, ev:(f, x) => P2.evaluate(f, x)}; await apriCarta(b); let sc = 0, let0 = 0; const h = db.handle.bind(db); db.handle = async (r, p) => { if(isC(r, 'update')) sc++; if(isC(r)) let0++; await sleep(2000); return h(r, p); };
  await a.P.bringToFront(); await tocca(a); await a.ev(() => { scheda.pp.numTot = '30'; saveDataDebounced(); }); await sleep(4500); await b.P.bringToFront(); await b.P.fill(campo, 'DUE'); await b.P.click('#cdu-go'); await sleep(45000); const s1 = sc, l1 = let0; await sleep(20000);
  const c = carta(db), p = db.t.pee_archivi[0].data.scheda; await a.ctx.close(); return {atteso:'si ferma; al Gruppo «DUE» e 30', ottenuto:`al Gruppo «${(c.r.gs || {}).n}», totale ${c.n.tot}; progetto «${(p.cdu.r.gs || {}).n}», ${p.pp.numTot}; scritture ${s1} poi ${sc}; richieste ${l1} poi ${let0}`, difetto:(c.r.gs || {}).n !== 'DUE' || c.n.tot !== 30 || sc > s1 + 1}; });
await fine();
