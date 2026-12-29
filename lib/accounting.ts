import { docTotals, expenseGross, expenseVat, periodFor, profitLoss, REVENUE_INCOME, round2 } from './calc';
import type { Period } from './calc';
import type { AccountingSettings, Company, Data, Expense, Industry, LegalForm } from './types';

/**
 * Buchhaltung für Österreich: Profil je Rechtsform, Kontenplan nach dem Einheitskontenrahmen (EKR),
 * Umsatzsteuervoranmeldung (UVA) und Buchungen für den Export an die Steuerberatung (BMD oder RZL).
 *
 * Die Kontonummern und Steuercodes sind Vorschläge. Jede Kanzlei führt ihren Kontenplan etwas anders –
 * deshalb lässt sich jede Nummer in VYSNER One überschreiben und sollte einmal mit der Kanzlei
 * abgestimmt werden.
 */

export const LEGAL_FORMS: { id: LegalForm; label: string; hint: string }[] = [
  { id: 'eu', label: 'Einzelunternehmen', hint: 'Gewerbe, e. U., Neue Selbständige, Freiberufler' },
  { id: 'og', label: 'OG', hint: 'Offene Gesellschaft' },
  { id: 'kg', label: 'KG', hint: 'Kommanditgesellschaft (auch GmbH & Co KG)' },
  { id: 'gmbh', label: 'GmbH', hint: 'Gesellschaft mit beschränkter Haftung' },
  { id: 'flexco', label: 'FlexCo', hint: 'Flexible Kapitalgesellschaft' },
  { id: 'ag', label: 'AG', hint: 'Aktiengesellschaft' },
  { id: 'verein', label: 'Verein', hint: 'Verein mit wirtschaftlicher Tätigkeit' },
  { id: 'other', label: 'Sonstige', hint: 'Andere Rechtsform' },
];

export const INDUSTRIES: { id: Industry; label: string; inventory: boolean }[] = [
  { id: 'handwerk', label: 'Handwerk', inventory: true },
  { id: 'bau', label: 'Bau & Baunebengewerbe', inventory: true },
  { id: 'handel', label: 'Handel & Onlinehandel', inventory: true },
  { id: 'gastro', label: 'Gastronomie & Beherbergung', inventory: true },
  { id: 'dienstleistung', label: 'Dienstleistung (Reinigung, Pflege, Beauty, Service …)', inventory: false },
  { id: 'beratung', label: 'Beratung & freie Berufe', inventory: false },
  { id: 'it', label: 'IT, Software & Agentur', inventory: false },
  { id: 'kreativ', label: 'Kreativ, Medien & Events', inventory: false },
  { id: 'gesundheit', label: 'Gesundheit, Therapie & Training', inventory: false },
  { id: 'transport', label: 'Transport & Logistik', inventory: false },
  { id: 'sonstige', label: 'Sonstige Branche', inventory: false },
];
export const industryLabel = (i: Industry) => INDUSTRIES.find((x) => x.id === i)?.label || 'Sonstige Branche';

export const legalFormLabel = (f: LegalForm) => LEGAL_FORMS.find((x) => x.id === f)?.label || 'Sonstige';

/** Kapitalgesellschaften sind immer buchführungspflichtig (doppelte Buchhaltung, Bilanz). */
export const isCorporation = (f: LegalForm) => f === 'gmbh' || f === 'flexco' || f === 'ag';

/** Österreich: Kleinunternehmergrenze (Bruttoumsatz im Jahr) seit 2025 */
export const SMALL_BUSINESS_LIMIT_AT = 55_000;
/** Österreich: bis zu diesem Vorjahresumsatz (netto) reicht die vierteljährliche UVA */
export const QUARTERLY_VAT_LIMIT_AT = 100_000;
/** Österreich: Rechnungslegungspflicht (doppelte Buchhaltung) ab diesem Jahresumsatz, auch für Einzelunternehmen und Personengesellschaften */
export const BOOKKEEPING_LIMIT_AT = 700_000;

export const defaultAccounting = (): AccountingSettings => ({
  legalForm: 'eu', industry: 'sonstige', method: 'ea', vatPeriod: 'quarter', vatBasis: 'ist', software: 'bmd',
  clientNumber: '', fiscalYearStart: '01-01', debtorPerCustomer: false, debtorBase: '200000', accounts: {}, taxCodes: {},
});

