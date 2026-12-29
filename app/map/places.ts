import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { saveProfile, useProfile } from '../account/profile';
import { currentAccount, supabase, useAccount } from '../account/session';
import type { LngLat } from './geo';

/* Where the person lives and trains. A signed-in person's home is in their account. Without an account it stays in this
   browser. The gym is only ever in this browser: the database has no place for it yet. */

export type Gym = { at: LngLat; name: string };
/** `owner` is the account it was saved under, so that the next person to sign in here does not see it. */
type Kept = { owner: string | null; home?: LngLat; gym?: Gym };

/** Real streets in Bengaluru, shown until the person has said where they are. */
export const DEMO: { home: LngLat; gym: Gym } = {
  home: [77.6425, 12.9735],
  gym: { at: [77.6438, 12.9726], name: 'Demo gym' },
};

const KEY = 'overworld.places';
const NONE: Kept = { owner: null };
const watchers = new Set<() => void>();
let raw: string | null = null;
let kept = NONE;

const isPlace = (at: unknown): at is LngLat =>
  Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && Math.abs(at[0]) <= 180 && Math.abs(at[1]) <= 90;

function load(): Kept {
  try {
    const now = window.localStorage.getItem(KEY);
    if (now === raw) return kept;
    raw = now;
    const x = JSON.parse(now ?? 'null');
    kept = x ? {
      owner: typeof x.owner === 'string' ? x.owner : null,
      ...(isPlace(x.home) && { home: x.home }),
      ...(isPlace(x.gym?.at) && typeof x.gym.name === 'string' && { gym: x.gym }),
    } : NONE;
  } catch {
    // Not allowed or not readable: what was chosen lasts until a reload.
  }
  return kept;
}

function store(next: Kept) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    kept = next;
  }
  watchers.forEach((tell) => tell());
}

function watch(tell: () => void) {
  watchers.add(tell);
  window.addEventListener('storage', tell);
  return () => {
    watchers.delete(tell);
    window.removeEventListener('storage', tell);
  };
}

/** What this browser has that is the current person's. Something chosen before signing in is theirs too. */
function mine(user: string | null): Kept {
  const now = load();
  return now.owner === null || now.owner === user ? now : NONE;
}

export async function saveHome(at: LngLat): Promise<boolean> {
  const user = currentAccount()?.id ?? null;
  const { home: _, ...rest } = mine(user);
  if (!user) {
    store({ ...rest, home: at });
    return true;
  }
  const saved = await saveProfile({ home_lng: at[0], home_lat: at[1] });
  if (saved) store({ ...rest, owner: user });
  return saved;
}

export function saveGym(gym: Gym) {
  const user = currentAccount()?.id ?? null;
  store({ ...mine(user), owner: user, gym });
}

export const forgetPlaces = () => store(NONE);

/** Moves a home that was chosen before signing in to the account. An account that has a home already keeps it. */
export async function claimPlaces(user: string) {
  const db = supabase();
  const { owner, home, gym } = load();
  if (!db || owner !== null || !(home || gym)) return;
  if (home) {
    const { data, error } = await db.from('profiles').select('home_lat, home_lng').eq('id', user).single();
    if (error) throw error;
    const has = data.home_lat !== null && data.home_lng !== null;
    if (!has && !(await saveProfile({ home_lng: home[0], home_lat: home[1] }))) throw new Error('The home was not saved to the account');
  }
  store({ owner: user, ...(gym && { gym }) });
}

/** The person's own places, null for those they have not chosen. `undefined` while it is not known yet. */
export function usePlaces(): { home: LngLat | null; gym: Gym | null } | undefined {
  const account = useAccount();
  const profile = useProfile();
  const local = useSyncExternalStore<Kept | null>(watch, load, () => null);

  // Signed out: leave nothing behind for the next person.
  useEffect(() => {
    if (account === null && local?.owner) store(NONE);
  }, [account, local]);

  return useMemo(() => {
    if (account === undefined || profile === undefined || !local) return undefined;
    const { home, gym } = mine(account?.id ?? null);
    const saved = profile && profile !== 'failed' && profile.home_lng !== null && profile.home_lat !== null;
    return { home: saved ? [profile.home_lng!, profile.home_lat!] : home ?? null, gym: gym ?? null };
  }, [account, profile, local]);
}
