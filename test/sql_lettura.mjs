// Prova dell'SQL «Lettura dei piani» (29 novembre) su Postgres vero (PGlite)
import { PGlite } from '/home/claude/work/pg/node_modules/@electric-sql/pglite/dist/index.js';
import fs from 'fs';
let oks = 0, fails = 0;
const ok = (c, m) => { if(c){ oks++; console.log('  ✓ ' + m); } else { fails++; console.log('  ✗ ' + m); } };
const db = new PGlite();
const N = ['comm', 'vcomm', 'pres', 'tes', 'coord', 'snr', 'cg', 'vcg', 'cu', 'vcu', 'sis', 'cg2', 'cu2', 'cgFano', 'commFano', 'volN', 'nosez', 'noGr'];
const U = {}; N.forEach((k, i) => { U[k] = `${(i + 1).toString(16).padStart(2, '0').repeat(4)}-2222-1111-1111-111111111111`; });
await db.exec(`
  create role anon nologin; create role authenticated nologin; create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create table public.pee_profili (user_id uuid primary key references auth.users(id), nome text, ruolo text, branca text, sezione text, gruppo text, dashboard jsonb default '{}'::jsonb);
  create table public.pee_piani (id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id), tipo text, titolo text default '', anno_inizio int, durata int default 3, stato text default 'bozza', data jsonb default '{}'::jsonb, rev int default 1, updated_at timestamptz default now(), created_at timestamptz default now());
  create table public.pee_piani_membri (id uuid primary key default gen_random_uuid(), piano_id uuid references public.pee_piani(id), email text, ruolo text);
  create function public.pee_my_email() returns text language sql stable security definer as $$ select lower(email) from auth.users where id = auth.uid() $$;
  grant all on public.pee_profili to authenticated; grant select on public.pee_piani to authenticated;
  create function public.pee_norm(t text) returns text language sql immutable as $$ select translate(lower(regexp_replace(btrim(coalesce(t, '')), '\\s+', ' ', 'g')), 'àáâäèéêëìíîïòóôöùúûü', 'aaaaeeeeiiiioooouuuu') $$;`);
