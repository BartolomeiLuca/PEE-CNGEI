// Costo di UN salvataggio al crescere del Piano (persona sola, poi 10 in parallelo su Piani diversi).
import fs from 'node:fs';
import { mk, dati, sleep, stopped } from './common.mjs';
const S = JSON.parse(fs.readFileSync('/home/claude/stress/sessions.json'));
const accedi = async i => { const sb = mk(); await sb.auth.setSession({ access_token: S[i].access_token, refresh_token: S[i].refresh_token }); return sb; };
const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a.length ? Math.round(a[Math.min(a.length - 1, Math.floor(p * a.length))]) : 0; };
const ac = (ms = 25000) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
const KB = (process.argv[2] || '40,100,250,500,1000').split(',').map(Number);
const mine = []; const sb0 = await accedi(0);
console.log('KB reali | salva 1 persona (p50 / max ms) | rilettura (p50 ms) | 10 in parallelo su 10 Piani: salva p50 / p95 / max ms · errori');
for (const kb of KB) {
  if (stopped()) break;
  const d0 = dati(kb, 'x'); const reali = Math.round(JSON.stringify(d0).length / 1024);
  const { data: p, error } = await sb0.from('pee_piani').insert({ tipo: 'gruppo', titolo: 'Dim ' + kb, anno_inizio: 2026, durata: 3, data: d0 }).select('*').single();
  if (error) { console.log(kb, 'crea:', error.message); continue; } mine.push([sb0, p.id]);
  let rev = p.rev; const ts = [], tr = [];
  for (let k = 0; k < 8; k++) {
    let t = performance.now(); const d = dati(kb, 'v' + k);
    const r = await sb0.from('pee_piani').update({ data: d, rev }).eq('id', p.id).select('*').abortSignal(ac()).maybeSingle();
    if (r.data) { rev = r.data.rev; ts.push(performance.now() - t); } else console.log('  salva err', r.error && (r.error.code + ' ' + r.error.message));
    t = performance.now(); const l = await sb0.from('pee_piani').select('*').eq('id', p.id).abortSignal(ac()).maybeSingle(); if (l.data) tr.push(performance.now() - t);
  }
  // 10 in parallelo, ognuno sul proprio Piano, 4 giri
  const gruppi = await Promise.all(Array.from({ length: 10 }, async (_, j) => { const sb = await accedi(j); const r = await sb.from('pee_piani').insert({ tipo: 'gruppo', titolo: 'Par ' + kb + '-' + j, anno_inizio: 2026, durata: 3, data: d0 }).select('*').single(); if (r.data) mine.push([sb, r.data.id]); return { sb, p: r.data }; }));
  const tp = [], er = {};
  for (let giro = 0; giro < 4 && !stopped(); giro++) {
    await Promise.all(gruppi.map(async g => { if (!g.p) return; const t = performance.now(); const r = await g.sb.from('pee_piani').update({ data: dati(kb, 'p' + giro), rev: g.p.rev }).eq('id', g.p.id).select('*').abortSignal(ac()).maybeSingle(); if (r.data) { g.p = r.data; tp.push(performance.now() - t); } else { const c = (r.error && (r.error.code || r.error.message)) || '?'; er[c] = (er[c] || 0) + 1; } }));
    await sleep(500);
  }
  console.log(`${String(reali).padStart(5)} | ${String(q(ts, .5)).padStart(5)} / ${String(q(ts, 1)).padStart(5)} | ${String(q(tr, .5)).padStart(5)} | ${q(tp, .5)} / ${q(tp, .95)} / ${q(tp, 1)} · ${Object.entries(er).map(([k, v]) => k + '×' + v).join(' ') || 'nessuno'}`);
  if (q(tp, .95) > 8000) { console.log('lento: mi fermo qui'); break; }
}
for (const [sb, id] of mine) await sb.from('pee_piani').delete().eq('id', id);
console.log('pulizia fatta'); process.exit(0);
