import { formatDate, round2, uid } from './calc';
import type { Data, LineItem, Project, TimeEntry } from './types';

/** „1:30“, „1,5“, „1.5 h“, „90 min“, „45m“ → Minuten (0 = ungültig) */
export function parseDuration(input: string): number {
  const s = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return 0;
  let m = s.match(/^(\d{1,3}):(\d{1,2})h?$/);
  if (m) return Number(m[1]) * 60 + Math.min(59, Number(m[2]));
  m = s.match(/^(\d{1,4})(m|min|minuten)$/);
  if (m) return Number(m[1]);
  m = s.match(/^(\d{1,3})(?:[.,](\d{1,2}))?(h|std|stunden)?$/);
  if (m) return Math.round((Number(m[1]) + (m[2] ? Number(`0.${m[2]}`) : 0)) * 60);
  m = s.match(/^(\d{1,3})h(\d{1,2})(m|min)?$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return 0;
}

/** 90 → „1:30 h“ */
export const formatMinutes = (minutes: number) => {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`;
};

export const hours = (minutes: number) => round2(minutes / 60);

/** Abgerechnet = Rechnung existiert noch (gelöschter Entwurf gibt die Zeiten wieder frei) */
export const isBilled = (e: TimeEntry, data: Pick<Data, 'documents'>) => !!e.invoiceId && data.documents.some((d) => d.id === e.invoiceId);

export const openEntries = (data: Pick<Data, 'timeEntries' | 'documents'>, projectId?: string) =>
  data.timeEntries.filter((e) => e.billable && !isBilled(e, data) && (!projectId || e.projectId === projectId));

export const entryValue = (e: TimeEntry, project?: Project) => round2(hours(e.minutes) * (project?.rate || 0));

/** Rechnungspositionen aus Zeiteinträgen: eine Zeile je Eintrag, chronologisch */
export function invoiceLines(entries: TimeEntry[], project: Project, vat: number): LineItem[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).map((e) => ({
    id: uid(),
    description: `${formatDate(e.date)} – ${e.description || 'Arbeitszeit'}`,
    details: [project.name, e.person].filter(Boolean).join(' · '),
    quantity: hours(e.minutes),
    unit: 'Std.',
    unitPrice: project.rate,
    vat,
    discount: 0,
  }));
}

/** Leistungszeitraum für die Rechnung, z. B. „03.11.2026 – 28.11.2026“ */
export function entriesPeriod(entries: TimeEntry[]) {
  const dates = entries.map((e) => e.date).sort();
  if (!dates.length) return '';
  return dates[0] === dates[dates.length - 1] ? formatDate(dates[0]) : `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}`;
}
