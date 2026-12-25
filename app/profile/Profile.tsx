'use client';

import { useState } from 'react';
import { saveProfile, useProfile, type Profile as Saved } from '../account/profile';
import { Account } from './Account';
import { DETAILS, LEVEL, type Details } from './data';
import { DetailsForm } from './DetailsForm';
import { GymMap } from './GymMap';
import { Houses } from './Houses';
import { Languages } from '../coach/Languages';
import { Nav } from './Nav';
import s from './profile.module.css';

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** The first letter as a reader sees it, so that a vowel sign stays with its consonant ("कि", not "क"). */
function initialOf(name: string) {
  const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name);
  return first ? first.segment.toUpperCase() : '';
}

const detailsOf = (p: Saved): Details => ({
  name: p.name, goals: p.goals, experience: p.experience, injuries: p.injuries, weight: p.weight_unit, distance: p.distance_unit,
});

/** `email` is who is signed in. */
export function Profile({ email }: { email: string }) {
  const profile = useProfile();
  if (profile === 'failed') {
    return (
      <>
        <Nav profile initial="" />
        <main className={s.main}><p role="alert">Your profile could not be loaded. Check your connection, then open this page again.</p></main>
      </>
    );
  }
  // Without an account it is a made-up person's, and changes last until a reload.
  return <Person key={profile?.id} loading={profile === undefined} start={profile ? detailsOf(profile) : DETAILS} email={email} />;
}

function Person({ start, loading, email }: { start: Details; loading: boolean; email: string }) {
  const [saved, setSaved] = useState(start);

  async function save(next: Details) {
    const done = await saveProfile({
      name: next.name, goals: next.goals, experience: next.experience, injuries: next.injuries,
      weight_unit: next.weight, distance_unit: next.distance,
    });
    if (done) setSaved(next);
    return done;
  }

  const { level, xp, xpMax, houses } = LEVEL;
  const done = Math.floor((xp / xpMax) * houses);
  const left = houses - done;

  return (
    <>
      <Nav profile initial={initialOf(saved.name)} level={level} xp={xp} xpMax={xpMax} />
      <main className={s.main} style={loading ? { visibility: 'hidden' } : undefined}>
        <div className={s.head}>
          <h1>{saved.name || 'Your profile'}</h1>
          <p>
            Level {level}. Colour in {NUMBERS[left] ?? left} more {left === 1 ? 'house' : 'houses'}, {xpMax - xp} XP, to reach level {level + 1}.
          </p>
        </div>
        <Houses total={houses} done={done} />
        <div className={s.columns}>
          <div>
            <DetailsForm saved={saved} onSave={save} />
            <Languages />
          </div>
          <div className={s.side}>
            <GymMap />
            <Account email={email} />
          </div>
        </div>
      </main>
    </>
  );
}
