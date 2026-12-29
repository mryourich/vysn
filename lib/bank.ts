import { docTotals, round2 } from './calc';
import type { Data, SalesDoc } from './types';

/**
 * Bankabgleich: Kontoauszug als CSV (Export aus George, ELBA, Bank Austria, BAWAG …) oder
 * CAMT.053 (XML) einlesen und Zahlungen offenen Rechnungen bzw. neuen Ausgaben zuordnen.
 */
export type BankTx = {
  id: string;
  date: string;
  /** positiv = Eingang, negativ = Ausgang */
  amount: number;
  partner: string;
  iban: string;
  text: string;
};

// ---------------------------------------------------------------- Einlesen

const parseAmount = (raw: string) => {
  let s = raw.replace(/[^\d,.\-+]/g, '');
  if (!s) return NaN;
  // 1.234,56 bzw. 1,234.56 bzw. 1234,56
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  return Number(s);
};

const parseDate = (raw: string) => {
  const s = raw.trim();
  let m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
};

const hash = (s: string) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};
const txId = (t: Omit<BankTx, 'id'>) => hash(`${t.date}|${t.amount.toFixed(2)}|${t.partner}|${t.text}`);

/** CSV-Zeile mit Anführungszeichen korrekt trennen */
function splitCsv(line: string, sep: string) {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
    } else if (c === sep && !quoted) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

const COLS = {
  date: ['buchungsdatum', 'buchungstag', 'datum', 'valuta', 'booking date', 'date'],
  amount: ['betrag', 'amount', 'umsatz', 'summe'],
  credit: ['haben', 'gutschrift', 'eingang', 'credit'],
  debit: ['soll', 'lastschrift', 'ausgang', 'debit'],
  text: ['verwendungszweck', 'zahlungsreferenz', 'buchungstext', 'buchungsinformation', 'umsatztext', 'beschreibung', 'text', 'reference', 'details'],
  partner: ['auftraggeber', 'zahlungsempfänger', 'empfänger', 'begünstigter', 'partnername', 'partner', 'name', 'gegenkonto'],
  iban: ['iban', 'partner iban', 'kontonummer'],
};
const findCol = (head: string[], names: string[], except: number[] = []) => {
  for (const n of names) {
    const i = head.findIndex((h, j) => !except.includes(j) && h.includes(n));
    if (i >= 0) return i;
  }
  return -1;
};

