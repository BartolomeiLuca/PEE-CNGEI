// Piano (8/12): «Elimina il piano» — solo il titolare, numeri reali, Word prima, titolo da scrivere, «ho avvisato» se ci sono contributi altrui, cancellazione a cascata
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
const engine = process.argv[2] || 'chromium';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const base = (await serve()) + 'anteprima/';
const br = await launch(engine);
const db = new FakeDB();
const W = {};
async function entra(chi, nome, ruolo = 'cg'){
  const pa = await person(br, db); const P = pa.page;
  const u = db.addUser(chi + '@x.it', 'password123', nome);
  db.t.pee_profili.push({user_id:u.id, nome, ruolo, branca:null, sezione:'Pesaro', gruppo:'1', area_rcdf:'altoadriatico', dashboard:{}});
  await loginAs(P, base, u); await sleep(2200);
  W[chi] = {pa, P, u, ev: (f, a) => P.evaluate(f, a)}; return W[chi];
}
const luca = await entra('luca', 'Luca Titolare'), vice = await entra('vice', 'Vice Cotitolare', 'vcg'), lett = await entra('lett', 'Lettore Commissario', 'cds');
const cnt = (w, sel) => w.ev((s) => document.querySelectorAll(s).length, sel);
const txt = (w, sel) => w.ev((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const salvato = async (w, ms = 6000) => { const t0 = Date.now(); while(Date.now() - t0 < ms){ if(await w.ev(() => !PN.dirty && !PN.saving)) return true; await sleep(150); } return false; };
const disab = (w) => w.ev(() => document.getElementById('pn-xd-ok').disabled);
const scrivi = async (w, v) => { await w.P.fill('#pn-xd-t2', v); await sleep(120); };

// ── 1. creo il Piano dalla pagina ──
await luca.P.click("#sh-piani button[onclick=\"pnNuovo('gruppo')\"]"); await sleep(400);
await luca.P.click('#pn-n-ok'); await sleep(1200);
const pid = db.t.pee_piani[0].id; await salvato(luca);
const TIT = await luca.ev(() => PN.meta.titolo || PIANI_TIPI[PN.p.tipo]);
ok(!!pid && await luca.ev(() => PN.ruolo) === 'titolare', 'il titolare ha creato il Piano («' + TIT + '»)');

// ── 2. senza nessuno: la scheda c'è, niente casella «ho avvisato», basta il titolo ──
await luca.ev(() => pnSez('pan')); await sleep(300);
ok(await cnt(luca, '#pn-xd-b') === 0, 'in Panoramica non c\'è più nessun pulsante «Elimina»');
await luca.ev(() => pnBack()); await sleep(1200);
const ELI = '#sh-piani button[onclick^="pnElimina"]';
ok(await cnt(luca, ELI) === 1, 'nell\'elenco dei Piani, sulla riga del titolare, c\'è «Elimina»');
await luca.P.click(ELI); await sleep(1200);
ok(await cnt(luca, '#sh-dlg #pn-xd-t2') === 1 && await disab(luca) === true, 'si apre la finestra, «Elimina per sempre» è spento');
ok(await cnt(luca, '#pn-xd-av') === 0, 'senza altre persone né contributi non c\'è la casella «ho avvisato»');
ok(/Solo il testo del piano|persona|versione/.test(await txt(luca, '#pn-xd') || ''), 'la finestra dice cosa andrebbe perso');
await scrivi(luca, 'titolo sbagliato'); ok(await disab(luca) === true, 'un titolo sbagliato non accende il pulsante');
await luca.P.click('#sh-dlg .sh-btn.gh >> text=Annulla'); await sleep(300);
ok(db.t.pee_piani.length === 1 && await cnt(luca, '#sh-ov.show') === 0, 'Annulla chiude e non cancella nulla');

// ── 3. chi non è titolare non vede la scheda ──
await luca.ev((id) => PIANI.invita(id, 'vice@x.it', 'cotitolare', 'Vice Capo Gruppo', 'Vice'), pid);
await luca.ev((id) => PIANI.invita(id, 'lett@x.it', 'lettore', 'Commissario', 'Commissario'), pid);
for(const w of [vice, lett]){ await w.ev(() => shGoHome()); await sleep(1200); }
ok(await cnt(vice, '#sh-piani .pn-row') >= 1 && await cnt(lett, '#sh-piani .pn-row') >= 1, 'vice e lettore vedono il Piano nel loro elenco');
ok(await cnt(vice, ELI) === 0 && await cnt(lett, ELI) === 0, 'né il co-titolare né il lettore vedono «Elimina» nell\'elenco');
for(const w of [vice, lett]){ await w.ev((id) => pnOpen(id), pid); await sleep(1500); }
ok(await vice.ev(() => PN.ruolo) === 'cotitolare' && await lett.ev(() => PN.ruolo) === 'lettore', 'vice e lettore aprono il Piano con i loro ruoli');
for(const w of [vice, lett]){ await w.ev(() => { PN.sez = 'pan'; pnRender(); }); await sleep(300); }
ok(await cnt(vice, '#pn-xd-b') === 0 && await cnt(lett, '#pn-xd-b') === 0, 'in Panoramica non compare nulla per loro');
const delVice = await vice.ev(async (id) => { try{ await PIANI.elimina(id); return 'eliminato'; }catch(e){ return 'rifiutato'; } }, pid);
ok(delVice === 'rifiutato' && db.t.pee_piani.length === 1, 'anche chiamando la funzione, il co-titolare non può eliminare (permessi del database)');

// ── 4. con persone e contributi: numeri, casella, titolo ──
const gid = 'g-' + pid;
db.t.pee_piani_giri.push({id:gid, piano_id:pid, n:1, ritmo:'standard', fase:'giro1', stato:'chiuso', scadenza:null, aperto_da:luca.u.id, aperto_il:new Date().toISOString(), chiuso_il:new Date().toISOString(), chiusura_tipo:'completa'});
db.t.pee_piani_contributi.push({id:'c1', giro_id:gid, piano_id:pid, autore_id:vice.u.id, autore_nome:'Vice', tipo:'carte', data:{}, consegnato:true, consegnato_il:new Date().toISOString()});
db.t.pee_piani_contributi.push({id:'c2', giro_id:gid, piano_id:pid, autore_id:vice.u.id, autore_nome:'Vice', tipo:'unita', data:{}, consegnato:true, consegnato_il:new Date().toISOString()});
db.t.pee_piani_risposte = db.t.pee_piani_risposte || []; db.t.pee_piani_risposte.push({piano_id:pid, azione_id:'a1', branca:'L', stato:'fatta', attivita:'x', quando:null, motivo:'', autore_id:vice.u.id, autore_nome:'Vice'});
await luca.P.click(ELI); await sleep(1500);
const t = await txt(luca, '#pn-xd') || '';
ok(/2 persone con accesso/.test(t), 'conta le persone invitate (2) — «' + t.slice(0, 160) + '»');
ok(/1 giro di Ascolto/.test(t) && /1 carta di ambito/.test(t) && /1 Carta di Unità/.test(t) && /1 risposta delle Branche/.test(t), 'conta giri, Carte di ambito, Carte di Unità e risposte delle Branche');
ok(await cnt(luca, '#pn-xd-av') === 1, 'con contributi altrui compare «Ho avvisato le persone»');
await scrivi(luca, TIT); ok(await disab(luca) === true, 'titolo giusto ma senza «ho avvisato»: il pulsante resta spento');
await luca.P.check('#pn-xd-av'); await sleep(150);
ok(await disab(luca) === false, 'titolo giusto + «ho avvisato»: il pulsante si accende');
await scrivi(luca, TIT.toUpperCase() + '  '); ok(await disab(luca) === false, 'maiuscole e spazi finali non contano');
await scrivi(luca, TIT.slice(0, -1)); ok(await disab(luca) === true, 'un titolo incompleto lo spegne di nuovo');
ok(await cnt(luca, '#sh-dlg button[onclick="pnScarica()"]') === 1, 'c\'è «Scarica prima il Word del piano»');

// ── 5. elimino davvero ──
await scrivi(luca, TIT);
await luca.P.click('#pn-xd-ok'); await sleep(1500);
ok(db.t.pee_piani.length === 0, 'il Piano è sparito dal database');
ok(db.t.pee_piani_membri.length === 0 && db.t.pee_piani_giri.length === 0 && db.t.pee_piani_contributi.length === 0 && (db.t.pee_piani_risposte || []).length === 0, 'sono spariti a cascata inviti, giri, Carte e risposte');
ok(await luca.ev(() => SH.view) !== 'piano' && await cnt(luca, '#sh-ov.show') === 0, 'il titolare torna all\'elenco dei Piani, finestra chiusa');
await sleep(1200);
ok(await lett.ev(() => PN.perso) === 'accesso' && await cnt(lett, '.pn-avv[role=alert]') >= 1, 'il lettore con la pagina aperta vede subito «non hai più accesso» (senza ricaricare)');
ok(await vice.ev(() => PN.perso) === 'accesso', 'anche il co-titolare con la pagina aperta');
ok(await vice.ev((id) => PIANI.apri(id), pid) === null && await lett.ev((id) => PIANI.apri(id), pid) === null, 'le altre persone non lo trovano più (apri → nessun accesso)');
ok((await luca.ev(() => PIANI.elenco())).length === 0, 'l\'elenco del titolare è vuoto');

summary();
await br.close(); process.exit(0);
