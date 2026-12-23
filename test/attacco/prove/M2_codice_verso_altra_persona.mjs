// M2 · Seguito di M1: chi scrive il PP del Capo Gruppo mette il codice in un identificativo e poi (a) condivide il progetto con un'altra persona, (b) lo manda in revisione. Aprendolo, parte con l'account di chi legge?
import fs from 'fs'; import { avvia, fine, ripeti, chi, utente, sleep, FakeDB } from '../lib.mjs'; await avvia(); const D = JSON.parse(fs.readFileSync('/home/claude/pee-cngei/dati_prova/dati.json', 'utf8'));
const X = `x"><img src=x onerror="window.top.__preso=(window.top.__preso||0)+1">`;
for(const modo of ['progetto condiviso', 'giro di revisione']) await ripeti('M2 ' + modo, async () => {
  const db = new FakeDB(); db.sql14 = true; const a = utente(db, 'anna@x.it', 'Anna Finta', 'cg'), b = utente(db, 'bruno@x.it', 'Bruno Revisore', 'for'); const data = JSON.parse(JSON.stringify(D.datiPP)); const c = data.scheda.cg2; c.obiettivi[1].id = X; c.obiettivi[1].idr[0].id = X;
  c.percorsi = [{id:'pe', tipo:'E', ob:'xE1', attivita:[{id:X, titolo:'a', rivolta:['L']}]}, {id:'pa', tipo:'A', ob:'', azioni:[{id:X, testo:'z'}]}]; const meta = JSON.parse(JSON.stringify(D.metaPP)); const T = {created_at:'2026-10-01T10:00:00Z'};
  db.t.pee_archivi.push({id:'c1', user_id:a.id, anno:2026, titolo:'PP', meta, data, ...T, updated_at:'2026-10-01T10:00:00Z'});
  db.t.pee_membri.push({id:'mm1', archivio_id:'c1', owner_id:a.id, owner_email:'anna@x.it', email:'bruno@x.it', ruolo:'lettore', visto_il:'2026-10-02T10:00:00Z', ...T}); db.ammessi.push('bruno@x.it');
  db.t.pee_giri.push({id:'gr1', archivio_id:'c1', owner_id:a.id, n:1, sezioni:[1, 2, 3], messaggio:'', nota:'', data:Object.assign(JSON.parse(JSON.stringify(data)), {meta:{anno:2026, titolo:'PP'}}), meta:{nome:'Anna Finta', titolo:'PP', anno:2026, fascia:'CG'}, ...T}); db.t.pee_giri_dest.push({id:'gd1', giro_id:'gr1', email:'bruno@x.it', ruolo:'revisore', visto_il:null, ...T});
  const w = await chi(db, b); if(modo === 'progetto condiviso'){ await w.ev(() => { clOpenShared('c1'); }).catch(() => {}); await sleep(4000); for(const s of ['2', '3', '4']){ await w.ev(s => shPP(s), s).catch(() => {}); await sleep(600); } } else { await w.ev(() => { ppGiroApriQui('gr1'); }).catch(() => {}); await sleep(9000); }
  const r = await w.ev(() => ({partito:window.__preso || 0, doc:!!document.getElementById('rv-doc'), utente:CL.user && CL.user.email, sezione:!!document.querySelector('#panel-pp') && document.querySelector('#panel-pp').innerText.length})); await w.ctx.close();
  return {atteso:'il codice non parte', ottenuto:JSON.stringify(r), difetto:r.partito > 0}; });
await fine();
