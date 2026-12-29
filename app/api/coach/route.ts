import { z } from 'zod';
import { askCoach } from '../../coach/agent/agent';
import { aboutSchema } from '../../coach/aboutSchema';
import { LANG_IDS } from '../../words/languages';

export const maxDuration = 60;
const GIVE_UP_AFTER = 55_000;
const LONGEST_TURN = 4000;
/** In characters. A month of training and a full day of food come to about a third of this. */
const MOST_ABOUT = 30_000;

const Body = z.object({
  lang: z.enum(LANG_IDS),
  about: aboutSchema.refine((about) => JSON.stringify(about).length <= MOST_ABOUT, 'Too much about the person'),
  turns: z.array(z.object({ from: z.enum(['me', 'coach']), text: z.string().trim().min(1).transform((text) => text.slice(0, LONGEST_TURN)) }))
    .min(1).max(30)
    .refine((turns) => turns.at(-1)?.from === 'me', 'The last turn must be from the person'),
});

/** The coach's reply to a chat: `{ text, meal? }`. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: z.prettifyError(body.error) }, { status: 400 });

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(GIVE_UP_AFTER)]);
    return Response.json(await askCoach(body.data.turns, body.data.lang, body.data.about, signal));
  } catch (error) {
    if (!request.signal.aborted) console.error('Coach:', error);
    return Response.json({ error: 'The coach could not answer' }, { status: 502 });
  }
}
