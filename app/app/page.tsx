'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, CalendarClock, FilePlus2, FileText, Lightbulb, Plus, Repeat } from 'lucide-react';
import { dueTemplates } from '../../lib/recurring';
import { dunningState } from '../../lib/dunning';
import type { SalesDoc } from '../../lib/types';
import { DOC_ICONS } from '../../components/app/doc-list';
import type { DocKind } from '../../lib/types';
import { displayStatus, docTotals, formatDate, isOverdue, money, monthlySeries, periodFor, profitLoss, today } from '../../lib/calc';
import { useStore } from '../../lib/store';
import { RKSV_CASH_LIMIT, accountingView, cashRegisterStatus, smallBusinessStatus, taxReserve, vatPeriods, vatReturn } from '../../lib/accounting';
import { DOC_KINDS, docEditPath } from '../../lib/docs';
import { RevenueChart } from '../../components/app/bar-chart';
import { Badge, PageHeader, StatCard } from '../../components/app/ui';

export default function DashboardPage() {
  const { data, createDoc, can, requireFeature, ready, sync, runRecurring } = useStore();
  // Serienrechnungen: fällige Rechnungen als Entwurf anlegen (nur mit aktuellem Datenstand, nicht offline)
  const [seriesCreated, setSeriesCreated] = useState<SalesDoc[]>([]);
  const seriesDue = dueTemplates(data, today()).length;
  useEffect(() => {
    if (!ready || !seriesDue || sync.state === 'offline' || sync.offlineSince) return;
    runRecurring().then((created) => created.length && setSeriesCreated((s) => [...s, ...created]));
  }, [ready, seriesDue, sync.state, sync.offlineSince, runRecurring]);
  const router = useRouter();
  const company = data.company!;
  const small = company.smallBusiness;
  const year = new Date().getFullYear();
  const month = new Date().getMonth();
  // Startseite je Rechtsform: E/A-Rechner sehen Zahlungsflüsse, Bilanzierer Rechnungsdaten
  const view = accountingView(company, data.settings.accounting);
  const plYear = profitLoss(data, periodFor(year, 'year'), view.basis);
  const plMonth = profitLoss(data, periodFor(year, month), view.basis);
  const series = monthlySeries(data, year, view.basis);
  const now = today();
  const limit = view.smallBusiness ? smallBusinessStatus(data, year) : null;
  const uvas = view.uva ? vatPeriods(year, view.vatPeriod).map((p) => vatReturn(data, p, data.settings.accounting.vatBasis)) : [];
  const runningUva = uvas.find((r) => r.period.from <= now && now <= r.period.to);
  const dueUva = uvas.find((r) => r.period.to < now && r.due >= now) || (view.uva && month < 2 ? vatPeriods(year - 1, view.vatPeriod).map((p) => vatReturn(data, p, data.settings.accounting.vatBasis)).find((r) => r.due >= now) : undefined);
  // Ab Oktober: bei gutem Gewinn rechtzeitig an Steuerplanung denken
  const yearEndTip = month >= 9 && plYear.result > 15000;
  // Registrierkassenpflicht (§ 131b BAO): Barumsätze im Blick behalten
  const rksv = cashRegisterStatus(data, year);
  const reserve = taxReserve(data, year);

  const invoices = data.documents.filter((d) => d.kind === 'invoice');
  const openInvoices = invoices.filter((d) => d.status === 'sent');
  const overdue = openInvoices.filter(isOverdue);
  const openSum = openInvoices.reduce((s, d) => s + docTotals(d.items, small).gross, 0);
  const overdueSum = overdue.reduce((s, d) => s + docTotals(d.items, small).gross, 0);
  const openOffers = data.documents.filter((d) => d.kind === 'offer' && d.status === 'sent');
  const offerSum = openOffers.reduce((s, d) => s + docTotals(d.items, small).net, 0);
  const lowStock = data.settings.modules.inventory ? data.materials.filter((m) => m.minStock > 0 && m.stock <= m.minStock) : [];
  // Nächste Mahnstufe je überfälliger Rechnung
  const dunning = (d: SalesDoc) => {
    const st = dunningState(d, data.settings.dunning, now);
    return st?.nextLevel ? (st.due ? ` · ${st.nextLevel.label} fällig` : ` · ${st.nextLevel.label} ab ${formatDate(st.dueOn)}`) : st?.sent.length ? ' · alle Mahnstufen versendet' : '';
  };
  const recent = [...data.documents].sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)).slice(0, 6);

  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend';
  const newDoc = async (kind: DocKind) => {
    const doc = await createDoc(kind);
    if (!doc) return;
    router.push(docEditPath(doc));
  };

  return (
    <div className="page">
      <PageHeader
        title={`${hello}${company.owner ? ', ' + company.owner.split(' ')[0] : ''}`}
        description={`${company.name} · ${view.legalFormLabel}${view.smallBusiness ? ', Kleinunternehmer' : ''} · ${formatDate(today())}`}
        actions={<>
          <button className="btn" onClick={() => newDoc('offer')}><FilePlus2 size={16} /> Angebot</button>
          <button className="btn btn-primary" onClick={() => newDoc('invoice')}><Plus size={16} /> Rechnung</button>
        </>}
      />

      <div className="stats">
        <StatCard label={`Umsatz ${year}`} value={money(plYear.revenue)} sub={`davon ${money(plMonth.revenue)} im laufenden Monat`} />
        <StatCard label={view.ea ? `Gewinn ${year} (E/A)` : `Ergebnis ${year} (vorläufig)`} value={money(plYear.result)} tone={plYear.result < 0 ? 'danger' : undefined}
          sub={plYear.revenue ? `Marge ${(plYear.margin * 100).toFixed(1).replace('.', ',')} %` : 'Noch keine Umsätze'} />
        <StatCard label="Offene Forderungen" value={money(openSum)} tone={overdue.length ? 'warning' : undefined}
          sub={overdue.length ? <span className="text-danger">{overdue.length} überfällig · {money(overdueSum)}</span> : `${openInvoices.length} offene Rechnungen`} />
        {limit ? (
          <StatCard label="Kleinunternehmergrenze" value={`${Math.round(limit.share * 100)} %`} tone={limit.tone === 'success' ? undefined : limit.tone}
            sub={`${money(limit.revenue)} von ${money(limit.limit)} brutto`} />
        ) : runningUva ? (
          <StatCard label={`Umsatzsteuer ${runningUva.period.label.replace(` ${year}`, '')}`} value={money(runningUva.payable)}
            sub={`laufend · fällig ${formatDate(runningUva.due)}`} />
        ) : (
          <StatCard label="Offene Angebote" value={money(offerSum)} sub={`${openOffers.length} versendet, netto`} />
        )}
      </div>

      <div className="grid-2-1">
        <section className="card">
          <div className="card-head">
            <div><h2>Umsatz & Ausgaben {year}</h2><p>{view.ea ? 'Nach Zahlungseingang' : 'Nach Rechnungsdatum'}, netto</p></div>
            <Link href="/app/guv" className="link" onClick={(e) => { if (!can('reports')) { e.preventDefault(); requireFeature('reports'); } }}>Zur {view.resultShort} <ArrowRight size={14} /></Link>
          </div>
          <RevenueChart data={series} />
        </section>

        <section className="card">
          <div className="card-head"><div><h2>Zu erledigen</h2><p>Was heute Aufmerksamkeit braucht</p></div></div>
          <ul className="todo">
            {seriesCreated.map((d) => (
              <li key={d.id}><Link href={docEditPath(d)}>
                <Repeat size={16} className="text-success" />
                <span><strong>Serienrechnung {d.number} erstellt</strong><small>{d.recipient.name} · {d.serviceDate} – prüfen und versenden</small></span>
                <b>{money(docTotals(d.items, small).gross)}</b>
              </Link></li>
            ))}
            {dueUva ? (
              <li><Link href="/app/umsatzsteuer">
                <CalendarClock size={16} className="text-warning" />
                <span><strong>UVA {dueUva.period.label} abgeben</strong><small>fällig {formatDate(dueUva.due)} · {dueUva.payable >= 0 ? 'Zahllast' : 'Gutschrift'} {money(Math.abs(dueUva.payable))}</small></span>
                <b>Ansehen</b>
              </Link></li>
            ) : null}
            {limit && limit.tone !== 'success' ? (
              <li><Link href="/app/umsatzsteuer">
                <AlertTriangle size={16} className={limit.tone === 'danger' ? 'text-danger' : 'text-warning'} />
                <span><strong>{limit.tone === 'danger' ? 'Kleinunternehmergrenze überschritten' : 'Kleinunternehmergrenze bald erreicht'}</strong><small>{money(limit.revenue)} von {money(limit.limit)} brutto – mit der Steuerberatung abstimmen</small></span>
                <b>Details</b>
              </Link></li>
            ) : null}
            {rksv.required || rksv.near ? (
              <li><Link href="/app/ausgaben?art=einnahmen">
                <AlertTriangle size={16} className={rksv.required ? 'text-danger' : 'text-warning'} />
                <span><strong>{rksv.required ? 'Registrierkassenpflicht prüfen' : 'Barumsätze nähern sich der Kassengrenze'}</strong><small>{money(rksv.cash)} Barumsatz {year} – ab {money(RKSV_CASH_LIMIT)} (und 15.000 € Jahresumsatz) ist eine Registrierkasse Pflicht</small></span>
                <b>Details</b>
              </Link></li>
            ) : null}
            {reserve.total >= 500 && !yearEndTip ? (
              <li><Link href="/app/guv">
                <Lightbulb size={16} className="text-warning" />
                <span><strong>Rücklage bilden</strong><small>ca. {money(reserve.total)} für {reserve.kind === 'koest' ? 'Körperschaftsteuer' : 'Einkommensteuer und SVS'} {year} (Schätzung)</small></span>
                <b>Details</b>
              </Link></li>
            ) : null}
            {yearEndTip ? (
              <li><Link href="/app/guv">
                <Lightbulb size={16} className="text-warning" />
                <span><strong>Jahresende planen</strong><small>{money(plYear.result)} Gewinn bisher{reserve.total ? `, Rücklage ca. ${money(reserve.total)}` : ''} – Investitionen und Steuern mit der Steuerberatung besprechen</small></span>
                <b>Zahlen</b>
              </Link></li>
            ) : null}
            {overdue.slice(0, 4).map((d) => (
              <li key={d.id}><Link href={docEditPath(d)}>
                <AlertTriangle size={16} className="text-danger" />
                <span><strong>{d.number} überfällig</strong><small>{d.recipient.name} · fällig {formatDate(d.dueDate)}{dunning(d)}</small></span>
                <b>{money(docTotals(d.items, small).gross)}</b>
              </Link></li>
            ))}
            {lowStock.slice(0, 4).map((m) => (
              <li key={m.id}><Link href="/app/material">
                <AlertTriangle size={16} className="text-warning" />
                <span><strong>{m.name}</strong><small>Bestand {m.stock} {m.unit} · Mindestbestand {m.minStock}</small></span>
                <b>Nachbestellen</b>
              </Link></li>
            ))}
            {data.documents.filter((d) => d.status === 'draft').slice(0, 3).map((d) => (
              <li key={d.id}><Link href={docEditPath(d)}>
                <FileText size={16} className="text-muted" />
                <span><strong>{DOC_KINDS[d.kind].one} {d.number} im Entwurf</strong><small>{d.recipient.name || 'Kein Empfänger'}</small></span>
                <b>Öffnen</b>
              </Link></li>
            ))}
            {!dueUva && !(limit && limit.tone !== 'success') && !yearEndTip && !overdue.length && !lowStock.length && !data.documents.some((d) => d.status === 'draft') ? (
              <li className="todo-empty">Alles erledigt. Keine überfälligen Rechnungen, keine Entwürfe, keine offenen Fristen.</li>
            ) : null}
          </ul>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div><h2>Zuletzt bearbeitet</h2><p>Ihre Belege</p></div>
          <Link href="/app/rechnungen" className="link">Alle Rechnungen <ArrowRight size={14} /></Link>
        </div>
        {recent.length ? (
          <div className="table">
            {recent.map((d) => {
              const st = displayStatus(d);
              return (
                <Link key={d.id} className="tr" href={docEditPath(d)}>
                  <span className="td-main">{(() => { const I = DOC_ICONS[d.kind]; return <I size={16} />; })()}<span><strong>{d.number}</strong><small>{d.recipient.name || '—'}{d.subject ? ` · ${d.subject}` : ''}</small></span></span>
                  <span className="td-muted hide-sm">{formatDate(d.date)}</span>
                  <span><Badge tone={st.tone}>{st.label}</Badge></span>
                  <span className="td-num">{money(docTotals(d.items, small).gross)}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="muted pad">Noch keine Belege. Erstellen Sie oben Ihr erstes Angebot oder Ihre erste Rechnung.</p>
        )}
      </section>
    </div>
  );
}
