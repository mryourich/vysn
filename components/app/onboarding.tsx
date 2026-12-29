'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { INDUSTRIES, LEGAL_FORMS, defaultAccounting, suggestAccounting } from '../../lib/accounting';
import { emptyCompany } from '../../lib/defaults';
import type { Industry, LegalForm } from '../../lib/types';
import { useStore } from '../../lib/store';
import { CompanyForm } from './company-form';
import type { CompanySection } from './company-form';
import { Brand } from './brand';
import { Field } from './ui';
import { DPA_VERSION, TERMS_VERSION } from '../../lib/legal';

const STEPS: { title: string; text: string; sections: CompanySection[] }[] = [
  { title: 'Ihr Unternehmen', text: 'Diese Angaben erscheinen im Briefkopf Ihrer Angebote und Rechnungen.', sections: ['basics', 'contact'] },
  { title: 'Steuern & Bank', text: 'Steuer- und Bankangaben für ordnungsgemäße Rechnungen.', sections: ['tax', 'bank'] },
  { title: 'Logo & Nummern', text: 'Ihr Logo und wie Belege nummeriert werden. Alles später änderbar.', sections: ['logo', 'numbers'] },
];

export function Onboarding() {
  const { saveCompany, loadDemo, auth, creatingCompany, cancelNewCompany, companies } = useStore();
  const canCancel = creatingCompany && companies.length > 0;
  const [company, setCompany] = useState(emptyCompany);
  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState<Industry>('sonstige');
  const [legalForm, setLegalForm] = useState<LegalForm>('eu');
  const current = STEPS[step];
  const canContinue = step > 0 || company.name.trim().length > 1;

  return (
    <div className="onboarding">
      <aside className="onboarding-side">
        <Brand />
        <div>
          <h1>{canCancel ? 'Weitere Firma anlegen.' : 'Willkommen bei VYSNER One.'}</h1>
          <p>{canCancel ? 'Jede Firma hat eigene Kunden, Nummernkreise, Material, Zahlen und ein eigenes Rechnungsdesign. Sie wechseln jederzeit oben rechts bzw. am Handy im Profil.' : 'In drei kurzen Schritten richten Sie Ihr Unternehmen ein. Danach erstellen Sie direkt Ihr erstes Angebot oder Ihre erste Rechnung.'}</p>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className={i === step ? 'active' : i < step ? 'done' : ''}>
                <span>{i < step ? <Check size={14} /> : i + 1}</span>{s.title}
              </li>
            ))}
          </ol>
        </div>
        <div className="onboarding-foot">
          {auth.mode === 'local' ? <button className="demo-link" onClick={loadDemo}><Sparkles size={15} /> Stattdessen mit Beispieldaten ausprobieren</button> : null}
          {auth.mode === 'supabase' ? <button className="demo-link" onClick={() => auth.signOut()}>Abmelden ({auth.email})</button> : null}
        </div>
      </aside>
      <main className="onboarding-main">
        <div className="onboarding-card">
          <span className="eyebrow-small">Schritt {step + 1} von {STEPS.length}</span>
          <h2>{current.title}</h2>
          <p className="muted">{current.text}</p>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!canContinue) return;
            if (step < STEPS.length - 1) setStep(step + 1);
            else saveCompany({ ...company, name: company.name.trim() }, {
              // Rechtsform und Branche bestimmen Auswertungen, UVA und Module – später unter Einstellungen änderbar
              accounting: { ...suggestAccounting(defaultAccounting(), legalForm, company.smallBusiness), industry },
              modules: { inventory: INDUSTRIES.find((i) => i.id === industry)!.inventory },
              legal: { termsVersion: TERMS_VERSION, dpaVersion: DPA_VERSION, acceptedAt: new Date().toISOString() },
            });
          }}>
            {step === 0 ? (
              <div className="form-grid mb">
                <Field label="Branche" span={2}>
                  <select value={industry} onChange={(e) => setIndustry(e.target.value as Industry)}>
                    {INDUSTRIES.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
                  </select>
                </Field>
                <Field label="Rechtsform" span={2}>
                  <select value={legalForm} onChange={(e) => setLegalForm(e.target.value as LegalForm)}>
                    {LEGAL_FORMS.map((f) => <option key={f.id} value={f.id}>{f.label} – {f.hint}</option>)}
                  </select>
                </Field>
              </div>
            ) : null}
            <CompanyForm value={company} onChange={setCompany} sections={current.sections} />
            {step === STEPS.length - 1 ? <p className="login-legal">Mit „Einrichtung abschließen“ schließen Sie für Ihre Firma den <a href="/avv" target="_blank">Auftragsverarbeitungsvertrag</a> ab und akzeptieren die <a href="/agb" target="_blank">AGB</a>.</p> : null}
            <div className="onboarding-actions">
              {step > 0 ? <button type="button" className="btn btn-quiet" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Zurück</button>
                : canCancel ? <button type="button" className="btn btn-quiet" onClick={() => cancelNewCompany()}><X size={16} /> Abbrechen</button> : <span />}
              <button type="submit" className="btn btn-primary" disabled={!canContinue}>
                {step < STEPS.length - 1 ? <>Weiter <ArrowRight size={16} /></> : <>Einrichtung abschließen <Check size={16} /></>}
              </button>
            </div>
          </form>
          {auth.mode === 'local' ? <button className="demo-link mobile-only" onClick={loadDemo}><Sparkles size={15} /> Mit Beispieldaten ausprobieren</button> : null}
        </div>
      </main>
    </div>
  );
}
