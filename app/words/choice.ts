import { note } from '../account/outbox';
import { LANGUAGE_COOKIE, isLang, type LangId } from './languages';

/* The language somebody picked, on the profile or the sign-in page. It is kept in this browser, and in the person's
   account too once they are signed in. Until they pick one, the server goes by the browser's own language. */

const YEAR = 31_536_000;
/** Where it was kept before the whole app had languages, when it was only the coach's. */
const OLD_KEY = LANGUAGE_COOKIE;
const watchers = new Set<() => void>();

export function pickedLanguage(): LangId | null {
  const kept = document.cookie.split('; ').find((c) => c.startsWith(`${LANGUAGE_COOKIE}=`))?.slice(LANGUAGE_COOKIE.length + 1);
  return isLang(kept) ? kept : null;
}
/** The picked one, or else the one the page is in. */
export const readLanguage = () => pickedLanguage() ?? (document.documentElement.lang as LangId);

function keep(lang: LangId | null) {
  document.cookie = `${LANGUAGE_COOKIE}=${lang ?? ''}; path=/; max-age=${lang ? YEAR : 0}; samesite=lax`;
  watchers.forEach((tell) => tell());
}

/** For the one that comes from the account, which does not have to be sent back. */
export function replaceLanguage(lang: LangId) {
  if (pickedLanguage() !== lang) keep(lang);
}
export function setLanguage(lang: LangId) {
  replaceLanguage(lang);
  note('language', 0);
}
export function forgetLanguage() {
  if (pickedLanguage()) keep(null);
}

/** Calls `tell` when another one is picked. Returns how to stop. */
export function watchLanguage(tell: () => void) {
  watchers.add(tell);
  try {
    const old = window.localStorage.getItem(OLD_KEY);
    window.localStorage.removeItem(OLD_KEY);
    if (isLang(old) && !pickedLanguage()) keep(old);
  } catch { /* Not allowed, so there is no old one. */ }
  return () => { watchers.delete(tell); };
}
