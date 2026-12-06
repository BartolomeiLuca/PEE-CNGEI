// Crea N account di prova sulla copia e salva le sessioni in sessions.json (solo sulla copia).
import fs from 'node:fs';
import { mk, email, PW, sleep, profilo, stopped } from './common.mjs';
const N = +process.argv[2] || 50, F = '/home/claude/stress/sessions.json';
const S = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {};
let t0 = Date.now(), n429 = 0, primo429 = null, fatti = 0;
for (let i = 0; i < N; i++) {
  if (stopped()) break;
  if (S[i]) continue;
  const sb = mk();
  for (let k = 0; k < 12; k++) {
    const { data, error } = await sb.auth.signUp({ email: email(i), password: PW, options: { data: { nome: 'Prova ' + i } } });
    if (!error && data.session) {
      S[i] = { access_token: data.session.access_token, refresh_token: data.session.refresh_token, id: data.user.id, email: email(i) };
      await profilo(sb, data.user, 'Prova ' + i, 'Gruppo Prova ' + Math.floor(i / 5));
      fatti++; break;
    }
    const m = (error && (error.message + ' ' + error.status)) || 'nessuna sessione';
    if (/rate|429|too many|limit/i.test(m)) { n429++; if (primo429 === null) primo429 = fatti; console.log(`  429 all'iscrizione ${i} (dopo ${fatti} riuscite in ${Math.round((Date.now() - t0) / 1000)} s): attendo 20 s`); await sleep(20000); continue; }
    throw new Error('iscrizione ' + i + ': ' + m);
  }
  fs.writeFileSync(F, JSON.stringify(S));
}
console.log(`creati ${fatti} account in ${Math.round((Date.now() - t0) / 1000)} s · totale in file ${Object.keys(S).length} · risposte 429: ${n429}` + (primo429 !== null ? ` · primo 429 dopo ${primo429} iscrizioni` : ''));
process.exit(0);
