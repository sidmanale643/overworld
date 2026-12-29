'use client';

import { useState, type PointerEvent } from 'react';
import { useWords } from '../words/Words';
import { labelsThatFit, nearest, ticksUpTo } from './axis';
import { liftedBars, type Range, type Street } from './data';
import { useWidth } from './useWidth';
import s from './charts.module.css';

const BASE = 190;
const TALLEST = 156.7;

const thousands = (n: number) => (n < 1000 ? `${n}` : `${n / 1000}K`);
const short = (n: number) => (n < 1000 ? `${n}` : n < 10_000 ? `${(n / 1000).toFixed(1)}K` : `${Math.round(n / 1000)}K`);

/** Not there when nothing was lifted in the range. */
export function WeightChart({ street, range }: { street: Street; range: Range }) {
  const w = useWords();
  const { t, number } = w;
  const [near, setNear] = useState<number | null>(null);
  const [plot, width] = useWidth<HTMLDivElement>(416);

  const bars = liftedBars(w, street, range);
  const last = bars.length - 1;
  const max = Math.max(...bars.map((b) => b.value));
  if (!max) return null;
  const ticks = ticksUpTo(max);
  const right = width >= 400 ? width - 16 : width;
  const left = Math.max(34, ...ticks.map((tick) => thousands(tick).length * 9 + 7));

  const many = bars.length > 4;
  /* Four bars sit a little apart from the axis, twelve use all the room there is. */
  const pitch = many ? (right - left) / bars.length : (right - left + 2) / 4;
  const barWidth = many ? pitch * 0.6 : Math.min(40, pitch * 0.5);
  const xs = bars.map((_, i) => left + pitch * (i + 0.5) + (many ? 0 : 6 * (width / 416)));
  const heights = bars.map((b) => (b.value / max) * TALLEST);
  const corner = Math.min(6, barWidth / 4);

  const labels = many ? labelsThatFit(xs, range === '12w' ? 62 : 36) : new Set(xs.keys());
  const highest = bars.findIndex((b) => b.value === max);
  const active = near !== null && near <= last ? near : null;

  const follow = (e: PointerEvent<SVGSVGElement>) => setNear(nearest(xs, e.clientX - e.currentTarget.getBoundingClientRect().left));

  return (
    <section aria-labelledby="weight-title">
      <h2 id="weight-title">{t('progress.lifted')}</h2>
      <p className={s.note}>{active === null ? t(range === '12m' ? 'progress.eachMonth' : 'progress.eachWeek') : <>{bars[active].title}: <b>{number(bars[active].value)} kg</b></>}</p>

      <div ref={plot} className={s.plot}>
        <svg
          width={width} height="226" viewBox={`0 0 ${width} 226`} aria-hidden="true"
          onPointerMove={follow} onPointerDown={follow} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setNear(null); }}
        >
          <rect width={width} height="226" fill="none" pointerEvents="all" />
          {ticks.map((tick) => {
            const y = BASE - (tick / max) * TALLEST;
            return (
              <g key={tick}>
                <path className={s.grid} d={`M${left} ${y}H${right}`} />
                <text className={s.axis} x="0" y={y + 4.5}>{thousands(tick)}</text>
              </g>
            );
          })}
          <path className={s.base} d={`M${left} ${BASE}H${right}`} />
          {bars.map((b, i) => {
            const [x, top] = [xs[i] - barWidth / 2, BASE - heights[i]];
            /* A week or month can still be at 0 kg. */
            const round = Math.min(corner, heights[i]);
            const inner = barWidth - round * 2;
            return (
              <g key={b.label}>
                <path className={s.bar} d={`M${x} ${BASE}V${top + round}q0 ${-round} ${round} ${-round}h${inner}q${round} 0 ${round} ${round}V${BASE}z`} />
                {b.value > 0 && (!many || i === highest || i === last) && <text className={many ? `${s.barValue} ${s.barValueTight}` : s.barValue} x={xs[i]} y={top - 9} textAnchor="middle">{many ? short(b.value) : number(b.value)}</text>}
                {labels.has(i) && <text className={i === active ? s.axisOn : s.axis} x={Math.min(xs[i], width - (i === last && range !== '12m' ? 34 : 0))} y="219" textAnchor="middle">{b.label}</text>}
              </g>
            );
          })}
        </svg>
        <div className={s.unseen}>
          <table>
            <caption>{t('progress.liftedOver', { range: t(`progress.${range}`) })}</caption>
            <thead><tr><th scope="col">{t(range === '12m' ? 'progress.month' : 'progress.week')}</th><th scope="col">{t('progress.total')}</th></tr></thead>
            <tbody>{bars.map((b) => <tr key={b.label}><th scope="row">{b.title}</th><td>{number(b.value)} kg</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
