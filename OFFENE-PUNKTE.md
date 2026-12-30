# Offene Punkte

Liste der Aufgaben, die noch erledigt werden müssen, bevor bzw. nachdem VYSNER One live geht.

## E-Mail-Versand (SMTP) einrichten
- **Status:** offen
- **Warum:** Seit 19.06.2026 ist die Widerrufsbestätigung per E-Mail Pflicht (§ 356a BGB). Ohne SMTP funktionieren Widerruf, Team-Einladungen und der Belegversand nur ohne E-Mail.
- **Was zu tun ist:** Bei Hostinger als Umgebungsvariablen hinterlegen:
  `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE` (bei Port 465 `true`), `MAIL_FROM` (z. B. `VYSNER One <noreply@ihre-domain.de>`).
  Optional: `WITHDRAWAL_TO` (Empfänger öffentlicher Widerrufe, Standard ist die Kontaktadresse), `WITHDRAWAL_BCC`.
- **Prüfen:** Einstellungen → E-Mail-Versand zeigt „Direkter Versand aktiv“.

## Firmendaten in Impressum, Datenschutz und Widerrufsbelehrung
- **Status:** offen – **Pflicht vor dem Verkauf**
- Platzhalter in `app/impressum/page.tsx`, `app/datenschutz/page.tsx` und `app/widerruf/page.tsx` durch echte Angaben ersetzen (Name/Firma, Anschrift, E-Mail, ggf. Telefon, UID, Firmenbuch/Gewerbe, Kammer/Behörde) und Texte rechtlich prüfen lassen.

## Kontakt auf der Website
- **Status:** offen
- Die Website zeigt `hallo@vysnone.com` – dieses Postfach muss bei Hostinger angelegt sein (oder bei Hostinger `NEXT_PUBLIC_CONTACT_EMAIL` setzen).
- Telefonnummer erscheint nur, wenn `NEXT_PUBLIC_CONTACT_PHONE` gesetzt ist (z. B. `+43 660 1234567`).
- Danach neu deployen (NEXT_PUBLIC_*-Werte werden beim Build eingesetzt).

## Assistent (KI-Zusatzbuchung): Einrichtung, Postfach und Datenschutz
- **Status:** offen – bewusst ausgeschaltet, bis die ersten Kunden ihn buchen wollen
- **Angebot:** 25 € / Monat (netto), eigenes Stripe-Abo, in jedem Tarif buchbar (auch Start), monatlich kündbar, 14 Tage Widerruf. Enthält **300 Aufgaben im Monat** (höchstens 40 am Tag) und den E-Mail-Versand – auch im Tarif Start.
- **Kann:** Belege, Kunden (auch automatisch neue), Zahlungseingänge, Ausgaben/Einnahmen und Umwandlungen **sofort speichern** (mit „Rückgängig“); E-Mails an Kunden entwerfen und nach Tippen auf „Senden“ verschicken (mit PDF); Tagesbriefing; Posteingang lesen; Tipps zu den Zahlen (z. B. Steuern sparen zum Jahresende); Gesprächsmodus (freihändig mit Sprachausgabe); Gespräche werden gespeichert (Verlauf).
- **Solange nicht eingerichtet:** Ohne `ANTHROPIC_API_KEY` oder ohne `STRIPE_PRICE_AI_MONTHLY` ist der Assistent unsichtbar und verursacht keine Kosten.
- **Einschalten:**
  1. In Stripe ein Produkt „Assistent“ mit Preis 25 € monatlich anlegen und die Preis-ID bei Hostinger als `STRIPE_PRICE_AI_MONTHLY` hinterlegen.
  2. Auf platform.claude.com ein Konto anlegen, Guthaben aufladen, **monatliches Ausgabenlimit** setzen, API-Schlüssel erstellen und bei Hostinger als `ANTHROPIC_API_KEY` hinterlegen – nie im Code oder im Chat.
  3. Für das Firmenpostfach bei Hostinger `MAILBOX_SECRET` setzen: eine lange Zufallszeichenkette (mind. 32 Zeichen), z. B. aus einem Passwort-Generator. **Nie ändern oder verlieren** – sonst müssen alle Firmen ihr Postfach neu verbinden.
  4. SQL-Updates `supabase/migrations/20261027090000_assistant.sql` und `20261028090000_assistant_chats.sql` im Supabase SQL Editor ausführen, dann neu deployen.
