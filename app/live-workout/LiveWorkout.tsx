'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { workoutLogs } from '../history/store';
import { WORKOUTS, type WorkoutId } from '../workout/data';
import { nextWorkout } from '../workout/past';
import { useWords } from '../words/Words';
import { prepare } from './data';
import { anyDone, closeUnderWay, dropUnderWay, keepUnderWay, loadUnderWay, logOf, type UnderWay } from './underWay';
import { activeSet, lift, lifted, nextExercise, record, reducer, start } from './workout';
import { useNow } from './useNow';
import { TopBar } from './TopBar';
import { Barbell } from './Barbell';
import { SetList } from './SetList';
import { Rest } from './Rest';
import { Summary } from './Summary';
import s from './LiveWorkout.module.css';

/** Goes on with the workout that is under way, or starts one. Both are only known in the browser. */
export function LiveWorkout({ day }: { day?: WorkoutId }) {
  const logs = workoutLogs.use();
  const [open, setOpen] = useState<UnderWay | null>(null);
  useEffect(() => {
    if (!logs || open) return;
    const kept = loadUnderWay();
    if (kept && (!day || kept.workout.day === day)) return setOpen(kept);
    closeUnderWay();
    const workout = prepare(WORKOUTS.find((w) => w.id === day) ?? nextWorkout(workoutLogs.load()), workoutLogs.load());
    setOpen({ workout, state: start(workout), startedAt: Date.now() });
  }, [logs, open, day]);
  return open && <Session {...open} />;
}

function Session({ workout, state: opened, startedAt }: UnderWay) {
  const { t, name } = useWords();
  const now = useNow(startedAt);
  const [state, dispatch] = useReducer(reducer, opened);
  const { exercises, current, rest, lastDone, finishedAt } = state;
  const doneButton = useRef<HTMLButtonElement>(null);
  const started = anyDone(state);

  // Kept until the page is left after finishing, or before the first set is done.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
    keepUnderWay({ workout, state, startedAt });
  }, [workout, state, startedAt]);
  useEffect(() => () => {
    if (latest.current.finishedAt !== null || !anyDone(latest.current)) dropUnderWay();
  }, []);

  // The button that was pressed goes away with its set, so hand the focus to the next one.
  const seen = useRef(lastDone);
  useEffect(() => {
    if (seen.current === lastDone) return;
    seen.current = lastDone;
    doneButton.current?.focus({ preventScroll: true });
  }, [lastDone]);

  // A new exercise or the summary starts at the top.
  const view = finishedAt === null ? current : 'summary';
  const seenView = useRef<typeof view>(view);
  useEffect(() => {
    if (seenView.current === view) return;
    seenView.current = view;
    window.scrollTo(0, 0);
  }, [view]);

  // Finishing puts the workout in the history. Going on and finishing again replaces it.
  useEffect(() => {
    if (finishedAt !== null) workoutLogs.save(logOf({ workout, state, startedAt }, finishedAt));
  }, [workout, state, startedAt, finishedAt]);

  const left = rest ? Math.max(0, rest.endsAt - now) : 0;
  const resting = useRef(false);
  useEffect(() => {
    if (resting.current && rest && left === 0) navigator.vibrate?.(300);
    resting.current = left > 0;
  }, [left, rest]);

  if (finishedAt !== null) {
    return <Summary title={name(workout.title)} state={state} elapsed={finishedAt} at={startedAt + finishedAt * 1000} onKeepGoing={() => dispatch({ type: 'keepGoing' })} />;
  }

  const exercise = exercises[current];
  const active = activeSet(exercise);
  const next = nextExercise(exercises, current);

  // Show this exercise's record. Without one, show the record that the last set just made on another exercise.
  const own = record(exercise);
  const other = lastDone && record(exercises[lastDone.exercise]);
  const news = own
    ? { ...own, exercise: name(exercise.name) }
    : lastDone && other?.set === lastDone.set ? { ...other, exercise: name(exercises[lastDone.exercise].name) } : null;

  const up = active < 0 ? null : exercise.sets[active];
  const spoken = rest && left === 0 && up
    ? t('live.saidRestOver', { n: active + 1, lift: lift(up) })
    : [
      lastDone && t('live.saidDone', { exercise: name(exercises[lastDone.exercise].name), n: lastDone.set + 1 }),
      up ? t('live.saidNowSet', { exercise: name(exercise.name), n: active + 1, all: exercise.sets.length }) : t('live.saidNow', { exercise: name(exercise.name) }),
    ].filter(Boolean).join(' ');

  return (
    <>
      <TopBar title={name(workout.title)} elapsed={now} lifted={lifted(state)} onFinish={started ? () => dispatch({ type: 'finish', now }) : undefined} />
      <main className={s.main}>
        <Barbell exercises={exercises} current={current} onChoose={(i) => dispatch({ type: 'choose', exercise: i })} />
        <div className={s.work}>
          <SetList
            exercise={exercise} at={current} active={active} canSkip={next >= 0 || started} lastDone={lastDone}
            doneButton={doneButton} now={now} dispatch={dispatch}
          />
          <div className={s.side}>
            {/* Before the first set there is nothing to rest from. */}
            {(lastDone || !up) && (
              <Rest
                left={left}
                total={rest?.total ?? 0}
                restFor={lastDone ? exercise.rest : 0}
                title={up ? t('live.nextSet', { n: active + 1, lift: lift(up) }) : t('live.setsDone', { n: exercise.sets.length })}
                finished={!up}
                hasNext={next >= 0}
                now={now}
                dispatch={dispatch}
              />
            )}
            {news && (
              <div className={s.news}>
                <b>{t('live.record', { n: news.set + 1 })}</b>
                <p>{t('live.beats', { lift: lift(news.lift), exercise: news.exercise.toLowerCase(), before: lift(news.beat) })}</p>
              </div>
            )}
          </div>
        </div>
        <p className={s.spoken} role="status">{spoken}</p>
      </main>
    </>
  );
}
