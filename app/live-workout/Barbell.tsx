import type { CSSProperties, ReactNode } from 'react';
import { useWords } from '../words/Words';
import type { Exercise } from './data';
import s from './Barbell.module.css';

/** One plate for each set, from one edge of the window to the other. It is a picker when `onChoose` is given. */
export function Barbell({ exercises, current, onChoose, note, big = false }: {
  exercises: Exercise[];
  current?: number;
  onChoose?: (exercise: number) => void;
  note?: (e: Exercise) => ReactNode;
  big?: boolean;
}) {
  const { t, name } = useWords();
  const plates = exercises.reduce((n, e) => n + e.sets.length, 0);
  const style = {
    '--plates': plates,
    '--gaps': exercises.length - 1,
    '--columns': exercises.map((e) => `minmax(min-content, ${e.sets.length}fr)`).join(' '),
  } as CSSProperties;

  return (
    <div className={[s.barbell, big && s.big, plates > 24 && s.many].filter(Boolean).join(' ')}>
      <div className={s.frame}>
        <ul className={s.groups} style={style}>
          {exercises.map((e, i) => {
            const done = e.sets.filter((x) => x.done).length;
            const inside = (
              <>
                <span className={s.plates}>
                  {e.sets.map((x) => (
                    <span key={x.id} className={s.plate} data-done={x.done || undefined} data-off={(e.skipped && !x.done) || undefined} style={{ '--h': e.plate } as CSSProperties}>
                      {e.plate > 60 && <i />}
                    </span>
                  ))}
                </span>
                <span className={s.name}><span className={s.long}>{name(e.name)}</span><span className={s.short}>{name(e.short)}</span></span>
                {note && <span className={s.note}>{note(e)}</span>}
              </>
            );
            return (
              <li key={e.id} className={i === current ? `${s.group} ${s.now}` : s.group} style={{ '--sets': e.sets.length } as CSSProperties}>
                {onChoose ? (
                  <button type="button" className={s.choose} aria-pressed={i === current} aria-label={t(e.skipped ? 'live.pickSkipped' : 'live.pick', { exercise: name(e.name), done, all: e.sets.length })} onClick={() => onChoose(i)}>{inside}</button>
                ) : inside}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
