export type PlanId = 'start' | 'solo' | 'business' | 'team';
/** Kostenpflichtige Tarife (über Stripe buchbar). */
export type PaidPlan = Exclude<PlanId, 'start'>;

export type Company = {
  /** Tarif – in Supabase serverseitig verwaltet, lokal frei wählbar (Testmodus) */
  plan: PlanId;
  name: string;
  owner: string;
  street: string;
  zip: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  taxNumber: string;
  vatId: string;
  registerCourt: string;
  registerNumber: string;
  bankName: string;
  iban: string;
  bic: string;
  logo: string;
  logoRatio: number;
  smallBusiness: boolean;
  defaultVat: number;
  paymentTermDays: number;
  offerValidityDays: number;
  invoicePrefix: string;
  offerPrefix: string;
  /** Abo-Status (nur lesend, wird vom Server/Stripe gepflegt) */
  billing?: Billing;
};

export type Billing = {
  status: 'none' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | string;
  trialEndsAt: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
  hasCustomer: boolean;
  trialUsed: boolean;
  /** Zahlungsrhythmus des laufenden Abos */
  interval: 'monthly' | 'yearly' | '';
  /** Vorgemerkter Wechsel zum Laufzeitende ('start' = gekündigt) */
  pendingPlan: PlanId | '';
  pendingInterval: 'monthly' | 'yearly' | '';
  pendingAt: string;
  /** Tarif kommt von dieser Firma (weitere Firma eines Business-/Team-Inhabers) */
  parentId: string;
  /** Assistent als Zusatzbuchung (eigenes Abo) */
  ai: AiAddon;
};

export type AiAddon = {
  status: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
  hasCustomer: boolean;
};

export type Customer = {
  id: string;
  number: string;
  name: string;
  contactPerson: string;
  street: string;
  zip: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  vatId: string;
  notes: string;
  createdAt: string;
};

export type StockMovement = {
  id: string;
  date: string;
  quantity: number;
  note: string;
};

export type Material = {
  id: string;
  number: string;
  name: string;
  description: string;
  category: string;
  unit: string;
  purchasePrice: number;
  salePrice: number;
  vat: number;
  stock: number;
  minStock: number;
  /** Lagerplatz (Regal/Fach), leer = ohne festen Platz */
  locationId: string;
  movements: StockMovement[];
};

/** Lagerplatz, z. B. Regal A – Fach 3. Erhält ein QR-Etikett zum Scannen. */
export type StorageLocation = {
  id: string;
  code: string;
  name: string;
  note: string;
};

export type LineItem = {
  id: string;
  materialId?: string;
  description: string;
  details: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  vat: number;
  discount: number;
  /** Angebot: optionale Position bzw. Alternative – nicht in der Angebotssumme enthalten */
  variant?: 'optional' | 'alternative';
  /** Vom Kunden gewählt: wird beim Umwandeln (Auftragsbestätigung/Rechnung) als normale Position übernommen */
  chosen?: boolean;
  /** Alternative zu einer anderen Position (Nummer z. B. 1.1) */
  parentId?: string;
  /** Wiederkehrende Kosten (Wartung, Miete, Lizenz …) – fehlt = einmalig */
  interval?: 'monthly';
};

/** Belegarten: Angebot, Auftragsbestätigung, Lieferschein, Rechnung, Bestellung (an Lieferanten). */
export type DocKind = 'offer' | 'confirmation' | 'delivery' | 'invoice' | 'order';
export const DOC_KIND_LIST: DocKind[] = ['offer', 'confirmation', 'delivery', 'invoice', 'order'];
export type OfferStatus = 'draft' | 'sent' | 'accepted' | 'declined';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'cancelled';

/**
 * Steuerfall eines Belegs: Inland (normal) oder ohne österreichische Umsatzsteuer –
 * Reverse Charge bei Bauleistungen, an Unternehmer in der EU, innergemeinschaftliche Lieferung,
 * Ausfuhr oder im Inland nicht steuerbare Leistung (Drittland).
 */
export type TaxCase = 'domestic' | 'rcBau' | 'rcEu' | 'igl' | 'export' | 'nonTaxable';

export type Recipient = {
  name: string;
  contactPerson: string;
  street: string;
  zip: string;
  city: string;
  country: string;
  vatId: string;
  /** Steuerfall – gehört zum Empfänger, wird mit der Anschrift gespeichert (fehlt = Inland) */
  taxCase?: TaxCase;
};

export type SalesDoc = {
  id: string;
  kind: DocKind;
  number: string;
  status: OfferStatus | InvoiceStatus;
  customerId: string;
  recipient: Recipient;
  subject: string;
  date: string;
  dueDate: string;
  serviceDate: string;
  intro: string;
  outro: string;
  items: LineItem[];
  paidDate: string;
  /** Bezahlart der Zahlung – „cash“ erscheint im Kassabuch */
  paidMethod?: PaymentMethod;
  sourceId: string;
  stockBooked: boolean;
  createdAt: string;
  /** Letzter E-Mail-Versand */
  sentAt: string;
  sentTo: string;
  /** Serienrechnung: diese Rechnung dient als Vorlage und wird regelmäßig neu erstellt (null = beendet) */
  recurrence?: Recurrence | null;
  /** Versendete Zahlungserinnerungen und Mahnungen */
  reminders?: Reminder[];
};

