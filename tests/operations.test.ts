import { describe, expect, it } from 'vitest';
import { cashRegisterStatus } from '../lib/accounting';
import { afaInYear, afaPlan, bookValueAtYearEnd, depreciationInPeriod, guessGroup, uncapturedInvestments } from '../lib/assets';
import { INVESTMENT_CATEGORY, periodFor, profitLoss } from '../lib/calc';
import { cashLines, firstNegative } from '../lib/cashbook';
import { recordFromRow, recordToRow } from '../lib/db/mappers';
import { applyRemote } from '../lib/db/remote';
import { SupabaseAdapter } from '../lib/db/supabase';
import { mileageFor, rateFor, tripAmount } from '../lib/mileage';
import { emptyAsset, emptyCash, emptyTimeEntry, emptyTrip } from '../lib/records';
import { entriesPeriod, formatMinutes, invoiceLines, isBilled, parseDuration } from '../lib/timesheet';
import type { Asset, Data } from '../lib/types';
import { data, expense, invoice } from './fixtures';

const asset = (patch: Partial<Asset>): Asset => ({ ...emptyAsset('2027-01-10'), id: 'a1', name: 'Test', ...patch });

describe('Anlagen und AfA', () => {
  it('schreibt linear ab, volle AfA bei Anschaffung im ersten Halbjahr', () => {
    const plan = afaPlan(asset({ group: 'it', cost: 1800, life: 3, acquired: '2027-03-10' }));
    expect(plan.map((r) => [r.year, r.afa])).toEqual([[2027, 600], [2028, 600], [2029, 600]]);
  });
  it('gibt im zweiten Halbjahr nur die halbe Jahres-AfA und verschiebt den Rest ans Ende', () => {
    const plan = afaPlan(asset({ group: 'machine', cost: 5000, life: 5, acquired: '2027-09-01' }));
    expect(plan.map((r) => r.afa)).toEqual([500, 1000, 1000, 1000, 1000, 500]);
    expect(plan[0].half).toBe(true);
    expect(plan.at(-1)!.end).toBe(0);
  });
  it('schreibt geringwertige Wirtschaftsgüter bis 1.000 € sofort ab', () => {
    const a = asset({ group: 'office', cost: 900, life: 10, acquired: '2027-11-20' });
    expect(afaInYear(a, 2027).afa).toBe(900);
    expect(afaInYear(a, 2028).afa).toBe(0);
  });
  it('deckelt PKW mit 40.000 € und mindestens 8 Jahren', () => {
    const plan = afaPlan(asset({ group: 'car', cost: 52000, life: 5, acquired: '2027-02-01' }));
    expect(plan[0].afa).toBe(5000);
    expect(plan).toHaveLength(8);
  });
  it('bucht beim Ausscheiden halbe AfA und den Restbuchwert', () => {
    const a = asset({ group: 'machine', cost: 5000, life: 5, acquired: '2027-01-10', disposed: '2029-04-30' });
    expect(afaInYear(a, 2029)).toEqual({ afa: 500, residual: 2500, bookEnd: 0 });
    expect(afaInYear(a, 2030).afa).toBe(0);
    expect(bookValueAtYearEnd(a, 2028)).toBe(3000);
    expect(bookValueAtYearEnd(a, 2029)).toBe(0);
  });
  it('verteilt die Jahres-AfA auf Quartale und nimmt sie in die GuV auf', () => {
    const a = asset({ group: 'machine', cost: 4000, life: 4, acquired: '2026-05-01' });
    const d = data({ assets: [a] });
    const year = depreciationInPeriod(d, '2027-01-01', '2027-12-31');
    expect(year).toBe(1000);
    const quarters = [1, 2, 3, 4].map((q) => depreciationInPeriod(d, periodFor(2027, `q${q}` as 'q1').from, periodFor(2027, `q${q}` as 'q1').to));
    expect(quarters.reduce((s, x) => s + x, 0)).toBeCloseTo(1000, 1);
    const pl = profitLoss(d, periodFor(2027, 'year'), 'cash');
    expect(pl.depreciation).toBe(1000);
    expect(pl.operating.find((r) => r.category === 'Abschreibungen (AfA)')?.amount).toBe(1000);
    expect(pl.result).toBe(-1000);
  });
  it('meldet Investitionen ohne Anlage und rät die Gruppe', () => {
    const inv = expense('2027-03-01', 1290, 20, { category: INVESTMENT_CATEGORY, description: 'Laptop Büro' });
    const linked = expense('2027-03-02', 3000, 20, { category: INVESTMENT_CATEGORY });
    const d = data({ expenses: [inv, linked], assets: [asset({ expenseId: linked.id, cost: 3000 })] });
    expect(uncapturedInvestments(d, INVESTMENT_CATEGORY).map((e) => e.id)).toEqual([inv.id]);
    expect(profitLoss(d, periodFor(2027, 'year'), 'cash').investmentsOpen).toBe(1290);
    expect(guessGroup('Laptop Büro')).toBe('it');
    expect(guessGroup('VW Caddy Kombi')).toBe('car');
  });
});

describe('Fahrtenbuch und Kilometergeld', () => {
  it('rechnet die amtlichen Sätze je Datum', () => {
    expect(tripAmount({ date: '2026-03-01', vehicle: 'car', passengers: 1, km: 100 })).toBe(65);
    expect(tripAmount({ date: '2025-08-01', vehicle: 'motorbike', passengers: 0, km: 50 })).toBe(12.5);
    expect(tripAmount({ date: '2025-03-01', vehicle: 'bike', passengers: 0, km: 50 })).toBe(25);
    expect(rateFor({ date: '2024-06-01', vehicle: 'car', passengers: 0 })).toBe(0.42);
    // Mitfahrer nur im PKW
    expect(rateFor({ date: '2026-01-10', vehicle: 'motorbike', passengers: 2 })).toBe(0.25);
  });
  it('beachtet die Jahresgrenze von 30.000 km', () => {
    const trip = { ...emptyTrip('2026-12-01'), id: 't1', km: 100 };
    expect(mileageFor([trip], { motor: 29950, bike: 0 })).toEqual({ amount: 25, km: 100, cappedKm: 50 });
  });
});

