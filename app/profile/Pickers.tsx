'use client';

import type { KeyboardEvent } from 'react';
import { useWords } from '../words/Words';
import s from './profile.module.css';
import ui from './ui.module.css';

type Name = { label?: string; labelledBy?: string };

/** Choose as many as you like. */
export function PickMany({ options, value, onChange, label, labelledBy }: Name & {
  options: string[]; value: string[]; onChange: (value: string[]) => void;
}) {
  const { name } = useWords();
  return (
    <div className={ui.pick} role="group" aria-label={label} aria-labelledby={labelledBy}>
      {options.map((option) => {
        const on = value.includes(option);
        // Filtering the full list keeps the order fixed, so on and off again counts as no change.
        const next = () => options.filter((o) => (o === option ? !on : value.includes(o)));
        return <button key={option} type="button" aria-pressed={on} onClick={() => onChange(next())}>{name(option)}</button>;
      })}
    </div>
  );
}

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Choose exactly one. The arrow keys move the choice, as with radio buttons. `fill` spans the row on phones. */
export function PickOne({ options, value, onChange, fill = false, label, labelledBy }: Name & {
  options: string[]; value: string; onChange: (value: string) => void; fill?: boolean;
}) {
  const { name } = useWords();
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = STEP[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (options.indexOf(value) + step + options.length) % options.length;
    onChange(options[next]);
    (e.currentTarget.children[next] as HTMLElement).focus();
  }
  return (
    <div className={fill ? `${ui.pick} ${s.fill}` : ui.pick} role="radiogroup" aria-label={label} aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
      {options.map((option) => (
        <button key={option} type="button" role="radio" aria-checked={option === value} tabIndex={option === value ? 0 : -1} onClick={() => onChange(option)}>
          {name(option)}
        </button>
      ))}
    </div>
  );
}
