import { describe, expect, it } from 'vitest';
import {
  accountingView, bmdCsv, bookings, cashRegisterStatus, rzlCsv, smallBusinessStatus, suggestAccounting, toWindows1252, vatPeriods, vatReturn, zmEntries, defaultAccounting,
} from '../lib/accounting';
import { docTotals, periodFor } from '../lib/calc';
import { defaultSettings } from '../lib/defaults';
import { suggestTaxCase } from '../lib/taxcases';
import { data, expense, invoice } from './fixtures';

const Q1 = { from: '2027-01-01', to: '2027-03-31', label: '1. Quartal 2027' };

describe('Rechnungssummen', () => {
  it('rechnet Netto, USt und Brutto je Steuersatz', () => {
    const t = docTotals(invoice('2027-01-10', [[100, 20], [50, 10]]).items, false);
    expect(t.net).toBe(150);
    expect(t.vat).toBe(25);
    expect(t.gross).toBe(175);
    expect(t.vatGroups.map((g) => g.rate).sort()).toEqual([10, 20]);
  });
  it('Kleinunternehmer: keine Umsatzsteuer', () => {
    const t = docTotals(invoice('2027-01-10', [[100, 20]]).items, true);
    expect(t.vat).toBe(0);
    expect(t.gross).toBe(100);
  });
});

describe('Rechtsform und Profil', () => {
  it('GmbH bilanziert immer, Soll-Versteuerung', () => {
    const s = suggestAccounting(defaultAccounting(), 'gmbh', false, 50_000);
    expect(s.method).toBe('bilanz');
    expect(s.vatBasis).toBe('soll');
  });
  it('Einzelunternehmen bis 100.000 € vierteljährliche UVA, darüber monatlich', () => {
    expect(suggestAccounting(defaultAccounting(), 'eu', false, 80_000).vatPeriod).toBe('quarter');
    expect(suggestAccounting(defaultAccounting(), 'eu', false, 120_000).vatPeriod).toBe('month');
    expect(suggestAccounting(defaultAccounting(), 'eu', false, 80_000).method).toBe('ea');
  });
  it('Kleinunternehmer: keine UVA, Daten-Wechsel zur GmbH stellt Ansicht um', () => {
    const s = defaultSettings();
    const small = accountingView({ ...data().company!, smallBusiness: true }, s.accounting);
    expect(small.uva).toBe(false);
    expect(small.vatPeriod).toBe('none');
    const gmbh = accountingView(data().company!, suggestAccounting(s.accounting, 'gmbh', false, 0));
    expect(gmbh.uva).toBe(true);
    expect(gmbh.ea).toBe(false);
    expect(gmbh.resultTitle).toBe('Erfolgsübersicht');
  });
});

describe('UVA', () => {
  it('Soll-Versteuerung: Rechnungsdatum zählt, Vorsteuer wird abgezogen', () => {
    const d = data({ documents: [invoice('2027-02-01', [[1000, 20], [200, 10]])], expenses: [expense('2027-03-01', 500, 20)] });
    const r = vatReturn(d, Q1, 'soll');
    expect(r.rates.find((x) => x.rate === 20)).toMatchObject({ kz: '022', base: 1000, tax: 200 });
    expect(r.rates.find((x) => x.rate === 10)).toMatchObject({ kz: '029', base: 200, tax: 20 });
    expect(r.inputVat).toBe(100);
    expect(r.payable).toBe(120);
    expect(r.total).toBe(1200);
  });
  it('Ist-Versteuerung: nur bezahlte Rechnungen im Zeitraum', () => {
    const d = data({ documents: [invoice('2027-02-01', [[1000, 20]]), invoice('2027-02-01', [[300, 20]], { status: 'paid', paidDate: '2027-04-02' })] });
    expect(vatReturn(d, Q1, 'ist').outputVat).toBe(0);
    expect(vatReturn(d, { from: '2027-04-01', to: '2027-06-30', label: 'Q2' }, 'ist').outputVat).toBe(60);
  });
  it('Entwürfe und Stornos zählen nicht', () => {
    const d = data({ documents: [invoice('2027-02-01', [[1000, 20]], { status: 'draft' }), invoice('2027-02-01', [[1000, 20]], { status: 'cancelled' })] });
    expect(vatReturn(d, Q1, 'soll').total).toBe(0);
  });
  it('Fälligkeit am 15. des zweitfolgenden Monats', () => {
    const q = vatPeriods(2027, 'quarter');
    expect(q).toHaveLength(4);
    const d = data();
    expect(vatReturn(d, q[0], 'soll').due).toBe('2027-05-15');
    expect(vatReturn(d, q[3], 'soll').due).toBe('2028-02-15');
    expect(vatReturn(d, vatPeriods(2027, 'month')[10], 'soll').due).toBe('2028-01-15');
  });
});

