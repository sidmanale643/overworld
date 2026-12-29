'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { saveProfile, useMe, type Me } from '../account/profile';
import { useWords } from '../words/Words';
import { Activities } from './Activities';
import { Body } from './Body';
import { COMPANY, EMPTY, GOALS, PLACES, TIMES, type Answers } from './data';
import { Houses } from './Houses';
import { LB_PER_KG, heightOf, tidy, weightOf } from './measures';
import { PickMany } from './Pickers';
import s from './AboutYou.module.css';
import ui from './ui.module.css';

/** What they said before, as they would type it. */
function answersOf(me: Me): Answers {
  const { height_cm: cm, weight_kg: kg, weight_unit } = me;
  const howOften = me.activities as Record<string, string | null>;
  return {
    ...EMPTY,
    cm: cm ? tidy(cm) : '',
    weightUnit: weight_unit === 'lb' ? 'lb' : 'kg',
    ...(kg && (weight_unit === 'lb' ? { lb: tidy(kg * LB_PER_KG) } : { kg: tidy(kg) })),
    goals: me.goals, activities: Object.keys(howOften),
    howOften: Object.fromEntries(Object.entries(howOften).flatMap(([a, days]) => (days ? [[a, days]] : []))),
    places: me.places, times: me.times, company: me.company,
  };
}

/** `editing`: they came from their profile, and go back there. Otherwise it is the first step after signing up. */
export function AboutYou({ editing }: { editing: boolean }) {
  const me = useMe();
  return me && <Questions start={me === 'failed' ? null : answersOf(me)} editing={editing} />;
}

function Questions({ start, editing }: { /** Null if their earlier answers did not load. */ start: Answers | null; editing: boolean }) {
  const { t } = useWords();
  const router = useRouter();
  const [answers, setAnswers] = useState(start ?? EMPTY);
  const [showErrors, setShowErrors] = useState(false);
  const [failed, setFailed] = useState(false);
  const after = editing ? '/profile' : '/location';
  const change = (part: Partial<Answers>) => setAnswers((now) => ({ ...now, ...part }));

  const { goals, activities, howOften, places, times, company } = answers;
  const height = heightOf(answers);
  const weight = weightOf(answers);
  const answered = [
    Boolean(height),
    Boolean(weight),
    goals.length > 0,
    activities.length > 0 && activities.every((activity) => howOften[activity]),
    places.length > 0 && times.length > 0 && company.length > 0,
  ];

  async function submit(e: FormEvent) {
    e.preventDefault();
    const wrong = Number.isNaN(height) ? 'height' : Number.isNaN(weight) ? 'weight' : null;
    if (wrong) {
      setShowErrors(true);
      document.getElementById(wrong)?.focus();
      return;
    }
    // Without their earlier answers on the page, what is left out here must not take those away.
    const keep = (answer: unknown[]) => !!start || answer.length > 0;
    const saved = await saveProfile({
      ...((start || height) && { height_cm: height }),
      ...((start || weight) && { weight_kg: weight, weight_unit: answers.weightUnit }),
      ...(keep(goals) && { goals }),
      ...(keep(activities) && { activities: Object.fromEntries(activities.map((a) => [a, howOften[a] ?? null])) }),
      ...(keep(places) && { places }),
      ...(keep(times) && { times }),
      ...(keep(company) && { company }),
    });
    setFailed(!saved);
    if (saved) router.push(after);
  }

  return (
    <>
      <header className={s.top}>
        <b className={s.name}>Overworld</b>
        <Link href={after} className={`${ui.link} ${s.skip}`}>{t(editing ? 'about.toProfile' : 'do.skip')}</Link>
      </header>

      <main className={s.main}>
        <div className={s.intro}>
          <h1>{t('about.title')}</h1>
          <p>{t('about.intro')}</p>
          <Houses answered={answered} />
        </div>

        <form className={s.form} onSubmit={submit} noValidate>
          <Body answers={answers} change={change} showErrors={showErrors} />

          <section>
            <h2 id="goals-title">{t('about.goals')}</h2>
            <p className={s.hint}>{t('about.goalsHint')}</p>
            <PickMany labelledBy="goals-title" options={GOALS} value={goals} onChange={(next) => change({ goals: next })} />
          </section>

          <Activities answers={answers} change={change} />

          <section>
            <h2>{t('about.preferences')}</h2>
            <div className={s.prefs}>
              <h3 id="places-title">{t('about.where')}</h3>
              <PickMany labelledBy="places-title" options={PLACES} value={places} onChange={(next) => change({ places: next })} />
              <h3 id="times-title">{t('about.when')}</h3>
              <PickMany labelledBy="times-title" options={TIMES} value={times} onChange={(next) => change({ times: next })} />
              <h3 id="company-title">{t('about.who')}</h3>
              <PickMany labelledBy="company-title" options={COMPANY} value={company} onChange={(next) => change({ company: next })} />
            </div>
          </section>

          {failed && <p className={s.error} role="alert">{t('about.failed')}</p>}
          <button type="submit" className={`${ui.btn} ${ui.go} ${s.finish}`}>{t(editing ? 'do.save' : 'do.next')}</button>
        </form>
      </main>
    </>
  );
}
