import { describe, expect, it } from 'vitest';
import { incomeTax, taxReserve } from '../lib/accounting';
import { matchTx, parseBankCsv, parseCamt, suggestedVat } from '../lib/bank';
import { defaultSettings } from '../lib/defaults';
import { dunningState, newDeadline, reminderTotal } from '../lib/dunning';
import { epcPayload, invoicePayload, qrMatrix } from '../lib/epc';
import { advance, alreadyCreated, dueTemplates, servicePeriod } from '../lib/recurring';
import { data, expense, invoice } from './fixtures';

describe('Serienrechnungen', () => {
  it('rückt Monate, Quartale und Jahre weiter und kürzt das Monatsende', () => {
    expect(advance('2027-01-31', 'month')).toBe('2027-02-28');
    expect(advance('2027-11-15', 'quarter')).toBe('2028-02-15');
    expect(advance('2028-02-29', 'year')).toBe('2029-02-28');
  });
  it('benennt den Leistungszeitraum österreichisch', () => {
    expect(servicePeriod('2027-01-05', 'month')).toBe('Jänner 2027');
    expect(servicePeriod('2027-08-01', 'quarter')).toBe('3. Quartal 2027');
  });
  it('findet fällige Vorlagen und erkennt bereits erstellte Rechnungen', () => {
    const tpl = { ...invoice('2027-01-01', [[100, 20]]), recurrence: { interval: 'month' as const, next: '2027-02-01', active: true } };
    const ended = { ...invoice('2027-01-01', [[100, 20]]), recurrence: { interval: 'month' as const, next: '2027-02-01', until: '2027-01-31', active: true } };
    const d = data({ documents: [tpl, ended] });
    expect(dueTemplates(d, '2027-01-31')).toHaveLength(0);
    expect(dueTemplates(d, '2027-02-01').map((x) => x.id)).toEqual([tpl.id]);
    const copy = { ...invoice('2027-02-01', [[100, 20]]), sourceId: tpl.id };
    expect(alreadyCreated(data({ documents: [tpl, copy] }), tpl, '2027-02-01')).toBe(true);
  });
});

describe('Mahnwesen', () => {
  const settings = defaultSettings().dunning;
  it('wird erst nach Fälligkeit plus Wartetage fällig und zählt Spesen', () => {
    const doc = { ...invoice('2027-01-01', [[1000, 20]]), dueDate: '2027-01-15' };
    const s1 = dunningState(doc, settings, '2027-01-20')!;
    expect(s1.next).toBe(0);
    expect(s1.due).toBe(false);
    expect(dunningState(doc, settings, s1.dueOn)!.due).toBe(true);
    const withTwo = { ...doc, reminders: [
      { level: 0, date: '2027-01-22', fee: 0, dueDate: '2027-02-01' },
      { level: 1, date: '2027-02-15', fee: 0, dueDate: '2027-02-25' },
    ] };
    const s3 = dunningState(withTwo, settings, '2027-03-01')!;
    expect(s3.next).toBe(2);
    expect(s3.dueOn).toBe('2027-03-11');
    expect(reminderTotal(withTwo, data().company!, 10)).toBe(1210);
    expect(newDeadline('2027-03-11', settings)).toBe('2027-03-21');
  });
  it('mahnt keine bezahlten Rechnungen', () => {
    expect(dunningState({ ...invoice('2027-01-01', [[10, 20]], { status: 'paid' }), dueDate: '2027-01-15' }, settings, '2027-06-01')).toBeNull();
  });
});

describe('Zahlen mit Code (EPC-QR)', () => {
  const company = { ...data().company!, iban: 'AT61 1904 3002 3457 3201', bic: 'BKAUATWW' };
  it('baut den Text nach EPC069-12', () => {
    const p = epcPayload(company, 120, 'RE-1 Kunde')!.split('\n');
    expect(p.slice(0, 4)).toEqual(['BCD', '002', '1', 'SCT']);
    expect(p[6]).toBe('AT611904300234573201');
    expect(p[7]).toBe('EUR120.00');
    expect(p[10]).toBe('RE-1 Kunde');
  });
  it('lehnt ungültige IBAN ab und liefert eine QR-Matrix', () => {
    expect(epcPayload({ ...company, iban: 'kaputt' }, 10, 'x')).toBeNull();
    const text = invoicePayload(company, invoice('2027-01-01', [[100, 20]]))!;
    expect(text).toContain('EUR120.00');
    const m = qrMatrix(text);
    expect(m.length).toBeGreaterThan(20);
    expect(m[0]).toHaveLength(m.length);
  });
});