describe('Steuerfälle (Reverse Charge, EU, Drittland)', () => {
  const docs = () => [
    invoice('2027-01-10', [[1000, 0]], { taxCase: 'rcBau', vatId: 'ATU99999999' }),
    invoice('2027-01-11', [[2000, 0]], { taxCase: 'igl', vatId: 'DE123456789', name: 'Berlin GmbH' }),
    invoice('2027-01-12', [[500, 0]], { taxCase: 'rcEu', vatId: 'DE123456789', name: 'Berlin GmbH' }),
    invoice('2027-01-13', [[700, 0]], { taxCase: 'export' }),
    invoice('2027-01-14', [[300, 0]], { taxCase: 'nonTaxable' }),
  ];
  it('Kennzahlen 021, 017, 011 und nicht steuerbare Umsätze', () => {
    const r = vatReturn(data({ documents: docs() }), Q1, 'soll');
    expect(r.reverseCharge).toBe(1000);
    expect(r.igl).toBe(2000);
    expect(r.exports).toBe(700);
    expect(r.nonTaxable).toBe(800);
    expect(r.outputVat).toBe(0);
    // KZ 000 enthält steuerbare Umsätze (inkl. steuerfreier), aber nicht die im Inland nicht steuerbaren
    expect(r.total).toBe(3700);
  });
  it('Zusammenfassende Meldung je UID und Art', () => {
    const zm = zmEntries(data({ documents: docs() }), Q1);
    expect(zm).toEqual([
      { vatId: 'DE123456789', name: 'Berlin GmbH', kind: 'L', amount: 2000 },
      { vatId: 'DE123456789', name: 'Berlin GmbH', kind: 'S', amount: 500 },
    ]);
  });
  it('Buchungen auf eigene Erlöskonten ohne Steuerbetrag', () => {
    const b = bookings(data({ documents: docs() }), Q1).filter((x) => x.symbol === 'AR');
    expect(b.find((x) => x.taxKind === 'rcBau')).toMatchObject({ contra: '4040', tax: 0, gross: 1000 });
    expect(b.find((x) => x.taxKind === 'igl')).toMatchObject({ contra: '4100', tax: 0 });
    expect(b.find((x) => x.taxKind === 'export')).toMatchObject({ contra: '4150' });
  });
  it('Vorschlag nach Land und UID', () => {
    const at = data().company;
    expect(suggestTaxCase({ country: 'Deutschland', vatId: 'DE123456789' }, at)).toBe('rcEu');
    expect(suggestTaxCase({ country: 'Deutschland', vatId: '' }, at)).toBeNull();
    expect(suggestTaxCase({ country: 'Schweiz', vatId: '' }, at)).toBe('nonTaxable');
    expect(suggestTaxCase({ country: 'Österreich', vatId: 'ATU1' }, at)).toBeNull();
    expect(suggestTaxCase({ country: '', vatId: '' }, at)).toBeNull();
  });
});

describe('Export für BMD und RZL', () => {
  const d = data({ documents: [invoice('2027-01-10', [[100, 20]])], expenses: [expense('2027-01-12', 50, 20, { supplier: 'Bäckerei Öz' })] });
  it('BMD: Kopfzeile, Erlös und Aufwand mit Steuercode', () => {
    const csv = bmdCsv(d, bookings(d, Q1)).split('\r\n');
    expect(csv[0]).toBe('satzart;konto;gkonto;belegnr;belegdat;buchsymbol;buchcode;prozent;steuercode;betrag;steuer;text');
    expect(csv.some((l) => l.includes(';AR;') && l.includes(';03;120,00;20,00;'))).toBe(true);
    expect(csv.some((l) => l.startsWith('0;5000;2800;') && l.includes(';01;60,00;10,00;'))).toBe(true);
  });
  it('RZL: deutsche Spaltennamen', () => {
    expect(rzlCsv(d, bookings(d, Q1)).split('\r\n')[0]).toContain('Belegdatum;Belegnummer;Buchungssymbol');
  });
  it('Windows-1252 für Umlaute', () => {
    const bytes = toWindows1252('Öz ä €');
    expect([...bytes]).toEqual([0xd6, 0x7a, 0x20, 0xe4, 0x20, 0x80]);
  });
});

describe('Grenzen', () => {
  it('Kleinunternehmergrenze 55.000 € brutto', () => {
    const d = data({ company: { ...data().company!, smallBusiness: true }, documents: [invoice('2027-03-01', [[50_000, 0]])] });
    const s = smallBusinessStatus(d, 2027);
    expect(s.limit).toBe(55_000);
    expect(s.tone).toBe('warning');
  });
  it('Registrierkassenpflicht ab 7.500 € Barumsatz bei mehr als 15.000 € Umsatz', () => {
    const cash = (net: number) => expense('2027-05-01', net, 20, { kind: 'income', category: 'Barverkauf' });
    expect(cashRegisterStatus(data({ expenses: [cash(7000)] }), 2027).required).toBe(false);
    expect(cashRegisterStatus(data({ expenses: [cash(7000)] }), 2027).near).toBe(true);
    const d = data({ expenses: [cash(8000)], documents: [invoice('2027-02-01', [[10_000, 20]])] });
    expect(cashRegisterStatus(d, 2027).required).toBe(true);
  });
  it('Jahreszeitraum', () => {
    expect(periodFor(2027, 'year')).toMatchObject({ from: '2027-01-01', to: '2027-12-31' });
  });
});
