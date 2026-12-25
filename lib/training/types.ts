/* The words the training code shares: what kind of set it was, what an exercise is done with, and what a finished
   workout keeps. Weights are always kept in kg. They are turned into lb only to show them. */

/** What a set was for. Only working sets count towards progress and records. */
export type SetType =
  | 'warmup'
  | 'working'
  | 'backoff'
  | 'dropset'
  | 'failure'
  | 'amrap'
  | 'rest_pause'
  | 'cluster';

export const SET_TYPES: readonly SetType[] = ['warmup', 'working', 'backoff', 'dropset', 'failure', 'amrap', 'rest_pause', 'cluster'];

/** A set to failure or for as many reps as possible is still a working set. Warm-ups, back-offs and drops are not. */
export const isWorkingSet = (type: SetType) => type === 'working' || type === 'failure' || type === 'amrap';

/** What an exercise is done with. */
export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'ez_bar'
  | 'smith_machine'
  | 'kettlebell'
  | 'bodyweight'
  | 'band'
  | 'other';

/** How the weight is put on. A machine with a pin goes up in bigger steps than one you load with plates. */
export type Loading = 'free_weight' | 'plate_loaded' | 'pin_loaded' | 'cable' | 'bodyweight' | 'band' | 'other';

/** What a set records: weight and reps, a time and a distance, or only a time. */
export type Tracking = 'strength' | 'cardio' | 'timed';

export type WeightUnit = 'kg' | 'lb';

/** One set that was done. A set that was skipped is not kept. */
export type LoggedSet = {
  /** Left out for a working set. */
  type?: SetType;
  /** Not there for bodyweight, cardio and timed sets. */
  kg?: number;
  reps?: number;
  seconds?: number;
  meters?: number;
  /** When it was ticked off, in milliseconds. */
  at?: number;
};

export type LoggedExercise = {
  /** The exercise in the catalog. Not there for one typed in by hand. */
  id?: string;
  name: string;
  sets: LoggedSet[];
};

export type LoggedWorkout = {
  id: number;
  /** When it was finished, in milliseconds. */
  at: number;
  title: string;
  /** Which of the plan's workouts it was, such as "push". Not there for one made up on the spot. */
  plan?: string;
  seconds: number;
  exercises: LoggedExercise[];
};

export const setType = (set: LoggedSet): SetType => set.type ?? 'working';