describe('Rücklage für Steuern und SVS', () => {
  it('rechnet die Einkommensteuer nach Tarifstufen', () => {
    expect(incomeTax(13_000)).toBe(0);
    expect(incomeTax(21_992)).toBeCloseTo((21_992 - 13_539) * 0.2, 2);
  });
  it('berücksichtigt bereits bezahlte SVS-Beiträge', () => {
    const d = data({ documents: [invoice('2027-03-01', [[60_000, 20]], { status: 'paid', paidDate: '2027-03-10' })] });
    const r = taxReserve(d, 2027);
    expect(r.kind).toBe('est');
    expect(r.profit).toBe(60_000);
    expect(r.svsTotal).toBeGreaterThan(15_000);
    const paid = taxReserve({ ...d, expenses: [expense('2027-04-01', 4000, 0, { category: 'Sozialversicherung (SVS)' })] }, 2027);
    expect(paid.svsPaid).toBe(4000);
    expect(paid.svsOpen).toBeLessThan(r.svsOpen);
    expect(paid.total).toBeLessThan(r.total);
  });
});

describe('Bankabgleich', () => {
  it('liest George-CSV mit deutschem Zahlenformat und Anführungszeichen', () => {
    const csv = 'Buchungsdatum;Partnername;Partner IBAN;Betrag;Buchungstext\n'
      + '03.02.2027;"Muster, Bau GmbH";AT12 3456;"1.200,00";"Zahlung RE-1"\n'
      + '04.02.2027;OMV Tankstelle;;-65,40;Tanken\n';
    const tx = parseBankCsv(csv);
    expect(tx).toHaveLength(2);
    expect(tx[0]).toMatchObject({ date: '2027-02-03', amount: 1200, partner: 'Muster, Bau GmbH', iban: 'AT123456', text: 'Zahlung RE-1' });
    expect(tx[1].amount).toBe(-65.4);
    expect(tx[0].id).not.toBe(tx[1].id);
  });
  it('liest Soll/Haben-Spalten', () => {
    const tx = parseBankCsv('Datum;Text;Soll;Haben\n01.03.2027;Miete;800,00;\n02.03.2027;Gutschrift;;50,00\n');
    expect(tx.map((t) => t.amount)).toEqual([-800, 50]);
  });
  it('liest CAMT.053', () => {
    const xml = `<Document><BkToCstmrStmt><Stmt><Ntry><Amt Ccy="EUR">240.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><BookgDt><Dt>2027-02-05</Dt></BookgDt>
      <NtryDtls><TxDtls><RltdPties><Dbtr><Nm>Huber &amp; Co</Nm></Dbtr><DbtrAcct><Id><IBAN>AT99</IBAN></Id></DbtrAcct></RltdPties><RmtInf><Ustrd>RE-7</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry></Stmt></BkToCstmrStmt></Document>`;
    expect(parseCamt(xml)[0]).toMatchObject({ date: '2027-02-05', amount: 240, partner: 'Huber & Co', iban: 'AT99', text: 'RE-7' });
  });
  it('ordnet Eingänge per Rechnungsnummer, Betrag + Name oder Betrag zu', () => {
    const a = { ...invoice('2027-01-10', [[100, 20]], { name: 'Bäckerei Huber' }), number: 'RE-2027-0042' };
    const b = invoice('2027-01-11', [[300, 20]], { name: 'Tischlerei Maier' });
    const d = data({ documents: [a, b] });
    const tx = (amount: number, partner: string, text: string) => ({ id: 'x', date: '2027-02-01', amount, partner, iban: '', text });
    expect(matchTx(tx(50, '', 'Rechnung RE 2027 0042'), d)).toMatchObject({ kind: 'invoice', confidence: 'high' });
    expect(matchTx(tx(120, 'Huber Hans', ''), d)).toMatchObject({ kind: 'invoice', confidence: 'high', doc: { id: a.id } });
    expect(matchTx(tx(360, 'Unbekannt', ''), d)).toMatchObject({ kind: 'invoice', confidence: 'medium', doc: { id: b.id } });
    expect(matchTx(tx(999, 'Unbekannt', ''), d).kind).toBe('none');
  });
  it('schlägt für Abbuchungen Kategorie und Steuersatz vor und erkennt Doppelte', () => {
    const d = data({ expenses: [expense('2027-02-04', 54.5, 20)] });
    const m = matchTx({ id: 'y', date: '2027-02-04', amount: -65.4, partner: 'OMV Tankstelle', iban: '', text: '' }, d);
    expect(m).toEqual({ kind: 'expense', category: 'Fahrzeug', duplicate: true });
    expect(suggestedVat('Versicherungen', 20)).toBe(0);
    expect(matchTx({ id: 'z', date: '2027-02-04', amount: -1000, partner: 'Finanzamt Österreich', iban: '', text: 'UVA' }, d).kind).toBe('none');
  });
});
