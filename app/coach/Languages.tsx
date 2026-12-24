'use client';

import { useState, type CSSProperties } from 'react';
import { LANGUAGES, language, type LangId } from './data';
import { setLanguage, useLanguage } from './useLanguage';
import s from './Languages.module.css';

/** For the profile page: the language the coach speaks. It takes effect at once, without the form's save button. */
export function Languages() {
  const current = useLanguage();
  const [status, setStatus] = useState('');

  function pick(lang: LangId) {
    setLanguage(lang);
    setStatus(`Your coach now speaks ${language(lang).name}`);
  }

  return (
    <section className={s.languages} aria-labelledby="languages-title">
      <h2 id="languages-title">Coach’s language</h2>
      <p>He talks, listens and answers in this one. If you type in another, he answers in that.</p>
      <ul>
        {LANGUAGES.map((l) => (
          <li key={l.id}>
            <button type="button" className={s.tile} style={{ '--colour': l.colour } as CSSProperties} aria-pressed={l.id === current} onClick={() => pick(l.id)}>
              <b lang={l.id} aria-hidden="true">{l.letter}</b>{l.name}
            </button>
          </li>
        ))}
      </ul>
      <p className={s.status} role="status">{status}</p>
    </section>
  );
}