export type Recurrence = {
  interval: 'month' | 'quarter' | 'year';
  /** Datum der nächsten Rechnung (ISO) */
  next: string;
  /** optional: letzte Rechnung bis einschließlich */
  until?: string;
  active: boolean;
};

export type Reminder = { level: number; date: string; fee: number; dueDate: string };

/** Mahnstufen: Tage nach Fälligkeit bzw. nach Ablauf der vorigen Frist, Mahnspesen, Text; graceDays = neue Zahlungsfrist im Schreiben */
export type DunningLevel = { label: string; days: number; fee: number; text: string };
export type DunningSettings = { levels: DunningLevel[]; graceDays: number };

export const EXPENSE_CATEGORIES = [
  'Material & Waren',
  'Fremdleistungen',
  'Personal',
  'Sozialversicherung (SVS)',
  'Miete & Nebenkosten',
  'Fahrzeug',
  'Reisekosten',
  'Telefon & Internet',
  'Büro & Software',
  'Versicherungen',
  'Marketing',
  'Beratung & Steuerberatung',
  'Fortbildung',
  'Instandhaltung',
  'Bank & Zahlungsgebühren',
  'Beiträge & Gebühren',
  'Geringwertige Wirtschaftsgüter',
  'Anlagen & Investitionen',
  'Sonstiges',
] as const;

export const INCOME_CATEGORIES = [
  'Umsatz ohne Rechnung',
  'Barverkauf',
  'Zinserträge',
  'Fördermittel & Zuschüsse',
  'Erstattungen',
  'Sonstige Erträge',
] as const;

/** Buchung außerhalb der Rechnungen: Ausgabe (Beleg) oder Einnahme (z. B. Barverkauf). */
export type Expense = {
  id: string;
  kind: 'expense' | 'income';
  date: string;
  supplier: string;
  description: string;
  category: string;
  net: number;
  vat: number;
  receiptNo: string;
  /** Belegbild bzw. -PDF im Speicher (Pfad im Bucket „receipts“) */
  receiptPath?: string;
  /** Bezahlart – „cash“ erscheint im Kassabuch */
  payment?: PaymentMethod;
};

export type PaymentMethod = 'bank' | 'cash';

/** Projekt für die Zeiterfassung (Baustelle, Auftrag, Betreuung …) */
export type Project = {
  id: string;
  name: string;
  customerId: string;
  /** Stundensatz netto */
  rate: number;
  active: boolean;
  note: string;
  createdAt: string;
};

/** Zeiteintrag; invoiceId gesetzt = bereits abgerechnet */
export type TimeEntry = {
  id: string;
  date: string;
  projectId: string;
  person: string;
  minutes: number;
  description: string;
  billable: boolean;
  invoiceId: string;
  createdAt: string;
};

export type Vehicle = 'car' | 'motorbike' | 'bike';

/** Fahrt im Fahrtenbuch; expenseId gesetzt = Kilometergeld gebucht */
export type Trip = {
  id: string;
  date: string;
  from: string;
  to: string;
  purpose: string;
  km: number;
  vehicle: Vehicle;
  passengers: number;
  customerId: string;
  expenseId: string;
  createdAt: string;
};

export type AssetGroup = 'building' | 'car' | 'machine' | 'office' | 'it' | 'other';

/** Anlagegut im Anlagenverzeichnis (lineare AfA) */
export type Asset = {
  id: string;
  name: string;
  group: AssetGroup;
  /** Anschaffung bzw. Inbetriebnahme */
  acquired: string;
  /** Anschaffungskosten (netto; ohne Vorsteuerabzug brutto) */
  cost: number;
  /** Nutzungsdauer in Jahren */
  life: number;
  /** Ausgeschieden (verkauft, entsorgt) am */
  disposed: string;
  expenseId: string;
  note: string;
  createdAt: string;
};

export type CashKind = 'opening' | 'deposit' | 'withdrawal' | 'toBank' | 'fromBank' | 'difference' | 'storno';

/** Kassabewegung ohne Beleg-Charakter (Anfangsbestand, Einlage, Entnahme, Bank, Kassasturz, Storno). amount: + in die Kassa, − aus der Kassa */
export type CashEntry = {
  id: string;
  date: string;
  kind: CashKind;
  amount: number;
  text: string;
  /** Storno: Id des stornierten Eintrags */
  stornoOf: string;
  createdAt: string;
};

