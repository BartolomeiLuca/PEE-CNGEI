// Salvataggio dei progetti personali come fa clPush: select updated_at → update {data, meta} con controllo su updated_at → select updated_at.
// N persone, ciascuna sul proprio progetto. DUTY = quota di tempo in cui la persona sta scrivendo (1 = senza pause, caso peggiore).
import fs from 'node:fs';
import { mk, Stat, sleep, stopped, dati } from './common.mjs';
const N = +process.argv[2] || 50, DUR = (+process.argv[3] || 60) * 1000, KB = +(process.env.KB || 29), DUTY = +(process.env.DUTY || 1);
const DEB = +(process.env.DEB || 1200);   // pausa dell'app dopo l'ultima modifica
const S = JSON.parse(fs.readFileSync('/home/claude/stress/sessions.json'));
const RT = process.env.RT; let ev = 0;
const st = new Stat('salva progetto'), stl = new Stat('lettura ts'); let errWin = 0, ok = 0, stale = 0, fin = false;
const ora = () => new Date().toISOString().slice(11, 19) + 'Z';
const timed = async (stat, fn) => { const t = performance.now(), c = new AbortController(), to = setTimeout(() => c.abort(), 25000); try { const r = await fn(c.signal); clearTimeout(to); if (r && r.error) { stat.ko(c.signal.aborted ? 'timeout25s' : (r.error.code || r.error.message)); errWin++; } else stat.ok(performance.now() - t); return r; } catch (e) { clearTimeout(to); stat.ko('eccezione'); errWin++; return { error: e }; } };
console.log(`[${ora()}] avvio: ${N} persone · progetto ~${KB} KB · scrittura ${Math.round(DUTY * 100)}% del tempo · durata ${DUR / 1000} s`);
const lav = [];
for (let i = 0; i < N; i++) {
  const sb = mk(); await sb.auth.setSession({ access_token: S[i].access_token, refresh_token: S[i].refresh_token });
  const ins = await sb.from('pee_archivi').insert({ anno: 2026, titolo: 'Carico ' + Math.random().toString(36).slice(2, 7), meta: { mode: 'prova' }, data: dati(KB, 'a' + i) }).select('id,updated_at').single();
  if (ins.error) throw new Error('crea progetto ' + i + ': ' + ins.error.message);
  let ch = null;
  if (RT) { ch = sb.channel('pee-' + Math.random().toString(36).slice(2, 8))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pee_archivi', filter: 'id=eq.' + ins.data.id }, () => { ev++; })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pee_suggerimenti', filter: 'archivio_id=eq.' + ins.data.id }, () => { })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pee_membri', filter: 'email=eq.' + S[i].email }, () => { }).subscribe(); }
  lav.push({ sb, id: ins.data.id, raw: ins.data.updated_at, i, ch });
}
const mon = setInterval(() => { console.log(`[${ora()}] salvati ${ok} · errori/10s ${errWin}`); if (errWin >= 15) { console.log('!!! TROPPI ERRORI: ARRESTO AUTOMATICO'); fs.writeFileSync('/tmp/STOP', 'auto'); } errWin = 0; }, 10000);
await Promise.all(lav.map(async w => {
  const fine = Date.now() + DUR, t00 = Date.now(); let mod = 0; await sleep(Math.random() * 1500);
  while (Date.now() < fine && !stopped()) {
    const fase = ((Date.now() - t00 + w.i * 1700) % 20000) / 20000;      // ciclo di 20 s: scrive nella prima parte
    if (fase > DUTY) { await sleep(500); continue; }
    await sleep(DEB);                                                     // debounce dell'app
    const l = await timed(stl, s => w.sb.from('pee_archivi').select('updated_at').eq('id', w.id).abortSignal(s).maybeSingle());
    const raw = (l.data && l.data.updated_at) || w.raw; const d = dati(KB, 'm' + (++mod) + '-' + w.i);
    const u = await timed(st, s => w.sb.from('pee_archivi').update({ data: d, meta: { mode: 'prova' } }).eq('id', w.id).eq('updated_at', raw).select('updated_at').abortSignal(s));
    if (u.data && u.data.length) { w.raw = u.data[0].updated_at; ok++; } else if (!u.error) stale++;
  }
}));
clearInterval(mon); fin = true;
console.log(`[${ora()}] fine`); console.log(stl.riga()); console.log(st.riga()); console.log(`salvati ${ok} · stale ${stale} · eventi realtime ricevuti ${ev} (RT=${!!RT})`);
for (const w of lav) await w.sb.from('pee_archivi').delete().eq('id', w.id);
console.log(`[${ora()}] progetti eliminati`); process.exit(0);
