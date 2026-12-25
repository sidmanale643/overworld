'use client';

import { useEffect, useRef, useState } from 'react';
import { useAccount } from '../account/session';
import { dayOf, foodLogs, newLogId } from '../history/store';
import { AddFood } from './AddFood';
import { LOGGED, MEALS, START_MEAL, totalOf, type Entry, type Meal } from './data';
import type { Food } from './foods';
import { MealFoods } from './MealFoods';
import { Plate } from './Plate';
import { Water } from './Water';
import s from './FoodDay.module.css';
import ui from './ui.module.css';

export function FoodDay({ foods }: { foods: Food[] }) {
  const kept = foodLogs.use();
  const signedIn = !!useAccount();
  const [meal, setMeal] = useState<Meal>(START_MEAL);
  const [last, setLast] = useState<{ meal: Meal; id: number } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const plate = useRef<HTMLDivElement>(null);

  // The "Added to dinner" note goes away by itself.
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), 8000);
    return () => clearTimeout(timer);
  }, [last]);

  // What was logged today, here or with the coach, who only knows the calories. Without an account, a made-up
  // breakfast comes first.
  const today = (kept ?? []).filter((l) => dayOf(l.at) === dayOf(Date.now())).reverse();
  const logged = Object.fromEntries(MEALS.map((m) => [m.id, [
    ...(signedIn ? [] : LOGGED[m.id]),
    ...today.filter((l) => l.meal === m.id).flatMap((l) => l.items.map(({ amount, ...food }): Entry => ({ protein: 0, carbs: 0, fat: 0, ...food, count: amount }))),
  ]])) as Record<Meal, Entry[]>;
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
    setLast({ meal, id });
    foodLogs.save({ id, at: Date.now(), meal, items: foods.map(({ count, ...food }) => ({ ...food, amount: count })) });
  }

  function undo() {
    if (!last) return;
    foodLogs.remove(last.id);
    setLast(null);
  }

  return (
    <main className={`${ui.page} ${s.day}`}>
      <div className={s.left}>
        <header className={s.head}>
          <h1>Today’s plate</h1>
          <p>
            {total.kcal.toLocaleString('en-GB')} kcal so far, with {total.protein}&nbsp;g&nbsp;protein, {total.carbs}&nbsp;g&nbsp;carbs and {total.fat}&nbsp;g&nbsp;fat
          </p>
          <a href="#past" className={`${ui.link} ${s.past}`}>Past food</a>
        </header>
        <div ref={plate} className={s.plate}>
          <Plate logged={logged} meal={meal} onMeal={setMeal} late={scrolled} />
        </div>
      </div>
      <div className={s.right}>
        <div className={s.add}>
          <AddFood foods={foods} meal={meal} onMeal={setMeal} onLog={log} addedTo={last?.meal} onUndo={undo} onPick={() => setLast(null)} />
        </div>
        {logged[meal].length > 0 && (
          <div className={s.eaten}><MealFoods label={MEALS.find((m) => m.id === meal)!.label} eaten={logged[meal]} /></div>
        )}
        <div className={s.water}><Water /></div>
      </div>
    </main>
  );
}
