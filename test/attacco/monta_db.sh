#!/bin/bash
# Ricrea da zero il database locale di prova (Postgres 16, porta 5544). Mai il database vero.
R=/home/claude/pee-cngei; PS="psql -h /tmp -p 5544 -U postgres -q -v ON_ERROR_STOP=0"
$PS -c "drop database if exists pee" -c "create database pee" 2>&1
for r in anon authenticated service_role; do $PS -c "drop role if exists $r" 2>/dev/null >/dev/null; done
P="$PS -d pee"
$P -f $R/test/rls/stub.sql 2>&1 | grep -i error
f(){ out=$($P -f $R/$1 2>&1 | grep -E "ERROR|ERRORE"); [ -n "$out" ] && echo "!! $1: $out"; }
for s in supabase_setup supabase_aggiornamento_ruoli supabase_aggiornamento_cotitolari supabase_aggiornamento_giri supabase_aggiornamento_tempo_reale supabase_archivio_nazionale supabase_aggiornamento_12ottobre supabase_aggiornamento_11novembre supabase_aggiornamento_12novembre supabase_aggiornamento_12novembre_archivio_osservative supabase_aggiornamento_13novembre_mail_revisione supabase_aggiornamento_15novembre_turni supabase_aggiornamento_15novembre_turni_b supabase_aggiornamento_15novembre_turni_c supabase_aggiornamento_16novembre_inviti_owner supabase_aggiornamento_16novembre_ritira supabase_aggiornamento_17novembre_guardia_collaboratore supabase_aggiornamento_18novembre_mail_nome_revisore supabase_aggiornamento_18novembre_revisione_solo_con_revisore supabase_aggiornamento_20novembre_commissario supabase_aggiornamento_20novembre_risposte_pareri; do f $s.sql; done
# tabella dei profili: lo script di creazione non è nel repo (AVVIO_TEST.md, punto 8); colonne dedotte dagli SQL e dall'app
$P <<'SQL' 2>&1 | grep ERROR
create table public.pee_profili (user_id uuid primary key references auth.users(id) on delete cascade, nome text not null default '', ruolo text, branca text, fascia text, gruppo text not null default '', sezione text not null default '', tutorial jsonb not null default '{}', dashboard jsonb not null default '{}', created_at timestamptz default now(), updated_at timestamptz default now());
alter table public.pee_profili enable row level security;
create policy "profili: solo il mio" on public.pee_profili for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant all on public.pee_profili to authenticated, service_role;
SQL
for s in 23novembre_figure_profilo 23novembre_piani 24novembre_giri_piani 25novembre_elenco_persone 25novembre_nome_autore 26novembre_senior_e_ruolo_carte 27novembre_carta_di_unita 27novembre_sis_legge_carta 28novembre_pds_alla_sezione 28novembre_pdg_alla_sezione 28novembre_clan_e_gruppi 28novembre_presidente_e_senior 28novembre_calendario_sezione 28novembre_staff_unita 28novembre_verbali 28novembre_verbali_2 28novembre_cos_da_tabella 29novembre_calendario_inviti 29novembre_calendari_clan_sezione 29novembre_consiglio_di_clan_e_riaperture 29novembre_lettura_piani; do f supabase_aggiornamento_$s.sql; done
f supabase_correzione_29novembre_riunione_di_clan.sql
for s in 30novembre_staff_della_pe 1dicembre_verbali_presenti 4dicembre_percorso_cg_nel_piano 4dicembre_risposte_delle_branche 6dicembre_conflitto_piani 23dicembre_note_solo_nel_turno 23dicembre_b_turno_e_conteggio; do f supabase_aggiornamento_$s.sql; done
echo fatto
