import { z } from 'zod';
import { createClient } from '../../../lib/supabase/server';
import { askCoach } from '../../coach/agent/agent';
import { Person } from '../../coach/agent/person';
import { LANG_IDS } from '../../coach/data';

export const maxDuration = 60;
const GIVE_UP_AFTER = 55_000;
const LONGEST_TURN = 4000;

const Body = z.object({
  lang: z.enum(LANG_IDS),
  turns: z.array(z.object({ from: z.enum(['me', 'coach']), text: z.string().trim().min(1).transform((text) => text.slice(0, LONGEST_TURN)) }))
    .min(1).max(30)
    .refine((turns) => turns.at(-1)?.from === 'me', 'The last turn must be from the person'),
});

/** The coach's reply to a chat: `{ text, meal? }`. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: z.prettifyError(body.error) }, { status: 400 });

  try {
    const db = await createClient();
    const { data: session } = await db.auth.getClaims();
    if (!session) return Response.json({ error: 'Sign in first' }, { status: 401 });

    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(GIVE_UP_AFTER)]);
    const person = new Person(db, session.claims.sub, signal);
    return Response.json(await askCoach(body.data.turns, body.data.lang, person, signal));
  } catch (error) {
    if (!request.signal.aborted) console.error('Coach:', error);
    return Response.json({ error: 'The coach could not answer' }, { status: 502 });
  }
}
