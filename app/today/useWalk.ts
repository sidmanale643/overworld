import { useEffect, useEffectEvent, useState } from 'react';
import { apart, type LngLat } from '../map/geo';
import type { Stop } from '../map/nearby';

/** The two quests that somebody walks to. */
export type Goal = 'gym' | 'park';
export type Walk = { to: Goal; /** The share of the way that is done, from 0 to 1. */ walked: number };

/** The practice walk on the demo streets is made in this many steps. */
const STEPS = 8;
const SET_OFF_MS = 1800;
const STEP_MS = 600;
/** This close counts as there. GPS in a city is seldom better. */
const THERE = 40;

/**
 * A walk from home to the gym or the park. On the person's own streets it follows their phone, which stays in the
 * browser. Without a location, they say when they have arrived. The demo streets are walked by themselves.
 */
export function useWalk({ stops, home, demo, onArrive }: {
  stops: Record<Goal, Stop | null>; home?: LngLat; demo: boolean; onArrive: (to: Goal) => void;
}) {
  const [walk, setWalk] = useState<Walk | null>(null);
  const to = walk?.to;
  const under = !!walk && walk.walked < 1;
  const stop = to ? stops[to] : null;

  function arrived() {
    if (!to) return;
    setWalk({ to, walked: 1 });
    onArrive(to);
  }
  const arrive = useEffectEvent(arrived);

  const step = walk?.walked;
  useEffect(() => {
    if (!demo || !under || !to || step === undefined) return;
    const timer = setTimeout(() => {
      const next = step + 1 / STEPS;
      if (next > 0.999) arrive();
      else setWalk({ to, walked: next });
    }, step === 0 ? SET_OFF_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [demo, under, to, step]);

  const follow = useEffectEvent(({ coords }: GeolocationPosition) => {
    if (!stop || !home || !to) return;
    const left = apart([coords.longitude, coords.latitude], stop.at);
    if (left < THERE) arrive();
    else setWalk({ to, walked: Math.min(0.99, Math.max(0, 1 - left / apart(home, stop.at))) });
  });
  useEffect(() => {
    if (demo || !under || !('geolocation' in navigator)) return;
    // Not allowed or no signal: the "I’m there" button still works.
    const id = navigator.geolocation.watchPosition((at) => follow(at), () => {}, { enableHighAccuracy: true });
    return () => navigator.geolocation.clearWatch(id);
  }, [demo, under, to]);

  return { walk, start: (goal: Goal) => setWalk({ to: goal, walked: 0 }), arrive: arrived, stop: () => setWalk(null) };
}
