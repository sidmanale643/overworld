import earcut from 'earcut';
import { INK, LINE, PAINT, mix, rgb, type Paint, type Rgb } from './colours';
import { along, between, flatten, linesOf, polygonsOf, type Flat, type LngLat, type Shape } from './geo';
import { away, toRight, type Mesh } from './houseLayer';

/** What a place is to the person. Its streets get the colour that goes with it everywhere else in the app. */
export type Spot = { at: LngLat; is: 'home' | 'gym' | 'park' };
export type Shapes = { buildings: Shape[]; parks: Shape[]; water: Shape[]; streets: Shape[] };

/** How much around a place is coloured in, in metres. */
export const NEAR = 190;
/** Metres from one possible tree to the next. */
const GAP = 11;
const MOST_TREES = 1200;

const ink = rgb(INK);
const pale = rgb(LINE);
const white = rgb('#FFFFFF');
const LEAVES = { fill: rgb('#4CC27C'), shade: rgb('#2FA262') };
const BLOSSOM = { fill: rgb('#FF8FB8'), shade: rgb('#F06A9C') };

const MAIN_STREETS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const MINOR_STREETS = ['minor', 'service', 'busway'];

/** Always the same number from 0 to 1 for the same place, so that nothing changes colour when the map moves. */
const chance = (x: number, y: number, n = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export function isInside([x, y]: number[], ring: number[][]) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** How far a place is from the nearest point of a line. */
export function off(p: Flat, line: Flat[]) {
  let least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = between(line[i - 1], line[i], along(p, line[i - 1], line[i]));
    least = Math.min(least, Math.hypot(x - p[0], y - p[1]));
  }
  return least;
}

function measure(ring: Flat[]) {
  let area = 0;
  let x = 0;
  let y = 0;
  for (let i = 1; i < ring.length; i++) {
    area += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
    x += ring[i][0];
    y += ring[i][1];
  }
  return { area: area / 2, middle: [x / (ring.length - 1), y / (ring.length - 1)] as Flat };
}

/** The parts of the streets near the spots, by kind. */
export function nearStreets(streets: Shape[], spots: Spot[]) {
  const flats = spots.map((s) => flatten(s.at));
  const kinds = { main: [] as LngLat[][], minor: [] as LngLat[][] };
  for (const street of streets) {
    const kind = MAIN_STREETS.includes(street.properties.class) ? 'main' : MINOR_STREETS.includes(street.properties.class) ? 'minor' : null;
    if (!kind) continue;
    for (const line of linesOf(street)) {
      flats.forEach(({ to, from }) => {
        const flat = line.map(to);
        let piece: LngLat[] = [];
        const end = () => { if (piece.length > 1) kinds[kind].push(piece); piece = []; };
        for (let i = 1; i < flat.length; i++) {
          const steps = Math.max(1, Math.ceil(Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]) / 8));
          for (let n = i === 1 ? 0 : 1; n <= steps; n++) {
            const p = between(flat[i - 1], flat[i], n / steps);
            if (Math.hypot(...p) < NEAR) piece.push(from(p));
            else end();
          }
        }
        end();
      });
    }
  }
  return kinds;
}

/** Home is pink with a corner in another colour here and there, the gym is the yellow of training, the park is green. */
function paintOf(is: Spot['is'], [lng, lat]: LngLat): Paint {
  const [x, y] = [lng * 1e5, lat * 1e5];
  const dice = chance(Math.round(x), Math.round(y));
  if (dice < 0.36) return PAINT.white;
  if (is === 'gym') return PAINT.amber;
  if (is === 'park') return dice < 0.7 ? PAINT.green : PAINT.white;
  const corner = Math.sin(x / 62 + 1.4 * Math.sin(y / 83)) * Math.cos(y / 57 + Math.sin(x / 91));
  return corner > 0.42 ? PAINT.coral : corner < -0.55 ? PAINT.blue : PAINT.pink;
}

type House = { key: string; rings: Flat[][]; middle: Flat; height: number; paint: Paint; reach: number };

