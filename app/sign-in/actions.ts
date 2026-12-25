'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '../../lib/supabase/server';

export type SignInState = { error?: string; note?: string; email?: string };

const SHORTEST_PASSWORD = 8;

const Form = z.object({
  mode: z.enum(['sign-in', 'sign-up']),
  email: z.email('Enter your email address').trim().toLowerCase(),
  password: z.string().min(1, 'Enter your password'),
  next: z.string().optional(),
});

/** Only paths on this site, so the link can't send people elsewhere after signing in. */
function safeNext(next: string | undefined) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/coach';
}

/** Turns Supabase's messages into ours. */
function explain(code: string | undefined, message: string) {
  switch (code) {
    case 'invalid_credentials': return 'That email and password don’t match.';
    case 'user_already_exists':
    case 'email_exists': return 'There is already an account with that email. Sign in instead.';
    case 'weak_password': return `Choose a stronger password, at least ${SHORTEST_PASSWORD} characters.`;
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return 'Too many tries. Wait a minute, then try again.';
    case 'email_not_confirmed': return 'Confirm your email first, using the link we sent you.';
    default: return message || 'Something went wrong. Try again.';
  }
}

export async function authenticate(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const form = Form.safeParse(Object.fromEntries(formData));
  const email = typeof formData.get('email') === 'string' ? (formData.get('email') as string) : '';
  if (!form.success) return { error: form.error.issues[0].message, email };
  const { mode, password, next } = form.data;
  if (mode === 'sign-up' && password.length < SHORTEST_PASSWORD) {
    return { error: `Choose a password of at least ${SHORTEST_PASSWORD} characters.`, email };
  }

  const supabase = await createClient();
  if (mode === 'sign-in') {
    const { error } = await supabase.auth.signInWithPassword({ email: form.data.email, password });
    if (error) return { error: explain(error.code, error.message), email };
  } else {
    const { data, error } = await supabase.auth.signUp({ email: form.data.email, password });
    if (error) return { error: explain(error.code, error.message), email };
    // With email confirmation on in Supabase, there is no session until they click the link.
    if (!data.session) return { note: 'Check your email for a link to finish signing up.', email };
  }
  redirect(safeNext(next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/sign-in');
}
