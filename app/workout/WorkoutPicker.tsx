'use client';

import Link from 'next/link';
import { useState } from 'react';
import { dayOf, workoutLogs } from '../history/store';
import { useUnderWay } from '../live-workout/underWay';
import { XP } from '../quests/rules';
import { useWords } from '../words/Words';
import { Barbell } from './Barbell';
import { WORKOUTS, setCount, titleOf, type WorkoutId } from './data';
import { nextWorkout } from './past';
import ui from './ui.module.css';
import s from './WorkoutPicker.module.css';

export function WorkoutPicker() {
  const { t, name } = useWords();
  const logs = workoutLogs.use();
  const open = useUnderWay();
  // Until they pick one, it is the one they are doing, or else the next one in turn.
  const [picked, setPicked] = useState<WorkoutId | null>(null);
  const id = picked ?? open?.workout.day ?? nextWorkout(logs ?? []).id;
  const workout = WORKOUTS.find((w) => w.id === id)!;
  const title = name(titleOf(workout));
  const size = { sets: setCount(workout), minutes: workout.minutes };
  const isOpen = open?.workout.day === id;
  const trained = logs?.some((w) => dayOf(w.at) === dayOf(Date.now()));

  return (
    <main className={s.page} style={logs ? undefined : { visibility: 'hidden' }}>
      <h1 className={s.hidden}>{t('workout.choose')}</h1>
      <div className={s.days} role="group" aria-label={t('nav.workout')}>
        {WORKOUTS.map((w) => (
          <button key={w.id} type="button" aria-pressed={w.id === id} onClick={() => setPicked(w.id)}>{name(w.name)}</button>
        ))}
      </div>
      <p className={s.about} aria-live="polite">{trained ? t('workout.about', size) : t('workout.aboutXp', { ...size, xp: XP.train })}</p>

      <Barbell className={s.barbell} exercises={workout.exercises} logs={logs ?? []} label={t('workout.exercises', { name: title })} />

      <div className={s.foot}>
        <div className={s.start}>
          <Link href={`/live-workout?day=${id}`} className={`${ui.btn} ${ui.go}`}>{t(isOpen ? 'workout.continue' : 'workout.start', { name: title })}</Link>
        </div>
        {!!logs?.length && <a href="#past" className={`${ui.link} ${s.past}`}>{t('past.workouts')}</a>}
      </div>
    </main>
  );
}
