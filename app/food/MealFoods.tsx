import type { FoodLog } from '../history/store';
import { Bin } from '../history/Bin';
import { kcalOf } from '../quests/rules';
import { useWords } from '../words/Words';
import s from './MealFoods.module.css';
import ui from './ui.module.css';

/** What was logged to the meal picked on the plate. */
export function MealFoods({ label, logs, onRemove }: { label: string; logs: FoodLog[]; onRemove: (log: FoodLog, item: number) => void }) {
  const { name, number, portion } = useWords();
  return (
    <section aria-labelledby="meal-foods">
      <div className={s.head}>
        <h2 id="meal-foods" className={s.title}>{label}</h2>
        <b>{number(kcalOf(logs))} kcal</b>
      </div>
      <ul>
        {logs.flatMap((log) => log.items.map((e, i) => (
          <li key={`${log.id}-${i}`} className={s.food}>
            <span>
              <b>{name(e.name)}</b>
              {e.portion && <span className={`${ui.soft} ${s.portion}`}>{e.amount === 1 ? portion(e.portion) : `${e.amount} × ${portion(e.portion)}`}</span>}
            </span>
            <span className={s.kcal}>{number(Math.round(e.kcal))} kcal</span>
            <Bin name={name(e.name)} onClick={() => onRemove(log, i)} />
          </li>
        )))}
      </ul>
    </section>
  );
}
