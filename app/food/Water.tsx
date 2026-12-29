'use client';

import { dayOf, waterLogs } from '../history/store';
import { useWords } from '../words/Words';
import { GLASSES, GLASS_LITRES, glassesOn } from '../quests/rules';
import { useDay } from '../quests/useDay';
import { useDailyQuests } from '../quests/useDailyQuests';
import s from './Water.module.css';
import ui from './ui.module.css';

export function Water() {
  const { t } = useWords();
  const kept = waterLogs.use();
  const plan = useDailyQuests(useDay()?.today);
  const target = plan?.water.glasses ?? GLASSES;
  const goal = target * GLASS_LITRES;
  const level = kept ? glassesOn(kept, dayOf(Date.now())) : 0;
  const setLevel = (glasses: number) => waterLogs.save({ id: dayOf(Date.now()), at: Date.now(), glasses });
  const full = level >= target;
  return (
    <section aria-labelledby="water">
      <div className={s.row}>
        <div>
          <h2 id="water" className={s.title}>{t('water.title')}</h2>
          <p aria-live="polite">{t(full ? 'water.full' : 'water.of', { litres: level * GLASS_LITRES, goal })}</p>
        </div>
        <button type="button" className={`${ui.btn} ${s.pour}`} aria-disabled={full} aria-label={t('water.add')} onClick={() => !full && setLevel(level + 1)}>+ 250 ml</button>
      </div>
      <div className={s.glasses} role="group" aria-label={t('water.glasses')}>
        {Array.from({ length: GLASSES }, (_, i) => {
          const n = i + 1;
          return (
            // Choosing the last full glass empties it, so the level can also go back to nothing.
            <button key={n} type="button" aria-pressed={n <= level} aria-label={t('water.glass', { number: n, litres: n * GLASS_LITRES })} onClick={() => setLevel(n === level ? n - 1 : n)}>
              <svg viewBox="0 0 57 120" preserveAspectRatio="none" aria-hidden="true">
                <path className={s.water} d="M3.034 24.840L7.410 118.500H49.590L53.966 24.840z" />
                <path d="M1.500 1.500L7.410 118.500H49.590L55.500 1.500z" />
              </svg>
            </button>
          );
        })}
      </div>
    </section>
  );
}
