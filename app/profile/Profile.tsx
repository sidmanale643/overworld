'use client';

import Link from 'next/link';
import { useState } from 'react';
import { saveProfile, useMe, type Me } from '../account/profile';
import { useAccount } from '../account/session';
import { questLogs } from '../history/store';
import { levelOf, XP_PER_LEVEL } from '../quests/rules';
import { useWords } from '../words/Words';
import { Account } from './Account';
import { DetailsForm } from './DetailsForm';
import { GymMap } from './GymMap';
import { Languages } from './Languages';
import s from './profile.module.css';
import ui from './ui.module.css';

export function Profile() {
  const { t } = useWords();
  const me = useMe();
  const account = useAccount();
  /** Goes up when everything was deleted, so that the form starts again. */
  const [wiped, setWiped] = useState(0);
  if (me === 'failed') {
    return <main className={s.main}><p className={s.head} role="alert">{t('profile.notLoaded')}</p></main>;
  }
  if (!me || account === undefined) return <main className={s.main} />;
  return <Person key={`${account?.id} ${wiped}`} me={me} onDeleted={() => setWiped(wiped + 1)} />;
}

function Person({ me, onDeleted }: { me: Me; onDeleted: () => void }) {
  const { t } = useWords();
  const { level, xp } = levelOf(questLogs.use() ?? []);
  const { name, goals, experience, injuries } = me;
  return (
    <main className={s.main}>
      <div className={s.head}>
        <h1>{name || t('profile.yours')}</h1>
        <p>{t('profile.level', { level, xp: XP_PER_LEVEL - xp, next: level + 1 })}</p>
      </div>
      <div className={s.columns}>
        <div>
          <DetailsForm saved={{ name, goals, experience, injuries }} onSave={saveProfile} />
          <p className={s.more}><Link href="/about-you?from=profile" className={ui.link}>{t('profile.body')}</Link></p>
          <Languages />
        </div>
        <div className={s.side}>
          <GymMap />
          <Account onDeleted={onDeleted} />
        </div>
      </div>
    </main>
  );
}
