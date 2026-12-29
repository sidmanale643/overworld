'use client';

import { useEffect, useRef, useState } from 'react';
import { useWords } from '../words/Words';
import type { Message } from './data';

/** 10 ms of nothing. */
const SILENCE = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

async function fetchSpeech({ text, lang }: Message): Promise<string> {
  const response = await fetch('/api/coach/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, lang }),
  });
  if (!response.ok) throw new Error(`Speaking answered ${response.status}`);
  return URL.createObjectURL(await response.blob());
}

/** Reads replies aloud, one at a time. Each is fetched once, the first time it is played. */
export function useSpeech(onStatus: (text: string) => void) {
  const { t } = useWords();
  const [playing, setPlaying] = useState<number | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  const wanted = useRef<number | null>(null);
  const muted = useRef(false);
  const fetched = useRef(new Map<number, string>());

  function want(id: number | null) {
    wanted.current = id;
    setPlaying(id);
  }

  /** Phones only let a page make sound from a tap. Playing silence in the tap lets the same player speak later. */
  function unlock() {
    if (player.current) return;
    player.current = new Audio(SILENCE);
    player.current.play().catch(() => {});
  }

  function stop() {
    want(null);
    player.current?.pause();
  }

  async function play(message: Message) {
    if (muted.current) return;
    unlock();
    stop();
    want(message.id);
    const audio = player.current!;
    try {
      const url = fetched.current.get(message.id) ?? (await fetchSpeech(message));
      fetched.current.set(message.id, url);
      if (wanted.current !== message.id) return;
      audio.src = url;
      audio.onended = () => { if (wanted.current === message.id) want(null); };
      await audio.play();
    } catch {
      if (wanted.current !== message.id) return;
      want(null);
      onStatus(t('coach.notRead'));
    }
  }

  /** Quiet while the person talks, so the mic does not hear the coach. */
  function mute(on: boolean) {
    muted.current = on;
    if (!on) return;
    unlock();
    stop();
  }

  useEffect(() => {
    const urls = fetched.current;
    return () => {
      wanted.current = null;
      player.current?.pause();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  return { playing, play, stop, mute };
}
