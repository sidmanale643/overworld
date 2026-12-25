import { describe, expect, test } from 'vitest';
import { addDays, dateText, dayOf, isTimeZone, weekAt, weekday, weekOf } from './weeks';

const at = (iso: string) => Date.parse(iso);

describe('dayOf', () => {
  test('is the calendar date where the person is', () => {
    // 20:00 UTC on Christmas Eve is already Christmas in India, and still Christmas Eve in New York.
    const moment = at('2026-12-24T20:00:00Z');
    expect(dateText(dayOf(moment, 'Asia/Kolkata'))).toBe('2026-12-25');
    expect(dateText(dayOf(moment, 'America/New_York'))).toBe('2026-12-24');
    expect(dateText(dayOf(moment, 'UTC'))).toBe('2026-12-24');
  });

  test('two moments on the same day give the same number', () => {
    expect(dayOf(at('2026-12-25T00:10:00+05:30'), 'Asia/Kolkata')).toBe(dayOf(at('2026-12-25T23:50:00+05:30'), 'Asia/Kolkata'));
  });
});

describe('weeks', () => {
  test('start on Monday', () => {
    const friday = dayOf(at('2026-12-25T12:00:00Z'), 'UTC');
    expect(weekday(friday)).toBe(5);
    expect(dateText(weekOf(friday))).toBe('2026-12-21');
    expect(weekday(weekOf(friday))).toBe(1);
  });

  test('Sunday is the last day of the week, not the first', () => {
    const sunday = dayOf(at('2026-12-27T12:00:00Z'), 'UTC');
    expect(weekday(sunday)).toBe(7);
    expect(dateText(weekOf(sunday))).toBe('2026-12-21');
  });

  test('late Sunday night in India is still that week, though it is Sunday afternoon in UTC', () => {
    expect(dateText(weekAt(at('2026-12-27T23:30:00+05:30'), 'Asia/Kolkata'))).toBe('2026-12-21');
    expect(dateText(weekAt(at('2026-12-28T00:30:00+05:30'), 'Asia/Kolkata'))).toBe('2026-12-28');
  });

  test('are not thrown off by a clock change', () => {
    // Europe moves its clocks back on 25 October 2026, and the US on 1 November.
    for (const zone of ['Europe/London', 'America/New_York']) {
      const weeks = ['2026-10-20T09:00:00Z', '2026-10-27T09:00:00Z', '2026-11-03T09:00:00Z'].map((t) => weekAt(at(t), zone));
      expect(weeks.map(dateText)).toEqual(['2026-10-19', '2026-10-26', '2026-11-02']);
      expect(weeks[1] - weeks[0]).toBe(weeks[2] - weeks[1]);
    }
  });

  test('addDays steps whole calendar days', () => {
    const day = dayOf(at('2026-10-24T12:00:00Z'), 'Europe/London');
    expect(dateText(addDays(day, 1))).toBe('2026-10-25');
    expect(dateText(addDays(day, 2))).toBe('2026-10-26');
    expect(dateText(addDays(day, -7))).toBe('2026-10-17');
  });
});

test('isTimeZone', () => {
  expect(isTimeZone('Asia/Kolkata')).toBe(true);
  expect(isTimeZone('UTC')).toBe(true);
  expect(isTimeZone('Mars/Olympus_Mons')).toBe(false);
});