/**
 * Passende Voreinstellungen für eine Rechtsform. Beim Wechsel (z. B. Kleinunternehmer → GmbH) bleiben
 * alle Daten erhalten; nur Gewinnermittlung, UVA-Zeitraum und Versteuerung werden neu vorgeschlagen.
 */
export function suggestAccounting(current: AccountingSettings, legalForm: LegalForm, smallBusiness: boolean, lastYearRevenue = 0): AccountingSettings {
  const method = isCorporation(legalForm) || lastYearRevenue > BOOKKEEPING_LIMIT_AT ? 'bilanz' : 'ea';
  const vatPeriod = smallBusiness ? 'none' : lastYearRevenue > QUARTERLY_VAT_LIMIT_AT ? 'month' : 'quarter';
  return { ...current, legalForm, method, vatPeriod, vatBasis: method === 'bilanz' ? 'soll' : 'ist' };
}

/** Bisherige Einstellungen (auch ältere Datenstände ohne Buchhaltungsprofil) vervollständigen */
export function normalizeAccounting(stored: Partial<AccountingSettings> | undefined, smallBusiness = false): AccountingSettings {
  const base = { ...defaultAccounting(), ...(stored || {}) };
  if (!stored?.vatPeriod && smallBusiness) base.vatPeriod = 'none';
  return { ...base, accounts: { ...(stored?.accounts || {}) }, taxCodes: { ...(stored?.taxCodes || {}) } };
}

/** Was eine Firma braucht – Menü, Startseite und Auswertungen richten sich danach. */
export type AccountingView = {
  legalForm: LegalForm;
  legalFormLabel: string;
  smallBusiness: boolean;
  ea: boolean;
  /** Laufende Umsatzsteuervoranmeldung */
  uva: boolean;
  vatPeriod: AccountingSettings['vatPeriod'];
  /** Titel der Ergebnis-Auswertung */
  resultTitle: string;
  resultShort: string;
  basis: 'cash' | 'accrual';
};

export function accountingView(company: Company | null | undefined, settings: AccountingSettings): AccountingView {
  const smallBusiness = !!company?.smallBusiness;
  const ea = settings.method === 'ea';
  return {
    legalForm: settings.legalForm,
    legalFormLabel: legalFormLabel(settings.legalForm),
    smallBusiness,
    ea,
    uva: !smallBusiness,
    // Wer die Kleinunternehmerregelung verlässt, braucht wieder eine UVA – vierteljährlich, bis etwas anderes eingestellt ist
    vatPeriod: smallBusiness ? 'none' : settings.vatPeriod === 'none' ? 'quarter' : settings.vatPeriod,
    resultTitle: ea ? 'Einnahmen-Ausgaben-Rechnung' : 'Erfolgsübersicht',
    resultShort: ea ? 'E/A-Rechnung' : 'Erfolgsübersicht',
    basis: ea ? 'cash' : 'accrual',
  };
}

// ---------------------------------------------------------------- Kontenplan (EKR)

export type AccountKey = string;

