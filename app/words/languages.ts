/* The languages of the app. The coach speaks the same ones. */

export const LANG_IDS = ['hi', 'en', 'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ta', 'te'] as const;
export type LangId = (typeof LANG_IDS)[number];
export const isLang = (id: unknown): id is LangId => LANG_IDS.includes(id as LangId);

/** The language somebody picked is kept in this cookie, so that the server can write the page in it. */
export const LANGUAGE_COOKIE = 'overworld.language';

export type Language = {
  id: LangId;
  /** In English, for the coach's instructions. */
  name: string;
  /** What its speakers call it. People see this one. */
  own: string;
  letter: string;
  /** How the coach greets in it. */
  hello: string;
  /** Its own colour. Five are the plain tokens, the other six are two tokens mixed. */
  colour: string;
};

const mix = (a: string, b: string, share = 50) => `color-mix(in oklch, var(--${a}) ${share}%, var(--${b}))`;

export const LANGUAGES: Language[] = [
  { id: 'hi', name: 'Hindi', own: 'हिन्दी', letter: 'अ', hello: 'नमस्ते', colour: 'var(--pink)' },
  { id: 'en', name: 'English', own: 'English', letter: 'A', hello: 'Hello', colour: 'var(--train)' },
  { id: 'bn', name: 'Bengali', own: 'বাংলা', letter: 'অ', hello: 'নমস্কার', colour: 'var(--water)' },
  { id: 'gu', name: 'Gujarati', own: 'ગુજરાતી', letter: 'અ', hello: 'નમસ્તે', colour: 'var(--food)' },
  { id: 'kn', name: 'Kannada', own: 'ಕನ್ನಡ', letter: 'ಅ', hello: 'ನಮಸ್ಕಾರ', colour: mix('water', 'park') },
  { id: 'ml', name: 'Malayalam', own: 'മലയാളം', letter: 'അ', hello: 'നമസ്കാരം', colour: mix('food', 'train') },
  { id: 'mr', name: 'Marathi', own: 'मराठी', letter: 'म', hello: 'नमस्कार', colour: mix('water', 'pink', 35) },
  { id: 'or', name: 'Odia', own: 'ଓଡ଼ିଆ', letter: 'ଅ', hello: 'ନମସ୍କାର', colour: 'var(--park)' },
  { id: 'pa', name: 'Punjabi', own: 'ਪੰਜਾਬੀ', letter: 'ਅ', hello: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', colour: mix('park', 'train') },
  { id: 'ta', name: 'Tamil', own: 'தமிழ்', letter: 'அ', hello: 'வணக்கம்', colour: mix('food', 'pink') },
  { id: 'te', name: 'Telugu', own: 'తెలుగు', letter: 'అ', hello: 'నమస్కారం', colour: mix('water', 'pink', 72) },
];

const byId = new Map(LANGUAGES.map((l) => [l.id, l]));
export const language = (id: LangId) => byId.get(id)!;
