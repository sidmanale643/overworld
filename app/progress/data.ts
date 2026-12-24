/* Made-up data. Everything on the page is worked out from the days, workouts and sets below, so the street,
   the stats and the charts always agree. Nothing is random. The weeks count back from the current day, so what the page
   draws from them has to be drawn in the browser: the server can be in another time zone. */

export type Range = '4w' | '12w' | '12m';
export const RANGES: { id: Range; label: string }[] = [
  { id: '4w', label: '4 weeks' },
  { id: '12w', label: '12 weeks' },
  { id: '12m', label: '12 months' },
];

export type Quest = 'workout' | 'water' | 'park' | 'dinner';
export const QUESTS: Quest[] = ['workout', 'water', 'park', 'dinner'];
export const FLOORS: Record<Quest, number> = { workout: 4, water: 1, park: 1, dinner: 1 };
export const FLOORS_PER_DAY = 7;
export const FLOOR_XP = 25;

type Split = 'Push' | 'Pull' | 'Leg';
export type Day = {
  date: number;
  /* 'empty' is a plot with no house: nothing was set that day. */
  state: 'empty' | 'past' | 'today' | 'future';
  done: Quest[];
  xp: number;
  split?: Split;
  lifted: number;
};
export type Week = { start: number; days: Day[]; km: number; newKm: number };

const DAY = 86_400_000;
const now = new Date();
/* The person's own date, kept as midnight UTC like every other date here. */
const TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
const THIS_MONDAY = TODAY - ((new Date(TODAY).getUTCDay() + 6) % 7) * DAY;
/* The street covers this month and the eleven before it. */
const monthStart = (back: number) => Date.UTC(now.getFullYear(), now.getMonth() - back, 1);
const FIRST_DAY = monthStart(11);

/* The last four weeks. The last one is this week: today has nothing done yet, and the days after it are still to come.
   One word per day, Monday first. W workout, w water, p park, d dinner, - nothing done, . empty plot. */
const RECENT: { days: string; lifted: number[]; km: number; newKm: number }[] = [
  { days: '. . . . wpd Wwpd wpd', lifted: [11785], km: 8.9, newKm: 1.2 },
  { days: 'w Wpd wpd Wwpd wpd Ww wpd', lifted: [5662, 4420, 12640], km: 17.6, newKm: 1.5 },
  { days: 'wpd - wpd Ww wpd Wwpd wpd', lifted: [4587, 13680], km: 16.4, newKm: 1.3 },
  { days: 'wpd W wpd - wpd Wwpd wpd', lifted: [6282, 13860], km: 20.5, newKm: 1.6 },
];

/* Earlier weeks repeat a few plain patterns, from quiet to busy. */
const PATTERNS = [
  { days: 'wd Ww p w pd Wwd -', km: 11.2, newKm: 0.6 },
  { days: 'wp - wd Wwp d Ww pd', km: 12.4, newKm: 0.8 },
  { days: 'wd Wwp w Wd pd Wwpd -', km: 15.1, newKm: 1.0 },
  { days: 'wpd Ww pd Wwp w Wwpd wd', km: 17.3, newKm: 1.2 },
  { days: 'wp Wwpd wd Ww pd Wwd w', km: 16.6, newKm: 0.9 },
  { days: 'wpd Wpd w Wwpd wp Ww pd', km: 17.8, newKm: 1.3 },
  { days: 'w Wwd wpd - wd Wwpd p', km: 13.9, newKm: 0.7 },
];
const EARLIER = [
  0, 0, 0, 1, 0, 1, 6, 0, 1, 6, 2, 0, 6, 1, 2, 6, 2, 6, 4, 1, 2, 3, 6, 2, 4,
  0, 1, 6, 2, 3, 4, 2, 6, 3, 5, 2, 4, 6, 3, 4, 2, 5, 3, 6, 4, 2, 5, 3, 4,
];

const LETTER: Record<string, Quest> = { W: 'workout', w: 'water', p: 'park', d: 'dinner' };
const SPLITS: Split[] = ['Pull', 'Pull', 'Pull', 'Push', 'Push', 'Leg', 'Leg'];
const BASE_KG: Record<Split, number> = { Pull: 5600, Push: 4900, Leg: 11200 };

