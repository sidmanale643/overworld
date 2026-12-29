'use client';

import Link from 'next/link';
import { useMe } from '../account/profile';
import { questLogs } from '../history/store';
import { levelOf, XP_PER_LEVEL } from '../quests/rules';
import { useWords } from '../words/Words';
import s from './Nav.module.css';

type Tab = 'today' | 'workout' | 'food' | 'coach' | 'progress';

const TABS: { id: Tab; icon: string }[] = [
  { id: 'today', icon: 'M9 4L3.5 6.5v13.5L9 17.5l6 2.5l5.5-2.5V4L15 6.5zM9 4v13.5M15 6.5V20' },
  { id: 'workout', icon: 'M7 7v10M3.5 9.5v5M17 7v10M20.5 9.5v5M7 12h10' },
  { id: 'food', icon: 'M7 3.5v5a2.5 2.5 0 0 0 5 0v-5M9.5 11v9.5M17.5 20.5V3.5c-2.5 1-3.5 4-3.5 8.5h3.5' },
  { id: 'coach', icon: 'M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3' },
  { id: 'progress', icon: 'M4 20.5V10.5l4-3.5l4 3.5v10M12 20.5V6.5L16 3l4 3.5v14M2.5 20.5h19M7 13.5h2M7 17h2M15 9.5h2M15 13.5h2M15 17h2' },
];

const HOUSES = 20;

/** The first letter as a reader sees it, so that a vowel sign stays with its consonant ("कि", not "क"). */
function initialOf(name: string) {
  const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name);
  return first?.segment.toUpperCase();
}

export function Nav({ active, profile = false }: { active?: Tab; profile?: boolean }) {
  const quests = questLogs.use();
  const me = useMe();
  const { t } = useWords();
  const { level, xp } = levelOf(quests ?? []);
  const earned = t('nav.xp', { xp, all: XP_PER_LEVEL });
  const filled = Math.floor((xp / XP_PER_LEVEL) * HOUSES);
  const initial = me && me !== 'failed' ? initialOf(me.name) : undefined;
  return (
    <>
      <header className={s.bar}>
        <Link href="/today" className={s.name}>Overworld</Link>
        <nav className={s.links} aria-label={t('nav.main')}>
          {TABS.map(({ id }) => (
            <Link key={id} href={`/${id}`} className={id === active ? s.on : undefined} aria-current={id === active ? 'page' : undefined}>{t(`nav.${id}`)}</Link>
          ))}
        </nav>
        <div className={s.me}>
          {/* Not known until the browser has read it. The room is kept, so that nothing moves. */}
          <span className={s.level} style={quests ? undefined : { visibility: 'hidden' }}>
            <span>{t('nav.level', { level })}</span>
            <span role="img" aria-label={earned} title={earned}>
              <svg className={s.houses} viewBox="0 0 238 20" aria-hidden="true">
                {Array.from({ length: HOUSES }, (_, i) => (
                  <path key={i} d={`M${1 + i * 12} 18.5V8.5L${5.5 + i * 12} 3L${10 + i * 12} 8.5V18.5Z`} fill={i < filled ? '#FFB21E' : '#fff'} stroke="#1D1B54" strokeWidth="1.6" strokeLinejoin="round" />
                ))}
              </svg>
              <span className={s.meter}><i style={{ width: `${(xp / XP_PER_LEVEL) * 100}%` }} /></span>
            </span>
          </span>
          <Link href="/profile" className={profile ? `${s.face} ${s.faceOn}` : s.face} aria-label={t('nav.profile')} aria-current={profile ? 'page' : undefined}>
            {initial ?? (me !== undefined && (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500" /></svg>
            ))}
          </Link>
        </div>
      </header>
      <nav className={s.tabs} aria-label={t('nav.main')}>
        {TABS.map(({ id, icon }) => (
          <Link key={id} href={`/${id}`} className={id === active ? s.tabOn : undefined} aria-current={id === active ? 'page' : undefined}>
            <span><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg></span>
            {t(`nav.${id}`)}
          </Link>
        ))}
      </nav>
    </>
  );
}
