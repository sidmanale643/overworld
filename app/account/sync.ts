import { KINDS, loadOwner, note, noted, sent, storeOwner, whenNoted } from './outbox';
import { ownTimeZone } from '../../lib/training/weeks';
import { saveProfile } from './profile';
import { currentAccount, lookAgain, supabase, watchAccount, type Account } from './session';
import { TABLES } from './tables';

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
  KINDS.forEach((kind) => TABLES[kind].clear());
}

/** Tells the account which time zone the person is in, so the server knows when their day starts. Again only when they
    move, or sign in as someone else. */
const ZONE_KEY = 'overworld.timeZone';
function saveTimeZone(user: string) {
  const zone = ownTimeZone();
  const said = `${user} ${zone}`;
  try {
    if (localStorage.getItem(ZONE_KEY) === said) return;
  } catch {
    return;
  }
  saveProfile({ time_zone: zone }).then((saved) => {
    if (saved) try { localStorage.setItem(ZONE_KEY, said); } catch {}
  });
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
  both();
  saveTimeZone(account.id);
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
