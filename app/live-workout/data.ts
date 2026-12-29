import type { WorkoutLog } from '../history/store';
import { plateHeights, titleOf, type Workout as Plan, type WorkoutId } from '../workout/data';
import { bestEver, goalFor, lastTime, type Lift } from '../workout/past';

export type { Lift };
export type WorkoutSet = Lift & { id: string; last?: Lift; done: boolean };
export type Exercise = {
  id: string;
  name: string;
  short: string; // for the compact barbell on phones
  target: string;
  best: Lift | null; // best set before today, if there was one
  rest: number; // seconds
  plate: number; // plate height on the barbell, heavier lifts are taller
  skipped: boolean;
  sets: WorkoutSet[];
};
export type Workout = { day: WorkoutId; title: string; exercises: Exercise[] };

const TALLEST = 147;

/** The workout with today's sets still to do, going by what was lifted last time. */
export function prepare(plan: Plan, logs: WorkoutLog[]): Workout {
  const heights = plateHeights(plan.exercises);
  return {
    day: plan.id,
    title: titleOf(plan),
    exercises: plan.exercises.map((e, i) => {
      const last = lastTime(logs, e.name);
      return {
        id: e.id, name: e.name, short: e.short, target: `${e.low}–${e.high}`, rest: e.rest,
        best: bestEver(logs, e.name), plate: Math.round(TALLEST * heights[i]), skipped: false,
        sets: goalFor(e, last).map((goal, n) => ({ ...goal, id: `${e.id}-${n + 1}`, last: last?.[n], done: false })),
      };
    }),
  };
}
