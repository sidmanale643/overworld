import { Figure, type Mood } from './Figure';
import { DETAILS } from '../profile/data';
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

/** The coach, and what they are saying. They stand behind the plan, which comes right after this. */
export function Stage({ mood, missed, lang }: { mood: Mood; /** The last message got no answer. */ missed: boolean; lang: LangId }) {
  return (
    <div className={s.stage}>
      <h1 className={s.srOnly}>Your coach</h1>
      <div className={s.bubble}>
        <p className={s.hello}><span lang={lang}>{language(lang).hello}</span>, {DETAILS.name}</p>
        <p className={s.line}>{mood === 'ready' && missed ? MISSED : LINES[mood]}</p>
      </div>
      <div className={s.figure}><Figure mood={mood} /></div>
    </div>
  );
}
