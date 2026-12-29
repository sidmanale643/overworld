/* The three drawings: a day, a week of small days, and a month. The ground is y = 0 and houses grow upwards. */
import type { QuestId } from '../history/store';
import { FLOORS, FLOORS_PER_DAY, MONTH_FLOORS, isBuilt, isFull, monthFloors, tally, type Day, type Month, type Week } from './data';
import s from './street.module.css';

const FILL: Record<QuestId, string> = { train: 'var(--train)', water: 'var(--water)', park: 'var(--park)', food: 'var(--food)' };
const INK = 'var(--ink)';
const LINE = 'var(--line)';

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const dayFloors = (d: Day): QuestId[] => d.done.flatMap((q) => Array<QuestId>(FLOORS[q]).fill(q));

/* The line under the houses. It is drawn far past the houses so that it reaches both edges of the window. */
export function Ground() {
  return <path className={s.ground} d="M-4000 0H4000" fill="none" stroke={INK} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />;
}

type Windows = { xs: number[]; w: number; h: number; drop: number; thin: number };

function Floors({ colours, count, width, height, windows, line = 2, delay }: {
  colours: (string | undefined)[]; count: number; width: number; height: number; windows?: Windows; line?: number; delay: number;
}) {
  return Array.from({ length: count }, (_, i) => {
    const y = -height * (i + 1);
    const fill = colours[i];
    return (
      <g key={i}>
        <rect
          className={fill ? s.floor : undefined} style={fill ? { animationDelay: `${delay + i * 25}ms` } : undefined}
          y={y} width={width} height={height} fill={fill ?? '#fff'} stroke={INK} strokeWidth={line} vectorEffect="non-scaling-stroke"
        />
        {windows && (
          <path
            d={windows.xs.map((x) => box(x, y + windows.drop, windows.w, windows.h)).join('')}
            fill={fill ? INK : 'none'} stroke={fill ? 'none' : LINE} strokeWidth={windows.thin} vectorEffect="non-scaling-stroke"
          />
        )}
      </g>
    );
  });
}

const DAY_WINDOWS = { xs: [7.1, 17.6, 28.1], w: 7, h: 9, drop: 6, thin: 1.4 };

export function DayHouse({ day, order, ground }: { day: Day; order: number; ground: boolean }) {
  return (
    <svg className={s.dayHouse} viewBox="0 -178 45 178" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ground && <Ground />}
      {isBuilt(day) ? (
        <>
          <Floors colours={dayFloors(day).map((q) => FILL[q])} count={FLOORS_PER_DAY} width={42} height={22} windows={DAY_WINDOWS} delay={order * 12} />
          <path d="M-3 -154L21 -174L45 -154Z" fill={isFull(day) ? 'var(--pink)' : '#fff'} stroke={INK} strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </>
      ) : (
        <path d="M10 0v-9M21 0v-14M32 0v-9" fill="none" stroke={LINE} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

/* Seen from further away: no windows, so that the colours stay clear at this size. */
export function WeekOfHouses({ week, order, ground }: { week: Week; order: number; ground: boolean }) {
  return (
    <svg className={s.weekHouses} viewBox="0 -136 96 136" preserveAspectRatio="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ground && <Ground />}
      {week.days.map((day, i) => (
        <g key={day.date} transform={`translate(${i * 14} 0)`}>
          {isBuilt(day) ? (
            <>
              <Floors colours={dayFloors(day).map((q) => FILL[q])} count={FLOORS_PER_DAY} width={12} height={17} line={1.6} delay={order * 25} />
              <path d="M-1 -119L6 -133L13 -119Z" fill={isFull(day) ? 'var(--pink)' : '#fff'} stroke={INK} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </>
          ) : (
            <path d="M2.5 0v-4M6 0v-7M9.5 0v-4" fill="none" stroke={LINE} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
          )}
        </g>
      ))}
    </svg>
  );
}

const MONTH_WINDOWS = { xs: [6, 18.5, 31, 43.5], w: 6.5, h: 5.5, drop: 3.2, thin: 1.1 };

/* The width stretches to fit its column, which is why these drawings have no curves. */
export function MonthHouse({ month, ground }: { month: Month; ground: boolean }) {
  const t = tally(month.days);
  const attic = Math.min(5, t.full);
  return (
    <svg className={s.monthHouse} viewBox="0 -178 56 178" preserveAspectRatio="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ground && <Ground />}
      <Floors colours={monthFloors(t).map((q) => FILL[q])} count={MONTH_FLOORS} width={56} height={12} windows={MONTH_WINDOWS} delay={month.index * 25} />
      <path d="M-3 -144L28 -176L59 -144Z" fill="#fff" stroke={INK} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {Array.from({ length: attic }, (_, i) => (
        <rect key={i} x={28 - (attic * 7 - 2) / 2 + i * 7} y="-155" width="5" height="7.5" fill="var(--pink)" stroke={INK} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