describe('Kassabuch', () => {
  it('führt Barbelege, bar bezahlte Rechnungen und Kassabewegungen mit laufendem Stand', () => {
    const inv = { ...invoice('2027-02-01', [[100, 20]], { status: 'paid', paidDate: '2027-02-05' }), paidMethod: 'cash' as const };
    const d = data({
      cash: [{ ...emptyCash('2027-02-01'), id: 'c1', kind: 'opening', amount: 100, text: 'Anfangsbestand' }],
      expenses: [expense('2027-02-03', 20, 20, { payment: 'cash' }), expense('2027-02-04', 500, 20)],
      documents: [inv],
    });
    const lines = cashLines(d);
    expect(lines.map((l) => [l.source, l.amount, l.balance])).toEqual([['cash', 100, 100], ['expense', -24, 76], ['invoice', 120, 196]]);
    expect(firstNegative(lines)).toBeNull();
  });
  it('markiert stornierte Einträge und erkennt einen negativen Kassastand', () => {
    const d = data({
      cash: [
        { ...emptyCash('2027-02-01'), id: 'c1', kind: 'withdrawal', amount: -50 },
        { ...emptyCash('2027-02-02'), id: 'c2', kind: 'storno', amount: 50, stornoOf: 'c1' },
      ],
    });
    const lines = cashLines(d);
    expect(lines.every((l) => l.cancelled)).toBe(true);
    expect(firstNegative(lines)?.date).toBe('2027-02-01');
    expect(lines.at(-1)!.balance).toBe(0);
  });
  it('zählt bar bezahlte Rechnungen zu den Barumsätzen der Registrierkassenpflicht', () => {
    const inv = { ...invoice('2027-02-01', [[8000, 20]], { status: 'paid', paidDate: '2027-02-05' }), paidMethod: 'cash' as const };
    const other = invoice('2027-03-01', [[9000, 20]], { status: 'paid', paidDate: '2027-03-05' });
    const status = cashRegisterStatus(data({ documents: [inv, other] }), 2027);
    expect(status.cash).toBe(8000);
    expect(status.required).toBe(true);
  });
});

describe('Zeiterfassung', () => {
  it('versteht übliche Schreibweisen für die Dauer', () => {
    expect(['1:30', '1,5', '1.5h', '90 min', '45m', '2 Std', '1h30', 'abc'].map(parseDuration)).toEqual([90, 90, 90, 90, 45, 120, 90, 0]);
    expect(formatMinutes(125)).toBe('2:05 h');
  });
  it('erzeugt Rechnungspositionen und gibt Zeiten gelöschter Entwürfe frei', () => {
    const project = { id: 'p1', name: 'Küche', customerId: 'k1', rate: 60, active: true, note: '', createdAt: '' };
    const entries = [
      { ...emptyTimeEntry('2027-02-03'), id: 'z2', projectId: 'p1', minutes: 90, description: 'Montage' },
      { ...emptyTimeEntry('2027-02-01'), id: 'z1', projectId: 'p1', minutes: 30, description: '' },
    ];
    const lines = invoiceLines(entries, project, 20);
    expect(lines.map((l) => [l.description, l.quantity, l.unitPrice])).toEqual([['01.02.2027 – Arbeitszeit', 0.5, 60], ['03.02.2027 – Montage', 1.5, 60]]);
    expect(entriesPeriod(entries)).toBe('01.02.2027 – 03.02.2027');
    expect(isBilled({ ...entries[0], invoiceId: 'gone' }, data())).toBe(false);
  });
});

describe('Speicherung der neuen Einträge', () => {
  it('wandelt Einträge in Zeilen der Tabelle records und zurück', () => {
    const trip = { ...emptyTrip('2027-02-01'), id: 't1', from: 'Linz', to: 'Wels', km: 30 };
    const row = recordToRow('trip', trip, 'firma');
    expect(row).toMatchObject({ company_id: 'firma', id: 't1', type: 'trip', date: '2027-02-01' });
    expect(recordFromRow(row)).toEqual({ type: 'trip', item: trip });
    expect(recordFromRow({ id: 'x', type: 'unknown', data: {} })).toBeNull();
  });
  it('überträgt nur geänderte Einträge und übernimmt Änderungen anderer Geräte', () => {
    const adapter = new SupabaseAdapter({} as never);
    adapter.attach('firma');
    const before: Data = data();
    const after: Data = { ...before, trips: [{ ...emptyTrip('2027-02-01'), id: 't1', km: 12 }] };
    const ops = adapter.plan(before, after)!;
    expect(ops.upserts.records).toHaveLength(1);
    expect(adapter.plan(after, { ...after, trips: [] })!.deletes.records).toEqual(['t1']);
    const remote = applyRemote(before, { table: 'records', type: 'INSERT', row: recordToRow('cash', { ...emptyCash('2027-02-01'), id: 'c9', amount: 5 }, 'firma'), old: {} });
    expect(remote.cash.map((c) => c.id)).toEqual(['c9']);
    expect(applyRemote(remote, { table: 'records', type: 'DELETE', row: {}, old: { id: 'c9', company_id: 'firma' } }).cash).toEqual([]);
  });
});
