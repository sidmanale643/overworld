export type WorkoutId = 'push' | 'pull' | 'leg';

export type Exercise = {
  id: string;
  name: string;
  /** For the compact barbell on phones. */
  short: string;
  sets: number;
  /** The reps to aim for in each set. */
  low: number;
  high: number;
  /** Seconds between sets. */
  rest: number;
  /** A light weight in kg to begin with, before there is a last time to go by. */
  first: number;
  /** How heavy it is next to the others, in kg. It only sets how tall the plates are drawn. */
  size: number;
};

export type Workout = { id: WorkoutId; name: string; minutes: number; exercises: Exercise[] };

const lift = (id: string, name: string, short: string, sets: number, [low, high]: [number, number], rest: number, first: number, size: number): Exercise =>
  ({ id, name, short, sets, low, high, rest, first, size });

/** In the order they are done: after the last one comes the first again. */
export const WORKOUTS: Workout[] = [
  {
    id: 'push', name: 'Push', minutes: 55,
    exercises: [
      lift('bench', 'Barbell bench press', 'Bench', 4, [6, 8], 150, 20, 62.5),
      lift('overhead', 'Overhead press', 'Overhead', 3, [8, 10], 120, 20, 37.5),
      lift('incline', 'Incline dumbbell press', 'Incline', 3, [8, 12], 90, 7.5, 22),
      lift('lateral', 'Lateral raise', 'Lateral', 3, [12, 15], 60, 5, 8),
      lift('triceps', 'Triceps pushdown', 'Triceps', 3, [10, 12], 60, 10, 25),
    ],
  },
  {
    id: 'pull', name: 'Pull', minutes: 55,
    exercises: [
      lift('row', 'Barbell row', 'Row', 4, [6, 8], 150, 20, 60),
      lift('pulldown', 'Lat pulldown', 'Pulldown', 3, [10, 12], 90, 25, 55),
      lift('cable', 'Seated cable row', 'Cable', 3, [10, 12], 90, 20, 50),
      lift('face', 'Face pull', 'Face', 3, [12, 15], 60, 7.5, 15),
      lift('curl', 'Dumbbell curl', 'Curl', 3, [10, 12], 60, 5, 14),
    ],
  },
  {
    id: 'leg', name: 'Leg', minutes: 65,
    exercises: [
      lift('squat', 'Back squat', 'Squat', 4, [6, 8], 180, 20, 90),
      lift('deadlift', 'Romanian deadlift', 'Deadlift', 3, [8, 10], 120, 20, 80),
      lift('press', 'Leg press', 'Press', 3, [10, 12], 120, 40, 140),
      lift('legcurl', 'Leg curl', 'Leg curl', 3, [8, 12], 90, 15, 35),
      lift('calf', 'Standing calf raise', 'Calf', 4, [12, 15], 60, 20, 60),
    ],
  },
];

export const titleOf = (w: Workout) => `${w.name} Day`;
export const setCount = (w: Workout) => w.exercises.reduce((n, e) => n + e.sets, 0);

/* Plate height by weight, as a share of the tallest plate. The heaviest lift in a workout gets the tallest one.
   The points are the design's five Push plates; weights in between are read off the line that joins them. */
const HEIGHTS: [weight: number, height: number][] = [
  [0, 50 / 230], [8 / 62.5, 74 / 230], [22 / 62.5, 140 / 230], [25 / 62.5, 152 / 230], [37.5 / 62.5, 184 / 230], [1, 1],
];

export function plateHeights(exercises: Exercise[]): number[] {
  const heaviest = Math.max(...exercises.map((e) => e.size));
  return exercises.map(({ size }) => {
    const share = size / heaviest;
    const i = Math.max(1, HEIGHTS.findIndex(([w]) => share <= w));
    const [w0, h0] = HEIGHTS[i - 1];
    const [w1, h1] = HEIGHTS[i];
    return Number((h0 + ((share - w0) / (w1 - w0)) * (h1 - h0)).toFixed(4));
  });
}
