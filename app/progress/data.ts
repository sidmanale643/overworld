import { dayOf, type QuestId, type QuestLog, type WorkoutLog } from '../history/store';
import type { Words } from '../words/dictionary';
import { bestSet, setsText, strength, type Lift } from '../workout/past';

/* Works out the street, the stats and the charts from what the person logged. Days are midnights on their own clock. */

export type Range = '4w' | '12w' | '12m';
export const RANGES: Range[] = ['4w', '12w', '12m'];

export const QUESTS: QuestId[] = ['train', 'water', 'park', 'food'];
export const FLOORS: Record<QuestId, number> = { train: 4, water: 1, park: 1, food: 1 };
export const FLOORS_PER_DAY = 7;
export const DAY_FLOOR_XP = 25;

export type Day = {
  date: number;
  /** 'empty' is a plot with no house: the person had not started yet. */
  state: 'empty' | 'past' | 'today' | 'future';
  done: QuestId[];
  xp: number;
  workouts: WorkoutLog[];
};
export type Week = { start: number; days: Day[]; current: boolean };
export type Month = { index: number; /** Of the year, from 0. */ month: number; days: Day[]; current: boolean };
export type Street = { weeks: Week[]; months: Month[] };

const MONTHS_SHOWN = 12;

/** This month and the eleven before it, in whole weeks from Monday. */
export function buildStreet(quests: QuestLog[], workouts: WorkoutLog[], today: number): Street {
  const byDay = <T extends { at: number }>(logs: T[]) => Map.groupBy(logs, (l) => dayOf(l.at));
  const [questsOn, workoutsOn] = [byDay(quests), byDay(workouts)];
  const began = Math.min(today, ...questsOn.keys(), ...workoutsOn.keys());

  const now = new Date(today);
  const monthStart = (back: number) => new Date(now.getFullYear(), now.getMonth() - back, 1);
  const first = monthStart(MONTHS_SHOWN - 1);
  const mondayBy = (first.getDay() + 6) % 7;
  // Counted in calendar days, because the clocks change in some places.
  const dayAt = (i: number) => new Date(first.getFullYear(), first.getMonth(), 1 - mondayBy + i).getTime();

  const weeks: Week[] = [];
  for (let w = 0; dayAt(w * 7) <= today; w++) {
    const days = Array.from({ length: 7 }, (_, d): Day => {
      const date = dayAt(w * 7 + d);
      const kept = questsOn.get(date) ?? [];
      return {
        date,
        state: date > today ? 'future' : date === today ? 'today' : date < began ? 'empty' : 'past',
        done: QUESTS.filter((q) => kept.some((k) => k.quest === q)),
        xp: kept.reduce((sum, q) => sum + q.xp, 0),
        workouts: workoutsOn.get(date) ?? [],
      };
    });
    weeks.push({ start: days[0].date, days, current: days.some((d) => d.state === 'today') });
  }

  const all = weeks.flatMap((w) => w.days);
  const months = Array.from({ length: MONTHS_SHOWN }, (_, index): Month => {
    const [from, to] = [monthStart(MONTHS_SHOWN - 1 - index), monthStart(MONTHS_SHOWN - 2 - index)];
    return {
      index, month: from.getMonth(), current: index === MONTHS_SHOWN - 1,
      days: all.filter((d) => d.date >= from.getTime() && d.date < to.getTime()),
    };
  });
  return { weeks, months };
}

export const isBuilt = (d: Day) => d.state === 'past' || d.state === 'today';
export const isFull = (d: Day) => d.done.length === QUESTS.length;

export const weekName = ({ t, date }: Words, week: Week) => (week.current ? t('today.week') : date(week.start));

export const weeksIn = ({ weeks }: Street, range: Range) => (range === '4w' ? weeks.slice(-4) : range === '12w' ? weeks.slice(-12) : weeks);
const daysIn = (street: Street, range: Range) => (range === '12m' ? street.months.flatMap((m) => m.days) : weeksIn(street, range).flatMap((w) => w.days));

export type Tally = Record<QuestId, number> & { xp: number; full: number };
export function tally(days: Day[]): Tally {
  const count = (q: QuestId) => days.filter((d) => d.done.includes(q)).length;
  return {
    train: count('train'), water: count('water'), park: count('park'), food: count('food'),
    xp: days.reduce((sum, d) => sum + d.xp, 0),
    full: days.filter(isFull).length,
  };
}

/* A month is one house. Its floors go to the quests that earned them. */
export const MONTH_FLOOR_XP = 250;
export const MONTH_FLOORS = 12;
export function monthFloors(t: Tally): QuestId[] {
  const total = Math.min(MONTH_FLOORS, Math.floor(t.xp / MONTH_FLOOR_XP));
  const weight = QUESTS.reduce((sum, q) => sum + t[q] * FLOORS[q], 0);
  const share = QUESTS.map((q) => {
    const exact = weight ? (t[q] * FLOORS[q] * total) / weight : 0;
    return { q, whole: Math.floor(exact), rest: exact % 1 };
  });
  let left = total - share.reduce((sum, s) => sum + s.whole, 0);
  for (const s of [...share].sort((a, b) => b.rest - a.rest)) if (left-- > 0) s.whole += 1;
  return share.flatMap((s) => Array<QuestId>(s.whole).fill(s.q));
}

