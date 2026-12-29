import { useCallback, useEffect, useRef, useState } from 'react';
import type { LngLat } from '../map/geo';

export type Problem = 'blocked' | 'not-found';

/** Asks the browser where the person is. Nothing is asked until `locate` is called. */
export function useLocate(onFound: (at: LngLat, accuracy: number) => void) {
  const [finding, setFinding] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  // The browser cannot take a request back, so an answer to an old one is ignored.
  const current = useRef(0);

  const cancel = useCallback(() => {
    current.current++;
    setFinding(false);
    setProblem(null);
  }, []);

  useEffect(() => () => { current.current++; }, []);

  function locate() {
    const id = ++current.current;
    const fail = (why: Problem) => {
      if (id !== current.current) return;
      setFinding(false);
      setProblem(why);
    };
    setProblem(null);
    if (!navigator.geolocation) return fail('not-found');
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== current.current) return;
        setFinding(false);
        onFound([coords.longitude, coords.latitude], coords.accuracy);
      },
      (error) => fail(error.code === error.PERMISSION_DENIED ? 'blocked' : 'not-found'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  return { finding, problem, locate, cancel };
}
