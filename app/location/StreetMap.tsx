'use client';

import { useEffect, useRef, useState } from 'react';
import { colourIn, isPark, uncolour } from '../map/colourIn';
import { Credit } from '../map/Credit';
import type { LngLat } from '../map/geo';
import { SOURCE } from '../map/mapStyle';
import { spotName } from '../map/spotName';
import { TILT, TURN, useMap } from '../map/useMap';
import { useWords } from '../words/Words';
import { START, STREET_ZOOM, type Spot, type Target } from './data';
import { Person } from './Person';
import s from './StreetMap.module.css';
import ui from './ui.module.css';

type Props = {
  target: Target | null;
  /** Shows the figure in the middle, and lets the map be moved under it. */
  placing: boolean;
  onSpot: (spot: Spot) => void;
};

export function StreetMap({ target, placing, onSpot }: Props) {
  const { t } = useWords();
  const holder = useRef<HTMLDivElement>(null);
  const clear = useRef<HTMLDivElement>(null);
  const coloured = useRef('');
  const [moving, setMoving] = useState(false);
  const [zoom, setZoom] = useState(START.zoom);

  const { map, failed, retry } = useMap(holder, clear, { center: START.at, zoom: START.zoom }, {
    moveStart() {
      setMoving(true);
      coloured.current = '';
      if (map) uncolour(map);
    },
    moveEnd() {
      if (!map) return;
      setMoving(false);
      setZoom(map.getZoom());
      if (placing) onSpot({ at: map.getCenter().toArray() as LngLat, zoom: map.getZoom(), name: null });
    },
    // Every street around the spot has loaded, so it can be named and coloured in.
    idle() {
      if (!map || !placing || map.getZoom() < STREET_ZOOM) return;
      const at = map.getCenter().toArray() as LngLat;
      // Colouring in makes the map idle again, so each spot is done once.
      if (coloured.current === at.join()) return;
      coloured.current = at.join();
      onSpot({ at, zoom: map.getZoom(), name: spotName(map, at) });
      const seen = (sourceLayer: string) => map.querySourceFeatures(SOURCE, { sourceLayer });
      colourIn(map, [{ at, is: 'home' }], { buildings: seen('building'), parks: seen('landcover').filter(isPark), water: seen('water'), streets: seen('transportation') });
    },
  });

  useEffect(() => {
    if (!map || !target) return;
    const close = target.zoom >= STREET_ZOOM;
    map.flyTo({ center: target.at, zoom: target.zoom, pitch: close ? TILT : 0, bearing: close ? TURN : 0, maxDuration: 3500 });
  }, [map, target]);

  // Zooming in by hand tilts the streets the same way as finding the spot does.
  const tilted = zoom >= STREET_ZOOM;
  useEffect(() => {
    if (!map || !placing || moving) return;
    if (tilted !== map.getPitch() > 1) map.easeTo({ pitch: tilted ? TILT : 0, bearing: tilted ? TURN : 0, duration: 500 });
  }, [map, placing, moving, tilted]);

  return (
    <div className={s.holder}>
      <div className={s.map} role="group" aria-label={t('map.title')} inert={!placing} data-placing={placing || undefined}>
        <div ref={holder} className={s.canvas} data-ready={map ? '' : undefined} />
        <div className={s.fadeLeft} aria-hidden="true" />
        <div className={s.fadeTop} aria-hidden="true" />
        <div ref={clear} className={s.clear}>
          {placing && <div className={s.person} data-moving={moving || undefined}><Person /></div>}
        </div>
        {placing && (
          <div className={s.zoom}>
            <button type="button" className={`${ui.btn} ${ui.small} ${ui.icon}`} aria-label={t('map.zoomIn')} onClick={() => map?.zoomIn()}>+</button>
            <button type="button" className={`${ui.btn} ${ui.small} ${ui.icon}`} aria-label={t('map.zoomOut')} onClick={() => map?.zoomOut()}>−</button>
          </div>
        )}
      </div>
      <Credit className={s.credit} />
      {failed && (
        <div className={s.failed} role="alert">
          <p>{t('map.failedCheck')}</p>
          <button type="button" className={`${ui.btn} ${ui.small}`} onClick={retry}>{t('do.tryAgain')}</button>
        </div>
      )}
    </div>
  );
}
