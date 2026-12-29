import { z } from 'zod';
import { speak } from '../../../coach/agent/voice';
import { LANG_IDS } from '../../../words/languages';

export const maxDuration = 30;

const Body = z.object({ lang: z.enum(LANG_IDS), text: z.string().trim().min(1).max(8000) });

/** The text read aloud, as MP3. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: z.prettifyError(body.error) }, { status: 400 });

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(25_000)]);
    return new Response(await speak(body.data.text, body.data.lang, signal), { headers: { 'Content-Type': 'audio/mpeg' } });
  } catch (error) {
    if (!request.signal.aborted) console.error('Coach, speaking:', error);
    return Response.json({ error: 'The coach could not say that' }, { status: 502 });
  }
}