export type InvoiceDesign = {
  /** „Zahlen mit Code“ (EPC-QR) auf Rechnungen – fehlt = an */
  payQr?: boolean;
  layout: 'classic' | 'modern' | 'minimal';
  accent: string;
  font: 'Helvetica' | 'Times-Roman' | 'Courier';
  logoPosition: 'left' | 'right';
  logoSize: number;
  tableStyle: 'lines' | 'striped' | 'boxed';
  showSenderLine: boolean;
  showPositions: boolean;
  showFooter: boolean;
  showPageNumbers: boolean;
  invoiceIntro: string;
  invoiceOutro: string;
  offerIntro: string;
  offerOutro: string;
  /** Standardtexte weiterer Belegarten (leer = Vorgabe aus lib/docs.ts) */
  texts?: Partial<Record<DocKind, { intro: string; outro: string }>>;
};

/** Rechtsform – steuert Gewinnermittlung, UVA und was VYSNER One anzeigt */
export type LegalForm = 'eu' | 'og' | 'kg' | 'gmbh' | 'flexco' | 'ag' | 'verein' | 'other';

/** Buchhaltung und Übergabe an die Steuerberatung (Österreich: BMD oder RZL) */
/** Branche – für Vorschläge (Module, Assistent); VYSNER One passt für jede Branche */
export type Industry = 'handwerk' | 'bau' | 'handel' | 'gastro' | 'dienstleistung' | 'beratung' | 'it' | 'kreativ' | 'gesundheit' | 'transport' | 'sonstige';

export type AccountingSettings = {
  legalForm: LegalForm;
  industry: Industry;
  /** Gewinnermittlung: Einnahmen-Ausgaben-Rechnung oder doppelte Buchhaltung (Bilanz) */
  method: 'ea' | 'bilanz';
  /** UVA-Zeitraum; 'none' = keine laufende UVA (z. B. Kleinunternehmer) */
  vatPeriod: 'month' | 'quarter' | 'none';
  /** Versteuerung nach vereinnahmten (ist) oder vereinbarten Entgelten (soll) */
  vatBasis: 'ist' | 'soll';
  /** Software der Steuerberatung */
  software: 'bmd' | 'rzl';
  /** Mandantennummer bei der Kanzlei (optional, steht im Dateinamen) */
  clientNumber: string;
  fiscalYearStart: string;
  /** true = je Kunde ein Personenkonto (Basis + Kundennummer), sonst Sammelkonto */
  debtorPerCustomer: boolean;
  debtorBase: string;
  /** Kontonummern, die vom Vorschlag abweichen (Schlüssel siehe lib/accounting.ts) */
  accounts: Record<string, string>;
  /** Steuercodes, die vom Vorschlag abweichen (ust, vst) */
  taxCodes: Record<string, string>;
};

/** Zuschaltbare Bereiche */
export type ModuleSettings = { inventory: boolean };

export type EmailSettings = {
  /** Rechnungen beim Festschreiben automatisch an den Kunden senden */
  autoSendInvoices: boolean;
  bcc: string;
  invoiceSubject: string;
  invoiceBody: string;
  offerSubject: string;
  offerBody: string;
  /** Vorlagen der weiteren Belegarten (Auftragsbestätigung, Lieferschein, Bestellung) */
  templates?: Partial<Record<DocKind, { subject: string; body: string }>>;
};

/** Nummernkreis-Präfixe weiterer Belegarten (Rechnung/Angebot stehen in den Firmendaten) */
export type NumberSettings = { prefixes: Partial<Record<DocKind, string>> };

/** Zustimmung zu AGB und Auftragsverarbeitungsvertrag (je Firma, mit Fassung und Zeitpunkt) */
export type LegalAcceptance = { termsVersion: string; dpaVersion: string; acceptedAt: string };

export type Settings = { accounting: AccountingSettings; modules: ModuleSettings; email: EmailSettings; numbers: NumberSettings; dunning: DunningSettings; legal?: LegalAcceptance };

/** Kurzinfo einer Firma für den Firmenwechsler */
export type CompanySummary = { id: string; name: string; logo: string; plan: PlanId; role?: string };

/** Arten, die je Tarif pro Monat begrenzt sind. */
export type UsageKind = DocKind | 'customer' | 'material' | 'booking';
/** Im laufenden Monat angelegte Elemente (gelöschte zählen mit). `month` = „YYYY-MM“. */
export type Usage = { month: string; counts: Partial<Record<UsageKind, number>> };

export type Data = {
  version: 1;
  company: Company | null;
  customers: Customer[];
  materials: Material[];
  documents: SalesDoc[];
  expenses: Expense[];
  locations: StorageLocation[];
  projects: Project[];
  timeEntries: TimeEntry[];
  trips: Trip[];
  assets: Asset[];
  cash: CashEntry[];
  design: InvoiceDesign;
  settings: Settings;
  counters: Record<DocKind, Record<string, number>> & { customer: number; material: number };
  /** Monatsnutzung für Tariflimits – wird vom Server geführt, nicht vom Client gespeichert. */
  usage: Usage;
};
