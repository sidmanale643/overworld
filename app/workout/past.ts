import type { WorkoutLog } from '../history/store';
import { WORKOUTS, titleOf, type Exercise, type Workout } from './data';

/* What the logged workouts say about the next one. The logs come newest first. */

export type Lift = { kg: number; reps: number };

/** Estimated one-rep max, so that weight and reps can be compared as one number. */
export const strength = ({ kg, reps }: Lift) => kg * (1 + reps / 30);

/** The sets of an exercise the last time it was done. */
export const lastTime = (logs: WorkoutLog[], name: string): Lift[] | undefined =>
  logs.flatMap((w) => w.exercises).find((e) => e.name === name && e.sets.length)?.sets;

export const bestSet = (sets: Lift[]): Lift | null =>
  sets.reduce<Lift | null>((best, set) => (best && strength(best) >= strength(set) ? best : set), null);
export const bestEver = (logs: WorkoutLog[], name: string) =>
  bestSet(logs.flatMap((w) => w.exercises).filter((e) => e.name === name).flatMap((e) => e.sets));

/** The one that comes after the last one that was done. */
export function nextWorkout(logs: WorkoutLog[]): Workout {
  const last = logs.map((log) => WORKOUTS.findIndex((w) => titleOf(w) === log.title)).find((i) => i >= 0) ?? -1;
  return WORKOUTS[(last + 1) % WORKOUTS.length];
}

const HEAVIER = 2.5;

/** The sets to aim for: as last time, or heavier once every set reached the top of its range. */
export function goalFor(e: Exercise, last?: Lift[]): Lift[] {
  if (!last?.length) return Array.from({ length: e.sets }, () => ({ kg: e.first, reps: e.low }));
  const top = Math.max(...last.map((x) => x.kg));
  const ready = last.length >= e.sets && last.every((x) => x.kg === top && x.reps >= e.high);
  return Array.from({ length: e.sets }, (_, i) => (
    ready ? { kg: top + HEAVIER, reps: e.low } : { kg: top, reps: Math.min(e.high, Math.max(e.low, last[i]?.reps ?? e.low)) }
  ));
}

export const kilos = (kg: number) => kg.toLocaleString('en-GB', { maximumFractionDigits: 2 });

/** "62.5 kg × 8, 7, 6", or every set with its own weight if they differ. `kg` writes a number in another language. */
export function setsText(sets: Lift[], kg = kilos) {
  const same = sets.every((x) => x.kg === sets[0].kg);
  return same ? `${kg(sets[0].kg)}\u00a0kg × ${sets.map((x) => x.reps).join(', ')}` : sets.map((x) => `${kg(x.kg)}\u00a0kg × ${x.reps}`).join(', ');
}
