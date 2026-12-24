import type { Message } from './data';

/* Chats are kept in this browser until there is a database. Each save reads what is stored first, so that
   two open tabs do not wipe each other's chats. If the browser stores nothing, the chats last until a reload. */

export type Chat = { id: number; /** When something was last said. */ at: number; messages: Message[] };

const CHATS = 'overworld.chats';
const OPEN = 'overworld.chat';
const MOST = 50;

let last = 0;
/** For chats and messages. Later ones are higher, also after a reload. */
export const newId = () => (last = Math.max(Date.now(), last + 1));

const newestFirst = (chats: Chat[]) => [...chats].sort((a, b) => b.at - a.at);

export function loadChats(): Chat[] {
  try {
    const kept = JSON.parse(window.localStorage.getItem(CHATS) ?? '[]');
    return Array.isArray(kept) ? newestFirst(kept.filter((c) => typeof c?.id === 'number' && Array.isArray(c.messages))) : [];
  } catch {
    return [];
  }
}

function store(chats: Chat[]) {
  try {
    window.localStorage.setItem(CHATS, JSON.stringify(newestFirst(chats).slice(0, MOST)));
  } catch { /* Full, or not allowed. */ }
}
export const storeChat = (chat: Chat) => store([chat, ...loadChats().filter((c) => c.id !== chat.id)]);
export const forgetChat = (id: number) => store(loadChats().filter((c) => c.id !== id));

/** The chat to come back to after a reload. */
export function loadOpen(): number | null {
  try {
    return Number(window.localStorage.getItem(OPEN)) || null;
  } catch {
    return null;
  }
}
export function storeOpen(id: number | null) {
  try {
    if (id) window.localStorage.setItem(OPEN, `${id}`);
    else window.localStorage.removeItem(OPEN);
  } catch { /* Not allowed. */ }
}

export const titleOf = (chat: Chat) => chat.messages.find((m) => m.from === 'me')?.text ?? 'Chat';
