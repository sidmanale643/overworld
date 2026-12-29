'use client';

import type { GeoJSONSource } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { colourIn, type Spot } from '../map/colourIn';
import { Credit } from '../map/Credit';
import { viewOf, type Thing } from '../map/frame';
import type { LngLat } from '../map/geo';
import type { Nearby, Stop } from '../map/nearby';
import { OnMap } from '../map/OnMap';
import { TILT, TURN, useMap } from '../map/useMap';
import { pointAt, spaces } from '../map/walk';
import { useWords } from '../words/Words';
import { Person } from './Person';
import { Sign } from './Sign';
import { useSigns } from './useSigns';
import type { Goal, Walk } from './useWalk';
import { COLOUR, ICON } from './data';
import s from './MapView.module.css';
import ui from './ui.module.css';

const PHONE = 768;

/** Where the figure ends up: on the way there, far enough to the side or behind that it does not cover the sign. */
function beside({ path, metres, at }: Stop): LngLat {
  const turn = (TURN * Math.PI) / 180;
  const wide = 111320 * Math.cos((at[1] * Math.PI) / 180);
  for (let back = 5; back < Math.min(metres, 140); back += 5) {
    const spot = pointAt(path, 1 - back / metres);
    const east = (spot[0] - at[0]) * wide;
    const north = (spot[1] - at[1]) * 111320;
    const across = east * Math.cos(turn) - north * Math.sin(turn);
    const up = east * Math.sin(turn) + north * Math.cos(turn);
    if (Math.abs(across) > 45 || Math.abs(up) > 110) return spot;
  }
  return pointAt(path, Math.max(0, 1 - 45 / metres));
}

