'use client';

import { useMemo, useState } from 'react';
import { Car, Check, Download, Info, Plus, Trash2 } from 'lucide-react';
import { MONTHS_LONG, formatDate, money, today, uid } from '../../../lib/calc';
import { MILEAGE_YEAR_LIMIT, VEHICLES, mileageFor, rateFor, ratesOn, tripAmount, vehicleLabel, yearKm } from '../../../lib/mileage';
import { emptyTrip } from '../../../lib/records';
import { useStore } from '../../../lib/store';
import type { Trip, Vehicle } from '../../../lib/types';
import { Badge, Empty, Field, Modal, NumberInput, PageHeader, Segmented, StatCard } from '../../../components/app/ui';
import { RecordsMissing, csvCell, downloadCsv } from '../../../components/app/records-notice';

const COLS = { '--cols': '96px minmax(0, 2fr) 90px 110px 120px', '--cols-m': 'minmax(0, 1fr) auto' } as React.CSSProperties;
const fmtKm = (km: number) => `${km.toLocaleString('de-AT', { maximumFractionDigits: 1 })} km`;

/** Fahrtenbuch mit amtlichem Kilometergeld – monatlich als Ausgabe buchen */
export default function TripsPage() {
  const { data, saveRecord, saveExpense, recordsReady } = useStore();
  const [edit, setEdit] = useState<Trip | null>(null);
  const [year, setYear] = useState(today().slice(0, 4));
  const [flash, setFlash] = useState('');
  const years = useMemo(() => [...new Set([today().slice(0, 4), ...data.trips.map((t) => t.date.slice(0, 4))])].sort().reverse(), [data.trips]);
  const trips = data.trips.filter((t) => t.date.startsWith(year)).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const km = yearKm(data.trips, year);
  const total = mileageFor(trips);
  const open = trips.filter((t) => !t.expenseId || !data.expenses.some((e) => e.id === t.expenseId));
  const openAmount = mileageFor(open, yearKm(data.trips.filter((t) => !open.includes(t)), year)).amount;
  const months = [...new Set(trips.map((t) => t.date.slice(0, 7)))].sort().reverse();
  const booked = (t: Trip) => !!t.expenseId && data.expenses.some((e) => e.id === t.expenseId);
  const label = (m: string) => `${MONTHS_LONG[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  const last = () => { try { return JSON.parse(localStorage.getItem('vysn-trip-last') || '{}') as Partial<Trip>; } catch { return {}; } };

  const newTrip = () => {
    const l = last();
    setEdit({ ...emptyTrip(today()), from: l.from || data.company?.city || '', vehicle: l.vehicle || 'car' });
  };

  /** Offene Fahrten eines Monats als eine Ausgabe „Kilometergeld“ buchen */
  const book = (month: string) => {
    const list = open.filter((t) => t.date.startsWith(month));
    if (!list.length) return;
    const before = yearKm(data.trips.filter((t) => booked(t)), month.slice(0, 4));
    const result = mileageFor(list, before);
    const [y, m] = month.split('-').map(Number);
    const monthEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const id = uid();
    const ok = saveExpense({
      id, kind: 'expense', date: monthEnd < today() ? monthEnd : today(), supplier: 'Kilometergeld',
      description: `Kilometergeld ${label(month)}: ${list.length} ${list.length === 1 ? 'Fahrt' : 'Fahrten'}, ${fmtKm(result.km)}${result.cappedKm ? ` (davon ${fmtKm(result.cappedKm)} über der Jahresgrenze)` : ''}`,
      category: 'Reisekosten', net: result.amount, vat: 0, receiptNo: `KM-${month}`,
    });
    if (!ok) return;
    for (const t of list) saveRecord('trip', { ...t, expenseId: id });
    setFlash(`Kilometergeld ${label(month)} über ${money(result.amount)} als Ausgabe gebucht.`);
  };

  const exportCsv = () => {
    const rows = [['Datum', 'Abfahrt', 'Ziel', 'Zweck', 'Kunde', 'Fahrzeug', 'Mitfahrer', 'km', 'Satz je km', 'Kilometergeld'].join(';')];
    for (const t of [...trips].reverse()) {
      rows.push([formatDate(t.date), csvCell(t.from), csvCell(t.to), csvCell(t.purpose), csvCell(data.customers.find((c) => c.id === t.customerId)?.name || ''), vehicleLabel(t.vehicle), String(t.passengers || 0), String(t.km).replace('.', ','), csvCell(rateFor(t)), csvCell(tripAmount(t))].join(';'));
    }
    downloadCsv(`Fahrtenbuch-${year}.csv`, rows.join('\r\n'));
  };

  return (
    <div className="page">
      <PageHeader title="Fahrtenbuch" description="Betriebliche Fahrten mit dem privaten Fahrzeug aufzeichnen – das amtliche Kilometergeld wird berechnet und monatlich als Ausgabe gebucht."
        actions={<>
          <button className="btn" disabled={!trips.length} onClick={exportCsv}><Download size={16} /> CSV</button>
          <button className="btn btn-primary" disabled={!recordsReady} onClick={newTrip}><Plus size={16} /> Fahrt erfassen</button>
        </>} />
      {!recordsReady ? <RecordsMissing /> : null}
      {flash ? <div className="notice mb"><Check size={16} /><span>{flash}</span></div> : null}

      <div className="stats stats-3">
        <StatCard label={`Gefahren ${year}`} value={fmtKm(km.motor + km.bike)} sub={km.motor > MILEAGE_YEAR_LIMIT ? `über ${fmtKm(MILEAGE_YEAR_LIMIT)} – Rest ohne Kilometergeld` : `Grenze ${fmtKm(MILEAGE_YEAR_LIMIT)} im Jahr`} tone={km.motor > MILEAGE_YEAR_LIMIT ? 'warning' : undefined} />
        <StatCard label={`Kilometergeld ${year}`} value={money(total.amount)} />
        <StatCard label="Noch nicht gebucht" value={money(openAmount)} tone={openAmount ? 'warning' : undefined} sub={`${open.length} Fahrten`} />
      </div>

      <div className="toolbar">
        {years.length > 1 ? <Segmented value={year} options={years.slice(0, 4).map((y) => [y, y] as [string, string])} onChange={setYear} /> : null}
      </div>

      <section className="card">
        {trips.length ? (
          <div className="table">
            <div className="tr th tr-g" style={COLS}><span>Datum</span><span>Strecke und Zweck</span><span className="td-num">km</span><span className="td-num">Betrag</span><span /></div>
            {months.map((m) => {
              const list = trips.filter((t) => t.date.startsWith(m));
              const openList = list.filter((t) => !booked(t));
              const sum = mileageFor(list);
              return (
                <div key={m} className="table">
                  <div className="tr tr-g tr-group" style={COLS}>
                    <span className="span-d2">{label(m)} · {list.length} {list.length === 1 ? 'Fahrt' : 'Fahrten'}</span>
                    <span className="td-num hide-m">{fmtKm(sum.km)}</span>
                    <span className="td-num hide-m">{money(sum.amount)}</span>
                    <span className="row-actions">
                      {openList.length
                        ? <button className="btn btn-small btn-primary" onClick={() => book(m)}><Check size={14} /> Buchen</button>
                        : <Badge tone="success">gebucht</Badge>}
                    </span>
                  </div>
                  {list.map((t) => (
                    <div key={t.id} role="button" tabIndex={0} className="tr tr-g" style={COLS} onClick={() => setEdit(t)} onKeyDown={(e) => e.key === 'Enter' && setEdit(t)}>
                      <span className="hide-m">{formatDate(t.date)}</span>
                      <span className="cell-main"><strong>{t.from || '–'} → {t.to || '–'}</strong><small>{[formatDate(t.date), t.purpose, t.vehicle !== 'car' ? vehicleLabel(t.vehicle) : '', t.passengers ? `${t.passengers} Mitfahrer` : ''].filter(Boolean).join(' · ')}</small></span>
                      <span className="td-num hide-m">{fmtKm(t.km)}</span>
                      <span className="td-num">{money(tripAmount(t))}</span>
                      <span className="row-actions hide-m">{booked(t) ? <Badge tone="success">gebucht</Badge> : null}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={<Car size={22} />} title={`Keine Fahrten ${year}`} text="Erfassen Sie Datum, Start, Ziel, Zweck und Kilometer jeder betrieblichen Fahrt. Das Kilometergeld wird automatisch berechnet."
            action={<button className="btn btn-primary" disabled={!recordsReady} onClick={newTrip}><Plus size={16} /> Fahrt erfassen</button>} />
        )}
      </section>
      <div className="notice mt"><Info size={16} /><span>
        Amtliches Kilometergeld: PKW {money(ratesOn(today()).car)} je km, je Mitfahrer + {money(ratesOn(today()).passenger)}, Motorrad und Fahrrad {money(ratesOn(today()).motorbike)} je km – höchstens 30.000 km (Fahrrad 3.000 km) im Jahr.
        Kilometergeld steht zu, wenn das Fahrzeug überwiegend privat genutzt wird (betrieblich höchstens 50 %); sonst gehört es ins Betriebsvermögen und die tatsächlichen Kosten zählen.
        Fahrten zwischen Wohnung und Betrieb sind keine Geschäftsfahrten.
      </span></div>

      {edit ? <TripModal trip={edit} locked={booked(edit)} onClose={() => setEdit(null)} /> : null}
    </div>
  );
}

function TripModal({ trip, locked, onClose }: { trip: Trip; locked: boolean; onClose: () => void }) {
  const { data, saveRecord, deleteRecord } = useStore();
  const [t, setT] = useState(trip);
  const [returnTrip, setReturnTrip] = useState(false);
  const km = returnTrip ? t.km * 2 : t.km;
  const valid = km > 0 && !!t.date && !!t.to.trim() && !!t.purpose.trim();
  const save = () => {
    if (!valid || locked) return;
    saveRecord('trip', { ...t, km, to: returnTrip ? `${t.to.trim()} und zurück` : t.to.trim(), from: t.from.trim(), purpose: t.purpose.trim() });
    try { localStorage.setItem('vysn-trip-last', JSON.stringify({ from: t.from.trim(), vehicle: t.vehicle })); } catch { /* optional */ }
    onClose();
  };
  return (
    <Modal title={trip.id ? (locked ? 'Fahrt (gebucht)' : 'Fahrt bearbeiten') : 'Fahrt erfassen'} onClose={onClose}
      footer={<>
        {trip.id && !locked ? <button className="btn btn-quiet danger mr-auto" onClick={() => { if (confirm('Fahrt löschen?')) { deleteRecord('trip', trip.id); onClose(); } }}><Trash2 size={16} /> Löschen</button> : null}
        <button className="btn btn-quiet" onClick={onClose}>{locked ? 'Schließen' : 'Abbrechen'}</button>
        {!locked ? <button className="btn btn-primary" disabled={!valid} onClick={save}>Speichern</button> : null}
      </>}>
      {locked ? (
        <>
          <div className="notice mb"><Info size={16} /><span>Das Kilometergeld dieser Fahrt ist bereits gebucht. Zum Ändern zuerst die Ausgabe „Kilometergeld“ unter Ausgaben löschen.</span></div>
          <p><strong>{t.from} → {t.to}</strong><br />{formatDate(t.date)} · {t.purpose} · {fmtKm(t.km)} · {vehicleLabel(t.vehicle)}{t.passengers ? ` · ${t.passengers} Mitfahrer` : ''}</p>
        </>
      ) : (
      <form className="form-grid" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
          <Field label="Datum"><input type="date" value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} /></Field>
          <Field label="Abfahrt" span={2}><input value={t.from} onChange={(e) => setT({ ...t, from: e.target.value })} placeholder="z. B. Linz, Betrieb" /></Field>
          <Field label="Ziel" span={2}><input value={t.to} onChange={(e) => setT({ ...t, to: e.target.value })} autoFocus placeholder="z. B. Wels, Kunde Huber" /></Field>
          <Field label="Kilometer" hint={returnTrip ? `gesamt ${fmtKm(km)}` : undefined}><NumberInput value={t.km} onChange={(v) => setT({ ...t, km: v })} suffix="km" min={0} /></Field>
          <Field label="Zweck" span={2}><input value={t.purpose} onChange={(e) => setT({ ...t, purpose: e.target.value })} placeholder="z. B. Montage, Kundentermin, Materialeinkauf" /></Field>
          <Field label="Kunde">
            <select value={t.customerId} onChange={(e) => setT({ ...t, customerId: e.target.value })}>
              <option value="">–</option>
              {[...data.customers].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Fahrzeug" span={2}><Segmented value={t.vehicle} options={VEHICLES.map((v) => [v.value, v.label] as [Vehicle, string])} onChange={(vehicle) => setT({ ...t, vehicle, passengers: vehicle === 'car' ? t.passengers : 0 })} /></Field>
          {t.vehicle === 'car' ? <Field label="Mitfahrer (beruflich)"><NumberInput value={t.passengers} onChange={(v) => setT({ ...t, passengers: Math.max(0, Math.round(v)) })} min={0} /></Field> : null}
          {!trip.id ? <label className="check span-3"><input type="checkbox" checked={returnTrip} onChange={(e) => setReturnTrip(e.target.checked)} /> <span>Hin- und Rückfahrt (Kilometer verdoppeln)</span></label> : null}
        <button type="submit" hidden />
      </form>
      )}
      <p className="muted small">Kilometergeld: <strong>{money(tripAmount({ ...t, km }))}</strong> ({money(rateFor(t))} je km)</p>
    </Modal>
  );
}
