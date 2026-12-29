'use client';

import { useRef, useState } from 'react';
import { useAccount } from '../account/session';
import { useWords } from '../words/Words';
import { Icon } from './icons';
import { titleOf, type Chat } from './store';
import s from './ChatBar.module.css';
import ui from './ui.module.css';

/** The open chat's name, the list of earlier chats, and the button for a new one. */
export function ChatBar({ chats, open, onNew, onOpen, onDelete, onRestore }: {
  chats: Chat[];
  open: number | null;
  onNew: () => void;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
  onRestore: (chat: Chat) => void;
}) {
  const { t, date } = useWords();
  const signedIn = !!useAccount();
  const [deleted, setDeleted] = useState<Chat | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => dialog.current?.close();
  const current = chats.find((c) => c.id === open);
  const nameOf = (chat: Chat) => titleOf(chat) || t('coach.untitled');
  const when = (at: number) => (new Date(at).toDateString() === new Date().toDateString() ? new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : date(at));

  function remove(chat: Chat) {
    onDelete(chat.id);
    setDeleted(chat);
    heading.current?.focus(); // The button that had the focus is gone.
  }
  function restore(chat: Chat) {
    onRestore(chat);
    setDeleted(null);
    heading.current?.focus();
  }

  // There is nothing to go back to yet. After the last chat is deleted, it can still be brought back.
  if (!chats.length && !deleted) return null;
  return (
    <div className={s.bar}>
      <h2 className={s.name}>{current && nameOf(current)}</h2>
      <button type="button" className={`${ui.btn} ${ui.small} ${s.button}`} aria-haspopup="dialog" onClick={() => { setDeleted(null); dialog.current?.showModal(); }}><Icon name="chats" />{t('coach.chats')}</button>
      {current && <button type="button" className={`${ui.btn} ${ui.small} ${s.button}`} onClick={onNew}><Icon name="plus" />{t('coach.newChat')}</button>}

      <dialog ref={dialog} className={s.dialog} aria-labelledby="chats-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className={s.inner}>
          <div className={s.head}>
            <h2 ref={heading} id="chats-title" tabIndex={-1}>{t('coach.yourChats')}</h2>
            <button type="button" className={s.icon} aria-label={t('do.close')} onClick={close}><Icon name="close" /></button>
          </div>
          <ul className={s.list}>
            {chats.map((chat) => (
              <li key={chat.id} className={chat.id === open ? s.open : undefined}>
                <button type="button" className={s.chat} aria-current={chat.id === open || undefined} onClick={() => { onOpen(chat.id); close(); }}>
                  <b>{nameOf(chat)}</b><span>{when(chat.at)}</span>
                </button>
                <button type="button" className={s.icon} aria-label={t('coach.deleteChat', { chat: nameOf(chat) })} onClick={() => remove(chat)}><Icon name="bin" /></button>
              </li>
            ))}
          </ul>
          <div role="status">
            {deleted && (
              <p className={s.deleted}>{t('coach.chatDeleted')}<button type="button" className={ui.link} onClick={() => restore(deleted)}>{t('do.undo')}</button></p>
            )}
          </div>
          {!signedIn && <p className={s.note}>{t('coach.chatsHere')}</p>}
        </div>
      </dialog>
    </div>
  );
}
