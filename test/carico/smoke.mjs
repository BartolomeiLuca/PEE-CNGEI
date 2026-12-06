import { mk, iscrivi, profilo, dati, sleep, email } from './common.mjs';

const R = (k, v) => console.log(k.padEnd(34), v);
const A = await iscrivi(0, 'Prova A'); R('iscrizione A (ms)', Math.round(A.ms));
const B = await iscrivi(1, 'Prova B'); R('iscrizione B (ms)', Math.round(B.ms));
await profilo(A.sb, A.user, 'Prova A', 'Gruppo Prova'); await profilo(B.sb, B.user, 'Prova B', 'Gruppo Prova'); R('profili', 'ok');

// A crea un Piano di Gruppo
let t0 = performance.now();
const { data: p, error: e1 } = await A.sb.from('pee_piani').insert({ tipo: 'gruppo', titolo: 'Piano di prova', anno_inizio: 2026, durata: 3, data: dati(40, 'a') }).select('*').single();
if (e1) { console.error('crea piano:', e1); process.exit(1); }
R('crea piano (ms) · rev', Math.round(performance.now() - t0) + ' · ' + p.rev);

// A invita B come collaboratore
const inv = await A.sb.from('pee_piani_membri').insert({ piano_id: p.id, email: email(1), ruolo: 'collaboratore' });
R('invito B', inv.error ? 'ERRORE ' + inv.error.message : 'ok');

// B apre il piano, si abbona al tempo reale
const ap = await B.sb.from('pee_piani').select('id,rev,titolo').eq('id', p.id).maybeSingle();
R('B vede il piano', ap.data ? 'sì (rev ' + ap.data.rev + ')' : 'NO ' + (ap.error && ap.error.message));
let ev = null, tEv = 0;
const ch = B.sb.channel('smoke-' + Math.random().toString(36).slice(2, 7)).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pee_piani', filter: 'id=eq.' + p.id }, e => { ev = e.new; tEv = performance.now(); });
await new Promise(res => ch.subscribe(s => { if (s === 'SUBSCRIBED') res(); }));
await sleep(1500);

// A salva con rev corretta
t0 = performance.now();
const s1 = await A.sb.from('pee_piani').update({ data: dati(40, 'a2'), rev: p.rev }).eq('id', p.id).select('rev').maybeSingle();
const tSave = performance.now();
R('A salva (ms) · rev', Math.round(tSave - t0) + ' · ' + (s1.data ? s1.data.rev : 'ERRORE ' + (s1.error && s1.error.message)));
await sleep(3000);
R('B riceve evento realtime', ev ? 'sì, dopo ' + Math.round(tEv - tSave) + ' ms (rev ' + ev.rev + ')' : 'NO entro 3 s');

// conflitto: B salva con la rev vecchia → deve rispondere subito PE409
t0 = performance.now();
const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 25000);
const s2 = await B.sb.from('pee_piani').update({ data: dati(40, 'b'), rev: p.rev }).eq('id', p.id).select('rev').abortSignal(ac.signal).maybeSingle();
clearTimeout(to);
R('B salva con rev vecchia', Math.round(performance.now() - t0) + ' ms · codice ' + (s2.error ? s2.error.code : 'NESSUN ERRORE (!)'));
R('messaggio', s2.error ? s2.error.message : '-');

await B.sb.removeChannel(ch);
await A.sb.from('pee_piani').delete().eq('id', p.id);
R('pulizia', 'piano eliminato');
process.exit(0);
