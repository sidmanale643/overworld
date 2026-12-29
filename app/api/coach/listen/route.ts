import { z } from 'zod';
import { LARGEST_RECORDING, listen } from '../../../coach/agent/voice';
import { LANG_IDS } from '../../../words/languages';

export const maxDuration = 30;

const Body = z.object({
  lang: z.enum(LANG_IDS),
  recording: z.file().min(1).max(LARGEST_RECORDING).refine((file) => file.type.startsWith('audio/'), 'Not a sound recording'),
});

/** The words in a recording: `{ text }`. Empty when nobody spoke. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const body = Body.safeParse(form && Object.fromEntries(form));
  if (!body.success) return Response.json({ error: z.prettifyError(body.error) }, { status: 400 });

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(25_000)]);
    return Response.json({ text: await listen(body.data.recording, body.data.lang, signal) });
  } catch (error) {
    if (!request.signal.aborted) console.error('Coach, listening:', error);
    return Response.json({ error: 'The coach could not hear that' }, { status: 502 });
  }
}
