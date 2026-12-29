import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { questLogs } from '../history/store';
import { useWords } from '../words/Words';
import { allSets, clock, lift, lifted, record, type State } from './workout';
import { Barbell } from './Barbell';
import ui from './ui.module.css';
import s from './Summary.module.css';

export function Summary({ title, state, elapsed, at, onKeepGoing }: {
  title: string; state: State; elapsed: number; /** When it was finished. */ at: number; onKeepGoing: () => void;
}) {
  const { t, rich, name, number } = useWords();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  // Only the first workout of a day earns XP.
  const earned = questLogs.use()?.find((q) => q.quest === 'train' && q.at === at)?.xp;

  const sets = allSets(state);
  const done = sets.filter((x) => x.done).length;
  const records = state.exercises.flatMap((e) => {
    const r = record(e);
    return r ? [{ name: name(e.name), lift: lift(r.lift) }] : [];
  });

  return (
    <>
      <header className={s.top}>Overworld</header>
      <main className={s.main}>
        <div className={s.title}>
          <h1 ref={heading} tabIndex={-1}>{t('live.over', { name: title })}</h1>
          <p>{earned ? t('live.earned', { xp: earned }) : t('live.saved')}</p>
        </div>
        <Barbell big exercises={state.exercises} note={(e) => t('count.of', { n: e.sets.filter((x) => x.done).length, all: e.sets.length })} />
        <div className={s.foot}>
          <dl className={s.stats}>
            <div><dt>{t('live.lifted')}</dt><dd>{number(lifted(state))} <small>kg</small></dd></div>
            <div><dt>{t('live.sets')}</dt><dd>{rich('live.setsOfAll', (part) => <small>{part}</small>, { n: done, all: sets.length })}</dd></div>
            <div><dt>{t('live.time')}</dt><dd>{clock(elapsed)}</dd></div>
          </dl>
          {records.length > 0 && (
            <div className={s.records}>
              <h2>{t('live.newRecords', { n: records.length })}</h2>
              <ul>{records.map((r) => <li key={r.name}><b>{r.name}</b><span>{r.lift}</span></li>)}</ul>
            </div>
          )}
          <div className={s.actions}>
            <Link href="/today" className={`${ui.btn} ${ui.go} ${s.today}`}>{t('live.toToday')}</Link>
            {done < sets.length && <button type="button" className={ui.link} onClick={onKeepGoing}>{t('live.keepGoing')}</button>}
          </div>
        </div>
      </main>
    </>
  );
}
