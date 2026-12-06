// Un Ascolto con N persone: carte di ambito (salvataggi ripetuti + consegna), Mazzo persona anonimo, letture di stato, tempo reale, chiusura.
import fs from 'node:fs';
import { mk, Stat, sleep, stopped } from './common.mjs';
const N = +process.argv[2] || 50, S = JSON.parse(fs.readFileSync('/home/claude/stress/sessions.json'));
const st = Object.fromEntries(['piano', 'giro_apri', 'carte_salva', 'consegna', 'persona', 'stato', 'contributi', 'chiudi', 'letture_chiuso'].map(k => [k, new Stat(k)]));
const ora = () => new Date().toISOString().slice(11, 19) + 'Z';
const T = async (stat, fn) => { const t = performance.now(), c = new AbortController(), to = setTimeout(() => c.abort(), 25000); try { const r = await fn(c.signal); clearTimeout(to); if (r && r.error) { stat.ko(c.signal.aborted ? 'timeout25s' : (r.error.code || r.error.message)); } else stat.ok(performance.now() - t); return r || {}; } catch (e) { clearTimeout(to); stat.ko('eccezione ' + e.message); return { error: e }; } };
const acc = async i => { const sb = mk(); await sb.auth.setSession({ access_token: S[i].access_token, refresh_token: S[i].refresh_token }); return sb; };
const txt = n => ('Cosa ho visto e cosa propongo per il Gruppo, con qualche dettaglio concreto. ').repeat(Math.ceil(n / 70)).slice(0, n);
const carte = k => ({ v: 1, a: Object.fromEntries(['educativa', 'formativa', 'gestionale', 'sviluppo', 'territorio'].map(a => [a, { v: txt(500) + k, c: txt(500), p: txt(300), b: false }])) });
const voci = [{ q: 'p1', scelta: ['piu'], testo: 'sorpresa' }, { q: 'p2', scelta: ['molto'], testo: '' }, { q: 'p3', scelta: ['si'], testo: '' }, { q: 'p4', scelta: ['tutor', 'cu'], testo: '' }, { q: 'p5', scelta: ['si'], testo: '' }, { q: 'p6', scelta: ['metodo'], testo: '' }, { q: 'p7', scelta: ['agio'], testo: '' }, { q: 'p8', scelta: [], testo: 'una cosa che funziona' }];

const own = await acc(0);
const { data: p, error: e0 } = await T(st.piano, s => own.from('pee_piani').insert({ tipo: 'gruppo', titolo: 'Ascolto prova', anno_inizio: 2026, durata: 3, data: {} }).select('id').single());
if (e0 || !p) { console.log('piano:', e0); process.exit(1); }
for (let i = 1; i < N; i++) { const r = await own.from('pee_piani_membri').insert({ piano_id: p.id, email: S[i].email, ruolo: 'collaboratore' }); if (r.error) { console.log('invito', i, r.error.message); process.exit(1); } }
const g0 = await T(st.giro_apri, s => own.rpc('pee_piano_giro_apri', { p: p.id, ritmo_: 'standard', fase_: 'giro1', scadenza_: null }));
if (g0.error) { console.log('apri giro:', g0.error.message); process.exit(1); }
const G = g0.data; console.log(`[${ora()}] Ascolto aperto per ${N} persone (giro ${String(G).slice(0, 8)})`);
let eventi = 0, errori = 0;
const lav = async i => {
  const sb = i === 0 ? own : await acc(i);
  const ch = sb.channel('a' + i + Math.random().toString(36).slice(2, 5)).on('postgres_changes', { event: '*', schema: 'public', table: 'pee_piani_giri', filter: 'piano_id=eq.' + p.id }, () => { eventi++; }).subscribe();
  await sleep(Math.random() * 4000);
  // le carte si scrivono con salvataggio automatico: 6 salvataggi in circa 40 s
  let ex = null;
  for (let k = 0; k < 6; k++) {
    if (!ex) { const r = await T(st.carte_salva, s => sb.from('pee_piani_contributi').insert({ giro_id: G, tipo: 'carte', data: carte(k), consegnato: false }).select('id').abortSignal(s).single()); ex = r.data && r.data.id; }
    else await T(st.carte_salva, s => sb.from('pee_piani_contributi').update({ data: carte(k), consegnato: false }).eq('id', ex).select('id').abortSignal(s).maybeSingle());
    await sleep(5000 + Math.random() * 5000);
  }
  await T(st.consegna, s => sb.from('pee_piani_contributi').update({ data: carte(9), consegnato: true }).eq('id', ex).select('id').abortSignal(s).maybeSingle());
  await T(st.persona, s => sb.rpc('pee_piano_giro_persona', { g: G, voci }));
  for (let k = 0; k < 3; k++) {            // dopo la consegna: legge gli altri contributi e lo stato
    await T(st.contributi, s => sb.from('pee_piani_contributi').select('id,giro_id,autore_id,autore_nome,tipo,data,consegnato,consegnato_il,updated_at').eq('giro_id', G).order('created_at').abortSignal(s));
    await T(st.stato, s => sb.rpc('pee_piano_giro_stato', { g: G }));
    await sleep(3000 + Math.random() * 3000);
  }
  await sb.removeChannel(ch);
};
const t0 = Date.now(); const mon = setInterval(() => console.log(`[${ora()}] +${Math.round((Date.now() - t0) / 1000)}s eventi ${eventi}`), 20000);
await Promise.all(Array.from({ length: N }, (_, i) => lav(i).catch(e => { errori++; console.log('lavoratore', i, e.message); })));
clearInterval(mon);
// chiusura e letture ad Ascolto chiuso (come fa il Capo Gruppo)
await T(st.chiudi, s => own.rpc('pee_piano_giro_chiudi', { g: G, tipo_: 'anticipata' }));
const n = await own.from('pee_piani_giri_persona').select('id').eq('giro_id', G);
const vo = await T(st.letture_chiuso, s => own.from('pee_piani_voci_anonime').select('q,scelta,testo,giorno').eq('giro_id', G).abortSignal(s));
console.log(`persone che hanno risposto: ${(n.data || []).length} · voci anonime lette: ${(vo.data || []).length} · eventi realtime ricevuti: ${eventi} · lavoratori in errore: ${errori}`);
for (const k of Object.keys(st)) console.log(st[k].riga());
await own.from('pee_piani').delete().eq('id', p.id); console.log('pulizia fatta'); process.exit(0);
