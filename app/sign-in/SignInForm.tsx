'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useRef, useState, type HTMLInputTypeAttribute } from 'react';
import { keepHere } from '../account/profile';
import { supabase } from '../account/session';
import type { Key } from '../words/dictionary';
import { useWords } from '../words/Words';
import { authenticate, type SignInState } from './actions';
import styles from './SignInForm.module.css';
import ui from './ui.module.css';

/** 'choose' is where the link in the reset email leads. */
type Mode = 'signIn' | 'create' | 'forgot' | 'sent' | 'choose';

const TITLES = {
  signIn: 'account.signIn',
  create: 'signIn.create',
  forgot: 'signIn.forgot',
  sent: 'signIn.checkEmail',
  choose: 'signIn.newPassword',
} as const satisfies Record<Mode, Key>;
const SUBMITS = { signIn: 'account.signIn', create: 'signIn.createDo', forgot: 'signIn.sendLink', choose: 'signIn.savePassword' } as const satisfies Partial<Record<Mode, Key>>;

type FieldProps = {
  label: string;
  name: string;
  type?: HTMLInputTypeAttribute;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
};

function Field({ label, onChange, ...input }: FieldProps) {
  return (
    <label className={styles.label}>
      {label}
      <input className={ui.field} onChange={(e) => onChange(e.target.value)} {...input} />
    </label>
  );
}

/** `next` is the page to go to after signing in. `choosing`: they came from the link in a reset email. */
export default function SignInForm({ className = '', next, choosing }: { className?: string; next?: string; choosing: boolean }) {
  const { t, rich } = useWords();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(choosing ? 'choose' : 'signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, action, pending] = useActionState<SignInState & { reset?: string }, FormData>(submit, {});
  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef<Mode>(mode);

  // The button that switched the form is gone, so move focus to the new title.
  useEffect(() => {
    if (shown.current === mode) return;
    shown.current = mode;
    title.current?.focus();
  }, [mode]);

  async function submit(previous: SignInState, form: FormData): Promise<SignInState & { reset?: string }> {
    if (mode === 'forgot') return { reset: await sendLink() };
    if (mode === 'choose') return { reset: await savePassword() };
    // It goes to the account once they are signed in.
    if (mode === 'create' && name.trim()) keepHere({ name: name.trim() });
    return authenticate(previous, form);
  }

  /** What went wrong, if anything did. */
  async function sendLink() {
    if (!email.includes('@')) return t('signIn.needEmail');
    const { error } = (await supabase()?.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/sign-in?step=new-password` })) ?? { error: { message: t('signIn.noAccounts') } };
    if (error) return error.message;
    setMode('sent');
  }
  async function savePassword() {
    if (password.length < 8) return t('signIn.short');
    const db = supabase();
    if (!db) return t('signIn.noAccounts');
    if (!(await db.auth.getSession()).data.session) return t('signIn.oldLink');
    const { error } = await db.auth.updateUser({ password });
    if (error) return error.message;
    router.push('/today');
  }

  const switchTo = (to: Mode, label: 'account.signIn' | 'signIn.create' | 'signIn.forgot' | 'signIn.haveOne' | 'signIn.back' | 'signIn.other') => (
    <button type="button" className={`${ui.link} ${styles.switch}`} onClick={() => setMode(to)}>{t(label)}</button>
  );
  const error = state.mode === mode ? state.error : state.mode ? undefined : state.reset;

  return (
    <form className={`${styles.form} ${className}`} action={action} noValidate aria-labelledby="form-title">
      <h2 id="form-title" className={styles.title} ref={title} tabIndex={-1}>{t(TITLES[mode])}</h2>

      {mode === 'sent' ? (
        <p>{rich('signIn.linkSent', (address) => <b className={styles.address}>{address}</b>, { email: email.trim() })}</p>
      ) : (
        <>
          <input type="hidden" name="mode" value={mode} />
          {next && <input type="hidden" name="next" value={next} />}
          {mode === 'forgot' && <p>{t('signIn.enterEmail')}</p>}
          {mode === 'create' && <Field label={t('profile.name')} name="name" autoComplete="name" value={name} onChange={setName} />}
          {mode !== 'choose' && <Field label={t('signIn.email')} name="email" type="email" autoComplete="email" value={email} onChange={setEmail} />}
          {mode !== 'forgot' && (
            <Field
              label={t(mode === 'signIn' ? 'signIn.password' : 'signIn.passwordLong')} name="password" type="password"
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'} value={password} onChange={setPassword}
            />
          )}
          {error && <p className={styles.message} role="alert">{error}</p>}
          {state.mode === mode && state.note && <p className={styles.message} role="status">{state.note}</p>}
          <button className={`${ui.btn} ${ui.go}`} disabled={pending}>{t(pending ? 'signIn.wait' : SUBMITS[mode])}</button>
        </>
      )}

      <div className={styles.below}>
        {mode === 'signIn' && switchTo('create', 'signIn.create')}
        {mode === 'signIn' && switchTo('forgot', 'signIn.forgot')}
        {mode === 'create' && switchTo('signIn', 'signIn.haveOne')}
        {(mode === 'forgot' || mode === 'sent' || mode === 'choose') && switchTo('signIn', 'signIn.back')}
        {mode === 'sent' && switchTo('forgot', 'signIn.other')}
      </div>
    </form>
  );
}
