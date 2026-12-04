// Prova dell'SQL «Leggi il percorso» (i lettori del Piano di Gruppo vedono la vetrina del percorso del PP) su Postgres vero (PGlite)
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['luca', 'vice', 'collab', 'lett', 'estr', 'altro'];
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
await db.exec(fs.readFileSync(new URL('../supabase_aggiornamento_23novembre_piani.sql', import.meta.url), 'utf8'));
const pianoId = async (own, tipo) => (await db.query(`insert into pee_piani(owner_id, tipo, titolo, anno_inizio, owner_email) values ($1, $2, 'P', 2026, $3) returning id`, [U[own], tipo, own + '@x.it'])).rows[0].id;
const PG = await pianoId('luca', 'gruppo'), PC = await pianoId('luca', 'clan'), PX = await pianoId('estr', 'gruppo');
for(const [k, r] of [['vice', 'cotitolare'], ['collab', 'collaboratore'], ['lett', 'lettore']]) await db.query(`insert into pee_piani_membri(piano_id, invitato_da, email, ruolo) values ($1, $2, $3, $4)`, [PG, U.luca, k + '@x.it', r]);
const vet = t => ({v:1, anno:'2026-27', agg:'2026-12-04T10:00:00Z', e:{ob:{testo:'Obiettivo ' + t, idr:[]}, attivita:[{titolo:'Attività di ' + t}]}, a:{ob:null, azioni:[]}, segreto:'NON DEVE USCIRE', email:'x@y.it'});
const pp = (own, plan, cond, v, meta, titolo) => db.query(`insert into pee_archivi(user_id, titolo, meta, data) values ($1, $2, $3, $4)`, [U[own], titolo || ('PP ' + own), JSON.stringify(meta || {}), JSON.stringify({scheda:{cg2:{piano:{id:plan, cond}, vetrina:v, verifica:'RISERVATO'}}})]);
await pp('luca', PG, true, vet('Luca'));
await pp('vice', PG, true, vet('Vice'));
await pp('lett', PG, true, vet('Lettore'));              // lettore: non può appendere contenuti
await pp('estr', PG, true, vet('Estraneo'));              // estraneo al Piano
await pp('luca', PG, false, vet('NoConsenso'), {}, 'PP senza consenso');
await pp('luca', PG, true, vet('Cestino'), {cest:'2026-12-01'}, 'PP nel cestino');
await pp('luca', PX, true, vet('AltroPiano'), {}, 'PP su altro Piano');
await pp('luca', PG, true, 'non un oggetto', {}, 'PP con vetrina rotta');
const sql = fs.readFileSync(new URL('../supabase_aggiornamento_4dicembre_percorso_cg_nel_piano.sql', import.meta.url), 'utf8');
let e1 = null, e2 = null; try { await db.exec(sql); } catch(e){ e1 = e; } ok(!e1, 'lo script gira' + (e1 ? ': ' + e1.message : ''));
try { await db.exec(sql); } catch(e){ e2 = e; } ok(!e2, 'si può rieseguire');
async function as(who, q, p = []){
  await db.exec(`set role ${who === 'anon' ? 'anon' : 'authenticated'}`); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === 'anon' ? '' : U[who]]);
  try { return {rows: (await db.query(q, p)).rows}; } catch(e){ return {err: e.message}; } finally { await db.exec(`reset role`); }
}
const leggi = async (w, piano) => { const r = await as(w, `select * from pee_percorso_cg_del_piano($1)`, [piano]); return r.err ? {err: r.err} : r.rows; };
let r = await leggi('lett', PG);
ok(Array.isArray(r) && r.length === 2, 'il lettore del Piano vede i percorsi del titolare e del co-titolare (' + (r.length ?? r.err) + ')');
ok(Array.isArray(r) && r.map(x => x.autore_nome).sort().join('|') === 'Nome luca|Nome vice', 'con il nome di chi li ha scritti');
ok(Array.isArray(r) && r.every(x => x.perc.e.ob.testo.startsWith('Obiettivo') && x.perc.e.attivita.length === 1 && x.perc.anno === '2026-27'), 'vetrina completa: Obiettivo e attività');
ok(!/NON DEVE USCIRE|RISERVATO|@x\.it|@y\.it|Lettore|Estraneo|NoConsenso|Cestino|AltroPiano/.test(JSON.stringify(r)), 'non esce altro: né chiavi extra, né email, né PP di lettori/estranei, senza consenso, nel cestino, su altri Piani');
ok(Array.isArray(r) && r.every(x => Object.keys(x.perc).sort().join(',') === 'a,agg,anno,e,v'), 'la vetrina è rimontata chiave per chiave');
for(const w of ['luca', 'vice', 'collab']) { const x = await leggi(w, PG); ok(Array.isArray(x) && x.length === 2, w + ': legge'); }
ok((await leggi('estr', PG)).err !== undefined, 'chi non ha un ruolo nel Piano: no');
ok((await leggi('altro', PG)).err !== undefined && (await leggi('anon', PG)).err !== undefined, 'senza ruolo e anonimo: no');
r = await leggi('luca', PC); ok(Array.isArray(r) && r.length === 0, 'un Progetto di Clan non ha percorso del CG: elenco vuoto');
const dir = await as('lett', `select count(*) n from pee_archivi where user_id <> auth.uid()`); ok(dir.rows && Number(dir.rows[0].n) === 0, 'la lettura diretta dei progetti altrui resta negata');
// consenso tolto: sparisce subito
await db.query(`update pee_archivi set data = jsonb_set(data, '{scheda,cg2,piano,cond}', 'false') where user_id = $1 and titolo = 'PP luca'`, [U.luca]);
r = await leggi('lett', PG); ok(Array.isArray(r) && r.length === 1 && r[0].autore_nome === 'Nome vice', 'tolto il consenso, il percorso sparisce subito');
// vetrina troppo grande
await db.query(`update pee_archivi set data = jsonb_set(data, '{scheda,cg2,vetrina,e,attivita}', to_jsonb(repeat('x', 400000))) where user_id = $1`, [U.vice]);
r = await leggi('lett', PG); ok(Array.isArray(r) && r.length === 0, 'una vetrina enorme non esce');
// un co-titolare tolto non compare più
await db.query(`update pee_archivi set data = jsonb_set(data, '{scheda,cg2,vetrina,e,attivita}', '[]') where user_id = $1`, [U.vice]);
await db.query(`delete from pee_piani_membri where email = 'vice@x.it'`);
r = await leggi('lett', PG); ok(Array.isArray(r) && r.length === 0, 'chi non è più co-titolare non appare più');
console.log(`\n${oks} ok, ${fails} falliti`); process.exit(fails ? 1 : 0);
