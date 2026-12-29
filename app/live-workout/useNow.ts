import { useEffect, useState } from 'react';

const since = (start: number) => Math.max(0, Math.floor((Date.now() - start) / 1000));

/** Whole seconds since `start`. Reads the real clock, so a sleeping tab catches up when it wakes. */
export function useNow(start: number) {
  const [now, setNow] = useState(() => since(start));
  useEffect(() => {
    const id = setInterval(() => setNow(since(start)), 200);
    return () => clearInterval(id);
  }, [start]);
  return now;
}
