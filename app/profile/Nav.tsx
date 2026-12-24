import Link from 'next/link';
import s from './Nav.module.css';

type Tab = 'today' | 'workout' | 'food' | 'coach' | 'progress';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'M9 4L3.500 6.500v13.500L9 17.500l6 2.500l5.500-2.500V4L15 6.500zM9 4v13.500M15 6.500V20' },
  { id: 'workout', label: 'Workout', icon: 'M7 7v10M3.500 9.500v5M17 7v10M20.500 9.500v5M7 12h10' },
  { id: 'food', label: 'Food', icon: 'M7 3.500v5a2.500 2.500 0 0 0 5 0v-5M9.500 11v9.500M17.500 20.500V3.500c-2.500 1-3.500 4-3.500 8.500h3.500' },
  { id: 'coach', label: 'Coach', icon: 'M12 3.500a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3' },
  { id: 'progress', label: 'Progress', icon: 'M4 20.500V10.500l4-3.500l4 3.500v10M12 20.500V6.500L16 3l4 3.500v14M2.500 20.500h19M7 13.500h2M7 17h2M15 9.500h2M15 13.500h2M15 17h2' },
];

const HOUSES = 20;

export function Nav({ active, profile = false, initial = 'A', level = 4, xp = 375, xpMax = 500 }: {
  active?: Tab; profile?: boolean; initial?: string; level?: number; xp?: number; xpMax?: number;
}) {
  const filled = Math.floor((xp / xpMax) * HOUSES);
  return (
    <>
      <header className={s.bar}>
        <Link href="/today" className={s.name}>Overworld</Link>
        <nav className={s.links} aria-label="Main">
          {TABS.map((t) => (
            <Link key={t.id} href={`/${t.id}`} className={t.id === active ? s.on : undefined} aria-current={t.id === active ? 'page' : undefined}>{t.label}</Link>
          ))}
        </nav>
        <div className={s.me}>
          <span className={s.level}>Level {level}</span>
          <svg className={s.houses} viewBox="0 0 238 20" aria-hidden="true">
            {Array.from({ length: HOUSES }, (_, i) => (
              <path key={i} d={`M${1 + i * 12} 18.500V8.500L${5.5 + i * 12} 3L${10 + i * 12} 8.500V18.500Z`} fill={i < filled ? '#FFB21E' : '#fff'} stroke="#1D1B54" strokeWidth="1.600" strokeLinejoin="round" />
            ))}
          </svg>
          <span className={s.xp}>{xp} of {xpMax} XP</span>
          <span className={s.meter} role="img" aria-label={`${xp} of ${xpMax} XP`}><i style={{ width: `${(xp / xpMax) * 100}%` }} /></span>
          <Link href="/profile" className={profile ? `${s.face} ${s.faceOn}` : s.face} aria-label="Profile" aria-current={profile ? 'page' : undefined}>{initial}</Link>
        </div>
      </header>
      <nav className={s.tabs} aria-label="Main">
        {TABS.map((t) => (
          <Link key={t.id} href={`/${t.id}`} className={t.id === active ? s.tabOn : undefined} aria-current={t.id === active ? 'page' : undefined}>
            <span><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg></span>
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
