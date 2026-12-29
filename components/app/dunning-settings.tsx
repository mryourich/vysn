'use client';

import { currencySymbol } from '../../lib/calc';
import { defaultSettings } from '../../lib/defaults';
import { useStore } from '../../lib/store';
import { isAdminRole } from '../../lib/team';
import type { DunningLevel } from '../../lib/types';
import { Field, NumberInput } from './ui';

/** Mahnstufen: Abstände, Mahnspesen und Texte */
export function DunningSettingsCard() {
  const { data, saveSettings, role } = useStore();
  const d = data.settings.dunning;
  const save = (patch: Partial<typeof d>) => saveSettings({ ...data.settings, dunning: { ...d, ...patch } });
  const setLevel = (i: number, patch: Partial<DunningLevel>) => save({ levels: d.levels.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  return (
    <section className="card">
      <div className="card-head">
        <div><h2>Mahnwesen</h2><p>Wann welche Stufe fällig wird – die Startseite und jede offene Rechnung zeigen sie an.</p></div>
        <button type="button" className="btn btn-quiet" onClick={() => save(defaultSettings().dunning)} disabled={!isAdminRole(role)}>Standard</button>
      </div>
      <fieldset className="plain-fieldset" disabled={!isAdminRole(role)}>
        <div className="form-grid">
          <Field label="Neue Zahlungsfrist im Schreiben" hint="Tage ab Versand"><NumberInput value={d.graceDays} onChange={(v) => save({ graceDays: Math.max(1, Math.round(v)) })} suffix="Tage" min={1} /></Field>
        </div>
        {d.levels.map((l, i) => (
          <div key={i} className="dunning-level">
            <div className="form-grid">
              <Field label={`Stufe ${i + 1}`}><input value={l.label} onChange={(e) => setLevel(i, { label: e.target.value })} /></Field>
              <Field label={i ? 'Tage nach Ablauf der vorigen Frist' : 'Tage nach Fälligkeit'}><NumberInput value={l.days} onChange={(v) => setLevel(i, { days: Math.max(0, Math.round(v)) })} suffix="Tage" min={0} /></Field>
              <Field label="Mahnspesen"><NumberInput value={l.fee} onChange={(v) => setLevel(i, { fee: Math.max(0, v) })} suffix={currencySymbol()} min={0} /></Field>
              <Field label="Text" span={3} hint="Platzhalter: {nummer} {datum} {faellig} {betrag} {mahnspesen} {gesamt} {neue_frist} {kunde}">
                <textarea rows={3} value={l.text} onChange={(e) => setLevel(i, { text: e.target.value })} />
              </Field>
            </div>
          </div>
        ))}
      </fieldset>
    </section>
  );
}
