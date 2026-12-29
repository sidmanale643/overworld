'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { Key, Words } from '../words/dictionary';
import { useWords } from '../words/Words';
import {
  describeDay, describeMonth, describeWeek, isBuilt, weekName, weeksIn,
  type Detail, type Range, type Street as Houses,
} from './data';
import { DayHouse, MonthHouse, WeekOfHouses } from './houses';
import s from './street.module.css';

export function detailOf(w: Words, houses: Houses, range: Range, index: number): Detail {
  if (range === '12m') return describeMonth(w, houses.months[index]);
  const weeks = weeksIn(houses, range);
  return range === '12w' ? describeWeek(w, weeks[index]) : describeDay(w, weeks[Math.floor(index / 7)].days[index % 7]);
}

const LAYOUT = {
  '4w': { className: s.byDay, name: 'progress.byDay' },
  '12w': { className: s.byWeek, name: 'progress.byWeek' },
  '12m': { className: s.byMonth, name: 'progress.byMonth' },
} as const satisfies Record<Range, { className: string; name: Key }>;

export function Street({ houses, range, fresh, chosen, onChoose }: {
  houses: Houses; range: Range; fresh: boolean; chosen: number | null; onChoose: (index: number) => void;
}) {
  const words = useWords();
  const { t, calendar } = words;
  const band = useRef<HTMLDivElement>(null);
  const { className, name } = LAYOUT[range];
  const { months } = houses;
  const weeks = weeksIn(houses, range);
  const days = weeks.flatMap((w) => w.days);
  const count = range === '4w' ? days.length : range === '12w' ? weeks.length : months.length;
  const now = range === '4w' ? days.findIndex((d) => d.state === 'today') : count - 1;
  const stop = chosen ?? now;

  /* On a phone the four weeks are a strip that scrolls sideways. Open it at this week, with a bit of last week in view. */
  useEffect(() => {
    const phone = window.matchMedia('(max-width: 767px)');
    const open = () => {
      const el = band.current;
      const week = el?.querySelector<HTMLElement>('[data-now]');
      if (el && week) el.scrollLeft = week.offsetLeft - 64;
    };
    open();
    phone.addEventListener('change', open);
    return () => phone.removeEventListener('change', open);
  }, []);

  /* On the strip, a house that is half out of view slides in when it is chosen. */
  const slideIn = (house: HTMLElement) => {
    const el = band.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const [view, box] = [el.getBoundingClientRect(), house.getBoundingClientRect()];
    const by = Math.min(0, box.left - view.left - 20) || Math.max(0, box.right - view.right + 20);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (by) el.scrollBy({ left: by, behavior: calm ? 'auto' : 'smooth' });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowRight: stop + 1, ArrowDown: stop + 1, ArrowLeft: stop - 1, ArrowUp: stop - 1, Home: 0, End: count - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const next = Math.min(count - 1, Math.max(0, moves[e.key]));
    onChoose(next);
    band.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  const house = (index: number, children: ReactNode) => {
    const { title, body } = detailOf(words, houses, range, index);
    return (
      <button
        key={index} type="button" role="radio" aria-checked={chosen === index} aria-label={`${title}. ${body}`}
        tabIndex={stop === index ? 0 : -1} className={s.house} onClick={(e) => { onChoose(index); slideIn(e.currentTarget); }}
      >{children}</button>
    );
  };

  return (
    <div ref={band} className={`${s.band} ${className} ${fresh ? s.fresh : ''}`}>
      <div className={s.track} role="radiogroup" aria-label={t(name)} onKeyDown={onKeyDown}>
        {range === '4w' && weeks.map((week, w) => (
          <div key={week.start} className={s.week} data-now={week.current ? '' : undefined}>
            <div className={s.days}>
              {week.days.map((day, d) => house(w * 7 + d, (
                <>
                  <DayHouse day={day} order={w * 7 + d} ground={d === 0} />
                  <span className={`${s.tag} ${day.state === 'today' ? s.now : ''} ${isBuilt(day) ? '' : s.quiet}`}>{calendar.letters[d]}</span>
                </>
              )))}
            </div>
            <p className={s.weekName}>{weekName(words, week)}</p>
          </div>
        ))}
        {range === '12w' && weeks.map((week, i) => house(i, (
          <>
            <WeekOfHouses week={week} order={i} ground={i % 3 === 0} />
            <span className={`${s.tag} ${week.current ? s.now : ''}`}>{weekName(words, week)}</span>
          </>
        )))}
        {range === '12m' && months.map((month, i) => house(i, (
          <>
            <MonthHouse month={month} ground={i % 6 === 0} />
            <span className={`${s.tag} ${month.current ? s.now : ''}`}>{calendar.shortMonths[month.month]}</span>
          </>
        )))}
      </div>
    </div>
  );
}