- **Kosten je Firma (gedeckelt):** Claude Sonnet 5.5, Aufwand „low“; etwa 3–5 Cent je Aufgabe, im Schnitt 3–6 € im Monat. Harte Grenze `AI_MONTHLY_COST_CAP` (Standard 11 US-Dollar ≈ 10 €) je Firma und Monat; danach pausiert der Assistent bis zum Monatsersten. Weitere Stellschrauben: `AI_MONTHLY_LIMIT` (300), `AI_DAILY_LIMIT` (40).
- **Datenschutz:** Für Anfragen an den Assistenten werden Kunden-, Artikel-, Beleg- und – bei verbundenem Postfach – E-Mail-Inhalte an Anthropic (Auftragsverarbeiter) übermittelt. Datenschutzerklärung ergänzen und den Auftragsverarbeitungsvertrag (DPA) mit Anthropic abschließen. Postfach-Passwörter werden verschlüsselt gespeichert.
- **Spracherkennung:** läuft im Browser (Chrome, Edge, Safari) bzw. auf dem Handy; in Firefox nur Texteingabe.

## App in Google Play und im App Store veröffentlichen
- **Status:** offen – native App ist gebaut (Ordner `mobile/`, Anleitung `mobile/README.md`)
- **Android:** Google-Play-Entwicklerkonto (25 $ einmalig), `app-release.aab` hochladen, Store-Eintrag und Datensicherheit ausfüllen, geschlossener Test (12 Tester, 14 Tage) bei neuen privaten Konten.
- **iPhone:** Apple-Developer-Programm (99 $/Jahr); bauen und hochladen über EAS (Cloud, kein Mac nötig) oder mit Mac/Xcode.
- **Upload-Schlüssel** `vysner-upload.jks` mit `keystore.properties` sicher aufbewahren – nie ins Repository.
- **Für die Prüfung** ein Demo-Konto anlegen (Apple und Google verlangen Zugangsdaten).
- **Noch nicht in der App:** Buchführung (Einnahmen/Ausgaben), GuV, DATEV, Design und Einstellungen – öffnen sich auf vysnone.com.

## BMD- und RZL-Export mit einer Kanzlei testen
- **Status:** offen – Pflicht, bevor mit „BMD/RZL-kompatibel“ geworben wird
- Die Exportdateien (Einstellungen → Berichte & Steuer → Export für Steuerberater) folgen einem Kontenvorschlag nach dem österreichischen Einheitskontenrahmen. Feldnamen, Steuercodes (BMD: 01 Vorsteuer, 03 Umsatzsteuer; RZL: V/U) und Konten sind Annahmen und in der App je Firma änderbar.
- Mit 1–2 Kanzleien (je eine mit BMD NTCS und RZL) einen Probe-Import machen; anhand der offiziellen Schnittstellenbeschreibung der Anbieter Felder und Codes fix einstellen.
- Kleinunternehmergrenze (55.000 € brutto) und UVA-Regeln (vierteljährlich bis 100.000 € Vorjahresumsatz, Fälligkeit am 15. des zweitfolgenden Monats) sind in `lib/accounting.ts` hinterlegt – bei Gesetzesänderungen dort anpassen.

## Rechtstexte: Betreiberangaben eintragen und prüfen lassen
- **Status:** offen – vor dem ersten Verkauf
- Impressum, Datenschutz, AGB, AVV und Widerruf lesen ihre Angaben aus Umgebungsvariablen `NEXT_PUBLIC_OPERATOR_…` (Liste in `.env.example`). Bei Hostinger eintragen und neu bauen – solange etwas fehlt, zeigen die Seiten einen gelben Hinweis.
- Die Texte sind ein sorgfältiger Entwurf nach österreichischem Recht (ECG, UGB, MedienG, DSGVO/DSG, FAGG), aber **keine Rechtsberatung**: einmal von einer Anwältin/einem Anwalt oder der WKO-Rechtsberatung prüfen lassen.
- Unterauftragsverarbeiter (`lib/legal.ts` → `SUBPROCESSORS`) mit den tatsächlich genutzten Diensten abgleichen (z. B. eigener Mailserver, Region des Supabase-Projekts) und die AV-Verträge bei Supabase, Stripe, Hostinger und Anthropic abschließen.

## Steuerfälle auf Rechnungen
- Reverse Charge Bau (§ 19 Abs. 1a), Leistungen an EU-Unternehmer, innergemeinschaftliche Lieferung, Ausfuhr und nicht steuerbare Leistungen sind wählbar – mit Pflichthinweis, UID-Prüfung, eigenen Erlöskonten, UVA-Kennzahlen (011, 017, 021) und Zusammenfassender Meldung (CSV).
- Die Steuercodes dieser Sonderfälle für BMD/RZL sind bewusst leer – beim Kanzlei-Test die richtigen Codes in „Export → Kontenplan & Steuercodes“ eintragen.
- UID-Prüfung über das EU-System (VIES/Stufe 2) ist noch nicht angebunden.

