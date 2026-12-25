'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DISTANCE, EXPERIENCE, GOALS, WEIGHT, type Details } from './data';
import { PickMany, PickOne } from './Pickers';
import s from './profile.module.css';
import ui from './ui.module.css';

const SAVED_FOR = 4000;

export function DetailsForm({ saved, onSave }: { saved: Details; /** False if it could not be saved. */ onSave: (details: Details) => Promise<boolean> }) {
  const [draft, setDraft] = useState(saved);
  const [justSaved, setJustSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [noName, setNoName] = useState(false);
  const name = useRef<HTMLInputElement>(null);

  // About you offers more goals than this page. The ones picked there show here too.
  const goals = [...GOALS, ...saved.goals.filter((goal) => !GOALS.includes(goal))];
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), SAVED_FOR);
    return () => clearTimeout(timer);
  }, [justSaved]);

  function change(part: Partial<Details>) {
    setDraft({ ...draft, ...part });
    setJustSaved(false);
    setFailed(false);
    if (part.name?.trim()) setNoName(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!changed) return;
    const next = { ...draft, name: draft.name.trim(), injuries: draft.injuries.trim() };
    if (!next.name) {
      setNoName(true);
      name.current?.focus();
      return;
    }
    setDraft(next);
    const done = await onSave(next);
    setFailed(!done);
    setJustSaved(done);
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <h2 className={s.hidden}>Your details</h2>

      <div className={s.line}>
        <label htmlFor="name">Name</label>
        <div>
          <input
            ref={name} id="name" className={ui.field} value={draft.name} onChange={(e) => change({ name: e.target.value })}
            autoComplete="given-name" maxLength={40} enterKeyHint="done"
            aria-invalid={noName} aria-describedby={noName ? 'name-error' : undefined}
          />
          {noName && <p id="name-error" className={s.error}>Enter your name to save.</p>}
        </div>
      </div>

      <div className={s.line}>
        <span id="goals">Goals</span>
        <PickMany labelledBy="goals" options={goals} value={draft.goals} onChange={(goals) => change({ goals })} />
      </div>

      <div className={s.line}>
        <span id="experience">Experience</span>
        <PickOne fill labelledBy="experience" options={EXPERIENCE} value={draft.experience} onChange={(experience) => change({ experience })} />
      </div>

      <div className={s.line}>
        <label htmlFor="injuries">Injuries or limits</label>
        <input
          id="injuries" className={ui.field} value={draft.injuries} onChange={(e) => change({ injuries: e.target.value })}
          autoComplete="off" maxLength={120} enterKeyHint="done"
        />
      </div>

      <div className={s.line}>
        <span>Units</span>
        <div className={s.units}>
          <PickOne label="Weight units" options={WEIGHT} value={draft.weight} onChange={(weight) => change({ weight })} />
          <PickOne label="Distance units" options={DISTANCE} value={draft.distance} onChange={(distance) => change({ distance })} />
        </div>
      </div>

      <div className={changed || justSaved ? `${s.save} ${s.stick}` : s.save}>
        <button type="submit" className={`${ui.btn} ${ui.go} ${justSaved ? s.saved : ''}`} disabled={!changed}>
          {justSaved && (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4.500 12.500l5 5l10-11" />
            </svg>
          )}
          {justSaved ? 'Saved' : 'Save changes'}
        </button>
        {failed && <p className={s.error} role="alert">Your changes could not be saved. Check your connection and try again.</p>}
        <span className={s.hidden} role="status">{justSaved ? 'Your changes are saved.' : ''}</span>
      </div>
    </form>
  );
}
