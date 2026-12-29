import type { Trip, Vehicle } from './types';

/*
 * Amtliches Kilometergeld Österreich (§ 26 Z 4 EStG, Reisegebührenvorschrift).
 * Stand: WKO, 1.1.2026 – seit 1.7.2025 unverändert.
 */
type RateTable = { from: string; car: number; passenger: number; motorbike: number; bike: number };
export const MILEAGE_RATES: RateTable[] = [
  { from: '2011-01-01', car: 0.42, passenger: 0.05, motorbike: 0.24, bike: 0.38 },
  { from: '2025-01-01', car: 0.5, passenger: 0.15, motorbike: 0.5, bike: 0.5 },
  { from: '2025-07-01', car: 0.5, passenger: 0.15, motorbike: 0.25, bike: 0.25 },
];
/** Höchstens 30.000 km je Kalenderjahr (Fahrrad 3.000 km) */
export const MILEAGE_YEAR_LIMIT = 30000;
export const BIKE_YEAR_LIMIT = 3000;

export const VEHICLES: { value: Vehicle; label: string }[] = [
  { value: 'car', label: 'PKW / Kombi' },
  { value: 'motorbike', label: 'Motorrad / Moped' },
  { value: 'bike', label: 'Fahrrad' },
];
export const vehicleLabel = (v: Vehicle) => VEHICLES.find((x) => x.value === v)?.label || 'PKW / Kombi';

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function ratesOn(date: string): RateTable {
  let rate = MILEAGE_RATES[0];
  for (const r of MILEAGE_RATES) if (date >= r.from) rate = r;
  return rate;
}

/** Satz je km inklusive Mitfahrer-Zuschlag (nur PKW) */
export function rateFor(trip: Pick<Trip, 'date' | 'vehicle' | 'passengers'>) {
  const r = ratesOn(trip.date);
  const base = trip.vehicle === 'motorbike' ? r.motorbike : trip.vehicle === 'bike' ? r.bike : r.car;
  return base + (trip.vehicle === 'car' ? Math.max(0, Math.floor(trip.passengers || 0)) * r.passenger : 0);
}

export const tripAmount = (trip: Pick<Trip, 'date' | 'vehicle' | 'passengers' | 'km'>) => round2(Math.max(0, trip.km || 0) * rateFor(trip));

/**
 * Kilometergeld für eine Auswahl an Fahrten unter Beachtung der Jahresgrenzen.
 * kmBefore: im selben Jahr bereits abgerechnete km (Kfz bzw. Fahrrad).
 */
export function mileageFor(trips: Trip[], kmBefore: { motor: number; bike: number } = { motor: 0, bike: 0 }) {
  let motor = kmBefore.motor;
  let bike = kmBefore.bike;
  let amount = 0;
  let km = 0;
  let cappedKm = 0;
  for (const t of [...trips].sort((a, b) => a.date.localeCompare(b.date))) {
    const isBike = t.vehicle === 'bike';
    const limit = isBike ? BIKE_YEAR_LIMIT : MILEAGE_YEAR_LIMIT;
    const used = isBike ? bike : motor;
    const allowed = Math.max(0, Math.min(t.km, limit - used));
    if (isBike) bike += t.km; else motor += t.km;
    km += t.km;
    cappedKm += t.km - allowed;
    amount += allowed * rateFor(t);
  }
  return { amount: round2(amount), km: round2(km), cappedKm: round2(cappedKm) };
}

/** km eines Jahres (für die Jahresgrenze), optional nur bereits gebuchte Fahrten */
export function yearKm(trips: Trip[], year: string, onlyBooked = false) {
  let motor = 0;
  let bike = 0;
  for (const t of trips) {
    if (!t.date.startsWith(year) || (onlyBooked && !t.expenseId)) continue;
    if (t.vehicle === 'bike') bike += t.km; else motor += t.km;
  }
  return { motor, bike };
}
