import { useWords } from '../words/Words';
import s from './AboutYou.module.css';

const COLOURS = ['var(--train)', 'var(--water)', 'var(--park)', 'var(--food)', 'var(--pink)'];

/** One house for each question. It is coloured in once the question is answered. */
export function Houses({ answered }: { answered: boolean[] }) {
  const { t } = useWords();
  const done = answered.filter(Boolean).length;
  return (
    <div className={s.street} role="img" aria-label={t('about.answered', { n: done, all: answered.length })}>
      {answered.map((isDone, i) => (
        <svg key={i} className={isDone ? `${s.house} ${s.done}` : s.house} style={{ color: COLOURS[i] }} viewBox="-2 -82 58 82" aria-hidden="true">
          <path className={s.wall} d="M0 0V-52L27 -80L54 -52V0Z" />
          <rect className={s.door} x="20" y="-30" width="14" height="30" rx="1" />
          <rect className={s.window} x="20" y="-52" width="14" height="12" rx="1" />
        </svg>
      ))}
    </div>
  );
}
