'use client';

import { useEffect, useRef, useState } from 'react';
import { AddFood } from './AddFood';
import { LOGGED, MEALS, START_MEAL, type Meal } from './data';
import type { Nutrition } from './foods';
import { Plate } from './Plate';
import { Water } from './Water';
import s from './FoodDay.module.css';
import ui from './ui.module.css';

const NONE: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
const add = (a: Nutrition, b: Nutrition): Nutrition => ({
  kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat,
});

export function FoodDay() {
  const [logged, setLogged] = useState(LOGGED);
  const [meal, setMeal] = useState<Meal>(START_MEAL);
  const [last, setLast] = useState<{ meal: Meal; before: Nutrition | null } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const plate = useRef<HTMLDivElement>(null);

  // The "Added to dinner" note goes away by itself.
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), 8000);
    return () => clearTimeout(timer);
  }, [last]);

  const total = MEALS.reduce((sum, m) => add(sum, logged[m.id] ?? NONE), NONE);

  function log(food: Nutrition) {
    // On a phone the plate is far above the button: go back to it, so the bowl is seen filling in.
    const box = plate.current?.getBoundingClientRect();
    const away = !!box && box.top + box.height / 2 < 0;
    if (away) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    }
    setScrolled(away);
    setLast({ meal, before: logged[meal] });
    setLogged({ ...logged, [meal]: add(logged[meal] ?? NONE, food) });
  }

  function undo() {
    if (!last) return;
    setLogged({ ...logged, [last.meal]: last.before });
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
        </header>
        <div ref={plate} className={s.plate}>
          <Plate logged={logged} meal={meal} onMeal={setMeal} late={scrolled} />
        </div>
      </div>
      <div className={s.right}>
        <div className={s.add}>
          <AddFood meal={meal} onMeal={setMeal} onLog={log} addedTo={last?.meal} onUndo={undo} onPick={() => setLast(null)} />
        </div>
        <div className={s.water}><Water /></div>
      </div>
    </main>
  );
}
