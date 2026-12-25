import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import { createClient } from '../../lib/supabase/client';
import type { Database } from '../../lib/supabase/database.types';

/* Who is signed in. Signing in or out on the server only changes the cookies, which the browser is not told about, so
   `lookAgain` reads them after each change of page. */

/** `undefined` until the browser has looked, `null` when nobody is signed in. */
export type Account = { id: string; email: string } | null | undefined;

let client: SupabaseClient<Database> | null = null;
let account: Account;
const watchers = new Set<() => void>();

/** Null when the app has no database settings. It then keeps everything in the browser. */
export function supabase() {
  if (client || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return client;
  return (client = createClient());
}

let onChange = (_: Account) => {};
function set(next: Account) {
  if (account !== undefined && account?.id === next?.id && account?.email === next?.email) return;
  account = next;
  watchers.forEach((tell) => tell());
  // Supabase must not be called from inside its own callback.
  setTimeout(() => onChange(next));
}
const from = (session: Session | null): Account => (session ? { id: session.user.id, email: session.user.email ?? '' } : null);

/** Keeps `useAccount` up to date, and tells when somebody signs in or out. Returns how to stop. */
export function watchAccount(tell: (account: Account) => void) {
  onChange = tell;
  const db = supabase();
  if (!db) {
    set(null);
    return () => {};
  }
  const { data } = db.auth.onAuthStateChange((_, session) => set(from(session)));
  return () => data.subscription.unsubscribe();
}

export async function lookAgain() {
  const { data, error } = (await supabase()?.auth.getSession()) ?? {};
  if (data && !error) set(from(data.session));
}

export const currentAccount = () => account;

function watch(tell: () => void) {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}
export const useAccount = () => useSyncExternalStore<Account>(watch, currentAccount, () => undefined);
