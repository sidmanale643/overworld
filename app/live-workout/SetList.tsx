import { useState, type CSSProperties, type Dispatch, type Ref } from 'react';
import { letters, type Key } from '../words/dictionary';
import { useWords } from '../words/Words';
import { kilos } from '../workout/past';
import type { Exercise, WorkoutSet } from './data';
import { LIMITS, MAX_SETS, lift, type Action, type Field, type State } from './workout';
import { Icon } from './icons';
import ui from './ui.module.css';
import s from './SetList.module.css';

export function SetList({ exercise, at, active, canSkip, lastDone, doneButton, now, dispatch }: {
  exercise: Exercise;
  at: number; // its place in the workout
  active: number; // -1 when every set is done
  canSkip: boolean;
  lastDone: State['lastDone'];
  doneButton: Ref<HTMLButtonElement>;
  now: number;
  dispatch: Dispatch<Action>;
}) {
  const { t, name } = useWords();
  const { sets, target, skipped } = exercise;
  const title = name(exercise.name);
  const before = sets.some((set) => set.last);
  return (
    <section className={s.lift} aria-labelledby="exercise">
      <div className={s.title} style={{ '--letters': letters(title) } as CSSProperties}>
        <h1 id="exercise">{title}</h1>
        <p>{t('live.setsOf', { n: sets.length, reps: target })}{skipped && `. ${t('live.skipped')}`}</p>
      </div>
      <div className={s.head} aria-hidden="true"><span>{t('live.set')}</span><span>{before && t('workout.lastTime')}</span><span>{t('live.weight')}</span><span>{t('live.reps')}</span></div>
      <ol className={s.sets}>
        {sets.map((set, i) => (
          <SetRow key={set.id} set={set} number={i + 1} active={i === active} doneButton={doneButton} now={now} dispatch={dispatch} onUndo={() => dispatch({ type: 'undo', exercise: at, set: i })} />
        ))}
      </ol>
      <div className={s.links}>
        <button type="button" className={ui.link} disabled={sets.length >= MAX_SETS} onClick={() => dispatch({ type: 'addSet' })}>{t('live.addSet')}</button>
        {active >= 0 && canSkip && <button type="button" className={ui.link} onClick={() => dispatch({ type: 'skipExercise', now })}>{t('live.skip')}</button>}
        {lastDone && <button type="button" className={ui.link} onClick={() => dispatch({ type: 'undo', ...lastDone })}>{t('live.undoLast')}</button>}
      </div>
    </section>
  );
}

function SetRow({ set, number, active, doneButton, now, dispatch, onUndo }: {
  set: WorkoutSet; number: number; active: boolean; doneButton: Ref<HTMLButtonElement>; now: number; dispatch: Dispatch<Action>; onUndo: () => void;
}) {
  const { t } = useWords();
  const kind = set.done ? s.done : active ? s.active : s.later;
  return (
    <li className={`${s.set} ${kind}`} aria-current={active ? 'step' : undefined}>
      <b className={s.number}><span className={s.word}>{t('live.set')} </span>{number}</b>
      <span className={s.last}>{set.last && <><span className={s.word}>{t('workout.lastTime')} </span>{lift(set.last)}</>}</span>
      {active ? (
        <>
          <Stepper field="kg" value={set.kg} dispatch={dispatch} />
          <Stepper field="reps" value={set.reps} dispatch={dispatch} />
          <button type="button" ref={doneButton} className={`${ui.btn} ${ui.go} ${ui.small} ${s.finish}`} aria-label={t('live.doneSet', { n: number })} onClick={() => dispatch({ type: 'done', now })}>{t('do.done')}</button>
        </>
      ) : (
        <>
          <span className={`${s.value} ${s.kg}`}>{kilos(set.kg)} <small>kg</small></span>
          <span className={`${s.value} ${s.reps}`}>{set.reps} <small>{t('live.repWord', { n: set.reps })}</small></span>
          {set.done && <button type="button" className={s.tick} aria-label={t('live.undoSet', { n: number })} title={t('do.undo')} onClick={onUndo}><Icon name="tick" size={40} /></button>}
        </>
      )}
    </li>
  );
}

const WORDS = {
  kg: { label: 'live.weight', less: 'live.lessWeight', more: 'live.moreWeight', input: 'live.weightKg' },
  reps: { label: 'live.reps', less: 'live.fewerReps', more: 'live.moreReps', input: 'live.reps' },
} as const satisfies Record<Field, Record<string, Key>>;

/** What can be typed: 62.5 or 62,5 for a weight, and whole reps. */
const TYPED: Record<Field, RegExp> = { kg: /^\d{0,3}(\.\d{0,2})?$/, reps: /^\d{0,2}$/ };

function Stepper({ field, value, dispatch }: { field: Field; value: number; dispatch: Dispatch<Action> }) {
  const { t } = useWords();
  const { label, less, more, input } = WORDS[field];
  const { min, max } = LIMITS[field];
  const [typed, setTyped] = useState<string | null>(null); // As typed, such as "62.": null while not typing
  const text = typed ?? kilos(value);

  function type(entered: string) {
    const next = entered.replace(',', '.');
    if (!TYPED[field].test(next)) return;
    setTyped(next);
    if (Number.isFinite(parseFloat(next))) dispatch({ type: 'type', field, value: parseFloat(next) });
  }

  return (
    <div className={`${s.step} ${s[field]}`} role="group" aria-label={t(label)}>
      <button type="button" aria-label={t(less)} disabled={value <= min} onClick={() => dispatch({ type: 'step', field, by: -1 })}><Icon name="minus" /></button>
      <label className={s.amount}>
        <input
          aria-label={t(input)} inputMode={field === 'kg' ? 'decimal' : 'numeric'} autoComplete="off" enterKeyHint="done"
          value={text} style={{ '--letters': text.length } as CSSProperties}
          onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <small aria-hidden="true">{field === 'kg' ? 'kg' : t('live.repWord', { n: value })}</small>
      </label>
      <button type="button" aria-label={t(more)} disabled={value >= max} onClick={() => dispatch({ type: 'step', field, by: 1 })}><Icon name="plus" /></button>
    </div>
  );
}
