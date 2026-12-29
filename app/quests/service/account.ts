import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database, Json } from '../../../lib/supabase/database.types';
import { dailySchema } from '../schema';
import { generateQuests, questContext, type QuestContext } from './generate';
import { activityDays } from '../activityDays';
import { workoutSummary } from '../workoutSummary';

type Db = SupabaseClient<Database>;
const dateBefore = (day: string, days: number) => {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

export async function accountContext(db: Db, user: string, day: string, timeZone: string): Promise<QuestContext> {
  const since = dateBefore(day, 7);
  const [profile, workouts, water, food, plans, quests] = await Promise.all([
    db.from('profiles').select('goals,experience,injuries,activities,places,times,company,home_lat,home_lng,height_cm,weight_kg').eq('id', user).single(),
    db.from('workout_logs').select('title,seconds,finished_at,exercises').eq('user_id', user)
      .gte('finished_at', dateBefore(day, 8) + 'T00:00:00Z').order('finished_at', { ascending: false }).limit(12),
    db.from('water_logs').select('day,glasses').eq('user_id', user).gte('day', since).lte('day', day).limit(14),
    db.from('food_logs').select('day,meal,name,kcal,protein,carbs,fat').eq('user_id', user)
      .gte('day', since).lte('day', day).order('day', { ascending: false }).limit(500),
    db.from('daily_quests').select('plan').eq('user_id', user).lt('day', day).order('day', { ascending: false }).limit(3),
    db.from('quest_logs').select('quest,finished_at').eq('user_id', user)
      .gte('finished_at', dateBefore(day, 1) + 'T00:00:00Z').limit(100),
  ]);
  for (const result of [profile, workouts, water, food, plans, quests]) if (result.error) throw result.error;
  if (!profile.data) throw new Error('Profile unavailable');
  const p = profile.data;
  const localDay = (at: string) => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(at));
    const part = (type: string) => parts.find((v) => v.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  const activities = p.activities && typeof p.activities === 'object' && !Array.isArray(p.activities) ? Object.keys(p.activities) : [];
  const todaysFood = (food.data ?? []).filter((f) => f.day === day);
  const todaysWorkouts = (workouts.data ?? []).filter((w) => localDay(w.finished_at) === day);
  return questContext.parse({
    day, timeZone,
    profile: { goals: p.goals, experience: p.experience, injuries: p.injuries, activities, activityDays: activityDays(p.activities),
      heightCm: p.height_cm, weightKg: p.weight_kg,
      places: p.places, times: p.times, company: p.company, hasHome: p.home_lat !== null && p.home_lng !== null },
    recent: {
      workouts: (workouts.data ?? []).map((w) => ({ day: localDay(w.finished_at), title: w.title.slice(0, 200),
        minutes: w.seconds / 60, exercises: workoutSummary(w.exercises) }))
        .filter((w) => w.day >= since && w.day <= day),
      water: water.data ?? [],
      food: (food.data ?? []).slice(0, 100).map((f) => ({ day: f.day, meal: f.meal, protein: f.protein ?? 0,
        name: f.name.slice(0, 200), calories: f.kcal, carbs: f.carbs ?? 0, fat: f.fat ?? 0 })),
      plans: (plans.data ?? []).map((q) => q.plan),
    },
    today: {
      waterGlasses: water.data?.find((w) => w.day === day)?.glasses ?? 0,
      calories: todaysFood.reduce((n, f) => n + f.kcal, 0),
      protein: todaysFood.reduce((n, f) => n + (f.protein ?? 0), 0),
      carbs: todaysFood.reduce((n, f) => n + (f.carbs ?? 0), 0),
      fat: todaysFood.reduce((n, f) => n + (f.fat ?? 0), 0),
      workoutMinutes: todaysWorkouts.reduce((n, w) => n + w.seconds / 60, 0),
      completed: [...new Set((quests.data ?? []).filter((q) => localDay(q.finished_at) === day).map((q) => q.quest))],
    },
  });
}

export const storedQuest = dailySchema.extend({ ai_generated: z.boolean() });

/** The database preserves completed slots and resolves concurrent requests. */
export async function generateForAccount(db: Db, user: string, raw: unknown, completed: string[], regenerate: boolean, signal?: AbortSignal) {
  const current = storedQuest.parse(raw);
  if (current.ai_generated && !regenerate) return current;
  const context = await accountContext(db, user, current.day, current.time_zone);
  if (regenerate) context.previous = current.plan;
  const plan = await generateQuests(context, signal);
  const { data, error } = await db.rpc('save_daily_quest', {
    p_user: user, p_day: current.day, p_expected: current.plan as Json, p_plan: plan as Json,
    p_completed: completed, p_regenerate: regenerate,
  });
  if (error) throw error;
  return storedQuest.parse(data);
}
