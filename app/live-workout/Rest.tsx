import type { Dispatch } from 'react';
import { useWords } from '../words/Words';
import { clock, type Action } from './workout';
import ui from './ui.module.css';
import s from './Rest.module.css';

/** Counts down between sets. When no rest is running it says "Go", or "Done" when the exercise has no sets left. */
export function Rest({ left, total, restFor, title, finished, hasNext, now, dispatch }: {
  left: number;
  total: number; // 0 when no rest was started, or it was skipped
  restFor: number; // 0 when there is nothing to rest from yet
  title: string;
  finished: boolean;
  hasNext: boolean;
  now: number;
  dispatch: Dispatch<Action>;
}) {
  const { t } = useWords();
  const resting = left > 0;
  const passed = total ? (total - left) / total : 0;
  return (
    <section className={s.rest} aria-labelledby="rest">
      <h2 id="rest">{resting ? t('live.rest') : title}</h2>
      <p className={s.clock} role="timer">{resting ? clock(left) : t(finished ? 'do.done' : 'live.go')}</p>
      <div className={s.drain} aria-hidden="true"><i style={{ width: `${passed * 100}%` }} data-whole={passed === 0 || passed === 1 || undefined} /></div>
      <div className={s.row}>
        {resting ? (
          <>
            <button type="button" className={ui.btn} onClick={() => dispatch({ type: 'moreRest' })}>{t('live.moreRest')}</button>
            <button type="button" className={ui.btn} onClick={() => dispatch({ type: 'skipRest' })}>{t('live.skipRest')}</button>
          </>
        ) : finished ? (
          hasNext && <button type="button" className={ui.btn} onClick={() => dispatch({ type: 'next' })}>{t('live.nextExercise')}</button>
        ) : restFor > 0 && (
          <button type="button" className={ui.btn} onClick={() => dispatch({ type: 'startRest', now })}>{t('live.restFor', { time: clock(restFor) })}</button>
        )}
      </div>
    </section>
  );
}
