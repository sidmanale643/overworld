import type { Metadata } from 'next';
import { createClient } from '../../lib/supabase/server';
import { Profile } from './Profile';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <Profile email={data?.claims.email ?? ''} />;
}
