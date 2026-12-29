'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useAccount } from '../account/session';
import { deleteAll } from '../account/sync';
import { signOut } from '../sign-in/actions';
import { useWords } from '../words/Words';
import s from './profile.module.css';
import ui from './ui.module.css';

type State = 'asking' | 'deleting' | 'failed' | 'deleted';

export function Account({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useWords();
  const account = useAccount();
  const [state, setState] = useState<State>('asking');
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  function open() {
    setState('asking');
    dialog.current?.showModal();
  }
  async function confirm() {
    setState('deleting');
    setState((await deleteAll()) ? 'deleted' : 'failed');
  }

  return (
    <section>
      <h2 className={s.hidden}>{t('account.title')}</h2>
      <div className={s.account}>
        <div>
          <b>{account ? account.email : t('account.none')}</b>
          {!account && <p className={ui.soft}>{t('account.here')}</p>}
          <button type="button" className={`${ui.link} ${s.delete}`} aria-haspopup="dialog" onClick={open}>
            {t('account.delete')}
          </button>
        </div>
        {account
          ? <form action={signOut}><button type="submit" className={`${ui.btn} ${ui.small}`}>{t('account.signOut')}</button></form>
          : <Link href="/sign-in?next=/profile" className={`${ui.btn} ${ui.small}`}>{t('account.signIn')}</Link>}
      </div>

      <dialog
        ref={dialog} className={s.dialog} aria-labelledby="delete-title" aria-describedby="delete-text"
        onClick={(e) => { if (e.target === e.currentTarget) close(); }} onClose={() => { if (state === 'deleted') onDeleted(); }}
      >
        <div className={s.dialogInner}>
          <h2 id="delete-title">{t(state === 'deleted' ? 'account.deleted' : 'account.sure')}</h2>
          <p id="delete-text">
            {state === 'deleted' ? t('account.again') : `${t('account.gone')}${account ? ` ${t('account.stays')}` : ''}`}
          </p>
          {state === 'failed' && <p className={s.error} role="alert">{t('account.notAll')}</p>}
          <div className={s.dialogButtons}>
            {state === 'deleted' ? <button type="button" className={`${ui.btn} ${ui.small} ${ui.go}`} onClick={close}>{t('do.done')}</button> : (
              <>
                <button type="button" className={`${ui.btn} ${ui.small}`} disabled={state === 'deleting'} onClick={close}>{t('account.keep')}</button>
                <button type="button" className={`${ui.btn} ${ui.small} ${ui.go}`} disabled={state === 'deleting'} onClick={confirm}>{t(state === 'deleting' ? 'account.deleting' : 'account.delete')}</button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </section>
  );
}
