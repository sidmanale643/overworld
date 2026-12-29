import type { ReactNode } from 'react';
import type { Words } from '../words/dictionary';
import { Bin } from './Bin';
import { dayOf, type FoodLog, type MealId, type QuestLog, type WorkoutLog } from './store';
import s from './History.module.css';

/** One day of the list: the line that is always seen, and what opens under it. */
export type DayRow = { day: number; sum: string; note: string; body: ReactNode };

const total = <T,>(list: T[], of: (x: T) => number) => list.reduce((sum, x) => sum + of(x), 0);
const kcal = (logs: FoodLog[]) => Math.round(total(logs, (l) => total(l.items, (i) => i.kcal)));
const time = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const amount = ({ number, portion }: Words, n: number, one?: string) => (!one ? `× ${number(n)}` : n === 1 ? portion(one) : `${number(n)} × ${portion(one)}`);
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

export function foodDays(w: Words, logs: FoodLog[], onRemove: (log: FoodLog, item: number) => void): DayRow[] {
  const { t, name, number } = w;
  return byDay(logs).map(([day, all]) => {
    const meals = MEALS.map((meal) => ({ meal, logs: all.filter((l) => l.meal === meal) })).filter((m) => m.logs.length);
    const items = all.flatMap((l) => l.items);
    // The coach does not know the protein, so a day with its meals has no whole sum.
    const protein = items.every((i) => i.protein !== undefined) ? Math.round(total(items, (i) => i.protein ?? 0)) : 0;
    return {
      day,
      sum: `${number(kcal(all))} kcal`,
      note: `${capital(meals.map((m) => t(`meal.${m.meal}`).toLowerCase()).join(', '))}${protein ? `. ${t('past.protein', { g: protein })}` : ''}`,
      body: meals.map((m) => (
        <section key={m.meal} className={s.part}>
          <h5><span>{t(`meal.${m.meal}`)}</span><span>{number(kcal(m.logs))} kcal</span></h5>
          <ul>
            {m.logs.flatMap((l) => l.items.map((i, n) => (
              <li key={`${l.id}-${n}`}>
                <span>{name(i.name)}{i.amount !== undefined && <small>{amount(w, i.amount, i.portion)}</small>}</span>
                <span className={s.with}>{number(i.kcal)} kcal<Bin name={name(i.name)} onClick={() => onRemove(l, n)} /></span>
              </li>
            )))}
          </ul>
        </section>
      )),
    };
  });
}

const lifted = (w: WorkoutLog) => total(w.exercises, (e) => total(e.sets, (x) => x.kg * x.reps));
const minutes = (t: Words['t'], seconds: number) => (seconds < 60 ? t('past.underMinute') : t('count.minutes', { n: Math.round(seconds / 60) }));

export function workoutDays({ t, name, number }: Words, logs: WorkoutLog[], onRemove: (log: WorkoutLog) => void): DayRow[] {
  return byDay(logs).map(([day, all]) => ({
    day,
    sum: `${number(Math.round(total(all, lifted)))} kg`,
    note: all.map((w) => name(w.title)).join(', '),
    body: all.map((w) => (
      <section key={w.id} className={s.part}>
        <h5><span>{name(w.title)}</span><span className={s.with}>{time(w.at)}<Bin name={name(w.title)} onClick={() => onRemove(w)} /></span></h5>
        <p className={s.about}>{t('past.setsIn', { sets: t('count.sets', { n: total(w.exercises, (e) => e.sets.length) }), time: minutes(t, w.seconds) })}</p>
        <ul>
          {w.exercises.map((e) => (
            <li key={e.name} className={s.lift}>
              <span>{name(e.name)}</span>
              <span>{e.sets.map((x, i) => <span key={i}>{number(x.kg)} kg × {x.reps}</span>)}</span>
            </li>
          ))}
        </ul>
      </section>
    )),
  }));
}

export const QUEST_COUNT = 4;

export function questDays({ t, name }: Words, logs: QuestLog[]): DayRow[] {
  const note = (all: QuestLog[]) => {
    const quests = all.length === QUEST_COUNT ? t('past.everyQuest') : t('past.someQuests', { n: all.length, all: QUEST_COUNT });
    return all.some((q) => q.demo) ? t('past.withDemo', { quests }) : quests;
  };
  return byDay(logs).map(([day, all]) => ({
    day,
    sum: `${total(all, (q) => q.xp)} XP`,
    note: note(all),
    body: (
      <ul className={s.part}>
        {all.map((q) => (
          <li key={q.id}>
            <span className={s.quest}><i style={{ background: `var(--${q.quest})` }} />{name(q.name)}{q.demo && <small>{t('past.demoWalk')}</small>}</span>
            <span>+{q.xp} XP</span>
          </li>
        ))}
      </ul>
    ),
  }));
}

/** One line about everything in the list. */
export const summary = {
  food: ({ t }: Words, logs: FoodLog[], days: number) => t('past.foodSum', { n: days, kcal: Math.round(kcal(logs) / days) }),
  workouts: ({ t }: Words, logs: WorkoutLog[]) => t('past.workoutSum', { n: logs.length, kg: Math.round(total(logs, lifted)) }),
  quests: ({ t }: Words, logs: QuestLog[], days: number) => t('past.questSum', { n: logs.length, days: t('count.days', { n: days }), xp: total(logs, (q) => q.xp) }),
};
