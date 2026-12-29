'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { FoodLog } from '../history/store';
import { useWords } from '../words/Words';
import { entryOf, MEALS, totalOf, type Entry, type Meal } from './data';
import { FoodRow } from './FoodRow';
import { foodList, type Food } from './foods';
import s from './AddFood.module.css';
import ui from './ui.module.css';

/** Longer lists stop at FEW, with a button for the rest. A list of FEW + 1 is shown whole. */
const FEW = 3;
/** What an empty search offers: what they ate lately, then everyday foods. */
const OFFERED = 4;
/** Saved as the name of what they ate. */
const CALORIES_ONLY = 'Calories only';

export function AddFood({ foods, logs, meal, onMeal, onLog, note, onUndo, onPick }: {
  foods: Food[]; logs: FoodLog[]; meal: Meal; onMeal: (meal: Meal) => void; onLog: (foods: Entry[]) => void;
  /** What just happened on this page, for as long as it can be undone. */
  note?: string; onUndo: () => void; onPick: () => void;
}) {
  const { t, name } = useWords();
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [plain, setPlain] = useState<string | null>(null); // "Calories only": null while closed
  const searchBox = useRef<HTMLInputElement>(null);
  const plainBox = useRef<HTMLInputElement>(null);
  const plainLink = useRef<HTMLButtonElement>(null);

  const open = plain !== null;
  useEffect(() => { if (open) plainBox.current?.focus(); }, [open]);

  const list = useMemo(() => foodList(foods), [foods]);
  const offered = useMemo(() => {
    const byName = new Map(foods.map((f) => [f.name, f]));
    const lately = logs.flatMap((l) => l.items.flatMap((i) => byName.get(i.name) ?? []));
    return [...new Set([...lately, ...foods])].slice(0, OFFERED);
  }, [foods, logs]);
  const found = text.trim() ? list.search(text) : offered;
  const shown = all || found.length <= FEW + 1 ? found : found.slice(0, FEW);
  const picked = foods.filter((f) => picks[f.id]);
  const elsewhere = foods.filter((f) => f.id in picks && !shown.includes(f));

  const entries: Entry[] = picked.map((f) => entryOf(f, picks[f.id]));
  if (Number(plain)) entries.push({ name: CALORIES_ONLY, kcal: Number(plain), protein: 0, carbs: 0, fat: 0 });
  const total = totalOf(entries).kcal;

  const type = (value: string) => { setText(value); setAll(false); };
  const count = (id: string, n: number) => { setPicks((now) => ({ ...now, [id]: n })); onPick(); };
  const remove = (id: string) => { setPicks(({ [id]: _, ...rest }) => rest); onPick(); };

  function log(e: FormEvent) {
    e.preventDefault();
    if (!total) return;
    onLog(entries);
    setPicks({});
    setPlain(null);
    type('');
  }

  const row = (f: Food) => <FoodRow key={f.id} food={f} count={picks[f.id]} onCount={(n) => count(f.id, n)} onRemove={() => remove(f.id)} />;

  return (
    <section aria-labelledby="add-food">
      <h2 id="add-food" className={s.title}>{t(`add.${meal}`)}</h2>
      <div className={`${ui.field} ${s.field}`}>
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13zM16 16l4 4" /></svg>
        <input ref={searchBox} type="search" aria-label={t('food.search')} placeholder={t('food.search')} autoComplete="off" enterKeyHint="search" value={text} onChange={(e) => type(e.target.value)} />
        {text && (
          <button type="button" className={s.clear} aria-label={t('food.clear')} onClick={() => { type(''); searchBox.current?.focus(); }}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </button>
        )}
      </div>

      <form className={s.choose} onSubmit={log}>
        <p className={s.unseen} role="status">{text.trim() && t('food.found', { n: found.length })}</p>
        <div className={s.results}>
          {found.length > 0 ? <ul>{shown.map(row)}</ul> : (
            <div className={s.none}>
              <b>{t('food.none', { text: text.trim() })}</b>
              <p className={ui.soft}>{t('food.shorter')}</p>
            </div>
          )}
          {shown.length < found.length && (
            <button type="button" className={`${ui.link} ${s.link}`} onClick={() => setAll(true)}>{t('food.more', { count: found.length - shown.length })}</button>
          )}
          {elsewhere.length > 0 && (
            <>
              <h3 className={s.also}>{t('food.also')}</h3>
              <ul>{elsewhere.map(row)}</ul>
            </>
          )}
        </div>

        <div className={s.to}>
          <div className={`${ui.pick} ${s.pick}`} role="group" aria-label={t('food.meal')}>
            {MEALS.map((m) => <button key={m.id} type="button" aria-pressed={m.id === meal} onClick={() => onMeal(m.id)}>{t(`meal.${m.id}`)}</button>)}
          </div>
          <div className={total ? `${s.log} ${s.ready}` : s.log}>
            <p>
              <b>{t(`meal.${meal}`)}</b>
              <span>{picked.length ? t('food.count', { n: picked.length }) : name(CALORIES_ONLY)}</span>
            </p>
            <button type="submit" className={`${ui.btn} ${ui.go} ${ui.small}`} aria-disabled={!total}>{total ? t('food.logKcal', { kcal: total }) : t('food.log')}</button>
          </div>
        </div>

        <div className={s.more}>
          <button ref={plainLink} type="button" className={`${ui.link} ${s.link}`} aria-expanded={open} onClick={() => setPlain(open ? null : '')}>{t('food.plain')}</button>
          <p role="status" className={note ? s.added : undefined}>
            {note && <>{note} <button type="button" className={`${ui.link} ${s.link}`} onClick={onUndo}>{t('do.undo')}</button></>}
          </p>
        </div>

        {open && (
          <div className={s.plain}>
            <label htmlFor="calories">{t('food.calories')}</label>
            <input
              ref={plainBox} id="calories" className={ui.field} inputMode="numeric" autoComplete="off" enterKeyHint="done" placeholder="0" value={plain}
              onChange={(e) => { setPlain(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4)); onPick(); }}
            />
            <span>kcal</span>
            <button type="button" className={`${ui.link} ${s.link}`} onClick={() => { setPlain(null); plainLink.current?.focus(); }}>{t('do.cancel')}</button>
          </div>
        )}
      </form>
    </section>
  );
}
