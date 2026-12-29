import { dayOf, foodLogs, questLogs, waterLogs, workoutLogs } from '../history/store';
import type { Me } from '../account/profile';
import { finished, GLASSES, GLASS_LITRES, glassesOn, kcalOf } from '../quests/rules';
import { WORKOUTS, setCount, titleOf } from '../workout/data';
import { bestSet, lastTime, nextWorkout, setsText, strength } from '../workout/past';
import type { About } from './aboutSchema';
import type { DailyPlan } from '../quests/daily';

/* What the coach is told about the person with each message. It is read in the browser, where the logs are, and the
   agent's tools only pass it on. */

/** How many days of workouts the coach sees. */
const LOOK_BACK = 28;
const DAY = 86_400_000;
const dayText = (at: number) => new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export function aboutMe(me: Me | 'failed' | undefined, plan?: DailyPlan): About {
  const now = Date.now();
  const today = dayOf(now);
  const workouts = workoutLogs.load();
  const food = foodLogs.load().filter((l) => dayOf(l.at) === today);
  const water = waterLogs.load();
  const recent = workouts.filter((w) => now - w.at < LOOK_BACK * DAY);
  const known = me && me !== 'failed' ? me : null;

  // The best set of each lift, now and before the last four weeks or at first.
  const gains = [...new Set(workouts.flatMap((w) => w.exercises.map((e) => e.name)))].flatMap((name) => {
    const bests = workouts.flatMap((w) => w.exercises.filter((e) => e.name === name).flatMap((e) => bestSet(e.sets) ?? [])).reverse();
    if (bests.length < 2) return [];
    const [first, last] = [bests[0], bests[bests.length - 1]];
    return [{ name, first: setsText([first]), latest: setsText([last]), gain_percent: Math.round(100 * (strength(last) / Math.max(1, strength(first)) - 1)) }];
  }).sort((a, b) => b.gain_percent - a.gain_percent);

  const done = [...new Map([
    ...finished({ food, water, workouts }, today, plan),
    ...questLogs.load().filter((q) => dayOf(q.at) === today),
  ].map((q) => [q.id, q])).values()];
  return {
    profile: known ? {
      name: known.name || 'Not given', goals: known.goals, experience: known.experience, injuries: known.injuries || 'None given',
      height_cm: known.height_cm, weight_kg: known.weight_kg, activities_days_a_week: known.activities, likes_to_train: { places: known.places, times: known.times, company: known.company },
    } : { note: 'Not known right now' },
    training: {
      next_workout: titleOf(nextWorkout(workouts)),
      trained_today: workouts.some((w) => dayOf(w.at) === today),
      workouts: WORKOUTS.map((w) => ({
        name: titleOf(w), minutes: w.minutes, sets: setCount(w),
        exercises: w.exercises.map((e) => {
          const last = lastTime(workouts, e.name);
          return { name: e.name, sets: e.sets, target_reps: `${e.low}-${e.high}`, last_time: last ? setsText(last) : 'Not done yet' };
        }),
      })),
      done_in_the_last_4_weeks: recent.slice(0, 20).map((w) => ({ day: dayText(w.at), name: w.title, minutes: Math.round(w.seconds / 60), sets: w.exercises.reduce((n, e) => n + e.sets.length, 0) })),
      lifts_fastest_gain_first: gains.slice(0, 20),
    },
    today: {
      day: dayText(now), time: new Date(now).toTimeString().slice(0, 5),
      kcal: kcalOf(food),
      meals: Object.fromEntries((['breakfast', 'lunch', 'snack', 'dinner'] as const).map((meal) => {
        const logs = food.filter((l) => l.meal === meal);
        return [meal, logs.length ? { kcal: kcalOf(logs), foods: logs.flatMap((l) => l.items).slice(0, 20) } : 'Not logged'];
      })),
      water_litres: glassesOn(water, today) * GLASS_LITRES,
      water_goal_litres: (plan?.water.glasses ?? GLASSES) * GLASS_LITRES,
      daily_quests: plan ?? null,
      quests_done: done.map((q) => q.name),
    },
  };
}
