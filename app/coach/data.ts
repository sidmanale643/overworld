/* The coach page's languages and types, the questions a new chat offers, and the made-up plan. Replies come
   from the agent in `agent/`. */

export const LANG_IDS = ['hi', 'en', 'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ta', 'te'] as const;
export type LangId = (typeof LANG_IDS)[number];

export type Language = {
  id: LangId;
  name: string;
  letter: string;
  /** How the coach greets in it. */
  hello: string;
  /** Its own colour. Five are the plain tokens, the other six are two tokens mixed. */
  colour: string;
};

const mix = (a: string, b: string, share = 50) => `color-mix(in oklch, var(--${a}) ${share}%, var(--${b}))`;

export const LANGUAGES: Language[] = [
  { id: 'hi', name: 'Hindi', letter: 'अ', hello: 'नमस्ते', colour: 'var(--pink)' },
  { id: 'en', name: 'English', letter: 'A', hello: 'Hello', colour: 'var(--train)' },
  { id: 'bn', name: 'Bengali', letter: 'অ', hello: 'নমস্কার', colour: 'var(--water)' },
  { id: 'gu', name: 'Gujarati', letter: 'અ', hello: 'નમસ્તે', colour: 'var(--food)' },
  { id: 'kn', name: 'Kannada', letter: 'ಅ', hello: 'ನಮಸ್ಕಾರ', colour: mix('water', 'park') },
  { id: 'ml', name: 'Malayalam', letter: 'അ', hello: 'നമസ്കാരം', colour: mix('food', 'train') },
  { id: 'mr', name: 'Marathi', letter: 'म', hello: 'नमस्कार', colour: mix('water', 'pink', 35) },
  { id: 'or', name: 'Odia', letter: 'ଅ', hello: 'ନମସ୍କାର', colour: 'var(--park)' },
  { id: 'pa', name: 'Punjabi', letter: 'ਅ', hello: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', colour: mix('park', 'train') },
  { id: 'ta', name: 'Tamil', letter: 'அ', hello: 'வணக்கம்', colour: mix('food', 'pink') },
  { id: 'te', name: 'Telugu', letter: 'అ', hello: 'నమస్కారం', colour: mix('water', 'pink', 72) },
];

const byId = new Map(LANGUAGES.map((l) => [l.id, l]));
export const language = (id: LangId) => byId.get(id)!;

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
  /** kcal for one. */
  kcal: number;
  amount: number;
  step: number;
  /** Counted in this, such as bowls. Without it the amount shows as "× 2". */
  unit?: { one: string; many: string };
};
export type Meal = { name: string; items: MealItem[]; /** They pressed the card's button. */ logged?: boolean; /** Its entry in the history. */ logId?: number };

export type Message = { id: number; from: 'me' | 'coach'; lang: LangId; text: string; meal?: Meal; /** An error, not something the coach said. */ failed?: true };

/** Sent with one tap. The coach answers them in the picked language. */
export const ASKS = ['What do I train today?', 'Which lift needs work?', 'What’s good for dinner?', 'My shoulder is sore'];

export const PLAN = {
  title: 'Three days for strength',
  request: 'I want to change my strength plan',
  days: [
    { day: 'Mon', name: 'Pull Day', sets: 16 },
    { day: 'Wed', name: 'Push Day', sets: 16 },
    { day: 'Fri', name: 'Leg Day', sets: 17 },
  ],
};
