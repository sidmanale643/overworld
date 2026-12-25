'use client';

import { useState } from 'react';
import { Account } from './Account';
import { DETAILS, LEVEL } from './data';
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

export function Profile({ email }: { email: string }) {
  const [saved, setSaved] = useState(DETAILS);

  const { level, xp, xpMax, houses } = LEVEL;
  const done = Math.floor((xp / xpMax) * houses);
  const left = houses - done;

  return (
    <>
      <Nav profile initial={initialOf(saved.name)} level={level} xp={xp} xpMax={xpMax} />
      <main className={s.main}>
        <div className={s.head}>
          <h1>{saved.name}</h1>
          <p>
            Level {level}. Colour in {NUMBERS[left] ?? left} more {left === 1 ? 'house' : 'houses'}, {xpMax - xp} XP, to reach level {level + 1}.
          </p>
        </div>
        <Houses total={houses} done={done} />
        <div className={s.columns}>
          <div>
            <DetailsForm saved={saved} onSave={setSaved} />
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
