'use client';

import { useEffect, useRef, useState } from 'react';
import { Face } from './Figure';
import { MealCard } from './MealCard';
import type { Meal, Message } from './data';
import s from './ChatLog.module.css';
import ui from './ui.module.css';

export function ChatLog({ messages, waiting, playing, onPlay, onStop, onMeal, onLogged, onRetry, onStatus }: {
  messages: Message[];
  waiting: boolean;
  /** The reply being read aloud. */
  playing: number | null;
  onPlay: (message: Message) => void;
  onStop: () => void;
  onMeal: (id: number, meal: Meal) => void;
  onLogged: () => void;
  /** Asks the last question again. */
  onRetry: () => void;
  onStatus: (text: string) => void;
}) {
  const log = useRef<HTMLDivElement>(null);
  const shown = useRef(messages.length);
  const [scrolled, setScrolled] = useState(false);

  // In a short window the log starts at the latest message. Phones start at the heading instead.
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, []);

  // Bring a new message into view. The log scrolls on wide screens, the page scrolls on phones.
  useEffect(() => {
    if (messages.length === shown.current && !waiting) return;
    shown.current = messages.length;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (window.matchMedia('(max-width: 767px)').matches) window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
    else log.current?.scrollTo({ top: log.current.scrollHeight, behavior });
  }, [messages.length, waiting]);

  const last = messages.at(-1);
  // It failed, they stopped it, or the page was closed before the reply came.
  const unanswered = !waiting && last && (last.failed || last.from === 'me');

  return (
    <div
      ref={log}
      className={scrolled ? `${s.log} ${s.scrolled}` : s.log}
      role="log"
      aria-label="Chat with your coach"
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
    >
      {messages.map((m) => (m.from === 'me' ? (
        <p key={m.id} className={s.mine} lang={m.lang}>{m.text}</p>
      ) : (
        <div key={m.id} className={s.reply}>
          <Face className={s.face} mood={playing === m.id ? 'talking' : 'ready'} />
          <div className={s.says}>
            <p lang={m.lang}>{m.text}</p>
            <button
              type="button"
              className={s.speaker}
              aria-pressed={playing === m.id}
              aria-label="Play this reply"
              onClick={() => (playing === m.id ? onStop() : onPlay(m))}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" />
                <path className={s.wave} d="M15.500 9a4.200 4.200 0 0 1 0 6" />
                <path className={s.wave} d="M18 6.500a7.800 7.800 0 0 1 0 11" />
              </svg>
            </button>
          </div>
          {m.meal && <MealCard meal={m.meal} onChange={(meal) => onMeal(m.id, meal)} onLogged={onLogged} onStatus={onStatus} />}
        </div>
      )))}
      {waiting && (
        <div className={s.reply} aria-hidden="true">
          <Face className={s.face} mood="thinking" />
          <div className={`${s.says} ${s.waiting}`}><i /><i /><i /></div>
        </div>
      )}
      {unanswered && <button type="button" className={`${ui.btn} ${ui.small} ${s.retry} ${last.failed ? '' : s.right}`} onClick={onRetry}>Try again</button>}
    </div>
  );
}