/** The houses around the spots, one by one. The map's own data joins many into one shape. */
function findHouses(buildings: Shape[], spots: Spot[]) {
  const { to, from } = flatten(spots[0].at);
  const middles = spots.map((s) => to(s.at));
  const found: (House & { size: number })[] = [];
  for (const building of buildings) {
    const height = Math.min(24, Math.max(7, Number(building.properties.render_height) || 7));
    for (const polygon of polygonsOf(building)) {
      const rings = polygon.map((ring) => ring.map(to));
      const { area, middle } = measure(rings[0]);
      const far = middles.map((m) => Math.hypot(m[0] - middle[0], m[1] - middle[1]));
      const nearest = far.indexOf(Math.min(...far));
      if (far[nearest] > NEAR * 0.92 || Math.abs(area) < 12) continue;
      const at = from(middle);
      const is = spots[nearest].is;
      found.push({
        key: `${is} ${at.map((n) => n.toFixed(5))}`, rings, middle, height, paint: paintOf(is, at), size: Math.abs(area),
        reach: Math.max(...rings[0].map((p) => Math.hypot(p[0] - middle[0], p[1] - middle[1]))),
      });
    }
  }
  // Neighbouring tiles repeat the houses on their edges, sometimes cut off. The largest copy is kept, as two would flicker.
  const kept: House[] = [];
  for (const house of found.sort((a, b) => b.size - a.size)) {
    if (!kept.some((k) => isInside(house.middle, k.rings[0]))) kept.push(house);
  }
  return kept;
}

