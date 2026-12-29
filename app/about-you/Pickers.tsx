'use client';

import type { KeyboardEvent } from 'react';
import { useWords } from '../words/Words';
import ui from './ui.module.css';

type Name = { label?: string; labelledBy?: string };

/** Choose as many as you like. */
export function PickMany({ options, value, onChange, label, labelledBy }: Name & {
  options: readonly string[]; value: string[]; onChange: (value: string[]) => void;
}) {
  const { name } = useWords();
  return (
    <div className={ui.pick} role="group" aria-label={label} aria-labelledby={labelledBy}>
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <button key={option} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}>
            {name(option)}
          </button>
        );
      })}
    </div>
  );
}

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Choose one. Nothing has to be chosen to begin with. The arrow keys move the choice, as with radio buttons. */
export function PickOne<T extends string>({ options, value, onChange, className = '', label, labelledBy }: Name & {
  options: readonly T[]; value: T | undefined; onChange: (value: T) => void; className?: string;
}) {
  const { name } = useWords();
  const chosen = value === undefined ? -1 : options.indexOf(value);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = STEP[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (Math.max(chosen, 0) + step + options.length) % options.length;
    onChange(options[next]);
    (e.currentTarget.children[next] as HTMLElement).focus();
  }

  return (
    <div className={`${ui.pick} ${className}`} role="radiogroup" aria-label={label} aria-labelledby={labelledBy} onKeyDown={onKeyDown}>
      {options.map((option, i) => (
        <button key={option} type="button" role="radio" aria-checked={i === chosen} tabIndex={i === Math.max(chosen, 0) ? 0 : -1} onClick={() => onChange(option)}>
          {name(option)}
        </button>
      ))}
    </div>
  );
}
