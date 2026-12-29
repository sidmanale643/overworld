import type { SupabaseClient } from '@supabase/supabase-js';
import type { Meal, Message } from '../coach/data';
import { loadChats, MOST, replaceChats, type Chat } from '../coach/store';
import { dayOf, foodLogs, questLogs, waterLogs, workoutLogs, type FoodItem, type MealId, type QuestId, type WorkoutLog } from '../history/store';
import type { Database, Json } from '../../lib/supabase/database.types';
import { forgetLanguage, pickedLanguage, readLanguage, replaceLanguage } from '../words/choice';
import { isLang, type LangId } from '../words/languages';
import type { Kind } from './outbox';

type Db = SupabaseClient<Database>;

/** How one kind of thing goes from the browser to its tables, and back. */
type Table = {
  /** Everything of this kind in the browser. */
  ids: () => number[];
  /** Makes the account match the browser for one of them. If the browser no longer has it, it goes from the account. */
  send: (db: Db, user: string, id: number) => Promise<void>;
  /** Fetches what the account has, and returns how to put it in the browser. Those that `keep` picks stay as they are. */
  fetch: (db: Db, user: string) => Promise<(keep: (id: number) => boolean) => void>;
  /** Empties the browser. */
  clear: () => void;
};

const iso = (at: number) => new Date(at).toISOString();
const two = (n: number) => String(n).padStart(2, '0');
/** "2026-12-25", in the person's own time zone. */
const dateOf = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const dayFrom = (date: string) => new Date(`${date}T00:00`).getTime();

type Answer<T> = { data: T | null; error: { message: string; code: string } | null };
async function ok<A extends Answer<unknown>>(asked: PromiseLike<A>): Promise<NonNullable<A['data']>> {
  const { data, error } = await asked;
  if (error) throw error;
  return data as NonNullable<A['data']>;
}

/** The API gives 1,000 rows at a time. */
const PAGE = 1000;
async function every<T>(page: (from: number, to: number) => PromiseLike<Answer<T[]>>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const more = await ok(page(rows.length, rows.length + PAGE - 1));
    rows.push(...more);
    if (more.length < PAGE) return rows;
  }
}

function shelfTable<T extends { id: number }>(
  shelf: { load: () => T[]; replace: (logs: T[]) => void },
  way: { save: (db: Db, user: string, log: T) => Promise<unknown>; remove: (db: Db, user: string, id: number) => Promise<unknown>; list: (db: Db, user: string) => Promise<T[]> },
): Table {
  return {
    ids: () => shelf.load().map((x) => x.id),
    async send(db, user, id) {
      const log = shelf.load().find((x) => x.id === id);
      await (log ? way.save(db, user, log) : way.remove(db, user, id));
    },
    async fetch(db, user) {
      const theirs = await way.list(db, user);
      return (keep) => shelf.replace([...theirs.filter((x) => !keep(x.id)), ...shelf.load().filter((x) => keep(x.id))]);
    },
    clear: () => shelf.replace([]),
  };
}

const chat: Table = {
  ids: () => loadChats().map((c) => c.id),
  async send(db, user, id) {
    const kept = loadChats().find((c) => c.id === id);
    if (!kept) {
      await ok(db.from('chats').delete().eq('user_id', user).eq('client_id', id));
      return;
    }
    const row = await ok(db.from('chats').upsert({ user_id: user, client_id: id, created_at: iso(id) }, { onConflict: 'user_id,client_id' }).select('id').single());
    // "Send again" takes the error out of the chat. Nothing else is ever taken out of one.
    const errors = kept.messages.filter((m) => m.failed).map((m) => m.id);
    const gone = db.from('messages').delete().eq('chat_id', row.id).eq('failed', true);
    await ok(errors.length ? gone.not('client_id', 'in', `(${errors.join(',')})`) : gone);
    if (!kept.messages.length) return;
    await ok(db.from('messages').upsert(
      kept.messages.map((m) => ({
        chat_id: row.id, user_id: user, client_id: m.id, created_at: iso(m.id),
        sender: m.from, lang: m.lang, text: m.text, meal: (m.meal ?? null) as Json, failed: m.failed ?? false,
      })),
      { onConflict: 'chat_id,client_id' },
    ));
  },
  async fetch(db, user) {
    const chats = await ok(db.from('chats').select('id, client_id').eq('user_id', user).order('updated_at', { ascending: false }).limit(MOST));
    const messages = chats.length ? await every((from, to) =>
      db.from('messages').select('chat_id, client_id, sender, lang, text, meal, failed').in('chat_id', chats.map((c) => c.id)).order('client_id').order('id').range(from, to)) : [];
    const theirs = chats.map((c): Chat => {
      const said = messages.filter((m) => m.chat_id === c.id).map((m): Message => ({
        id: m.client_id, from: m.sender as Message['from'], lang: m.lang as LangId, text: m.text,
        ...(m.meal && { meal: m.meal as unknown as Meal }), ...(m.failed && { failed: true as const }),
      }));
      return { id: c.client_id, at: said.at(-1)?.id ?? c.client_id, messages: said };
    });
    return (keep) => replaceChats([...theirs.filter((c) => !keep(c.id)), ...loadChats().filter((c) => keep(c.id))]);
  },
  clear: () => replaceChats([]),
};

