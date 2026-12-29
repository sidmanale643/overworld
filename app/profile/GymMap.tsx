'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { colourIn, isPark, uncolour } from '../map/colourIn';
import { Credit } from '../map/Credit';
import type { LngLat } from '../map/geo';
import { SOURCE } from '../map/mapStyle';
import { gymAt } from '../map/nearby';
import { DEMO, saveGym, usePlaces, type Gym } from '../map/places';
import { TILT, TURN, useMap } from '../map/useMap';
import { useWords } from '../words/Words';
import s from './profile.module.css';
import ui from './ui.module.css';

const LOOK = { zoom: 16, pitch: TILT, bearing: TURN };

/** The gym on the real streets. To move the pin, the map is moved under it, as on the location page. */
export function GymMap() {
  const { t, name } = useWords();
  const places = usePlaces();
  const isDemo = !!places && !places.home && !places.gym;
  return (
    <section id="gym">
      <h2 className={s.hidden}>{name('Your gym')}</h2>
      {places
        ? <Pinned key={places.home?.join() ?? ''} isDemo={isDemo} gym={isDemo ? DEMO.gym : places.gym} home={places.home ?? DEMO.home} />
        : <div className={s.map} />}
      <p className={s.home}>
        <Link href="/location" className={ui.link}>{t(places?.home ? 'gym.changeHome' : 'gym.setHome')}</Link>
      </p>
    </section>
  );
}

function Pinned({ gym, home, isDemo }: { gym: Gym | null; home: LngLat; isDemo: boolean }) {
  const { t, name } = useWords();
  const holder = useRef<HTMLDivElement>(null);
  const clear = useRef<HTMLDivElement>(null);
  const moveButton = useRef<HTMLButtonElement>(null);
  const coloured = useRef(false);
  const [moving, setMoving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const at = gym?.at ?? home;

  function clean() {
    coloured.current = false;
    if (map) uncolour(map);
  }
  function colour() {
    if (!map || moving || !gym || coloured.current) return;
    coloured.current = true;
    const seen = (sourceLayer: string) => map.querySourceFeatures(SOURCE, { sourceLayer });
    colourIn(map, [{ at: gym.at, is: 'gym' }], { buildings: seen('building'), parks: seen('landcover').filter(isPark), water: seen('water'), streets: seen('transportation') });
  }
  const { map, failed, retry } = useMap(holder, clear, { center: at, ...LOOK, scrollZoom: false }, { moveStart: clean, idle: colour });

  useEffect(() => {
    if (!map) return;
    if (moving) map.getCanvas().focus({ preventScroll: true });
    // Also after a cancel, which leaves the map where it was dragged to.
    else map.easeTo({ center: at, ...LOOK, duration: 400 });
  }, [map, moving, at[0], at[1]]);

  function stop(said: string) {
    setMoving(false);
    setSaving(false);
    setMessage(said);
    // The button is back after the next render.
    requestAnimationFrame(() => moveButton.current?.focus({ preventScroll: true }));
  }

  async function save() {
    if (!map) return;
    const to = map.getCenter().toArray() as LngLat;
    setSaving(true);
    const found = await gymAt(to, AbortSignal.timeout(4000)).catch(() => null);
    saveGym({ at: to, name: found ?? 'Your gym' });
    stop(t('gym.saved'));
  }

  return (
    <>
      <div className={s.map} onKeyDown={(e) => { if (e.key === 'Escape' && moving) stop(''); }}>
        <div className={s.streets} role="group" aria-label={t('map.gym')} inert={!moving || saving}>
          <div ref={holder} className={s.canvas} data-ready={map ? '' : undefined} />
          <div ref={clear} className={s.clear} />
        </div>
        {(gym || moving) && (
          <svg className={moving ? `${s.pin} ${s.pinMoving}` : s.pin} viewBox="0 0 72 108" width="72" height="108" aria-hidden="true">
            <path className={s.pinShape} d="M36 106C36 106 0 62 0 36A36 36 0 1 1 72 36C72 62 36 106 36 106Z" />
            <path className={s.pinIcon} transform="translate(18 18) scale(1.5)" d="M7 7v10M3.500 9.500v5M17 7v10M20.500 9.500v5M7 12h10" />
          </svg>
        )}
        {moving && (
          <div className={s.zoom}>
            <button type="button" className={`${ui.btn} ${ui.small}`} aria-label={t('map.zoomIn')} onClick={() => map?.zoomIn()}>+</button>
            <button type="button" className={`${ui.btn} ${ui.small}`} aria-label={t('map.zoomOut')} onClick={() => map?.zoomOut()}>−</button>
          </div>
        )}
        <Credit className={s.credit} />
        {failed && (
          <div className={s.failed} role="alert">
            <p>{t('map.failed')}</p>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={retry}>{t('do.tryAgain')}</button>
          </div>
        )}
      </div>

      <div className={s.gym}>
        <div>
          <b>{name(gym?.name ?? 'Your gym')}</b>
          {(moving || isDemo || !gym) && (
            <p className={ui.soft}>
              {t(moving ? 'gym.drag' : isDemo ? 'gym.demo' : 'gym.none')}
            </p>
          )}
        </div>
        <div className={s.gymButtons}>
          {moving ? (
            <>
              <button type="button" className={`${ui.btn} ${ui.small}`} disabled={saving} onClick={() => stop('')}>{t('do.cancel')}</button>
              <button type="button" className={`${ui.btn} ${ui.small} ${ui.go}`} disabled={saving} onClick={save}>{t(saving ? 'do.saving' : 'do.save')}</button>
            </>
          ) : (
            <button ref={moveButton} type="button" className={`${ui.btn} ${ui.small}`} disabled={!map} onClick={() => { setMessage(''); setMoving(true); }}>
              {t(gym ? 'gym.move' : 'gym.place')}
            </button>
          )}
        </div>
      </div>
      <span className={s.hidden} role="status">{message}</span>
    </>
  );
}
