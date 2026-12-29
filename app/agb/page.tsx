import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, orBlank } from '../../components/site/legal-page';
import { OPERATOR, TERMS_VERSION } from '../../lib/legal';
import '../site.css';

export const metadata: Metadata = { title: 'Allgemeine Geschäftsbedingungen – VYSNER One' };

export default function TermsPage() {
  const o = OPERATOR;
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen" updated={`Fassung ${TERMS_VERSION}`}>
      <h2>1. Geltungsbereich</h2>
      <p>Diese Bedingungen gelten für die Nutzung der Software VYSNER One (Website, Web-Anwendung und Apps), angeboten von {orBlank(o.name, 'Firmenwortlaut')}, {orBlank(o.street, 'Straße')}, {orBlank(o.zipCity, 'PLZ Ort')} („wir“). VYSNER One richtet sich an Unternehmerinnen und Unternehmer. Abweichende Bedingungen gelten nur, wenn wir ihnen schriftlich zustimmen.</p>

      <h2>2. Leistung</h2>
      <p>VYSNER One ist eine Online-Software für Angebote, Rechnungen, Kunden, Artikel, Ausgaben, Auswertungen und den Datenaustausch mit der Steuerberatung. Der Funktionsumfang richtet sich nach dem gewählten Tarif, wie er auf der <Link className="link" href="/#preise">Preisseite</Link> beschrieben ist. Wir entwickeln die Software laufend weiter; wesentliche Funktionen eines bezahlten Tarifs entfallen nicht ohne Ankündigung.</p>

      <h2>3. Keine Steuer- oder Rechtsberatung</h2>
      <p>VYSNER One unterstützt bei Buchhaltung, Umsatzsteuer und Export, ersetzt aber keine Steuerberatung. Vorschläge (z. B. Kontenzuordnung, Steuerfall, UVA-Vorschau, Hinweise des Assistenten) sind Hilfen. Für die Richtigkeit von Rechnungen, Erklärungen und Meldungen bleiben Sie verantwortlich. Stimmen Sie steuerliche Einstellungen mit Ihrer Steuerberatung ab.</p>

      <h2>4. Konto und Team</h2>
      <p>Für die Nutzung ist ein Konto nötig. Zugangsdaten sind geheim zu halten. Sie können Mitarbeitende und Ihre Steuerberatung einladen; für deren Nutzung sind Sie verantwortlich. Sie stellen sicher, dass Sie die erfassten Daten (z. B. Kundendaten) rechtmäßig verarbeiten dürfen.</p>

      <h2>5. Preise und Zahlung</h2>
      <p>Der Tarif Start ist kostenlos. Bezahlte Tarife und Erweiterungen werden monatlich oder jährlich im Voraus über Stripe verrechnet. Alle Preise verstehen sich zuzüglich der gesetzlichen Umsatzsteuer, sofern nicht anders angegeben. Preisänderungen kündigen wir mindestens 6 Wochen vor dem nächsten Verrechnungszeitraum an; Sie können dann zum Änderungszeitpunkt kündigen.</p>

      <h2>6. Laufzeit und Kündigung</h2>
      <p>Bezahlte Tarife laufen für den gewählten Zeitraum und verlängern sich jeweils um denselben Zeitraum, wenn sie nicht bis zum Ende der Laufzeit gekündigt werden. Kündigen können Sie jederzeit in der Anwendung unter „Abonnement“ oder per E-Mail. Danach nutzt Ihre Firma den kostenlosen Tarif. Ein freiwilliges 14-tägiges Rücktrittsrecht beschreibt die Seite <Link className="link" href="/widerruf">Vertrag widerrufen</Link>.</p>

      <h2>7. Verfügbarkeit</h2>
      <p>Wir bemühen uns um eine Verfügbarkeit von 99 % im Jahresmittel. Ausgenommen sind angekündigte Wartungen und Störungen, die wir nicht zu vertreten haben (z. B. Ausfälle von Netzbetreibern). Entwürfe können offline gespeichert und später abgeglichen werden.</p>

      <h2>8. Ihre Daten</h2>
      <p>Die erfassten Daten gehören Ihnen. Sie können sie jederzeit exportieren (Datensicherung, Export für die Steuerberatung, PDF). Für personenbezogene Daten gilt unser <Link className="link" href="/avv">Auftragsverarbeitungsvertrag</Link>. Nach Vertragsende löschen wir die Daten Ihrer Firma frühestens 30 Tage nach Ihrer Löschanforderung bzw. nach Kündigung des Kontos. Gesetzliche Aufbewahrungspflichten (z. B. 7 Jahre nach § 132 BAO) erfüllen Sie selbst – bitte exportieren Sie Ihre Unterlagen vorher.</p>

      <h2>9. KI-Funktionen</h2>
      <p>Der Assistent und die Belegerkennung nutzen KI. Ergebnisse können fehlerhaft sein; prüfen Sie Entwürfe, Beträge und E-Mails vor dem Versand. Die Nutzung ist durch ein monatliches Kostenlimit begrenzt.</p>

      <h2>10. Haftung</h2>
      <p>Wir haften unbeschränkt für Vorsatz und grobe Fahrlässigkeit sowie für Personenschäden. Bei leichter Fahrlässigkeit haften wir nur für die Verletzung wesentlicher Vertragspflichten und begrenzt auf den vorhersehbaren, typischen Schaden, höchstens auf die in den letzten 12 Monaten bezahlten Entgelte. Für entgangenen Gewinn, Zinsen und Folgeschäden aus steuerlichen Entscheidungen haften wir bei leichter Fahrlässigkeit nicht.</p>

      <h2>11. Änderungen dieser Bedingungen</h2>
      <p>Änderungen teilen wir mindestens 6 Wochen vorher per E-Mail oder in der Anwendung mit. Widersprechen Sie nicht bis zum Inkrafttreten, gelten sie als angenommen – darauf weisen wir in der Mitteilung hin. Bei Widerspruch können beide Seiten zum Änderungszeitpunkt kündigen.</p>

      <h2>12. Schlussbestimmungen</h2>
      <p>Es gilt österreichisches Recht unter Ausschluss des UN-Kaufrechts und der Verweisungsnormen. Gerichtsstand ist das für {orBlank(o.zipCity, 'unseren Sitz')} sachlich zuständige Gericht. Sollte eine Bestimmung unwirksam sein, bleiben die übrigen wirksam.</p>
    </LegalPage>
  );
}
