import { useEffect, useSyncExternalStore } from 'react';
import type { Database } from '../../lib/supabase/database.types';
import { currentAccount, supabase, useAccount } from './session';

/* What people say about themselves. A signed-in person's answers are in their account. Without an account they stay in
   this browser, and go to the account that is made or signed in to next. */

type Profiles = Database['public']['Tables']['profiles'];
export type Profile = Profiles['Row'];
/** What the person told us. The rest of the row is kept by other parts of the app. */
export type Me = Pick<Profile,
  'name' | 'goals' | 'experience' | 'injuries' | 'weight_unit' | 'distance_unit' | 'height_cm' | 'weight_kg' | 'activities' | 'places' | 'times' | 'company'>;
type Part = Omit<Profiles['Update'], 'id'>;

export const NOBODY: Me = {
  name: '', goals: [], experience: 'Beginner', injuries: '', weight_unit: 'kg', distance_unit: 'km',
  height_cm: null, weight_kg: null, activities: {}, places: [], times: [], company: [],
};
const KEY = 'overworld.me';

const watchers = new Set<() => void>();
const tellAll = () => watchers.forEach((tell) => tell());
function watch(tell: () => void) {
  watchers.add(tell);
  window.addEventListener('storage', tell);
  return () => {
    watchers.delete(tell);
    window.removeEventListener('storage', tell);
  };
}

let raw: string | null = null;
let local = NOBODY;
function loadLocal(): Me {
  try {
    const now = window.localStorage.getItem(KEY);
    if (now === raw) return local;
    raw = now;
    const kept: unknown = JSON.parse(now ?? 'null');
    local = kept && typeof kept === 'object' ? { ...NOBODY, ...kept } : NOBODY;
  } catch { /* Not allowed or not readable: the answers last until a reload. */ }
  return local;
}
/** Keeps answers in this browser until there is an account for them. */
export function keepHere(part: Part) {
  const next = { ...loadLocal(), ...part } as Me;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    local = next;
  }
  tellAll();
}
export function forgetHere() {
  try {
    window.localStorage.removeItem(KEY);
  } catch { /* Not allowed. */ }
  raw = null;
  local = NOBODY;
  tellAll();
}

/** The last answer from the account, shared by everything on the page. */
let theirs: { user: string; profile: Profile | 'failed'; at: number } | null = null;
let asking: string | null = null;
const FRESH_MS = 60_000;

function put(user: string, profile: Profile | 'failed') {
  theirs = { user, profile, at: Date.now() };
  tellAll();
}

async function ask(user: string) {
  const known = theirs?.user === user && theirs.profile !== 'failed' ? theirs : null;
  if (asking === user || (known && Date.now() - known.at < FRESH_MS)) return;
  asking = user;
  const { data, error } = await supabase()!.from('profiles').select().eq('id', user).single();
  asking = null;
  if (error) console.warn('The profile did not load', error);
  if (data || !known) put(user, data ?? 'failed');
}

/** Saves part of the person's profile, in their account or else in this browser. False if it could not be saved. */
export async function saveProfile(part: Part): Promise<boolean> {
  const db = supabase();
  const user = currentAccount()?.id;
  if (!db || !user) {
    keepHere(part);
    return true;
  }
  const { data, error } = await db.from('profiles').update(part).eq('id', user).select().single();
  if (error) console.warn('The profile was not saved', error);
  if (data) put(user, data);
  return !error;
}

const empty = (value: unknown) => value === null || value === '' || (typeof value === 'object' && Object.keys(value!).length === 0);

/** Moves what was answered before signing in to the account. An account that has its own answers keeps them. */
export async function claimMe(user: string) {
  const db = supabase();
  const mine = loadLocal();
  if (!db || mine === NOBODY) return;
  const { data: row, error } = await db.from('profiles').select().eq('id', user).single();
  if (error) throw error;
  const isNew = !row.name && !row.goals.length;
  const part = Object.fromEntries(Object.entries(mine).filter(([key, value]) => !empty(value) && (isNew || empty(row[key as keyof Me]))));
  if (Object.keys(part).length && !(await saveProfile(part))) throw new Error('The answers were not saved to the account');
  forgetHere();
}

/** The signed-in person's profile. `undefined` while it loads, `null` without an account. */
export function useProfile(): Profile | 'failed' | null | undefined {
  const user = useAccount();
  const id = user?.id;
  const known = useSyncExternalStore(watch, () => theirs, () => null);
  useEffect(() => { if (id) ask(id); }, [id]);
  if (!user) return user;
  return known?.user === id ? known!.profile : undefined;
}

/** The person using the app, with or without an account. `undefined` while it is not known yet. */
export function useMe(): Me | 'failed' | undefined {
  const profile = useProfile();
  const here = useSyncExternalStore<Me | undefined>(watch, loadLocal, () => undefined);
  return profile === null ? here : profile;
}
