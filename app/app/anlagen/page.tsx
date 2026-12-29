'use client';

import { useMemo, useState } from 'react';
import { Download, Info, Package, Plus, Trash2 } from 'lucide-react';
import { INVESTMENT_CATEGORY, expenseGross, formatDate, money, today } from '../../../lib/calc';
import { ASSET_GROUPS, CAR_COST_CAP, CAR_MIN_LIFE, GWG_LIMIT, afaBase, afaInYear, afaLife, afaPlan, bookValueAtYearEnd, defaultLife, groupLabel, guessGroup, isGwg, uncapturedInvestments } from '../../../lib/assets';
import { emptyAsset } from '../../../lib/records';
import { useStore } from '../../../lib/store';
import type { Asset, AssetGroup, Expense } from '../../../lib/types';
import { Badge, Empty, Field, Modal, NumberInput, PageHeader, Segmented, StatCard } from '../../../components/app/ui';
import { RecordsMissing, csvCell, downloadCsv } from '../../../components/app/records-notice';

const COLS = { '--cols': 'minmax(0, 2fr) 110px 110px 120px 110px', '--cols-m': 'minmax(0, 1fr) auto' } as React.CSSProperties;

/** Anlagenverzeichnis mit linearer AfA, Halbjahres-AfA, GWG und Ausscheiden */
export default function AssetsPage() {
  const { data, recordsReady } = useStore();
  const [edit, setEdit] = useState<Asset | null>(null);
  const thisYear = today().slice(0, 4);
  const [year, setYear] = useState(thisYear);
  const small = !!data.company?.smallBusiness;
  const years = useMemo(() => {
    const first = Math.min(Number(thisYear), ...data.assets.map((a) => Number(a.acquired.slice(0, 4)) || Number(thisYear)));
    return Array.from({ length: Number(thisYear) - first + 1 }, (_, i) => String(Number(thisYear) - i));
  }, [data.assets, thisYear]);
  const y = Number(year);
  const assets = [...data.assets].filter((a) => a.acquired.slice(0, 4) <= year).sort((a, b) => b.acquired.localeCompare(a.acquired));
  const afaYear = assets.reduce((s, a) => { const r = afaInYear(a, y); return s + r.afa + r.residual; }, 0);
  const book = assets.reduce((s, a) => s + bookValueAtYearEnd(a, y), 0);
  const active = assets.filter((a) => !a.disposed || a.disposed.slice(0, 4) >= year);
  const open = uncapturedInvestments(data, INVESTMENT_CATEGORY);

  const fromExpense = (e: Expense) => {
    const text = [e.description, e.supplier].filter(Boolean).join(' ');
    const group = guessGroup(text);
    // Ohne Vorsteuerabzug (Kleinunternehmer, PKW) zählt der Bruttobetrag
    const cost = small || group === 'car' ? expenseGross(e) : e.net;
    setEdit({ ...emptyAsset(e.date), name: (e.description || e.supplier).slice(0, 80), group, life: defaultLife(group), cost, expenseId: e.id });
  };

  const exportCsv = () => {
    const rows = [['Bezeichnung', 'Gruppe', 'Anschaffung', 'Anschaffungskosten', 'AfA-Basis', 'Nutzungsdauer', `Buchwert 1.1.${year}`, `Zugang ${year}`, `AfA ${year}`, `Restbuchwert-Abgang ${year}`, `Buchwert 31.12.${year}`, 'Ausgeschieden'].join(';')];
    for (const a of [...assets].reverse()) {
      const r = afaInYear(a, y);
      rows.push([csvCell(a.name), groupLabel(a.group), formatDate(a.acquired), csvCell(a.cost), csvCell(afaBase(a)), isGwg(a) ? 'GWG' : String(afaLife(a)), csvCell(bookValueAtYearEnd(a, y - 1)), csvCell(a.acquired.startsWith(year) ? afaBase(a) : 0), csvCell(r.afa), csvCell(r.residual), csvCell(bookValueAtYearEnd(a, y)), a.disposed ? formatDate(a.disposed) : ''].join(';'));
    }
    downloadCsv(`Anlagenverzeichnis-${year}.csv`, rows.join('\r\n'));
  };

  return (
    <div className="page">
      <PageHeader title="Anlagen & AfA" description="Anlagenverzeichnis mit Abschreibung nach österreichischem Steuerrecht – fließt automatisch in Ihre Auswertung und die Steuer-Rücklage."
        actions={<>
          <button className="btn" disabled={!assets.length} onClick={exportCsv}><Download size={16} /> Anlagenverzeichnis</button>
          <button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEdit(emptyAsset(today()))}><Plus size={16} /> Anlage erfassen</button>
        </>} />
      {!recordsReady ? <RecordsMissing /> : null}

      {open.length ? (
        <section className="card">
          <div className="card-head"><div><h2>Investitionen ohne Anlage</h2><p>Ausgaben der Kategorie „{INVESTMENT_CATEGORY}“ – erst im Anlagenverzeichnis werden sie abgeschrieben.</p></div></div>
          <div className="open-list">
            {open.map((e) => (
              <div key={e.id}>
                <span><strong>{e.description || e.supplier}</strong> <span className="muted">· {formatDate(e.date)} · {money(small ? expenseGross(e) : e.net)}{small ? '' : ' netto'}</span></span>
                <button className="btn btn-small btn-primary" disabled={!recordsReady} onClick={() => fromExpense(e)}><Plus size={14} /> Als Anlage erfassen</button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="stats stats-3">
        <StatCard label={`Abschreibung ${year}`} value={money(afaYear)} sub="mindert den Gewinn" />
        <StatCard label={`Buchwert 31.12.${year}`} value={money(book)} />
        <StatCard label="Anlagen" value={String(active.length)} sub={assets.length > active.length ? `${assets.length - active.length} ausgeschieden` : 'im Bestand'} />
      </div>

      {years.length > 1 ? <div className="toolbar"><Segmented value={year} options={years.slice(0, 5).map((v) => [v, v] as [string, string])} onChange={setYear} /></div> : null}

      <section className="card">
        {assets.length ? (
          <div className="table">
            <div className="tr th tr-g" style={COLS}><span>Anlage</span><span className="td-num">Anschaffung</span><span className="td-num">AfA {year}</span><span className="td-num">Buchwert 31.12.</span><span className="td-num">Status</span></div>
            {assets.map((a) => {
              const r = afaInYear(a, y);
              return (
                <div key={a.id} role="button" tabIndex={0} className={`tr tr-g ${a.disposed && a.disposed.slice(0, 4) < year ? 'tr-done' : ''}`} style={COLS} onClick={() => setEdit(a)} onKeyDown={(ev) => ev.key === 'Enter' && setEdit(a)}>
                  <span className="cell-main"><strong>{a.name}</strong><small>{[groupLabel(a.group), formatDate(a.acquired), isGwg(a) ? 'GWG' : `${afaLife(a)} Jahre`].join(' · ')}</small></span>
                  <span className="td-num hide-m">{money(a.cost)}</span>
                  <span className="td-num">{money(r.afa + r.residual)}{r.residual ? <small className="td-sub">inkl. Restbuchwert</small> : null}</span>
                  <span className="td-num hide-m">{money(bookValueAtYearEnd(a, y))}</span>
                  <span className="td-num hide-m">{a.disposed ? <Badge>ausgeschieden</Badge> : isGwg(a) ? <Badge tone="info">GWG</Badge> : bookValueAtYearEnd(a, y) <= 0 ? <Badge tone="success">abgeschrieben</Badge> : <Badge tone="info">läuft</Badge>}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={<Package size={22} />} title="Noch keine Anlagen" text="Erfassen Sie Anschaffungen über 1.000 €, die länger als ein Jahr genutzt werden (Fahrzeug, Maschinen, Computer, Einrichtung). Die Abschreibung wird automatisch berechnet."
            action={<button className="btn btn-primary" disabled={!recordsReady} onClick={() => setEdit(emptyAsset(today()))}><Plus size={16} /> Anlage erfassen</button>} />
        )}
      </section>
      <div className="notice mt"><Info size={16} /><span>
        Lineare AfA über die Nutzungsdauer; Anschaffung nach dem 30.6. = halbe Jahres-AfA im ersten Jahr. Geringwertige Wirtschaftsgüter bis {money(GWG_LIMIT)} werden sofort abgeschrieben.
        PKW: mindestens {CAR_MIN_LIFE} Jahre, Anschaffungskosten nur bis {money(CAR_COST_CAP)} absetzbar. Investitionsfreibetrag und degressive AfA wählt Ihre Steuerberatung.
      </span></div>

      {edit ? <AssetModal asset={edit} onClose={() => setEdit(null)} /> : null}
    </div>
  );
}

function AssetModal({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { data, saveRecord, deleteRecord } = useStore();
  const [a, setA] = useState(asset);
  const valid = !!a.name.trim() && a.cost > 0 && !!a.acquired && a.life >= 1 && (!a.disposed || a.disposed >= a.acquired);
  const plan = afaPlan(a);
  const linkable = uncapturedInvestments(data, INVESTMENT_CATEGORY).concat(data.expenses.filter((e) => e.id === asset.expenseId));
  const save = () => {
    if (!valid) return;
    saveRecord('asset', { ...a, name: a.name.trim(), life: Math.round(a.life) });
    onClose();
  };
  return (
    <Modal title={asset.id ? 'Anlage bearbeiten' : 'Anlage erfassen'} wide onClose={onClose}
      footer={<>
        {asset.id ? <button className="btn btn-quiet danger mr-auto" onClick={() => { if (confirm('Anlage aus dem Verzeichnis löschen? Zum Verkauf oder zur Entsorgung besser „Ausgeschieden am“ setzen.')) { deleteRecord('asset', asset.id); onClose(); } }}><Trash2 size={16} /> Löschen</button> : null}
        <button className="btn btn-quiet" onClick={onClose}>Abbrechen</button>
        <button className="btn btn-primary" disabled={!valid} onClick={save}>Speichern</button>
      </>}>
      <form className="form-grid" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
        <Field label="Bezeichnung" span={2}><input value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} autoFocus placeholder="z. B. Laptop, Transporter, Hebebühne" /></Field>
        <Field label="Gruppe">
          <select value={a.group} onChange={(e) => { const group = e.target.value as AssetGroup; setA({ ...a, group, life: defaultLife(group) }); }}>
            {ASSET_GROUPS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </Field>
        <Field label="Angeschafft am"><input type="date" value={a.acquired} onChange={(e) => setA({ ...a, acquired: e.target.value })} /></Field>
        <Field label="Anschaffungskosten" hint={data.company?.smallBusiness ? 'brutto (kein Vorsteuerabzug)' : 'netto; bei PKW ohne Vorsteuerabzug brutto'}><NumberInput value={a.cost} onChange={(cost) => setA({ ...a, cost })} suffix="€" min={0} /></Field>
        <Field label="Nutzungsdauer" hint={a.group === 'car' && a.life < CAR_MIN_LIFE ? `PKW: mindestens ${CAR_MIN_LIFE} Jahre` : undefined}><NumberInput value={a.life} onChange={(life) => setA({ ...a, life })} suffix="Jahre" min={1} /></Field>
        <Field label="Ausgeschieden am" hint="Verkauf, Entsorgung, Entnahme"><input type="date" value={a.disposed} min={a.acquired} onChange={(e) => setA({ ...a, disposed: e.target.value })} /></Field>
        <Field label="Zugehörige Ausgabe" span={2}>
          <select value={a.expenseId} onChange={(e) => setA({ ...a, expenseId: e.target.value })}>
            <option value="">– keine (z. B. Altbestand) –</option>
            {linkable.map((e) => <option key={e.id} value={e.id}>{formatDate(e.date)} · {e.description || e.supplier} · {money(e.net)}</option>)}
          </select>
        </Field>
        <Field label="Notiz" span={3}><input value={a.note} onChange={(e) => setA({ ...a, note: e.target.value })} placeholder="optional, z. B. Seriennummer, Inventarnummer" /></Field>
        <button type="submit" hidden />
      </form>
      {a.cost > 0 && a.acquired ? (
        <div className="mt">
          {isGwg(a) ? <p className="muted small">Geringwertiges Wirtschaftsgut (bis {money(GWG_LIMIT)}): im Jahr der Anschaffung voll abgeschrieben.</p> : null}
          {a.group === 'car' && a.cost > CAR_COST_CAP ? <p className="muted small">Angemessenheitsgrenze: abgeschrieben werden nur {money(CAR_COST_CAP)}.</p> : null}
          <table className="plan-table">
            <thead><tr><th>Jahr</th><th>Buchwert 1.1.</th><th>AfA</th><th>Buchwert 31.12.</th></tr></thead>
            <tbody>
              {plan.slice(0, 12).map((r) => {
                const actual = afaInYear(a, r.year);
                const disposedHere = a.disposed && Number(a.disposed.slice(0, 4)) === r.year;
                if (a.disposed && r.year > Number(a.disposed.slice(0, 4))) return null;
                return (
                  <tr key={r.year}>
                    <td>{r.year}{r.half ? ' (½)' : ''}{disposedHere ? ' – Abgang' : ''}</td>
                    <td>{money(r.start)}</td>
                    <td>{money(actual.afa)}{actual.residual ? ` + ${money(actual.residual)} Rest` : ''}</td>
                    <td>{money(disposedHere ? 0 : r.end)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {plan.length > 12 ? <p className="muted small">… insgesamt {plan.length} Jahre.</p> : null}
        </div>
      ) : null}
    </Modal>
  );
}
