'use client';

import { useRef, useState } from 'react';
import { Icon } from './icons';
import { titleOf, type Chat } from './store';
import s from './ChatBar.module.css';
import ui from './ui.module.css';

function when(at: number) {
  const date = new Date(at);
  const today = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('en-IN', today ? { hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short' });
}

/** The open chat's name, the list of earlier chats, and the button for a new one. */
export function ChatBar({ chats, open, onNew, onOpen, onDelete, onRestore }: {
  chats: Chat[];
  open: number | null;
  onNew: () => void;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
  onRestore: (chat: Chat) => void;
}) {
  const [deleted, setDeleted] = useState<Chat | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = () => dialog.current?.close();
  const current = chats.find((c) => c.id === open);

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

  return (
    <div className={s.bar}>
      <h2 className={s.name}>{current ? titleOf(current) : 'New chat'}</h2>
      <button type="button" className={`${ui.btn} ${ui.small} ${s.button}`} aria-haspopup="dialog" onClick={() => { setDeleted(null); dialog.current?.showModal(); }}><Icon name="chats" />Chats</button>
      <button type="button" className={`${ui.btn} ${ui.small} ${s.button}`} disabled={!current} onClick={onNew}><Icon name="plus" />New chat</button>

      <dialog ref={dialog} className={s.dialog} aria-labelledby="chats-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className={s.inner}>
          <div className={s.head}>
            <h2 ref={heading} id="chats-title" tabIndex={-1}>Your chats</h2>
            <button type="button" className={s.icon} aria-label="Close" onClick={close}><Icon name="close" /></button>
          </div>
          {chats.length === 0 && !deleted && <p className={s.none}>No chats yet. They show up here once you ask something.</p>}
          <ul className={s.list}>
            {chats.map((chat) => (
              <li key={chat.id} className={chat.id === open ? s.open : undefined}>
                <button type="button" className={s.chat} aria-current={chat.id === open || undefined} onClick={() => { onOpen(chat.id); close(); }}>
                  <b>{titleOf(chat)}</b><span>{when(chat.at)}</span>
                </button>
                <button type="button" className={s.icon} aria-label={`Delete ${titleOf(chat)}`} onClick={() => remove(chat)}><Icon name="bin" /></button>
              </li>
            ))}
          </ul>
          <div role="status">
            {deleted && (
              <p className={s.deleted}>Chat deleted<button type="button" className={ui.link} onClick={() => restore(deleted)}>Undo</button></p>
            )}
          </div>
          <p className={s.note}>Chats are kept in this browser only.</p>
        </div>
      </dialog>
    </div>
  );
}
