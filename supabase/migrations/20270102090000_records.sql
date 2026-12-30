-- Etappe 3: Zeiterfassung, Kassabuch, Fahrtenbuch, Anlagenverzeichnis
--
-- Ausführen im Supabase-Dashboard → SQL Editor (einmalig, nach 20270101090000_automation.sql).
-- Ohne diese Datei zeigen die neuen Seiten einen Hinweis und speichern nichts.

-- Einträge der neuen Bereiche in einer gemeinsamen Tabelle:
--   project = Projekt (Zeiterfassung), time = Zeiteintrag, trip = Fahrt (Fahrtenbuch),
--   asset = Anlagegut (Anlagenverzeichnis), cash = Kassabewegung (Anfangsbestand, Einlage, Entnahme …)
create table if not exists public.records (
  company_id uuid not null references public.companies (id) on delete cascade,
  id         text not null,
  type       text not null check (type in ('project', 'time', 'trip', 'asset', 'cash')),
  date       date,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (company_id, id)
);
create index if not exists records_type_date_idx on public.records (company_id, type, date desc);

alter table public.records enable row level security;
-- Rechte wie bei den übrigen Geschäftsdaten (siehe 20261009090000_harden_grants.sql)
revoke all on public.records from anon;
revoke truncate, references, trigger on public.records from authenticated;
grant select, insert, update, delete on public.records to authenticated;
drop policy if exists records_all on public.records;
create policy records_all on public.records for all to authenticated
  using (public.is_member(company_id)) with check (public.is_member(company_id));

-- Kassabuch: Bewegungen vergangener Tage sind unveränderbar (§ 131 BAO) – Korrektur nur per Storno
create or replace function public.protect_cash_records() returns trigger
language plpgsql as $$
declare
  today date := (now() at time zone 'Europe/Vienna')::date;
begin
  if old.type = 'cash' and old.date < today then
    if tg_op = 'DELETE' then
      -- Löschen der gesamten Firma (Kaskade) bleibt möglich
      if exists (select 1 from public.companies c where c.id = old.company_id) then
        raise exception 'Kassabuch-Einträge vergangener Tage können nicht gelöscht werden – bitte stornieren.' using errcode = '42501';
      end if;
      return old;
    end if;
    if new.type is distinct from old.type or new.date is distinct from old.date or new.data is distinct from old.data then
      raise exception 'Kassabuch-Einträge vergangener Tage können nicht geändert werden – bitte stornieren.' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists records_protect_cash on public.records;
create trigger records_protect_cash before update or delete on public.records
  for each row execute function public.protect_cash_records();

-- Bezahlart: bar oder Bank (für das Kassabuch)
alter table public.expenses add column if not exists payment text not null default 'bank';
alter table public.documents add column if not exists paid_method text not null default 'bank';

-- Echtzeit-Abgleich zwischen Geräten
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'records') then
    alter publication supabase_realtime add table public.records;
  end if;
end $$;
