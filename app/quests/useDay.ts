import { useEffect, useState } from 'react';
import { dayOf } from '../history/store';

const read = () => {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return { today: dayOf(now.getTime()), minutesLeft: Math.ceil((midnight - now.getTime()) / 60000) };
};

/**
 * Quests last one day, from midnight to midnight on the person's own clock. Null until the page has loaded, because the
 * server doesn't know the person's time.
 */
export function useDay() {
  const [day, setDay] = useState<ReturnType<typeof read> | null>(null);
  useEffect(() => {
    const tick = () => setDay((was) => {
      const now = read();
      return was?.today === now.today && was.minutesLeft === now.minutesLeft ? was : now;
    });
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return day;
}
