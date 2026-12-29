import type { Metadata } from 'next';
import { LegalPage, orBlank } from '../../components/site/legal-page';
import { DPA_VERSION, OPERATOR, SUBPROCESSORS } from '../../lib/legal';
import '../site.css';

export const metadata: Metadata = { title: 'Auftragsverarbeitungsvertrag – VYSNER One' };

export default function DpaPage() {
  const o = OPERATOR;
  return (
    <LegalPage title="Auftragsverarbeitungsvertrag (AVV)" updated={`Fassung ${DPA_VERSION}`}>
      <p>Vertrag nach Art. 28 DSGVO zwischen der Firma, die VYSNER One nutzt („Verantwortlicher“), und {orBlank(o.name, 'Firmenwortlaut')}, {orBlank(o.street, 'Straße')}, {orBlank(o.zipCity, 'PLZ Ort')} („Auftragsverarbeiter“). Der Vertrag wird mit der Einrichtung der Firma in VYSNER One abgeschlossen; Zeitpunkt und Fassung werden gespeichert.</p>

      <h2>1. Gegenstand und Dauer</h2>
      <p>Der Auftragsverarbeiter stellt die Software VYSNER One bereit und verarbeitet dabei personenbezogene Daten im Auftrag des Verantwortlichen. Die Dauer entspricht der Laufzeit der Nutzung.</p>

      <h2>2. Art, Zweck und Betroffene</h2>
      <ul>
        <li><strong>Zweck:</strong> Speicherung und Verarbeitung von Geschäftsdaten (Angebote, Rechnungen, Kunden, Ausgaben, Baustellen), Versand von Belegen, Erstellung von Auswertungen und Exporten, auf Wunsch KI-gestützte Funktionen.</li>
        <li><strong>Datenarten:</strong> Namen, Anschriften, Kontaktdaten, UID-Nummern, Bankverbindungen, Vertrags- und Rechnungsdaten, Belegbilder, Notizen und Fotos zu Baustellen.</li>
        <li><strong>Betroffene:</strong> Kunden, Lieferanten, Ansprechpartner und Mitarbeitende des Verantwortlichen.</li>
      </ul>

      <h2>3. Weisungen</h2>
      <p>Der Auftragsverarbeiter verarbeitet die Daten nur auf dokumentierte Weisung des Verantwortlichen – diese ergeben sich aus der Nutzung der Software und diesem Vertrag. Hält er eine Weisung für rechtswidrig, informiert er den Verantwortlichen unverzüglich.</p>

      <h2>4. Vertraulichkeit</h2>
      <p>Alle Personen, die Zugriff auf die Daten haben, sind zur Vertraulichkeit verpflichtet (§ 6 DSG). Zugriffe auf Kundendaten erfolgen nur, soweit sie für Betrieb, Support auf Anfrage oder Fehlerbehebung nötig sind.</p>

      <h2>5. Technische und organisatorische Maßnahmen (Art. 32 DSGVO)</h2>
      <ul>
        <li>Verschlüsselte Übertragung (TLS) und verschlüsselte Speicherung beim Rechenzentrumsbetreiber</li>
        <li>Mandantentrennung: Zugriff nur für Mitglieder der jeweiligen Firma, auf Datenbankebene erzwungen (Row Level Security)</li>
        <li>Rollen im Team (Inhaber, Admin, Mitarbeiter), Protokollierung von Anmeldungen</li>
        <li>Tägliche Sicherungen, Speicherung in Rechenzentren in der EU</li>
        <li>Passwörter nur als Hash; Geheimnisse ausschließlich serverseitig</li>
        <li>Regelmäßige Aktualisierung der Software und Abhängigkeiten</li>
      </ul>

      <h2>6. Unterauftragsverarbeiter</h2>
      <p>Der Verantwortliche stimmt dem Einsatz folgender Unterauftragsverarbeiter zu. Über neue oder geänderte Unterauftragsverarbeiter informiert der Auftragsverarbeiter mindestens 4 Wochen vorher; der Verantwortliche kann aus wichtigem datenschutzrechtlichem Grund widersprechen und den Vertrag kündigen.</p>
      <table className="legal-table">
        <thead><tr><th>Anbieter</th><th>Leistung</th><th>Ort</th><th>Garantie bei Übermittlung</th></tr></thead>
        <tbody>{SUBPROCESSORS.map((s) => <tr key={s.name}><td>{s.name}</td><td>{s.purpose}</td><td>{s.location}</td><td>{s.transfer || '–'}</td></tr>)}</tbody>
      </table>

      <h2>7. Unterstützung des Verantwortlichen</h2>
      <p>Der Auftragsverarbeiter unterstützt bei Anfragen Betroffener (Auskunft, Berichtigung, Löschung, Datenübertragbarkeit – die meisten davon kann der Verantwortliche direkt in der Software erledigen), bei Datenschutz-Folgenabschätzungen und bei Meldungen an die Datenschutzbehörde.</p>

      <h2>8. Datenschutzverletzungen</h2>
      <p>Verletzungen des Schutzes personenbezogener Daten meldet der Auftragsverarbeiter unverzüglich, spätestens innerhalb von 48 Stunden nach Kenntnis, mit den Angaben nach Art. 33 Abs. 3 DSGVO.</p>

      <h2>9. Löschung und Rückgabe</h2>
      <p>Der Verantwortliche kann seine Daten jederzeit exportieren. Nach Vertragsende werden die Daten gelöscht, spätestens 30 Tage nach Löschanforderung bzw. Kündigung des Kontos; Sicherungskopien werden im regulären Zyklus innerhalb von weiteren 30 Tagen überschrieben. Gesetzliche Aufbewahrungspflichten des Verantwortlichen bleiben dessen Aufgabe.</p>

      <h2>10. Kontrollen</h2>
      <p>Der Auftragsverarbeiter stellt die zum Nachweis nötigen Informationen bereit und ermöglicht Überprüfungen nach Voranmeldung von mindestens 14 Tagen, in der Regel durch Vorlage von Dokumentation und Bestätigungen der Unterauftragsverarbeiter.</p>

      <h2>11. Schlussbestimmungen</h2>
      <p>Es gilt österreichisches Recht. Bei Widersprüchen geht dieser Vertrag den Allgemeinen Geschäftsbedingungen in Datenschutzfragen vor.</p>
    </LegalPage>
  );
}
