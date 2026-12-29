'use client';

import Link from 'next/link';
import { useState } from 'react';
import { foodLogs, questLogId, questLogs, waterLogs, workoutLogs, type QuestId } from '../history/store';
import { useUnderWay } from '../live-workout/underWay';
import { useNearby } from '../map/nearby';
import { DEMO, usePlaces } from '../map/places';
import { glassesOn, GLASSES, kcalOf, levelOf, mealOn, proteinOf, QUESTS, QUEST_NAMES, XP, XP_A_DAY } from '../quests/rules';
import { useDay } from '../quests/useDay';
import { useDailyQuests, useRegenerateDailyQuests } from '../quests/useDailyQuests';
import { titleOf } from '../workout/data';
import { nextWorkout } from '../workout/past';
import { useWords } from '../words/Words';
import { MapView } from './MapView';
import { Quests } from './Quests';
import { Week } from './Week';
import { Icon } from './Icon';
import { useFolded } from './useFolded';
import { useWalk } from './useWalk';
import map from './MapView.module.css';
import s from './Today.module.css';
import ui from './ui.module.css';

export function Today() {
  const { t } = useWords();
  const day = useDay();
  const today = day?.today ?? 0;
  const plan = useDailyQuests(day?.today);
  const { regenerate, status } = useRegenerateDailyQuests(day?.today);
  const quests = questLogs.use();
  const food = foodLogs.use() ?? [];
  const water = waterLogs.use() ?? [];
  const workouts = workoutLogs.use() ?? [];
  const open = useUnderWay();
  const [showPark, setShowPark] = useState(0);
  const [folded, fold] = useFolded();

  const places = usePlaces();
  const [attempt, setAttempt] = useState(0);
  const isDemo = places?.home === null;
  const home = isDemo ? DEMO.home : places?.home ?? undefined;
  const nearby = useNearby(home, isDemo ? DEMO.gym : places?.gym ?? null, attempt);
  const { gym = null, park = null } = nearby && nearby !== 'failed' ? nearby : {};

  const { walk, ...go } = useWalk({
    stops: { gym, park }, home, demo: isDemo,
    // The workout is what finishes the training quest, so getting to the gym does not.
    onArrive(to) {
      const at = Date.now();
      if (to === 'park') questLogs.save({ id: questLogId(at, 'park'), at, quest: 'park', name: QUEST_NAMES.park, xp: XP.park, ...(isDemo && { demo: true }) });
    },
  });

  function timeLeft(minutes: number) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return [h && t('time.hours', { h }), m && t('time.minutes', { m })].filter(Boolean).join(' ');
  }

  function toTheMap() {
    // On phones the map may have scrolled away.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  }

  const kept = new Map((quests ?? []).map((q) => [q.id, q]));
  const logOf = (quest: QuestId) => kept.get(questLogId(today, quest));
  const done = Object.fromEntries(QUESTS.map((q) => [q, !!logOf(q)])) as Record<QuestId, boolean>;
  const earned = QUESTS.reduce((sum, q) => sum + (logOf(q)?.xp ?? 0), 0);
  const allDone = QUESTS.every((q) => done[q]);
  const { level, xp } = levelOf(quests ?? []);
  const levelledUp = xp < earned && level > 1;

  const glasses = glassesOn(water, today);
  const meal = mealOn(food, today, plan?.food.meal ?? 'dinner');

  return (
    <main className={s.main}>
      {home
        ? (
          <MapView
            key={home.join()} home={home} nearby={nearby} walk={walk} trained={done.train} visited={done.park}
            showPark={showPark} full={folded} onRetry={() => setAttempt(attempt + 1)}
          />
        ) : <div className={map.holder} />}
      <div className={folded ? `${s.sheet} ${s.folded}` : s.sheet} style={day && quests && plan ? undefined : { visibility: 'hidden' }}>
        <header className={s.header} aria-live="polite">
          <h1>
            <button type="button" className={s.fold} aria-expanded={!folded} aria-controls="quests" title={t(folded ? 'today.show' : 'today.hide')} onClick={() => fold(!folded)}>
              {t(allDone ? 'today.allDone' : 'today.quests')}
              <span className={s.arrow}><Icon d="M6 9.500l6 6l6-6" size={28} /></span>
            </button>
          </h1>
          <p>
            <span>{allDone ? `${t('today.earned', { xp: earned })}${levelledUp ? ` ${t('today.levelUp', { level })}` : ''}` : t('nav.xp', { xp: earned, all: XP_A_DAY })}</span>
            {!allDone && day && <span aria-live="off">{t('today.endsIn', { time: timeLeft(day.minutesLeft) })}</span>}
          </p>
        </header>
        <div id="quests" className={s.body} hidden={folded}>
          {isDemo && (
            <p className={s.demo}>{t('today.demo')} <Link href="/location" className={ui.link}>{t('today.setLocation')}</Link></p>
          )}
          {plan && <Quests
            plan={plan}
            done={done} workout={logOf('train')?.name ?? open?.workout.title ?? titleOf(nextWorkout(workouts))} isOpen={!!open}
            glasses={glasses} foodKcal={meal.length ? kcalOf(meal) : null} foodProtein={proteinOf(meal)} nearby={nearby} walk={walk}
            onWalk={(to) => { setShowPark(0); go.start(to); toTheMap(); }} onArrive={go.arrive} onStop={go.stop}
            onPark={() => { setShowPark((n) => n + 1); toTheMap(); }}
            onDrink={() => waterLogs.save({ id: today, at: Date.now(), glasses: Math.min(GLASSES, glasses + 1) })}
            onComplete={(quest, name) => {
              const at = Date.now();
              questLogs.save({ id: questLogId(at, quest), at, quest, name, xp: XP[quest] });
            }}
          />}
          <div className={s.regenerate}>
            <button type="button" className={`${ui.btn} ${ui.small}`} disabled={!plan || status === 'working'}
              onClick={() => void regenerate(QUESTS.filter((q) => done[q]))}>
              {t(status === 'working' ? 'today.regenerating' : 'today.regenerate')}
            </button>
            <span role="status">{status === 'done' ? t('today.regenerated') : status === 'failed' ? t('today.regenerateFailed') : ''}</span>
          </div>
          {!!quests?.length && <a href="#past" className={`${ui.link} ${s.past}`}>{t('past.quests')}</a>}
          <Week today={today} quests={quests ?? []} />
        </div>
      </div>
    </main>
  );
}
