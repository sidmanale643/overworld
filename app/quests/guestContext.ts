import type { Me } from '../account/profile';
import { questLogs, type FoodLog, type WaterLog, type WorkoutLog } from '../history/store';
import { localDate, type DailyPlan } from './daily';
import type { QuestContext } from './service/generate';
import { activityDays } from './activityDays';
import { workoutSummary } from './workoutSummary';

export function guestContext(me: Me, food: FoodLog[], water: WaterLog[], workouts: WorkoutLog[], now: number,
  hasHome: boolean, plans: DailyPlan[], previous?: DailyPlan): QuestContext {
  const since = now - 8 * 86_400_000;
  const activities = me.activities && typeof me.activities === 'object' && !Array.isArray(me.activities) ? Object.keys(me.activities) : [];
  const day = localDate(now);
  const items = food.filter((f) => localDate(f.at) === day).flatMap((f) => f.items);
  const sum = (field: 'kcal' | 'protein' | 'carbs' | 'fat') => items.reduce((n, item) => n + (item[field] ?? 0), 0);
  return {
    day, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    profile: { goals: me.goals.slice(0, 30), experience: me.experience, injuries: me.injuries.slice(0, 2000), activityDays: activityDays(me.activities),
      heightCm: me.height_cm, weightKg: me.weight_kg,
      activities: activities.slice(0, 60), places: me.places.slice(0, 20), times: me.times.slice(0, 20),
      company: me.company.slice(0, 20), hasHome },
    recent: {
      workouts: workouts.filter((w) => w.at >= since && w.at <= now).slice(0, 12)
        .map((w) => ({ day: localDate(w.at), title: w.title.slice(0, 200), minutes: w.seconds / 60, exercises: workoutSummary(w.exercises) })),
      water: water.filter((w) => w.id >= since && w.id <= now).slice(0, 14)
        .map((w) => ({ day: localDate(w.id), glasses: w.glasses })),
      food: food.filter((f) => f.at >= since && f.at <= now).slice(0, 100)
        .map((f) => ({ day: localDate(f.at), meal: f.meal,
          name: f.items.map((i) => i.name).join(', ').slice(0, 200),
          calories: f.items.reduce((n, i) => n + i.kcal, 0),
          protein: f.items.reduce((n, i) => n + (i.protein ?? 0), 0),
          carbs: f.items.reduce((n, i) => n + (i.carbs ?? 0), 0),
          fat: f.items.reduce((n, i) => n + (i.fat ?? 0), 0) })),
      plans: plans.slice(0, 4),
    },
    today: {
      waterGlasses: water.find((w) => localDate(w.id) === day)?.glasses ?? 0,
      calories: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'),
      workoutMinutes: workouts.filter((w) => localDate(w.at) === day).reduce((n, w) => n + w.seconds / 60, 0),
      completed: [...new Set(questLogs.load().filter((q) => localDate(q.at) === day).map((q) => q.quest))],
    },
    ...(previous ? { previous } : {}),
  };
}
