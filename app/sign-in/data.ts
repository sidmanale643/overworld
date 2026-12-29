/* The street from the design, left to right. `x` is where each thing stands on a 1440 wide street.
   `ink` marks the solid tanks and doors, which are only filled in on the coloured side. */
export type Paint = { main: string; second: string; ink: string };

export type Thing =
  | { kind: 'building'; x: number; width: number; height: number; windows: number; tank?: boolean; shop?: boolean; paint?: Paint }
  | { kind: 'tree'; x: number; radius: number; crown: number; paint?: Paint }
  | { kind: 'palm'; x: number; height: number; paint?: Paint }
  | { kind: 'rickshaw'; x: number; paint?: Paint };

const ink = '#1D1B54';
const paint = (main: string, second = '#fff'): Paint => ({ main, second, ink });

/* Behind the road. */
export const walked: Thing[] = [
  { kind: 'building', x: 20, width: 128, height: 148, windows: 3, tank: true, paint: paint('#FF8FB8') },
  { kind: 'tree', x: 182, radius: 40, crown: 132, paint: paint('#2FAE66') },
  { kind: 'building', x: 234, width: 150, height: 102, windows: 3, shop: true, paint: paint('#FFB21E', '#FF6B4A') },
  { kind: 'palm', x: 410, height: 176, paint: paint('#2FAE66', '#FFB21E') },
  { kind: 'building', x: 452, width: 116, height: 194, windows: 2, tank: true, paint: paint('#3FA9F5') },
  { kind: 'tree', x: 612, radius: 42, crown: 124, paint: paint('#FF8FB8') },
  { kind: 'building', x: 656, width: 104, height: 102, windows: 2, paint: paint('#FF6B4A') },
];
export const ahead: Thing[] = [
  { kind: 'building', x: 858, width: 138, height: 148, windows: 3, shop: true },
  { kind: 'tree', x: 1036, radius: 40, crown: 128 },
  { kind: 'building', x: 1082, width: 112, height: 194, windows: 2, tank: true },
  { kind: 'palm', x: 1232, height: 168 },
  { kind: 'building', x: 1284, width: 136, height: 102, windows: 3 },
];

/* On the road. */
export const walkedTraffic: Thing[] = [{ kind: 'rickshaw', x: 332, paint: paint('#2FAE66', '#FFB21E') }];
export const aheadTraffic: Thing[] = [{ kind: 'rickshaw', x: 1118 }];
