// Prova dell'SQL «Le Branche rispondono al Piano» (risposte dei Capi Unità alle azioni del Piano di Gruppo) su Postgres vero (PGlite)
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['luca', 'vice', 'collab', 'lett', 'estr', 'cuE', 'cuL', 'cuE2', 'vcuE', 'cg', 'cuAltroGr', 'cuAltraSez', 'anon2'];
const U = {}; N.forEach((k, i) => { U[k] = `${(i + 1).toString(16).padStart(2, '0').repeat(4)}-2222-1111-1111-111111111111`; });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  create table public.pee_archivi (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id), anno int default 2026, titolo text default '', meta jsonb default '{}'::jsonb, data jsonb default '{}'::jsonb, updated_at timestamptz default now());
  create table public.pee_membri (id uuid primary key default gen_random_uuid(), archivio_id uuid references public.pee_archivi(id) on delete cascade, email text, ruolo text default 'lettore');
  alter table public.pee_archivi enable row level security;
  create policy "solo i miei" on public.pee_archivi for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  grant all on public.pee_archivi, public.pee_membri to authenticated, service_role;
  create or replace function public.pee_my_email() returns text language sql stable security definer set search_path = public, auth as $$
    select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null $$;
  grant execute on function public.pee_my_email() to authenticated;
`);
for(const k of N) await db.query(`insert into auth.users(id, email, raw_user_meta_data) values ($1, $2, $3)`, [U[k], k + '@x.it', JSON.stringify({nome: 'Nome ' + k})]);

await db.exec(`
  create table public.pee_profili (user_id uuid primary key references auth.users(id), nome text, ruolo text, branca text default '', sezione text default '', gruppo text default '', dashboard jsonb default '{}'::jsonb);
  grant all on public.pee_profili to authenticated, service_role;
  create or replace function public.pee_norm(t text) returns text language sql immutable as $$ select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\\s+', ' ', 'g')), 'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;