/** Moves a number to its new value in a steady pace, so that the figure walks instead of jumping. */
function useSteady(value: number, ms: number) {
  const [shown, setShown] = useState(value);
  const now = useRef(value);
  useEffect(() => {
    const from = now.current;
    const start = performance.now();
    const still = value < from || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = requestAnimationFrame(function step(time) {
      const share = still ? 1 : Math.min(1, Math.max(0, (time - start) / ms));
      now.current = from + (value - from) * share;
      setShown(now.current);
      if (share < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}

/**
 * The real streets around home, from OpenStreetMap, with the walk that is under way. `trained` and `visited` colour in
 * the gym and the park. Raising `showPark` moves the map to the park. `full`: the quests do not cover its left side.
 */
export function MapView({ home, nearby, walk, trained, visited, showPark, full, onRetry }: {
  home: LngLat; nearby: Nearby | 'failed' | undefined; walk: Walk | null; trained: boolean; visited: boolean; showPark: number; full: boolean; onRetry: () => void;
}) {
  const { t, name, distance } = useWords();
  const holder = useRef<HTMLDivElement>(null);
  const clear = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const gymSign = useRef<HTMLDivElement>(null);
  const parkSign = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(false);
  const framed = useRef(false);
  const { map, failed, retry } = useMap(holder, clear, { center: home, zoom: 16, pitch: TILT, bearing: TURN, scrollZoom: false }, {});

  const { gym, park, shapes } = nearby && nearby !== 'failed' ? nearby : { gym: null, park: null, shapes: null };
  const to = walk?.to;
  const goal = to === 'gym' ? gym : to === 'park' ? park : null;
  const walked = walk?.walked ?? 0;
  const steady = useSteady(walked, 600);
  const you = !goal ? home : steady === 1 ? beside(goal) : pointAt(goal.path, steady);

  useEffect(() => {
    const query = window.matchMedia(`(max-width: ${PHONE - 1}px)`);
    const look = () => setPhone(query.matches);
    look();
    query.addEventListener('change', look);
    return () => query.removeEventListener('change', look);
  }, []);

  const signs = [{ sign: gymSign, at: gym?.at }, { sign: parkSign, at: park?.at }];
  useSigns(map, clear, zoom, phone ? 0.8 : 1, you, showPark || to === 'park' ? signs.reverse() : signs);

  useEffect(() => {
    if (!map || !shapes) return;
    // What is done is coloured in, so the gym and the park get their colours once their quest is.
    const spots: Spot[] = [{ at: home, is: 'home' }];
    if (gym && trained) spots.push({ at: gym.at, is: 'gym' });
    if (park && visited) spots.push({ at: park.at, is: 'park' });
    colourIn(map, spots, shapes);
  }, [map, shapes, trained, visited]);

  // The way to the gym shows until another one is walked.
  const way = goal ?? gym;
  useEffect(() => {
    if (!map || !way) return;
    map.getSource<GeoJSONSource>('spaces')?.setData(spaces(way.path, way.metres, goal ? walked : trained ? 1 : 0));
  }, [map, way, goal, walked, trained]);

  // A new walk, a tap on the park or folding the quests frames the map afresh. In between it stays where the person moved it.
  useEffect(() => {
    if (!map || !clear.current || !nearby) return;
    const m = holder.current!.clientWidth < PHONE ? 0.8 : 1;
    const figure: Thing = { at: you, left: 45 * m, top: 104 * m, right: 45 * m, bottom: 21 * m };
    const sign = (stop: Stop | null): Thing[] => (stop ? [{ at: stop.at, left: 34 * m, top: 100 * m, right: 34 * m, bottom: 5 * m }] : []);
    const stops = goal ? sign(goal) : showPark ? sign(park) : [...sign(gym), ...sign(park)];
    // Clear of the zoom buttons at the right, the credit at the bottom, and the quests' fade when they are beside the map.
    const wide = window.matchMedia('(min-width: 1024px)').matches;
    const pad = { left: wide && !full ? 130 : 12, top: 12, right: holder.current!.clientWidth - zoom.current!.offsetLeft + 8, bottom: wide ? 76 : 36 };
    const view = () => viewOf(map, clear.current!, [figure, ...stops], pad);
    if (!framed.current) {
      map.jumpTo(view());
      framed.current = true;
      return;
    }
    // Folding changes the size of the map, which would stop a flight that has already started.
    const timer = setTimeout(() => map.flyTo({ ...view(), maxDuration: 1800 }), 60);
    return () => clearTimeout(timer);
  }, [map, nearby, to, showPark, full]);

  const note = (stop: Stop, kind: Goal, done: boolean) => (
    done || (to === kind && walked === 1) ? undefined : to === kind ? t('map.toGo', { distance: distance(stop.metres * (1 - walked)) }) : t('map.away', { distance: distance(stop.metres) })
  );

  return (
    <div className={full ? `${s.holder} ${s.full}` : s.holder}>
      <div className={s.map} role="group" aria-label={t('map.yours')}>
        <div ref={holder} className={s.canvas} data-ready={map ? '' : undefined} />
        {map && (
          <>
            {park && (
              <OnMap map={map} at={park.at}>
                <Sign
                  ref={parkSign} name={park.name} note={note(park, 'park', visited)}
                  icon={visited ? ICON.done : ICON.park} fill={visited ? COLOUR.park : '#fff'}
                />
              </OnMap>
            )}
            {gym && (
              <OnMap map={map} at={gym.at}>
                <Sign
                  ref={gymSign} name={name(gym.name)}
                  note={note(gym, 'gym', trained)}
                  icon={trained ? ICON.done : ICON.train} fill={trained ? COLOUR.train : '#fff'}
                />
              </OnMap>
            )}
            <OnMap map={map} at={you} front><div className={s.you}><Person /></div></OnMap>
          </>
        )}
        <div className={s.fadeLeft} aria-hidden="true" />
        <div className={s.fadeTop} aria-hidden="true" />
        <div ref={zoom} className={s.zoom}>
          <button type="button" className={`${ui.btn} ${ui.small} ${ui.icon}`} aria-label={t('map.zoomIn')} onClick={() => map?.zoomIn()}>+</button>
          <button type="button" className={`${ui.btn} ${ui.small} ${ui.icon}`} aria-label={t('map.zoomOut')} onClick={() => map?.zoomOut()}>−</button>
        </div>
        <Credit className={s.credit} />
        <div ref={clear} className={s.clear} aria-hidden="true" />
        {(failed || nearby === 'failed') && (
          <div className={s.failed} role="alert">
            <p>{t('map.failedCheck')}</p>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => { if (failed) retry(); onRetry(); }}>{t('do.tryAgain')}</button>
          </div>
        )}
      </div>
    </div>
  );
}
