import QRCode from 'qrcode';
import type { Company, SalesDoc } from './types';
import { docTotals } from './calc';

/**
 * „Zahlen mit Code“ (EPC-QR, auch GiroCode): Der Kunde scannt den Code in seiner Banking-App,
 * Empfänger, IBAN, Betrag und Verwendungszweck sind ausgefüllt. Standard EPC069-12, Version 002.
 */
export function epcPayload(company: Pick<Company, 'name' | 'iban' | 'bic'>, amount: number, reference: string): string | null {
  const iban = company.iban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban) || !company.name.trim() || !(amount >= 0.01 && amount <= 999_999_999.99)) return null;
  const clean = (s: string, max: number) => s.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
  return [
    'BCD', '002', '1', 'SCT',
    company.bic.replace(/\s+/g, '').toUpperCase(),
    clean(company.name, 70),
    iban,
    `EUR${amount.toFixed(2)}`,
    '', // Zweck-Code
    '', // strukturierte Referenz
    clean(reference, 140),
  ].join('\n');
}

/** EPC-Text für eine Rechnung – nur bei offenen Euro-Rechnungen mit Betrag und IBAN */
export function invoicePayload(company: Company, doc: SalesDoc, currency: 'EUR' | 'CHF' = 'EUR') {
  if (doc.kind !== 'invoice' || currency !== 'EUR') return null;
  const gross = docTotals(doc.items, company.smallBusiness).gross;
  return epcPayload(company, gross, `${doc.number} ${doc.recipient.name}`.trim());
}

/** QR-Matrix (true = dunkles Modul) – synchron, für PDF-Vektorgrafik */
export function qrMatrix(text: string): boolean[][] {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  return Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => !!qr.modules.get(r, c)));
}

/** QR-Code als SVG-Text (für HTML-PDF in der App) */
export function qrSvg(text: string, px = 96) {
  const m = qrMatrix(text);
  const n = m.length + 2;
  let path = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) path += `M${x + 1} ${y + 1}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
