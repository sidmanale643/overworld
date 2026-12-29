'use client';

import { useState } from 'react';
import { useAccount } from '../account/session';
import { useWords } from '../words/Words';
import { foodDays, questDays, summary, workoutDays, type DayRow } from './days';
import { removeFood } from './remove';
import { dayOf, foodLogs, questLogs, workoutLogs } from './store';
import s from './History.module.css';
import ui from './ui.module.css';

const PAGE = 14;

/** What was logged on earlier days, newest first. It goes at the foot of a page, which links to it with #past. Today's
    workouts are in it too: the page above does not list them. It is not there until there is something in it. */
export function History({ kind }: { kind: 'food' | 'workouts' | 'quests' }) {
  const w = useWords();
  const { t, name } = w;
  const [shown, setShown] = useState(PAGE);
  /** What was just removed, and how to put it back. */
  const [removed, setRemoved] = useState<{ text: string; undo: () => void } | null>(null);
  const signedIn = !!useAccount();
  const today = dayOf(Date.now());
  const past = <T extends { at: number }>(logs: T[] | null) => logs?.filter((l) => dayOf(l.at) !== today);
  const food = past(foodLogs.use());
  const workouts = workoutLogs.use();
  const quests = past(questLogs.use());

  function nameOf(day: number) {
    const now = new Date();
    const date = w.day(day);
    if (day === today) return t('past.today', { date });
    return day === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime() ? t('past.yesterday', { date }) : date;
  }
  const monthOf = (day: number) => `${w.calendar.months[new Date(day).getMonth()]} ${new Date(day).getFullYear()}`;

  let days: DayRow[] | null = null; // null until the browser has read them
  let line = '';
  if (kind === 'food' && food) {
    days = foodDays(w, food, (log, item) => setRemoved({ text: t('do.removed', { name: name(log.items[item].name) }), undo: removeFood(log, item) }));
    line = summary.food(w, food, days.length);
  } else if (kind === 'workouts' && workouts) {
    days = workoutDays(w, workouts, (log) => {
      workoutLogs.remove(log.id);
      setRemoved({ text: t('do.removed', { name: name(log.title) }), undo: () => workoutLogs.save(log) });
    });
    line = summary.workouts(w, workouts);
  } else if (kind === 'quests' && quests) {
    days = questDays(w, quests);
    line = summary.quests(w, quests, days.length);
  }

  if (!days?.length && !removed) return null;

  const months = new Map<string, DayRow[]>();
  for (const d of days?.slice(0, shown) ?? []) months.set(monthOf(d.day), [...(months.get(monthOf(d.day)) ?? []), d]);

  return (
    <section id="past" className={s.past} aria-labelledby="past-title">
      <h2 id="past-title">{t(`past.${kind}`)}</h2>
      {!!days?.length && <p className={s.line}>{line}</p>}
      <p role="status" className={removed ? s.removed : undefined}>
        {removed && <>{removed.text} <button type="button" className={ui.link} onClick={() => { removed.undo(); setRemoved(null); }}>{t('do.undo')}</button></>}
      </p>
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
      {days && days.length > shown && <button type="button" className={`${ui.btn} ${ui.small} ${s.older}`} onClick={() => setShown(shown + PAGE)}>{t('past.older')}</button>}
      {!signedIn && !!days?.length && <p className={s.where}>{t('past.here')}</p>}
    </section>
  );
}