for(const k of N) await db.query(`insert into auth.users(id, email) values ($1, $2)`, [U[k], k + '@x.it']);
const P = (k, ruolo, sez, gr) => db.query(`insert into pee_profili(user_id, nome, ruolo, branca, sezione, gruppo) values ($1,$2,$3,'E',$4,$5)`, [U[k], k, ruolo, sez, gr]);
await P('comm', 'cds', 'Pesaro', null); await P('vcomm', 'vcds', ' pesaro ', null); await P('pres', 'pres', 'Pesaro', null); await P('tes', 'tes', 'Pesaro', null); await P('coord', 'coords', 'Pesaro', null); await P('snr', 'snr', 'Pesaro', null);
await P('cg', 'cg', 'Pesaro', 'Pesaro 1'); await P('vcg', 'vcg', 'Pesaro', ' pesaro  1'); await P('cu', 'cu', 'Pesaro', 'Pesaro 1'); await P('vcu', 'vcu', 'Pesaro', 'Pesaro 1'); await P('sis', 'senior', 'Pesaro', 'Pesaro 1');
await P('cg2', 'cg', 'Pesaro', 'Pesaro 2'); await P('cu2', 'cu', 'Pesaro', 'Pesaro 2'); await P('cgFano', 'cg', 'Fano', 'Pesaro 1'); await P('commFano', 'cds', 'Fano', null); await P('volN', 'volontario', 'Pesaro', 'Pesaro 1'); await P('nosez', 'cu', '', 'Pesaro 1'); await P('noGr', 'cu', 'Pesaro', '');
const piano = async (own, tipo, stato, anno, titolo) => (await db.query(`insert into pee_piani(owner_id, tipo, titolo, anno_inizio, stato, data) values ($1,$2,$3,$4,$5,$6) returning id`, [U[own], tipo, titolo, anno, stato, JSON.stringify({obiettivi:[{id:'o', testo:titolo}]})])).rows[0].id;
await piano('coord', 'clan', 'deliberato', 2026, 'PdC deliberato'); await piano('coord', 'clan', 'bozza', 2027, 'PdC bozza'); await piano('coord', 'clan', 'approvato', 2025, 'PdC approvato');
await piano('comm', 'sezione', 'deliberato', 2026, 'PdS deliberato'); await piano('comm', 'sezione', 'bozza', 2027, 'PdS bozza');
await piano('cg', 'gruppo', 'deliberato', 2026, 'PdG Pesaro 1 deliberato'); await piano('cg', 'gruppo', 'bozza', 2027, 'PdG Pesaro 1 bozza'); await piano('cg2', 'gruppo', 'deliberato', 2026, 'PdG Pesaro 2 deliberato');
await piano('commFano', 'sezione', 'deliberato', 2026, 'PdS Fano'); await piano('cgFano', 'gruppo', 'deliberato', 2026, 'PdG Fano');
const sql = fs.readFileSync(new URL('../supabase_aggiornamento_29novembre_lettura_piani.sql', import.meta.url), 'utf8');
let e1 = null, e2 = null; try { await db.exec(sql); } catch(e){ e1 = e; } ok(!e1, 'lo script gira' + (e1 ? ': ' + e1.message : ''));
try { await db.exec(sql); } catch(e){ e2 = e; } ok(!e2, 'si può rieseguire');
const as = async (k, q) => { await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${U[k]}', false)`); try { return await db.query(q); } catch(e){ return {err:e.message}; } finally { await db.exec(`reset role`); } };
const tit = async k => { const r = await as(k, `select titolo from pee_piani_letti()`); return r.err ? 'ERR ' + r.err : JSON.stringify(r.rows.map(x => x.titolo).sort()); };
const SEZ = ['PdC approvato', 'PdC deliberato', 'PdS deliberato'];
const G1 = SEZ.concat(['PdG Pesaro 1 deliberato']).sort();
for(const k of ['comm', 'vcomm', 'pres', 'tes', 'coord', 'snr', 'volN', 'cg2', 'cu2'].filter(k => !['cg2', 'cu2'].includes(k))) ok(await tit(k) === JSON.stringify(k === 'volN' ? G1.filter(t => !/PdG/.test(t)) : SEZ.filter(t => k !== 'coord' || !/PdC/.test(t)).filter(t => k !== 'comm' || !/PdS/.test(t))), k + ': piani della Sezione deliberati/approvati, mai bozze, mai i propri · ' + await tit(k));
for(const k of ['vcg', 'cu', 'vcu', 'sis']) ok(await tit(k) === JSON.stringify(G1), k + ': legge anche il Piano di Gruppo deliberato del suo Gruppo (non la bozza, non altri Gruppi) · ' + await tit(k));
ok(await tit('cg') === JSON.stringify(SEZ.concat([])), 'cg: i propri piani non tornano (li vede già) · ' + await tit('cg'));
ok(await tit('cg2') === JSON.stringify(SEZ.concat(['PdG Pesaro 2 deliberato']).filter(t => t !== 'PdG Pesaro 2 deliberato')), 'cg2: i suoi piani non tornano, niente Pesaro 1 · ' + await tit('cg2'));
ok(await tit('cu2') === JSON.stringify(SEZ.concat(['PdG Pesaro 2 deliberato']).sort()), 'cu2: Gruppo 2 sì, Gruppo 1 no · ' + await tit('cu2'));
ok(await tit('noGr') === JSON.stringify(SEZ), 'senza Gruppo nel profilo: solo piani di Sezione e Clan · ' + await tit('noGr'));
ok(await tit('cgFano') === JSON.stringify(['PdS Fano'].filter(t => false).concat(['PdS Fano'])), 'altra Sezione: solo la propria · ' + await tit('cgFano'));
ok((await tit('nosez')).startsWith('ERR'), 'senza Sezione nel profilo: errore chiaro');
// già invitato: il piano non torna (lo vede già)
await db.query(`insert into pee_piani_membri(piano_id, email, ruolo) select id, 'snr@x.it', 'lettore' from pee_piani where titolo = 'PdC deliberato'`);
ok(!(await tit('snr')).includes('PdC deliberato'), 'invitato: il piano non torna due volte');
// i dati escono interi (intero in sola lettura)
const d = await as('snr', `select data from pee_piani_letti() where titolo = 'PdS deliberato'`); ok(d.rows[0].data.obiettivi[0].testo === 'PdS deliberato', 'il piano esce intero');
// anon non può
await db.exec(`set role anon`); let ea = null; try { await db.query(`select * from pee_piani_letti()`); } catch(e){ ea = e; } await db.exec(`reset role`); ok(!!ea, 'anon: niente');
console.log(`\n${oks} ok, ${fails} falliti`); process.exit(fails ? 1 : 0);
