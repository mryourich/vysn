import { CONTACT_EMAIL, CONTACT_PHONE } from './site';

/**
 * Angaben zum Betreiber von VYSNER One – für Impressum, Datenschutz, AGB und AVV.
 * Bei Hostinger als Umgebungsvariablen setzen (NEXT_PUBLIC_…); fehlt eine Pflichtangabe,
 * zeigen die Rechtsseiten einen gut sichtbaren Hinweis.
 */
const env = (key: string) => (process.env[key] || '').trim();

export const OPERATOR = {
  /** Firmenwortlaut bzw. Vor- und Nachname, z. B. „Max Muster e.U.“ oder „Muster GmbH“ */
  name: env('NEXT_PUBLIC_OPERATOR_NAME'),
  /** Rechtsform als Text, z. B. „Einzelunternehmen“, „GmbH“ */
  legalForm: env('NEXT_PUBLIC_OPERATOR_LEGAL_FORM'),
  street: env('NEXT_PUBLIC_OPERATOR_STREET'),
  zipCity: env('NEXT_PUBLIC_OPERATOR_ZIP_CITY'),
  country: env('NEXT_PUBLIC_OPERATOR_COUNTRY') || 'Österreich',
  /** Geschäftsführung bzw. Inhaber */
  representative: env('NEXT_PUBLIC_OPERATOR_REPRESENTATIVE'),
  email: CONTACT_EMAIL,
  phone: CONTACT_PHONE,
  /** UID-Nummer (ATU…), leer bei Kleinunternehmern ohne UID */
  vatId: env('NEXT_PUBLIC_OPERATOR_VAT_ID'),
  /** Firmenbuchnummer und -gericht (nur wenn eingetragen) */
  registerNumber: env('NEXT_PUBLIC_OPERATOR_FN'),
  registerCourt: env('NEXT_PUBLIC_OPERATOR_FB_COURT'),
  /** Gewerbe laut GISA, z. B. „Dienstleistungen in der automatischen Datenverarbeitung und Informationstechnik“ */
  trade: env('NEXT_PUBLIC_OPERATOR_TRADE') || 'Dienstleistungen in der automatischen Datenverarbeitung und Informationstechnik',
  /** Gewerbebehörde, z. B. „Magistrat der Stadt Linz“ oder „BH Linz-Land“ */
  authority: env('NEXT_PUBLIC_OPERATOR_AUTHORITY'),
  /** Kammer/Fachgruppe, z. B. „Wirtschaftskammer Oberösterreich, Fachgruppe UBIT“ */
  chamber: env('NEXT_PUBLIC_OPERATOR_CHAMBER'),
};

/** Fehlende Pflichtangaben – solange etwas fehlt, zeigen die Rechtsseiten einen Hinweis */
export const missingOperatorFields = () =>
  ([['name', 'Firmenwortlaut'], ['street', 'Straße'], ['zipCity', 'PLZ und Ort'], ['representative', 'Inhaber/Geschäftsführung'], ['authority', 'Gewerbebehörde']] as const)
    .filter(([k]) => !OPERATOR[k]).map(([, label]) => label);

export const operatorAddress = () => [OPERATOR.name || '[Firmenwortlaut]', OPERATOR.street || '[Straße]', OPERATOR.zipCity || '[PLZ Ort]', OPERATOR.country].join(', ');

/** Versionen der Vertragstexte – bei inhaltlicher Änderung erhöhen; die Zustimmung wird je Firma gespeichert */
export const TERMS_VERSION = '2027-01';
export const DPA_VERSION = '2027-01';

/** Unterauftragsverarbeiter – erscheinen in Datenschutzerklärung und AVV */
export const SUBPROCESSORS: { name: string; purpose: string; location: string; transfer?: string }[] = [
  { name: 'Hostinger International Ltd.', purpose: 'Hosting der Website und Anwendung', location: 'EU' },
  { name: 'Supabase Inc.', purpose: 'Datenbank, Anmeldung und Dateispeicher', location: 'Rechenzentrum in der EU (Frankfurt)', transfer: 'Standardvertragsklauseln (Supportzugriffe aus den USA)' },
  { name: 'Stripe Payments Europe Ltd.', purpose: 'Zahlungsabwicklung der Tarife', location: 'Irland/EU', transfer: 'EU-US Data Privacy Framework, Standardvertragsklauseln' },
  { name: 'Anthropic PBC', purpose: 'KI-Assistent und Belegerkennung (nur bei Nutzung dieser Funktionen)', location: 'USA', transfer: 'Standardvertragsklauseln; keine Verwendung der Daten zum Training' },
];
