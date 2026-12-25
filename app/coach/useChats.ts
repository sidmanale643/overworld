import { useEffect, useRef, useState } from 'react';
import { forgetChat, loadChats, loadOpen, newId, storeChat, storeOpen, watchChats, type Chat } from './store';
import type { Message } from './data';

/** All the chats, and the open one. `open` is null in a new chat, which is only kept once something is said. */
export function useChats() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  // Replies arrive long after the render that asked for them, so they need the latest chats.
  const latest = useRef(chats);
  const latestOpen = useRef(open);

  function put(next: Chat[]) {
    latest.current = next;
    setChats(next);
  }
  function show(id: number | null) {
    latestOpen.current = id;
    setOpen(id);
    storeOpen(id);
  }

  useEffect(() => {
    const kept = loadChats();
    put(kept);
    show(kept.find((c) => c.id === loadOpen())?.id ?? null);
    setLoaded(true);
    return watchChats(() => {
      put(loadChats());
      if (latestOpen.current && !find(latestOpen.current)) show(null);
    });
  }, []);

  const find = (id: number) => latest.current.find((c) => c.id === id);

  /** Changes a chat's messages. Does nothing if the chat was deleted. */
  function change(id: number, how: (messages: Message[]) => Message[], said = true) {
    const old = find(id);
    if (!old) return;
    const chat = { ...old, at: said ? Date.now() : old.at, messages: how(old.messages) };
    put(said ? [chat, ...latest.current.filter((c) => c.id !== id)] : latest.current.map((c) => (c.id === id ? chat : c)));
    storeChat(chat);
  }
  function add(id: number, message: Omit<Message, 'id'>) {
    const added: Message = { ...message, id: newId() };
    change(id, (messages) => [...messages, added]);
    return added;
  }
  /** Starts a chat with nothing in it yet, and opens it. */
  function start() {
    const chat: Chat = { id: newId(), at: Date.now(), messages: [] };
    put([chat, ...latest.current]);
    show(chat.id);
    return chat.id;
  }
  function remove(id: number) {
    put(latest.current.filter((c) => c.id !== id));
    forgetChat(id);
    if (latestOpen.current === id) show(null);
  }
  function restore(chat: Chat) {
    put([...latest.current, chat].sort((a, b) => b.at - a.at));
    storeChat(chat);
  }

  return { chats, open, loaded, find, isOpen: (id: number) => latestOpen.current === id, show, start, add, change, remove, restore };
}
