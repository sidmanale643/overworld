'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { entryOf, MEALS, START_PICKS, START_SEARCH, totalOf, type Entry, type Meal } from './data';
import { FoodRow } from './FoodRow';
import { foodList, type Food } from './foods';
import s from './AddFood.module.css';
import ui from './ui.module.css';

/** Longer lists stop at FEW, with a button for the rest. A list of FEW + 1 is shown whole. */
const FEW = 3;

export function AddFood({ foods, meal, onMeal, onLog, addedTo, onUndo, onPick }: {
  foods: Food[]; meal: Meal; onMeal: (meal: Meal) => void; onLog: (foods: Entry[]) => void;
  addedTo?: Meal; onUndo: () => void; onPick: () => void;
}) {
  const [text, setText] = useState(START_SEARCH);
  const [all, setAll] = useState(false);
  const [picks, setPicks] = useState(START_PICKS);
  const [plain, setPlain] = useState<string | null>(null); // "Calories only": null while closed
  const searchBox = useRef<HTMLInputElement>(null);
  const plainBox = useRef<HTMLInputElement>(null);
  const plainLink = useRef<HTMLButtonElement>(null);

  const open = plain !== null;
  useEffect(() => { if (open) plainBox.current?.focus(); }, [open]);

  const list = useMemo(() => foodList(foods), [foods]);
  const found = list.search(text);
  const shown = all || found.length <= FEW + 1 ? found : found.slice(0, FEW);
  const picked = foods.filter((f) => picks[f.id]);
  const elsewhere = foods.filter((f) => f.id in picks && !shown.includes(f));

  const entries: Entry[] = picked.map((f) => entryOf(f, picks[f.id]));
  if (Number(plain)) entries.push({ name: 'Calories only', kcal: Number(plain), protein: 0, carbs: 0, fat: 0 });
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
      <h2 id="add-food" className={s.title}>Add food</h2>
      <div className={`${ui.field} ${s.field}`}>
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4.500a6.500 6.500 0 1 0 0 13a6.500 6.500 0 1 0 0-13zM16 16l4 4" /></svg>
        <input ref={searchBox} type="search" aria-label="Search foods" placeholder="Search foods" autoComplete="off" enterKeyHint="search" value={text} onChange={(e) => type(e.target.value)} />
        {text && (
          <button type="button" className={s.clear} aria-label="Clear search" onClick={() => { type(''); searchBox.current?.focus(); }}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </button>
        )}
      </div>

      <form className={s.choose} onSubmit={log}>
        <p className={s.unseen} role="status">{text.trim() && `${found.length} ${found.length === 1 ? 'food' : 'foods'} found`}</p>
        <div className={s.results}>
          {found.length > 0 ? <ul>{shown.map(row)}</ul> : (
            <div className={s.none}>
              <b>No food called “{text.trim()}”</b>
              <p className={ui.soft}>Try a shorter name, or add the calories only.</p>
            </div>
          )}
          {shown.length < found.length && (
            <button type="button" className={`${ui.link} ${s.link}`} onClick={() => setAll(true)}>Show {found.length - shown.length} more</button>
          )}
          {elsewhere.length > 0 && (
            <>
              <h3 className={s.also}>Also picked</h3>
              <ul>{elsewhere.map(row)}</ul>
            </>
          )}
        </div>

        <div className={s.to}>
          <div className={`${ui.pick} ${s.pick}`} role="group" aria-label="Meal">
            {MEALS.map((m) => <button key={m.id} type="button" aria-pressed={m.id === meal} onClick={() => onMeal(m.id)}>{m.label}</button>)}
          </div>
          <div className={total ? `${s.log} ${s.ready}` : s.log}>
            <p>
              <b>{MEALS.find((m) => m.id === meal)?.label}</b>
              <span>{picked.length ? `${picked.length} ${picked.length === 1 ? 'food' : 'foods'}` : 'Calories only'}</span>
            </p>
            <button type="submit" className={`${ui.btn} ${ui.go} ${ui.small}`} aria-disabled={!total}>{total ? `Log ${total.toLocaleString('en-GB')} kcal` : 'Log food'}</button>
          </div>
        </div>

        <div className={s.more}>
          <button ref={plainLink} type="button" className={`${ui.link} ${s.link}`} aria-expanded={open} onClick={() => setPlain(open ? null : '')}>Add calories only</button>
          <Link href="/coach" className={`${ui.link} ${s.link}`}>Tell the coach what you ate</Link>
          <p role="status" className={addedTo ? s.added : undefined}>
            {addedTo && <>Added to {addedTo}. <button type="button" className={`${ui.link} ${s.link}`} onClick={onUndo}>Undo</button></>}
          </p>
        </div>

        {open && (
          <div className={s.plain}>
            <label htmlFor="calories">Calories</label>
            <input
              ref={plainBox} id="calories" className={ui.field} inputMode="numeric" autoComplete="off" enterKeyHint="done" placeholder="0" value={plain}
              onChange={(e) => { setPlain(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 4)); onPick(); }}
            />
            <span>kcal</span>
            <button type="button" className={`${ui.link} ${s.link}`} onClick={() => { setPlain(null); plainLink.current?.focus(); }}>Cancel</button>
          </div>
        )}
      </form>
    </section>
  );
}
