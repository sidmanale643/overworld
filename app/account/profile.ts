import { useEffect, useState } from 'react';
import type { Database } from '../../lib/supabase/database.types';
import { currentAccount, supabase, useAccount } from './session';

type Profiles = Database['public']['Tables']['profiles'];
export type Profile = Profiles['Row'];

/** Saves part of the signed-in person's profile. Without an account there is nowhere to save it, which is fine too. */
export async function saveProfile(part: Omit<Profiles['Update'], 'id'>): Promise<boolean> {
  const db = supabase();
  const user = currentAccount()?.id;
  if (!db || !user) return true;
  const { error } = await db.from('profiles').update(part).eq('id', user);
  if (error) console.warn('The profile was not saved', error);
  return !error;
}

/** The signed-in person's profile. `undefined` while it loads, `null` without an account. */
export function useProfile(): Profile | 'failed' | null | undefined {
  const account = useAccount();
  const user = account?.id;
  const [profile, setProfile] = useState<Profile | 'failed'>();
  useEffect(() => {
    setProfile(undefined);
    if (!user) return;
    let gone = false;
    supabase()!.from('profiles').select().eq('id', user).single().then(({ data, error }) => {
      if (gone) return;
      if (error) console.warn('The profile did not load', error);
      setProfile(data ?? 'failed');
    });
    return () => { gone = true; };
  }, [user]);
  return account ? profile : account;
}
