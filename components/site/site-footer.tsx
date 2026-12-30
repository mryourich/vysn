import Link from 'next/link';
import { Brand } from '../app/brand';
import { CONTACT_EMAIL } from '../../lib/site';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Brand />
          <p>Rechnungen, Buchhaltung und Belege für österreichische Betriebe – mit Export für BMD und RZL.</p>
        </div>
        <div>
          <h4>Produkt</h4>
          <Link href="/#funktionen">Funktionen</Link>
          <Link href="/#steuerberatung">Für die Steuerberatung</Link>
          <Link href="/#betrieb">Zeit, Kassa, Fahrten & Anlagen</Link>
          <Link href="/#app">App für iPhone & Android</Link>
          <Link href="/#rechnungsdesign">Rechnungsdesign</Link>
          <Link href="/#preise">Preise</Link>
          <Link href="/app">Anwendung öffnen</Link>
        </div>
        <div>
          <h4>Unternehmen</h4>
          <Link href="/#kontakt">Kontakt</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          <Link href="/#faq">Häufige Fragen</Link>
        </div>
        <div>
          <h4>Rechtliches</h4>
          <Link href="/impressum">Impressum</Link>
          <Link href="/agb">AGB</Link>
          <Link href="/datenschutz">Datenschutz</Link>
          <Link href="/avv">Auftragsverarbeitung (AVV)</Link>
          <Link href="/widerruf">Vertrag widerrufen</Link>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} VYSNER One</span>
        <span>Für österreichische Betriebe jeder Branche – vom Kleinunternehmer bis zur GmbH</span>
      </div>
    </footer>
  );
}
