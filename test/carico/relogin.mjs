import fs from 'node:fs';
import { mk, email, PW, sleep } from './common.mjs';
const F = '/home/claude/stress/sessions.json', S = JSON.parse(fs.readFileSync(F));
const fresh = x => { try { const p = JSON.parse(Buffer.from(x.access_token.split('.')[1], 'base64url').toString()); return p.exp * 1000 - Date.now() > 20 * 60 * 1000; } catch (e) { return false; } };
let n = 0, t0 = Date.now(), batch = 0;
for (const i of Object.keys(S)) {
  if (fresh(S[i])) continue;
  for (let k = 0; k < 6; k++) {
    const sb = mk(); const { data, error } = await sb.auth.signInWithPassword({ email: email(+i), password: PW });
    if (!error && data.session) { S[i] = { ...S[i], access_token: data.session.access_token, refresh_token: data.session.refresh_token }; n++; batch++; fs.writeFileSync(F, JSON.stringify(S)); break; }
    if (error && /rate|429|too many|limit/i.test(error.message + error.status)) { console.log(`429 dopo ${batch} accessi: aspetto 150 s`); batch = 0; await sleep(150000); continue; }
    throw new Error('accesso ' + i + ': ' + (error && error.message));
  }
}
console.log(`rinnovati ${n} accessi in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(0);
