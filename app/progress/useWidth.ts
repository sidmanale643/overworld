import { useEffect, useLayoutEffect, useState } from 'react';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* Charts are drawn at the size they are shown, so text and lines keep their size on a narrow screen. */
export function useWidth<T extends HTMLElement>(first: number) {
  const [el, setEl] = useState<T | null>(null);
  const [width, setWidth] = useState(first);
  useBrowserLayoutEffect(() => {
    if (!el) return;
    const measure = () => setWidth(Math.max(240, Math.round(el.clientWidth)));
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, [el]);
  return [setEl, width] as const;
}