export function parseBankCsv(content: string): BankTx[] {
  const lines = content.replace(/^\ufeff/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep = [';', ',', '\t'].map((s) => [s, lines[0].split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const head = splitCsv(lines[0], sep).map((h) => h.toLowerCase().replace(/"/g, ''));
  const date = findCol(head, COLS.date);
  const amount = findCol(head, COLS.amount);
  const credit = findCol(head, COLS.credit);
  const debit = findCol(head, COLS.debit);
  const text = findCol(head, COLS.text);
  const partner = findCol(head, COLS.partner, [text]);
  const iban = findCol(head, COLS.iban);
  if (date < 0 || (amount < 0 && credit < 0)) throw new Error('Spalten „Datum“ und „Betrag“ nicht gefunden. Bitte den Kontoauszug als CSV mit Kopfzeile exportieren.');
  const out: BankTx[] = [];
  for (const line of lines.slice(1)) {
    const v = splitCsv(line, sep);
    const d = parseDate(v[date] || '');
    let a = amount >= 0 ? parseAmount(v[amount] || '') : NaN;
    if (Number.isNaN(a) && credit >= 0) {
      const c = parseAmount(v[credit] || '');
      const db = debit >= 0 ? parseAmount(v[debit] || '') : NaN;
      a = !Number.isNaN(c) && c ? c : !Number.isNaN(db) ? -Math.abs(db) : NaN;
    }
    if (!d || Number.isNaN(a) || !a) continue;
    const t = { date: d, amount: round2(a), partner: partner >= 0 ? v[partner] || '' : '', iban: iban >= 0 ? (v[iban] || '').replace(/\s/g, '') : '', text: text >= 0 ? v[text] || '' : '' };
    out.push({ id: txId(t), ...t });
  }
  return out;
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<(?:\\w+:)?${name}[^>]*>([\\s\\S]*?)</(?:\\w+:)?${name}>`))?.[1]?.trim() || '';
const unescape = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

/** CAMT.053 bzw. CAMT.052 (ISO 20022) */
export function parseCamt(xml: string): BankTx[] {
  const entries = xml.match(/<(?:\w+:)?Ntry>[\s\S]*?<\/(?:\w+:)?Ntry>/g) || [];
  return entries.map((e) => {
    const credit = tag(e, 'CdtDbtInd') === 'CRDT';
    const amount = Number(tag(e, 'Amt')) * (credit ? 1 : -1);
    const date = parseDate(tag(tag(e, 'BookgDt'), 'Dt') || tag(tag(e, 'BookgDt'), 'DtTm') || tag(tag(e, 'ValDt'), 'Dt'));
    const party = credit ? tag(e, 'Dbtr') : tag(e, 'Cdtr');
    const acct = credit ? tag(e, 'DbtrAcct') : tag(e, 'CdtrAcct');
    const text = (e.match(/<(?:\w+:)?Ustrd>([\s\S]*?)<\/(?:\w+:)?Ustrd>/g) || []).map((u) => u.replace(/<[^>]+>/g, '')).join(' ') || tag(e, 'AddtlNtryInf');
    const t = { date, amount: round2(amount), partner: unescape(tag(party, 'Nm')), iban: tag(acct, 'IBAN'), text: unescape(text) };
    return { id: txId(t), ...t };
  }).filter((t) => t.date && t.amount);
}

export function parseStatement(fileName: string, content: string): BankTx[] {
  return /\.xml$/i.test(fileName) || content.trimStart().startsWith('<') ? parseCamt(content) : parseBankCsv(content);
}

// ---------------------------------------------------------------- Zuordnen

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const words = (s: string) => new Set(s.toLowerCase().split(/[^a-zäöüß0-9]+/).filter((w) => w.length > 2 && !['gmbh', 'und', 'the', 'co', 'kg', 'og', 'eu'].includes(w)));

export type Match =
  | { kind: 'invoice'; doc: SalesDoc; confidence: 'high' | 'medium'; reason: string }
  | { kind: 'expense'; category: string; duplicate: boolean }
  | { kind: 'none' };

const CATEGORY_HINTS: [RegExp, string][] = [
  [/\bsvs\b|sozialversicherung/i, 'Sozialversicherung (SVS)'],
  [/\b(a1|magenta|drei|hot|spusu|telekom|internet)\b/i, 'Telefon & Internet'],
  [/miete|pacht|betriebskosten/i, 'Miete & Nebenkosten'],
  [/versicherung|allianz|uniqa|generali|wiener städtische|donau vers|grawe|helvetia/i, 'Versicherungen'],
  [/\b(omv|shell|bp|eni|avanti|jet|turmöl|tankstelle|asfinag|parken|öamtc|arbö)\b/i, 'Fahrzeug'],
  [/steuerberat|kanzlei|notar|rechtsanw/i, 'Beratung & Steuerberatung'],
  [/kontoführung|spesen|entgelt|bankgebühr|stripe|paypal|sumup/i, 'Bank & Zahlungsgebühren'],
  [/google|microsoft|adobe|apple|dropbox|software|lizenz|abo/i, 'Büro & Software'],
  [/wkö|wirtschaftskammer|kammerumlage|gebühr/i, 'Beiträge & Gebühren'],
  [/hornbach|obi|bauhaus|lagerhaus|hagebau|würth|baumarkt|holz|material/i, 'Material & Waren'],
  [/lohn|gehalt|ögk|bmsvk/i, 'Personal'],
];

/** Vorschlag je Buchung: Eingang → offene Rechnung, Ausgang → neue Ausgabe (Kategorie nach Stichworten) */
export function matchTx(tx: BankTx, data: Data): Match {
  const small = !!data.company?.smallBusiness;
  if (tx.amount > 0) {
    const open = data.documents.filter((d) => d.kind === 'invoice' && d.status === 'sent');
    const text = norm(`${tx.text} ${tx.partner}`);
    const byNumber = open.find((d) => text.includes(norm(d.number)));
    if (byNumber) return { kind: 'invoice', doc: byNumber, confidence: 'high', reason: `Rechnungsnummer ${byNumber.number} im Verwendungszweck` };
    const sameAmount = open.filter((d) => Math.abs(docTotals(d.items, small).gross - tx.amount) < 0.01);
    const partnerWords = words(tx.partner);
    const byName = sameAmount.find((d) => [...words(d.recipient.name)].some((w) => partnerWords.has(w)));
    if (byName) return { kind: 'invoice', doc: byName, confidence: 'high', reason: 'Betrag und Name passen' };
    if (sameAmount.length === 1) return { kind: 'invoice', doc: sameAmount[0], confidence: 'medium', reason: 'Betrag passt' };
    return { kind: 'none' };
  }
  if (/finanzamt|finanzonline|\bfa\s/i.test(`${tx.partner} ${tx.text}`)) return { kind: 'none' };
  const gross = -tx.amount;
  const duplicate = data.expenses.some((e) => e.kind === 'expense' && e.date === tx.date && Math.abs(round2(e.net * (1 + e.vat / 100)) - gross) < 0.02);
  const hint = CATEGORY_HINTS.find(([re]) => re.test(`${tx.partner} ${tx.text}`));
  return { kind: 'expense', category: hint ? hint[1] : 'Sonstiges', duplicate };
}

/** Steuersatz-Vorschlag: Versicherungen, SVS, Bankspesen, Personal und Gebühren ohne Vorsteuer */
export const suggestedVat = (category: string, defaultVat: number) =>
  ['Versicherungen', 'Sozialversicherung (SVS)', 'Bank & Zahlungsgebühren', 'Personal', 'Beiträge & Gebühren'].includes(category) ? 0 : defaultVat;
