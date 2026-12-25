import { useSyncExternalStore } from 'react';
import { readExercises } from '../../lib/training/logs';
import type { LoggedWorkout } from '../../lib/training/types';
import { note, type Kind } from '../account/outbox';

/* Everything the person logged. It is kept in this browser, and in their account too once they are signed in: see
   `account/sync.ts`. The food, live workout, coach and today pages write to it, and the food, workout and today pages
   list what is in it. Nothing made up goes in here. Each save reads what is stored first, so that two open tabs do not
   wipe each other's logs. */

export type MealId = 'breakfast' | 'lunch' | 'snack' | 'dinner';
/** The numbers are for the whole amount. The coach only knows the calories. */
export type FoodItem = {
  name: string;
  /** Not there when only the calories were typed in. */
  amount?: number;
  /** One of it, such as "1 bowl". */
  portion?: string;
  kcal: number;
  protein?: number; carbs?: number; fat?: number;
};
/** One press of a "Log" button. A meal can have several. */
export type FoodLog = {
  id: number;
  /** When it was logged, in milliseconds. */
  at: number;
  meal: MealId;
  items: FoodItem[];
};

/** Only the sets that were done. See `lib/training/types.ts`. */
export type WorkoutLog = LoggedWorkout;

export type QuestId = 'train' | 'water' | 'park' | 'food';
export type QuestLog = {
  /** From `questLogId`, so that a quest is kept once a day. */
  id: number;
  at: number;
  quest: QuestId;
  name: string;
  xp: number;
  /** The practice walk on the today page finished it, not the person. */
  demo?: boolean;
};

/** The water of one day. The id is the day, from `dayOf`. */
export type WaterLog = { id: number; at: number; glasses: number };

type Log = { id: number; at: number };
const newestFirst = <T extends Log>(logs: T[]) => [...logs].sort((a, b) => b.at - a.at);

/** `good` throws out what is broken. `tidy` brings what is left up to the current shape. */
function shelf<T extends Log>(kind: Kind, key: string, good: (x: T) => boolean, tidy: (x: T) => T = (x) => x) {
  const none: T[] = [];
  const listeners = new Set<() => void>();
  let raw: string | null = null;
  let logs = none;

  /** Newest first. The same array until something changes. */
  function load(): T[] {
    let now: string | null;
    try {
      now = window.localStorage.getItem(key);
    } catch {
      return logs;
    }
    if (now === raw) return logs;
    raw = now;
    try {
      const kept: unknown = JSON.parse(now ?? '[]');
      logs = Array.isArray(kept) ? newestFirst((kept as T[]).filter((x) => typeof x?.id === 'number' && typeof x.at === 'number' && good(x)).map(tidy)) : none;
    } catch {
      logs = none;
    }
    return logs;
  }
  function store(next: T[]) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Full, or not allowed: the logs last until a reload.
      logs = newestFirst(next);
    }
    listeners.forEach((tell) => tell());
  }
  function subscribe(tell: () => void) {
    listeners.add(tell);
    window.addEventListener('storage', tell);
    return () => {
      listeners.delete(tell);
      window.removeEventListener('storage', tell);
    };
  }
  return {
    load,
    /** Adds a log, or replaces the one with the same id. */
    save(log: T) {
      store([log, ...load().filter((x) => x.id !== log.id)]);
      note(kind, log.id);
    },
    remove(id: number) {
      store(load().filter((x) => x.id !== id));
      note(kind, id);
    },
    /** For what comes from the account, which does not have to be sent back. */
    replace: store,
    /** Null on the server and in the first render, when it is not known yet. */
    use: () => useSyncExternalStore<T[] | null>(subscribe, load, () => null),
  };
}

export const foodLogs = shelf<FoodLog>('food', 'overworld.food', (x) => typeof x.meal === 'string' && Array.isArray(x.items) && x.items.every((i) => typeof i?.kcal === 'number'));
export const workoutLogs = shelf<WorkoutLog>(
  'workout', 'overworld.workouts',
  (x) => Array.isArray(x.exercises),
  ({ plan, ...x }) => ({ ...x, ...(typeof plan === 'string' && plan ? { plan } : {}), exercises: readExercises(x.exercises) }),
);
export const questLogs = shelf<QuestLog>('quest', 'overworld.quests', (x) => typeof x.xp === 'number' && typeof x.name === 'string');
export const waterLogs = shelf<WaterLog>('water', 'overworld.water', (x) => typeof x.glasses === 'number');

let last = 0;
export const newLogId = () => (last = Math.max(Date.now(), last + 1));

/** The person's own calendar day. Equal for two times on the same day. */
export const dayOf = (at: number) => new Date(at).setHours(0, 0, 0, 0);

const QUEST_IDS: QuestId[] = ['train', 'water', 'park', 'food'];
export const questLogId = (at: number, quest: QuestId) => dayOf(at) + QUEST_IDS.indexOf(quest);
