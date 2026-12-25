import { useSyncExternalStore } from 'react';
import { note } from '../account/outbox';
import { LANG_IDS, type LangId } from './data';

/* The language the coach speaks. Picked on the profile page. It is kept in this browser, and in the person's
   account too once they are signed in. */

const KEY = 'overworld.language';
const FIRST: LangId = 'en';
const watchers = new Set<() => void>();
/** Used when the browser does not let the page store anything. */
let unstored: LangId | null = null;

export function readLanguage(): LangId {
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

/** For the one that comes from the account, which does not have to be sent back. */
export function replaceLanguage(lang: LangId) {
  try {
    window.localStorage.setItem(KEY, lang);
    unstored = null;
  } catch {
    unstored = lang;
  }
  watchers.forEach((tell) => tell());
}
export function setLanguage(lang: LangId) {
  replaceLanguage(lang);
  note('language', 0);
}

export const useLanguage = () => useSyncExternalStore(watch, readLanguage, () => FIRST);
