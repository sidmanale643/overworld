import Link from 'next/link';
import { useWords } from '../words/Words';
import { clock } from './workout';
import { Icon } from './icons';
import ui from './ui.module.css';
import s from './TopBar.module.css';

/** Going back leaves the workout open, to go on with later. `onFinish` is not there until a set is done. */
export function TopBar({ title, elapsed, lifted, onFinish }: { title: string; elapsed: number; lifted: number; onFinish?: () => void }) {
  const { t, rich } = useWords();
  return (
    <header className={s.top}>
      <Link href="/workout" className={`${ui.btn} ${ui.small} ${ui.icon} ${s.back}`} aria-label={t('live.back')}><Icon name="back" /></Link>
      <b className={s.workout}>{title}</b>
      <p className={s.stats}>
        <span><span className={s.spoken}>{t('live.time')} </span>{clock(elapsed)}</span>
        <span>{rich('live.liftedSoFar', (part) => <span className={s.word}>{part}</span>, { kg: lifted })}</span>
      </p>
      {onFinish && <button type="button" className={`${ui.btn} ${ui.small} ${s.finish}`} onClick={onFinish}>{t('live.finish')}</button>}
    </header>
  );
}