`);
await db.exec(fs.readFileSync(new URL('../supabase_aggiornamento_23novembre_piani.sql', import.meta.url), 'utf8'));
const prof = (k, ruolo, br, gr, sez) => db.query(`insert into pee_profili(user_id, nome, ruolo, branca, sezione, gruppo) values ($1, $2, $3, $4, $5, $6)`, [U[k], 'Nome ' + k, ruolo, br, sez, gr]);
await prof('luca', 'cg', '', 'Pesaro 2', 'Pesaro'); await prof('cuE', 'cu', 'E', 'pesaro 2', ' Pesaro '); await prof('cuL', 'cu', 'L', 'Pesaro 2', 'Pesaro'); await prof('cuE2', 'cu', 'E', 'Pesaro  2', 'Pesaro');
await prof('vcuE', 'vcu', 'E', 'Pesaro 2', 'Pesaro'); await prof('cg', 'cg', '', 'Pesaro 2', 'Pesaro'); await prof('cuAltroGr', 'cu', 'E', 'Pesaro 3', 'Pesaro'); await prof('cuAltraSez', 'cu', 'E', 'Pesaro 2', 'Fano'); await prof('estr', 'cg', '', 'Fano 1', 'Fano');
await prof('lett', 'cg', '', 'Pesaro 2', 'Pesaro');
const az = [{id:'z1', testo:'Serata di Gruppo', chi:['cdg', 'unita'], branche:['E', 'R']}, {id:'z2', testo:'Solo CdG', chi:['cdg']}, {id:'z3', testo:'Solo Lupetti', chi:['unita'], branche:['L']}, {id:'z4', testo:'Unità senza Branche', chi:['unita']}];
const PG = (await db.query(`insert into pee_piani(owner_id, tipo, titolo, anno_inizio, owner_email, data) values ($1, 'gruppo', 'P', 2026, 'luca@x.it', $2) returning id`, [U.luca, JSON.stringify({azioni:az})])).rows[0].id;
const PC = (await db.query(`insert into pee_piani(owner_id, tipo, titolo, anno_inizio, owner_email, data) values ($1, 'clan', 'C', 2026, 'luca@x.it', $2) returning id`, [U.luca, JSON.stringify({azioni:az})])).rows[0].id;
for(const [k, r] of [['vice', 'cotitolare'], ['collab', 'collaboratore'], ['lett', 'lettore']]) await db.query(`insert into pee_piani_membri(piano_id, invitato_da, email, ruolo) values ($1, $2, $3, $4)`, [PG, U.luca, k + '@x.it', r]);
const sql = fs.readFileSync(new URL('../supabase_aggiornamento_4dicembre_risposte_delle_branche.sql', import.meta.url), 'utf8');
let e1 = null, e2 = null; try { await db.exec(sql); } catch(e){ e1 = e; } ok(!e1, 'lo script gira' + (e1 ? ': ' + e1.message : ''));
try { await db.exec(sql); } catch(e){ e2 = e; } ok(!e2, 'si può rieseguire');
async function as(who, q, p = []){
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === 'anon' ? '' : U[who]]);
  try { return {rows: (await db.query(q, p)).rows}; } catch(e){ return {err: e.message}; } finally { await db.exec(`reset role`); }
}
const rispondi = (w, piano, azione, br, st, att, q, mot) => as(w, `select pee_piano_risposta_imposta($1, $2, $3, $4, $5, $6, $7)`, [piano, azione, br, st, att, q, mot]);
const lista = async (w, piano) => { const r = await as(w, `select * from pee_piano_risposte_lista($1)`, [piano]); return r.err ? {err: r.err} : r.rows; };
// Piano in bozza: nessuna risposta
let r = await rispondi('cuE', PG, 'z1', 'E', 'programmata', 'Serata con la Sezione', '2027-02-10', '');
ok(r.err && /deliberato/.test(r.err), 'Piano in bozza: non si risponde (' + (r.err || 'ok') + ')');
await db.query(`update pee_piani set stato = 'deliberato' where id = $1 or id = $2`, [PG, PC]);
// chi può rispondere
r = await rispondi('cuE', PG, 'z1', 'E', 'programmata', '  Serata con la Sezione  ', '2027-02-10', '');
ok(!r.err, 'il Capo Unità E (Gruppo scritto diverso, spazi e maiuscole) risponde per E' + (r.err ? ': ' + r.err : ''));
r = await lista('lett', PG); ok(Array.isArray(r) && r.length === 1 && r[0].stato === 'programmata' && r[0].attivita === 'Serata con la Sezione' && r[0].branca === 'E' && r[0].autore_nome === 'Nome cuE', 'il lettore del Piano vede la risposta, testo ripulito e con il nome');
r = await rispondi('cuL', PG, 'z1', 'E', 'fatta', 'Intrusa', null, ''); ok(r.err && /Capo Unità di questa Branca/.test(r.err), 'il Capo Unità L non risponde per E');
r = await rispondi('cuL', PG, 'z1', 'L', 'fatta', 'Intrusa', null, ''); ok(r.err && /non riguarda la tua Branca/.test(r.err), 'il Capo Unità L non risponde a un\'azione che nomina solo E e R');
r = await rispondi('cuL', PG, 'z3', 'L', 'fatta', 'Caccia ai tesori', '2026-12-03', ''); ok(!r.err, 'il Capo Unità L risponde all\'azione che nomina L');
r = await rispondi('vcuE', PG, 'z1', 'E', 'fatta', 'Vice', null, ''); ok(r.err, 'il Vice Capo Unità non risponde (legge soltanto)');
r = await rispondi('cg', PG, 'z1', 'E', 'fatta', 'CG', null, ''); ok(r.err, 'il Capo Gruppo non risponde per una Branca');
r = await rispondi('cuAltroGr', PG, 'z1', 'E', 'fatta', 'Altro Gruppo', null, ''); ok(r.err, 'il Capo Unità di un altro Gruppo non risponde');
r = await rispondi('cuAltraSez', PG, 'z1', 'E', 'fatta', 'Altra Sezione', null, ''); ok(r.err, 'il Capo Unità di un\'altra Sezione non risponde');
r = await rispondi('estr', PG, 'z1', 'E', 'fatta', 'Estraneo', null, ''); ok(r.err, 'un estraneo non risponde');
r = await rispondi('anon', PG, 'z1', 'E', 'fatta', 'Anonimo', null, ''); ok(r.err, 'senza accesso non si risponde');
r = await rispondi('cuE', PG, 'z2', 'E', 'fatta', 'Solo CdG', null, ''); ok(r.err && /non riguarda/.test(r.err), 'azione senza «Unità» tra i «Chi»: no');
r = await rispondi('cuE', PG, 'z4', 'E', 'fatta', 'Senza Branche', null, ''); ok(r.err && /non riguarda/.test(r.err), 'azione «Unità» senza Branche indicate: no');
r = await rispondi('cuE', PG, 'zNO', 'E', 'fatta', 'Inventata', null, ''); ok(r.err, 'azione che non esiste: no');
r = await rispondi('cuE', PC, 'z1', 'E', 'fatta', 'Clan', null, ''); ok(r.err, 'Progetto di Clan: no (solo Piano di Gruppo)');
// regole sui campi
r = await rispondi('cuE', PG, 'z1', 'E', 'non_riusciamo', '', null, ' '); ok(r.err && /motivo/.test(r.err), 'non riusciamo senza motivo: no');
r = await rispondi('cuE', PG, 'z1', 'E', 'fatta', ' ', null, ''); ok(r.err && /attività/.test(r.err), 'fatta senza il nome dell\'attività: no');
r = await rispondi('cuE', PG, 'z1', 'E', 'forse', 'x', null, ''); ok(r.err, 'stato inventato: no');
r = await rispondi('cuE', PG, 'z1', 'X', 'fatta', 'x', null, ''); ok(r.err, 'Branca inventata: no');
// riscrivere = una sola riga per Branca; anche l'altro Capo Unità E
r = await rispondi('cuE2', PG, 'z1', 'E', 'non_riusciamo', 'testo da ignorare', '2027-01-01', 'Troppe uscite a febbraio'); ok(!r.err, 'un altro Capo Unità E può riscrivere la risposta della sua Branca' + (r.err ? ': ' + r.err : ''));
r = await lista('cg', PG); const e = Array.isArray(r) && r.find(x => x.azione_id === 'z1' && x.branca === 'E');
ok(Array.isArray(r) && r.length === 2 && e && e.stato === 'non_riusciamo' && e.motivo === 'Troppe uscite a febbraio' && e.attivita === '' && e.quando === null && e.autore_nome === 'Nome cuE2', 'una sola riga per Branca; «non riusciamo» tiene il motivo e butta nome e data');
// lettura
r = await lista('cuL', PG); ok(Array.isArray(r) && r.length === 2, 'il Capo Unità del Gruppo legge le risposte (anche delle altre Branche)');
r = await lista('vcuE', PG); ok(Array.isArray(r) && r.length === 2, 'il Vice Capo Unità legge');
r = await lista('estr', PG); ok(r.err, 'un estraneo non legge');
r = await lista('cuAltroGr', PG); ok(r.err, 'un Capo Unità di un altro Gruppo non legge');
r = await lista('anon', PG); ok(r.err, 'senza accesso non si legge');
await db.query(`update pee_piani set stato = 'bozza' where id = $1`, [PG]);
r = await lista('cuE', PG); ok(r.err, 'Piano tornato in bozza: il Capo Unità senza invito non legge più');
r = await lista('vice', PG); ok(Array.isArray(r) && r.length === 2, 'Piano in bozza: chi ha un ruolo nel Piano legge ancora');
await db.query(`update pee_piani set stato = 'deliberato' where id = $1`, [PG]);
// la tabella non si tocca direttamente
for(const w of ['cuE', 'luca', 'anon']){ const q = await as(w, `select * from pee_piani_risposte`); const s = await as(w, `insert into pee_piani_risposte(piano_id, azione_id, branca, stato) values ('${PG}', 'z1', 'L', 'fatta')`); ok(q.err && s.err, w + ': la tabella non si legge né si scrive direttamente'); }
// togliere
r = await as('cuE', `select pee_piano_risposta_togli($1, 'z1', 'E')`, [PG]); ok(!r.err, 'il Capo Unità toglie la risposta della sua Branca');
r = await as('cuL', `select pee_piano_risposta_togli($1, 'z1', 'R')`, [PG]); ok(r.err, 'il Capo Unità L non toglie una risposta di un\'altra Branca');
r = await as('vcuE', `select pee_piano_risposta_togli($1, 'z3', 'L')`, [PG]); ok(r.err, 'il Vice non toglie');
r = await lista('lett', PG); ok(Array.isArray(r) && r.length === 1 && r[0].azione_id === 'z3', 'resta solo la risposta di L');
// il Piano sparisce: spariscono anche le risposte
await db.query(`delete from pee_piani where id = $1`, [PG]); const n = (await db.query(`select count(*)::int n from pee_piani_risposte`)).rows[0].n; ok(n === 0, 'tolto il Piano, spariscono le risposte');
console.log('\n' + oks + ' ok, ' + fails + ' falliti'); process.exit(fails ? 1 : 0);
