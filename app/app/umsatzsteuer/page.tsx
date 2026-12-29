'use client';

import { useMemo, useState } from 'react';
import { CalendarClock, Download, Info } from 'lucide-react';
import { SMALL_BUSINESS_LIMIT_AT, accountingView, smallBusinessStatus, toWindows1252, vatPeriods, vatReturn } from '../../../lib/accounting';
import type { VatReturn } from '../../../lib/accounting';
import { formatDate, money, today } from '../../../lib/calc';
import { useStore } from '../../../lib/store';
import { Badge, PageHeader, StatCard } from '../../../components/app/ui';

/** Umsatzsteuervoranmeldung (Formular U30) als Vorschau – bzw. die Umsatzgrenze für Kleinunternehmer */
export default function VatPage() {
  const { data } = useStore();
  const s = data.settings.accounting;
  const view = accountingView(data.company, s);
  const years = useMemo(() => {
    const ys = new Set<number>([new Date().getFullYear()]);
    data.documents.forEach((d) => ys.add(Number(d.date.slice(0, 4))));
    data.expenses.forEach((e) => ys.add(Number(e.date.slice(0, 4))));
    return [...ys].filter(Boolean).sort().reverse();
  }, [data.documents, data.expenses]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [selected, setSelected] = useState('');

  if (view.smallBusiness) return <SmallBusinessLimit year={year} years={years} setYear={setYear} />;

  const returns = vatPeriods(year, view.vatPeriod).map((p) => vatReturn(data, p, s.vatBasis));
  const now = today();
  const current = returns.find((r) => r.period.from <= now && now <= r.period.to) || returns.filter((r) => r.period.to < now).pop() || returns[0];
  const ret = returns.find((r) => r.period.from === selected) || current;
  const next = returns.find((r) => r.period.to < now && r.due >= now);

  const exportCsv = () => {
    const rows = [['Zeitraum', 'Fällig', 'KZ 000 Bemessungsgrundlage', 'KZ 022 (20 %)', 'KZ 006 (13 %)', 'KZ 029 (10 %)', 'Steuerfrei', 'Umsatzsteuer', 'KZ 060 Vorsteuer', 'KZ 095 Zahllast']];
    const n = (v: number) => v.toFixed(2).replace('.', ',');
    const base = (r: VatReturn, rate: number) => n(r.rates.find((x) => x.rate === rate)?.base || 0);
    for (const r of returns) rows.push([r.period.label, formatDate(r.due), n(r.total), base(r, 20), base(r, 13), base(r, 10), n(r.taxFree), n(r.outputVat), n(r.inputVat), n(r.payable)]);
    const blob = new Blob([toWindows1252(rows.map((r) => r.join(';')).join('\r\n')) as BlobPart], { type: 'text/csv;charset=windows-1252' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `UVA_${year}.csv`;
    a.click();
  };

  return (
    <div className="page">
      <PageHeader title="Umsatzsteuer" description={`Voranmeldung ${view.vatPeriod === 'month' ? 'monatlich' : 'vierteljährlich'} · ${s.vatBasis === 'ist' ? 'Ist-Versteuerung (nach Zahlungseingang)' : 'Soll-Versteuerung (nach Rechnungsdatum)'}`}
        actions={<button className="btn" onClick={exportCsv}><Download size={16} /> Jahresübersicht (CSV)</button>} />

      <div className="filters">
        <select className="select-inline" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Jahr">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      <div className="stats">
        <StatCard label={ret.payable >= 0 ? 'Zahllast' : 'Gutschrift'} value={money(Math.abs(ret.payable))} sub={ret.period.label} tone={ret.payable > 0 ? 'warning' : 'success'} />
        <StatCard label="Umsatzsteuer" value={money(ret.outputVat)} sub={`auf ${money(ret.total)} Umsatz`} />
        <StatCard label="Vorsteuer" value={money(ret.inputVat)} sub="aus Ihren Ausgaben" />
        <StatCard label="Fällig am" value={formatDate(ret.due)} sub={next ? `Nächste Abgabe: ${next.period.label}` : 'Abgabe über FinanzOnline bzw. Ihre Kanzlei'} />
      </div>

      <div className="grid-2-1">
        <section className="card">
          <div className="card-head"><div><h2>Voranmeldung {ret.period.label}</h2><p>Vorschau nach Formular U30 – {ret.period.from.slice(8, 10)}.{ret.period.from.slice(5, 7)}. bis {formatDate(ret.period.to)}</p></div></div>
          <div className="pl">
            <div className="pl-row pl-strong"><span>KZ 000 · Gesamtbetrag der Bemessungsgrundlagen</span><span className="pl-pct hide-sm" /><span>{money(ret.total)}</span></div>
            {ret.rates.map((r) => (
              <div key={r.rate} className="pl-row pl-indent"><span>{r.kz ? `KZ ${r.kz} · ` : ''}{r.rate} % – Steuer {money(r.tax)}</span><span className="pl-pct hide-sm" /><span>{money(r.base)}</span></div>
            ))}
            {ret.exports ? <div className="pl-row pl-indent"><span>KZ 011 · Ausfuhrlieferungen (steuerfrei)</span><span className="pl-pct hide-sm" /><span>{money(ret.exports)}</span></div> : null}
            {ret.igl ? <div className="pl-row pl-indent"><span>KZ 017 · innergemeinschaftliche Lieferungen (steuerfrei)</span><span className="pl-pct hide-sm" /><span>{money(ret.igl)}</span></div> : null}
            {ret.reverseCharge ? <div className="pl-row pl-indent"><span>KZ 021 · Steuerschuld übergegangen (Bauleistungen)</span><span className="pl-pct hide-sm" /><span>{money(ret.reverseCharge)}</span></div> : null}
            {ret.taxFree ? <div className="pl-row pl-indent"><span>steuerfrei / 0 % (Zuordnung durch die Kanzlei)</span><span className="pl-pct hide-sm" /><span>{money(ret.taxFree)}</span></div> : null}
            <div className="pl-row"><span>Umsatzsteuer gesamt</span><span className="pl-pct hide-sm" /><span>{money(ret.outputVat)}</span></div>
            <div className="pl-row"><span>KZ 060 · Vorsteuern</span><span className="pl-pct hide-sm" /><span>– {money(ret.inputVat)}</span></div>
            <div className="pl-row pl-strong"><span>KZ 095 · {ret.payable >= 0 ? 'Zahllast' : 'Gutschrift'}</span><span className="pl-pct hide-sm" /><span className={ret.payable > 0 ? 'text-danger' : ''}>{money(Math.abs(ret.payable))}</span></div>
            {ret.nonTaxable ? <div className="pl-row"><span>Nicht im Inland steuerbar (EU-Leistungen → ZM, Drittland) – nicht in KZ 000</span><span className="pl-pct hide-sm" /><span>{money(ret.nonTaxable)}</span></div> : null}
          </div>
          <p className="muted small pad-s">Vorschau aus Ihren Rechnungen und Belegen. Die Voranmeldung reicht Ihre Steuerberatung bzw. Sie über FinanzOnline ein – Sonderfälle (innergemeinschaftliche Umsätze, Reverse Charge, Eigenverbrauch) ergänzt die Kanzlei.</p>
        </section>

        <section className="card">
          <div className="card-head"><div><h2>{year}</h2><p>Zahllast je Zeitraum</p></div></div>
          <div className="vat-list">
            {returns.map((r) => {
              const past = r.period.to < now;
              const overdue = past && r.due < now;
              return (
                <button key={r.period.from} className={`vat-row${r.period.from === ret.period.from ? ' on' : ''}`} onClick={() => setSelected(r.period.from)}>
                  <span><strong>{r.period.label.replace(` ${year}`, '')}</strong><small><CalendarClock size={12} /> fällig {formatDate(r.due)}</small></span>
                  <span className="td-num">{money(r.payable)}</span>
                  {!past ? <Badge tone="info">läuft</Badge> : overdue ? <Badge>Frist vorbei</Badge> : <Badge tone="warning">abgeben</Badge>}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function SmallBusinessLimit({ year, years, setYear }: { year: number; years: number[]; setYear: (y: number) => void }) {
  const { data } = useStore();
  const st = smallBusinessStatus(data, year);
  return (
    <div className="page">
      <PageHeader title="Kleinunternehmergrenze" description="Als Kleinunternehmer stellen Sie keine Umsatzsteuer in Rechnung und geben keine laufende Voranmeldung ab." />
      <div className="filters">
        <select className="select-inline" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Jahr">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <section className="card">
        <div className="card-head"><div><h2>Umsatz {year}</h2><p>Grenze {money(SMALL_BUSINESS_LIMIT_AT)} Bruttoumsatz im Jahr</p></div><Badge tone={st.tone}>{Math.round(st.share * 100)} %</Badge></div>
        <div className="limit-bar"><div className={`limit-fill tone-${st.tone}`} style={{ width: `${Math.min(100, st.share * 100)}%` }} /></div>
        <p className="mt"><strong>{money(st.revenue)}</strong> von {money(st.limit)} – noch {money(Math.max(0, st.limit - st.revenue))} bis zur Grenze.</p>
        <div className={`notice${st.tone === 'success' ? '' : ' notice-warn'} mt`}><Info size={16} /><span>
          {st.tone === 'danger'
            ? 'Die Grenze ist überschritten. Sprechen Sie umgehend mit Ihrer Steuerberatung: Ab dann ist Umsatzsteuer zu verrechnen. Danach stellen Sie unter Einstellungen → Steuern & Rechtsform die Kleinunternehmerregelung ab – alle Daten bleiben erhalten.'
            : st.tone === 'warning'
              ? 'Sie nähern sich der Grenze. Planen Sie mit Ihrer Steuerberatung, ab wann Sie Umsatzsteuer verrechnen.'
              : 'Alles im grünen Bereich. VYSNER One warnt Sie ab 80 % der Grenze.'}
        </span></div>
        <p className="muted small mt">Die Grenze gilt seit 2025 für den Bruttoumsatz eines Kalenderjahres (Österreich). Sonderregeln, z. B. die einmalige Toleranz beim Überschreiten, klärt Ihre Steuerberatung.</p>
      </section>
    </div>
  );
}
