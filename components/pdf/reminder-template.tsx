'use client';

import { docTotals, formatDate, money } from '../../lib/calc';
import { epcPayload, qrMatrix } from '../../lib/epc';
import type { Company, InvoiceDesign, SalesDoc } from '../../lib/types';
import { Img, PageFrame, Qr, T, V } from './primitives';
import type { Style } from './primitives';

type Props = { company: Company; design: InvoiceDesign; doc: SalesDoc; title: string; text: string; date: string; deadline: string; fees: number };

const MUTED = '#6a717a';
const LINE = '#dcdfe3';

/** Zahlungserinnerung bzw. Mahnung zu einer Rechnung – Briefformat wie die Rechnung */
export function ReminderTemplate({ company, design, doc, title, text, date, deadline, fees }: Props) {
  const bold: Style = { fontFamily: design.font, fontWeight: 'bold' };
  const accent = design.accent || '#13873e';
  const gross = docTotals(doc.items, company.smallBusiness).gross;
  const total = gross + fees;
  const r = doc.recipient;
  const pay = design.payQr !== false ? epcPayload(company, total, `${doc.number} ${title}`) : null;
  const row = (label: string, value: string, strong = false) => (
    <V key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: LINE, backgroundColor: strong ? '#f4f5f7' : undefined, paddingHorizontal: 6 }}>
      <T style={strong ? bold : {}}>{label}</T><T style={strong ? bold : {}}>{value}</T>
    </V>
  );
  return (
    <PageFrame title={`${title} ${doc.number}`} style={{ fontFamily: design.font, fontSize: 9.5, color: '#1d232a', paddingTop: 42, paddingBottom: 60, paddingHorizontal: 50 }}>
      <V style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', minHeight: 60 }}>
        <V>
          <T style={[bold, { fontSize: 11 }]}>{company.name}</T>
          <T style={{ fontSize: 8, color: MUTED }}>{[company.street, [company.zip, company.city].filter(Boolean).join(' '), company.phone, company.email].filter(Boolean).join(' · ')}</T>
        </V>
        {company.logo ? <Img src={company.logo} style={{ height: 40, width: Math.min(40 * (company.logoRatio || 1), 170) }} /> : null}
      </V>
      <V style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 34 }}>
        <V>
          <T style={bold}>{r.name}</T>
          {[r.contactPerson, r.street, [r.zip, r.city].filter(Boolean).join(' '), r.country && r.country !== company.country ? r.country : ''].filter(Boolean).map((l) => <T key={l}>{l}</T>)}
        </V>
        <V style={{ width: 170 }}>
          {[['Datum', formatDate(date)], ['Rechnung', doc.number], ['Rechnungsdatum', formatDate(doc.date)], ['Zahlbar bis', formatDate(deadline)]].map(([k, v]) => (
            <V key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T style={{ color: MUTED }}>{k}</T><T style={bold}>{v}</T></V>
          ))}
        </V>
      </V>
      <T style={[bold, { fontSize: 16, color: accent, marginTop: 34 }]}>{`${title} zu Rechnung ${doc.number}`}</T>
      <T style={{ marginTop: 14 }}>{r.contactPerson ? `Guten Tag ${r.contactPerson},` : 'Sehr geehrte Damen und Herren,'}</T>
      <T style={{ marginTop: 8, lineHeight: 1.45 }}>{text}</T>
      <V style={{ marginTop: 18, width: 280, alignSelf: 'flex-end' }}>
        {row(`Rechnung ${doc.number} (fällig ${formatDate(doc.dueDate)})`, money(gross))}
        {fees ? row('Mahnspesen', money(fees)) : null}
        {row('Offener Betrag', money(total), true)}
      </V>
      <T style={{ marginTop: 18 }}>Mit freundlichen Grüßen</T>
      <T style={{ marginTop: 4 }}>{company.owner || company.name}</T>
      {pay ? (
        <V wrap={false} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 18 }}>
          <Qr matrix={qrMatrix(pay)} size={62} />
          <V style={{ marginLeft: 10, width: 230 }}>
            <T style={[bold, { fontSize: 8.6 }]}>Zahlen mit Code</T>
            <T style={{ fontSize: 8, color: MUTED, marginTop: 2 }}>{`Mit der Banking-App scannen – ${money(total)} an ${company.name}.`}</T>
          </V>
        </V>
      ) : null}
      <V fixed style={{ position: 'absolute', bottom: 28, left: 50, right: 50, borderTopWidth: 0.75, borderTopColor: LINE, paddingTop: 6 }}>
        <T style={{ fontSize: 7.5, color: MUTED }}>{[company.name, company.bankName, company.iban ? `IBAN ${company.iban}` : '', company.bic ? `BIC ${company.bic}` : '', company.vatId ? `UID ${company.vatId}` : ''].filter(Boolean).join(' · ')}</T>
      </V>
    </PageFrame>
  );
}
