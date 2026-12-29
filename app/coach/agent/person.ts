import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../../lib/supabase/database.types';
import { readExercises, volumeKg, workingSets } from '../../../lib/training/logs';
import type { LoggedExercise } from '../../../lib/training/types';
import { addDays, dateText, dayOf, isTimeZone } from '../../../lib/training/weeks';
import { GLASS_LITRES, GLASSES } from '../../quests/goals';

/* What the coach knows about the signed-in person, read from their account in Supabase. Nothing here is made up: what
   they have not logged or filled in is said to be missing. */

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type FoodRow = Pick<Row<'food_logs'>, 'meal' | 'name' | 'portion' | 'amount' | 'kcal' | 'protein' | 'carbs' | 'fat'>;
export type WorkoutRow = Pick<Row<'workout_logs'>, 'title' | 'seconds' | 'exercises' | 'finished_at'>;

/** How far back the coach looks at workouts. */
const TRAINING_DAYS = 84;
const MEALS = ['breakfast', 'lunch', 'snack', 'dinner'];
/** For accounts whose browser has not told us its time zone yet. */
const USUAL_ZONE = 'Asia/Kolkata';

const round = (n: number, step = 1) => Number((Math.round(n / step) * step).toFixed(2));

export function foodSummary(rows: FoodRow[], glasses: number) {
  // Meals logged from the coach's card have only calories, so a sum of protein, carbs or fat would come out too low.
  const sum = (list: FoodRow[], key: 'protein' | 'carbs' | 'fat') =>
    (list.every((r) => r[key] !== null) ? round(list.reduce((n, r) => n + r[key]!, 0)) : 'Not known for every food');
  const total = (list: FoodRow[]) => ({
    kcal: round(list.reduce((n, r) => n + r.kcal, 0)), protein_g: sum(list, 'protein'), carbs_g: sum(list, 'carbs'), fat_g: sum(list, 'fat'),
  });
  return {
    meals: Object.fromEntries(MEALS.map((meal) => {
      const eaten = rows.filter((r) => r.meal === meal);
      return [meal, eaten.length ? { ...total(eaten), foods: eaten.map((r) => ({ name: r.name, portion: r.portion, amount: r.amount, kcal: r.kcal })) } : 'Not logged'];
    })),
    ...(rows.length > 0 && { day_so_far: total(rows) }),
    water_litres: glasses * GLASS_LITRES,
    water_goal_litres: GLASSES * GLASS_LITRES,
  };
}

/** The set worth the most by its estimated one-rep max, kg × (1 + reps ÷ 30), as on the progress page. */
function bestSet(exercise: LoggedExercise) {
  return workingSets(exercise)
    .flatMap(({ kg, reps }) => (kg && reps ? [{ kg, reps, worth: kg * (1 + reps / 30) }] : []))
    .sort((a, b) => b.worth - a.worth)[0];
}

/** `rows` come newest first. */
export function trainingSummary(rows: WorkoutRow[], zone: string) {
  const workouts = rows.map((r) => {
    const exercises = readExercises(r.exercises);
    return {
      date: dateText(dayOf(Date.parse(r.finished_at), zone)), title: r.title, minutes: round(r.seconds / 60), lifted_kg: round(volumeKg(exercises), 0.01),
      exercises: exercises.map((e) => ({ name: e.name, sets: e.sets.map(({ at: _, ...set }) => set) })),
    };
  });

  const lifts = new Map<string, { name: string; best: { date: string; kg: number; reps: number; worth: number }[] }>();
  rows.toReversed().forEach((r) => {
    for (const e of readExercises(r.exercises)) {
      const best = bestSet(e);
      if (!best) continue;
      const key = e.id ?? e.name.toLowerCase();
      const lift = lifts.get(key) ?? { name: e.name, best: [] };
      lift.best.push({ date: dateText(dayOf(Date.parse(r.finished_at), zone)), ...best });
      lifts.set(key, lift);
    }
  });
  const set = ({ date, kg, reps }: { date: string; kg: number; reps: number }) => ({ date, kg, reps });
  const progress = [...lifts.values()].filter((l) => l.best.length > 1).map(({ name, best }) => {
    const [first, last] = [best[0], best[best.length - 1]];
    return { name, times_trained: best.length, first_best_set: set(first), latest_best_set: set(last), gain_percent: round((100 * (last.worth - first.worth)) / first.worth) };
  }).sort((a, b) => b.gain_percent - a.gain_percent);

  return { workouts, progress };
}

/** The signed-in person, for one reply. Each thing is read when a tool first asks for it. */
export class Person {
  #db: SupabaseClient<Database>;
  #id: string;
  #signal: AbortSignal;
  #profile?: Promise<Row<'profiles'>>;

  /** `db` must be signed in as this person: row level security then keeps everyone else's rows out. */
  constructor(db: SupabaseClient<Database>, id: string, signal: AbortSignal) {
    this.#db = db;
    this.#id = id;
    this.#signal = signal;
  }

  async profile() {
    const { name, goals, experience, injuries, weight_unit } = await this.#row();
    return {
      name: name || 'Not filled in', goals: goals.length ? goals : 'Not filled in', experience,
      injuries: injuries || 'None filled in', weight_unit,
    };
  }

  async foodToday() {
    const day = dateText(dayOf(Date.now(), await this.#zone()));
    const [food, water] = await Promise.all([
      this.#db.from('food_logs').select('meal, name, portion, amount, kcal, protein, carbs, fat').eq('user_id', this.#id).eq('day', day)
        .order('log_id').order('position').abortSignal(this.#signal),
      this.#db.from('water_logs').select('glasses').eq('user_id', this.#id).eq('day', day).abortSignal(this.#signal).maybeSingle(),
    ]);
    if (food.error) throw new Error(food.error.message);
    if (water.error) throw new Error(water.error.message);
    return { date: day, ...foodSummary(food.data, water.data?.glasses ?? 0) };
  }

  async training() {
    const zone = await this.#zone();
    const today = dayOf(Date.now(), zone);
    const { data, error } = await this.#db.from('workout_logs').select('title, seconds, exercises, finished_at').eq('user_id', this.#id)
      .gte('finished_at', new Date(addDays(today, -TRAINING_DAYS)).toISOString()).order('finished_at', { ascending: false }).abortSignal(this.#signal);
    if (error) throw new Error(error.message);
    const weekday = new Date(today).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
    return { today: `${weekday} ${dateText(today)}`, looked_back_days: TRAINING_DAYS, ...trainingSummary(data, zone) };
  }

  async #zone() {
    const { time_zone: zone } = await this.#row();
    return zone && isTimeZone(zone) ? zone : USUAL_ZONE;
  }

  #row() {
    return (this.#profile ??= (async () => {
      const { data, error } = await this.#db.from('profiles').select().eq('id', this.#id).abortSignal(this.#signal).single();
      if (error) throw new Error(error.message);
      return data;
    })());
  }
}
