import { useRef, useState } from 'react';
import { useWords } from '../words/Words';
import type { Food } from './foods';
import s from './AddFood.module.css';

const MOST = 20;
const AMOUNT = /^\d{0,2}(\.\d{0,2})?$/;

/** Two decimals at most, so that 1.1 - 1 is 0.1. */
const tidy = (n: number) => Math.round(n * 100) / 100;

/** `count` is undefined until the food is picked. It is 0 only while its amount is being typed. */
export function FoodRow({ food, count, onCount, onRemove }: {
  food: Food; count?: number; onCount: (count: number) => void; onRemove: () => void;
}) {
  const { t, name, portion } = useWords();
  const shown = { food: name(food.name) };
  const plus = useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = useState<string | null>(null); // As typed, such as "1.": null while not typing

  function type(value: string) {
    const text = value.replace(',', '.');
    if (!AMOUNT.test(text) || Number(text) > MOST) return;
    setTyped(text);
    onCount(Number(text) || 0); // "." alone is not a number yet
  }

  function less() {
    const left = tidy((count ?? 0) - 1);
    if (left > 0) return onCount(left);
    plus.current?.focus({ preventScroll: true });
    onRemove();
  }

  return (
    <li className={s.food}>
      <b className={s.name}>{shown.food}</b>
      <span className={s.portion}>{portion(food.portion)}</span>
      <span className={s.kcal} aria-live="polite">{Math.round(food.kcal * (count ?? 1))} kcal</span>
      <span className={s.step}>
        {count !== undefined && (
          <>
            <button type="button" aria-label={t('food.oneLess', shown)} onClick={less}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <input
              aria-label={t('food.amount', shown)} inputMode="decimal" autoComplete="off" enterKeyHint="done" value={typed ?? count}
              onFocus={(e) => e.target.select()}
              onChange={(e) => type(e.target.value)}
              onBlur={() => { setTyped(null); if (!count) onRemove(); }}
              // Enter finishes the amount. It does not log the meal.
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
            />
          </>
        )}
        <button ref={plus} type="button" aria-label={t(count === undefined ? 'food.addOne' : 'food.oneMore', shown)} onClick={() => onCount(Math.min(tidy((count ?? 0) + 1), MOST))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </span>
    </li>
  );
}
