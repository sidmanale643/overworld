import { describe, expect, test } from 'vitest';
import { fromKg, roundTo, showWeight, toKg, weightStep } from './units';

describe('weightStep', () => {
  test('plate-loaded bars and cables go up by the smallest pair of plates', () => {
    expect(weightStep('barbell')).toBe(2.5);
    expect(weightStep('ez_bar')).toBe(2.5);
    expect(weightStep('smith_machine')).toBe(2.5);
    expect(weightStep('cable')).toBe(2.5);
    expect(weightStep('other', 'plate_loaded')).toBe(2.5);
  });

  test('dumbbells and kettlebells go up a pair at a time', () => {
    expect(weightStep('dumbbell')).toBe(2);
    expect(weightStep('kettlebell')).toBe(2);
  });

  test('machines and anything on a pin move a whole plate', () => {
    expect(weightStep('machine')).toBe(5);
    expect(weightStep('cable', 'pin_loaded')).toBe(5);
  });

  test('lb steps', () => {
    expect(weightStep('barbell', 'free_weight', 'lb')).toBe(5);
    expect(weightStep('dumbbell', 'free_weight', 'lb')).toBe(5);
    expect(weightStep('machine', 'pin_loaded', 'lb')).toBe(10);
  });
});

describe('roundTo', () => {
  test('rounds to the nearest step', () => {
    expect(roundTo(63.4, 2.5)).toBe(62.5);
    expect(roundTo(63.8, 2.5)).toBe(65);
    expect(roundTo(23, 2)).toBe(24);
  });

  test('leaves no float dust', () => {
    expect(roundTo(0.1 * 3, 0.1)).toBe(0.3);
  });

  test('a step of zero or less leaves the value alone', () => {
    expect(roundTo(61.3, 0)).toBe(61.3);
    expect(roundTo(61.3, -1)).toBe(61.3);
  });
});

describe('kg and lb', () => {
  test('go there and back', () => {
    expect(fromKg(100, 'lb')).toBeCloseTo(220.462, 3);
    expect(toKg(fromKg(62.5, 'lb'), 'lb')).toBeCloseTo(62.5, 9);
    expect(toKg(80, 'kg')).toBe(80);
  });

  test('showWeight', () => {
    expect(showWeight(62.5)).toBe('62.5 kg');
    expect(showWeight(60)).toBe('60 kg');
    expect(showWeight(62.5, 'lb')).toBe('137.8 lb');
  });
});
