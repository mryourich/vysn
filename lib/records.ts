import type { Asset, CashEntry, Data, Project, TimeEntry, Trip } from './types';

/**
 * Projekte, Zeiten, Fahrten, Anlagen und Kassabewegungen liegen in einer gemeinsamen Tabelle
 * „records“ (Spalte type, Inhalt als JSON). Hier: Zuordnung Typ ↔ Liste im Datenstand und Standardwerte.
 */
export type RecordType = 'project' | 'time' | 'trip' | 'asset' | 'cash';
export type RecordList = 'projects' | 'timeEntries' | 'trips' | 'assets' | 'cash';
export type RecordItem = Project | TimeEntry | Trip | Asset | CashEntry;

export const RECORD_LISTS: Record<RecordType, RecordList> = {
  project: 'projects', time: 'timeEntries', trip: 'trips', asset: 'assets', cash: 'cash',
};
export const RECORD_TYPES = Object.keys(RECORD_LISTS) as RecordType[];

const now = () => new Date().toISOString();
const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export const emptyProject = (): Project => ({ id: '', name: '', customerId: '', rate: 0, active: true, note: '', createdAt: now() });
export const emptyTimeEntry = (date: string): TimeEntry => ({ id: '', date, projectId: '', person: '', minutes: 0, description: '', billable: true, invoiceId: '', createdAt: now() });
export const emptyTrip = (date: string): Trip => ({ id: '', date, from: '', to: '', purpose: '', km: 0, vehicle: 'car', passengers: 0, customerId: '', expenseId: '', createdAt: now() });
export const emptyAsset = (date: string): Asset => ({ id: '', name: '', group: 'office', acquired: date, cost: 0, life: 5, disposed: '', expenseId: '', note: '', createdAt: now() });
export const emptyCash = (date: string): CashEntry => ({ id: '', date, kind: 'deposit', amount: 0, text: '', stornoOf: '', createdAt: now() });

/** Liest einen Eintrag aus der Datenbank (fehlende Felder mit Standardwerten) */
export function normalizeRecord(type: RecordType, id: string, raw: Record<string, unknown>): RecordItem {
  const createdAt = str(raw.createdAt) || now();
  switch (type) {
    case 'project':
      return { id, name: str(raw.name), customerId: str(raw.customerId), rate: num(raw.rate), active: raw.active !== false, note: str(raw.note), createdAt };
    case 'time':
      return { id, date: str(raw.date), projectId: str(raw.projectId), person: str(raw.person), minutes: num(raw.minutes), description: str(raw.description), billable: raw.billable !== false, invoiceId: str(raw.invoiceId), createdAt };
    case 'trip':
      return {
        id, date: str(raw.date), from: str(raw.from), to: str(raw.to), purpose: str(raw.purpose), km: num(raw.km),
        vehicle: raw.vehicle === 'motorbike' || raw.vehicle === 'bike' ? raw.vehicle : 'car', passengers: num(raw.passengers), customerId: str(raw.customerId), expenseId: str(raw.expenseId), createdAt,
      };
    case 'asset': {
      const group = ['building', 'car', 'machine', 'office', 'it', 'other'].includes(str(raw.group)) ? (raw.group as Asset['group']) : 'other';
      return { id, name: str(raw.name), group, acquired: str(raw.acquired), cost: num(raw.cost), life: Math.max(1, num(raw.life) || 1), disposed: str(raw.disposed), expenseId: str(raw.expenseId), note: str(raw.note), createdAt };
    }
    case 'cash': {
      const kinds = ['opening', 'deposit', 'withdrawal', 'toBank', 'fromBank', 'difference', 'storno'];
      return { id, date: str(raw.date), kind: kinds.includes(str(raw.kind)) ? (raw.kind as CashEntry['kind']) : 'deposit', amount: num(raw.amount), text: str(raw.text), stornoOf: str(raw.stornoOf), createdAt };
    }
  }
}

/** Datum für die Spalte „date“ (Sortierung, Sperre im Kassabuch) */
export function recordDate(type: RecordType, item: RecordItem): string | null {
  if (type === 'project') return null;
  if (type === 'asset') return (item as Asset).acquired || null;
  return (item as { date: string }).date || null;
}

export const recordListsOf = (d: Data) => RECORD_TYPES.map((type) => [type, d[RECORD_LISTS[type]] as RecordItem[]] as const);
