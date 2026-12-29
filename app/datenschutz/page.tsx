import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, orBlank } from '../../components/site/legal-page';
import { OPERATOR, SUBPROCESSORS } from '../../lib/legal';
import '../site.css';

export const metadata: Metadata = { title: 'Datenschutzerklärung – VYSNER One' };

export default function PrivacyPage() {
  const o = OPERATOR;
  return (
    <LegalPage title="Datenschutzerklärung" updated="Jänner 2027">
      <p>Wir nehmen den Schutz Ihrer Daten ernst und verarbeiten sie ausschließlich auf Grundlage der Datenschutz-Grundverordnung (DSGVO) und des österreichischen Datenschutzgesetzes (DSG). Hier erfahren Sie, welche Daten wir wofür verarbeiten.</p>

      <h2>1. Verantwortlicher</h2>
      <p>{orBlank(o.name, 'Firmenwortlaut')}, {orBlank(o.street, 'Straße')}, {orBlank(o.zipCity, 'PLZ Ort')}, {o.country}<br />E-Mail: <a className="link" href={`mailto:${o.email}`}>{o.email}</a></p>

      <h2>2. Zwei Rollen: Ihre Kontodaten und die Geschäftsdaten Ihrer Firma</h2>
      <ul>
        <li><strong>Ihr Konto, Tarif und Zahlungen</strong> – hier sind wir Verantwortlicher im Sinne der DSGVO.</li>
        <li><strong>Daten, die Sie in VYSNER One erfassen</strong> (Kunden, Angebote, Rechnungen, Belege, Ausgaben, Baustellen) – hier verarbeiten wir die Daten nur in Ihrem Auftrag. Verantwortlich ist Ihre Firma; es gilt unser <Link className="link" href="/avv">Auftragsverarbeitungsvertrag</Link>.</li>
      </ul>

      <h2>3. Welche Daten wir verarbeiten und warum</h2>
      <h3>Website-Besuch</h3>
      <p>Der Hosting-Anbieter verarbeitet technisch notwendige Verbindungsdaten (IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser), um die Website auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage: berechtigtes Interesse (Art. 6 Abs. 1 lit. f DSGVO). Die Protokolle werden nach spätestens 30 Tagen gelöscht.</p>
      <h3>Konto und Nutzung der Anwendung</h3>
      <p>E-Mail-Adresse, Passwort (nur verschlüsselt), Firmenzugehörigkeit und Rolle im Team – zur Bereitstellung des Vertrags (Art. 6 Abs. 1 lit. b DSGVO).</p>
      <h3>Tarif und Zahlung</h3>
      <p>Name, Rechnungsanschrift, gewählter Tarif und Zahlungsstatus. Kartendaten erhalten wir nicht – diese verarbeitet ausschließlich Stripe. Rechtsgrundlage: Vertrag (lit. b) und gesetzliche Aufbewahrungspflichten (lit. c, § 132 BAO).</p>
      <h3>E-Mail-Versand aus der Anwendung</h3>
      <p>Wenn Sie Belege per E-Mail versenden, übermitteln wir Empfängeradresse, Text und Anhang an den gewählten Mailserver (unseren oder Ihren eigenen).</p>
      <h3>KI-Assistent und Belegerkennung</h3>
      <p>Nur wenn Sie diese Funktionen nutzen, senden wir Ihre Anfrage und die dafür nötigen Daten (z. B. Kundenname, Positionen, ein Belegfoto) an Anthropic. Anthropic verwendet die Daten nicht zum Training und löscht sie nach kurzer Frist. Rechtsgrundlage: Vertrag (lit. b); für Daten Ihrer Kunden der Auftragsverarbeitungsvertrag.</p>
      <h3>Kontaktaufnahme</h3>
      <p>Wenn Sie uns schreiben, verarbeiten wir Ihre Angaben zur Beantwortung (lit. b bzw. f).</p>

      <h2>4. Cookies und lokaler Speicher</h2>
      <p>Wir verwenden keine Werbe- oder Analyse-Cookies. Die Anwendung speichert technisch notwendige Einträge im Browser (Anmeldung, Offline-Zwischenspeicher, Menüzustand). Diese sind für den Betrieb erforderlich und benötigen keine Einwilligung (§ 165 Abs. 3 TKG 2021).</p>

      <h2>5. Empfänger und Auftragsverarbeiter</h2>
      <table className="legal-table">
        <thead><tr><th>Anbieter</th><th>Zweck</th><th>Ort</th><th>Garantie bei Übermittlung</th></tr></thead>
        <tbody>{SUBPROCESSORS.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.purpose}</td><td>{s.location}</td><td>{s.transfer || '–'}</td></tr>)}</tbody>
      </table>
      <p>Mit allen Anbietern bestehen Verträge nach Art. 28 DSGVO. Bei Übermittlungen in die USA stützen wir uns auf das EU-US Data Privacy Framework bzw. Standardvertragsklauseln der EU-Kommission.</p>

      <h2>6. Speicherdauer</h2>
      <p>Kontodaten speichern wir, solange Ihr Konto besteht. Rechnungen und Buchhaltungsunterlagen zu Ihrem Tarif bewahren wir 7 Jahre auf (§ 132 BAO). Geschäftsdaten Ihrer Firma löschen wir nach Vertragsende gemäß dem Auftragsverarbeitungsvertrag – vorher können Sie alles exportieren.</p>

      <h2>7. Datensicherheit</h2>
      <p>Übertragung ausschließlich verschlüsselt (TLS), Zugriff nur für berechtigte Mitglieder Ihrer Firma (Zugriffsschutz auf Datenbankebene), regelmäßige Sicherungen, Speicherung in Rechenzentren in der EU.</p>

      <h2>8. Ihre Rechte</h2>
      <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Eine Einwilligung können Sie jederzeit widerrufen. Schreiben Sie uns an {o.email}.</p>
      <p>Sie können sich außerdem bei der Aufsichtsbehörde beschweren: Österreichische Datenschutzbehörde, Barichgasse 40–42, 1030 Wien, <a className="link" href="https://www.dsb.gv.at" target="_blank" rel="noreferrer">www.dsb.gv.at</a>.</p>
    </LegalPage>
  );
}
