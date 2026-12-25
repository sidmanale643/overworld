import { totalOf, type Entry } from './data';
import s from './MealFoods.module.css';
import ui from './ui.module.css';

/** What was logged to the meal picked on the plate. */
export function MealFoods({ label, eaten }: { label: string; eaten: Entry[] }) {
  return (
    <section aria-labelledby="meal-foods">
      <div className={s.head}>
        <h2 id="meal-foods" className={s.title}>{label}</h2>
        <b>{totalOf(eaten).kcal.toLocaleString('en-GB')} kcal</b>
      </div>
      <ul>
        {eaten.map((e, i) => (
          <li key={i} className={s.food}>
            <span>
              <b>{e.name}</b>
              {e.portion && <span className={`${ui.soft} ${s.portion}`}>{e.count === 1 ? e.portion : `${e.count} × ${e.portion}`}</span>}
            </span>
            <span className={s.kcal}>{e.kcal.toLocaleString('en-GB')} kcal</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
