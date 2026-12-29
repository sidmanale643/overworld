import Link from 'next/link';
import type { ReactNode } from 'react';
import type { QuestId } from '../history/store';
import type { Nearby } from '../map/nearby';
import { CHALLENGE_NAMES, DINNER_KCAL, GLASS_LITRES, QUEST_NAMES, XP } from '../quests/rules';
import type { DailyPlan } from '../quests/daily';
import { useWords } from '../words/Words';
import { Icon } from './Icon';
import { COLOUR, ICON } from './data';
import type { Goal, Walk } from './useWalk';
import s from './Quests.module.css';
import ui from './ui.module.css';

/** `fill` is how much of the tile is coloured, from 0 to 1. A link or button passed as `name` covers the whole row. */
function Row({ quest, name, note, fill, children }: { quest: QuestId; name: ReactNode; note: string; fill: number; children: ReactNode }) {
  return (
    <div className={s.row}>
      <div className={s.tile}>
        <i style={{ height: `${fill * 100}%`, background: COLOUR[quest] }} />
        <Icon d={ICON[quest]} size={30} />
      </div>
      <div className={s.what}>
        <h2>{name}</h2>
        <p>{note}</p>
      </div>
      {children}
    </div>
  );
}

/**
 * The gym and the park can be walked to. A workout, a glass or a logged dinner finishes the other three, here or on
 * their own pages. `dinner` is null until it is logged.
 */
