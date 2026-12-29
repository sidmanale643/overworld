'use client';

import { useState, type CSSProperties } from 'react';
import { setLanguage } from '../words/choice';
import { LANGUAGES, language, type LangId } from '../words/languages';
import { useWords } from '../words/Words';
import s from './Languages.module.css';

/** The language of the whole app and of the coach. It takes effect at once, without the form's save button. */
export function Languages() {
  const { t, lang } = useWords();
  /** The page takes a moment to come back in another language. Until then, the tile already shows the choice. */
  const [picked, setPicked] = useState<LangId | null>(null);

  function pick(id: LangId) {
    setPicked(id);
    setLanguage(id);
  }

  return (
    <section className={s.languages} aria-labelledby="languages-title">
      <h2 id="languages-title">{t('language.title')}</h2>
      <p>{t('language.about')}</p>
      <ul>
        {LANGUAGES.map((l) => (
          <li key={l.id}>
            <button type="button" className={s.tile} style={{ '--colour': l.colour } as CSSProperties} aria-pressed={l.id === (picked ?? lang)} onClick={() => pick(l.id)}>
              <b lang={l.id} aria-hidden="true">{l.letter}</b><span lang={l.id}>{l.own}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className={s.status} role="status">{picked === lang && t('language.now', { language: language(lang).own })}</p>
    </section>
  );
}
