import { language } from '../words/languages';
import { useWords } from '../words/Words';
import { ASKS } from './data';
import s from './Asks.module.css';

/** What a new chat starts with: things to ask with one tap. */
export function Asks({ name, busy, onAsk }: { /** Empty if they have not said. */ name: string; busy: boolean; onAsk: (text: string) => void }) {
  const { t, lang } = useWords();
  return (
    <div className={s.start}>
      <h1>{language(lang).hello}{name && `, ${name}`}</h1>
      <p>{t('coach.start')}</p>
      <ul>
        {ASKS.map((ask) => (
          <li key={ask}><button type="button" className={s.ask} disabled={busy} onClick={() => onAsk(t(ask))}>{t(ask)}</button></li>
        ))}
      </ul>
    </div>
  );
}
