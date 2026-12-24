import { ASKS } from './data';
import s from './Asks.module.css';

/** What a new chat starts with: things to ask with one tap. */
export function Asks({ busy, onAsk }: { busy: boolean; onAsk: (text: string) => void }) {
  return (
    <div className={s.start}>
      <p>Ask about training, food, water or rest. Or tell me what you ate.</p>
      <ul>
        {ASKS.map((text) => (
          <li key={text}><button type="button" className={s.ask} disabled={busy} onClick={() => onAsk(text)}>{text}</button></li>
        ))}
      </ul>
    </div>
  );
}
