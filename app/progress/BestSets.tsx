import type { WorkoutLog } from '../history/store';
import { useWords } from '../words/Words';
import { bestEver, setsText, strength } from '../workout/past';
import s from './progress.module.css';

export function BestSets({ workouts }: { workouts: WorkoutLog[] }) {
  const { t, name, number } = useWords();
  const lifts = [...new Set(workouts.flatMap((w) => w.exercises.map((e) => e.name)))];
  const best = lifts.flatMap((lift) => {
    const set = bestEver(workouts, lift);
    return set && strength(set) > 0 ? [{ lift, set }] : [];
  }).sort((a, b) => strength(b.set) - strength(a.set));
  return (
    <section className={s.best} aria-labelledby="best-sets">
      <h2 id="best-sets">{t('progress.bestSets')}</h2>
      <ul>
        {best.map(({ lift, set }) => <li key={lift}><span>{name(lift)}</span><b>{setsText([set], number)}</b></li>)}
      </ul>
    </section>
  );
}
