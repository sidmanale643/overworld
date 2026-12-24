'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { BLOCKS, GYM, PIN, type Point } from './data';
import s from './profile.module.css';
import ui from './ui.module.css';

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
};
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

export function GymMap() {
  const [saved, setSaved] = useState(PIN);
  const [draft, setDraft] = useState<Point | null>(null);
  const [message, setMessage] = useState('');
  const map = useRef<HTMLDivElement>(null);
  const pinButton = useRef<HTMLButtonElement>(null);
  const moveButton = useRef<HTMLButtonElement>(null);
  const grab = useRef<Point | null>(null);

  const moving = draft !== null;
  const pin = draft ?? saved;

  /** Keeps the whole pin on the map. The limits match the clamp() on .pin in the CSS. */
  function inside({ x, y }: Point): Point {
    const { clientWidth: w, clientHeight: h } = map.current!;
    return { x: clamp(x, 42 - w / 2, w / 2 - 42), y: clamp(y, 114 - h / 2, h / 2 - 8) };
  }

  function start() {
    flushSync(() => {
      setDraft(inside(saved));
      setMessage('');
    });
    pinButton.current?.focus({ preventScroll: true });
  }

  function stop(message: string) {
    grab.current = null;
    flushSync(() => {
      if (message && draft) setSaved(draft);
      setDraft(null);
      setMessage(message);
    });
    moveButton.current?.focus({ preventScroll: true });
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (!draft || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX - draft.x, y: e.clientY - draft.y };
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    if (!grab.current) return;
    setDraft(inside({ x: e.clientX - grab.current.x, y: e.clientY - grab.current.y }));
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'Escape') return stop('');
    const by = ARROWS[e.key];
    if (!by || !draft) return;
    e.preventDefault();
    const step = e.shiftKey ? 32 : 8;
    const next = inside({ x: draft.x + by.x * step, y: draft.y + by.y * step });
    const { clientWidth: w, clientHeight: h } = map.current!;
    setDraft(next);
    setMessage(`${Math.round((next.x / w + 0.5) * 100)}% across, ${Math.round((next.y / h + 0.5) * 100)}% down`);
  }

  const drawing = (
    <svg viewBox="0 0 72 108" width="72" height="108" aria-hidden="true">
      <path className={s.pinShape} d="M36 106C36 106 0 62 0 36A36 36 0 1 1 72 36C72 62 36 106 36 106Z" />
      <path className={s.pinIcon} transform="translate(18 18) scale(1.5)" d="M7 7v10M3.500 9.500v5M17 7v10M20.500 9.500v5M7 12h10" />
    </svg>
  );
  const place = { '--x': `${pin.x}px`, '--y': `${pin.y}px` } as CSSProperties;

  return (
    <section>
      <h2 className={s.hidden}>Your gym</h2>
      <div ref={map} className={s.map}>
        <svg className={s.blocks} width="536" height="300" viewBox="0 0 536 300" role="img" aria-label="Map of the streets around your gym">
          <g transform="rotate(-14 268 150)">
            {BLOCKS.map((b) => (
              <rect key={`${b.x},${b.y}`} x={b.x} y={b.y} width={b.w} height={b.h} rx="7" fill={b.colour ?? '#fff'} stroke={b.colour ? 'var(--ink)' : 'var(--line)'} />
            ))}
          </g>
        </svg>
        {moving ? (
          <button
            ref={pinButton} type="button" className={`${s.pin} ${s.pinMoving}`} style={place}
            aria-label="Gym pin" aria-describedby="pin-help"
            onPointerDown={onPointerDown} onPointerMove={onPointerMove}
            onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
            onKeyDown={onKeyDown}
          >
            {drawing}
          </button>
        ) : (
          <div className={s.pin} style={place}>{drawing}</div>
        )}
      </div>

      <div className={s.gym}>
        <div>
          <b>{GYM.name}</b>
          {moving
            ? <p id="pin-help" className={ui.soft}>Drag the pin<span className={s.touch}> to your gym</span><span className={s.keys}>, or use the arrow keys</span></p>
            : <p className={ui.soft}>{GYM.note}</p>}
        </div>
        <div className={s.gymButtons}>
          {moving ? (
            <>
              <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => stop('')}>Cancel</button>
              <button type="button" className={`${ui.btn} ${ui.small} ${ui.go}`} onClick={() => stop('Pin saved')}>Save</button>
            </>
          ) : (
            <button ref={moveButton} type="button" className={`${ui.btn} ${ui.small}`} onClick={start}>Move the pin</button>
          )}
        </div>
      </div>
      <span className={s.hidden} role="status">{message}</span>
    </section>
  );
}
