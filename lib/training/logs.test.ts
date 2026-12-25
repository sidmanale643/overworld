import { describe, expect, test } from 'vitest';
import { readExercises, volumeKg, workingSets } from './logs';

describe('readExercises', () => {
  test('workouts saved before sets had a type read as working sets', () => {
    const old = [{ name: 'Deadlift', sets: [{ kg: 80, reps: 5 }, { kg: 85, reps: 3 }] }];
    expect(readExercises(old)).toEqual(old);
    expect(workingSets(readExercises(old)[0])).toHaveLength(2);
  });

  test('keeps the new fields', () => {
    const now = [{
      id: 'barbell_deadlift',
      name: 'Deadlift',
      sets: [
        { type: 'warmup', kg: 40, reps: 8, at: 1_766_650_000_000 },
        { kg: 80, reps: 5 },
        { type: 'amrap', kg: 80, reps: 9 },
      ],
    }, { name: 'Plank', sets: [{ seconds: 60 }] }, { name: 'Row', sets: [{ meters: 2000, seconds: 480 }] }];
    expect(readExercises(now)).toEqual(now);
  });

  test('a working type is left out, as it is the default', () => {
    expect(readExercises([{ name: 'Squat', sets: [{ type: 'working', kg: 90, reps: 6 }] }])).toEqual([
      { name: 'Squat', sets: [{ kg: 90, reps: 6 }] },
    ]);
  });

  test('drops what does not make sense', () => {
    expect(readExercises(null)).toEqual([]);
    expect(readExercises({ name: 'Squat' })).toEqual([]);
    expect(readExercises([
      { name: '   ', sets: [] },
      { sets: [{ kg: 1, reps: 1 }] },
      { name: 'Squat', sets: 'heavy' },
      {
        name: ' Squat ',
        id: 7,
        sets: [
          { kg: -5, reps: 5, type: 'heroic' },
          { kg: 'a lot', reps: 6.6 },
          { kg: 100 },
          { kg: Infinity, reps: 1 },
          'set',
        ],
      },
    ])).toEqual([{ name: 'Squat', sets: [{ reps: 5 }, { reps: 7 }, { reps: 1 }] }]);
  });
});

describe('workingSets', () => {
  test('counts failure and AMRAP sets, but not warm-ups, back-offs or drops', () => {
    const [squat] = readExercises([{
      name: 'Squat',
      sets: ['warmup', 'working', 'failure', 'amrap', 'backoff', 'dropset', 'rest_pause', 'cluster'].map((type) => ({ type, kg: 60, reps: 5 })),
    }]);
    expect(workingSets(squat).map((s) => s.type ?? 'working')).toEqual(['working', 'failure', 'amrap']);
  });
});

test('volumeKg counts every set with a weight', () => {
  expect(volumeKg(readExercises([
    { name: 'Bench', sets: [{ type: 'warmup', kg: 40, reps: 10 }, { kg: 60, reps: 8 }] },
    { name: 'Push-up', sets: [{ reps: 20 }] },
    { name: 'Plank', sets: [{ seconds: 60 }] },
  ]))).toBe(400 + 480);
});
