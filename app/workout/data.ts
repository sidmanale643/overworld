export type Exercise = {
  name: string;
  sets: number;
  reps: string;
  /** Last time: the weight in kg, and the reps in each set. */
  kg: number;
  last: number[];
};

export type Workout = {
  id: 'push' | 'pull' | 'leg';
  name: string;
  minutes: number;
  exercises: Exercise[];
};

/* The best sets, and the kilos lifted each week, agree with the progress page. */
export const WORKOUTS: Workout[] = [
  {
    id: 'push', name: 'Push', minutes: 55,
    exercises: [
      { name: 'Barbell bench press', sets: 4, reps: '6–8', kg: 62.5, last: [8, 7, 6, 6] },
      { name: 'Overhead press', sets: 3, reps: '8–10', kg: 37.5, last: [10, 9, 8] },
      { name: 'Incline dumbbell press', sets: 3, reps: '8–12', kg: 22, last: [12, 11, 10] },
      { name: 'Lateral raise', sets: 3, reps: '12–15', kg: 8, last: [15, 14, 13] },
      { name: 'Triceps pushdown', sets: 3, reps: '10–12', kg: 25, last: [12, 11, 10] },
    ],
  },
  {
    id: 'pull', name: 'Pull', minutes: 55,
    exercises: [
      { name: 'Barbell row', sets: 4, reps: '6–8', kg: 60, last: [8, 8, 7, 6] },
      { name: 'Lat pulldown', sets: 3, reps: '10–12', kg: 55, last: [12, 11, 10] },
      { name: 'Seated cable row', sets: 3, reps: '10–12', kg: 50, last: [12, 11, 10] },
      { name: 'Face pull', sets: 3, reps: '12–15', kg: 15, last: [15, 14, 12] },
      { name: 'Dumbbell curl', sets: 3, reps: '10–12', kg: 14, last: [12, 11, 10] },
    ],
  },
  {
    id: 'leg', name: 'Leg', minutes: 65,
    exercises: [
      { name: 'Back squat', sets: 4, reps: '6–8', kg: 90, last: [8, 7, 7, 7] },
      { name: 'Romanian deadlift', sets: 3, reps: '8–10', kg: 80, last: [10, 9, 8] },
      { name: 'Leg press', sets: 3, reps: '10–12', kg: 140, last: [12, 11, 10] },
      { name: 'Leg curl', sets: 3, reps: '8–12', kg: 35, last: [11, 10, 9] },
      { name: 'Standing calf raise', sets: 4, reps: '12–15', kg: 60, last: [15, 14, 13, 12] },
    ],
  },
];

export const setCount = (w: Workout) => w.exercises.reduce((n, e) => n + e.sets, 0);

/* Plate height by weight, as a share of the tallest plate. The heaviest lift in a workout gets the tallest one.
   The points are the design's five Push plates; weights in between are read off the line that joins them. */
const HEIGHTS: [weight: number, height: number][] = [
  [0, 50 / 230], [8 / 62.5, 74 / 230], [22 / 62.5, 140 / 230], [25 / 62.5, 152 / 230], [37.5 / 62.5, 184 / 230], [1, 1],
];

export function plateHeights(exercises: Exercise[]): number[] {
  const heaviest = Math.max(...exercises.map((e) => e.kg));
  return exercises.map(({ kg }) => {
    const share = kg / heaviest;
    const i = Math.max(1, HEIGHTS.findIndex(([w]) => share <= w));
    const [w0, h0] = HEIGHTS[i - 1];
    const [w1, h1] = HEIGHTS[i];
    return Number((h0 + ((share - w0) / (w1 - w0)) * (h1 - h0)).toFixed(4));
  });
}
