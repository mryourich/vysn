import type { Company, Customer, TaxCase } from './types';
import { countryCode } from './tax';

/**
 * Steuerfälle auf Rechnungen (Österreich). Alle Fälle außer „Inland“ werden ohne österreichische
 * Umsatzsteuer verrechnet und tragen einen Pflichthinweis. Kennzahlen beziehen sich auf die UVA (U30).
 */
export const TAX_CASES: { id: TaxCase; label: string; short: string; note: string; kz: string; needsVatId: boolean; zm: boolean }[] = [
  { id: 'domestic', label: 'Inland – mit Umsatzsteuer', short: 'Inland', note: '', kz: '', needsVatId: false, zm: false },
  {
    id: 'rcBau', label: 'Reverse Charge – Bauleistungen (§ 19 Abs. 1a UStG)', short: 'Reverse Charge Bau',
    note: 'Die Steuerschuld geht gemäß § 19 Abs. 1a UStG auf den Leistungsempfänger über (Bauleistungen).', kz: '021', needsVatId: true, zm: false,
  },
  {
    id: 'rcEu', label: 'Leistung an Unternehmer in der EU (Reverse Charge)', short: 'Reverse Charge EU',
    note: 'Reverse Charge – die Steuerschuld geht auf den Leistungsempfänger über (Art. 196 MwSt-Richtlinie, § 3a Abs. 6 UStG).', kz: '', needsVatId: true, zm: true,
  },
  {
    id: 'igl', label: 'Innergemeinschaftliche Lieferung (EU)', short: 'ig. Lieferung',
    note: 'Steuerfreie innergemeinschaftliche Lieferung gemäß Art. 6 Abs. 1 UStG.', kz: '017', needsVatId: true, zm: true,
  },
  {
    id: 'export', label: 'Ausfuhrlieferung (Drittland)', short: 'Ausfuhr',
    note: 'Steuerfreie Ausfuhrlieferung gemäß § 6 Abs. 1 Z 1 iVm § 7 UStG.', kz: '011', needsVatId: false, zm: false,
  },
  {
    id: 'nonTaxable', label: 'Leistung im Inland nicht steuerbar (Drittland)', short: 'nicht steuerbar',
    note: 'Die Leistung ist im Inland nicht steuerbar.', kz: '', needsVatId: false, zm: false,
  },
];

export const taxCaseOf = (taxCase?: TaxCase) => TAX_CASES.find((t) => t.id === (taxCase || 'domestic')) || TAX_CASES[0];
export const isTaxFreeCase = (taxCase?: TaxCase) => !!taxCase && taxCase !== 'domestic';

const EU = ['belgien', 'bulgarien', 'dänemark', 'deutschland', 'estland', 'finnland', 'frankreich', 'griechenland', 'irland', 'italien', 'kroatien', 'lettland', 'litauen', 'luxemburg', 'malta', 'niederlande', 'polen', 'portugal', 'rumänien', 'schweden', 'slowakei', 'slowenien', 'spanien', 'tschechien', 'ungarn', 'zypern'];
const EU_PREFIX = /^(BE|BG|DK|DE|EE|FI|FR|EL|GR|IE|IT|HR|LV|LT|LU|MT|NL|PL|PT|RO|SE|SK|SI|ES|CZ|HU|CY|XI)/i;

/** Liegt der Empfänger in einem anderen EU-Land als Österreich? (Land oder UID-Präfix) */
export function isOtherEuCountry(country: string, vatId = '') {
  const c = country.trim().toLowerCase();
  if (EU.includes(c) || countryCode(country) === 'DE') return c !== '' && countryCode(country) !== 'AT';
  return !c && EU_PREFIX.test(vatId.trim());
}

/** Liegt der Empfänger außerhalb der EU? (nur wenn ein Land angegeben ist) */
export function isThirdCountry(country: string) {
  const c = country.trim().toLowerCase();
  if (!c || countryCode(country) === 'AT' || EU.includes(c) || countryCode(country) === 'DE') return false;
  return true;
}

/**
 * Vorschlag für den Steuerfall nach Land und UID des Kunden – nur als Hinweis, entscheiden muss der Nutzer
 * (z. B. Lieferung oder Leistung, Bauleistung im Inland).
 */
export function suggestTaxCase(customer: Pick<Customer, 'country' | 'vatId'> | null | undefined, company: Pick<Company, 'country'> | null | undefined): TaxCase | null {
  if (!customer || countryCode(company?.country) !== 'AT') return null;
  if (isOtherEuCountry(customer.country, customer.vatId) && customer.vatId.trim()) return 'rcEu';
  if (isThirdCountry(customer.country)) return 'nonTaxable';
  return null;
}
