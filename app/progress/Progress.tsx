'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { questLogs, workoutLogs } from '../history/store';
import { useDay } from '../quests/useDay';
import type { Key } from '../words/dictionary';
import { useWords } from '../words/Words';
import { BestSets } from './BestSets';
import { LiftChart } from './LiftChart';
import { Street, detailOf } from './Street';
import { WeightChart } from './WeightChart';
import { DAY_FLOOR_XP, MONTH_FLOOR_XP, RANGES, buildStreet, statsFor, type Range } from './data';
import s from './progress.module.css';
import ui from './ui.module.css';

const HINT = { '4w': 'progress.pickDay', '12w': 'progress.pickWeek', '12m': 'progress.pickMonth' } as const satisfies Record<Range, Key>;

export function Progress() {
  const words = useWords();
  const { t, rich } = words;
  /* All of this is only known in the browser: what was logged, and the person's own date. */
  const quests = questLogs.use();
  const workouts = workoutLogs.use();
  const today = useDay()?.today;
  const street = useMemo(() => (quests && workouts && today ? buildStreet(quests, workouts, today) : null), [quests, workouts, today]);
  const [range, setRange] = useState<Range>('4w');
  const [changed, setChanged] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const pick = (next: Range) => {
    if (next === range) return;
    setRange(next);
    setChosen(null);
    setChanged(true);
  };
  const started = !!quests?.length || !!workouts?.length;
  const detail = !street || chosen === null ? null : detailOf(words, street, range, chosen);
  const byMonth = range === '12m';

  return (
    <div className={s.page}>
      <div className={`${s.wrap} ${s.head} ${started ? '' : s.empty}`}>
        <h1>{t('progress.title')}</h1>
        {started && (
          <div className={`${ui.pick} ${s.range}`} role="group" aria-label={t('progress.range')}>
            {RANGES.map((r) => (
              <button key={r} type="button" aria-pressed={r === range} onClick={() => pick(r)}>{t(`progress.${r}`)}</button>
            ))}
          </div>
        )}
        <p className={s.intro}><span>{t(byMonth ? 'progress.houseMonth' : 'progress.houseDay')}</span> <span>{t('progress.floor', { xp: byMonth ? MONTH_FLOOR_XP : DAY_FLOOR_XP })}</span></p>
        <p className={s.detail} aria-live="polite">
          {detail ? <><b>{detail.title}</b> <span>{detail.body}</span></>
            : started ? <span className={s.hint}>{t(HINT[range])}</span>
            : street && <span>{rich('progress.first', (page) => <Link href="/today" className={ui.link}>{page}</Link>)}</span>}
        </p>
      </div>

      {street && <Street key={range} houses={street} range={range} fresh={changed} chosen={chosen} onChoose={setChosen} />}

      <div className={s.wrap}>
        <ul className={s.key}>
          <li><i style={{ background: 'var(--train)' }} />{t(byMonth ? 'nav.workout' : 'progress.workoutFloors')}</li>
          <li><i style={{ background: 'var(--water)' }} />{t('progress.water')}</li>
          <li><i style={{ background: 'var(--park)' }} />{t('progress.park')}</li>
          <li><i style={{ background: 'var(--food)' }} />{t('progress.dinner')}</li>
          <li><i style={{ background: 'var(--pink)' }} />{t(byMonth ? 'progress.fullDay' : 'past.everyQuest')}</li>
        </ul>

        {street && started && (
          <dl className={s.stats}>
            {statsFor(words, street, range).map((stat) => (
              <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>
            ))}
          </dl>
        )}
        {street && !!workouts?.length && (
          <div className={s.columns}>
            <LiftChart street={street} range={range} />
            <WeightChart street={street} range={range} />
            <BestSets workouts={workouts} />
          </div>
        )}
      </div>
    </div>
  );
}
