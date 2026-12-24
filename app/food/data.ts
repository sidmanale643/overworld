import type { Nutrition } from './foods';

export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner';

/** In picker order. `plan` shows in the bowl until the meal is logged. */
export const MEALS: { id: Meal; label: string; plan?: number }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'snack', label: 'Snack' },
  { id: 'dinner', label: 'Dinner', plan: 650 },
];

export const LOGGED: Record<Meal, Nutrition | null> = {
  breakfast: { kcal: 451, protein: 12, carbs: 67, fat: 15 },
  lunch: null,
  snack: null,
  dinner: null,
};

export const START_MEAL: Meal = 'dinner';
export const START_SEARCH = 'dal';
export const START_PICKS: Record<string, number> = { 'dal-tadka': 1 };

export const GLASSES = 10;
export const GLASS_LITRES = 0.25;
export const START_GLASSES = 3;
