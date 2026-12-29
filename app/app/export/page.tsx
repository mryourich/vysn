'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, Download, FileSpreadsheet, Info, ListChecks } from 'lucide-react';
import { MONTHS_LONG, formatDate, money, periodFor } from '../../../lib/calc';
import {
  ACCOUNTS, TAX_CODES, accountingView, bmdCsv, bookings as buildBookings, defaultAccount, openItemsCsv, receiptListCsv, rzlCsv, toWindows1252, zmCsv, zmEntries,
} from '../../../lib/accounting';
import { useStore } from '../../../lib/store';
import { isAdminRole } from '../../../lib/team';
import { taxCaseOf } from '../../../lib/taxcases';
import type { AccountingSettings } from '../../../lib/types';
import { Field, PageHeader, Segmented } from '../../../components/app/ui';

type Mode = 'year' | 'q1' | 'q2' | 'q3' | 'q4' | 'month';

const save = (name: string, text: string) => {
  const blob = new Blob([toWindows1252(text) as BlobPart], { type: 'text/csv;charset=windows-1252' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
};

export default function ExportPage() {
  const { data, saveSettings, role } = useStore();
  const s = data.settings.accounting;
  const view = accountingView(data.company, s);
  const set = (patch: Partial<AccountingSettings>) => saveSettings({ ...data.settings, accounting: { ...s, ...patch } });
  const years = useMemo(() => {
    const ys = new Set<string>([String(new Date().getFullYear())]);
    data.documents.forEach((d) => ys.add(d.date.slice(0, 4)));
    data.expenses.forEach((e) => ys.add(e.date.slice(0, 4)));
    return [...ys].sort().reverse();
  }, [data.documents, data.expenses]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [mode, setMode] = useState<Mode>(view.vatPeriod === 'month' ? 'month' : 'q1');
  const [month, setMonth] = useState(new Date().getMonth());
  const [showAccounts, setShowAccounts] = useState(false);
  const period = periodFor(year, mode === 'month' ? month : mode);
  const list = buildBookings(data, period);
  const software = s.software === 'rzl' ? 'RZL' : 'BMD';
  const stem = `${software}_${s.clientNumber ? `${s.clientNumber}_` : ''}${period.from.replace(/-/g, '')}-${period.to.replace(/-/g, '')}`;
  const admin = isAdminRole(role);

  const download = () => save(`${stem}_Buchungen.csv`, s.software === 'rzl' ? rzlCsv(data, list) : bmdCsv(data, list));
  const groups = [...new Set(ACCOUNTS.map((a) => a.group))];

  return (
    <div className="page">
      <PageHeader title="Export für die Steuerberatung" description={`Rechnungen, Zahlungen, Einnahmen und Ausgaben als Buchungsdatei für ${software} – dazu Belegliste${view.ea ? '' : ' und offene Posten'}.`}
        actions={<button className="btn btn-primary" onClick={download} disabled={!list.length}><Download size={16} /> {software}-Datei herunterladen</button>} />

      <section className="card">
        <div className="card-head"><div><h2>Zeitraum</h2><p>{period.label} · {list.length} Buchungen</p></div></div>
        <div className="filters">
          <select className="select-inline" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Jahr">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <Segmented value={mode} onChange={setMode} options={[['month', 'Monat'], ['q1', 'Q1'], ['q2', 'Q2'], ['q3', 'Q3'], ['q4', 'Q4'], ['year', 'Jahr']]} />
          {mode === 'month' ? (
            <select className="select-inline" value={month} onChange={(e) => setMonth(Number(e.target.value))} aria-label="Monat">
              {MONTHS_LONG.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          ) : null}
        </div>
        <div className="secondary-actions mt">
          <button className="btn" onClick={() => save(`${stem}_Belegliste.csv`, receiptListCsv(data, period))}><ListChecks size={16} /> Belegliste (CSV)</button>
          {!view.ea ? <button className="btn" onClick={() => save(`${stem}_Offene_Posten.csv`, openItemsCsv(data, period.to))}><ListChecks size={16} /> Offene Posten zum {formatDate(period.to)}</button> : null}
          {zmEntries(data, period).length ? <button className="btn" onClick={() => save(`${stem}_ZM.csv`, zmCsv(data, period))}><ListChecks size={16} /> Zusammenfassende Meldung (EU)</button> : null}
        </div>
        {list.length ? (
          <div className="table datev-table mt">
            <div className="tr th tr-datev"><span>Datum</span><span>Beleg</span><span className="hide-sm">Buchungstext</span><span>Soll</span><span>Haben</span><span className="hide-sm">Steuer</span><span className="td-num">Betrag</span></div>
            {list.slice(0, 50).map((b, i) => (
              <div key={i} className="tr tr-datev">
                <span className="td-muted">{formatDate(b.date)}</span>
                <span>{b.symbol} {b.receipt || '—'}</span>
                <span className="td-muted hide-sm ellipsis">{b.text}</span>
                <span>{b.account}</span>
                <span>{b.contra}</span>
                <span className="td-muted hide-sm">{b.taxKind === 'ust' || b.taxKind === 'vst' ? `${b.taxKind === 'ust' ? 'USt' : 'VSt'} ${b.rate} %` : b.taxKind ? taxCaseOf(b.taxKind).short : '–'}</span>
                <span className="td-num">{money(b.gross)}</span>
              </div>
            ))}
            {list.length > 50 ? <p className="muted small pad-s">… und {list.length - 50} weitere Buchungen in der Datei.</p> : null}
          </div>
        ) : <p className="muted pad">Keine Buchungen in diesem Zeitraum.</p>}
      </section>

      <section className="card">
        <div className="card-head"><div><h2>Übergabe an die Kanzlei</h2><p>{admin ? 'Einmal mit Ihrer Steuerberatung abstimmen – danach genügt ein Klick je Zeitraum.' : 'Die Einstellungen ändern Inhaber und Admins.'}</p></div></div>
        <fieldset className="form-grid plain-fieldset" disabled={!admin}>
          <Field label="Software der Steuerberatung"><Segmented value={s.software} onChange={(software) => set({ software })} options={[['bmd', 'BMD'], ['rzl', 'RZL']]} /></Field>
          <Field label="Mandantennummer" hint="optional, steht im Dateinamen"><input value={s.clientNumber} onChange={(e) => set({ clientNumber: e.target.value.replace(/[^\w-]/g, '').slice(0, 12) })} placeholder="z. B. 10234" /></Field>
          <label className="check"><input type="checkbox" checked={s.debtorPerCustomer} onChange={(e) => set({ debtorPerCustomer: e.target.checked })} /><span>Eigenes Personenkonto je Kunde<br /><small className="muted">{s.debtorBase || '200000'} + Kundennummer, sonst Sammelkonto</small></span></label>
          {s.debtorPerCustomer ? <Field label="Personenkonten ab"><input inputMode="numeric" value={s.debtorBase} onChange={(e) => set({ debtorBase: e.target.value.replace(/\D/g, '').slice(0, 8) })} /></Field> : null}
        </fieldset>
        <button className="link mt" onClick={() => setShowAccounts(!showAccounts)}><ChevronDown size={15} style={{ transform: showAccounts ? 'rotate(180deg)' : undefined }} /> Kontenplan & Steuercodes {showAccounts ? 'ausblenden' : 'anpassen'}</button>
        {showAccounts ? (
          <fieldset className="plain-fieldset" disabled={!admin}>
            {groups.map((g) => (
              <div key={g}>
                <h3 className="account-group">{g}</h3>
                <div className="account-grid">
                  {ACCOUNTS.filter((a) => a.group === g && (!data.company?.smallBusiness || !/^revenue(20|13|10)$/.test(a.key))).map((a) => (
                    <Field key={a.key} label={a.label}>
                      <input inputMode="numeric" value={s.accounts[a.key] ?? ''} placeholder={defaultAccount(a.key)}
                        onChange={(e) => set({ accounts: { ...s.accounts, [a.key]: e.target.value.replace(/\D/g, '').slice(0, 8) } })} />
                    </Field>
                  ))}
                </div>
              </div>
            ))}
            {!data.company?.smallBusiness ? <>
              <h3 className="account-group">Steuercodes ({software})</h3>
              <div className="account-grid">
                {TAX_CODES.map((t) => (
                  <Field key={t.key} label={t.label}>
                    <input value={s.taxCodes[t.key] ?? ''} placeholder={t[s.software]} onChange={(e) => set({ taxCodes: { ...s.taxCodes, [t.key]: e.target.value.slice(0, 6) } })} />
                  </Field>
                ))}
              </div>
            </> : null}
          </fieldset>
        ) : null}
        <div className="datev-note"><FileSpreadsheet size={16} /><p>
          Die {software}-Datei enthält Ausgangsrechnungen (Kunde an Erlös), Zahlungseingänge (Bank an Kunde), Einnahmen und Ausgaben (Aufwand an Bank) mit Steuersatz, Steuerbetrag und Steuercode – Kontenvorschlag nach dem österreichischen Einheitskontenrahmen.
          {s.software === 'bmd' ? ' Ihre Kanzlei liest sie in BMD NTCS über den Buchungsimport (Feldnamen in der ersten Zeile) ein.' : ' Ihre Kanzlei liest sie in RZL über eine Importvorlage ein (Spaltennamen in der ersten Zeile).'}
        </p></div>
        <div className="notice notice-warn mt"><Info size={16} /><span>Bitte den ersten Export gemeinsam mit Ihrer Kanzlei testen: Kontennummern und Steuercodes unterscheiden sich je Kanzlei und lassen sich oben anpassen.</span></div>
      </section>
    </div>
  );
}