/** Kontenvorschlag nach dem österreichischen Einheitskontenrahmen (EKR) – je Kanzlei anpassbar */
export const ACCOUNTS: { key: AccountKey; label: string; account: string; group: string }[] = [
  { key: 'bank', label: 'Bank', account: '2800', group: 'Geld & Personenkonten' },
  { key: 'cash', label: 'Kassa', account: '2700', group: 'Geld & Personenkonten' },
  { key: 'debtor', label: 'Kunden (Sammelkonto)', account: '2000', group: 'Geld & Personenkonten' },
  { key: 'revenue20', label: 'Erlöse 20 %', account: '4000', group: 'Erlöse' },
  { key: 'revenue13', label: 'Erlöse 13 %', account: '4020', group: 'Erlöse' },
  { key: 'revenue10', label: 'Erlöse 10 %', account: '4010', group: 'Erlöse' },
  { key: 'revenue0', label: 'Erlöse steuerfrei / 0 %', account: '4030', group: 'Erlöse' },
  { key: 'revenueSmall', label: 'Erlöse Kleinunternehmer (unecht steuerfrei)', account: '4060', group: 'Erlöse' },
  { key: 'otherIncome', label: 'Sonstige betriebliche Erträge', account: '4800', group: 'Erlöse' },
  { key: 'grants', label: 'Förderungen & Zuschüsse', account: '4880', group: 'Erlöse' },
  { key: 'refunds', label: 'Erstattungen', account: '4890', group: 'Erlöse' },
  { key: 'interest', label: 'Zinserträge', account: '8100', group: 'Erlöse' },
  { key: 'expense:Material & Waren', label: 'Material- und Wareneinsatz', account: '5000', group: 'Aufwand' },
  { key: 'expense:Fremdleistungen', label: 'Fremdleistungen', account: '5800', group: 'Aufwand' },
  { key: 'expense:Personal', label: 'Löhne & Gehälter', account: '6200', group: 'Aufwand' },
  { key: 'expense:Sozialversicherung (SVS)', label: 'Sozialversicherung (SVS)', account: '6600', group: 'Aufwand' },
  { key: 'expense:Anlagen & Investitionen', label: 'Anlagen (Betriebs- und Geschäftsausstattung)', account: '0600', group: 'Aufwand' },
  { key: 'expense:Geringwertige Wirtschaftsgüter', label: 'Geringwertige Wirtschaftsgüter', account: '7010', group: 'Aufwand' },
  { key: 'expense:Instandhaltung', label: 'Instandhaltung', account: '7200', group: 'Aufwand' },
  { key: 'expense:Fahrzeug', label: 'Kfz-Aufwand', account: '7320', group: 'Aufwand' },
  { key: 'expense:Reisekosten', label: 'Reise- und Fahrtaufwand', account: '7350', group: 'Aufwand' },
  { key: 'expense:Telefon & Internet', label: 'Telefon & Internet', account: '7380', group: 'Aufwand' },
  { key: 'expense:Miete & Nebenkosten', label: 'Miete & Betriebskosten', account: '7400', group: 'Aufwand' },
  { key: 'expense:Büro & Software', label: 'Büromaterial & Software', account: '7600', group: 'Aufwand' },
  { key: 'expense:Marketing', label: 'Werbung', account: '7650', group: 'Aufwand' },
  { key: 'expense:Versicherungen', label: 'Versicherungen', account: '7700', group: 'Aufwand' },
  { key: 'expense:Beratung & Steuerberatung', label: 'Rechts- und Beratungsaufwand', account: '7750', group: 'Aufwand' },
  { key: 'expense:Fortbildung', label: 'Fortbildung', account: '7760', group: 'Aufwand' },
  { key: 'expense:Beiträge & Gebühren', label: 'Beiträge & Gebühren', account: '7780', group: 'Aufwand' },
  { key: 'expense:Bank & Zahlungsgebühren', label: 'Spesen des Geldverkehrs', account: '7790', group: 'Aufwand' },
  { key: 'expense:Sonstiges', label: 'Sonstiger Aufwand', account: '7890', group: 'Aufwand' },
];

export const defaultAccount = (key: AccountKey) => ACCOUNTS.find((a) => a.key === key)?.account || '';
export const account = (s: AccountingSettings, key: AccountKey) => s.accounts[key]?.trim() || defaultAccount(key) || defaultAccount('expense:Sonstiges');

/** Steuercodes je Software – Vorschlag, in den Exporteinstellungen änderbar */
export const TAX_CODES: { key: 'ust' | 'vst'; label: string; bmd: string; rzl: string }[] = [
  { key: 'ust', label: 'Umsatzsteuer (Erlöse)', bmd: '03', rzl: 'U' },
  { key: 'vst', label: 'Vorsteuer (Aufwand)', bmd: '01', rzl: 'V' },
];
export const taxCode = (s: AccountingSettings, key: 'ust' | 'vst') =>
  s.taxCodes[key]?.trim() || TAX_CODES.find((t) => t.key === key)![s.software];

// ---------------------------------------------------------------- Buchungen

export type Booking = {
  date: string;
  receipt: string;
  /** Buchungssymbol: AR = Ausgangsrechnung, ER = Eingangsrechnung/Beleg, BK = Bank, KA = Kassa */
  symbol: 'AR' | 'ER' | 'BK' | 'KA';
  /** Konto im Soll */
  account: string;
  /** Gegenkonto im Haben */
  contra: string;
  gross: number;
  net: number;
  tax: number;
  rate: number;
  /** ust, vst oder leer (keine Steuer) */
  taxKind: 'ust' | 'vst' | '';
  text: string;
};