function buildWeek(index: number): Week {
  const recent = RECENT[index - EARLIER.length];
  const plan = recent ?? PATTERNS[EARLIER[index]];
  const start = THIS_MONDAY - (EARLIER.length + RECENT.length - 1 - index) * 7 * DAY;
  let session = 0;
  const days = plan.days.split(' ').map((code, i): Day => {
    const date = start + i * DAY;
    const empty = code === '.' || date < FIRST_DAY;
    const done = empty || date >= TODAY ? [] : [...code].flatMap((c) => LETTER[c] ?? []);
    const trained = done.includes('workout');
    const split = trained ? SPLITS[i] : undefined;
    let lifted = 0;
    if (split) {
      const strength = 0.55 + 0.4 * (index / (EARLIER.length - 1));
      lifted = recent ? recent.lifted[session++] : Math.round(BASE_KG[split] * strength + ((index * 7 + i) % 5) * 60);
    }
    const state = date > TODAY ? 'future' : date === TODAY ? 'today' : empty ? 'empty' : 'past';
    return { date, state, done, split, lifted, xp: floorsOf(done) * FLOOR_XP };
  });
  /* Only the days so far have been walked. */
  const walked = days.filter((d) => d.state === 'past').length / plan.days.split(' ').filter((code) => code !== '.').length;
  return { start, days, km: plan.km * walked, newKm: plan.newKm * walked };
}

function floorsOf(done: Quest[]) {
  return done.reduce((sum, q) => sum + FLOORS[q], 0);
}

const YEAR: Week[] = Array.from({ length: EARLIER.length + RECENT.length }, (_, i) => buildWeek(i));
export const isBuilt = (d: Day) => d.state === 'past' || d.state === 'today';
export const isFull = (d: Day) => d.done.length === QUESTS.length;

/* Dates, written out by hand so that the server and the browser always agree. */
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export const shortDate = (t: number) => `${new Date(t).getUTCDate()} ${MONTHS[new Date(t).getUTCMonth()].slice(0, 3)}`;
export const longDate = (t: number) => `${DAY_NAMES[new Date(t).getUTCDay()]} ${shortDate(t)}`;
export const number = (n: number) => n.toLocaleString('en-GB');

/* Months */
export type Month = { index: number; name: string; short: string; days: Day[]; current: boolean };
export const months: Month[] = Array.from({ length: 12 }, (_, index) => {
  const [from, to] = [monthStart(11 - index), monthStart(10 - index)];
  const name = MONTHS[new Date(from).getUTCMonth()];
  return {
    index,
    name,
    short: name.slice(0, 3),
    current: index === 11,
    days: YEAR.flatMap((w) => w.days).filter((d) => d.date >= from && d.date < to),
  };
});
export const weeksIn = (range: Range) => (range === '4w' ? YEAR.slice(-4) : range === '12w' ? YEAR.slice(-12) : YEAR);
export const isThisWeek = (w: Week) => TODAY >= w.start && TODAY < w.start + 7 * DAY;
export const weekName = (w: Week) => (isThisWeek(w) ? 'This week' : shortDate(w.start));

export type Tally = Record<Quest, number> & { xp: number; full: number };
export function tally(days: Day[]): Tally {
  const count = (q: Quest) => days.filter((d) => d.done.includes(q)).length;
  return {
    workout: count('workout'), water: count('water'), park: count('park'), dinner: count('dinner'),
    xp: days.reduce((sum, d) => sum + d.xp, 0),
    full: days.filter(isFull).length,
  };
}

/* A month is one house. Each floor is 250 XP, and floors go to the quests that earned them. */
export const MONTH_FLOOR_XP = 250;
export const MONTH_FLOORS = 12;
export function monthFloors(t: Tally): Quest[] {
  const total = Math.min(MONTH_FLOORS, Math.floor(t.xp / MONTH_FLOOR_XP));
  const share = QUESTS.map((q) => {
    const exact = t.xp ? (t[q] * FLOORS[q] * FLOOR_XP * total) / t.xp : 0;
    return { q, whole: Math.floor(exact), rest: exact % 1 };
  });
  let left = total - share.reduce((sum, s) => sum + s.whole, 0);
  for (const s of [...share].sort((a, b) => b.rest - a.rest)) if (left-- > 0) s.whole += 1;
  return share.flatMap((s) => Array<Quest>(s.whole).fill(s.q));
}

/* Stats */
const km = (n: number) => (n < 100 ? n.toFixed(1) : number(Math.round(n)));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export function statsFor(range: Range): { value: string; label: string }[] {
  const weeks = weeksIn(range);
  const t = tally(weeks.flatMap((w) => w.days));
  return [
    { value: number(t.workout), label: 'workouts' },
    { value: `${km(weeks.reduce((sum, w) => sum + w.km, 0))} km`, label: 'walked' },
    { value: `${km(weeks.reduce((sum, w) => sum + w.newKm, 0))} km`, label: 'of new streets' },
    { value: plural(t.full, 'day'), label: 'with every quest done' },
  ];
}

