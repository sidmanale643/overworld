import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './database.types';
import { supabaseEnv } from './env';

/** Supabase for server components, route handlers and server actions. Make a new one for each request. */
export async function createClient() {
  const { url, key } = supabaseEnv();
  const jar = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          /* Server components can't set cookies. Refreshing the session in the proxy covers that once there is sign-in. */
        }
      },
    },
  });
}
