import { kilos, strength } from '../workout/past';
import type { Exercise, Lift, Workout, WorkoutSet } from './data';

/* The workout's rules, with no React in them. Times are whole seconds since the workout began. */
export type Rest = { endsAt: number; total: number };
export type State = {
  exercises: Exercise[];
  current: number;
  rest: Rest | null;
  lastDone: { exercise: number; set: number } | null;
  finishedAt: number | null;
};
export type Field = 'kg' | 'reps';
export type Action =
  | { type: 'done'; now: number }
  | { type: 'undo'; exercise: number; set: number }
  | { type: 'step'; field: Field; by: 1 | -1 }
  | { type: 'type'; field: Field; value: number }
  | { type: 'choose'; exercise: number }
  | { type: 'next' }
  | { type: 'addSet' }
  | { type: 'skipExercise'; now: number }
  | { type: 'startRest'; now: number }
  | { type: 'moreRest' }
  | { type: 'skipRest' }
  | { type: 'finish'; now: number }
  | { type: 'keepGoing' };

export const MAX_SETS = 8;
export const LIMITS = { kg: { step: 2.5, min: 0, max: 400 }, reps: { step: 1, min: 1, max: 50 } };
const MAX_REST = 9 * 60 + 59;

export const start = ({ exercises }: Workout): State => ({ exercises, current: 0, rest: null, lastDone: null, finishedAt: null });

export const activeSet = (e: Exercise) => e.sets.findIndex((s) => !s.done);
export const allSets = (s: State) => s.exercises.flatMap((e) => e.sets);
export const lifted = (s: State) => allSets(s).reduce((sum, x) => sum + (x.done ? x.kg * x.reps : 0), 0);

/** The next exercise with sets to do, going round to earlier ones at the end. -1 when there is none. */
export function nextExercise(exercises: Exercise[], from: number) {
  for (let i = 1; i <= exercises.length; i++) {
    const at = (from + i) % exercises.length;
    if (at !== from && !exercises[at].skipped && activeSet(exercises[at]) >= 0) return at;
  }
  return -1;
}

/** The latest set today that beat every set before it, and the set it beat. The first time has nothing to beat. */
export function record(e: Exercise): { set: number; lift: Lift; beat: Lift } | null {
  if (!e.best) return null;
  let best = e.best;
  let found = null;
  e.sets.forEach((s, i) => {
    if (!s.done || strength(s) <= strength(best)) return;
    found = { set: i, lift: s, beat: best };
    best = s;
  });
  return found;
}

const only = (s: State, a: { field: Field }, value: number) => {
  const at = activeSet(s.exercises[s.current]);
  return { ...s, exercises: patch(s, s.current, { sets: s.exercises[s.current].sets.map((x, i) => (i === at ? { ...x, [a.field]: value } : x)) }) };
};
const patch = (s: State, at: number, change: Partial<Exercise>) => s.exercises.map((e, i) => (i === at ? { ...e, ...change } : e));

function moveOn(s: State, now: number): State {
  const next = nextExercise(s.exercises, s.current);
  return next < 0 ? { ...s, rest: null, finishedAt: now } : { ...s, current: next };
}

export function reducer(s: State, a: Action): State {
  const e = s.exercises[s.current];
  const at = activeSet(e);
  switch (a.type) {
    case 'done': {
      if (at < 0) return s;
      // Later sets follow the weight that was just lifted.
      const sets = e.sets.map((x, i): WorkoutSet => (i === at ? { ...x, done: true } : i > at ? { ...x, kg: e.sets[at].kg } : x));
      const after: State = {
        ...s,
        exercises: patch(s, s.current, { sets, skipped: false }),
        rest: { endsAt: a.now + e.rest, total: e.rest },
        lastDone: { exercise: s.current, set: at },
      };
      return at < sets.length - 1 ? after : moveOn(after, a.now);
    }
    case 'step': {
      if (at < 0) return s;
      const { step, min, max } = LIMITS[a.field];
      // Land on whole steps, so that 8 kg goes up to 10 and not to 10.5.
      const from = e.sets[at][a.field] / step;
      const value = Math.min(max, Math.max(min, (a.by > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1) * step));
      return only(s, a, value);
    }
    case 'type': {
      const { min, max } = LIMITS[a.field];
      return only(s, a, Math.min(max, Math.max(min, a.value)));
    }
    case 'undo': {
      const sets = s.exercises[a.exercise].sets.map((x, i) => (i === a.set ? { ...x, done: false } : x));
      return { ...s, exercises: patch(s, a.exercise, { sets }), current: a.exercise, rest: null, lastDone: null };
    }
    case 'choose':
      return { ...s, current: a.exercise };
    case 'next': {
      const next = nextExercise(s.exercises, s.current);
      return next < 0 ? s : { ...s, current: next };
    }
    case 'addSet': {
      if (e.sets.length >= MAX_SETS) return s;
      const { kg, reps } = e.sets[e.sets.length - 1];
      const set = { id: `${e.id}-${e.sets.length + 1}`, kg, reps, done: false };
      return { ...s, exercises: patch(s, s.current, { sets: [...e.sets, set], skipped: false }) };
    }
    case 'skipExercise':
      return moveOn({ ...s, exercises: patch(s, s.current, { skipped: true }) }, a.now);
    case 'startRest':
      return { ...s, rest: { endsAt: a.now + e.rest, total: e.rest } };
    case 'moreRest': {
      if (!s.rest) return s;
      const more = Math.min(15, MAX_REST - s.rest.total);
      return { ...s, rest: { endsAt: s.rest.endsAt + more, total: s.rest.total + more } };
    }
    case 'skipRest':
      return { ...s, rest: null };
    case 'finish':
      return { ...s, rest: null, finishedAt: a.now };
    case 'keepGoing': {
      if (at >= 0 && !e.skipped) return { ...s, finishedAt: null };
      const next = nextExercise(s.exercises, s.current);
      const to = next >= 0 ? next : s.exercises.findIndex((x) => activeSet(x) >= 0);
      return to < 0 ? s : { ...s, finishedAt: null, current: to, exercises: patch(s, to, { skipped: false }) };
    }
  }
}

export function clock(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
// Non-breaking spaces keep a lift on one line.
export const lift = ({ kg, reps }: Lift) => `${kilos(kg)}\u00a0kg\u00a0×\u00a0${reps}`;