const revenueKey = (rate: number, small: boolean) =>
  small ? 'revenueSmall' : rate >= 20 ? 'revenue20' : rate >= 13 ? 'revenue13' : rate >= 10 ? 'revenue10' : 'revenue0';

function debtorAccount(data: Data, customerId: string) {
  const s = data.settings.accounting;
  if (!s.debtorPerCustomer) return account(s, 'debtor');
  const c = data.customers.find((x) => x.id === customerId);
  const n = Number((c?.number || '').replace(/\D/g, ''));
  const base = Number(s.debtorBase) || 200000;
  return n ? String(base + n) : account(s, 'debtor');
}

const INCOME_ACCOUNT: Record<string, AccountKey> = { 'Zinserträge': 'interest', 'Fördermittel & Zuschüsse': 'grants', 'Erstattungen': 'refunds' };

/** Alle Buchungen eines Zeitraums: Ausgangsrechnungen, Zahlungseingänge, Einnahmen und Ausgaben. */
export function bookings(data: Data, period: Period): Booking[] {
  const s = data.settings.accounting;
  const small = !!data.company?.smallBusiness;
  const out: Booking[] = [];
  const inRange = (d: string) => !!d && d >= period.from && d <= period.to;

  for (const doc of data.documents) {
    if (doc.kind !== 'invoice' || doc.status === 'draft' || doc.status === 'cancelled') continue;
    const debtor = debtorAccount(data, doc.customerId);
    const t = docTotals(doc.items, small);
    if (inRange(doc.date)) {
      for (const g of t.vatGroups) {
        out.push({
          date: doc.date, receipt: doc.number, symbol: 'AR', account: debtor, contra: account(s, revenueKey(g.rate, small)),
          gross: round2(g.net + g.vat), net: g.net, tax: g.vat, rate: small ? 0 : g.rate, taxKind: !small && g.vat ? 'ust' : '',
          text: (doc.recipient.name || 'Rechnung').slice(0, 60),
        });
      }
    }
    if (doc.status === 'paid' && inRange(doc.paidDate)) {
      out.push({ date: doc.paidDate, receipt: doc.number, symbol: 'BK', account: account(s, 'bank'), contra: debtor, gross: t.gross, net: t.gross, tax: 0, rate: 0, taxKind: '', text: `Zahlung ${doc.number}`.slice(0, 60) });
    }
  }

  for (const e of data.expenses) if (inRange(e.date)) out.push(expenseBooking(data, e));
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.receipt.localeCompare(b.receipt));
}

function expenseBooking(data: Data, e: Expense): Booking {
  const s = data.settings.accounting;
  const small = !!data.company?.smallBusiness;
  const gross = expenseGross(e);
  const tax = small ? 0 : expenseVat(e);
  const net = round2(gross - tax);
  const text = [e.supplier, e.description].filter(Boolean).join(' – ').slice(0, 60);
  const receipt = e.receiptNo || e.id.slice(0, 10);
  if (e.kind === 'income') {
    const key = REVENUE_INCOME.includes(e.category) ? revenueKey(e.vat, small) : INCOME_ACCOUNT[e.category] || 'otherIncome';
    const cash = e.category === 'Barverkauf';
    return { date: e.date, receipt, symbol: cash ? 'KA' : 'BK', account: account(s, cash ? 'cash' : 'bank'), contra: account(s, key), gross, net, tax, rate: small ? 0 : e.vat, taxKind: tax ? 'ust' : '', text };
  }
  return { date: e.date, receipt, symbol: 'ER', account: account(s, `expense:${e.category}`), contra: account(s, 'bank'), gross, net, tax, rate: small ? 0 : e.vat, taxKind: tax ? 'vst' : '', text };
}

// ---------------------------------------------------------------- Export-Dateien

