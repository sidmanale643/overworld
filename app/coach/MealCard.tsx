'use client';

import { useState } from 'react';
import { foodLogs, newLogId, type MealId } from '../history/store';
import { Icon } from './icons';
import type { Meal, MealItem } from './data';
import s from './MealCard.module.css';
import ui from './ui.module.css';

const kcal = (item: MealItem) => Math.round(item.kcal * item.amount);
const number = (n: number) => (n % 1 === 0 ? `${n}` : `${Math.floor(n) || ''}½`);
const amount = ({ amount: n, unit }: MealItem) => (unit ? `${number(n)} ${n > 0 && n <= 1 ? unit.one : unit.many}` : `× ${number(n)}`);

type State = 'asking' | 'changing' | 'logged';

export function MealCard({ meal, onChange, onLogged, onStatus }: { meal: Meal; /** To keep what they did with the card. */ onChange: (meal: Meal) => void; onLogged: () => void; onStatus: (text: string) => void }) {
  const [items, setItems] = useState(meal.items);
  const [state, setState] = useState<State>(meal.logged ? 'logged' : 'asking');
  const [undone, setUndone] = useState(false);

  const total = items.reduce((sum, item) => sum + kcal(item), 0);
  const name = meal.name.toLowerCase();
  const changing = state === 'changing';
  const shown = changing ? items : items.filter((item) => item.amount > 0);

  const step = (id: string, by: number) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, amount: Math.min(12, Math.max(0, item.amount + by)) } : item)));

  function log() {
    setState('logged');
    const logId = newLogId();
    foodLogs.save({
      id: logId, at: Date.now(), meal: name as MealId,
      items: items.filter((item) => item.amount > 0).map((item) => ({ name: item.name, amount: item.amount, portion: item.unit && `1 ${item.unit.one}`, kcal: kcal(item) })),
    });
    onChange({ ...meal, items, logged: true, logId });
    onLogged();
    onStatus(`Logged as ${name}, ${total} kcal`);
  }
  function undo() {
    setUndone(true);
    if (meal.logId) foodLogs.remove(meal.logId);
    onChange({ ...meal, items, logged: false, logId: undefined });
    setState('asking');
    onStatus(`${meal.name} is no longer logged`);
  }

  function toggleChanging() {
    if (changing) onChange({ ...meal, items });
    setState(changing ? 'asking' : 'changing');
  }

  return (
    <div className={s.wrap}>
      <section className={state === 'logged' ? `${s.card} ${s.logged}` : s.card} aria-label={meal.name}>
        <ul>
          {shown.map((item) => (
            <li key={item.id} className={changing ? s.changing : undefined}>
              <span className={s.name}>{changing ? item.name : `${item.name}${item.unit ? ',' : ''} ${amount(item)}`}</span>
              {changing && (
                <span className={s.stepper} role="group" aria-label={item.name}>
                  <button type="button" aria-label={`Less ${item.name}`} disabled={item.amount <= 0} onClick={() => step(item.id, -item.step)}><Icon name="minus" /></button>
                  <output>{amount(item)}</output>
                  <button type="button" aria-label={`More ${item.name}`} disabled={item.amount >= 12} onClick={() => step(item.id, item.step)}><Icon name="plus" /></button>
                </span>
              )}
              <span className={s.kcal}>{kcal(item)} kcal</span>
            </li>
          ))}
          <li className={s.sum}><span>{meal.name}</span><span>{total} kcal</span></li>
        </ul>
        {state === 'logged' ? (
          <div key="logged" className={s.row}>
            <p className={s.done}><Icon name="tick" />Logged as {name}</p>
            <button type="button" className={`${ui.btn} ${ui.small}`} autoFocus onClick={undo}>Undo</button>
          </div>
        ) : (
          <div key="asking" className={s.row}>
            <button type="button" className={`${ui.btn} ${ui.go} ${ui.small}`} autoFocus={undone && !changing} disabled={total === 0} onClick={log}>Log as {name}</button>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={toggleChanging}>{changing ? 'Done' : 'Change it'}</button>
          </div>
        )}
      </section>
    </div>
  );
}
