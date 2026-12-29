'use client';

import { useEffect, useState } from 'react';
import { currentAccount, useAccount } from '../account/session';
import { NOBODY, useMe } from '../account/profile';
import { foodLogs, waterLogs, workoutLogs } from '../history/store';
import { usePlaces } from '../map/places';
import { dailySchema, guestPlan, localDate, regenerateGuest, type DailyPlan, type DailyQuests } from './daily';
import { guestContext } from './guestContext';

const PREFIX = 'overworld.daily-quests.';
const CHANGED = 'overworld-daily-quests-changed';
const pending = new Map<string, Promise<DailyQuests | null>>();
const guestRequests = new Map<string, Promise<unknown>>();
const cacheKey = (owner: string, day: string) => `${PREFIX}v2.${owner}.${day}`;

function read(key: string): DailyQuests | null {
  try {
    const parsed = dailySchema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
function write(key: string, plan: DailyQuests) {
  try { localStorage.setItem(key, JSON.stringify(plan)); } catch { /* Storage may be unavailable. */ }
}
function recentPlans(owner: string, today: number): DailyPlan[] {
  const date = new Date(today);
  const plans: DailyPlan[] = [];
  for (let i = 1; i <= 3; i++) {
    date.setDate(date.getDate() - 1);
    const plan = read(cacheKey(owner, localDate(date.getTime())));
    if (plan) plans.push(plan.plan);
  }
  return plans;
}
export function clearDailyCache() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch { /* Storage may be unavailable. */ }
}

async function requestQuests(body: object) {
  const response = await fetch('/api/quests', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(52_000),
  });
  if (!response.ok) throw new Error('Quest generation unavailable');
  return response.json() as Promise<unknown>;
}

function fetchPlan(owner: string, day: string): Promise<DailyQuests | null> {
  const key = cacheKey(owner, day);
  const existing = pending.get(key);
  if (existing) return existing;
  const request = (async () => {
    const data = await requestQuests({ mode: 'account', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    const parsed = dailySchema.safeParse(data);
    if (!parsed.success || parsed.data.day !== day) return null;
    if (currentAccount()?.id === owner) write(key, parsed.data);
    return parsed.data;
  })().catch(() => null).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

/** Accounts and guests request model plans, with a local fallback when unavailable. */
export function useDailyQuests(today: number | undefined) {
  const account = useAccount();
  const me = useMe();
  const places = usePlaces();
  const hasHome = !!places?.home;
  const food = foodLogs.use();
  const water = waterLogs.use();
  const workouts = workoutLogs.use();
  const owner = account === undefined ? undefined : account?.id ?? 'guest';
  const day = today === undefined ? undefined : localDate(today);
  const key = owner && day ? cacheKey(owner, day) : undefined;
  const [state, setState] = useState<{ key: string; plan: DailyQuests } | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const online = () => setRetry((n) => n + 1);
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, []);

  useEffect(() => {
    if (!key) return;
    const refresh = () => {
      const plan = read(key);
      if (plan) setState({ key, plan });
    };
    window.addEventListener(CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [key]);

  useEffect(() => {
    if (!key || !owner || !day || today === undefined || !me || !food || !water || !workouts || !places) return;
    let cancelled = false;
    const cached = read(key);
    if (cached) {
      setState({ key, plan: cached });
      return;
    }
    const local = guestPlan(me === 'failed' ? NOBODY : me, food, water, workouts, today, hasHome, recentPlans(owner, today));
    if (owner === 'guest') {
      const profile = me === 'failed' ? NOBODY : me;
      const context = guestContext(profile, food, water, workouts, Date.now(), hasHome, recentPlans(owner, today));
      let request = guestRequests.get(key);
      if (!request) {
        request = requestQuests({ mode: 'guest', context }).finally(() => guestRequests.delete(key));
        guestRequests.set(key, request);
      }
      request.then((data) => {
        const parsed = dailySchema.shape.plan.safeParse((data as { plan?: unknown })?.plan);
        return parsed.success ? { ...local, plan: parsed.data } : local;
      }).catch(() => local).then((plan) => {
        if (!cancelled) { write(key, plan); setState({ key, plan }); }
      });
    } else {
      // Use the account plan when available and a local plan when the request fails.
      fetchPlan(owner, day).then((plan) => { if (!cancelled) setState({ key, plan: plan ?? local }); });
    }
    return () => { cancelled = true; };
  }, [key, owner, day, today, me, food, water, workouts, hasHome, !!places, retry]);

  return state && state.key === key ? state.plan.plan : undefined;
}

/** Regenerate explicitly, retaining the slots already completed today. */
export function useRegenerateDailyQuests(today: number | undefined) {
  const account = useAccount();
  const me = useMe();
  const places = usePlaces();
  const food = foodLogs.use();
  const water = waterLogs.use();
  const workouts = workoutLogs.use();
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'failed'>('idle');

  async function regenerate(completed: string[]) {
    if (today === undefined || account === undefined || !me || !places || !food || !water || !workouts || status === 'working') return;
    const owner = account?.id ?? 'guest';
    const key = cacheKey(owner, localDate(today));
    const previous = read(key);
    if (owner === 'guest' && !previous) { setStatus('failed'); return; }
    setStatus('working');
    try {
      let plan: DailyQuests;
      if (owner === 'guest') {
        const profile = me === 'failed' ? NOBODY : me;
        const context = guestContext(profile, food, water, workouts, Date.now(), !!places.home,
          recentPlans(owner, today), previous!.plan);
        const data = await requestQuests({ mode: 'guest', context });
        const parsed = dailySchema.shape.plan.parse((data as { plan?: unknown })?.plan);
        plan = regenerateGuest({ ...previous!, plan: parsed }, previous!, completed);
      } else {
        const data = await requestQuests({ mode: 'account',
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, regenerate: true, completed });
        const parsed = dailySchema.safeParse(data);
        if (!parsed.success || parsed.data.day !== localDate(today)) throw new Error('Could not regenerate');
        plan = parsed.data;
        if (currentAccount()?.id !== owner) throw new Error('Account changed');
      }
      write(key, plan);
      window.dispatchEvent(new Event(CHANGED));
      setStatus('done');
    } catch {
      setStatus('failed');
    }
  }
  return { regenerate, status };
}
