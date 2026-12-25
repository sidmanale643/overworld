import { useEffect, useRef, useState } from 'react';
import { workoutLogs, type WorkoutLog } from '../history/store';
import { Icon } from './icons';
import s from './Latest.module.css';
import ui from './ui.module.css';

const SHOWN = 3;
const TITLE = 'Your latest workouts';

const dateOf = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
function setsOf(w: WorkoutLog) {
  const n = w.exercises.reduce((sum, e) => sum + e.sets.length, 0);
  return `${n} ${n === 1 ? 'set' : 'sets'}`;
}

/** The board the coach leans on: the last workouts the person logged. */
export function Latest() {
  const workouts = workoutLogs.use();
  const [open, setOpen] = useState(false); // Phones only. On wide screens the list is always open.
  const section = useRef<HTMLElement>(null);
  const bar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!section.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); bar.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <section ref={section} className={open ? `${s.board} ${s.open}` : s.board} aria-label={TITLE}>
      <h2 className={s.title}>{TITLE}</h2>
      <h2 className={s.barTitle}>
        <button ref={bar} type="button" className={s.bar} aria-expanded={open} aria-controls="latest-workouts" onClick={() => setOpen(!open)}>
          {TITLE}<span className={s.chevron}><Icon name="down" /></span>
        </button>
      </h2>
      <div id="latest-workouts" className={s.panel}>
        {/* Null until the browser has read them. */}
        {workouts?.length === 0 && <p className={ui.soft}>No workouts logged yet.</p>}
        {!!workouts?.length && (
          <ul>
            {workouts.slice(0, SHOWN).map((w) => (
              <li key={w.id}><span className={ui.soft}>{dateOf(w.at)}</span><b>{w.title}</b><span className={ui.soft}>{setsOf(w)}</span></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
