import { dayOf, type QuestLog } from '../history/store';
import { useWords } from '../words/Words';
import { COLOUR, FLOORS, XP_PER_FLOOR } from './data';
import s from './Week.module.css';

const INK = '#1D1B54';

function House({ floors }: { floors: string[] }) {
  return (
    <svg width="42" height="109" viewBox="0 0 42 109" role="img" aria-label={`${floors.length * XP_PER_FLOOR} XP`}>
      {Array.from({ length: FLOORS }, (_, i) => {
        const y = 94 - i * 13;
        const colour = floors[i];
        const window = colour ? { fill: INK, stroke: 'none' } : { fill: 'none', stroke: '#BDBCDA' };
        return (
          <g key={i} style={{ transitionDelay: `${i * 90}ms` }}>
            <rect className={s.floor} x="2" y={y} width="38" height="13" fill={colour ?? '#fff'} stroke={INK} strokeWidth="1.8" />
            {[8, 18, 28].map((x) => <rect key={x} x={x} y={y + 4} width="5" height="5" strokeWidth="1.2" {...window} />)}
          </g>
        );
      })}
      <path className={s.floor} style={{ transitionDelay: `${FLOORS * 90}ms` }} d="M.9 16L21 3L41.100 16Z" fill={floors.length === FLOORS ? floors[FLOORS - 1] : '#fff'} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/** The week that `today` is in, from Monday. Each quest colours its floors, in the order they are always listed. */
export function Week({ today, quests }: { today: number; quests: QuestLog[] }) {
  const { t, calendar } = useWords();
  const now = new Date(today);
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return (
    <ul className={s.week} aria-label={t('today.week')}>
      {calendar.days.map((name, i) => {
        const day = new Date(now.getFullYear(), now.getMonth(), monday + i).getTime();
        const floors = quests.filter((q) => dayOf(q.at) === day).sort((a, b) => a.id - b.id)
          .flatMap((q) => Array<string>(Math.floor(q.xp / XP_PER_FLOOR)).fill(COLOUR[q.quest]));
        return (
          <li key={name} className={day === today ? s.today : undefined} aria-current={day === today ? 'date' : undefined}>
            <House floors={floors} />
            <span>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}
