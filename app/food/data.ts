import type { MealId as Meal } from '../history/store';
import { DINNER_KCAL } from '../quests/goals';
import type { Food, Nutrition } from './foods';

export type { Meal };

/** In picker order. `plan` shows in the bowl until the meal is logged. */
export const MEALS: { id: Meal; plan?: number }[] = [{ id: 'breakfast' }, { id: 'lunch' }, { id: 'snack' }, { id: 'dinner', plan: DINNER_KCAL }];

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

/** The meal that this time of day is for. */
export function mealAt(hour: number): Meal {
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  return hour < 19 ? 'snack' : 'dinner';
}
