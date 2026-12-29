import type { ReactNode } from 'react';
import styles from './Street.module.css';

const SKIN = '#B9764A';

/* A limb hangs from its joint so that it can swing. At rest it is exactly the design's pose. */
function Limb({ x, y, swing, children }: { x: number; y: number; swing: string; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}><g className={swing}>{children}</g></g>;
}

function Arm({ d }: { d: string }) {
  return <><path d={d} strokeWidth={10} /><path d={d} stroke={SKIN} strokeWidth={5.5} /></>;
}

export default function Walker() {
  return (
    <g transform="translate(747 286)">
      <Limb x={40} y={74} swing={styles.backLeg}><path d="M0 0L-7 27" strokeWidth={9} /><path d="M-10 29h8" strokeWidth={6} /></Limb>
      <Limb x={50} y={74} swing={styles.frontLeg}><path d="M0 0L8 23" strokeWidth={9} /><path d="M6 26h8" strokeWidth={6} /></Limb>
      <Limb x={33} y={50} swing={styles.backArm}><Arm d="M0 0L-11 13L-3 21" /></Limb>
      <Limb x={57} y={50} swing={styles.frontArm}><Arm d="M0 0L11 10L17 1" /></Limb>
      <path d="M33 45Q45 39 57 45L55 77H35Z" fill="#FFB21E" />
      <circle cx="45" cy="25" r="15" fill={SKIN} />
      <path d="M30 24Q29 8 45 8.5Q61 8 60 24Q52 17 45 18Q36 17 30 24Z" fill="#1D1B54" strokeWidth={2} />
      <circle cx="60" cy="12" r="6" fill="#1D1B54" />
      <path d="M30.5 21Q45 14 59.5 21" stroke="#FF6B4A" strokeWidth={4} />
    </g>
  );
}
