'use client';

import { useEffect, useState } from 'react';
import { BellRing, Download, Send } from 'lucide-react';
import { currencySymbol, formatDate, money, today } from '../../lib/calc';
import { dunningState, newDeadline, reminderText, reminderTotal } from '../../lib/dunning';
import { mailStatus, sendMail } from '../../lib/mail';
import type { MailStatus } from '../../lib/mail';
import { useStore } from '../../lib/store';
import type { SalesDoc } from '../../lib/types';
import { downloadBlob, renderPdf, safeFileName } from '../pdf/export';
import { ReminderTemplate } from '../pdf/reminder-template';
import { Badge, Field, Modal, NumberInput } from './ui';

/** Zahlungserinnerung und Mahnstufen zu einer offenen Rechnung */
export function DunningCard({ doc }: { doc: SalesDoc }) {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  const state = dunningState(doc, data.settings.dunning, today());
  if (!state) return null;
  const overdue = doc.dueDate < today();
  if (!overdue && !state.sent.length) return null;
  const labelOf = (level: number) => data.settings.dunning.levels[level]?.label || `Stufe ${level + 1}`;
  return (
    <section className="card">
      <div className="card-head">
        <div><h2>Zahlungserinnerung & Mahnung</h2><p>{state.nextLevel ? (state.due ? `${state.nextLevel.label} ist fällig` : `${state.nextLevel.label} ab ${formatDate(state.dueOn)}`) : 'Alle Mahnstufen versendet – ggf. Inkasso oder Gericht'}</p></div>
        {state.nextLevel ? <button type="button" className={`btn ${state.due ? 'btn-primary' : ''}`} onClick={() => setOpen(true)}><BellRing size={16} /> {state.nextLevel.label}</button> : null}
      </div>
      {state.sent.length ? (
        <ul className="reminder-list">
          {state.sent.map((r) => (
            <li key={r.level}><Badge tone={r.level ? 'warning' : 'info'}>{labelOf(r.level)}</Badge><span>{formatDate(r.date)} · Frist {formatDate(r.dueDate)}{r.fee ? ` · Mahnspesen ${money(r.fee)}` : ''}</span></li>
          ))}
        </ul>
      ) : <p className="muted small">Die Rechnung ist seit {formatDate(doc.dueDate)} fällig.</p>}
      {open && state.next !== null ? <ReminderDialog doc={doc} level={state.next} feesSoFar={state.feesSoFar} onClose={() => setOpen(false)} /> : null}
    </section>
  );
}

function ReminderDialog({ doc, level, feesSoFar, onClose }: { doc: SalesDoc; level: number; feesSoFar: number; onClose: () => void }) {
  const { data, saveDoc, design, activeCompanyId } = useStore();
  const company = data.company!;
  const settings = data.settings.dunning;
  const cfg = settings.levels[level];
  const customer = data.customers.find((c) => c.id === doc.customerId);
  const [fee, setFee] = useState(cfg.fee);
  const [deadline, setDeadline] = useState(newDeadline(today(), settings));
  const [text, setText] = useState(reminderText(cfg, doc, company, cfg.fee, newDeadline(today(), settings), feesSoFar));
  const [to, setTo] = useState(customer?.email || '');
  const [status, setStatus] = useState<MailStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { mailStatus().then(setStatus); }, []);
  // Text aktualisieren, wenn Spesen oder Frist geändert werden
  useEffect(() => { setText(reminderText(cfg, doc, company, fee, deadline, feesSoFar)); }, [fee, deadline]); // eslint-disable-line react-hooks/exhaustive-deps

  const fees = feesSoFar + fee;
  const fileName = safeFileName(`${cfg.label} ${doc.number}${doc.recipient.name ? ' ' + doc.recipient.name : ''}.pdf`);
  const pdf = () => renderPdf(<ReminderTemplate company={company} design={design} doc={doc} title={cfg.label} text={text} date={today()} deadline={deadline} fees={fees} />);
  const record = () => saveDoc({ ...doc, reminders: [...(doc.reminders || []), { level, date: today(), fee, dueDate: deadline }] });

  const run = async (mode: 'download' | 'mail') => {
    setBusy(true);
    setError('');
    try {
      const blob = await pdf();
      if (mode === 'download') downloadBlob(blob, fileName);
      else {
        await sendMail({
          to, subject: `${cfg.label} zu Rechnung ${doc.number}`, bcc: data.settings.email.bcc,
          text: `${doc.recipient.contactPerson ? `Guten Tag ${doc.recipient.contactPerson},` : 'Sehr geehrte Damen und Herren,'}\n\n${text}\n\nMit freundlichen Grüßen\n${company.owner || company.name}`,
          fromName: company.name, replyTo: company.email, pdf: blob, fileName, companyId: activeCompanyId,
        });
      }
      record();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`${cfg.label} zu ${doc.number}`} onClose={onClose} wide
      footer={<>
        <button className="btn btn-quiet mr-auto" onClick={onClose}>Abbrechen</button>
        <button className="btn" disabled={busy} onClick={() => run('download')}><Download size={16} /> PDF herunterladen</button>
        {status?.enabled ? <button className="btn btn-primary" disabled={busy || !/\S+@\S+\.\S+/.test(to)} onClick={() => run('mail')}><Send size={16} /> Per E-Mail senden</button> : null}
      </>}>
      <div className="form-grid">
        <Field label="Mahnspesen"><NumberInput value={fee} onChange={setFee} suffix={currencySymbol()} min={0} /></Field>
        <Field label="Neue Zahlungsfrist"><input type="date" value={deadline} onChange={(e) => e.target.value && setDeadline(e.target.value)} /></Field>
        <Field label="Offener Betrag"><input value={money(reminderTotal(doc, company, fees))} readOnly /></Field>
        {status?.enabled ? <Field label="E-Mail an" span={3}><input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="kunde@beispiel.at" /></Field> : null}
        <Field label="Text" span={3}><textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      </div>
      <p className="muted small mt">Mahnspesen dürfen in angemessener Höhe verrechnet werden (Unternehmer: Pauschale 40 € nach § 458 UGB möglich). Nach dem Versand wird die Stufe bei der Rechnung vermerkt.</p>
      {error ? <p className="field-error">{error}</p> : null}
    </Modal>
  );
}
