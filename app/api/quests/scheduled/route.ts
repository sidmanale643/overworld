import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../../../lib/supabase/database.types';
import { supabaseEnv } from '../../../../lib/supabase/env';
import { generateForAccount } from '../../../quests/service/account';

export const maxDuration = 60;

/** Called by the Supabase cron job, with a bounded amount of work per tick. */
export async function POST(request: Request) {
  const token = process.env.QUEST_WORKER_TOKEN;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !key || request.headers.get('authorization') !== `Bearer ${token}`) {
    return Response.json({ error: 'Worker unavailable' }, { status: 401 });
  }
  const { url } = supabaseEnv();
  const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: users, error } = await db.rpc('due_llm_quest_users', { p_limit: 6 });
  if (error) return Response.json({ error: 'Could not load due quests' }, { status: 503 });
  let generated = 0;
  let failed = 0;
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(48_000)]);
  for (let i = 0; i < users.length; i += 3) {
    await Promise.all(users.slice(i, i + 3).map(async ({ user_id }) => {
      try {
        const { data, error } = await db.rpc('prepare_llm_daily_quest', { p_user: user_id });
        if (error) throw error;
        await generateForAccount(db, user_id, data, [], false, signal);
        generated++;
      } catch { failed++; }
    }));
  }
  return Response.json({ generated, failed });
}