export function statsFor({ t, number }: Words, street: Street, range: Range): { value: string; label: string }[] {
  const days = daysIn(street, range);
  const sum = tally(days);
  const workouts = days.reduce((sum, d) => sum + d.workouts.length, 0);
  return [
    { value: number(sum.xp), label: t('progress.xpEarned') },
    { value: number(workouts), label: t('progress.workouts', { n: workouts }) },
    { value: t('count.days', { n: sum.full }), label: t('progress.fullDays') },
  ];
}

/* What the page says about a chosen house. */
export type Detail = { title: string; body: string };
const list = (t: Words['t'], parts: string[]) => (parts.length < 2 ? parts.join('') : t('and', { list: parts.slice(0, -1).join(', '), last: parts[parts.length - 1] }));

export function describeDay({ t, name, day }: Words, d: Day): Detail {
  const title = d.state === 'today' ? t('past.today', { date: day(d.date) }) : day(d.date);
  if (d.state === 'future') return { title, body: t('progress.toCome') };
  if (d.state === 'empty') return { title, body: t('progress.before') };
  const names: Record<QuestId, string> = {
    train: d.workouts[0] ? name(d.workouts[0].title) : t('nav.workout').toLowerCase(),
    water: t('progress.water').toLowerCase(), park: t('progress.park').toLowerCase(), food: t('progress.dinner').toLowerCase(),
  };
  const text = list(t, d.done.map((q) => names[q]));
  const body = text ? `${text[0].toUpperCase()}${text.slice(1)}` : t(d.state === 'today' ? 'progress.nothingYet' : 'progress.nothing');
  return { title: t(isFull(d) ? 'progress.dayXpAll' : 'progress.dayXp', { day: title, xp: d.xp }), body };
}

function describeMany({ t }: Words, title: string, days: Day[]): Detail {
  if (days.every((d) => d.state === 'empty')) return { title, body: t('progress.before') };
  const { xp, train, water, park, food } = tally(days);
  return { title: t('progress.dayXp', { day: title, xp }), body: t('progress.sum', { n: train, water, park, dinner: food }) };
}
export const describeWeek = (w: Words, week: Week) => describeMany(w, week.current ? w.t('today.week') : w.t('progress.weekOf', { date: w.date(week.start) }), week.days);
const monthTitle = ({ t, calendar }: Words, m: Month) => (m.current ? t('progress.monthSoFar', { month: calendar.months[m.month] }) : calendar.months[m.month]);
export const describeMonth = (w: Words, m: Month) => describeMany(w, monthTitle(w, m), m.days);

/* Lifts. A set is worth its estimated one-rep max. */
export type Point = { at: number; label: string; value: number; set: string };

/** The lifts done in these weeks or months, the ones done most often first. */
export function liftsIn(street: Street, range: Range): string[] {
  const times = new Map<string, number>();
  for (const d of daysIn(street, range)) {
    for (const w of d.workouts) for (const e of w.exercises) if (e.sets.some((x) => strength(x) > 0)) times.set(e.name, (times.get(e.name) ?? 0) + 1);
  }
  return [...times].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

/** The best set of each day, or of each month over a year. */
export function liftPoints({ number, date, calendar }: Words, street: Street, range: Range, name: string): Point[] {
  const bestOf = (days: Day[]) => bestSet(days.flatMap((d) => d.workouts).flatMap((w) => w.exercises).filter((e) => e.name === name).flatMap((e) => e.sets));
  const point = (best: Lift | null, at: number, label: string): Point[] => (best && strength(best) > 0 ? [{ at, label, value: strength(best), set: setsText([best], number) }] : []);
  if (range === '12m') return street.months.flatMap((m) => point(bestOf(m.days), m.index, calendar.shortMonths[m.month]));
  return daysIn(street, range).flatMap((d) => point(bestOf([d]), d.date, date(d.date)));
}

export type Bar = { label: string; title: string; value: number };
const lifted = (days: Day[]) => Math.round(days.flatMap((d) => d.workouts).flatMap((w) => w.exercises).flatMap((e) => e.sets).reduce((sum, x) => sum + x.kg * x.reps, 0));
export function liftedBars(w: Words, street: Street, range: Range): Bar[] {
  if (range === '12m') return street.months.map((m) => ({ label: w.calendar.shortMonths[m.month], title: monthTitle(w, m), value: lifted(m.days) }));
  return weeksIn(street, range).map((week) => ({
    label: weekName(w, week), title: week.current ? w.t('progress.weekSoFar') : w.t('progress.weekOf', { date: w.date(week.start) }), value: lifted(week.days),
  }));
}
