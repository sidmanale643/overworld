'use client';

import { useState } from 'react';
import { setLanguage } from '../words/choice';
import { LANGUAGES, type LangId } from '../words/languages';
import { useWords } from '../words/Words';
import styles from './page.module.css';
import ui from './ui.module.css';

/** Whoever cannot read this page has to be able to change its language, so every language has its own name here. */
export function LanguageMenu() {
  const { t, lang } = useWords();
  const [picked, setPicked] = useState(lang);
  return (
    <select
      className={`${ui.field} ${styles.language}`} aria-label={t('language.title')} value={picked}
      onChange={(e) => { setPicked(e.target.value as LangId); setLanguage(e.target.value as LangId); }}
    >
      {LANGUAGES.map((l) => <option key={l.id} value={l.id} lang={l.id}>{l.own}</option>)}
    </select>
  );
}