export function Quests({ plan, done, workout, isOpen, glasses, foodKcal, foodProtein, nearby, walk, onWalk, onArrive, onStop, onDrink, onPark, onComplete }: {
  plan: DailyPlan;
  done: Record<QuestId, boolean>;
  /** Today's workout. `isOpen`: it was started and not finished. */
  workout: string; isOpen: boolean; glasses: number; foodKcal: number | null; foodProtein: number;
  nearby: Nearby | 'failed' | undefined; walk: Walk | null;
  onWalk: (to: Goal) => void; onArrive: () => void; onStop: () => void; onDrink: () => void; onPark: () => void;
  onComplete: (quest: 'train' | 'park', name: string) => void;
}) {
  const { t, name, number, distance } = useWords();
  const found = nearby && nearby !== 'failed' ? nearby : null;
  const walking = (to: Goal) => walk?.to === to && walk.walked < 1;
  const there = (to: Goal) => walk?.to === to && walk.walked === 1;

  /** Where it is, or why it can't be said. */
  function where(to: Goal) {
    const stop = found?.[to];
    if (!stop) return nearby === 'failed' ? t('map.failed') : nearby ? t(to === 'gym' ? 'quest.noGym' : 'quest.noPark') : t('quest.looking');
    if (there(to)) return stop.name === 'Your gym' ? t('quest.atYourGym') : t('quest.at', { place: name(stop.name) });
    return walking(to)
      ? t('map.toGo', { distance: distance(stop.metres * (1 - walk!.walked)) })
      : t('quest.placeAway', { place: name(stop.name), distance: distance(stop.metres) });
  }
  const xp = (quest: QuestId) => <b className={s.xp}>{done[quest] && '+'}{XP[quest]} XP</b>;
  const start = <Link href="/live-workout" className={there('gym') || isOpen ? `${ui.btn} ${ui.go}` : ui.btn}>{t(isOpen ? 'do.continue' : 'quest.start')}</Link>;
  const preferences = [plan.train.time, plan.train.place, plan.train.company].filter((v): v is string => !!v).map(name).join(' · ');
  const movement = plan.train.activity ?? 'Walking';
  const focus = plan.train.focus ? t(`quest.focus.${plan.train.focus}`) : '';
  const trainTitle = plan.train.kind === 'rest' ? t('quest.rest') : t('quest.move', { activity: name(movement), minutes: plan.train.minutes });
  const meal = plan.food.meal;
  const mealName = t(`meal.${meal}`);
  const waterTitle = t('quest.waterTarget', { litres: plan.water.glasses * GLASS_LITRES });
  const foodTitle = plan.food.kind === 'dinner' ? t('quest.dinnerTarget', { kcal: plan.food.kcal }) :
    plan.food.kind === 'protein' ? t('quest.proteinTarget', { grams: plan.food.grams, meal: mealName }) : t('quest.mealTarget', { meal: mealName });
  const challenge = plan.park.kind;
  const complete = (quest: 'train' | 'park', title: string) => (
    <button type="button" className={`${ui.btn} ${ui.go}`} onClick={() => onComplete(quest, title)}>{t('quest.markDone')}</button>
  );

  return (
    <ul className={s.quests}>
      {plan.train.kind !== 'workout' ? (
        <li className={done.train ? s.quest : `${s.quest} ${s.main}`}>
          <Row quest="train" name={trainTitle} fill={done.train ? 1 : 0}
            note={done.train ? t('do.done') : [focus, preferences].filter(Boolean).join(' · ') || t('quest.manual')}>
            {done.train ? xp('train') : complete('train', plan.train.kind === 'rest' ? 'Rest' : movement)}
          </Row>
        </li>
      ) : <li className={done.train ? s.quest : `${s.quest} ${s.main}`}>
        <Row quest="train" name={<Link href="/workout" className={s.whole}>{name(workout)}</Link>} fill={done.train ? 1 : 0} note={done.train ? t('do.done') : [focus, where('gym'), preferences].filter(Boolean).join(' · ')}>
          {xp('train')}
        </Row>
        {!done.train && (
          <div className={s.actions}>
            {walking('gym') ? (
              <>
                <button type="button" className={`${ui.btn} ${ui.go}`} onClick={onArrive}>{t('quest.there')}</button>
                <button type="button" className={ui.btn} onClick={onStop}>{t('do.stop')}</button>
              </>
            ) : (
              <>
                {!there('gym') && !isOpen && (found && !found.gym
                  ? <Link href="/profile#gym" className={ui.btn}>{t('quest.setGym')}</Link>
                  : <button type="button" className={`${ui.btn} ${ui.go}`} disabled={!found} onClick={() => onWalk('gym')}>{t('quest.walkThere')}</button>)}
                {start}
              </>
            )}
          </div>
        )}
      </li>}
      <li className={s.quest}>
        <Row quest="water" name={waterTitle} note={done.water ? t('do.done') : t('quest.soFar', { litres: glasses * GLASS_LITRES })} fill={Math.min(1, glasses / plan.water.glasses)}>
          {done.water ? xp('water') : (
            <button type="button" className={`${ui.btn} ${ui.small} ${s.drink}`} aria-label={t('quest.addWater')} onClick={onDrink}>+ 250 ml</button>
          )}
        </Row>
      </li>
      {challenge !== 'park' ? (
        <li className={s.quest}>
          <Row quest="park" name={t(`quest.${challenge}`)} fill={done.park ? 1 : 0} note={done.park ? t('do.done') : t('quest.manual')}>
            {done.park ? xp('park') : complete('park', CHALLENGE_NAMES[challenge])}
          </Row>
        </li>
      ) : <li className={s.quest}>
        <Row
          quest="park" fill={done.park ? 1 : 0} note={done.park ? t('do.done') : where('park')}
          name={found?.park ? <button type="button" className={s.whole} title={t('quest.showPark')} onClick={onPark}>{name(QUEST_NAMES.park)}</button> : name(QUEST_NAMES.park)}
        >
          {done.park ? xp('park') : walking('park') ? (
            <div className={s.inRow}>
              <button type="button" className={`${ui.btn} ${ui.small} ${s.start}`} onClick={onArrive}>{t('quest.there')}</button>
              <button type="button" className={`${ui.btn} ${ui.small} ${ui.icon}`} aria-label={t('quest.stopPark')} title={t('do.stop')} onClick={onStop}><Icon d="M6.5 6.5h11v11h-11z" size={24} /></button>
            </div>
          ) : found?.park && (
            <div className={s.inRow}><button type="button" className={`${ui.btn} ${ui.small} ${s.start}`} aria-label={t('quest.walkPark')} onClick={() => onWalk('park')}>{t('quest.walk')}</button></div>
          )}
        </Row>
      </li>}
      <li className={s.quest}>
        <Row
          quest="food" name={<Link href={`/food?meal=${meal}`} className={s.whole}>{foodTitle}</Link>} fill={done.food ? 1 : 0}
          note={plan.food.kind === 'protein' ? t('quest.proteinProgress', { grams: Math.round(foodProtein) }) :
            foodKcal === null ? t('quest.notLogged') : plan.food.kind === 'dinner' && foodKcal > DINNER_KCAL ? t('quest.over', { kcal: foodKcal, over: foodKcal - DINNER_KCAL }) : `${number(foodKcal)}\u00a0kcal`}
        >
          {xp('food')}
        </Row>
      </li>
    </ul>
  );
}
