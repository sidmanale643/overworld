import { z } from 'zod';
import { createClient } from '../../../lib/supabase/server';
import { generateForAccount } from '../../quests/service/account';
import { generateQuests, questContext } from '../../quests/service/generate';

export const maxDuration = 60;
const Body = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('account'), timeZone: z.string().min(1).max(100),
    regenerate: z.boolean().default(false), completed: z.array(z.enum(['train', 'water', 'park', 'food'])).max(4).default([]) }),
  z.object({ mode: z.literal('guest'), context: questContext }),
]);

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success || JSON.stringify(body.data).length > 50_000) return Response.json({ error: 'Invalid quest request' }, { status: 400 });
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]);
    if (body.data.mode === 'guest') {
      return Response.json({ plan: await generateQuests(body.data.context, signal) });
    }
    const db = await createClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) return Response.json({ error: 'Sign in required' }, { status: 401 });
    const { data, error } = await db.rpc('ensure_daily_quests', { p_time_zone: body.data.timeZone });
    if (error) throw error;
    const result = await generateForAccount(db, user.id, data, body.data.completed, body.data.regenerate, signal);
    return Response.json(result);
  } catch {
    return Response.json({ error: 'Quest generation unavailable' }, { status: 503 });
  }
}
