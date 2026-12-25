/* What this browser holds that the account does not have yet. Every save goes to the browser first, and is noted
   here, so that nothing is lost without a connection. `sync.ts` sends it. While nobody is signed in there is no
   owner, and nothing is noted: at sign-in everything in the browser is. */

export const KINDS = ['chat', 'food', 'workout', 'quest', 'water', 'language'] as const;
export type Kind = (typeof KINDS)[number];

const OWNER = 'overworld.owner';
const OUTBOX = 'overworld.outbox';

/** Each thing to send, such as "food:1766631823000", with a number that changes when it is noted again. */
type Outbox = Record<string, number>;

let onNote = () => {};
export const whenNoted = (tell: () => void) => { onNote = tell; };

/** The account that this browser's data belongs to. */
export function loadOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER);
  } catch {
    return null;
  }
}
export function storeOwner(id: string | null) {
  try {
    if (id) window.localStorage.setItem(OWNER, id);
    else {
      window.localStorage.removeItem(OWNER);
      window.localStorage.removeItem(OUTBOX);
    }
  } catch { /* Not allowed. */ }
}

function load(): Outbox {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(OUTBOX) ?? '{}');
    return kept && typeof kept === 'object' ? (kept as Outbox) : {};
  } catch {
    return {};
  }
}
function store(outbox: Outbox) {
  try {
    window.localStorage.setItem(OUTBOX, JSON.stringify(outbox));
  } catch { /* Full, or not allowed. */ }
}

/** Call after something was saved in the browser, or removed from it. */
export function note(kind: Kind, id: number) {
  if (!loadOwner()) return;
  store({ ...load(), [`${kind}:${id}`]: Date.now() + Math.random() });
  onNote();
}

export type Noted = { key: string; kind: Kind; id: number; stamp: number };
export const noted = (): Noted[] =>
  Object.entries(load()).map(([key, stamp]) => {
    const [kind, id] = key.split(':');
    return { key, kind: kind as Kind, id: Number(id), stamp };
  });

/** Takes it off the list, unless it was changed again while it was being sent. */
export function sent({ key, stamp }: Noted) {
  const { [key]: now, ...rest } = load();
  if (now === stamp) store(rest);
}