/* What the page says about a chosen house. */
export type Detail = { title: string; body: string };
const list = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

export function describeDay(d: Day): Detail {
  const title = d.state === 'today' ? `Today, ${longDate(d.date)}` : longDate(d.date);
  if (d.state === 'future') return { title, body: 'Still to come.' };
  if (d.state === 'empty') return { title, body: 'An empty plot. No quests that day.' };
  const names: Record<Quest, string> = { workout: `${d.split} Day`, water: 'water', park: 'park', dinner: 'dinner in plan' };
  const text = list(QUESTS.filter((q) => d.done.includes(q)).map((q) => names[q]));
  const body = text ? `${text[0].toUpperCase()}${text.slice(1)}.` : d.state === 'today' ? 'Nothing coloured in yet.' : 'Nothing coloured in.';
  return { title: `${title}: ${d.xp} XP${isFull(d) ? ', every quest done' : ''}`, body };
}

function describeMany(title: string, days: Day[]): Detail {
  const t = tally(days);
  return {
    title: `${title}: ${number(t.xp)} XP`,
    body: `Trained ${plural(t.workout, 'day')}, water ${t.water}, park ${t.park}, dinner ${t.dinner}.`,
  };
}
export const describeWeek = (w: Week) => describeMany(isThisWeek(w) ? 'This week' : `Week of ${shortDate(w.start)}`, w.days);
export const describeMonth = (m: Month) => describeMany(m.current ? `${m.name} so far` : m.name, m.days);

/* Lifts. A set is worth its estimated one-rep max: kg × (1 + reps ÷ 30). */
export type Lift = { name: string; split: Split; reps: number; start: number; before: number; step: number; recent: number[] };
export const LIFTS: Lift[] = [
  { name: 'Leg press', split: 'Leg', reps: 12, start: 70, before: 120, step: 5, recent: [125, 130, 140] },
  { name: 'Back squat', split: 'Leg', reps: 8, start: 45, before: 77.5, step: 2.5, recent: [80, 85, 90] },
  { name: 'Romanian deadlift', split: 'Leg', reps: 10, start: 40, before: 67.5, step: 2.5, recent: [70, 75, 80] },
  { name: 'Standing calf raise', split: 'Leg', reps: 15, start: 30, before: 47.5, step: 2.5, recent: [50, 55, 60] },
  { name: 'Barbell bench press', split: 'Push', reps: 8, start: 40, before: 57.5, step: 2.5, recent: [60, 62.5] },
  { name: 'Lat pulldown', split: 'Pull', reps: 12, start: 35, before: 50, step: 2.5, recent: [52.5, 55] },
  { name: 'Barbell row', split: 'Pull', reps: 8, start: 35, before: 55, step: 2.5, recent: [57.5, 60] },
];
export const bestSet = (l: Lift) => `${l.recent[l.recent.length - 1]} kg × ${l.reps}`;

export type Point = { at: number; label: string; value: number; set: string };

export function liftPoints(lift: Lift, range: Range): Point[] {
  const dates = YEAR.flatMap((w) => w.days).filter((d) => d.split === lift.split).map((d) => d.date);
  const recentFrom = dates.length - lift.recent.length;
  const sets = dates.map((date, i) => {
    const climb = lift.start + (lift.before - lift.start) * (i / Math.max(1, recentFrom - 1));
    const weight = i < recentFrom ? Math.round(climb / lift.step) * lift.step : lift.recent[i - recentFrom];
    return { date, weight };
  });
  const point = (s: { date: number; weight: number }, at: number, label: string): Point => ({
    at, label, value: s.weight * (1 + lift.reps / 30), set: `${s.weight} kg × ${lift.reps}`,
  });
  if (range !== '12m') {
    const from = weeksIn(range)[0].start;
    return sets.filter((s) => s.date >= from).map((s) => point(s, s.date, shortDate(s.date)));
  }
  return months.flatMap((m) => {
    const inMonth = sets.filter((s) => m.days.some((d) => d.date === s.date));
    return inMonth.length ? [point(inMonth[inMonth.length - 1], m.index, m.short)] : [];
  });
}

export type Bar = { label: string; title: string; value: number };
const lifted = (days: Day[]) => days.reduce((sum, d) => sum + d.lifted, 0);
export function liftedBars(range: Range): Bar[] {
  if (range === '12m') return months.map((m) => ({ label: m.short, title: m.current ? `${m.name} so far` : m.name, value: lifted(m.days) }));
  return weeksIn(range).map((w) => ({ label: weekName(w), title: isThisWeek(w) ? 'This week so far' : `Week of ${shortDate(w.start)}`, value: lifted(w.days) }));
}
