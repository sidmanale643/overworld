'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { useWords } from '../words/Words';
import { labelsThatFit, nearest, ticksAround } from './axis';
import { liftPoints, liftsIn, type Range, type Street } from './data';
import { useWidth } from './useWidth';
import s from './charts.module.css';

const TOP = 22;
const BASE = 190;
/** Below this there is no room for a number under a point. */
const LOW = 150;

/** Not there when nothing was lifted in the range. */
export function LiftChart({ street, range }: { street: Street; range: Range }) {
  const w = useWords();
  const { t } = w;
  const [picked, setPicked] = useState('');
  const [near, setNear] = useState<number | null>(null);
  const [plot, width] = useWidth<HTMLDivElement>(416);

  const lifts = liftsIn(street, range);
  if (!lifts.length) return null;
  const lift = lifts.includes(picked) ? picked : lifts[0];
  const title = w.name(lift);
  const points = liftPoints(w, street, range, lift);
  const last = points.length - 1;
  const values = points.map((p) => p.value);
  const ticks = ticksAround(Math.min(...values), Math.max(...values));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];

  const many = points.length > 4;
  const right = width >= 400 ? width - 16 : width;
  const [first, end] = [40, many ? width - 56 : right - 40];
  const span = points[last].at - points[0].at || 1;
  const x = (at: number) => (last ? first + ((at - points[0].at) / span) * (end - first) : (first + end) / 2);
  const y = (value: number) => BASE - ((value - low) / (high - low)) * (BASE - TOP);
  const xs = points.map((p) => x(p.at));

  const active = near !== null && near <= last ? near : last;
  const labels = labelsThatFit(xs, many && range === '12m' ? 40 : 58);

  const follow = (e: PointerEvent<SVGSVGElement>) => setNear(nearest(xs, e.clientX - e.currentTarget.getBoundingClientRect().left));

  return (
    <section aria-labelledby="lift-title">
      <h2 id="lift-title">{title}</h2>
      <div className={s.note}>{t('progress.maxInKg')} {lifts.length > 1 && <LiftPicker lifts={lifts} value={lift} onChange={(name) => { setPicked(name); setNear(null); }} />}</div>

      <div ref={plot} className={s.plot}>
        <svg
          width={width} height="226" viewBox={`0 0 ${width} 226`} aria-hidden="true"
          onPointerMove={follow} onPointerDown={follow} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setNear(null); }}
        >
          <rect width={width} height="226" fill="none" pointerEvents="all" />
          {ticks.map((tick) => (
            <g key={tick}>
              <path className={s.grid} d={`M34 ${y(tick)}H${right}`} />
              <text className={s.axis} x="0" y={y(tick) + 4.5}>{tick}</text>
            </g>
          ))}
          {points.map((p, i) => labels.has(i) && <text key={p.at} className={s.axis} x={xs[i] + (many ? 0 : i === 0 ? -3.5 : 1)} y="219" textAnchor="middle">{p.label}</text>)}

          <path className={s.line} d={points.map((p, i) => `${i ? 'L' : 'M'}${xs[i]} ${y(p.value)}`).join('')} />
          {points.map((p, i) => <circle key={p.at} className={s.dot} cx={xs[i]} cy={y(p.value)} r={i === active ? 10 : many ? 5 : 7} />)}
          <ValueLabel x={xs[active]} y={y(points[active].value)} side={active !== last ? 'above' : many ? 'right' : last && y(points[last].value) < LOW ? 'below' : 'above'} text={String(Math.round(points[active].value))} />
        </svg>
        <div className={s.unseen}>
          <table>
            <caption>{t('progress.maxOver', { lift: title, range: t(`progress.${range}`) })}</caption>
            <thead><tr><th scope="col">{t('progress.date')}</th><th scope="col">{t('progress.bestSet')}</th><th scope="col">{t('progress.max')}</th></tr></thead>
            <tbody>{points.map((p) => <tr key={p.at}><th scope="row">{p.label}</th><td>{p.set}</td><td>{p.value.toFixed(1)} kg</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* Above a point, below the last of a few unless the dates are there, to the right of the last of many. */
const SPOT = {
  above: { dx: -4, dy: -18, anchor: 'middle' },
  below: { dx: 3.5, dy: 36, anchor: 'middle' },
  right: { dx: 17, dy: 6.5, anchor: 'start' },
} as const;

function ValueLabel({ x, y, side, text }: { x: number; y: number; side: keyof typeof SPOT; text: string }) {
  const { dx, dy, anchor } = SPOT[side];
  return <text className={s.value} x={x + dx} y={y + dy} textAnchor={anchor}>{text}</text>;
}

function LiftPicker({ lifts, value, onChange }: { lifts: string[]; value: string; onChange: (name: string) => void }) {
  const { t, name } = useWords();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
    const away = (e: globalThis.PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };

  return (
    <span
      ref={box}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) close(); }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <button ref={button} type="button" className={s.change} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>{t('progress.changeLift')}</button>
      {open && (
        <span id={id} className={s.menu} role="group" aria-label={t('progress.lifts')}>
          {lifts.map((lift) => (
            <button key={lift} type="button" aria-pressed={lift === value} onClick={() => { onChange(lift); close(); }}>{name(lift)}</button>
          ))}
        </span>
      )}
    </span>
  );
}
