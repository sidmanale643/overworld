'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { PLAN } from './data';
import s from './Plan.module.css';
import ui from './ui.module.css';

export function Plan({ onChange, onUse, onStatus }: { onChange: () => void; onUse: () => void; onStatus: (text: string) => void }) {
  const [inUse, setInUse] = useState(false);
  const [open, setOpen] = useState(false); // Phones only. On wide screens the plan is always open.
  const section = useRef<HTMLElement>(null);
  const bar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!section.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); bar.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  function toggleUse() {
    onStatus(inUse ? 'Plan no longer in use' : 'Plan in use');
    if (!inUse) onUse();
    setInUse(!inUse);
  }
  function change() {
    setOpen(false);
    onChange();
  }

  const names = [s.plan, open && s.open, inUse && s.inUse].filter(Boolean).join(' ');
  return (
    <section ref={section} className={names} aria-label={PLAN.title}>
      <h2 className={s.title}>{PLAN.title}</h2>
      <h2 className={s.barTitle}>
        <button ref={bar} type="button" className={s.bar} aria-expanded={open} aria-controls="plan-days" onClick={() => setOpen(!open)}>
          {inUse && <Icon name="tick" />}{PLAN.title}<span className={s.chevron}><Icon name="down" /></span>
        </button>
      </h2>
      <div id="plan-days" className={s.panel}>
        <ul>
          {PLAN.days.map((d) => (
            <li key={d.day}><span className={ui.soft}>{d.day}</span><b>{d.name}</b><span className={ui.soft}>{d.sets} sets</span></li>
          ))}
        </ul>
        <div className={s.row}>
          <button type="button" className={`${ui.btn} ${ui.small} ${s.use}`} onClick={toggleUse}>
            {inUse ? <><Icon name="tick" />Plan in use</> : 'Use this plan'}
          </button>
          <button type="button" className={`${ui.btn} ${ui.small}`} onClick={change}>Change it</button>
        </div>
      </div>
    </section>
  );
}
