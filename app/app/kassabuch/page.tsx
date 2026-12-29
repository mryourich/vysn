'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, Coins, Download, Plus, Undo2, Trash2, Info } from 'lucide-react';
import { MONTHS_LONG, formatDate, money, round2, today } from '../../../lib/calc';
import { CASH_KINDS, cashBalance, cashCsv, cashKindLabel, cashLines, cashLocked, firstNegative } from '../../../lib/cashbook';
import type { CashLine } from '../../../lib/cashbook';
import { docEditPath } from '../../../lib/docs';
import { emptyCash } from '../../../lib/records';
import { useStore } from '../../../lib/store';
import type { CashEntry, CashKind } from '../../../lib/types';
import { Badge, Empty, Field, Modal, NumberInput, PageHeader, StatCard } from '../../../components/app/ui';
import { RecordsMissing, downloadCsv } from '../../../components/app/records-notice';

const COLS = { '--cols': '96px minmax(0, 2fr) 120px 120px 120px', '--cols-m': 'minmax(0, 1fr) auto auto' } as React.CSSProperties;

/** Kassabuch: Barbewegungen mit laufendem Kassastand, Kassasturz und Storno statt Löschen */
export default function CashBookPage() {
  const { data, saveRecord, deleteRecord, recordsReady } = useStore();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [entry, setEntry] = useState<CashEntry | null>(null);
  const [count, setCount] = useState(false);
  const lines = useMemo(() => cashLines(data), [data]);
  const day = today();
  const balance = cashBalance(lines, day);
  const negative = firstNegative(lines);
  const months = useMemo(() => {
    const set = new Set([day.slice(0, 7), ...lines.map((l) => l.date.slice(0, 7))]);
    return [...set].sort().reverse();
  }, [lines, day]);
  const shown = month ? lines.filter((l) => l.date.startsWith(month)) : lines;
  const inMonth = shown.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);
  const outMonth = shown.filter((l) => l.amount < 0).reduce((s, l) => s - l.amount, 0);
  const opening = month ? cashBalance(lines.filter((l) => l.date < `${month}-01`)) : 0;
  const hasOpening = (data.cash || []).some((c) => c.kind === 'opening');
  const label = (m: string) => `${MONTHS_LONG[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

  const storno = (l: CashLine) => {
    if (!l.entry || !confirm(`„${l.text}“ (${money(l.amount)}) stornieren? Der Eintrag bleibt sichtbar, eine Gegenbuchung gleicht ihn aus.`)) return;
    saveRecord('cash', { ...emptyCash(day), kind: 'storno', amount: -l.entry.amount, text: `Storno: ${l.text}`, stornoOf: l.entry.id });
  };

  return (
    <div className="page">
      <PageHeader title="Kassabuch" description="Alle Barbewegungen mit laufendem Kassastand – bar bezahlte Ausgaben, Einnahmen und Rechnungen kommen automatisch dazu."
        actions={<>
          <button className="btn" disabled={!lines.length} onClick={() => downloadCsv(`Kassabuch-${month || 'gesamt'}.csv`, cashCsv(shown))}><Download size={16} /> CSV</button>
          <button className="btn" disabled={!recordsReady} onClick={() => setCount(true)}><Calculator size={16} /> Kassasturz</button>
          <button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEntry({ ...emptyCash(day), kind: hasOpening ? 'deposit' : 'opening' })}><Plus size={16} /> Bewegung erfassen</button>
        </>} />
      {!recordsReady ? <RecordsMissing /> : null}
      {negative ? (
        <div className="notice notice-danger mb"><Info size={16} /><span>Am {formatDate(negative.date)} wurde der Kassastand negativ ({money(negative.balance)}). Eine Kassa kann nicht unter null fallen – vermutlich fehlt ein Eintrag (Anfangsbestand, Abhebung von der Bank oder eine Einnahme).</span></div>
      ) : null}

      <div className="stats stats-3">
        <StatCard label="Kassastand heute" value={money(balance)} tone={balance < 0 ? 'danger' : undefined} sub={hasOpening ? 'laut Kassabuch' : 'ohne Anfangsbestand'} />
        <StatCard label={month ? `Einnahmen ${label(month)}` : 'Einnahmen gesamt'} value={money(inMonth)} tone={inMonth ? 'success' : undefined} />
        <StatCard label={month ? `Ausgaben ${label(month)}` : 'Ausgaben gesamt'} value={money(outMonth)} />
      </div>

      <div className="toolbar">
        <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Monat">
          {months.map((m) => <option key={m} value={m}>{label(m)}</option>)}
          <option value="">Alle Monate</option>
        </select>
      </div>

      <section className="card">
        {lines.length ? (
          <div className="table">
            <div className="tr th tr-g" style={COLS}><span>Datum</span><span>Text</span><span className="td-num">Einnahme</span><span className="td-num">Ausgabe</span><span className="td-num">Kassastand</span></div>
            {month ? <div className="tr tr-g tr-group" style={COLS}><span className="hide-m">{formatDate(`${month}-01`)}</span><span>Übertrag</span><span className="hide-m" /><span className="hide-m" /><span className="show-m" /><span className="td-num">{money(opening)}</span></div> : null}
            {shown.map((l) => (
              <div key={l.key} className={`tr tr-g ${l.cancelled ? 'tr-cancelled' : ''} ${l.balance < -0.004 ? 'tr-neg' : ''}`} style={COLS}>
                <span className="hide-m">{formatDate(l.date)}</span>
                <span className="cell-main">
                  <strong>{l.text}</strong>
                  <small>
                    {[formatDate(l.date), l.source === 'invoice' ? 'Rechnung bar bezahlt' : l.source === 'expense' ? 'Beleg' : cashKindLabel(l.entry!.kind), l.receipt].filter(Boolean).join(' · ')}
                    {' '}
                    {l.source === 'invoice' ? <Link className="link" href={docEditPath({ kind: 'invoice', id: l.refId })}>öffnen</Link> : null}
                    {l.source === 'expense' ? <Link className="link" href="/app/ausgaben">in Ausgaben</Link> : null}
                    {l.source === 'cash' && l.entry && !l.cancelled ? (
                      cashLocked(l.entry, day)
                        ? <button className="link" onClick={() => storno(l)}><Undo2 size={12} /> stornieren</button>
                        : <button className="link" onClick={() => { if (confirm('Eintrag löschen? (nur am selben Tag möglich)')) deleteRecord('cash', l.entry!.id); }}><Trash2 size={12} /> löschen</button>
                    ) : null}
                  </small>
                </span>
                <span className="td-num text-success hide-m">{l.amount > 0 ? money(l.amount) : ''}</span>
                <span className="td-num hide-m">{l.amount < 0 ? money(-l.amount) : ''}</span>
                <span className={`td-num show-m ${l.amount > 0 ? 'text-success' : ''}`}>{l.amount > 0 ? '+' : ''}{money(l.amount)}</span>
                <span className="td-num">{money(l.balance)}</span>
              </div>
            ))}
            {!shown.length ? <p className="muted pad-s">Keine Barbewegungen in diesem Monat.</p> : null}
          </div>
        ) : (
          <Empty icon={<Coins size={22} />} title="Kassabuch ist leer" text="Erfassen Sie zuerst den Anfangsbestand Ihrer Kassa. Bar bezahlte Ausgaben und Einnahmen (Bezahlart „Bar“) und bar kassierte Rechnungen erscheinen danach automatisch."
            action={<button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEntry({ ...emptyCash(day), kind: 'opening', text: 'Anfangsbestand' })}><Plus size={16} /> Anfangsbestand erfassen</button>} />
        )}
      </section>
      <p className="muted small">
        Einträge vergangener Tage sind festgeschrieben und lassen sich nur stornieren (§ 131 BAO). Machen Sie regelmäßig einen Kassasturz – Differenzen werden als eigener Eintrag festgehalten.
        Bareinnahmen über 7.500 € im Jahr (bei über 15.000 € Umsatz) erfordern eine Registrierkasse – das Kassabuch ersetzt sie nicht.
      </p>

      {entry ? <CashModal entry={entry} hasOpening={hasOpening} onClose={() => setEntry(null)} /> : null}
      {count ? <CountModal balance={balance} onClose={() => setCount(false)} /> : null}
    </div>
  );
}

function CashModal({ entry, hasOpening, onClose }: { entry: CashEntry; hasOpening: boolean; onClose: () => void }) {
  const { saveRecord } = useStore();
  const [kind, setKind] = useState<CashKind>(entry.kind);
  const [date, setDate] = useState(entry.date);
  const [amount, setAmount] = useState(Math.abs(entry.amount));
  const [text, setText] = useState(entry.text);
  const sign = CASH_KINDS.find((k) => k.value === kind)?.sign ?? 1;
  const valid = amount > 0 && !!date && date <= today();
  const save = () => {
    if (!valid) return;
    saveRecord('cash', { ...entry, kind, date, amount: round2(sign * amount), text: text.trim() || CASH_KINDS.find((k) => k.value === kind)?.label || '' });
    onClose();
  };
  return (
    <Modal title="Kassabewegung erfassen" onClose={onClose}
      footer={<><button className="btn btn-quiet" onClick={onClose}>Abbrechen</button><button className="btn btn-primary" disabled={!valid} onClick={save}>Speichern</button></>}>
      <form className="form-grid" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
        <Field label="Art" span={2}>
          <select value={kind} onChange={(e) => setKind(e.target.value as CashKind)}>
            {CASH_KINDS.filter((k) => k.value !== 'opening' || !hasOpening || entry.kind === 'opening').map((k) => <option key={k.value} value={k.value}>{k.label} ({k.sign > 0 ? 'in die Kassa' : 'aus der Kassa'})</option>)}
          </select>
        </Field>
        <Field label="Datum"><input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Betrag"><NumberInput value={amount} onChange={setAmount} suffix="€" min={0} /></Field>
        <Field label="Text" span={2}><input value={text} onChange={(e) => setText(e.target.value)} placeholder="optional, z. B. Wechselgeld" /></Field>
        <button type="submit" hidden />
      </form>
      <p className="muted small">Bar bezahlte Ausgaben und Einnahmen erfassen Sie unter „Ausgaben“ bzw. „Einnahmen“ mit Bezahlart „Bar“ – sie erscheinen hier automatisch.</p>
    </Modal>
  );
}

function CountModal({ balance, onClose }: { balance: number; onClose: () => void }) {
  const { saveRecord } = useStore();
  const [counted, setCounted] = useState(balance);
  const diff = round2(counted - balance);
  const save = () => {
    saveRecord('cash', {
      ...emptyCash(today()), kind: 'difference', amount: diff,
      text: diff ? `Kassasturz: gezählt ${money(counted)}, Differenz ${money(diff)}` : `Kassasturz: ${money(counted)} – stimmt`,
    });
    onClose();
  };
  return (
    <Modal title="Kassasturz" onClose={onClose}
      footer={<><button className="btn btn-quiet" onClick={onClose}>Abbrechen</button><button className="btn btn-primary" onClick={save}>Kassasturz festhalten</button></>}>
      <p className="muted">Zählen Sie das Bargeld in der Kassa und tragen Sie den Betrag ein.</p>
      <div className="form-grid">
        <Field label="Laut Kassabuch"><input value={money(balance)} readOnly /></Field>
        <Field label="Gezählt"><NumberInput value={counted} onChange={setCounted} suffix="€" min={0} /></Field>
        <Field label="Differenz"><input value={money(diff)} readOnly /></Field>
      </div>
      {diff ? <div className={`notice ${diff < 0 ? 'notice-warn' : ''} mt`}><span>Die Differenz wird als eigener Eintrag gebucht ({diff < 0 ? 'Fehlbetrag' : 'Überschuss'}). Klären Sie größere Abweichungen mit Ihrer Steuerberatung.</span></div> : <Badge tone="success">Kassa stimmt</Badge>}
    </Modal>
  );
}