function addHouse(mesh: Mesh, { rings, height, paint }: House, fresh: number) {
  const corner = (list: number[], x: number, y: number, z: number, colour: Rgb) => list.push(x, y, z, ...colour, fresh);
  const line = (a: number[], b: number[]) => addLine(mesh, a, b, ink, fresh);

  rings.forEach((ring, r) => {
    // Outlines run one way and holes the other, so that the outside is always on the same side of a wall.
    const turn = measure(ring).area > 0 === (r === 0) ? ring : [...ring].reverse();
    const count = turn.length - 1;
    for (let i = 0; i < count; i++) {
      const [a, b, c] = [turn[i], turn[i + 1], turn[(i + 2) % count || 0]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const long = Math.hypot(dx, dy);
      if (long < 0.05) continue;
      line([...a, height], [...b, height]);
      // Walls and corners at the back are never seen: the map does not turn.
      const [nx, ny] = [dy / long, -dx / long];
      const seen = away(nx, ny) < 0.35;
      const [ex, ey] = [c[0] - b[0], c[1] - b[1]];
      const bend = Math.abs(Math.atan2(dx * ey - dy * ex, dx * ex + dy * ey));
      if (bend > 0.4) line([...b, 0], [...b, height]);
      if (!seen) continue;
      line([...a, 0], [...b, 0]);

      const wall = toRight(nx, ny) > 0 ? paint.light : paint.shade;
      for (const [p, z] of [[a, 0], [b, 0], [b, height], [a, 0], [b, height], [a, height]] as const) corner(mesh.walls, p[0], p[1], z, wall);

      const across = Math.floor((long - 1.2) / 3.2);
      const floors = Math.max(1, Math.round((height - 0.8) / 3.3));
      const glass = mix(wall, ink, 0.62);
      for (let w = 0; w < across; w++) {
        const middle = ((w + 0.5) / across) * (long - 1.2) + 0.6;
        const [x0, y0] = [a[0] + (dx / long) * (middle - 0.75), a[1] + (dy / long) * (middle - 0.75)];
        const [x1, y1] = [x0 + (dx / long) * 1.5, y0 + (dy / long) * 1.5];
        for (let f = 0; f < floors; f++) {
          const low = ((f + 0.5) / floors) * (height - 0.8) + 0.4 - 0.7;
          for (const [x, y, z] of [[x0, y0, low], [x1, y1, low], [x1, y1, low + 1.4], [x0, y0, low], [x1, y1, low + 1.4], [x0, y0, low + 1.4]]) {
            corner(mesh.windows, x, y, z, glass);
          }
        }
      }
    }
  });

  const points = rings.flatMap((ring) => ring.slice(0, -1));
  const holes: number[] = [];
  rings.slice(0, -1).reduce((sum, ring) => { holes.push(sum + ring.length - 1); return sum + ring.length - 1; }, 0);
  for (const i of earcut(points.flat(), holes)) corner(mesh.walls, points[i][0], points[i][1], height, paint.roof);
}

function addLine(mesh: Mesh, a: number[], b: number[], colour: Rgb, fresh: number) {
  const end = (p: number[], q: number[], side: number) => mesh.lines.push(...p, ...q, side, ...colour, fresh);
  end(a, b, 1); end(a, b, -1); end(b, a, -1);
  end(a, b, -1); end(b, a, -1); end(b, a, 1);
}

type Tree = { key: string; at: Flat; coloured: boolean; dice: number };

/** Trees in the parks, and between the houses near the spots. Those in a park that is not coloured in are outlines. */
function findTrees(shapes: Shapes, spots: Spot[], houses: House[], nearParks: Shape[]) {
  const { to, from } = flatten(spots[0].at);
  const middles = spots.map((s) => to(s.at));
  const roads = nearStreets(shapes.streets, spots);
  const streets = [...roads.main.map((line) => ({ line: line.map(to), room: 8.5 })), ...roads.minor.map((line) => ({ line: line.map(to), room: 4 }))]
    .map((s) => ({ ...s, x: Math.min(...s.line.map((p) => p[0])), y: Math.min(...s.line.map((p) => p[1])), X: Math.max(...s.line.map((p) => p[0])), Y: Math.max(...s.line.map((p) => p[1])) }));

  // The places a tree can be are the same for any view of the map.
  const lat = GAP / 111_320;
  const lng = lat / Math.cos((Math.round(spots[0].at[1]) * Math.PI) / 180);
  const trees = new Map<string, Tree>();
  function visit(x0: number, y0: number, x1: number, y1: number, pick: (at: Flat, dice: number) => boolean | null) {
    const [low, high] = [from([x0, y0]), from([x1, y1])];
    for (let i = Math.floor(low[0] / lng); i <= high[0] / lng; i++) {
      for (let j = Math.floor(low[1] / lat); j <= high[1] / lat; j++) {
        const key = `${i} ${j}`;
        if (trees.has(key) || trees.size >= MOST_TREES) continue;
        // Kept small, as the sine loses its detail in large numbers.
        const [a, b] = [i % 997, j % 997];
        const at = to([(i + 0.15 + 0.7 * chance(a, b, 1)) * lng, (j + 0.15 + 0.7 * chance(a, b, 2)) * lat]);
        const coloured = pick(at, chance(a, b, 3));
        if (coloured !== null) trees.set(key, { key, at, coloured, dice: chance(a, b, 4) });
      }
    }
  }
  const isFree = (at: Flat) =>
    !houses.some((h) => Math.hypot(at[0] - h.middle[0], at[1] - h.middle[1]) < h.reach + 1.5 && (isInside(at, h.rings[0]) || off(at, h.rings[0]) < 1.2))
    && !streets.some((s) => at[0] > s.x - s.room && at[0] < s.X + s.room && at[1] > s.y - s.room && at[1] < s.Y + s.room && off(at, s.line) < s.room);
  const ponds = shapes.water.flatMap(polygonsOf).map(([ring]) => ring.map(to));
  const isDry = (at: Flat) => !ponds.some((ring) => isInside(at, ring));

  for (const [x, y] of middles) {
    visit(x - NEAR, y - NEAR, x + NEAR, y + NEAR, (at, dice) =>
      (dice < 0.6 && Math.hypot(at[0] - x, at[1] - y) < NEAR * 0.93 && Math.hypot(at[0] - x, at[1] - y) > 9 && isFree(at) && isDry(at) ? true : null));
  }
  // The closest parks first, as there is a limit.
  const others = shapes.parks.map((park) => ({ park, far: Math.min(...polygonsOf(park).map(([ring]) => Math.hypot(...to(ring[0])))) }))
    .sort((a, b) => a.far - b.far).map(({ park }) => park);
  for (const park of [...nearParks, ...others]) {
    const coloured = nearParks.includes(park);
    for (const [outline] of polygonsOf(park)) {
      const ring = outline.map(to);
      const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
      visit(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (at, dice) =>
        (dice < 0.75 && isInside(at, ring) && off(at, ring) > 3 && isFree(at) && isDry(at) ? coloured : null));
    }
  }
  return [...trees.values()];
}

function addTree(mesh: Mesh, { at, coloured, dice }: Tree, fresh: number) {
  const radius = 2.3 + dice * 0.8;
  const high = 3.4 + radius;
  const { fill, shade } = !coloured ? { fill: white, shade: white } : dice * 97 % 1 < 0.16 ? BLOSSOM : LEAVES;
  const edge = coloured ? ink : pale;
  addLine(mesh, [...at, 0], [...at, high - radius * 0.6], edge, fresh);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) mesh.crowns.push(...at, high, x, y, radius, ...fill, ...shade, ...edge, fresh);
}

/** Everything that stands on the streets. What is not in `known` is new, and `known` is brought up to date. */
export function standing(shapes: Shapes, nearParks: Shape[], spots: Spot[], known: Set<string>): Mesh {
  const mesh: Mesh = { origin: spots[0].at, walls: [], windows: [], lines: [], crowns: [] };
  const houses = findHouses(shapes.buildings, spots);
  // The crowns have soft edges, so those at the back have to be drawn first.
  const trees = findTrees(shapes, spots, houses, nearParks).sort((a, b) => away(...b.at) - away(...a.at));
  const now = new Set<string>();
  const isNew = (key: string) => {
    now.add(key);
    return known.has(key) ? 0 : 1;
  };
  for (const house of houses) addHouse(mesh, house, isNew(house.key));
  for (const tree of trees) addTree(mesh, tree, isNew(`tree ${tree.key} ${tree.coloured}`));
  known.clear();
  for (const key of now) known.add(key);
  return mesh;
}
