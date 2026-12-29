import type { CSSProperties } from 'react';
import type { WorkoutLog } from '../history/store';
import { useWords } from '../words/Words';
import { plateHeights, type Exercise } from './data';
import { lastTime, setsText } from './past';
import s from './Barbell.module.css';

const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;

/* One plate per set, grouped by exercise, with each exercise's details next to its plates.
   The bar lies across the page on wide screens and stands on end on phones. Barbell.module.css does the turning:
   here a plate only knows its place in the group (--i) and how tall it is (--tall-by, 0 to 1). */
export function Barbell({ exercises, logs, label, className }: { exercises: Exercise[]; logs: WorkoutLog[]; label: string; className: string }) {
  const { t, name, number } = useWords();
  const heights = plateHeights(exercises);
  const before = exercises.slice(0, -1);
  const columns = before.map((e) => `calc(${e.sets} * var(--pitch) + var(--rest))`).join(' ');

  return (
    <div className={`${s.barbell} ${className}`}>
      <svg className={s.rod} aria-hidden="true"><rect /></svg>
      <ol
        className={s.exercises}
        aria-label={label}
        style={vars({
          '--columns': `${columns} 1fr`,
          '--before': before.reduce((n, e) => n + e.sets, 0),
          '--gaps': before.length,
        })}
      >
        {exercises.map((e, i) => {
          const last = lastTime(logs, e.name);
          return (
          <li key={i} style={vars({ '--sets': e.sets, '--tall-by': heights[i] })}>
            <svg className={s.plates} aria-hidden="true">
              <rect className={s.collar} />
              <rect className={`${s.collar} ${s.end}`} />
              {Array.from({ length: e.sets }, (_, n) => (
                <g key={n} style={vars({ '--i': n })}>
                  <rect className={s.plate} />
                  {heights[i] > 0.45 && <rect className={s.groove} />}
                </g>
              ))}
            </svg>
            <h2 className={s.name}>{name(e.name)}</h2>
            <div className={s.details}>
              <p>{t('workout.setsOf', { sets: e.sets, reps: `${e.low}–${e.high}` })}</p>
              {last && <p className={s.last}>{t('workout.lastTime')}{' '}<br />{setsText(last, number)}</p>}
            </div>
          </li>
          );
        })}
      </ol>
    </div>
  );
}
