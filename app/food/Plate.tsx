import { useWords } from '../words/Words';
import { MEALS, totalOf, type Entry, type Meal } from './data';
import s from './Plate.module.css';

// Grains of a filled bowl, from its centre, in a bowl of radius 96. Every third one is yellow.
const GRAINS: [x: number, y: number, turn: number][] = [
  [-52, 40, 0], [-30, 58, 47], [-4, 66, 94], [24, 60, 141], [50, 42, 188], [-16, 44, 235],
  [12, 46, 282], [36, 32, 329], [-40, 26, 16], [58, 16, 63], [-64, 14, 110], [4, 30, 157],
];

export function Plate({ logged, meal, onMeal, late }: {
  logged: Record<Meal, Entry[]>; meal: Meal; onMeal: (meal: Meal) => void;
  /** Wait for the page to scroll back to the plate before filling the bowl. */
  late: boolean;
}) {
  const { t, rich, number } = useWords();
  return (
    <div className={late ? `${s.thali} ${s.late}` : s.thali} role="group" aria-label={t('food.bowls')}>
      {MEALS.map((m) => {
        const eaten = logged[m.id].length ? totalOf(logged[m.id]) : null;
        return (
          <button
            key={m.id} type="button" onClick={() => onMeal(m.id)} aria-pressed={m.id === meal}
            className={`${s.bowl} ${s[m.id]} ${eaten ? s.full : ''}`}
          >
            <svg className={s.grains} viewBox="-96 -96 192 192" aria-hidden="true">
              {GRAINS.map(([x, y, turn], i) => (
                <ellipse key={i} cx={x} cy={y} rx="7" ry="3.5" transform={`rotate(${turn} ${x} ${y})`} fill={i % 3 ? '#fff' : '#FFB21E'} />
              ))}
            </svg>
            <span className={s.label}>
              <b>{t(`meal.${m.id}`)}</b>
              <span className={s.note}>
                {eaten ? `${number(eaten.kcal)} kcal` : m.plan ? rich('food.plan', (most) => <span>{most}</span>, { kcal: m.plan }) : t('food.notLogged')}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
