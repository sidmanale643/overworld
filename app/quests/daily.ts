import type { Me } from '../account/profile';
import { dayOf, type FoodLog, type WaterLog, type WorkoutLog } from '../history/store';
import type { DailyPlan, DailyQuests } from './schema';
export { dailySchema, planSchema, type DailyPlan, type DailyQuests } from './schema';

export function localDate(at: number) {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Guests have no server profile. Use their browser logs to create a plan for the same local day.
export function guestPlan(me: Me, food: FoodLog[], water: WaterLog[], workouts: WorkoutLog[], now: number, hasHome: boolean,
  recentPlans: DailyPlan[] = [], previous?: DailyPlan): DailyQuests {
  const today = dayOf(now);
  const ago = new Date(today);
  ago.setDate(ago.getDate() - 7);
  const recent = (at: number) => at >= ago.getTime() && at < today;
  const training = workouts.filter((w) => recent(w.at)).length;
  const trained = workouts.some((w) => dayOf(w.at) === today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const trainedYesterday = workouts.some((w) => dayOf(w.at) === yesterday.getTime());
  const trainingLimit = me.experience === 'Advanced' ? 6 : me.experience === 'Intermediate' ? 4 : 3;
  const injured = !!me.injuries.trim();
  const activities = me.activities && typeof me.activities === 'object' && !Array.isArray(me.activities) ? Object.keys(me.activities) : [];
  const matches = (a: string) =>
    (me.goals.some((g) => ['Get stronger', 'Build muscle'].includes(g)) && a === 'Strength training') ||
    (me.goals.some((g) => ['Feel less stressed', 'Sleep better', 'Move more easily'].includes(g)) && ['Yoga', 'Pilates', 'Walking'].includes(a)) ||
    (me.goals.some((g) => ['Improve stamina', 'Train for an event'].includes(g)) && ['Running', 'Cycling', 'Swimming', 'Walking'].includes(a));
  const rotation = Math.floor(today / 86_400_000);
  const suitable = activities.filter(matches);
  const choices = suitable.length ? suitable : activities;
  const activity = choices.length ? choices[rotation % choices.length] : null;
  const glasses = water.filter((w) => recent(w.id)).map((w) => w.glasses);
  const average = glasses.length ? glasses.reduce((a, b) => a + b, 0) / glasses.length : 8;
  const target = Math.max(6, Math.min(10, Math.max(water.find((w) => w.id === today)?.glasses ?? 0, Math.round(average))));
  const meals = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
  const count = (m: typeof meals[number]) => new Set(food.filter((f) => f.meal === m && f.at >= ago.getTime()).map((f) => dayOf(f.at))).size;
  const loggedToday = (m: typeof meals[number]) => food.some((f) => f.meal === m && dayOf(f.at) === today) ? 1 : 0;
  const rotated = [...meals.slice(rotation % meals.length), ...meals.slice(0, rotation % meals.length)];
  const selected = rotated.sort((a, b) => loggedToday(a) - loggedToday(b) || count(a) - count(b))[0];
  const end = new Date(today);
  end.setDate(end.getDate() + 1);
  const daily: DailyQuests = {
    day: localDate(today), time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    starts_at: new Date(today).toISOString(), ends_at: end.toISOString(),
    plan: {
      train: {
        kind: injured || trained || (trainedYesterday && training >= trainingLimit) || (training >= 5 && me.goals.some((g) => ['Sleep better', 'Feel less stressed'].includes(g)))
          ? 'rest' : activity && activity !== 'Strength training' ? 'movement' : 'workout',
        activity, minutes: me.experience === 'Advanced' && training < 4 ? 30 : me.experience === 'Intermediate' && training < 3 ? 20 : 10,
        time: me.times[0] ?? null, place: me.places[0] ?? null, company: me.company[0] ?? null,
      },
      water: { glasses: target },
      park: { kind: !injured && hasHome && (!me.places.length || me.places.includes('Outdoors')) && Math.floor(today / 86_400_000) % 3 !== 0 ? 'park' : 'breathe' },
      food: me.goals.includes('Lose weight') && !me.goals.includes('Gain weight') && !food.some((f) => dayOf(f.at) === today && f.meal === 'dinner')
        ? { kind: 'dinner', meal: 'dinner', kcal: 650 } : { kind: 'meal', meal: selected },
    },
  };
  const plan = daily.plan;
  const tie = (value: string) => [...(value + localDate(now))].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const activityPriority = (a: string) => {
    if (me.goals.some((g) => ['Get stronger', 'Build muscle'].includes(g)) && a === 'Strength training') return 0;
    if (me.goals.some((g) => ['Feel less stressed', 'Sleep better', 'Move more easily'].includes(g)) && ['Yoga', 'Pilates', 'Walking'].includes(a)) return 0;
    if (me.goals.some((g) => ['Improve stamina', 'Train for an event'].includes(g)) && ['Running', 'Cycling', 'Swimming', 'Walking', 'Hiking', 'Skipping'].includes(a)) return 0;
    if (me.goals.includes('Get better at a sport') && ['Cricket', 'Badminton', 'Football', 'Tennis', 'Table tennis', 'Basketball', 'Volleyball', 'Hockey', 'Kabaddi', 'Martial arts'].includes(a)) return 0;
    if (me.goals.includes('Have fun') && ['Dance', 'Hiking', 'Cricket', 'Badminton', 'Football'].includes(a)) return 0;
    return 2;
  };
  if (plan.train.kind !== 'rest' && activities.length) {
    const score = (a: string) => activityPriority(a) + (previous?.train.activity === a ? 10 : 0) +
      recentPlans.filter((p) => p.train.activity === a).length;
    const activity = [...activities].sort((a, b) => score(a) - score(b) || tie(a) - tie(b))[0];
    plan.train = { ...plan.train, activity, kind: activity === 'Strength training' ? 'workout' : 'movement' };
  }
  if (plan.train.kind !== 'rest') {
    const a = plan.train.activity ?? '';
    const focus = plan.train.kind === 'workout' ? 'form' :
      ['Cricket', 'Badminton', 'Football', 'Tennis', 'Table tennis', 'Basketball', 'Volleyball', 'Hockey', 'Kabaddi', 'Martial arts'].includes(a) ? 'skill' :
      ['Yoga', 'Pilates', 'Dance'].includes(a) || me.goals.some((g) => ['Feel less stressed', 'Sleep better'].includes(g)) ? 'easy' :
      me.goals.some((g) => ['Improve stamina', 'Train for an event'].includes(g)) && me.experience !== 'Beginner' ? 'intervals' : 'steady';
    plan.train.focus = focus;
  }
  const candidates: [DailyPlan['park']['kind'], number][] = [
    ['breathe', me.goals.some((g) => ['Feel less stressed', 'Sleep better'].includes(g)) ? 0 : 2],
    ['windDown', me.goals.includes('Sleep better') ? 0 : 3],
    ['daylight', me.goals.includes('Stay healthy') ? 0 : 2],
    ...(!injured ? [['mobility', me.goals.includes('Move more easily') ? 0 : 3] as [DailyPlan['park']['kind'], number]] : []),
    ...(!injured && hasHome && (!me.places.length || me.places.includes('Outdoors')) ? [['park', 1] as [DailyPlan['park']['kind'], number]] : []),
  ];
  const challengeScore = ([kind, priority]: typeof candidates[number]) => priority + (previous?.park.kind === kind ? 10 : 0) +
    recentPlans.filter((p) => p.park.kind === kind).length;
  candidates.sort((a, b) => challengeScore(a) - challengeScore(b) || tie(a[0]) - tie(b[0]));
  plan.park = { kind: candidates[0][0] };
  const mealScore = (m: typeof meals[number]) => food.filter((f) => f.meal === m && dayOf(f.at) === today).length;
  const mealRank = (m: typeof meals[number]) => (previous?.food.meal === m ? 1 : 0) + recentPlans.filter((p) => p.food.meal === m).length;
  const chosen = [...meals].sort((a, b) => mealScore(a) - mealScore(b) || mealRank(a) - mealRank(b) || tie(a) - tie(b))[0];
  const protein = food.filter((f) => f.meal === chosen && dayOf(f.at) === today)
    .flatMap((f) => f.items).reduce((sum, item) => sum + (item.protein ?? 0), 0);
  plan.food = me.goals.some((g) => ['Get stronger', 'Build muscle', 'Gain weight'].includes(g)) && protein < 15
    ? { kind: 'protein', meal: chosen, grams: 15 } : { kind: 'meal', meal: chosen };
  return daily;
}

/** Pick another suitable option for unfinished guest quests using the latest logs. */
export function regenerateGuest(fresh: DailyQuests, previous: DailyQuests, completed: string[]): DailyQuests {
  const plan = fresh.plan;
  for (const slot of ['train', 'water', 'park', 'food'] as const) {
    if (completed.includes(slot)) Object.assign(plan, { [slot]: previous.plan[slot] });
  }
  return fresh;
}
