import type { ReactNode } from 'react';
import WalkIn from './WalkIn';
import Walker from './Walker';
import { ahead, aheadTraffic, walked, walkedTraffic } from './data';
import { Things } from './drawings';
import styles from './Street.module.css';

/* The whole street is drawn twice, once coloured in and once as an outline, and each copy is cut off at the walker.
   As the walker moves, so does the cut. The road runs far past both ends so that it reaches the edges of any window. */

const GROUND = 372;
const KERB = 418;
const [LEFT, RIGHT] = [-3020, 4460];

function Layer({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg
      className={`${styles.layer} ${className}`} viewBox="0 136 1440 290" aria-hidden="true"
      fill="none" stroke="#1D1B54" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const EDGES = `M${LEFT} ${GROUND}H${RIGHT}M${LEFT} ${KERB}H${RIGHT}`;

export default function Street() {
  return (
    <WalkIn className={styles.street} walkingClassName={styles.walking}>
      <Layer className={styles.outline}>
        <Things things={[...walked, ...ahead]} ground={GROUND} outline />
        <rect x={LEFT} y={GROUND} width={RIGHT - LEFT} height={2} fill="#1D1B54" />
        <path d={EDGES} />
        <path d={`M${LEFT} 395H762M832 395H${RIGHT}`} strokeDasharray="22 16" stroke="#BDBCDA" />
        <Things things={[...walkedTraffic, ...aheadTraffic]} ground={GROUND} outline />
      </Layer>
      <Layer className={styles.colour}>
        <Things things={walked} ground={GROUND} />
        <rect x={LEFT} y={GROUND} width={RIGHT - LEFT} height={KERB - GROUND} fill="#2FAE66" stroke="none" />
        <path d={EDGES} />
        <path d={`M${LEFT} 395H762`} strokeDasharray="22 16" />
        <Things things={walkedTraffic} ground={GROUND} />
      </Layer>
      <Layer className={styles.walker}><Walker /></Layer>
    </WalkIn>
  );
}
