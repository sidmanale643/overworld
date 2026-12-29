import { dayOf, questLogId, type FoodLog, type MealId, type QuestId, type QuestLog, type WaterLog, type WorkoutLog } from '../history/store';
import { DINNER_KCAL, GLASSES, QUEST_NAMES, XP, XP_PER_LEVEL } from './goals';
import type { DailyPlan } from './daily';

export * from './goals';

/* A quest is done when the logs say so, wherever the person logged it, and
   the level is worked out from the quests that were done. Only the park has no log of its own: the walk there ends it. */

/** The level the finished quests add up to, and the XP earned since it was reached. */
export function levelOf(quests: QuestLog[]) {
  const total = quests.reduce((sum, q) => sum + q.xp, 0);
  return { level: 1 + Math.floor(total / XP_PER_LEVEL), xp: total % XP_PER_LEVEL };
}

export const kcalOf = (logs: FoodLog[]) => Math.round(logs.reduce((sum, l) => sum + l.items.reduce((n, i) => n + i.kcal, 0), 0));
export const proteinOf = (logs: FoodLog[]) => logs.reduce((sum, l) => sum + l.items.reduce((n, i) => n + (i.protein ?? 0), 0), 0);
export const mealOn = (food: FoodLog[], day: number, meal: MealId) => food.filter((l) => l.meal === meal && dayOf(l.at) === day);
export const glassesOn = (water: WaterLog[], day: number) => water.find((w) => w.id === day)?.glasses ?? 0;

export type Logs = { food: FoodLog[]; water: WaterLog[]; workouts: WorkoutLog[] };

/** The quests that the logs of one day finish, as they go into the history. */
export function finished({ food, water, workouts }: Logs, day: number, plan?: DailyPlan): QuestLog[] {
  const done = (quest: QuestId, name: string, at: number): QuestLog => ({ id: questLogId(day, quest), at, quest, name, xp: XP[quest] });
  const trained = workouts.filter((w) => dayOf(w.at) === day).at(-1);
  const drunk = water.find((w) => w.id === day);
  const meal = mealOn(food, day, plan?.food.meal ?? 'dinner');
  const glasses = plan?.water.glasses ?? GLASSES;
  return [
    ...(trained && (!plan || plan.train.kind === 'workout') ? [done('train', trained.title, trained.at)] : []),
    ...(drunk && drunk.glasses >= glasses ? [done('water', `Drink ${glasses * 0.25} L of water`, drunk.at)] : []),
    ...(meal.length && (plan?.food.kind === 'protein' ? proteinOf(meal) >= plan.food.grams :
      plan?.food.kind === 'meal' || kcalOf(meal) <= DINNER_KCAL)
      ? [done('food', plan?.food.kind === 'protein' ? `Log ${plan.food.grams} g protein at ${plan.food.meal}` :
        plan?.food.kind === 'meal' ? `Log ${plan.food.meal}` : QUEST_NAMES.food, meal[0].at)] : []),
  ];
}
