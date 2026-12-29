'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMe } from '../account/profile';
import { useDay } from '../quests/useDay';
import { useDailyQuests } from '../quests/useDailyQuests';
import type { LangId } from '../words/languages';
import { useWords } from '../words/Words';
import { aboutMe } from './about';
import type { About } from './aboutSchema';
import { Asks } from './Asks';
import { ChatBar } from './ChatBar';
import { ChatLog } from './ChatLog';
import { Composer } from './Composer';
import { useChats } from './useChats';
import { useKeyboardInset } from './useKeyboardInset';
import { useSpeech } from './useSpeech';
import { languageOf, type Message } from './data';
import s from './Coach.module.css';

/** The last messages, as many as the coach gets to see. */
const REMEMBERED = 20;

async function askCoach(chat: Message[], lang: LangId, about: About, signal: AbortSignal): Promise<Pick<Message, 'text' | 'meal'>> {
  const turns = chat.filter((m) => !m.failed).slice(-REMEMBERED).map(({ from, text }) => ({ from, text }));
  const response = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang, turns, about }),
    signal,
  });
  if (!response.ok) throw new Error(`The coach answered ${response.status}`);
  return response.json();
}

async function hear(recording: Blob, lang: LangId, signal: AbortSignal): Promise<string> {
  const body = new FormData();
  body.set('lang', lang);
  body.set('recording', recording);
  const response = await fetch('/api/coach/listen', { method: 'POST', body, signal });
  if (!response.ok) throw new Error(`Listening answered ${response.status}`);
  return (await response.json()).text;
}

export function Coach() {
  const { chats, open, loaded, ...store } = useChats();
  /** The chats that are waiting for a reply. */
  const [waiting, setWaiting] = useState<number[]>([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');
  /** Working out what they said into the mic. */
  const [hearing, setHearing] = useState(false);
  const { t, lang } = useWords();
  const me = useMe();
  const plan = useDailyQuests(useDay()?.today);

  const page = useRef<HTMLElement>(null);
  const probe = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const leaving = useRef<AbortController>(null);
  const asking = useRef(new Map<number, AbortController>());

  const { playing, play, stop, mute } = useSpeech(setStatus);

  useKeyboardInset(page, probe);
  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller;
    return () => controller.abort();
  }, []);

  const messages = chats.find((c) => c.id === open)?.messages ?? [];
  const busy = open !== null && waiting.includes(open);

  /** Gets a reply to the last message of a chat. It lands in that chat, even if another one is open by then. */
  async function answer(id: number, asks: LangId, aloud = false) {
    if (asking.current.has(id)) return;
    const asked = new AbortController();
    const signal = AbortSignal.any([asked.signal, leaving.current!.signal]);
    asking.current.set(id, asked);
    setWaiting((list) => [...list, id]);
    try {
      const said = await askCoach(store.find(id)!.messages, asks, aboutMe(me, plan), signal);
      if (signal.aborted) return;
      const reply = store.add(id, { from: 'coach', lang: asks, ...said });
      if (aloud && store.isOpen(id)) play(reply);
    } catch {
      if (!signal.aborted) store.add(id, { from: 'coach', lang, text: t('coach.failed'), failed: true });
    } finally {
      asking.current.delete(id);
      setWaiting((list) => list.filter((other) => other !== id));
    }
  }

  /** `aloud`: read the reply out too, because they talked instead of typing. */
  function send(id: number | null, text: string, lang: LangId, aloud = false) {
    const chat = id ?? store.start();
    if (!store.find(chat)) return;
    store.add(chat, { from: 'me', lang, text });
    answer(chat, lang, aloud);
  }

  function sendDraft() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    send(open, text, languageOf(text, lang));
  }

  /** Sends what they said. False if there were no words in it. */
  async function sendSpoken(recording: Blob) {
    setHearing(true);
    const text = await hear(recording, lang, leaving.current!.signal).finally(() => setHearing(false));
    if (text) send(open, text, languageOf(text, lang), true);
    return text !== '';
  }

  function retry() {
    if (open === null) return;
    store.change(open, (list) => list.filter((m) => !m.failed));
    const question = store.find(open)?.messages.at(-1);
    if (question) answer(open, question.lang);
  }

  function stopAnswer() {
    if (open === null) return;
    asking.current.get(open)?.abort();
    setStatus(t('coach.stopped'));
  }

  function goTo(id: number | null) {
    stop();
    setDraft('');
    flushSync(() => store.show(id));
    // The page scrolls on phones only. An earlier chat opens at its latest message.
    window.scrollTo({ top: id && window.matchMedia('(max-width: 767px)').matches ? document.documentElement.scrollHeight : 0 });
    // On phones this would open the keyboard over the suggestions.
    if (id === null && window.matchMedia('(pointer: fine)').matches) input.current?.focus();
  }

  function remove(id: number) {
    if (id === open) stop();
    asking.current.get(id)?.abort();
    store.remove(id);
  }

  return (
    <main ref={page} className={s.page}>
      <div className={s.chat}>
        {open !== null && <h1 className={s.srOnly}>{t('coach.yours')}</h1>}
        <ChatBar chats={chats} open={open} onNew={() => goTo(null)} onOpen={goTo} onDelete={remove} onRestore={store.restore} />
        {!loaded ? <div className={s.loading} /> : open === null ? <Asks name={me && me !== 'failed' ? me.name : ''} busy={hearing} onAsk={(text) => send(null, text, lang)} /> : (
          <ChatLog
            key={open} messages={messages} waiting={busy} playing={playing} onPlay={play} onStop={stop}
            onMeal={(id, meal) => store.change(open, (list) => list.map((m) => (m.id === id ? { ...m, meal } : m)), false)}
            onRetry={retry} onStatus={setStatus}
          />
        )}
        <Composer ref={input} draft={draft} onDraft={setDraft} onSend={sendDraft} onTalk={mute} onSpoken={sendSpoken} onStatus={setStatus} busy={busy} onStop={stopAnswer} />
      </div>
      <i ref={probe} className={s.probe} aria-hidden="true" />
      <p className={s.srOnly} role="status">{status}</p>
    </main>
  );
}
