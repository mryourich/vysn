import { emptyCompany, emptyData, emptyItem } from '../lib/defaults';
import type { Data, Expense, SalesDoc, TaxCase } from '../lib/types';

/** Firma in Österreich, regelbesteuert, E/A-Rechner – Basis für alle Tests */
export function data(patch: Partial<Data> = {}): Data {
  const d = emptyData();
  return { ...d, company: { ...emptyCompany(), name: 'Test GmbH', vatId: 'ATU12345678' }, ...patch };
}

let n = 0;
export function invoice(date: string, lines: [number, number][], opts: { status?: SalesDoc['status']; paidDate?: string; taxCase?: TaxCase; vatId?: string; name?: string } = {}): SalesDoc {
  n += 1;
  return {
    id: `d${n}`, kind: 'invoice', number: `RE-${n}`, status: opts.status || 'sent', customerId: '',
    recipient: { name: opts.name || `Kunde ${n}`, contactPerson: '', street: '', zip: '', city: '', country: '', vatId: opts.vatId || '', taxCase: opts.taxCase },
    subject: '', date, dueDate: '', serviceDate: '', intro: '', outro: '',
    items: lines.map(([price, vat]) => ({ ...emptyItem(vat), unitPrice: price })),
    paidDate: opts.paidDate || '', sourceId: '', stockBooked: false, createdAt: date, sentAt: '', sentTo: '',
  };
}

export function expense(date: string, net: number, vat: number, patch: Partial<Expense> = {}): Expense {
  n += 1;
  return { id: `e${n}`, kind: 'expense', date, supplier: 'Lieferant', description: '', category: 'Material & Waren', net, vat, receiptNo: '', ...patch };
}
