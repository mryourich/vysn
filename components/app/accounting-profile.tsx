'use client';

import { Info } from 'lucide-react';
import { INDUSTRIES, LEGAL_FORMS, QUARTERLY_VAT_LIMIT_AT, accountingView, isCorporation, suggestAccounting } from '../../lib/accounting';
import { money, periodFor, profitLoss } from '../../lib/calc';
import { useStore } from '../../lib/store';
import { isAdminRole } from '../../lib/team';
import type { AccountingSettings, Industry, LegalForm } from '../../lib/types';
import { Field, Segmented } from './ui';

/**
 * Rechtsform und Gewinnermittlung. Ein Wechsel (z. B. Einzelunternehmen → GmbH) ändert nur, was
 * VYSNER One anzeigt und wie es auswertet – alle Kunden, Belege und Buchungen bleiben erhalten.
 */
export function AccountingProfile() {
  const { data, saveSettings, role } = useStore();
  const s = data.settings.accounting;
  const company = data.company!;
  const view = accountingView(company, s);
  const admin = isAdminRole(role);
  const lastYear = new Date().getFullYear() - 1;
  const lastYearRevenue = profitLoss(data, periodFor(lastYear, 'year'), 'accrual').revenue;
  const set = (patch: Partial<AccountingSettings>) => saveSettings({ ...data.settings, accounting: { ...s, ...patch } });
  const changeForm = (legalForm: LegalForm) => saveSettings({ ...data.settings, accounting: suggestAccounting(s, legalForm, company.smallBusiness, lastYearRevenue) });
  const corporation = isCorporation(s.legalForm);
  // Branche schlägt das Lager-Modul vor – jederzeit unter „Module“ änderbar
  const changeIndustry = (industry: Industry) => saveSettings({
    ...data.settings,
    accounting: { ...s, industry },
    modules: { ...data.settings.modules, inventory: INDUSTRIES.find((x) => x.id === industry)!.inventory || data.settings.modules.inventory },
  });

  return (
    <section className="card">
      <div className="card-head"><div><h2>Betrieb & Buchhaltung</h2><p>Danach richten sich Startseite, Auswertungen, Umsatzsteuer und der Export für Ihre Steuerberatung. Beim Wechsel bleiben alle Daten erhalten.</p></div></div>
      <fieldset className="form-grid plain-fieldset" disabled={!admin}>
        <Field label="Branche" span={2} hint="Für passende Vorschläge – VYSNER One funktioniert für jede Branche.">
          <select value={s.industry} onChange={(e) => changeIndustry(e.target.value as Industry)}>
            {INDUSTRIES.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
          </select>
        </Field>
        <Field label="Rechtsform" span={2}>
          <select value={s.legalForm} onChange={(e) => changeForm(e.target.value as LegalForm)}>
            {LEGAL_FORMS.map((f) => <option key={f.id} value={f.id}>{f.label} – {f.hint}</option>)}
          </select>
        </Field>
        <Field label="Gewinnermittlung" span={2} hint={corporation ? 'Kapitalgesellschaften bilanzieren immer.' : 'Einnahmen-Ausgaben-Rechnung bis 700.000 € Jahresumsatz möglich.'}>
          <Segmented value={s.method} onChange={(method) => set({ method, vatBasis: method === 'bilanz' ? 'soll' : s.vatBasis })}
            options={corporation ? [['bilanz', 'Doppelte Buchhaltung (Bilanz)']] : [['ea', 'Einnahmen-Ausgaben-Rechnung'], ['bilanz', 'Doppelte Buchhaltung (Bilanz)']]} />
        </Field>
        {company.smallBusiness ? (
          <div className="status-row" style={{ gridColumn: 'span 4' }}><Info size={18} /><span><strong>Kleinunternehmer:</strong> keine laufende Umsatzsteuervoranmeldung. VYSNER One zeigt stattdessen, wie nah Sie an der Umsatzgrenze sind. Ändern unter „Steuern“.</span></div>
        ) : <>
          <Field label="Umsatzsteuervoranmeldung" span={2} hint={`Vierteljährlich bei bis zu ${money(QUARTERLY_VAT_LIMIT_AT)} Vorjahresumsatz (${lastYear}: ${money(lastYearRevenue)}).`}>
            <Segmented value={s.vatPeriod === 'none' ? 'quarter' : s.vatPeriod} onChange={(vatPeriod) => set({ vatPeriod })} options={[['month', 'Monatlich'], ['quarter', 'Vierteljährlich']]} />
          </Field>
          <Field label="Versteuerung" span={2} hint="Ist = nach Zahlungseingang, Soll = nach Rechnungsdatum">
            <Segmented value={s.vatBasis} onChange={(vatBasis) => set({ vatBasis })} options={[['ist', 'Ist-Versteuerung'], ['soll', 'Soll-Versteuerung']]} />
          </Field>
        </>}
      </fieldset>
      <p className="muted small mt">Aktuell: {view.legalFormLabel}{company.smallBusiness ? ', Kleinunternehmer' : ''} · {view.resultTitle} · {view.uva ? `UVA ${view.vatPeriod === 'month' ? 'monatlich' : 'vierteljährlich'}` : 'keine laufende UVA'}. Stimmen Sie die Einstellungen im Zweifel mit Ihrer Steuerberatung ab.</p>
    </section>
  );
}

/** Zuschaltbare Module */
export function ModuleSettingsCard() {
  const { data, saveSettings, role } = useStore();
  const m = data.settings.modules;
  return (
    <section className="card">
      <div className="card-head"><div><h2>Module</h2><p>Blenden Sie Bereiche ein, die Ihr Betrieb braucht.</p></div></div>
      <fieldset className="plain-fieldset" disabled={!isAdminRole(role)}>
        <label className="check">
          <input type="checkbox" checked={m.inventory} onChange={(e) => saveSettings({ ...data.settings, modules: { ...m, inventory: e.target.checked } })} />
          <span><strong>Lager</strong><br />Bestände, Mindestbestände, Lagerplätze, QR-Etiketten und Scanner. Rechnungen buchen Material automatisch ab. Ausgeschaltet bleibt der Artikel- und Leistungsstamm für Angebote und Rechnungen erhalten.</span>
        </label>
      </fieldset>
    </section>
  );
}
