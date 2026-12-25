import type { ReactNode } from 'react';
import { volumeKg } from '../../lib/training/logs';
import type { LoggedSet } from '../../lib/training/types';
import { dayOf, type FoodLog, type MealId, type QuestLog, type WorkoutLog } from './store';
import s from './History.module.css';

/** One day of the list: the line that is always seen, and what opens under it. */
export type DayRow = { day: number; sum: string; note: string; body: ReactNode };

const number = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 });
const count = (n: number, one: string) => `${number(n)} ${one}${n === 1 ? '' : 's'}`;
const total = <T,>(list: T[], of: (x: T) => number) => list.reduce((sum, x) => sum + of(x), 0);
const kcal = (logs: FoodLog[]) => Math.round(total(logs, (l) => total(l.items, (i) => i.kcal)));
const time = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const amount = (n: number, portion?: string) => (!portion ? `× ${number(n)}` : n === 1 ? portion : `${number(n)} × ${portion}`);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Newest day first. In a day, the earliest log comes first. */
function byDay<T extends { at: number }>(logs: T[]): [number, T[]][] {
  const days = new Map<number, T[]>();
  for (const log of [...logs].sort((a, b) => a.at - b.at)) {
    const day = dayOf(log.at);
    days.set(day, [...(days.get(day) ?? []), log]);
  }
  return [...days].sort(([a], [b]) => b - a);
}

const MEALS: MealId[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function foodDays(logs: FoodLog[]): DayRow[] {
  return byDay(logs).map(([day, all]) => {
    const meals = MEALS.map((meal) => ({ meal, logs: all.filter((l) => l.meal === meal) })).filter((m) => m.logs.length);
    const items = all.flatMap((l) => l.items);
    // The coach does not know the protein, so a day with its meals has no whole sum.
    const protein = items.every((i) => i.protein !== undefined) ? Math.round(total(items, (i) => i.protein ?? 0)) : 0;
    return {
      day,
      sum: `${number(kcal(all))} kcal`,
      note: `${capital(meals.map((m) => m.meal).join(', '))}${protein ? `. ${protein} g protein` : ''}`,
      body: meals.map((m) => (
        <section key={m.meal} className={s.part}>
          <h5><span>{capital(m.meal)}</span><span>{number(kcal(m.logs))} kcal</span></h5>
          <ul>
            {m.logs.flatMap((l) => l.items.map((i, n) => (
              <li key={`${l.id}-${n}`}>
                <span>{i.name}{i.amount !== undefined && <small>{amount(i.amount, i.portion)}</small>}</span>
                <span>{number(i.kcal)} kcal</span>
              </li>
            )))}
          </ul>
        </section>
      )),
    };
  });
}

const lifted = (w: WorkoutLog) => volumeKg(w.exercises);
/** "80 kg × 5", "20 reps", "1 minute" or "2 km in 8 minutes". */
function setText(x: LoggedSet) {
  const length = x.seconds === undefined ? '' : x.seconds < 60 ? `${x.seconds} s` : count(Math.round(x.seconds / 60), 'minute');
  if (x.meters !== undefined) return `${number(x.meters / 1000)} km${length && ` in ${length}`}`;
  if (x.reps === undefined) return length;
  return x.kg ? `${number(x.kg)} kg × ${x.reps}` : count(x.reps, 'rep');
}
const minutes = (w: WorkoutLog) => (w.seconds < 60 ? 'under a minute' : count(Math.round(w.seconds / 60), 'minute'));

export function workoutDays(logs: WorkoutLog[]): DayRow[] {
  return byDay(logs).map(([day, all]) => ({
    day,
    sum: `${number(Math.round(total(all, lifted)))} kg`,
    note: all.map((w) => w.title).join(', '),
    body: all.map((w) => (
      <section key={w.id} className={s.part}>
        <h5><span>{w.title}</span><span>{time(w.at)}</span></h5>
        <p className={s.about}>{count(total(w.exercises, (e) => e.sets.length), 'set')} in {minutes(w)}</p>
        <ul>
          {w.exercises.map((e) => (
            <li key={e.name} className={s.lift}>
              <span>{e.name}</span>
              <span>{e.sets.map((x, i) => <span key={i}>{setText(x)}</span>)}</span>
            </li>
          ))}
        </ul>
      </section>
    )),
  }));
}

export const QUEST_COUNT = 4;

export function questDays(logs: QuestLog[]): DayRow[] {
  return byDay(logs).map(([day, all]) => ({
    day,
    sum: `${total(all, (q) => q.xp)} XP`,
    note: `${all.length === QUEST_COUNT ? 'Every quest done' : `${all.length} of ${QUEST_COUNT} quests done`}${all.some((q) => q.demo) ? ', with the demo walk' : ''}`,
    body: (
      <ul className={s.part}>
        {all.map((q) => (
          <li key={q.id}>
            <span className={s.quest}><i style={{ background: `var(--${q.quest})` }} />{q.name}{q.demo && <small>Demo walk</small>}</span>
            <span>+{q.xp} XP</span>
          </li>
        ))}
      </ul>
    ),
  }));
}

/** One line about everything in the list. */
export const summary = {
  food: (logs: FoodLog[], days: number) => `${count(days, 'day')} logged, ${number(Math.round(kcal(logs) / days))} kcal a day on average.`,
  workouts: (logs: WorkoutLog[]) => `${count(logs.length, 'workout')}, ${number(Math.round(total(logs, lifted)))} kg lifted in all.`,
  quests: (logs: QuestLog[], days: number) => `${count(logs.length, 'quest')} done over ${count(days, 'day')}, for ${number(total(logs, (q) => q.xp))} XP.`,
};
