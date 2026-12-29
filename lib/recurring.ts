import { MONTHS_LONG, addDays } from './calc';
import type { Data, Recurrence, SalesDoc } from './types';

export const RECURRENCE_LABEL: Record<Recurrence['interval'], string> = { month: 'monatlich', quarter: 'vierteljährlich', year: 'jährlich' };
const STEP: Record<Recurrence['interval'], number> = { month: 1, quarter: 3, year: 12 };

/** Nächster Termin: gleicher Tag im nächsten Monat/Quartal/Jahr (Monatsende wird gekürzt, z. B. 31. → 30.) */
export function advance(iso: string, interval: Recurrence['interval']) {
  const [y, m, d] = iso.split('-').map(Number);
  const total = m - 1 + STEP[interval];
  const year = y + Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Leistungszeitraum für die Rechnung, z. B. „Jänner 2027“, „1. Quartal 2027“, „2027“ */
export function servicePeriod(iso: string, interval: Recurrence['interval']) {
  const [y, m] = iso.split('-').map(Number);
  if (interval === 'month') return `${m === 1 ? 'Jänner' : MONTHS_LONG[m - 1]} ${y}`;
  if (interval === 'quarter') return `${Math.floor((m - 1) / 3) + 1}. Quartal ${y}`;
  return String(y);
}

/** Vorlagen, für die heute (oder früher) eine Rechnung fällig ist */
export function dueTemplates(data: Data, todayIso: string): SalesDoc[] {
  return data.documents.filter((d) => d.kind === 'invoice' && d.recurrence?.active && d.recurrence.next <= todayIso
    && (!d.recurrence.until || d.recurrence.next <= d.recurrence.until));
}

/** Gibt es zu dieser Vorlage und diesem Termin schon eine Rechnung (z. B. auf einem anderen Gerät erstellt)? */
export const alreadyCreated = (data: Data, template: SalesDoc, date: string) =>
  data.documents.some((d) => d.sourceId === template.id && d.date === date && d.kind === 'invoice');

export const newRecurrence = (date: string, interval: Recurrence['interval'] = 'month'): Recurrence => ({ interval, next: advance(date, interval), active: true });

export const dueDateFor = (date: string, paymentTermDays: number) => addDays(date, paymentTermDays);
