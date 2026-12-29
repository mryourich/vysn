'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, EyeOff, Landmark, Upload } from 'lucide-react';
import { formatDate, money, round2 } from '../../../lib/calc';
import { matchTx, parseStatement, suggestedVat } from '../../../lib/bank';
import type { BankTx } from '../../../lib/bank';
import { docEditPath } from '../../../lib/docs';
import { useStore } from '../../../lib/store';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../../lib/types';
import { Badge, Empty, PageHeader, StatCard } from '../../../components/app/ui';

/** Bankabgleich: Kontoauszug einlesen, Eingänge offenen Rechnungen zuordnen, Abbuchungen als Ausgaben erfassen */
export default function BankPage() {
  const { data, activeCompanyId, setDocStatus, saveExpense } = useStore();
  const key = `vysn-bank-${activeCompanyId || 'local'}`;
  const [txs, setTxs] = useState<BankTx[]>([]);
  const [done, setDone] = useState<Record<string, string>>({});
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Record<string, string>>({});
  const input = useRef<HTMLInputElement>(null);

  // Eingelesene Buchungen (Sitzung) und erledigte Buchungen (dauerhaft auf dem Gerät) merken
  useEffect(() => {
    try {
      setTxs(JSON.parse(sessionStorage.getItem(`${key}-tx`) || '[]'));
      setDone(JSON.parse(localStorage.getItem(`${key}-done`) || '{}'));
    } catch { /* leer */ }
  }, [key]);
  const markDone = (id: string, label: string) => {
    const next = { ...done, [id]: label };
    setDone(next);
    localStorage.setItem(`${key}-done`, JSON.stringify(Object.fromEntries(Object.entries(next).slice(-3000))));
  };

  const read = async (file: File) => {
    setError('');
    try {
      const buf = await file.arrayBuffer();
      // Österreichische Banken exportieren oft Windows-1252 – UTF-8 zuerst versuchen
      let text = new TextDecoder('utf-8').decode(buf);
      if (text.includes('\ufffd')) text = new TextDecoder('windows-1252').decode(buf);
      const list = parseStatement(file.name, text).sort((a, b) => b.date.localeCompare(a.date));
      if (!list.length) throw new Error('Keine Buchungen gefunden. Unterstützt: CSV mit Kopfzeile (Datum, Betrag, Verwendungszweck) und CAMT.053 (XML).');
      const merged = [...new Map([...list, ...txs].map((t) => [t.id, t])).values()].sort((a, b) => b.date.localeCompare(a.date));
      setTxs(merged);
      sessionStorage.setItem(`${key}-tx`, JSON.stringify(merged));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const rows = useMemo(() => txs.map((tx) => ({ tx, match: matchTx(tx, data) })), [txs, data]);
  const visible = rows.filter((r) => showDone || !done[r.tx.id]);
  const open = rows.filter((r) => !done[r.tx.id]);
  const invoiceMatches = open.filter((r) => r.match.kind === 'invoice').length;
  const defaultVat = data.company?.smallBusiness ? 0 : data.company?.defaultVat ?? 20;

  const bookInvoice = (tx: BankTx, docId: string, number: string) => {
    setDocStatus(docId, 'paid', tx.date);
    markDone(tx.id, `Rechnung ${number} bezahlt`);
  };
  const bookExpense = (tx: BankTx, income: boolean) => {
    const category = categories[tx.id] || (income ? 'Umsatz ohne Rechnung' : (matchTx(tx, data) as { category?: string }).category || 'Sonstiges');
    const vat = income ? defaultVat : suggestedVat(category, defaultVat);
    const gross = Math.abs(tx.amount);
    const ok = saveExpense({
      id: '', kind: income ? 'income' : 'expense', date: tx.date, supplier: (tx.partner || tx.text).slice(0, 80),
      description: tx.text.slice(0, 200), category, net: round2(gross / (1 + vat / 100)), vat, receiptNo: '',
    });
    if (ok) markDone(tx.id, `${income ? 'Einnahme' : 'Ausgabe'} erfasst (${category})`);
  };

  return (
    <div className="page">
      <PageHeader title="Bankabgleich" description="Kontoauszug einlesen – Zahlungseingänge werden offenen Rechnungen zugeordnet, Abbuchungen als Ausgaben vorgeschlagen."
        actions={<>
          <input ref={input} type="file" accept=".csv,.txt,.xml" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
          <button className="btn btn-primary" onClick={() => input.current?.click()}><Upload size={16} /> Kontoauszug einlesen</button>
        </>} />
      {error ? <div className="notice notice-danger mb"><span>{error}</span></div> : null}

      {txs.length ? (
        <>
          <div className="stats stats-3">
            <StatCard label="Offene Buchungen" value={String(open.length)} sub={`${txs.length} eingelesen`} />
            <StatCard label="Rechnungen erkannt" value={String(invoiceMatches)} tone={invoiceMatches ? 'success' : undefined} sub="per Klick als bezahlt buchen" />
            <StatCard label="Erledigt" value={String(rows.length - open.length)} sub={<button className="link" onClick={() => setShowDone(!showDone)}>{showDone ? 'Erledigte ausblenden' : 'Erledigte anzeigen'}</button>} />
          </div>
          <section className="card">
            <div className="table bank-table">
              <div className="tr th tr-bank"><span>Datum</span><span>Partner / Verwendungszweck</span><span className="td-num">Betrag</span><span>Vorschlag</span></div>
              {visible.map(({ tx, match }) => (
                <div key={tx.id} className={`tr tr-bank ${done[tx.id] ? 'tr-done' : ''}`}>
                  <span>{formatDate(tx.date)}</span>
                  <span className="bank-text"><strong>{tx.partner || '–'}</strong><small>{tx.text}</small></span>
                  <span className={`td-num ${tx.amount > 0 ? 'text-success' : ''}`}>{money(tx.amount)}</span>
                  <span className="bank-action">
                    {done[tx.id] ? <Badge tone="success">{done[tx.id]}</Badge> : match.kind === 'invoice' ? (
                      <>
                        <small>{match.reason}: <Link className="link" href={docEditPath(match.doc)}>{match.doc.number}</Link> · {match.doc.recipient.name}</small>
                        <button className={`btn btn-small ${match.confidence === 'high' ? 'btn-primary' : ''}`} onClick={() => bookInvoice(tx, match.doc.id, match.doc.number)}><Check size={14} /> Als bezahlt buchen</button>
                      </>
                    ) : (
                      <>
                        {match.kind === 'expense' && match.duplicate ? <small className="text-warning">Vermutlich schon als Ausgabe erfasst</small> : null}
                        <select value={categories[tx.id] || (match.kind === 'expense' ? match.category : 'Umsatz ohne Rechnung')} onChange={(e) => setCategories({ ...categories, [tx.id]: e.target.value })}>
                          {(tx.amount > 0 ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => <option key={c}>{c}</option>)}
                        </select>
                        <button className="btn btn-small" onClick={() => bookExpense(tx, tx.amount > 0)}><Check size={14} /> {tx.amount > 0 ? 'Als Einnahme' : 'Als Ausgabe'}</button>
                      </>
                    )}
                    {!done[tx.id] ? <button className="btn btn-quiet btn-small" title="Ignorieren (z. B. Privatentnahme, Steuerzahlung, Umbuchung)" onClick={() => markDone(tx.id, 'ignoriert')}><EyeOff size={14} /></button> : null}
                  </span>
                </div>
              ))}
              {!visible.length ? <p className="muted pad-s">Alles erledigt.</p> : null}
            </div>
          </section>
          <p className="muted small">Die Buchungen bleiben nur auf diesem Gerät und werden nicht gespeichert – übernommen werden nur Zahlungen und Ausgaben, die Sie bestätigen. Bitte Belege zu Ausgaben nachreichen (Foto unter „Ausgaben“).</p>
        </>
      ) : (
        <section className="card">
          <Empty icon={<Landmark size={22} />} title="Noch kein Kontoauszug eingelesen"
            text="Exportieren Sie im Online-Banking (George, ELBA, Bank Austria, BAWAG …) die Umsätze als CSV oder CAMT.053 und lesen Sie die Datei hier ein."
            action={<button className="btn btn-primary" onClick={() => input.current?.click()}><Upload size={16} /> Kontoauszug einlesen</button>} />
        </section>
      )}
    </div>
  );
}
