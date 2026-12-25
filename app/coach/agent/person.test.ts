import { describe, expect, test } from 'vitest';
import { foodSummary, trainingSummary, type FoodRow, type WorkoutRow } from './person';

const food = (meal: string, name: string, kcal: number, protein: number | null): FoodRow =>
  ({ meal, name, portion: '1 bowl', amount: 1, kcal, protein, carbs: protein, fat: protein });
const workout = (finished_at: string, kg: number, reps: number, more: object[] = []): WorkoutRow =>
  ({ title: 'Push', seconds: 3000, finished_at, exercises: [{ name: 'Bench press', sets: [{ type: 'warmup', kg: 200, reps: 5 }, { kg, reps, at: 1 }] }, ...more] as WorkoutRow['exercises'] });

describe('foodSummary', () => {
  test('an empty day has no made-up meals', () => {
    expect(foodSummary([], 0)).toEqual({
      meals: { breakfast: 'Not logged', lunch: 'Not logged', snack: 'Not logged', dinner: 'Not logged' }, water_litres: 0, water_goal_litres: 2.5,
    });
  });

  test('adds up each meal and the day', () => {
    const { meals, day_so_far, water_litres } = foodSummary([food('lunch', 'Dal', 200, 10), food('lunch', 'Rice', 250, 5), food('dinner', 'Poha', 300, 6)], 3);
    expect(meals.lunch).toMatchObject({ kcal: 450, protein_g: 15 });
    expect(day_so_far).toMatchObject({ kcal: 750, protein_g: 21 });
    expect(water_litres).toBe(0.75);
  });

  test('does not add up protein when a food has none', () => {
    expect(foodSummary([food('lunch', 'Dal', 200, 10), food('lunch', 'Roti', 120, null)], 0).day_so_far).toMatchObject({ kcal: 320, protein_g: 'Not known for every food' });
  });
});

describe('trainingSummary', () => {
  test('no workouts, no progress', () => {
    expect(trainingSummary([], 'Asia/Kolkata')).toEqual({ workouts: [], progress: [] });
  });

  test('compares the first and latest best sets, without warm-ups', () => {
    const { progress } = trainingSummary([workout('2026-12-20T12:00:00Z', 60, 10), workout('2026-12-01T12:00:00Z', 60, 5)], 'Asia/Kolkata');
    expect(progress).toEqual([{
      name: 'Bench press', times_trained: 2, gain_percent: 14,
      first_best_set: { date: '2026-12-01', kg: 60, reps: 5 }, latest_best_set: { date: '2026-12-20', kg: 60, reps: 10 },
    }]);
  });

  test('puts the fastest gain first and leaves out lifts done once or without weight', () => {
    const more = (kg: number) => [{ name: 'Squat', sets: [{ kg, reps: 5 }] }, { name: 'Pull-up', sets: [{ reps: 8 }] }];
    const { progress } = trainingSummary([
      workout('2026-12-20T12:00:00Z', 60, 5, [...more(100), { name: 'Curl', sets: [{ kg: 10, reps: 10 }] }]), workout('2026-12-01T12:00:00Z', 60, 5, more(80)),
    ], 'Asia/Kolkata');
    expect(progress.map((p) => [p.name, p.gain_percent])).toEqual([['Squat', 25], ['Bench press', 0]]);
  });

  test('uses the person\'s own date', () => {
    expect(trainingSummary([workout('2026-12-24T20:00:00Z', 62.5, 5)], 'Asia/Kolkata').workouts[0]).toMatchObject({ date: '2026-12-25', minutes: 50, lifted_kg: 1312.5 });
  });
});
