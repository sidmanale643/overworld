import type { LangId } from '../../words/languages';
import { sarvamKey } from './model';

/* The coach's ears and voice: Dictate turns a recording into text, and Bulbul reads a reply aloud. */

/** https://docs.sarvam.ai/api-reference/dictate/clip */
const DICTATE_URL = 'https://api.sarvam.ai/v2/dictate';
const DICTATE_MODEL = 'dictate-v1';
/** https://docs.sarvam.ai/api-reference/text-to-speech/convert */
const BULBUL_URL = 'https://api.sarvam.ai/text-to-speech';
const BULBUL_MODEL = 'bulbul:v3';
const SPEAKER = 'shubh';

/** What Dictate takes in one go, along with 30 seconds. */
export const LARGEST_RECORDING = 10_000_000;
/** What Bulbul takes in one go. */
const LONGEST_SPEECH = 2500;

async function sarvam(url: string, init: { headers?: HeadersInit; body: BodyInit; signal: AbortSignal }) {
  const response = await fetch(url, { ...init, method: 'POST', headers: { ...init.headers, 'api-subscription-key': sarvamKey() } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}: ${(await response.text()).slice(0, 500)}`);
  return response.json();
}

/** The words in a recording. Empty when nobody spoke. */
export async function listen(recording: Blob, lang: LangId, signal: AbortSignal): Promise<string> {
  const body = new FormData();
  // Browsers add the codec to the type, as in "audio/webm;codecs=opus".
  const type = recording.type.split(';')[0];
  body.set('file', new Blob([recording], { type }), `recording.${type.split('/')[1]}`);
  body.set('model', DICTATE_MODEL);
  body.set('language_code', `${lang}-IN`);
  const { text } = await sarvam(DICTATE_URL, { body, signal });
  return text.trim();
}

/** The text read aloud, as MP3. */
export async function speak(text: string, lang: LangId, signal: AbortSignal): Promise<Blob> {
  const { audios } = await sarvam(BULBUL_URL, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text.slice(0, LONGEST_SPEECH),
      // Bulbul calls Odia "od". Dictate calls it "or".
      language_code: lang === 'or' ? 'od-IN' : `${lang}-IN`,
      model: BULBUL_MODEL,
      speaker: SPEAKER,
      output_audio_codec: 'mp3',
      // Reads numbers and English words, such as "458 kcal", in the reply's language.
      enable_preprocessing: true,
    }),
    signal,
  });
  return new Blob(audios.map((audio: string) => Buffer.from(audio, 'base64')), { type: 'audio/mpeg' });
}
