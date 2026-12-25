'use client';

import { useActionState, useState } from 'react';
import { authenticate, type SignInState } from './actions';
import s from './signIn.module.css';
import ui from './ui.module.css';

export function SignIn({ next }: { next: string }) {
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [state, action, pending] = useActionState<SignInState, FormData>(authenticate, {});
  const signingUp = mode === 'sign-up';

  return (
    <main className={s.main}>
      <div className={s.card}>
        <h1>Overworld</h1>
        <p className={s.lede}>
          {signingUp ? 'Make an account to start colouring in your streets.' : 'Sign in to keep colouring in your streets.'}
        </p>

        <form action={action} className={s.form}>
          <input type="hidden" name="mode" value={mode} />
          <input type="hidden" name="next" value={next} />
          <label className={s.label}>
            Email
            <input className={ui.field} type="email" name="email" autoComplete="email" required defaultValue={state.email} />
          </label>
          <label className={s.label}>
            Password
            <input
              className={ui.field}
              type="password"
              name="password"
              autoComplete={signingUp ? 'new-password' : 'current-password'}
              minLength={signingUp ? 8 : undefined}
              required
            />
          </label>
          {signingUp && <p className={s.hint}>At least 8 characters.</p>}
          <p className={state.error ? s.error : s.note} role={state.error ? 'alert' : 'status'}>{state.error ?? state.note ?? ''}</p>
          <button type="submit" className={`${ui.btn} ${ui.go}`} disabled={pending}>
            {pending ? (signingUp ? 'Making your account…' : 'Signing in…') : signingUp ? 'Make my account' : 'Sign in'}
          </button>
        </form>

        <p className={s.switch}>
          {signingUp ? 'Already have an account?' : 'New here?'}{' '}
          <button type="button" className={ui.link} onClick={() => setMode(signingUp ? 'sign-in' : 'sign-up')}>
            {signingUp ? 'Sign in' : 'Make an account'}
          </button>
        </p>
      </div>
    </main>
  );
}
