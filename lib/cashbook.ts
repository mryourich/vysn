import { docTotals, expenseGross, round2 } from './calc';
import type { CashEntry, CashKind, Data } from './types';

/*
 * Kassabuch: alle Barbewegungen in zeitlicher Reihenfolge mit laufendem Kassastand.
 * Quellen: bar bezahlte Ausgaben/Einnahmen, bar bezahlte Rechnungen und eigene Kassabewegungen
 * (Anfangsbestand, Einlage, Entnahme, Bank, Kassasturz, Storno).
 */

export const CASH_KINDS: { value: CashKind; label: string; sign: 1 | -1 }[] = [
  { value: 'opening', label: 'Anfangsbestand', sign: 1 },
  { value: 'deposit', label: 'Privateinlage', sign: 1 },
  { value: 'withdrawal', label: 'Privatentnahme', sign: -1 },
  { value: 'fromBank', label: 'Abhebung von der Bank', sign: 1 },
  { value: 'toBank', label: 'Einzahlung auf die Bank', sign: -1 },
];
export const cashKindLabel = (k: CashKind) =>
  k === 'difference' ? 'Kassasturz' : k === 'storno' ? 'Storno' : CASH_KINDS.find((x) => x.value === k)?.label || 'Kassabewegung';

export type CashLine = {
  key: string;
  date: string;
  source: 'expense' | 'invoice' | 'cash';
  refId: string;
  text: string;
  receipt: string;
  amount: number;
  balance: number;
  /** storniert durch einen späteren Eintrag bzw. selbst ein Storno */
  cancelled: boolean;
  entry?: CashEntry;
  createdAt: string;
};

export function cashLines(data: Pick<Data, 'expenses' | 'documents' | 'cash' | 'company'>): CashLine[] {
  const small = !!data.company?.smallBusiness;
  const lines: Omit<CashLine, 'balance'>[] = [];
  for (const e of data.expenses) {
    if (e.payment !== 'cash') continue;
    const gross = expenseGross(e);
    lines.push({
      key: `e-${e.id}`, date: e.date, source: 'expense', refId: e.id, text: [e.supplier, e.description].filter(Boolean).join(' · ') || e.category,
      receipt: e.receiptNo, amount: e.kind === 'income' ? gross : -gross, cancelled: false, createdAt: '',
    });
  }
  for (const d of data.documents) {
    if (d.kind !== 'invoice' || d.status !== 'paid' || d.paidMethod !== 'cash' || !d.paidDate) continue;
    lines.push({
      key: `d-${d.id}`, date: d.paidDate, source: 'invoice', refId: d.id, text: `Rechnung ${d.number} · ${d.recipient.name}`,
      receipt: d.number, amount: docTotals(d.items, small).gross, cancelled: false, createdAt: d.createdAt || '',
    });
  }
  const cancelled = new Set((data.cash || []).filter((c) => c.kind === 'storno' && c.stornoOf).map((c) => c.stornoOf));
  for (const c of data.cash || []) {
    lines.push({
      key: `c-${c.id}`, date: c.date, source: 'cash', refId: c.id, text: c.text || cashKindLabel(c.kind), receipt: '',
      amount: c.amount, cancelled: c.kind === 'storno' || cancelled.has(c.id), entry: c, createdAt: c.createdAt,
    });
  }
  // Anfangsbestand zuerst, sonst nach Datum und Erfassung
  lines.sort((a, b) => a.date.localeCompare(b.date)
    || Number(b.entry?.kind === 'opening') - Number(a.entry?.kind === 'opening')
    || a.createdAt.localeCompare(b.createdAt));
  let balance = 0;
  return lines.map((l) => {
    balance = round2(balance + l.amount);
    return { ...l, amount: round2(l.amount), balance };
  });
}

export function cashBalance(lines: CashLine[], until?: string) {
  let b = 0;
  for (const l of lines) if (!until || l.date <= until) b = l.balance;
  return b;
}

/** Erster Tag, an dem der Kassastand negativ wurde – Hinweis auf fehlende Einträge */
export const firstNegative = (lines: CashLine[]) => lines.find((l) => l.balance < -0.004) || null;

/** Einträge vergangener Tage sind unveränderbar (Korrektur nur per Storno) */
export const cashLocked = (entry: Pick<CashEntry, 'date'>, today: string) => entry.date < today;

export function cashCsv(lines: CashLine[]) {
  const num = (n: number) => (n ? n.toFixed(2).replace('.', ',') : '');
  const esc = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const rows = [['Datum', 'Beleg', 'Text', 'Einnahme', 'Ausgabe', 'Kassastand'].join(';')];
  for (const l of lines) {
    rows.push([l.date.split('-').reverse().join('.'), esc(l.receipt), esc(l.text), num(l.amount > 0 ? l.amount : 0), num(l.amount < 0 ? -l.amount : 0), l.balance.toFixed(2).replace('.', ',')].join(';'));
  }
  return '\uFEFF' + rows.join('\r\n');
}
