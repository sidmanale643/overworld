import { useWords } from '../words/Words';
import s from './Bin.module.css';

/** The small button that takes something off a list. */
export function Bin({ name, onClick }: { /** Of what it takes off. */ name: string; onClick: () => void }) {
  const { t } = useWords();
  return (
    <button type="button" className={s.bin} aria-label={t('do.removeOne', { name })} title={t('do.remove')} onClick={onClick}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
    </button>
  );
}
