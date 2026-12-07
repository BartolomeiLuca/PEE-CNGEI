// Carico graduale sulla COPIA: N persone, gruppi da 5 su un Piano di Gruppo ciascuno.
// Ogni persona: apre il piano, si abbona al tempo reale, salva a intervalli casuali (stile salvataggio automatico),
// su conflitto PE409 rilegge e riprova (come pnUnisci), su evento realtime di altri rilegge (come pnRicarica).
import fs from 'node:fs';
import { mk, Stat, sleep, stopped, dati, datiP } from './common.mjs';

const N = +process.argv[2] || 10, DUR = (+process.argv[3] || 120) * 1000;
const IMIN = +(process.env.IMIN || 4000), IMAX = +(process.env.IMAX || 10000), KB = +(process.env.KB || 100), GR = 5;
const S = JSON.parse(fs.readFileSync('/home/claude/stress/sessions.json'));
const ora = () => new Date().toISOString().slice(11, 19) + 'Z';
const STRUCT = process.env.STRUCT || process.env.PATCH, PATCH = process.env.PATCH, RET = process.env.RET, EVT = process.env.EVT, PRE = process.env.PRE;
const st = { pre: new Stat('pre-controllo'), salva: new Stat('salva'), conflitto: new Stat('conflitto(PE409)'), ricarica: new Stat('ricarica'), apri: new Stat('apri piano'), elenco: new Stat('elenco'), rt: new Stat('ritardo realtime') };
const salvatoA = new Map();      // piano|rev -> istante in cui il salvataggio è tornato
let finestraErr = 0, finito = false, conta = { salvati: 0, conflitti: 0, riprese: 0, fallite: 0, eventi: 0, pre: 0, evtUsati: 0, evtSenzaDati: 0 };

async function accedi(i) {
  const sb = mk(); const { error } = await sb.auth.setSession({ access_token: S[i].access_token, refresh_token: S[i].refresh_token });
  if (error) throw new Error('sessione ' + i + ': ' + error.message); return sb;
}
async function timed(stat, fn) {
  const t = performance.now(), ac = new AbortController(), to = setTimeout(() => ac.abort(), 25000);
  try { const r = await fn(ac.signal); clearTimeout(to); const { error } = r || {}; if (error) { stat.ko(ac.signal.aborted ? 'timeout25s' : (error.code || error.message)); if (ac.signal.aborted || /^5/.test(String(error.code)) || /timeout|fetch/i.test(error.message || '')) finestraErr++; return r; } stat.ok(performance.now() - t); return r; }
  catch (e) { clearTimeout(to); stat.ko(ac.signal.aborted ? 'timeout25s' : e.message); finestraErr++; return { error: e }; }
}

console.log(`[${ora()}] avvio: ${N} persone · ${Math.ceil(N / GR)} Piani da ~${KB} KB · intervallo ${IMIN}-${IMAX} ms · durata ${DUR / 1000} s`);

// preparazione: un titolare per gruppo crea il piano e invita gli altri
const gruppi = [];
for (let g = 0; g * GR < N; g++) {
  const ids = []; for (let k = 0; k < GR && g * GR + k < N; k++) ids.push(g * GR + k);
  const own = await accedi(ids[0]);
  const { data: p, error } = await own.from('pee_piani').insert({ tipo: 'gruppo', titolo: 'Carico ' + g, anno_inizio: 2026, durata: 3, data: STRUCT ? datiP(KB, 'g' + g) : dati(KB, 'g' + g) }).select('*').single();
  if (error) throw new Error('crea piano ' + g + ': ' + error.message);
  for (const i of ids.slice(1)) { const r = await own.from('pee_piani_membri').insert({ piano_id: p.id, email: S[i].email, ruolo: 'collaboratore' }); if (r.error) throw new Error('invito: ' + r.error.message); }
  gruppi.push({ p, ids, own });
}
console.log(`[${ora()}] piani creati: ${gruppi.length}`);

