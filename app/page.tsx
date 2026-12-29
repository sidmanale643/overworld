import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

/** Supabase keeps the session in cookies that start with this. Other apps on the same address have their own. If the
    session has run out, Today still opens. */
const project = URL.parse(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')?.hostname.split('.')[0];
const SESSION = `sb-${project}-auth-token`;

export default async function Home() {
  const jar = await cookies();
  redirect(jar.getAll().some((c) => c.name === SESSION || c.name.startsWith(`${SESSION}.`)) ? '/today' : '/sign-in');
}