const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const num = (v: number) => v.toFixed(2).replace('.', ',');
const cell = (v: string) => (/[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const line = (cols: string[]) => cols.map(cell).join(';');

/**
 * BMD NTCS – Buchungsimport als CSV mit Feldnamen in der ersten Zeile (Soll = Konto, Haben = Gegenkonto,
 * Bruttobetrag, Steuer und Steuercode je Zeile). Felder und Codes bitte einmalig mit der Kanzlei
 * gegen ihre Importvorlage prüfen.
 */
export function bmdCsv(data: Data, list: Booking[]) {
  const s = data.settings.accounting;
  const head = ['satzart', 'konto', 'gkonto', 'belegnr', 'belegdat', 'buchsymbol', 'buchcode', 'prozent', 'steuercode', 'betrag', 'steuer', 'text'];
  const rows = list.map((b) => line([
    '0', b.account, b.contra, b.receipt.slice(0, 20), ddmmyyyy(b.date), b.symbol, '1',
    b.taxKind ? num(b.rate) : '', b.taxKind ? taxCode(s, b.taxKind) : '', num(b.gross), b.taxKind ? num(b.tax) : '', b.text,
  ]));
  return [line(head), ...rows].join('\r\n') + '\r\n';
}

/**
 * RZL – Buchungsimport als CSV (Spaltennamen in der ersten Zeile) für eine Importvorlage in RZL.
 * Konto im Soll, Gegenkonto im Haben, Bruttobetrag mit Steuersatz und Steuerart.
 */
export function rzlCsv(data: Data, list: Booking[]) {
  const s = data.settings.accounting;
  const head = ['Belegdatum', 'Belegnummer', 'Buchungssymbol', 'Konto', 'Gegenkonto', 'Betrag', 'Steuersatz', 'Steuerart', 'Steuerbetrag', 'Buchungstext'];
  const rows = list.map((b) => line([
    ddmmyyyy(b.date), b.receipt, b.symbol, b.account, b.contra, num(b.gross),
    b.taxKind ? num(b.rate) : '0,00', b.taxKind ? taxCode(s, b.taxKind) : '', b.taxKind ? num(b.tax) : '0,00', b.text,
  ]));
  return [line(head), ...rows].join('\r\n') + '\r\n';
}

/** Rechnungsausgangsbuch und Belegliste – die Übersicht, die Kanzleien zusätzlich gern bekommen */
export function receiptListCsv(data: Data, period: Period) {
  const small = !!data.company?.smallBusiness;
  const inRange = (d: string) => !!d && d >= period.from && d <= period.to;
  const head = ['Art', 'Datum', 'Nummer', 'Name', 'Kategorie', 'Netto', 'Steuersatz', 'Steuer', 'Brutto', 'Bezahlt am', 'Status'];
  const rows: string[][] = [];
  for (const d of data.documents) {
    if (d.kind !== 'invoice' || d.status === 'draft' || !inRange(d.date)) continue;
    const t = docTotals(d.items, small);
    rows.push(['Ausgangsrechnung', ddmmyyyy(d.date), d.number, d.recipient.name, 'Erlöse', num(t.net), t.vatGroups.map((g) => `${g.rate}%`).join('/'), num(t.vat), num(t.gross), d.paidDate ? ddmmyyyy(d.paidDate) : '', d.status === 'cancelled' ? 'storniert' : d.status === 'paid' ? 'bezahlt' : 'offen']);
  }
  for (const e of data.expenses) {
    if (!inRange(e.date)) continue;
    const tax = small ? 0 : expenseVat(e);
    rows.push([e.kind === 'income' ? 'Einnahme' : 'Ausgabe', ddmmyyyy(e.date), e.receiptNo, e.supplier, e.category, num(round2(expenseGross(e) - tax)), `${e.vat}%`, num(tax), num(expenseGross(e)), '', '']);
  }
  rows.sort((a, b) => a[1].split('.').reverse().join('').localeCompare(b[1].split('.').reverse().join('')));
  return [line(head), ...rows.map(line)].join('\r\n') + '\r\n';
}

/** Offene Posten (Kunden) zum Stichtag – für Bilanzierer */
export function openItemsCsv(data: Data, until: string) {
  const small = !!data.company?.smallBusiness;
  const head = ['Rechnung', 'Datum', 'Fällig', 'Kunde', 'Kundennummer', 'Brutto'];
  const rows = data.documents
    .filter((d) => d.kind === 'invoice' && d.date <= until && (d.status === 'sent' || (d.status === 'paid' && d.paidDate > until)))
    .map((d) => [d.number, ddmmyyyy(d.date), d.dueDate ? ddmmyyyy(d.dueDate) : '', d.recipient.name, data.customers.find((c) => c.id === d.customerId)?.number || '', num(docTotals(d.items, small).gross)]);
  return [line(head), ...rows.map(line)].join('\r\n') + '\r\n';
}

/** Windows-1252 – erwarten BMD und RZL beim Import. */
export function toWindows1252(text: string): Uint8Array {
  const special: Record<string, number> = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97 };
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = ch.charCodeAt(0);
    out[i] = special[ch] ?? (code < 256 ? code : 0x3f);
  }
  return out;
}

