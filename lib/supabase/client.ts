import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';
import { supabaseEnv } from './env';

/** Supabase for client components. It keeps the session in cookies, so the server sees the same person. */
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient<Database>(url, key);
}
