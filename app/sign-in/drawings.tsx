import type { Paint, Thing } from './data';

/* The design's drawings. Everything stands on y = 0 and is drawn upwards. Without paint it is an outline. */

const OUTLINE: Paint = { main: '#fff', second: '#fff', ink: '#fff' };
const INK = '#1D1B54';
const round = (n: number) => Math.round(n * 100) / 100;
const times = <T,>(n: number, draw: (i: number) => T) => Array.from({ length: n }, (_, i) => draw(i));

type Props<K extends Thing['kind']> = Omit<Extract<Thing, { kind: K }>, 'kind' | 'x' | 'paint'> & { paint: Paint };

function Building({ width: w, height: h, windows, tank, shop, paint }: Props<'building'>) {
  const gap = (w - 20 * windows) / (windows + 1);
  const floors = Math.floor((h - 56) / 46);
  const awning = round((w + 8) / 5);
  return (
    <>
      <rect y={-h} width={w} height={h} fill={paint.main} />
      <rect x={-6} y={-h - 10} width={w + 12} height={12} rx={3} fill="#fff" />
      {tank && (
        <>
          <rect x={w - 44} y={-h - 40} width={30} height={24} rx={4} fill={paint.ink} />
          <path d={`M${w - 40} ${-h - 16}v6M${w - 18} ${-h - 16}v6`} />
        </>
      )}
      {times(floors, (floor) => times(windows, (i) => {
        const x = round(gap + i * (gap + 20));
        const y = -h + 14 + floor * 46;
        return (
          <g key={`${floor}-${i}`}>
            <rect x={x} y={y} width={20} height={24} fill="#fff" />
            <path d={`M${x + 10} ${y}v24`} strokeWidth={1.6} />
          </g>
        );
      }))}
      {shop ? (
        <>
          <rect x={10} y={-34} width={w - 20} height={34} fill="#fff" />
          {times(5, (i) => (
            <path key={i} d={`M${round(-4 + i * awning)} -52h${awning}v14a${awning / 2} 9 0 0 1 ${-awning} 0z`} fill={i % 2 ? '#fff' : paint.second} />
          ))}
        </>
      ) : (
        <>
          <rect x={w / 2 - 13} y={-36} width={26} height={36} rx={2} fill={paint.ink} />
          <rect x={14} y={-36} width={20} height={20} fill="#fff" />
          <rect x={w - 34} y={-36} width={20} height={20} fill="#fff" />
          <rect x={round(w * 0.2)} y={-64} width={round(w * 0.6)} height={14} rx={2} fill="#fff" />
          {times(7, (i) => <path key={i} d={`M${round(w * (0.275 + i * 0.075))} -64v14`} strokeWidth={1.6} />)}
        </>
      )}
    </>
  );
}

function Tree({ radius: r, crown, paint }: Props<'tree'>) {
  const n = (part: number) => round(r * part);
  const bump = n(0.62);
  return (
    <>
      <path d={`M0 0V${r - crown}M0 ${round(-crown * 0.42)}l14 -14`} strokeWidth={4} />
      <path
        d={`M${-r} ${-crown}a${bump} ${bump} 0 0 1 ${n(0.55)} ${-n(0.75)}a${bump} ${bump} 0 0 1 ${n(0.95)} 0a${bump} ${bump} 0 0 1 ${n(0.5)} ${n(0.75)}a${n(0.55)} ${n(0.55)} 0 0 1 ${-n(0.45)} ${n(0.8)}a${n(0.7)} ${n(0.7)} 0 0 1 ${-n(1.1)} 0a${n(0.55)} ${n(0.55)} 0 0 1 ${-n(0.45)} ${-n(0.8)}z`}
        fill={paint.main}
      />
    </>
  );
}

const FRONDS = [[-58, 18], [-48, -22], [-14, -46], [30, -44], [62, -16], [64, 24]];

function Palm({ height: h, paint }: Props<'palm'>) {
  return (
    <>
      <path d={`M-5 0Q6 ${-h / 2} 0 ${-h}h7Q14 ${-h / 2} 7 0z`} fill="#fff" />
      {FRONDS.map(([x, y]) => (
        <path key={x} d={`M3 ${-h}Q${x / 2} ${y - h - 22} ${x} ${y - h}Q${round(x * 0.45)} ${y / 2 - h - 2} 3 ${-h}z`} fill={paint.main} />
      ))}
      <circle cx={0} cy={8 - h} r={6} fill={paint.second} />
      <circle cx={11} cy={9 - h} r={6} fill={paint.second} />
    </>
  );
}

function Rickshaw({ paint }: Props<'rickshaw'>) {
  return (
    <g transform="translate(0 28)">
      <path d="M8 -18V-44H72V-18H112Q118 -18 116 -28L106 -46" fill={paint.main} />
      <path d="M8 -18V-44H72V-18z" fill={paint.main} />
      <path d="M72 -18V-44H106L116 -28Q118 -18 112 -18z" fill={paint.main} />
      <path d="M4 -44Q2 -84 26 -86H76Q90 -86 106 -44H92L80 -72H72V-44z" fill={paint.second} />
      <path d="M72 -44V-72H80L92 -44z" fill="#fff" />
      <path d="M22 -44V-68H58V-44" fill="#fff" />
      {[28, 100].map((x) => (
        <g key={x}>
          <circle cx={x} cy={-12} r={12} fill="#fff" />
          <circle cx={x} cy={-12} r={4} fill={INK} />
        </g>
      ))}
      <circle cx={112} cy={-36} r={4} fill="#fff" />
    </g>
  );
}

function Drawing({ thing, paint }: { thing: Thing; paint: Paint }) {
  switch (thing.kind) {
    case 'building': return <Building {...thing} paint={paint} />;
    case 'tree': return <Tree {...thing} paint={paint} />;
    case 'palm': return <Palm {...thing} paint={paint} />;
    case 'rickshaw': return <Rickshaw paint={paint} />;
  }
}

export function Things({ things, ground, outline = false }: { things: Thing[]; ground: number; outline?: boolean }) {
  return things.map((thing) => (
    <g key={thing.x} transform={`translate(${thing.x} ${ground})`}>
      <Drawing thing={thing} paint={(!outline && thing.paint) || OUTLINE} />
    </g>
  ));
}
