'use client';

import { useState, type KeyboardEvent } from 'react';
import { useWords } from '../words/Words';
import { ACTIVITIES, HOW_OFTEN, type Answers } from './data';
import { PickMany, PickOne } from './Pickers';
import s from './AboutYou.module.css';
import ui from './ui.module.css';

export function Activities({ answers, change }: { answers: Answers; change: (part: Partial<Answers>) => void }) {
  const { t, name } = useWords();
  const { activities, howOften } = answers;
  const [added, setAdded] = useState<string[]>([]);
  const [other, setOther] = useState('');
  const options = [...ACTIVITIES, ...added];

  function add() {
    const typed = other.trim().replace(/\s+/g, ' ');
    if (!typed) return;
    // Typing one that is already there picks it, whatever the capitals.
    const known = options.find((o) => [o, name(o)].some((n) => n.toLowerCase() === typed.toLowerCase()));
    const activity = known ?? typed[0].toUpperCase() + typed.slice(1);
    if (!known) setAdded([...added, activity]);
    if (!activities.includes(activity)) change({ activities: [...activities, activity] });
    setOther('');
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    add();
  }

  return (
    <section>
      <h2 id="activities-title">{t('about.activities')}</h2>
      <p className={s.hint}>{t('about.activitiesHint')}</p>
      <PickMany labelledBy="activities-title" options={options} value={activities} onChange={(next) => change({ activities: next })} />

      <div className={s.other}>
        <input
          className={ui.field} value={other} onChange={(e) => setOther(e.target.value)} onKeyDown={onKeyDown}
          placeholder={t('about.other')} aria-label={t('about.addOther')} autoComplete="off" maxLength={30} enterKeyHint="done"
        />
        <button type="button" className={ui.btn} disabled={!other.trim()} onClick={add}>{t('do.add')}</button>
      </div>

      {activities.length > 0 && (
        <div className={s.often}>
          <h3>{t('about.howOften')}</h3>
          <ul>
            {activities.map((activity) => (
              <li key={activity}>
                <b>{name(activity)}</b>
                <PickOne
                  className={s.days} label={t('about.daysAWeek', { activity: name(activity) })} options={HOW_OFTEN} value={howOften[activity]}
                  onChange={(days) => change({ howOften: { ...howOften, [activity]: days } })}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
