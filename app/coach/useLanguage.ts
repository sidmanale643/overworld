import { useSyncExternalStore } from 'react';
import { LANG_IDS, type LangId } from './data';

/* The language the coach speaks. Picked on the profile page and kept in this browser. */

const KEY = 'overworld.language';
const FIRST: LangId = 'en';
const watchers = new Set<() => void>();
/** Used when the browser does not let the page store anything. */
let unstored: LangId | null = null;

function read(): LangId {
  if (unstored) return unstored;
  try {
    const kept = window.localStorage.getItem(KEY) as LangId;
    return LANG_IDS.includes(kept) ? kept : FIRST;
  } catch {
    return FIRST;
  }
}

function watch(onChange: () => void) {
  watchers.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    watchers.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function setLanguage(lang: LangId) {
  try {
    window.localStorage.setItem(KEY, lang);
    unstored = null;
  } catch {
    unstored = lang;
  }
  watchers.forEach((tell) => tell());
}

export const useLanguage = () => useSyncExternalStore(watch, read, () => FIRST);