## Automatisierung (Etappe 2): SQL ausführen und prüfen
- **Status:** offen – **SQL-Datei vor dem Einsatz ausführen**
- In Supabase → SQL Editor den Inhalt von `supabase/migrations/20270101090000_automation.sql` ausführen. Sie legt an: Serienrechnungen (`documents.recurrence`), Mahnungen (`documents.reminders`), Beleg-Fotos (`expenses.receipt_path`) und den privaten Speicher `receipts` (nur die eigene Firma hat Zugriff).
- Ohne die SQL-Datei läuft alles wie bisher; nur Serienrechnungen, Mahnungen und Beleg-Fotos werden dann nicht gespeichert.
- **Zahlen mit Code:** erscheint auf offenen Rechnungen automatisch, sobald unter Unternehmensdaten eine IBAN steht (abschaltbar unter Rechnungsdesign). Einmal mit George, ELBA o. Ä. testen.
- **Mahnwesen:** Stufen, Wartetage, Spesen und Texte unter Einstellungen → Mahnwesen. Verzugszinsen werden nicht automatisch berechnet.
- **Bankabgleich:** CSV (George, ELBA, Bank Austria, BAWAG …) oder CAMT.053. Einmal mit echten Exporten der Hausbanken testen – die Spaltennamen sind je Bank verschieden.
- **Beleg-Foto mit KI:** gehört zur KI-Zusatzbuchung und zählt als eine Aufgabe. Ohne KI-Buchung wird das Foto nur aufbewahrt. Aufbewahrungspflicht in Österreich: 7 Jahre – gespeicherte Belege werden beim Löschen einer Ausgabe nicht mitgelöscht.
- **Rücklage für Steuern/SVS:** grobe Schätzung (ESt-Tarif 2026, Gewinnfreibetrag, SVS ohne Mindestbeitragsgrundlage, KöSt 23 %) – im Text als Schätzung gekennzeichnet; Werte jährlich aktualisieren.

## Betrieb (Etappe 3): Zeiterfassung, Kassabuch, Fahrtenbuch, Anlagen – SQL ausführen
- **Status:** offen – **SQL-Datei vor dem Einsatz ausführen** (nach der Datei aus Etappe 2)
- In Supabase → SQL Editor den Inhalt von `supabase/migrations/20270102090000_records.sql` ausführen. Sie legt die Tabelle `records` an (Projekte, Zeiten, Fahrten, Anlagen, Kassabewegungen – nur die eigene Firma hat Zugriff, Echtzeit-Abgleich), sperrt Kassabuch-Einträge vergangener Tage gegen Ändern/Löschen (nur Storno) und ergänzt die Bezahlart „bar“ bei Ausgaben (`expenses.payment`) und Zahlungen (`documents.paid_method`).
- Ohne die SQL-Datei zeigen die vier neuen Seiten einen Hinweis und speichern nichts; alles andere läuft wie bisher. Die Auswahl „Bar“ erscheint erst danach.
- `supabase/setup.sql` (komplette Neueinrichtung) enthält jetzt auch Etappe 2 und 3.
- **Kilometergeld:** Sätze laut WKO (Stand 1.1.2026): PKW 0,50 €/km, Mitfahrer + 0,15 €, Motorrad/Fahrrad 0,25 €/km, max. 30.000 km (Fahrrad 3.000 km). Bei Änderungen `lib/mileage.ts` ergänzen.
- **AfA:** linear, Halbjahresregel, GWG bis 1.000 €, PKW mind. 8 Jahre und Deckel 40.000 €. Degressive AfA, Investitionsfreibetrag und Gebäude-Sonderregeln macht weiterhin die Steuerberatung. Die AfA fließt in GuV/E-A-Rechnung und Rücklage; im BMD/RZL-Export ist sie noch **nicht** als Buchung enthalten.
- **Kassabuch:** ersetzt keine Registrierkasse (RKSV). Bar bezahlte Rechnungen zählen jetzt zu den Barumsätzen beim Registrierkassen-Hinweis.
- **Neue Seiten sind in allen Tarifen frei** – bei Bedarf in `lib/plans.ts` (FEATURE_PATHS) an einen Tarif binden.

## Startseite (vysnone.com)
- **Status:** neu aufgebaut – nur belegbare Aussagen, keine erfundenen Kundenstimmen, Logos oder Nutzerzahlen.
- **Offen:** echte Kundenstimmen (mit Einverständnis, Name, Betrieb, Ort) und ggf. Logos von Kanzleien/Kunden ergänzen, sobald vorhanden – dafür eignet sich ein Abschnitt zwischen „Branchen“ und „App“.
- Die Aussage „DATEV beendet sein Österreich-Geschäft“ steht in den Häufigen Fragen – vor einer Werbekampagne noch einmal mit einer Quelle belegen.
- Tarif-Hinweis „Empfehlung“ statt „Am häufigsten gewählt“, solange es dazu keine Zahlen gibt.
