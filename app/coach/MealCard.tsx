'use client';

import { useState } from 'react';
import { foodLogs, newLogId, type MealId } from '../history/store';
import { useWords } from '../words/Words';
import { Icon } from './icons';
import type { Meal, MealItem } from './data';
import s from './MealCard.module.css';
import ui from './ui.module.css';

const mostOf = (item: MealItem) => item.most ?? 12;
const kcal = (item: MealItem) => Math.round(item.kcal * item.amount);
const grams = (item: MealItem, one?: number) => (one === undefined ? undefined : Math.round(one * item.amount));
const number = (n: number) => (n % 1 === 0 ? `${n}` : `${Math.floor(n) || ''}½`);
const amount = ({ amount: n, unit }: MealItem) => (unit ? `${number(n)} ${n > 0 && n <= 1 ? unit.one : unit.many}` : `× ${number(n)}`);

type State = 'asking' | 'changing' | 'logged';

export function MealCard({ meal, onChange, onStatus }: { meal: Meal; /** To keep what they did with the card. */ onChange: (meal: Meal) => void; onStatus: (text: string) => void }) {
  const { t, name } = useWords();
  const [items, setItems] = useState(meal.items);
  const [state, setState] = useState<State>(meal.logged ? 'logged' : 'asking');
  const [undone, setUndone] = useState(false);

  const total = items.reduce((sum, item) => sum + kcal(item), 0);
  const id = meal.name.toLowerCase() as MealId;
  const title = t(`meal.${id}`);
  /** As a reader sees it. What is saved is English. */
  const foodOf = (item: MealItem) => item.localName ?? name(item.name);
  const shownAmount = (item: MealItem) => amount(item.unit ? { ...item, unit: { one: name(item.unit.one), many: name(item.unit.many) } } : item);
  const changing = state === 'changing';
  const shown = changing ? items : items.filter((item) => item.amount > 0);

  const step = (id: string, by: number) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, amount: Math.min(mostOf(item), Math.max(0, item.amount + by)) } : item)));

  function log() {
    setState('logged');
    const logId = newLogId();
    foodLogs.save({
      id: logId, at: Date.now(), meal: id,
      items: items.filter((item) => item.amount > 0).map((item) => ({
        name: item.name, kcal: kcal(item),
        protein: grams(item, item.protein), carbs: grams(item, item.carbs), fat: grams(item, item.fat),
        // A weight is kept as one "100 g", not as a hundred of "1 g".
        ...(item.unit?.one === 'g' ? { amount: 1, portion: amount(item) } : { amount: item.amount, portion: item.unit && `1 ${item.unit.one}` }),
      })),
    });
    onChange({ ...meal, items, logged: true, logId });
    onStatus(`${t(`logged.${id}`)}, ${total} kcal`);
  }
  function undo() {
    setUndone(true);
    if (meal.logId) foodLogs.remove(meal.logId);
    onChange({ ...meal, items, logged: false, logId: undefined });
    setState('asking');
    onStatus(t('unlogged', { meal: title }));
  }

  function toggleChanging() {
    if (changing) onChange({ ...meal, items });
    setState(changing ? 'asking' : 'changing');
  }

  return (
    <div className={s.wrap}>
      <section className={state === 'logged' ? `${s.card} ${s.logged}` : s.card} aria-label={title}>
        <ul>
          {shown.map((item) => (
            <li key={item.id} className={changing ? s.changing : undefined}>
              <span className={s.name}>{changing ? foodOf(item) : `${foodOf(item)}${item.unit ? ',' : ''} ${shownAmount(item)}`}</span>
              {changing && (
                <span className={s.stepper} role="group" aria-label={foodOf(item)}>
                  <button type="button" aria-label={t('coach.less', { food: foodOf(item) })} disabled={item.amount <= 0} onClick={() => step(item.id, -item.step)}><Icon name="minus" /></button>
                  <output>{shownAmount(item)}</output>
                  <button type="button" aria-label={t('coach.more', { food: foodOf(item) })} disabled={item.amount >= mostOf(item)} onClick={() => step(item.id, item.step)}><Icon name="plus" /></button>
                </span>
              )}
              <span className={s.kcal}>{kcal(item)} kcal</span>
            </li>
          ))}
          <li className={s.sum}><span>{title}</span><span>{total} kcal</span></li>
        </ul>
        {state === 'logged' ? (
          <div key="logged" className={s.row}>
            <p className={s.done}><Icon name="tick" />{t(`logged.${id}`)}</p>
            <button type="button" className={`${ui.btn} ${ui.small}`} autoFocus onClick={undo}>{t('do.undo')}</button>
          </div>
        ) : (
          <div key="asking" className={s.row}>
            <button type="button" className={`${ui.btn} ${ui.go} ${ui.small}`} autoFocus={undone && !changing} disabled={total === 0} onClick={log}>{t(`log.${id}`)}</button>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={toggleChanging}>{t(changing ? 'do.done' : 'coach.change')}</button>
          </div>
        )}
      </section>
    </div>
  );
}
