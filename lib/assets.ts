import type { Asset, AssetGroup, Data, Expense } from './types';

/*
 * Anlagenverzeichnis und Abschreibung (AfA) nach österreichischem Einkommensteuerrecht:
 * - lineare AfA über die Nutzungsdauer (§ 7 EStG)
 * - Halbjahres-AfA: im Jahr der Anschaffung bzw. des Ausscheidens nur die halbe Jahres-AfA,
 *   wenn das Wirtschaftsgut in diesem Jahr höchstens sechs Monate genutzt wird
 * - geringwertige Wirtschaftsgüter bis 1.000 € (netto bei Vorsteuerabzug) sofort absetzbar (§ 13 EStG)
 * - PKW/Kombi: Nutzungsdauer mindestens 8 Jahre, Anschaffungskosten nur bis 40.000 € (Angemessenheitsgrenze)
 * Wirtschaftsjahr = Kalenderjahr.
 */

export const GWG_LIMIT = 1000;
export const CAR_COST_CAP = 40000;
export const CAR_MIN_LIFE = 8;

export const ASSET_GROUPS: { value: AssetGroup; label: string; life: number }[] = [
  { value: 'it', label: 'Computer, Handy, IT', life: 3 },
  { value: 'office', label: 'Büroeinrichtung', life: 10 },
  { value: 'machine', label: 'Maschinen, Werkzeug, Geräte', life: 5 },
  { value: 'car', label: 'PKW / Kombi', life: 8 },
  { value: 'building', label: 'Gebäude, Umbauten', life: 40 },
  { value: 'other', label: 'Sonstiges', life: 5 },
];
export const groupLabel = (g: AssetGroup) => ASSET_GROUPS.find((x) => x.value === g)?.label || 'Sonstiges';
export const defaultLife = (g: AssetGroup) => ASSET_GROUPS.find((x) => x.value === g)?.life || 5;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const year = (iso: string) => Number(iso.slice(0, 4));
/** Höchstens sechs Monate genutzt: Anschaffung nach dem 30.6. bzw. Ausscheiden bis 30.6. */
const secondHalf = (iso: string) => iso.slice(5) > '06-30';
const dayNo = (iso: string) => Math.floor(Date.UTC(year(iso), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86_400_000);

/** Bemessungsgrundlage der AfA (PKW gedeckelt mit 40.000 €) */
export const afaBase = (a: Asset) => round2(a.group === 'car' ? Math.min(a.cost, CAR_COST_CAP) : a.cost);
/** Nutzungsdauer (PKW mindestens 8 Jahre) */
export const afaLife = (a: Asset) => Math.max(1, Math.round(a.group === 'car' ? Math.max(a.life, CAR_MIN_LIFE) : a.life));
/** Geringwertiges Wirtschaftsgut: im Jahr der Anschaffung voll abgesetzt (nicht für PKW) */
export const isGwg = (a: Asset) => a.group !== 'car' && a.cost > 0 && a.cost <= GWG_LIMIT;

export type AfaYear = { year: number; start: number; afa: number; end: number; half: boolean };

/** Abschreibungsplan ohne Ausscheiden: Jahr für Jahr bis Restbuchwert 0 */
export function afaPlan(a: Asset): AfaYear[] {
  if (!a.acquired || !(a.cost > 0)) return [];
  const first = year(a.acquired);
  if (isGwg(a)) return [{ year: first, start: a.cost, afa: round2(a.cost), end: 0, half: false }];
  const base = afaBase(a);
  const annual = base / afaLife(a);
  const plan: AfaYear[] = [];
  let book = base;
  for (let y = first, i = 0; book > 0.004 && i < 200; y++, i++) {
    const half = i === 0 && secondHalf(a.acquired);
    const afa = round2(Math.min(book, half ? annual / 2 : annual));
    plan.push({ year: y, start: round2(book), afa, end: round2(book - afa), half });
    book = round2(book - afa);
  }
  return plan;
}

export type AfaInYear = {
  /** planmäßige AfA im Jahr */
  afa: number;
  /** Restbuchwert, der beim Ausscheiden als Aufwand abgeht */
  residual: number;
  /** Buchwert am Jahresende (0 nach dem Ausscheiden) */
  bookEnd: number;
};

/** AfA eines Anlageguts in einem Kalenderjahr, inklusive Ausscheiden */
export function afaInYear(a: Asset, y: number): AfaInYear {
  const plan = afaPlan(a);
  const none = { afa: 0, residual: 0, bookEnd: 0 };
  if (!plan.length || y < plan[0].year) return none;
  const out = a.disposed && a.disposed >= a.acquired ? year(a.disposed) : Infinity;
  if (y > out) return none;
  const row = plan.find((r) => r.year === y);
  if (!row) return none;
  if (y !== out) return { afa: row.afa, residual: 0, bookEnd: row.end };
  if (isGwg(a)) return { afa: row.afa, residual: 0, bookEnd: 0 };
  // Jahr des Ausscheidens: halbe Jahres-AfA bei höchstens sechs Monaten Nutzung, der Rest geht als Restbuchwert ab
  const annual = afaBase(a) / afaLife(a);
  const used = dayNo(a.disposed) - dayNo(y === plan[0].year ? a.acquired : `${y}-01-01`) + 1;
  const afa = round2(Math.min(row.start, used <= 183 ? annual / 2 : annual));
  return { afa, residual: round2(Math.max(0, row.start - afa)), bookEnd: 0 };
}

/** Buchwert am 31.12. des Jahres */
export function bookValueAtYearEnd(a: Asset, y: number) {
  const plan = afaPlan(a);
  if (!plan.length || y < plan[0].year) return 0;
  if (a.disposed && a.disposed >= a.acquired && year(a.disposed) <= y) return 0;
  const row = plan.find((r) => r.year === y);
  return row ? row.end : 0;
}

/**
 * AfA im Zeitraum (für GuV und Rücklagen). Die Jahres-AfA wird auf die Nutzungstage im Jahr verteilt,
 * damit auch Monats- und Quartalsauswertungen stimmen; GWG und Restbuchwert fallen am jeweiligen Tag an.
 */
export function depreciationInPeriod(data: Pick<Data, 'assets'>, from: string, to: string) {
  let total = 0;
  for (const a of data.assets || []) {
    const plan = afaPlan(a);
    if (!plan.length) continue;
    const disposed = a.disposed && a.disposed >= a.acquired ? a.disposed : '';
    const last = disposed ? Math.min(year(disposed), year(to)) : year(to);
    for (let y = Math.max(plan[0].year, year(from)); y <= last; y++) {
      const { afa, residual } = afaInYear(a, y);
      if (isGwg(a)) {
        if (a.acquired >= from && a.acquired <= to) total += afa;
      } else if (afa) {
        const useFrom = y === plan[0].year ? a.acquired : `${y}-01-01`;
        const useTo = disposed && year(disposed) === y ? disposed : `${y}-12-31`;
        const span = dayNo(useTo) - dayNo(useFrom) + 1;
        const lo = Math.max(dayNo(useFrom), dayNo(from));
        const hi = Math.min(dayNo(useTo), dayNo(to));
        if (hi >= lo && span > 0) total += (afa * (hi - lo + 1)) / span;
      }
      if (residual && disposed >= from && disposed <= to) total += residual;
    }
  }
  return round2(total);
}

/** Investitionen, die noch nicht im Anlagenverzeichnis stehen */
export function uncapturedInvestments(data: Pick<Data, 'assets' | 'expenses'>, category: string): Expense[] {
  const linked = new Set((data.assets || []).map((a) => a.expenseId).filter(Boolean));
  return data.expenses.filter((e) => e.kind !== 'income' && e.category === category && !linked.has(e.id));
}

/** Vorschlag für die Anlagengruppe anhand der Beschreibung */
export function guessGroup(text: string): AssetGroup {
  const t = text.toLowerCase();
  if (/(pkw|auto\b|kombi|fahrzeug|kfz|wagen|skoda|vw\b|audi|bmw|tesla|toyota|ford|mercedes|hyundai|opel|renault|peugeot|fiat|kia|seat|cupra|dacia)/.test(t)) return 'car';
  if (/(laptop|notebook|computer|\bpc\b|macbook|imac|ipad|tablet|handy|smartphone|iphone|monitor|drucker|server|software|lizenz)/.test(t)) return 'it';
  if (/(schreibtisch|stuhl|sessel|regal|schrank|möbel|tisch|büro|einrichtung)/.test(t)) return 'office';
  if (/(umbau|gebäude|halle|dach|immobilie|wohnung|haus|geschäftslokal)/.test(t)) return 'building';
  if (/(maschine|werkzeug|bohr|säge|kompressor|stapler|anhänger|gerät|presse|fräse|hebebühne|gerüst)/.test(t)) return 'machine';
  return 'other';
}
