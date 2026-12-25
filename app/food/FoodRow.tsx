import { useRef } from 'react';
import type { Food } from './foods';
import s from './AddFood.module.css';

const MOST = 20;

export function FoodRow({ food, count, onCount }: { food: Food; count: number; onCount: (count: number) => void }) {
  const plus = useRef<HTMLButtonElement>(null);
  return (
    <li className={s.food}>
      <b className={s.name}>{food.name}</b>
      <span className={s.portion}>{food.portion}</span>
      <span className={s.kcal}>{food.kcal * Math.max(count, 1)} kcal</span>
      <span className={s.step}>
        {count > 0 && (
          <>
            <button
              type="button" aria-label={`One less ${food.name}`}
              onClick={() => { if (count === 1) plus.current?.focus({ preventScroll: true }); onCount(count - 1); }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <b aria-live="polite">{count}</b>
          </>
        )}
        <button ref={plus} type="button" aria-label={count ? `One more ${food.name}` : `Add ${food.name}`} onClick={() => onCount(Math.min(count + 1, MOST))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </span>
    </li>
  );
}
