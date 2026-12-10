// PP del Capo Gruppo (10/12): chiavi dei commenti con l'id della voce. (1) il compilatore arriva alla RIGA ESATTA dell'editor per ogni voce delle Sezioni 1–5;
// (2) riordinando Obiettivi, attività e azioni il confronto tra giri non segna «modificato» per errore; (3) il turno vale nei due sensi (il revisore è bloccato quando tocca al compilatore).
import { FakeDB, serve, launch, person, loginAs, sleep, ok, summary } from './harness.mjs';
import { devices } from 'playwright';
process.env.SITE = process.env.SITE || '/tmp/site_pre';
const PROFILES = {
  'safari-mac': ['webkit', devices['Desktop Safari']], 'iphone': ['webkit', devices['iPhone 13']], 'iphone-se': ['webkit', devices['iPhone SE']],
  'ipad': ['webkit', devices['iPad (gen 7)']], 'ipad-land': ['webkit', devices['iPad Pro 11 landscape']],
  'firefox-win': ['firefox', devices['Desktop Firefox']], 'firefox-small': ['firefox', {viewport:{width:400, height:800}}],
  'chrome-win': ['chromium', devices['Desktop Chrome']], 'edge-win': ['chromium', devices['Desktop Edge']],
  'android': ['chromium', devices['Pixel 7']], 'android-small': ['chromium', devices['Galaxy S8']], 'tablet-android': ['chromium', devices['Galaxy Tab S4']]
};
const _arg = process.argv[2] || 'chromium'; const _prof = PROFILES[_arg];
const eng = _prof ? _prof[0] : _arg; const DEV = Object.assign({}, _prof ? _prof[1] : {viewport:{width:1280, height:900}}); delete DEV.defaultBrowserType; if(eng === 'firefox') delete DEV.isMobile;
const base = (await serve()) + 'anteprima/'; const db = new FakeDB(); db.sql14 = true; db.sqlLettura = true;
const A = db.addUser('anna@x.it', 'password123', 'Anna Rossi');
db.t.pee_profili.push({user_id:A.id, nome:'Anna Rossi', ruolo:'cg', branca:'', sezione:'Pesaro', gruppo:'2', area_rcdf:'altoadriatico', dashboard:{}});
const now = new Date().toISOString();
db.t.pee_piani.push({id:'g1', owner_id:A.id, owner_email:'anna@x.it', tipo:'gruppo', titolo:'Piano di Gruppo Pesaro 2', anno_inizio:2026, durata:3, stato:'bozza', archivio_id:null, rev:1, updated_at:now, created_at:now,
  data:{v:1, titolareNome:'x', analisi:[], swot:null, obiettivi:[], azioni:[], uniti:[], spunti:[], spg:[], tappe:[], delibera:{data:'', luogo:''}, sezione:'Pesaro'}});
const T = s => 'testo ' + s;
const data = {v:1, MODE:'staff', STAFF_TYPE:'misto', STAFF_RUOLO:'CG', UNIT_NAME:'', obs:{}, pris:{}, scheda:{tipoProgetto:'PP', ppModello:'cg2', annoScout:'2026-27', pp:{nome:'Anna Rossi', sezione:'Pesaro', gruppo:'2', mail:{area:'altoadriatico'}},
  cg2:{analisi:{}, scelte:{}, obiettivi:[
    {id:'oE', ent:'E', nec:'', testo:'Più collaborazione tra le Unità', idr:[{id:'e1', testo:'Una attività insieme per Branca', data:'2027-03-01'}, {id:'e2', testo:'Questionario finale', data:'2027-05-01'}]},
    {id:'oE2', ent:'E', nec:'', testo:'Capi più formati', idr:[{id:'e3', testo:'Tre Capi al corso', data:'2027-03-01'}]},
    {id:'oG', ent:'G', nec:'', testo:'Gruppo più numeroso', idr:[{id:'g1i', testo:'Almeno 30 ragazzi e ragazze', data:'2027-05-01'}, {id:'g2i', testo:'Sede in regola', data:'2027-05-01'}]}],
    piano:{id:'g1', titolo:'Piano di Gruppo Pesaro 2', stato:'bozza', obiettivi:[], cambi:[]},
    verifica:{a1:{bene:'bene uno', migliorare:'migliorare uno', aggiustamenti:'agg uno'}, a2:{bene:'bene due', migliorare:'migliorare due', aggiustamenti:'agg due'}, z1:{bene:'bene z', migliorare:'migl z', aggiustamenti:'agg z'}},
    valutazione:{idr:{e1:{esito:'si', note:'nota e1'}, g1i:{esito:'si', note:'nota g'}}, compl:{E:'complessiva E', A:'complessiva A'}, complessiva:''},
    percorsi:[{id:'pe', tipo:'E', ob:'oE', obTesto:'Più collaborazione tra le Unità', attivita:[
      {id:'a1', titolo:'Caccia al tesoro', rivolta:['L','E'], dal:'2026-10-05', persone:'Anna', lancio:'l1', sviluppo:'s1', conclusione:'c1', rielTipo:['cogn']},
      {id:'a2', titolo:'Gioco notturno', rivolta:['E','R'], dal:'2026-11-10', persone:'Anna', lancio:'l2', sviluppo:'s2', conclusione:'c2', rielTipo:['emo']},
      {id:'a3', titolo:'Festa di primavera', rivolta:['L','E','R'], dal:'2027-01-15', persone:'Anna', lancio:'l3', sviluppo:'s3', conclusione:'c3', rielTipo:['emo']}]},
      {id:'pa', tipo:'A', ob:'oG', obTesto:'Gruppo più numeroso', azioni:[{id:'z1', testo:'Tinteggiare la sede', dal:'2026-10-20', persone:'Genitori e Capi'}, {id:'z2', testo:'Volantini', dal:'2026-11-20', persone:'Capi'}]}]}}};
