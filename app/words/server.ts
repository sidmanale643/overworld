import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { en } from './en';
import { LANGUAGE_COOKIE, isLang, type LangId } from './languages';
import { makeWords, type Calendar, type Dictionary, type Key, type Translation } from './dictionary';

/* The dictionaries, on the server. Only the one that is needed goes to the browser. */

const TRANSLATIONS: Record<Exclude<LangId, 'en'>, () => Promise<{ default: { sentences: Partial<Translation['sentences']>; names: Translation['names'] } }>> = {
  hi: () => import('./translations/hi.json'), bn: () => import('./translations/bn.json'),
  gu: () => import('./translations/gu.json'), kn: () => import('./translations/kn.json'),
  ml: () => import('./translations/ml.json'), mr: () => import('./translations/mr.json'),
  or: () => import('./translations/or.json'), pa: () => import('./translations/pa.json'),
  ta: () => import('./translations/ta.json'), te: () => import('./translations/te.json'),
};

/** The one they picked, or else the first of the browser's own languages that the app has. */
export const currentLanguage = cache(async (): Promise<LangId> => {
  const picked = (await cookies()).get(LANGUAGE_COOKIE)?.value;
  if (isLang(picked)) return picked;
  const wanted = (await headers()).get('accept-language') ?? '';
  return wanted.split(',').map((tag) => tag.trim().slice(0, 2).toLowerCase()).find(isLang) ?? 'en';
});

function calendarOf(lang: LangId): Calendar {
  const written = (month: number, day: number, how: Intl.DateTimeFormatOptions) => new Date(2024, month, day).toLocaleDateString(lang, how);
  const months = Array.from({ length: 12 }, (_, m) => m);
  // 1 January 2024 was a Monday.
  const days = Array.from({ length: 7 }, (_, d) => d + 1);
  return {
    months: months.map((m) => written(m, 1, { month: 'long' })),
    shortMonths: months.map((m) => written(m, 1, { month: 'short' })),
    days: days.map((d) => written(0, d, { weekday: 'short' })),
    letters: days.map((d) => written(0, d, { weekday: 'narrow' })),
  };
}

export const loadDictionary = cache(async (): Promise<Dictionary> => {
  const lang = await currentLanguage();
  const { sentences, names } = lang === 'en' ? { sentences: en, names: {} } : (await TRANSLATIONS[lang]()).default;
  // A sentence that has no translation yet is shown in English.
  return { lang, sentences: { ...en, ...sentences }, names, calendar: calendarOf(lang) };
});

export const serverWords = async () => makeWords(await loadDictionary());

/** For a page's `generateMetadata`. */
export const titled = (key: Key) => async (): Promise<Metadata> => ({ title: (await loadDictionary()).sentences[key] as string });
