'use client';

import { useState } from 'react';
import { useAccount } from '../account/session';
import { foodDays, questDays, summary, workoutDays, type DayRow } from './days';
import { dayOf, foodLogs, questLogs, workoutLogs } from './store';
import s from './History.module.css';
import ui from './ui.module.css';

const PAGE = 14;
const WORDS = {
  food: { title: 'Past food', empty: 'Nothing logged yet. What you log is kept here, day by day.' },
  workouts: { title: 'Past workouts', empty: 'No workouts yet. Each one you finish is kept here, with every set.' },
  quests: { title: 'Past quests', empty: 'No quests done yet. Each one you finish is kept here, day by day.' },
};

function nameOf(day: number) {
  const now = new Date();
  const text = new Date(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  if (day === dayOf(now.getTime())) return `Today, ${text}`;
  if (day === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime()) return `Yesterday, ${text}`;
  return text;
}
const monthOf = (day: number) => new Date(day).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/** What was logged on this and earlier days, newest first. It goes at the foot of a page, which links to it with #past. */
export function History({ kind }: { kind: keyof typeof WORDS }) {
  const [shown, setShown] = useState(PAGE);
  const signedIn = !!useAccount();
  const food = foodLogs.use();
  const workouts = workoutLogs.use();
  const quests = questLogs.use();
  const { title, empty } = WORDS[kind];

  let days: DayRow[] | null = null; // null until the browser has read them
  let line = '';
  if (kind === 'food' && food) {
    days = foodDays(food);
    line = summary.food(food, days.length);
  } else if (kind === 'workouts' && workouts) {
    days = workoutDays(workouts);
    line = summary.workouts(workouts);
  } else if (kind === 'quests' && quests) {
    days = questDays(quests);
    line = summary.quests(quests, days.length);
  }

  const months = new Map<string, DayRow[]>();
  for (const d of days?.slice(0, shown) ?? []) months.set(monthOf(d.day), [...(months.get(monthOf(d.day)) ?? []), d]);

  return (
    <section id="past" className={s.past} aria-labelledby="past-title">
      <h2 id="past-title">{title}</h2>
      {days && <p className={s.line}>{days.length ? line : empty}</p>}
      {[...months].map(([month, list]) => (
        <section key={month} className={s.month}>
          <h3>{month}</h3>
          {list.map((d) => (
            <details key={d.day} className={s.day}>
              <summary>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7l-7 7" /></svg>
                <h4>{nameOf(d.day)}</h4>
                <span className={s.note}>{d.note}</span>
                <b>{d.sum}</b>
              </summary>
              <div className={s.body}>{d.body}</div>
            </details>
          ))}
        </section>
      ))}
      {days && days.length > shown && <button type="button" className={`${ui.btn} ${ui.small} ${s.older}`} onClick={() => setShown(shown + PAGE)}>Show older days</button>}
      {days && days.length > 0 && <p className={s.where}>{signedIn ? 'Saved to your account.' : 'Kept in this browser only, so it won’t show on your other devices.'}</p>}
    </section>
  );
}
