import Link from 'next/link';
import SignInForm from './SignInForm';
import Street from './Street';
import { serverWords, titled } from '../words/server';
import { LanguageMenu } from './LanguageMenu';
import styles from './page.module.css';
import ui from './ui.module.css';

export const generateMetadata = titled('account.signIn');

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; step?: string | string[] }> }) {
  const [{ next, step }, { t }] = await Promise.all([searchParams, serverWords()]);
  return (
    <div className={styles.sheet}>
      <header className={styles.top}>
        <b className={styles.name}>Overworld</b>
        <LanguageMenu />
      </header>
      <main className={styles.main}>
        <div className={styles.pitch}>
          <h1>{t('signIn.pitch')}</h1>
          <p>{t('signIn.about')}</p>
        </div>
        <SignInForm className={styles.form} next={typeof next === 'string' ? next : undefined} choosing={step === 'new-password'} />
        <div className={styles.actions}>
          <Link className={ui.btn} href="/today">{t('signIn.without')}</Link>
        </div>
      </main>
      <Street />
    </div>
  );
}
