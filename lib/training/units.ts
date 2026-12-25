import type { Equipment, Loading, WeightUnit } from './types';

const LB_PER_KG = 2.2046226218;

/** A weight typed in `unit`, in kg. */
export const toKg = (weight: number, unit: WeightUnit) => (unit === 'kg' ? weight : weight / LB_PER_KG);

/** A weight in kg, in `unit`. */
export const fromKg = (kg: number, unit: WeightUnit) => (unit === 'kg' ? kg : kg * LB_PER_KG);

/** The nearest multiple of `step`, without float dust such as 62.50000001. */
export function roundTo(value: number, step: number): number {
  if (!(step > 0)) return value;
  return Number((Math.round(value / step) * step).toFixed(2));
}

/** How much a lift goes up by at a time, in `unit`. Machines with a pin move a whole plate, dumbbells come in pairs
    that are 2 kg (5 lb) apart, and everything loaded with plates moves by the smallest pair of plates. */
export function weightStep(equipment: Equipment, loading: Loading = 'free_weight', unit: WeightUnit = 'kg'): number {
  const lb = unit === 'lb';
  if (loading === 'pin_loaded' || equipment === 'machine') return lb ? 10 : 5;
  if (equipment === 'dumbbell' || equipment === 'kettlebell') return lb ? 5 : 2;
  return lb ? 5 : 2.5;
}

/** "62.5 kg", or "137.8 lb" for the same weight in lb. Whole numbers lose the ".0". */
export function showWeight(kg: number, unit: WeightUnit = 'kg'): string {
  const value = Number(fromKg(kg, unit).toFixed(1));
  return `${value} ${unit}`;
}
