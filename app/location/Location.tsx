'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { saveHome } from '../map/places';
import { useWords } from '../words/Words';
import { CITIES, CITY_ZOOM, CLOSE_ZOOM, ROUGH, STREET_ZOOM, type Spot, type Target } from './data';
import { StreetMap } from './StreetMap';
import { useLocate, type Problem } from './useLocate';
import s from './Location.module.css';
import ui from './ui.module.css';

const PROBLEM = { blocked: 'location.blocked', 'not-found': 'location.notFound' } as const satisfies Record<Problem, string>;

const about = (metres: number) => (metres < 1000 ? `${Math.round(metres / 50) * 50}\u00a0m` : `${Math.round(metres / 1000)}\u00a0km`);

export function Location() {
  const { t, name } = useWords();
  const router = useRouter();
  const [placing, setPlacing] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  /** How exact the browser's answer was, in metres. Null when the target is a city. */
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  const { finding, problem, locate, cancel } = useLocate((at, metres) => {
    setPlacing(true);
    setAccuracy(metres);
    setSpot(null);
    setTarget({ at, zoom: CLOSE_ZOOM });
  });

  // The buttons that were pressed are gone, so the keyboard and screen reader start again at the new heading.
  useEffect(() => {
    if (placing) title.current?.focus({ preventScroll: true });
  }, [placing]);

  function choose() {
    cancel();
    setPlacing(true);
  }

  function goTo(city: string) {
    if (!CITIES[city]) return;
    cancel();
    setAccuracy(null);
    setTarget({ at: CITIES[city], zoom: CITY_ZOOM });
  }

  /** False once the map has been moved by hand, which makes the browser's accuracy beside the point. */
  const asFound = !!spot && !!target && spot.at.every((n, i) => Math.abs(n - target.at[i]) < 1e-5);
  const onStreet = !!spot && spot.zoom >= STREET_ZOOM;
  /** The browser has answered, and the map is on its way there. */
  const arriving = accuracy !== null && !spot;

  async function confirm() {
    if (!onStreet) return;
    const saved = await saveHome(spot.at);
    setFailed(!saved);
    if (saved) router.push('/today');
  }

  return (
    <div className={s.screen}>
      <header className={s.top}>
        <b className={s.name}>Overworld</b>
        <Link href="/today" className={`${ui.link} ${s.skip}`}>{t('do.skip')}</Link>
      </header>

      <main className={s.main}>
        <StreetMap target={target} placing={placing} onSpot={setSpot} />

        <div className={s.sheet}>
          {placing ? (
            <>
              <h1 ref={title} tabIndex={-1}>{t(arriving ? 'location.found' : onStreet ? 'location.isThis' : 'location.find')}</h1>
              <div className={s.where} role="status">
                {arriving ? <p>{t('location.taking')}</p> : onStreet ? (
                  <>
                    <b>{spot.name ?? t('location.spot')}</b>
                    <p>
                      {asFound && accuracy !== null && accuracy > ROUGH && `${t('location.rough', { distance: about(accuracy) })} `}
                      {t('location.drag')}
                    </p>
                  </>
                ) : (
                  <p>{t('location.zoom')}</p>
                )}
              </div>

              {!onStreet && !arriving && (
                <div className={s.city}>
                  <label htmlFor="city">{t('location.fromCity')}</label>
                  <select id="city" className={ui.field} defaultValue="" onChange={(e) => goTo(e.target.value)}>
                    <option value="" disabled>{t('location.city')}</option>
                    {Object.keys(CITIES).map((city) => <option key={city} value={city}>{name(city)}</option>)}
                  </select>
                </div>
              )}

              <div className={s.buttons}>
                <button type="button" className={`${ui.btn} ${ui.go}`} disabled={!onStreet} onClick={confirm}>{t('location.yes')}</button>
                <button type="button" className={ui.btn} disabled={finding} onClick={locate}>{t(finding ? 'location.finding' : 'location.use')}</button>
              </div>
            </>
          ) : (
            <>
              <h1>{t('location.where')}</h1>
              <p className={s.lead}>{t('location.lead')}</p>
              <div className={s.buttons}>
                <button type="button" className={`${ui.btn} ${ui.go}`} disabled={finding} onClick={locate}>{t(finding ? 'location.finding' : 'location.use')}</button>
                <button type="button" className={ui.btn} onClick={choose}>{t('location.choose')}</button>
              </div>
              {!problem && <p className={s.note}>{t('location.asks')}</p>}
            </>
          )}
          <p className={s.problem} role="alert">{problem ? t(PROBLEM[problem]) : failed && t('location.failed')}</p>
        </div>
      </main>
    </div>
  );
}
