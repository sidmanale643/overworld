import { KINDS, loadOwner, note, noted, sent, storeOwner, whenNoted } from './outbox';
import { storeOpen } from '../coach/store';
import { dropUnderWay } from '../live-workout/underWay';
import { claimPlaces, forgetPlaces } from '../map/places';
import { NOBODY, claimMe, forgetHere, saveProfile } from './profile';
import { currentAccount, lookAgain, supabase, watchAccount, type Account } from './session';
import { TABLES } from './tables';
import { clearDailyCache } from '../quests/useDailyQuests';

/* Keeps the browser and the signed-in person's account the same. Pages only ever read and write the browser, so they
   work the same with a bad connection or without an account. What changed is sent right away, or once there is a
   connection again. What the account has is fetched at sign-in, on opening the app and on coming back to it. */

/** One thing at a time, so that nothing is fetched while a change to it is still on its way. */
let line: Promise<unknown> = Promise.resolve();
const queue = (job: () => Promise<void>) => (line = line.then(job).catch((error) => console.warn('Not saved to the account yet', error)));

/** The database will never take it, such as a value it does not allow. Sending it again would not help. */
const hopeless = (error: unknown) => /^(22|23)/.test((error as { code?: string })?.code ?? '');

/** The signed-in person, if this browser's data is theirs. */
function ready() {
  const db = supabase();
  const user = currentAccount()?.id;
  return db && user && loadOwner() === user ? { db, user } : null;
}

async function send() {
  for (const one of noted()) {
    const now = ready();
    if (!now) return;
    try {
      await TABLES[one.kind].send(now.db, now.user, one.id);
    } catch (error) {
      if (!hopeless(error)) throw error;
      console.error(`The database did not take ${one.key}`, error);
    }
    sent(one);
  }
}

async function fetchAll() {
  const now = ready();
  if (!now) return;
  for (const kind of KINDS) {
    const put = await TABLES[kind].fetch(now.db, now.user);
    if (!ready()) return;
    // Changed while it was being fetched, so the browser's is newer.
    const waiting = new Set(noted().filter((n) => n.kind === kind).map((n) => n.id));
    put((id) => waiting.has(id));
  }
}

const both = () => {
  queue(send);
  queue(fetchAll);
};

function clear() {
  storeOwner(null);
  clearDailyCache();
  KINDS.forEach((kind) => TABLES[kind].clear());
}

function changed(account: Account) {
  const owner = loadOwner();
  if (!account) {
    // Signed out: leave nothing behind for the next person, unless some of it is only here. That waits for its owner.
    if (owner && !noted().length) clear();
    return;
  }
  if (owner && owner !== account.id) clear();
  if (owner !== account.id) {
    storeOwner(account.id);
    // What they did before they signed in is theirs too. After somebody else's was cleared, there is none.
    KINDS.forEach((kind) => TABLES[kind].ids().forEach((id) => note(kind, id)));
  }
  queue(() => claimMe(account.id));
  queue(() => claimPlaces(account.id));
  both();
}

const LOGS = ['food_logs', 'workout_logs', 'quest_logs', 'water_logs', 'chats'] as const;

/** Deletes everything the person logged or told us, from their account and from this browser. False if the account still has some of it. */
export async function deleteAll(): Promise<boolean> {
  const job = line.then(async () => {
    const db = supabase();
    const user = currentAccount()?.id;
    if (db && user) {
      const { error: dailyError } = await db.rpc('clear_daily_quests');
      if (dailyError) throw dailyError;
      // The messages go with their chats.
      for (const table of LOGS) {
        const { error } = await db.from(table).delete().eq('user_id', user);
        if (error) throw error;
      }
      if (!(await saveProfile({ ...NOBODY, home_lng: null, home_lat: null }))) throw new Error('The profile was not emptied');
    }
    KINDS.forEach((kind) => { if (kind !== 'language') TABLES[kind].clear(); });
    clearDailyCache();
    noted().forEach(sent);
    dropUnderWay();
    storeOpen(null);
    forgetHere();
    forgetPlaces();
  });
  line = job.catch(() => {});
  return job.then(() => true, (error) => {
    console.warn('Not everything was deleted', error);
    return false;
  });
}

/** Starts it all. Returns how to stop. */
export function startSync() {
  whenNoted(() => queue(send));
  const stop = watchAccount(changed);
  const back = () => { if (document.visibilityState === 'visible') lookAgain().then(both); };
  window.addEventListener('online', both);
  document.addEventListener('visibilitychange', back);
  return () => {
    stop();
    window.removeEventListener('online', both);
    document.removeEventListener('visibilitychange', back);
  };
}
