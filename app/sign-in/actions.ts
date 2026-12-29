'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '../../lib/supabase/server';
import type { Words } from '../words/dictionary';
import { serverWords } from '../words/server';

/** `mode` is the form that this is the answer to. */
export type SignInState = { mode?: 'signIn' | 'create'; error?: string; note?: string };

const SHORTEST_PASSWORD = 8;

const Form = z.object({
  mode: z.enum(['signIn', 'create']),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
  next: z.string().optional(),
});

/** Only pages of this site, so that a link can't send people elsewhere after signing in. */
function safeNext(next: string | undefined) {
  const here = 'http://here';
  // Read as a browser reads it, which also drops tabs and turns backslashes around.
  const url = next && URL.canParse(next, here) ? new URL(next, here) : null;
  return url && url.origin === here && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : '/today';
}

/** Turns Supabase's messages into ours. */
function explain(t: Words['t'], code: string | undefined, message: string) {
  switch (code) {
    case 'invalid_credentials': return t('signIn.wrong');
    case 'user_already_exists':
    case 'email_exists': return t('signIn.taken');
    case 'weak_password': return t('signIn.weak');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return t('signIn.tooMany');
    case 'email_not_confirmed': return t('signIn.confirm');
    default: return message || t('signIn.failed');
  }
}

export async function authenticate(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const { t } = await serverWords();
  const form = Form.safeParse(Object.fromEntries(formData));
  const asked = formData.get('mode') === 'create' ? 'create' : 'signIn';
  if (!form.success) return { mode: asked, error: t(form.error.issues[0].path[0] === 'password' ? 'signIn.needPassword' : 'signIn.needEmail') };
  const { mode, email, password, next } = form.data;
  if (mode === 'create' && password.length < SHORTEST_PASSWORD) {
    return { mode, error: t('signIn.short') };
  }

  const supabase = await createClient();
  if (mode === 'signIn') {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { mode, error: explain(t, error.code, error.message) };
    redirect(safeNext(next));
  }
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { mode, error: explain(t, error.code, error.message) };
  // With email confirmation on in Supabase, there is no session until they click the link.
  if (!data.session) return { mode, note: t('signIn.confirmNew') };
  redirect('/about-you');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/sign-in');
}
