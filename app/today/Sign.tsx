import type { Ref } from 'react';
import { Icon } from './Icon';
import s from './MapView.module.css';

/** A sign on the map. `useSigns` picks the side its label is on, and hides what does not fit. */
export function Sign({ ref, name, note, icon, fill }: { ref: Ref<HTMLDivElement>; name: string; note?: string; icon: string; fill: string }) {
  return (
    <div ref={ref} className={s.sign}>
      <div className={s.post}>
        <svg className={s.pole} width="20" height="46" viewBox="0 0 20 46" aria-hidden="true">
          <ellipse cx="10" cy="41" rx="9" ry="4.5" fill="#1D1B54" fillOpacity=".16" />
          <path d="M10 0V41" stroke="#1D1B54" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className={s.disc} style={{ background: fill }}><Icon d={icon} size={32} /></div>
      </div>
      <p className={s.label}>
        <b>{name}</b>
        {note && <span>{note}</span>}
      </p>
    </div>
  );
}