async function lavora(i, gi, g) {
  const sb = i === g.ids[0] ? g.own : await accedi(i);
  const PID = g.p.id; let loc = null, salvando = false, mod = 0;
  // elenco + apertura come all'ingresso nell'app
  await timed(st.elenco, s => sb.from('pee_piani').select('id,owner_id,owner_email,tipo,titolo,anno_inizio,durata,stato,archivio_id,rev,updated_at,updated_by_nome,created_at').order('updated_at', { ascending: false }).abortSignal(s));
  const r0 = await timed(st.apri, s => sb.from('pee_piani').select('*').eq('id', PID).abortSignal(s).maybeSingle()); loc = r0 && r0.data; if (!loc) return;
  const ricarica = async () => { const r = await timed(st.ricarica, s => sb.from('pee_piani').select('*').eq('id', PID).abortSignal(s).maybeSingle()); if (r && r.data) { loc = r.data; } return r; };
  const ch = process.env.NORT ? null : sb.channel('c-' + i + Math.random().toString(36).slice(2, 6))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pee_piani', filter: 'id=eq.' + PID }, async ev => {
      const n = ev && ev.new; if (!n) return; conta.eventi++;
      const t = salvatoA.get(PID + '|' + n.rev); if (t) st.rt.ok(Math.max(0, performance.now() - t));
      if (n.rev === loc.rev || salvando) return; if (EVT) { if (n.data && n.rev > loc.rev) { loc = n; conta.evtUsati++; return; } conta.evtSenzaDati++; } await ricarica();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pee_piani_giri', filter: 'piano_id=eq.' + PID }, () => {});
  if(ch) await new Promise(res => { const to = setTimeout(res, 15000); ch.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(to); res(); } }); });
  await sleep(Math.random() * 3000);
  const fine = Date.now() + DUR;
  while (Date.now() < fine && !stopped() && !finito) {
    await sleep(IMIN + Math.random() * (IMAX - IMIN));
    if (Date.now() >= fine || stopped()) break;
    salvando = true; let ok = false;
    for (let tent = 0; tent < 6 && !ok && !stopped(); tent++) {
      if (PRE) { const pr = await timed(st.pre, sg => sb.from('pee_piani').select('rev').eq('id', PID).abortSignal(sg).maybeSingle()); if (pr && pr.data && pr.data.rev !== loc.rev) { conta.pre++; await ricarica(); } }
      const d = JSON.parse(JSON.stringify(loc.data)); if (STRUCT) { d.spunti = (d.spunti || []).filter(x => x.id !== 'u' + i).concat([{ id: 'u' + i, t: 'modifica ' + (++mod) + ' ' + 'x'.repeat(200) }]); } else { d.mie = d.mie || {}; d.mie['u' + i] = 'modifica ' + (++mod) + ' ' + 'x'.repeat(200); }
      let r;
      if (PATCH) { r = await timed(st.salva, s => sb.rpc('pee_piano_salva_chiavi', { p_id: PID, p_rev: loc.rev, p_chiavi: { spunti: d.spunti }, p_togli: [] }).abortSignal(s)); if (r && r.data && r.data.length) r = { data: { id: PID, rev: r.data[0].nuova_rev, updated_at: r.data[0].nuovo_ts } }; else if (r && !r.error) r = { error: { code: 'vuoto', message: 'nessuna riga' } }; }
      else r = await timed(st.salva, s => sb.from('pee_piani').update({ data: d, rev: loc.rev }).eq('id', PID).abortSignal(s).select(RET ? 'id,rev,updated_at' : '*').maybeSingle());
      if (r && r.data) { loc = (RET || PATCH) ? Object.assign({}, loc, { data: d, rev: r.data.rev, updated_at: r.data.updated_at }) : r.data; salvatoA.set(PID + '|' + r.data.rev, performance.now()); conta.salvati++; if (tent) conta.riprese++; ok = true; }
      else if (r && r.error && (r.error.code === 'PE409' || /modificato da un.altra persona/i.test(r.error.message || ''))) { conta.conflitti++; st.conflitto.ok(0); await ricarica(); await sleep(200 + Math.random() * 800); }
      else { conta.fallite++; await sleep(1500); }
    }
    salvando = false;
  }
  if(ch) await sb.removeChannel(ch);
}

// sorveglianza: ogni 10 s una riga di stato; se il server soffre si ferma tutto da solo
const t0 = Date.now();
const mon = setInterval(() => {
  console.log(`[${ora()}] +${Math.round((Date.now() - t0) / 1000)}s salvati ${conta.salvati} · conflitti ${conta.conflitti} · eventi ${conta.eventi} · fallite ${conta.fallite} · errori/10s ${finestraErr}`);
  if (finestraErr >= 15) { console.log('!!! TROPPI ERRORI: ARRESTO AUTOMATICO'); fs.writeFileSync('/tmp/STOP', 'auto'); }
  finestraErr = 0;
}, 10000);

const tutti = []; gruppi.forEach((g, gi) => g.ids.forEach(i => tutti.push(lavora(i, gi, g).catch(e => console.log('lavoratore', i, 'errore:', e.message)))));
await Promise.all(tutti); clearInterval(mon); finito = true;
console.log(`[${ora()}] fine carico`);
console.log('varianti: STRUCT=' + !!STRUCT + ' PATCH=' + !!PATCH + ' RET=' + !!RET + ' EVT=' + !!EVT + ' PRE=' + !!PRE);
for (const k of Object.keys(st)) console.log(st[k].riga());
console.log(`totali: salvati ${conta.salvati} · conflitti ${conta.conflitti} (risolti al tentativo successivo ${conta.riprese}) · fallite ${conta.fallite} · eventi ricevuti ${conta.eventi} · eventi usati al posto della rilettura ${conta.evtUsati} · eventi SENZA dati ${conta.evtSenzaDati} · pre-controlli che hanno evitato una scrittura ${conta.pre}`);
// pulizia
for (const g of gruppi) await g.own.from('pee_piani').delete().eq('id', g.p.id);
console.log(`[${ora()}] piani eliminati`);
process.exit(0);
