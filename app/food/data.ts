import { FOODS, type Food, type Nutrition } from './foods';

export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner';

/** In picker order. `plan` shows in the bowl until the meal is logged. */
export const MEALS: { id: Meal; label: string; plan?: number }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'snack', label: 'Snack' },
  { id: 'dinner', label: 'Dinner', plan: 650 },
];

/** One line of a meal. Calories added on their own have no portion or count. */
export type Entry = Nutrition & { name: string; portion?: string; count?: number };

export function entryOf(food: Food, count: number): Entry {
  const of = (n: number) => Math.round(n * count);
  return { name: food.name, portion: food.portion, count, kcal: of(food.kcal), protein: of(food.protein), carbs: of(food.carbs), fat: of(food.fat) };
}

export function totalOf(entries: Nutrition[]): Nutrition {
  const sum = (key: keyof Nutrition) => entries.reduce((n, e) => n + e[key], 0);
  return { kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
}

const START_BREAKFAST: Record<string, number> = { poha: 1.5, chai: 1 };

export const LOGGED: Record<Meal, Entry[]> = {
  breakfast: FOODS.filter((f) => START_BREAKFAST[f.id]).map((f) => entryOf(f, START_BREAKFAST[f.id])),
  lunch: [],
  snack: [],
  dinner: [],
};

export const START_MEAL: Meal = 'dinner';
export const START_SEARCH = 'dal';
export const START_PICKS: Record<string, number> = { 'dal-tadka': 1 };

export const GLASSES = 10;
export const GLASS_LITRES = 0.25;
export const START_GLASSES = 3;