db.t.pee_archivi.push({id:'c1', user_id:A.id, anno:2026, titolo:'PP CG prova', meta:{mode:'staff', tipo:'PP', ppr:'cg2'}, data, created_at:'2026-10-20T10:00:00Z', updated_at:'2026-10-26T10:00:00Z'});
const br = await launch(eng);
const pa = await person(br, db, {ctx:DEV}), P = pa.page, ev = (f, a) => P.evaluate(f, a);
const errs = []; P.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await loginAs(P, base, A); await sleep(1500);
await ev(() => shOpen('c1', 0)); await sleep(3500);
for (let k = 0; k < 20 && !(await ev(() => !!document.getElementById('panel-pp')).catch(() => false)); k++) { await sleep(1000); await ev(() => shPP('0')).catch(() => 0); }

// ── 1. le chiavi del Word completo e il salto alla riga esatta ──
const keys = await ev(async () => { const html = await rvDocHTML('completo'), b = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html').body; return rvAnchors(b).filter(a => a.sec > 0).map(a => ({k:a.key, l:a.label, kind:a.kind, sec:a.sec})); });
ok(keys.length > 40, 'Word completo: ' + keys.length + ' ancore');
const ids = keys.filter(x => /@/.test(x.k));
console.log('KEYS', JSON.stringify(keys.filter(x => /^c:[245]/.test(x.k)).slice(0, 40).map(x => x.k)));
ok(ids.some(x => /^c:2\|[^|]*\|@ob_oE$/.test(x.k)) && ids.some(x => /\|@at_a2$/.test(x.k)) && ids.some(x => /\|@az_z1$/.test(x.k)) && ids.some(x => /\|@vr_a1$/.test(x.k)) && ids.some(x => /\|@ix_e1$/.test(x.k)), 'Le chiavi di Priorità, attività, azione, verifica e Indicatore portano l’id: ' + ids.slice(0, 5).map(x => x.k).join(' ; '));
ok(ids.some(x => /\|@at_a2~lancio$/.test(x.k)) && ids.some(x => /\|@ob_oE~necessità$/.test(x.k)) && ids.some(x => /\|@vr_a1~cosa-è-andato-bene$/.test(x.k)), 'Le righe dentro una voce sono «@id~riga»');
const res = [];
for (const x of keys) {
  const r = await ev(async (x) => { shPP(String(x.sec)); await new Promise(r => setTimeout(r, 120)); const p = {chiave:x.k, sec:x.sec, txt:''}; const tg = rpTarget(p); if (!tg) return {nul:true};
    const pn = document.getElementById('panel-pp'); const rk = (tg.el.closest && tg.el.closest('[data-rvk]')); return {in:!!(pn && pn.contains(tg.el)), rk:rk ? rk.getAttribute('data-rvk') : '', mode:tg.mode, tag:tg.el.tagName, txt:(tg.el.textContent || '').trim().slice(0, 40)}; }, x).catch(e => ({err:String(e).slice(0, 80)}));
  res.push(Object.assign({k:x.k}, r));
}
const nul = res.filter(r => r.nul || r.err || r.in === false);
ok(nul.length === 0, 'Ogni chiave del Word trova un punto nell’editor (' + (keys.length - nul.length) + '/' + keys.length + ')' + (nul.length ? ' — senza: ' + nul.slice(0, 5).map(r => r.k + (r.err ? ':' + r.err : '')).join(' ; ') : ''));
const wrong = res.filter(r => { const m = /@([^~]+)/.exec(r.k); return m && r.in && r.rk !== m[1]; });
ok(wrong.length === 0, 'Le chiavi con id arrivano nella scheda di QUELLA voce (' + wrong.length + ' fuori posto' + (wrong.length ? ': ' + wrong.slice(0, 4).map(r => r.k + '→' + r.rk).join(' ; ') : '') + ')');
const rows = res.filter(r => /~/.test(r.k) && r.in);
const exact = rows.filter(r => r.mode === 'afterField').length;
ok(rows.length > 10 && exact >= rows.length * 0.7, 'Le righe interne arrivano al campo preciso, non solo alla scheda (' + exact + '/' + rows.length + ')');
const pre = res.filter(r => /~(lancio|sviluppo|conclusione|a-chi-si-rivolge|quando|persone-coinvolte)$/.test(r.k)).filter(r => r.mode !== 'afterField');
ok(pre.length === 0, 'Lancio, Sviluppo, Conclusione, A chi si rivolge, Quando, Persone: sempre al campo (' + pre.map(r => r.k).slice(0, 3).join(' ; ') + ')');
// salto vero con rpGo: la scheda si apre da sola e il riquadro compare accanto alla riga
await ev(() => { window._rp.pts = [{id:'p1', n:1, chiave:'c:3|percorso-1-educativo|@at_a3~conclusione', sec:3, txt:'x', testo:'Manca la conclusione', autore_nome:'Luca', recepita:false}]; });
await ev(() => { document.querySelectorAll('[data-rvk="at_a3"]').forEach(d => { d.open = false; }); shPP('3'); }); await sleep(500);
await ev(() => rpGo(0)); await sleep(2500);
const go = await ev(() => { const d = document.querySelector('[data-rvk="at_a3"]'); return {open:!!(d && d.open), box:!!(d && d.querySelector('.rp-inl,.rp-inl-tr,[class*=rp-inl]'))}; });
ok(go.open, 'rpGo: l’attività a3 si apre da sola'); ok(go.box, 'rpGo: il riquadro del commento è dentro l’attività a3');

// ── 2. riordino: nessun «modificato» per errore ──
const html0 = await ev(() => rvDocHTML('completo'));
await ev(() => { const c = __cg.cg2(); c.obiettivi.reverse(); const P = __cg.cgPerc(); P[0].attivita.reverse(); P[1].azioni.reverse(); });
const html1 = await ev(() => rvDocHTML('completo'));
const diff = await ev(async ([h0, h1]) => { const B = h => new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html').body, a0 = rvAnchors(B(h0)), a1 = rvAnchors(B(h1)), nz = (an, t) => an.key.indexOf('@') >= 0 ? t.replace(/\b(Priorità|Attività|Azione|Indicatore)\s+\d+\b/g, '$1') : t, pm = {}; a0.forEach(a => { pm[a.key] = nz(a, rvBlockText(a)); });
  const mod = [], nw = []; a1.forEach(a => { const p = pm[a.key]; if (p === undefined) nw.push(a.key); else if (p !== nz(a, rvBlockText(a))) mod.push(a.key); }); return {mod, nw, n:a1.length}; }, [html0, html1]);
ok(diff.nw.length === 0, 'Dopo il riordino nessuna voce risulta «nuova» (' + diff.nw.slice(0, 3).join(' ; ') + ')');
ok(diff.mod.length === 0, 'Dopo il riordino di Obiettivi, attività e azioni nessuna voce risulta «modificata» (' + diff.mod.slice(0, 4).join(' ; ') + ')');
// e se cambia davvero un testo, quella (e solo quella) voce risulta modificata
await ev(() => { const P = __cg.cgPerc(); P[0].attivita.find(a => a.id === 'a2').lancio = 'lancio cambiato'; });
const html2 = await ev(() => rvDocHTML('completo'));
const d2 = await ev(async ([h0, h1]) => { const B = h => new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html').body, a0 = rvAnchors(B(h0)), a1 = rvAnchors(B(h1)), nz = (an, t) => an.key.indexOf('@') >= 0 ? t.replace(/\b(Priorità|Attività|Azione|Indicatore)\s+\d+\b/g, '$1') : t, pm = {}; a0.forEach(a => { pm[a.key] = nz(a, rvBlockText(a)); });
  return a1.filter(a => pm[a.key] !== undefined && pm[a.key] !== nz(a, rvBlockText(a))).map(a => a.key); }, [html0, html2]);
ok(d2.length === 1 && /@at_a2~lancio$/.test(d2[0]), 'Un testo davvero cambiato segna solo la sua riga: ' + d2.join(' ; '));
ok(errs.length === 0, 'nessun errore di pagina ' + errs.join(' | '));
await br.close(); summary(); process.exit(0);