const food = shelfTable(foodLogs, {
  async save(db, user, log) {
    await ok(db.from('food_logs').upsert(
      log.items.map((item, position) => ({
        user_id: user, log_id: log.id, position, created_at: iso(log.at), day: dateOf(log.at), meal: log.meal,
        name: item.name, portion: item.portion ?? null, amount: item.amount ?? null,
        kcal: item.kcal, protein: item.protein ?? null, carbs: item.carbs ?? null, fat: item.fat ?? null,
      })),
      { onConflict: 'user_id,log_id,position' },
    ));
    // One that had more foods in it before leaves the last ones behind.
    await ok(db.from('food_logs').delete().eq('user_id', user).eq('log_id', log.id).gte('position', log.items.length));
  },
  remove: (db, user, id) => ok(db.from('food_logs').delete().eq('user_id', user).eq('log_id', id)),
  async list(db, user) {
    const rows = await every((from, to) => db.from('food_logs').select().eq('user_id', user).order('log_id').order('position').range(from, to));
    const logs = new Map<number, { id: number; at: number; meal: MealId; items: FoodItem[] }>();
    for (const r of rows) {
      const log = logs.get(r.log_id) ?? { id: r.log_id, at: Date.parse(r.created_at), meal: r.meal as MealId, items: [] };
      log.items.push({
        name: r.name, kcal: r.kcal,
        amount: r.amount ?? undefined, portion: r.portion ?? undefined,
        protein: r.protein ?? undefined, carbs: r.carbs ?? undefined, fat: r.fat ?? undefined,
      });
      logs.set(log.id, log);
    }
    return [...logs.values()];
  },
});

const workout = shelfTable(workoutLogs, {
  save: (db, user, log) => ok(db.from('workout_logs').upsert({
    user_id: user, id: log.id, title: log.title, seconds: Math.round(log.seconds), exercises: log.exercises, finished_at: iso(log.at),
  })),
  remove: (db, user, id) => ok(db.from('workout_logs').delete().eq('user_id', user).eq('id', id)),
  list: async (db, user) => (await every((from, to) => db.from('workout_logs').select().eq('user_id', user).order('id').range(from, to)))
    .map((r) => ({ id: r.id, at: Date.parse(r.finished_at), title: r.title, seconds: r.seconds, exercises: r.exercises as WorkoutLog['exercises'] })),
});

const quest = shelfTable(questLogs, {
  save: (db, user, log) => ok(db.from('quest_logs').upsert({
    user_id: user, id: log.id, quest: log.quest, name: log.name, xp: log.xp, demo: log.demo ?? false, finished_at: iso(log.at),
  })),
  remove: (db, user, id) => ok(db.from('quest_logs').delete().eq('user_id', user).eq('id', id)),
  list: async (db, user) => (await every((from, to) => db.from('quest_logs').select().eq('user_id', user).order('id').range(from, to)))
    .map((r) => ({ id: r.id, at: Date.parse(r.finished_at), quest: r.quest as QuestId, name: r.name, xp: r.xp, ...(r.demo && { demo: true }) })),
});

const water = shelfTable(waterLogs, {
  save: (db, user, log) => ok(db.from('water_logs').upsert({ user_id: user, day: dateOf(log.id), glasses: log.glasses })),
  remove: (db, user, id) => ok(db.from('water_logs').delete().eq('user_id', user).eq('day', dateOf(id))),
  list: async (db, user) => (await every((from, to) => db.from('water_logs').select().eq('user_id', user).order('day').range(from, to)))
    .map((r) => ({ id: dayOf(dayFrom(r.day)), at: Date.parse(r.updated_at), glasses: r.glasses })),
});

const language: Table = {
  // An account is in English until somebody picks, so English here is no reason to change the account's.
  ids: () => ((pickedLanguage() ?? 'en') === 'en' ? [] : [0]),
  async send(db, user) {
    await ok(db.from('profiles').update({ language: readLanguage() }).eq('id', user));
  },
  async fetch(db, user) {
    const { language: theirs } = await ok(db.from('profiles').select('language').eq('id', user).single());
    return (keep) => {
      // For the same reason, English there does not change a page that is in the browser's own language.
      if (!keep(0) && isLang(theirs) && (theirs !== 'en' || pickedLanguage())) replaceLanguage(theirs);
    };
  },
  clear: forgetLanguage,
};

export const TABLES: Record<Kind, Table> = { chat, food, workout, quest, water, language };
