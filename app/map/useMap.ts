import 'maplibre-gl/dist/maplibre-gl.css';
import type { Map as StreetMap, MapOptions } from 'maplibre-gl';
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';
import { useWords } from '../words/Words';
import { addHouses } from './colourIn';
import { mapStyle } from './mapStyle';

export { TILT, TURN } from './look';

type On = { moveStart?: () => void; moveEnd?: () => void; idle?: () => void };

/**
 * Puts the street map in `holder`. Its middle is the middle of `clear`, the part of it that nothing covers.
 * `map` is null until the map has loaded.
 */
export function useMap(holder: RefObject<HTMLElement | null>, clear: RefObject<HTMLElement | null>, options: Partial<MapOptions>, on: On) {
  const { t } = useWords();
  const [map, setMap] = useState<StreetMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const start = useRef(options);
  const moveStart = useEffectEvent(() => on.moveStart?.());
  const moveEnd = useEffectEvent(() => on.moveEnd?.());
  const idle = useEffectEvent(() => on.idle?.());

  useEffect(() => {
    const el = holder.current;
    const area = clear.current;
    if (!el || !area) return;
    let gone = false;
    let made: StreetMap | undefined;
    let watch: ResizeObserver | undefined;

    (async () => {
      const { Map, setWorkerUrl } = await import('maplibre-gl');
      if (gone) return;
      setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
      const m = new Map({
        container: el, style: mapStyle(getComputedStyle(el).fontFamily), minZoom: 3, maxZoom: 18.5, maxPitch: 60,
        attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false,
        // Smooth outlines on the houses.
        canvasContextAttributes: { antialias: true },
        ...start.current,
      });
      made = m;
      m.touchZoomRotate.disableRotation();
      m.keyboard.disableRotation();

      // Setting the padding stops the map, so it is set only when it changes. The words can change height during a flight.
      let last = '';
      const frame = () => {
        const padding = {
          left: area.offsetLeft, top: area.offsetTop,
          right: el.clientWidth - area.offsetLeft - area.offsetWidth, bottom: el.clientHeight - area.offsetTop - area.offsetHeight,
        };
        const now = JSON.stringify(padding);
        if (now !== last) m.setPadding(padding);
        last = now;
      };
      frame();
      watch = new ResizeObserver(() => { m.resize(); frame(); });
      watch.observe(el);
      watch.observe(area);

      m.on('style.load', () => addHouses(m));
      m.on('load', () => setMap(m));
      m.on('error', () => { if (!m.isStyleLoaded()) setFailed(true); });
      m.on('movestart', () => moveStart());
      m.on('moveend', () => moveEnd());
      m.on('idle', () => { setFailed(false); idle(); });
    })().catch(() => { if (!gone) setFailed(true); });

    return () => {
      gone = true;
      watch?.disconnect();
      made?.remove();
      setMap(null);
    };
  }, [holder, clear, attempt]);

  const keys = t('map.keys');
  useEffect(() => { map?.getCanvas().setAttribute('aria-label', keys); }, [map, keys]);

  return { map, failed, retry: () => { setFailed(false); setAttempt((n) => n + 1); } };
}
