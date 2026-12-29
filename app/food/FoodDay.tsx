'use client';

import { useEffect, useRef, useState } from 'react';
import { removeFood } from '../history/remove';
import { dayOf, foodLogs, newLogId, type FoodLog } from '../history/store';
import { useWords } from '../words/Words';
import { AddFood } from './AddFood';
import { MEALS, mealAt, totalOf, type Entry, type Meal } from './data';
import type { Food } from './foods';
import { MealFoods } from './MealFoods';
import { Plate } from './Plate';
import { Water } from './Water';
import s from './FoodDay.module.css';
import ui from './ui.module.css';

/** `asked` is the meal to open. Without one, the time of day decides. */
export function FoodDay({ foods, asked }: { foods: Food[]; asked?: Meal }) {
  const { t, name } = useWords();
  const kept = foodLogs.use();
  const [picked, setMeal] = useState(asked);
  /** What just happened, and how to take it back. */
  const [last, setLast] = useState<{ text: string; undo: () => void } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const plate = useRef<HTMLDivElement>(null);
  // The server does not know the person's time, so it is only asked for once the browser has the logs.
  const meal = picked ?? (kept ? mealAt(new Date().getHours()) : 'dinner');

  // The "Added to dinner" note goes away by itself.
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), 8000);
    return () => clearTimeout(timer);
  }, [last]);

  // What was logged today, here or with the coach.
  const today = (kept ?? []).filter((l) => dayOf(l.at) === dayOf(Date.now())).reverse();
  const logged = Object.fromEntries(MEALS.map((m) => [m.id, today.filter((l) => l.meal === m.id).flatMap((l) => (
    l.items.map(({ amount, ...food }): Entry => ({ protein: 0, carbs: 0, fat: 0, ...food, count: amount }))
  ))])) as Record<Meal, Entry[]>;
  const total = totalOf(MEALS.flatMap((m) => logged[m.id]));

  function log(foods: Entry[]) {
    // On a phone the plate is far above the button: go back to it, so the bowl is seen filling in.
    const box = plate.current?.getBoundingClientRect();
    const away = !!box && box.top + box.height / 2 < 0;
    if (away) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    }
    setScrolled(away);
    const id = newLogId();
    setMeal(meal);
    setLast({ text: t(`added.${meal}`), undo: () => foodLogs.remove(id) });
    foodLogs.save({ id, at: Date.now(), meal, items: foods.map(({ count, ...food }) => ({ ...food, amount: count })) });
  }

  function remove(from: FoodLog, item: number) {
    const undo = removeFood(from, item);
    setMeal(meal);
    setLast({ text: t('do.removed', { name: name(from.items[item].name) }), undo });
  }

  return (
    <main className={`${ui.page} ${s.day}`} style={kept ? undefined : { visibility: 'hidden' }}>
      <div className={s.left}>
        <header className={s.head}>
          <h1>{t('food.plate')}</h1>
          <p>
            {today.length
              ? t('food.soFar', { kcal: Math.round(total.kcal), protein: Math.round(total.protein), carbs: Math.round(total.carbs), fat: Math.round(total.fat) })
              : t('food.nothing')}
          </p>
          {kept?.some((l) => dayOf(l.at) !== dayOf(Date.now())) && <a href="#past" className={`${ui.link} ${s.past}`}>{t('past.food')}</a>}
        </header>
        <div ref={plate} className={s.plate}>
          <Plate logged={logged} meal={meal} onMeal={setMeal} late={scrolled} />
        </div>
      </div>
      <div className={s.right}>
        <div className={s.add}>
          <AddFood foods={foods} logs={kept ?? []} meal={meal} onMeal={setMeal} onLog={log} note={last?.text} onUndo={() => { last?.undo(); setLast(null); }} onPick={() => setLast(null)} />
        </div>
        {logged[meal].length > 0 && (
          <div className={s.eaten}>
            <MealFoods label={t(`meal.${meal}`)} logs={today.filter((l) => l.meal === meal)} onRemove={remove} />
          </div>
        )}
        <div className={s.water}><Water /></div>
      </div>
    </main>
  );
}
