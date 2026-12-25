import { Figure, type Mood } from './Figure';
import { useProfile } from '../account/profile';
import { language, type LangId } from './data';
import s from './Stage.module.css';

const LINES: Record<Mood, string> = {
  ready: 'What are we working on?',
  listening: 'Go on, I’m listening.',
  thinking: 'Let me think.',
  talking: 'Here’s what I’d say.',
  cheering: 'That’s the way!',
};
const MISSED = 'Say that once more?';

/** The coach, and what they are saying. They stand behind the latest workouts, which come right after this. */
export function Stage({ mood, missed, lang }: { mood: Mood; /** The last message got no answer. */ missed: boolean; lang: LangId }) {
  const profile = useProfile();
  const name = profile && profile !== 'failed' ? profile.name.trim() : '';
  return (
    <div className={s.stage}>
      <h1 className={s.srOnly}>Your coach</h1>
      <div className={s.bubble}>
        <p className={s.hello}><span lang={lang}>{language(lang).hello}</span>{name && `, ${name}`}</p>
        <p className={s.line}>{mood === 'ready' && missed ? MISSED : LINES[mood]}</p>
      </div>
      <div className={s.figure}><Figure mood={mood} /></div>
    </div>
  );
}
