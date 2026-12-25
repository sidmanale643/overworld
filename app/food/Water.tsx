'use client';

import { useState } from 'react';
import { useAccount } from '../account/session';
import { dayOf, waterLogs } from '../history/store';
import { GLASSES, GLASS_LITRES, START_GLASSES } from './data';
import s from './Water.module.css';
import ui from './ui.module.css';

const GOAL = GLASSES * GLASS_LITRES;

export function Water() {
  // Without an account it starts from made-up glasses, which are not kept.
  const [demo, setDemo] = useState(START_GLASSES);
  const signedIn = !!useAccount();
  const kept = waterLogs.use();
  const today = kept && dayOf(Date.now());
  const level = signedIn ? (kept?.find((w) => w.id === today)?.glasses ?? 0) : demo;
  function setLevel(glasses: number) {
    if (signedIn) waterLogs.save({ id: dayOf(Date.now()), at: Date.now(), glasses });
    else setDemo(glasses);
  }
  const full = level === GLASSES;
  return (
    <section aria-labelledby="water">
      <div className={s.row}>
        <div>
          <h2 id="water" className={s.title}>Water</h2>
          <p aria-live="polite">{level * GLASS_LITRES} of {GOAL} L{full && ', all done'}</p>
        </div>
        <button type="button" className={`${ui.btn} ${s.pour}`} aria-disabled={full} aria-label="Add 250 ml" onClick={() => !full && setLevel(level + 1)}>+ 250 ml</button>
      </div>
      <div className={s.glasses} role="group" aria-label="Glasses of 250 ml">
        {Array.from({ length: GLASSES }, (_, i) => {
          const n = i + 1;
          return (
            // Choosing the last full glass empties it, so the level can also go back to nothing.
            <button key={n} type="button" aria-pressed={n <= level} aria-label={`Glass ${n}, ${n * GLASS_LITRES} L`} onClick={() => setLevel(n === level ? n - 1 : n)}>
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
