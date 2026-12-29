-- Etappe 2: Serienrechnungen, Mahnwesen, Belegbilder zu Ausgaben
--
-- Ausführen im Supabase-Dashboard → SQL Editor (einmalig). Die App funktioniert auch ohne,
-- nur Serienrechnungen, Mahnstufen und Belegfotos lassen sich dann nicht speichern.

-- Wiederholung einer Rechnung (Vorlage für Serienrechnungen): { interval, next, until?, active }
alter table public.documents add column if not exists recurrence jsonb;
-- Versendete Zahlungserinnerungen und Mahnungen: [{ level, date, fee, dueDate }]
alter table public.documents add column if not exists reminders jsonb not null default '[]'::jsonb;

-- Mahnungen und Serien-Einstellungen dürfen auch bei festgeschriebenen Rechnungen gespeichert werden:
-- protect_issued_invoices() prüft nur Inhaltsfelder (Nummer, Datum, Positionen, Empfänger …).

-- Belegbild bzw. -PDF zu einer Ausgabe (Pfad im Bucket „receipts“)
alter table public.expenses add column if not exists receipt_path text not null default '';

-- Privater Bucket für Belege: <company_id>/<datei>; Zugriff nur für Mitglieder der Firma
insert into storage.buckets (id, name, public, file_size_limit)
values ('receipts', 'receipts', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists receipts_read on storage.objects;
drop policy if exists receipts_write on storage.objects;
drop policy if exists receipts_delete on storage.objects;
create policy receipts_read on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy receipts_write on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy receipts_delete on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and public.is_member(((storage.foldername(name))[1])::uuid));