// ---------------------------------------------------------------- Umsatzsteuervoranmeldung

export type VatReturn = {
  period: Period;
  /** Fällig am 15. des zweitfolgenden Monats */
  due: string;
  /** KZ 000: Gesamtbetrag der Bemessungsgrundlagen */
  total: number;
  /** Bemessungsgrundlagen je Steuersatz und die Steuer darauf */
  rates: { rate: number; kz: string; base: number; tax: number }[];
  /** steuerfreie Umsätze (0 %) */
  taxFree: number;
  outputVat: number;
  /** KZ 060: Vorsteuer */
  inputVat: number;
  /** KZ 095: Zahllast (+) bzw. Gutschrift (–) */
  payable: number;
};

const RATE_KZ: Record<number, string> = { 20: '022', 10: '029', 13: '006' };

export function vatReturn(data: Data, period: Period, basis: AccountingSettings['vatBasis']): VatReturn {
  const small = !!data.company?.smallBusiness;
  const byRate = new Map<number, { base: number; tax: number }>();
  const add = (rate: number, base: number, tax: number) => {
    const r = byRate.get(rate) || { base: 0, tax: 0 };
    byRate.set(rate, { base: r.base + base, tax: r.tax + tax });
  };
  const inRange = (d: string) => !!d && d >= period.from && d <= period.to;
  for (const doc of data.documents) {
    if (doc.kind !== 'invoice' || doc.status === 'draft' || doc.status === 'cancelled') continue;
    const when = basis === 'ist' ? (doc.status === 'paid' ? doc.paidDate || doc.date : '') : doc.date;
    if (!inRange(when)) continue;
    for (const g of docTotals(doc.items, small).vatGroups) add(small ? 0 : g.rate, g.net, small ? 0 : g.vat);
  }
  let inputVat = 0;
  for (const e of data.expenses) {
    if (!inRange(e.date)) continue;
    if (e.kind === 'income') { if (REVENUE_INCOME.includes(e.category)) add(small ? 0 : e.vat, small ? expenseGross(e) : e.net, small ? 0 : expenseVat(e)); continue; }
    if (!small) inputVat += expenseVat(e);
  }
  const rates = [...byRate.entries()].filter(([rate]) => rate > 0).sort((a, b) => b[0] - a[0])
    .map(([rate, v]) => ({ rate, kz: RATE_KZ[rate] || '', base: round2(v.base), tax: round2(v.tax) }));
  const taxFree = round2(byRate.get(0)?.base || 0);
  const outputVat = round2(rates.reduce((s, r) => s + r.tax, 0));
  const total = round2(rates.reduce((s, r) => s + r.base, 0) + taxFree);
  const [y, m] = period.to.split('-').map(Number);
  const dueMonth = m + 2 > 12 ? m + 2 - 12 : m + 2;
  const dueYear = m + 2 > 12 ? y + 1 : y;
  return {
    period, due: `${dueYear}-${String(dueMonth).padStart(2, '0')}-15`, total, rates, taxFree, outputVat,
    inputVat: round2(inputVat), payable: round2(outputVat - inputVat),
  };
}

/** Alle UVA-Zeiträume eines Jahres (Monate oder Quartale) */
export function vatPeriods(year: number, period: AccountingSettings['vatPeriod']): Period[] {
  if (period === 'month') return Array.from({ length: 12 }, (_, i) => periodFor(year, i));
  return (['q1', 'q2', 'q3', 'q4'] as const).map((q) => periodFor(year, q));
}

/** Kleinunternehmer: Jahresumsatz (brutto) gegenüber der Grenze */
export function smallBusinessStatus(data: Data, year: number) {
  const pl = profitLoss(data, periodFor(year, 'year'), 'accrual');
  const revenue = round2(pl.revenue + pl.outputVat);
  const share = revenue / SMALL_BUSINESS_LIMIT_AT;
  return { revenue, limit: SMALL_BUSINESS_LIMIT_AT, share, tone: share >= 1 ? 'danger' as const : share >= 0.8 ? 'warning' as const : 'success' as const };
}
