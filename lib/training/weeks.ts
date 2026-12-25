/* Days and weeks as the person lives them. A day is kept as midnight UTC of their own calendar date, so two moments on
   the same day give the same number wherever the code runs, and stepping by days never trips over a clock change.
   Weeks start on Monday. Without a time zone, the one this code runs in is used: right in the browser, but on the
   server pass the person's `time_zone` from their profile. */

export const DAY = 86_400_000;

/** True for a time zone the browser and Node both know, such as "Asia/Kolkata". */
export function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** This browser's time zone, such as "Asia/Kolkata". */
export const ownTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const formats = new Map<string, Intl.DateTimeFormat>();
function dateParts(at: number, zone: string) {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' });
    formats.set(zone, format);
  }
  const part = (type: string) => Number(format.formatToParts(at).find((p) => p.type === type)!.value);
  return [part('year'), part('month'), part('day')] as const;
}

/** The person's calendar day at `at`, as midnight UTC of that date. */
export function dayOf(at: number, zone?: string): number {
  if (zone === undefined) {
    const d = new Date(at);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const [year, month, day] = dateParts(at, zone);
  return Date.UTC(year, month - 1, day);
}

/** A day from `dayOf`, `days` later. Negative goes back. */
export const addDays = (day: number, days: number) => day + days * DAY;

/** 1 for Monday to 7 for Sunday. */
export const weekday = (day: number) => ((new Date(day).getUTCDay() + 6) % 7) + 1;

/** The Monday of the week a day from `dayOf` is in. */
export const weekOf = (day: number) => addDays(day, 1 - weekday(day));

/** The Monday of the week the person is in at `at`. */
export const weekAt = (at: number, zone?: string) => weekOf(dayOf(at, zone));

/** "2026-12-25" for a day from `dayOf`. */
export const dateText = (day: number) => new Date(day).toISOString().slice(0, 10);
