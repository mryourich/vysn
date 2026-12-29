import type { ReactNode } from 'react';
import { missingOperatorFields } from '../../lib/legal';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/** Rahmen für Rechtsseiten – mit Hinweis, solange Betreiberangaben fehlen */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  const missing = missingOperatorFields();
  return (
    <div className="site">
      <SiteHeader />
      <main className="shell legal">
        <h1>{title}</h1>
        {updated ? <p className="legal-meta">Stand: {updated}</p> : null}
        {missing.length ? <p className="placeholder">Vor der Veröffentlichung ergänzen (Umgebungsvariablen NEXT_PUBLIC_OPERATOR_…): {missing.join(', ')}.</p> : null}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export const orBlank = (v: string, blank: string) => v || `[${blank}]`;
