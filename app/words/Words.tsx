'use client';

import { useRouter } from 'next/navigation';
import { createContext, use, useEffect, useMemo, type ReactNode } from 'react';
import { watchLanguage } from './choice';
import { makeWords, type Dictionary, type Words } from './dictionary';

const Current = createContext<Words | null>(null);

/** The language of every page. When another one is picked, the server writes the page again in that one. */
export function WordsProvider({ dictionary, children }: { dictionary: Dictionary; children: ReactNode }) {
  const router = useRouter();
  useEffect(() => watchLanguage(() => router.refresh()), [router]);
  const words = useMemo(() => makeWords(dictionary), [dictionary]);
  return <Current value={words}>{children}</Current>;
}

export function useWords(): Words {
  const words = use(Current);
  if (!words) throw new Error('useWords needs WordsProvider around it');
  return words;
}

/** Adds names that only one page needs, such as those of the foods. */
export function MoreNames({ names, children }: { names: Record<string, string>; children: ReactNode }) {
  const words = useWords();
  const more = useMemo((): Words => ({ ...words, name: (saved) => names[saved] ?? words.name(saved) }), [words, names]);
  return <Current value={more}>{children}</Current>;
}
