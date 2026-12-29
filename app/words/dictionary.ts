import { Fragment, createElement, type ReactNode } from 'react';
import type { en } from './en';
import type { LangId } from './languages';

/* Turns a dictionary into the functions that the pages use. It works the same on the server and in the browser. */

type Sentences = typeof en;
export type Key = keyof Sentences;
/** What one file in `translations/` holds. A sentence that follows a number has two forms in every language. */
export type Translation = {
  sentences: { [K in Key]: Sentences[K] extends string ? string : { one: string; other: string } };
  names: Record<string, string>;
};

/** Written out on the server, because browsers do not know the months of every language: Chrome has none for Odia. */
export type Calendar = { months: string[]; shortMonths: string[]; /** From Monday. */ days: string[]; letters: string[] };
/** What the server sends to the browser. */
export type Dictionary = Translation & { lang: LangId; calendar: Calendar };

type Slots<S> = S extends `${string}{${infer Slot}}${infer Rest}` ? Slot | Slots<Rest> : never;
type SlotsOf<K extends Key> = K extends Key ? Slots<Sentences[K] extends { other: infer S } ? S : Sentences[K]> | (Sentences[K] extends string ? never : 'n') : never;
/** The slots of the sentence, if it has any. The number that picks between two forms is always {n}. */
type Values<K extends Key> = [SlotsOf<K>] extends [never] ? [] : [values: Record<SlotsOf<K>, string | number>];

export function makeWords({ lang, sentences, names, calendar }: Dictionary) {
  // All languages here are read with the digits 0 to 9, which the number fields take too.
  const numbers = new Intl.NumberFormat([lang === 'en' ? 'en-GB' : `${lang}-IN`, 'en-IN'], { maximumFractionDigits: 2, numberingSystem: 'latn' });
  const plurals = new Intl.PluralRules([lang, 'en']);
  const number = (n: number) => numbers.format(n);

  function t<K extends Key>(key: K, ...[values]: Values<K>): string {
    const given = (values ?? {}) as Record<string, string | number>;
    const said: string | { one: string; other: string } = sentences[key];
    const text = typeof said === 'string' ? said : said[plurals.select(Number(given.n)) === 'one' ? 'one' : 'other'];
    return text
      .replace(/\{(\w+)\}/g, (slot, name: string) => { const v = given[name]; return v === undefined ? slot : typeof v === 'number' ? number(v) : v; })
      // A space that does not break, so that a number stays with its unit.
      .replace(/(\d) (kcal|kg|g|L|ml|XP)(?![\p{L}\p{M}])/gu, '$1\u00a0$2');
  }

  const at = (time: number) => new Date(time);
  const date = (time: number) => `${at(time).getDate()} ${calendar.shortMonths[at(time).getMonth()]}`;
  return {
    lang, t, number, calendar,
    /** A sentence with a part between <s> and </s>, which `wrap` puts in its own element. */
    rich<K extends Key>(key: K, wrap: (part: string) => ReactNode, ...values: Values<K>): ReactNode {
      const [before, part, after] = t(key, ...values).split(/<s>(.*?)<\/s>/);
      return createElement(Fragment, null, before, part && wrap(part), after);
    },
    /** For what is saved in English, such as "Push Day", "Roti" or "Get stronger". What people typed themselves stays as it is. */
    name: (saved: string) => names[saved] ?? saved,
    /** "1 bowl (150 g)": the weight reads the same in every language. */
    portion: (saved: string) => names[saved] ?? saved.replace(/^[^(]+(?= \()/, (what) => names[what] ?? what),
    /** "25 Dec" */
    date,
    /** "Fri 25 Dec" */
    day: (time: number) => `${calendar.days[(at(time).getDay() + 6) % 7]} ${date(time)}`,
    /** "290 m" or "1.2 km" */
    distance: (metres: number) => (metres < 995 ? `${Math.max(10, Math.round(metres / 10) * 10)}\u00a0m` : `${(metres / 1000).toFixed(1)}\u00a0km`),
  };
}
export type Words = ReturnType<typeof makeWords>;

/** How many letters take up room in a line. Signs above and below a letter do not. */
export const letters = (text: string) => text.replace(/\p{Mn}/gu, '').length;
