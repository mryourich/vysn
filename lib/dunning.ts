import { addDays, docTotals, formatDate, money, round2 } from './calc';
import type { Company, DunningLevel, DunningSettings, Reminder, SalesDoc } from './types';

/**
 * Mahnwesen: Zahlungserinnerung → 1. Mahnung → 2. Mahnung. Jede Stufe wird fällig, wenn seit der
 * Fälligkeit (bzw. seit Ablauf der Frist der vorigen Stufe) die eingestellte Anzahl Tage vergangen ist.
 */
export type DunningState = {
  /** bereits versendete Stufen */
  sent: Reminder[];
  /** nächste Stufe (Index in settings.levels) oder null, wenn alle Stufen versendet */
  next: number | null;
  nextLevel: DunningLevel | null;
  /** ab diesem Tag ist die nächste Stufe fällig */
  dueOn: string;
  /** Stufe ist heute fällig */
  due: boolean;
  /** Mahnspesen bisher (inkl. nächster Stufe nicht) */
  feesSoFar: number;
};

export function dunningState(doc: SalesDoc, settings: DunningSettings, todayIso: string): DunningState | null {
  if (doc.kind !== 'invoice' || doc.status !== 'sent' || !doc.dueDate) return null;
  const sent = doc.reminders || [];
  const next = sent.length < settings.levels.length ? sent.length : null;
  const level = next === null ? null : settings.levels[next];
  const lastDeadline = sent.length ? sent[sent.length - 1].dueDate : doc.dueDate;
  const dueOn = level ? addDays(lastDeadline, level.days) : '';
  return { sent, next, nextLevel: level, dueOn, due: !!level && todayIso >= dueOn, feesSoFar: round2(sent.reduce((s, r) => s + r.fee, 0)) };
}

/** Schreiben für eine Mahnstufe */
export function reminderText(level: DunningLevel, doc: SalesDoc, company: Company, fee: number, deadline: string, feesSoFar: number) {
  const gross = docTotals(doc.items, company.smallBusiness).gross;
  const total = round2(gross + feesSoFar + fee);
  return level.text
    .replace(/\{nummer\}/g, doc.number)
    .replace(/\{datum\}/g, formatDate(doc.date))
    .replace(/\{faellig\}/g, formatDate(doc.dueDate))
    .replace(/\{betrag\}/g, money(gross))
    .replace(/\{mahnspesen\}/g, money(feesSoFar + fee))
    .replace(/\{gesamt\}/g, money(total))
    .replace(/\{neue_frist\}/g, formatDate(deadline))
    .replace(/\{kunde\}/g, doc.recipient.name)
    .replace(/\{firma\}/g, company.name);
}

export const reminderTotal = (doc: SalesDoc, company: Company, feesIncludingThis: number) =>
  round2(docTotals(doc.items, company.smallBusiness).gross + feesIncludingThis);

export const newDeadline = (todayIso: string, settings: DunningSettings) => addDays(todayIso, settings.graceDays || 10);
