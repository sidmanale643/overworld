import { isWorkingSet, SET_TYPES, setType, type LoggedExercise, type LoggedSet, type SetType } from './types';

/* Reads the exercises of a saved workout, from the browser or the database, without trusting them. Workouts saved
   before sets had a type are plain { kg, reps } sets, and still read as working sets. Anything that is not a number,
   or is below zero, is dropped, and so is a set with nothing left in it. */

const object = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const amount = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : undefined);
const whole = (x: unknown) => {
  const n = amount(x);
  return n === undefined ? undefined : Math.round(n);
};

function readSet(x: unknown): LoggedSet | null {
  if (!object(x)) return null;
  const set: LoggedSet = {};
  if (typeof x.type === 'string' && x.type !== 'working' && SET_TYPES.includes(x.type as SetType)) set.type = x.type as SetType;
  const kg = amount(x.kg);
  const reps = whole(x.reps);
  const seconds = whole(x.seconds);
  const meters = amount(x.meters);
  const at = whole(x.at);
  if (kg !== undefined) set.kg = kg;
  if (reps !== undefined) set.reps = reps;
  if (seconds !== undefined) set.seconds = seconds;
  if (meters !== undefined) set.meters = meters;
  if (at !== undefined) set.at = at;
  return reps !== undefined || seconds !== undefined || meters !== undefined ? set : null;
}

export function readExercises(x: unknown): LoggedExercise[] {
  if (!Array.isArray(x)) return [];
  return x.flatMap((e): LoggedExercise[] => {
    if (!object(e) || typeof e.name !== 'string' || !e.name.trim() || !Array.isArray(e.sets)) return [];
    const sets = e.sets.map(readSet).filter((s): s is LoggedSet => s !== null);
    const exercise: LoggedExercise = { name: e.name.trim(), sets };
    if (typeof e.id === 'string' && e.id) exercise.id = e.id;
    return [exercise];
  });
}

/** The sets that count towards progress and records. */
export const workingSets = (e: LoggedExercise) => e.sets.filter((s) => isWorkingSet(setType(s)));

/** Kilos moved, weight times reps over every set. Bodyweight and timed sets add nothing. */
export const volumeKg = (exercises: LoggedExercise[]) =>
  exercises.reduce((sum, e) => sum + e.sets.reduce((n, s) => n + (s.kg ?? 0) * (s.reps ?? 0), 0), 0);
