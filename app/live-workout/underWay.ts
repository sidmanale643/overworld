import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { dayOf, workoutLogs, type WorkoutLog } from '../history/store';
import type { Workout } from './data';
import type { State } from './workout';

/* The workout that is going on. It is kept in this browser until it is finished or thrown away, so that a reload or a
   look at another page does not lose the sets that were done. */

export type UnderWay = { workout: Workout; state: State; startedAt: number };

export const anyDone = (state: State) => state.exercises.some((e) => e.sets.some((x) => x.done));

/** How it goes into the history: the sets that were done, after so many seconds. The same workout always has the same id. */
export function logOf({ workout, state, startedAt }: UnderWay, seconds: number): WorkoutLog {
  return {
    id: startedAt, at: startedAt + seconds * 1000, title: workout.title, seconds,
    exercises: state.exercises
      .map((e) => ({ name: e.name, sets: e.sets.filter((x) => x.done).map(({ kg, reps }) => ({ kg, reps })) }))
      .filter((e) => e.sets.length > 0),
  };
}

const KEY = 'overworld.live-workout';
const watchers = new Set<() => void>();

const read = () => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
function write(text: string | null) {
  try {
    if (text) window.localStorage.setItem(KEY, text);
    else window.localStorage.removeItem(KEY);
  } catch { /* Full, or not allowed: it lasts until the page is left. */ }
  watchers.forEach((tell) => tell());
}

type Kept = UnderWay & { /** When it was last changed. */ at: number };
function parse(text: string | null): Kept | null {
  try {
    const kept = JSON.parse(text ?? 'null') as Kept | null;
    return kept?.state?.exercises && kept.workout?.title && kept.startedAt && kept.at ? kept : null;
  } catch {
    return null;
  }
}
const isToday = (kept: Kept) => dayOf(kept.startedAt) === dayOf(Date.now());

export const loadUnderWay = () => {
  const kept = parse(read());
  return kept && isToday(kept) && anyDone(kept.state) ? kept : null;
};
export const keepUnderWay = (now: UnderWay) => write(JSON.stringify({ ...now, at: Date.now() } satisfies Kept));
export const dropUnderWay = () => write(null);

/** Another workout is starting, or this one was left on an earlier day: what was done in it goes into the history. */
export function closeUnderWay() {
  const kept = parse(read());
  if (kept && anyDone(kept.state) && kept.state.finishedAt === null) workoutLogs.save(logOf(kept, Math.round((kept.at - kept.startedAt) / 1000)));
  if (kept) dropUnderWay();
}

function watch(tell: () => void) {
  watchers.add(tell);
  window.addEventListener('storage', tell);
  return () => {
    watchers.delete(tell);
    window.removeEventListener('storage', tell);
  };
}
/** One that can be gone on with today, so with a set done. Null when there is none, or when it is not known yet. */
export function useUnderWay(): UnderWay | null {
  const text = useSyncExternalStore(watch, read, () => null);
  const kept = useMemo(() => parse(text), [text]);
  const old = !!kept && !isToday(kept);
  useEffect(() => { if (old) closeUnderWay(); }, [old]);
  return kept && !old && anyDone(kept.state) && kept.state.finishedAt === null ? kept : null;
}
