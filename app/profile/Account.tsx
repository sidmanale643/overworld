'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { signOut } from '../sign-in/actions';
import s from './profile.module.css';
import ui from './ui.module.css';

/** `email` is who is signed in. */
export function Account({ email }: { email: string }) {
  const [confirmed, setConfirmed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const close = () => dialog.current?.close();

  function open() {
    setConfirmed(false);
    dialog.current?.showModal();
  }

  function confirm() {
    close();
    flushSync(() => setConfirmed(true));
    note.current?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <section>
      <h2 className={s.hidden}>Account</h2>
      <div className={s.account}>
        <div>
          <b>{email}</b>
          <button type="button" className={`${ui.link} ${s.delete}`} aria-haspopup="dialog" onClick={open}>
            Delete my data
          </button>
        </div>
        <form action={signOut}>
          <button type="submit" className={`${ui.btn} ${ui.small}`}>Sign out</button>
        </form>
      </div>
      <p ref={note} className={s.note} role="status">{confirmed ? 'This is a demo, so nothing was deleted.' : ''}</p>

      <dialog ref={dialog} className={s.dialog} aria-labelledby="delete-title" aria-describedby="delete-text" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className={s.dialogInner}>
          <h2 id="delete-title">Delete your data?</h2>
          <p id="delete-text">Your workouts, your meals and every street you coloured in will be gone for good.</p>
          <div className={s.dialogButtons}>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={close}>Keep my data</button>
            <button type="button" className={`${ui.btn} ${ui.small} ${ui.go}`} onClick={confirm}>Delete my data</button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
