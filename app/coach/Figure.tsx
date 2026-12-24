import s from './Figure.module.css';

/** What the coach is doing right now. */
export type Mood = 'ready' | 'listening' | 'thinking' | 'talking' | 'cheering';

const INK = '#1D1B54';
const SKIN = '#8F5636';
const JACKET = 'var(--water)';
const CAP = 'var(--train)';

/* The figure is drawn on a 300 wide sheet. The board's top edge is at y = 240, and the hands hang over it. */

function Mouth({ mood }: { mood: Mood }) {
  if (mood === 'talking') return <ellipse className={s.speak} cx="150" cy="123" rx="8" ry="5.500" fill="#fff" />;
  if (mood === 'cheering') return <path d="M137 118H163Q161 132 150 132Q139 132 137 118Z" fill="#fff" />;
  if (mood === 'thinking') return <path d="M143 123H157" />;
  return <path d="M140 121Q150 129 160 121" />;
}

function Head({ mood }: { mood: Mood }) {
  return (
    <>
      <ellipse cx="107" cy="92" rx="8" ry="11" fill={SKIN} />
      <ellipse cx="193" cy="92" rx="8" ry="11" fill={SKIN} />
      <path d="M108 72V92Q110 137 150 137Q190 137 192 92V72Z" fill={SKIN} />
      <path d="M108 74H117L114 98L108 94ZM192 74H183L186 98L192 94Z" fill={INK} strokeWidth="1" />
      <g transform={mood === 'thinking' ? 'translate(3 -3)' : undefined}>
        <g className={s.eyes} fill={INK} stroke="none"><circle cx="134" cy="97" r="4.600" /><circle cx="166" cy="97" r="4.600" /></g>
      </g>
      <path d={mood === 'thinking' ? 'M124 88Q133 86 142 89M158 85Q167 79 176 84' : 'M124 87Q133 81 142 86M158 86Q167 81 176 87'} strokeWidth="4" />
      <path d="M150 109Q143 103 134 107Q126 110 121 118Q138 121 150 114Q162 121 179 118Q174 110 166 107Q157 103 150 109Z" fill={INK} strokeWidth="1.500" />
      <Mouth mood={mood} />
      <path d="M106 72Q102 26 150 25Q198 26 194 72Q150 54 106 72Z" fill={CAP} />
      <path d="M140 53V42L150 34L160 42V53" fill="#fff" />
      <path d="M97 79Q100 62 150 60Q200 62 203 79Q176 69 150 69Q124 69 97 79Z" fill={CAP} />
    </>
  );
}

function Arm({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth="37" />
      <path d={d} stroke={JACKET} strokeWidth="31" />
      <path d={d} stroke="#fff" strokeWidth="5" />
    </>
  );
}

/** A hand holding the top of the board. */
function Grip({ x }: { x: number }) {
  return (
    <>
      <rect x={x - 19} y="227" width="38" height="26" rx="11" fill={SKIN} />
      <path d={`M${x - 8} 239V252M${x + 1} 239V252M${x + 10} 239V252`} strokeWidth="2" />
    </>
  );
}

const Fist = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="17" fill={SKIN} />;

/** The arm on the right of the picture shows most of what the coach is doing. */
function BusyArm({ mood }: { mood: Mood }) {
  switch (mood) {
    case 'listening': return <><Arm d="M218 180L262 172L228 122" /><path d="M203 77Q222 74 225 94Q226 113 210 115Q203 114 206 104Q210 94 203 77Z" fill={SKIN} /></>;
    case 'thinking': return <><Arm d="M218 180L246 222L196 172" /><path d="M168 134Q176 126 184 134L202 152Q204 168 188 170Q172 168 168 134Z" fill={SKIN} /></>;
    case 'talking': return <g className={s.point}><Arm d="M218 180L258 206L254 158" /><path d="M248 134V106Q254 98 260 106V134" fill={SKIN} /><Fist x={254} y={140} /></g>;
    case 'cheering': return <><Arm d="M218 178L262 146L250 92" /><Fist x={248} y={72} /></>;
    default: return <><Arm d="M218 180L254 212L226 230" /><Grip x={214} /></>;
  }
}

const STROKE = { fill: 'none', stroke: INK, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function Figure({ mood }: { mood: Mood }) {
  const up = mood === 'cheering';
  return (
    <svg className={`${s.figure} ${s[mood] ?? ''}`} viewBox="0 0 300 256" {...STROKE} aria-hidden="true">
      <g className={s.body}>
        <path d="M58 240V196Q60 156 112 144H188Q240 156 242 196V240" fill={JACKET} />
        <path d="M133 124V150Q150 164 167 150V124Z" fill={SKIN} />
        <path d="M118 143L133 141Q150 164 167 141L182 143L150 186Z" fill="#fff" />
        <path d="M150 186V240" />
        <path d="M124 146Q130 184 150 204Q170 184 176 146" stroke={INK} strokeWidth="6.500" />
        <path d="M124 146Q130 184 150 204Q170 184 176 146" stroke="var(--food)" strokeWidth="3" />
        <path d="M150 204H172V215H161A11.500 11.500 0 1 1 150 204Z" fill={CAP} />
        <circle cx="149" cy="216" r="3.500" fill={INK} stroke="none" />
        <g className={s.head}><Head mood={mood} /></g>
        {up ? <><Arm d="M82 178L38 146L50 92" /><Fist x={52} y={72} /></> : <><Arm d="M82 180L46 212L74 230" /><Grip x={86} /></>}
        <BusyArm mood={mood} />
      </g>
    </svg>
  );
}

/** Just the head, next to each thing the coach says. */
export function Face({ className, mood = 'ready' }: { className?: string; mood?: Mood }) {
  return (
    <svg className={className} viewBox="90 18 120 124" {...STROKE} strokeWidth={5} aria-hidden="true"><Head mood={mood} /></svg>
  );
}
