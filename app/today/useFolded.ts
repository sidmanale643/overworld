import { useSyncExternalStore } from 'react';

/* Whether the quests are folded away to see more of the map. It is kept for the next visit, in this browser. */

const KEY = 'overworld.quests-folded';
const watchers = new Set<() => void>();
let folded: boolean | null = null;

function read() {
  if (folded !== null) return folded;
  try {
    folded = window.localStorage.getItem(KEY) === 'yes';
  } catch {
    folded = false;
  }
  return folded;
}

function fold(next: boolean) {
  folded = next;
  try {
    if (next) window.localStorage.setItem(KEY, 'yes');
    else window.localStorage.removeItem(KEY);
  } catch { /* Not allowed: it lasts until a reload. */ }
  watchers.forEach((tell) => tell());
}

function watch(tell: () => void) {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}

export const useFolded = () => [useSyncExternalStore(watch, read, () => false), fold] as const;
