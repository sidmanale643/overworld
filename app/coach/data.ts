/* The coach page's types, and the questions a new chat offers. Replies come from the agent in `agent/`. */

import type { LangId } from '../words/languages';
import type { Key } from '../words/dictionary';

/* Each script's Unicode block, to tell which language a typed message is in. */
const SCRIPTS: [RegExp, LangId][] = [
  [/[\u0980-\u09FF]/, 'bn'], [/[\u0A00-\u0A7F]/, 'pa'], [/[\u0A80-\u0AFF]/, 'gu'], [/[\u0B00-\u0B7F]/, 'or'],
  [/[\u0B80-\u0BFF]/, 'ta'], [/[\u0C00-\u0C7F]/, 'te'], [/[\u0C80-\u0CFF]/, 'kn'], [/[\u0D00-\u0D7F]/, 'ml'],
];

/** The coach answers in the language the message is written in. Hindi and Marathi share a script, so the pick decides. */
export function languageOf(text: string, current: LangId): LangId {
  if (/[\u0904-\u0963\u0966-\u097F]/.test(text)) return current === 'mr' ? 'mr' : 'hi';
  const hit = SCRIPTS.find(([script]) => script.test(text));
  if (hit) return hit[1];
  return /[a-z]/i.test(text) ? 'en' : current;
}

export type MealItem = {
  id: string;
  name: string;
  /** Its name in the language of the chat, unless that is English. */
  localName?: string;
  /** For one, in kcal and grams. Cards from before the grams were kept only have the kcal. */
  kcal: number;
  protein?: number; carbs?: number; fat?: number;
  amount: number;
  step: number;
  /** The largest amount the card goes to. 12 if it is not there. */
  most?: number;
  /** Counted in this, such as bowls. Without it the amount shows as "× 2". */
  unit?: { one: string; many: string };
};
export type Meal = { name: string; items: MealItem[]; /** They pressed the card's button. */ logged?: boolean; /** Its entry in the history. */ logId?: number };

export type Message = { id: number; from: 'me' | 'coach'; lang: LangId; text: string; meal?: Meal; /** An error, not something the coach said. */ failed?: true };

/** Sent with one tap, in the picked language. */
export const ASKS = ['coach.askTrain', 'coach.askLift', 'coach.askDinner', 'coach.askSore'] as const satisfies Key[];
