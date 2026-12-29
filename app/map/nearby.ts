import { useEffect, useState } from 'react';
import { isPark, type Shapes } from './colourIn';
import { apart, nameOf, type LngLat, type Shape } from './geo';
import type { Gym } from './places';
import { routes } from './walk';
import { loadArea } from './tiles';

/** Somewhere to walk to, and the way there from home. */
export type Stop = { at: LngLat; name: string; path: LngLat[]; metres: number };
export type Nearby = { gym: Stop | null; park: Stop | null; shapes: Shapes };

/** How far to look for a gym and a park, in metres. */
const LOOK = 1000;
/** Past this the streets in between are not loaded, and the distance is a straight line. */
const FAR = 2500;
/** OpenStreetMap files gyms together with yoga studios, climbing walls and clubs, so the name decides. */
const GYM = /\bgyms?\b|\bfit(ness)?\b|crossfit|body|muscle|iron|strength/i;

function closest(places: Shape[], home: LngLat, count: number, pick: (p: Record<string, any>) => boolean) {
  return places
    .filter((p) => p.geometry.type === 'Point' && nameOf(p.properties) && pick(p.properties))
    .map((p) => ({ at: p.geometry.coordinates as LngLat, name: nameOf(p.properties)! }))
    .filter((p) => apart(home, p.at) < LOOK)
    .sort((a, b) => apart(home, a.at) - apart(home, b.at))
    // Neighbouring tiles repeat what is on their edges.
    .filter((p, i, all) => all.findIndex((q) => q.name === p.name && apart(p.at, q.at) < 5) === i)
    .slice(0, count);
}

const isGym = (p: Record<string, any>) => p.class === 'sports_centre' && GYM.test(nameOf(p)!);

export async function findNearby(home: LngLat, gym: Gym | null, signal: AbortSignal): Promise<Nearby> {
  const reach = gym ? apart(home, gym.at) : 0;
  const radius = reach < FAR ? Math.max(LOOK, reach) * 1.25 : LOOK * 1.25;
  const { building, landcover, poi, transportation, water } = await loadArea(home, radius, signal);
  const gyms = gym ? [gym] : closest(poi, home, 4, isGym);
  const parks = closest(poi, home, 4, (p) => p.class === 'park');
  const all = [...gyms, ...parks];
  const ways = routes(transportation, home, all.map((p) => p.at), radius);
  const stops = all.map((p, i): Stop => ({ ...p, ...(ways[i] ?? { path: [home, p.at], metres: apart(home, p.at) }) }));
  const nearest = (some: Stop[]) => some.reduce<Stop | null>((best, p) => (best && best.metres <= p.metres ? best : p), null);
  return { gym: nearest(stops.slice(0, gyms.length)), park: nearest(stops.slice(gyms.length)), shapes: { buildings: building, parks: landcover.filter(isPark), water, streets: transportation } };
}

/** The gym under a pin, by name, if the map knows it. */
export async function gymAt(at: LngLat, signal: AbortSignal): Promise<string | null> {
  const { poi } = await loadArea(at, 60, signal);
  const [found] = closest(poi, at, 1, (p) => p.class === 'sports_centre');
  return found && apart(at, found.at) < 40 ? found.name : null;
}

/** What is around home. `undefined` while it loads. */
export function useNearby(home: LngLat | undefined, gym: Gym | null, attempt: number): Nearby | 'failed' | undefined {
  const [nearby, setNearby] = useState<Nearby | 'failed'>();
  const key = home && JSON.stringify([home, gym]);
  useEffect(() => {
    if (!home) return;
    const stop = new AbortController();
    setNearby(undefined);
    findNearby(home, gym, stop.signal).then(setNearby, (error) => {
      if (stop.signal.aborted) return;
      console.warn('The places nearby did not load', error);
      setNearby('failed');
    });
    return () => stop.abort();
    // `key` stands for the two places, which can be new objects with the same place in them.
  }, [key, attempt]);
  return nearby;
}
