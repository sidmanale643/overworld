import s from './profile.module.css';

function House({ done }: { done: boolean }) {
  return (
    <svg className={done ? `${s.house} ${s.done}` : s.house} viewBox="-2 -82 67.2 82" aria-hidden="true">
      <path className={s.wall} d="M0 0V-52L27 -80L54 -52V0Z" />
      <rect className={s.door} x="20" y="-30" width="14" height="30" rx="1" />
      <rect className={s.window} x="20" y="-52" width="14" height="12" rx="1" />
    </svg>
  );
}

/** One street of houses. On phones it splits into two shorter streets, each on its own ground line. */
export function Houses({ total, done }: { total: number; done: number }) {
  const houses = Array.from({ length: total }, (_, i) => i < done);
  const half = Math.ceil(total / 2);
  return (
    <div className={s.street} role="img" aria-label={`${done} of ${total} houses coloured in`}>
      <div className={s.streetInner}>
        {[houses.slice(0, half), houses.slice(half)].map((row, r) => (
          <div key={r} className={s.row}>
            {row.map((isDone, i) => <House key={i} done={isDone} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
