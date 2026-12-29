import { along, between, flatten, linesOf, type Flat, type LngLat, type Shape } from './geo';

/** Not for walking, or not a street. */
const SKIP = ['motorway', 'rail', 'transit', 'ferry', 'aerialway'];
/** Streets that end this close to another one meet it, in metres. */
const TOUCH = 2.5;
const CELL = 60;

type Segment = { a: Flat; b: Flat; bridge: boolean; cuts: number[] };
export type Route = { path: LngLat[]; metres: number };

const far = (a: Flat, b: Flat) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Where two segments cross, as how far along the first one. */
function crossing(p: Segment, q: Segment) {
  const [rx, ry] = [p.b[0] - p.a[0], p.b[1] - p.a[1]];
  const [sx, sy] = [q.b[0] - q.a[0], q.b[1] - q.a[1]];
  const d = rx * sy - ry * sx;
  if (Math.abs(d) < 1e-9) return null;
  const [cx, cy] = [q.a[0] - p.a[0], q.a[1] - p.a[1]];
  const t = (cx * sy - cy * sx) / d;
  const u = (cx * ry - cy * rx) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}

/**
 * The shortest walk along the streets from one place to each of the others, or null where the streets do not connect.
 * The map data is made for drawing: it does not say which streets meet, so that is worked out from where they touch.
 */
export function routes(streets: Shape[], start: LngLat, ends: LngLat[], radius: number): (Route | null)[] {
  const { to, from } = flatten(start);
  const segments: Segment[] = [];
  for (const street of streets) {
    const p = street.properties;
    if (SKIP.includes(p.class) || p.subclass === 'platform' || p.brunnel === 'tunnel') continue;
    for (const line of linesOf(street)) {
      const flat = line.map(to);
      for (let i = 1; i < flat.length; i++) {
        const [a, b] = [flat[i - 1], flat[i]];
        const near = between(a, b, along([0, 0], a, b));
        if (Math.hypot(...near) < radius && far(a, b) > 0.01) segments.push({ a, b, bridge: p.brunnel === 'bridge', cuts: [0, 1] });
      }
    }
  }
  if (!segments.length) return ends.map(() => null);

  // Segments are only compared with those in the same squares.
  const squares = new Map<string, number[]>();
  segments.forEach(({ a, b }, i) => {
    const [x0, x1] = [Math.min(a[0], b[0]) - TOUCH, Math.max(a[0], b[0]) + TOUCH].map((n) => Math.floor(n / CELL));
    const [y0, y1] = [Math.min(a[1], b[1]) - TOUCH, Math.max(a[1], b[1]) + TOUCH].map((n) => Math.floor(n / CELL));
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const key = `${x},${y}`;
        const square = squares.get(key);
        if (square) square.push(i);
        else squares.set(key, [i]);
      }
    }
  });
  for (const square of squares.values()) {
    for (const i of square) {
      for (const j of square) {
        if (i === j) continue;
        const [p, q] = [segments[i], segments[j]];
        for (const end of [q.a, q.b]) {
          const t = along(end, p.a, p.b);
          if (far(end, between(p.a, p.b, t)) < TOUCH) p.cuts.push(t);
        }
        // A bridge crosses over the street below it.
        const t = p.bridge || q.bridge ? null : crossing(p, q);
        if (t !== null) p.cuts.push(t);
      }
    }
  }

  // Each place joins the nearest street.
  const joins = [[0, 0] as Flat, ...ends.map(to)].map((place) => {
    let best = { segment: segments[0], t: 0, metres: Infinity };
    for (const segment of segments) {
      const t = along(place, segment.a, segment.b);
      const metres = far(place, between(segment.a, segment.b, t));
      if (metres < best.metres) best = { segment, t, metres };
    }
    best.segment.cuts.push(best.t);
    return { place, on: between(best.segment.a, best.segment.b, best.t) };
  });

  const nodes: Flat[] = [];
  const links: [number, number][][] = [];
  const spots = new Map<string, number[]>();
  function nodeAt(p: Flat) {
    const [cx, cy] = [Math.floor(p[0] / TOUCH), Math.floor(p[1] / TOUCH)];
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        for (const n of spots.get(`${x},${y}`) ?? []) if (far(nodes[n], p) < TOUCH) return n;
      }
    }
    const key = `${cx},${cy}`;
    spots.set(key, [...(spots.get(key) ?? []), nodes.length]);
    links.push([]);
    return nodes.push(p) - 1;
  }
  for (const { a, b, cuts } of segments) {
    const stops = [...new Set(cuts)].sort((m, n) => m - n).map((t) => nodeAt(between(a, b, t)));
    for (let i = 1; i < stops.length; i++) {
      const [m, n] = [stops[i - 1], stops[i]];
      if (m === n) continue;
      const metres = far(nodes[m], nodes[n]);
      links[m].push([n, metres]);
      links[n].push([m, metres]);
    }
  }

  // Dijkstra's algorithm, from the start to everywhere.
  const [first, ...last] = joins.map((j) => nodeAt(j.on));
  const metres = nodes.map(() => Infinity);
  const before = nodes.map(() => -1);
  const open = new Set([first]);
  metres[first] = 0;
  while (open.size) {
    let now = -1;
    for (const n of open) if (now < 0 || metres[n] < metres[now]) now = n;
    open.delete(now);
    for (const [next, length] of links[now]) {
      if (metres[now] + length >= metres[next]) continue;
      metres[next] = metres[now] + length;
      before[next] = now;
      open.add(next);
    }
  }

  return last.map((end, i) => {
    if (metres[end] === Infinity) return null;
    const path: Flat[] = [joins[i + 1].place];
    for (let n = end; n >= 0; n = before[n]) path.push(nodes[n]);
    path.push([0, 0]);
    path.reverse();
    return { path: path.map(from), metres: path.slice(1).reduce((sum, p, n) => sum + far(path[n], p), 0) };
  });
}

/** The place a share of the way along a path, from 0 to 1. */
export function pointAt(path: LngLat[], share: number): LngLat {
  const { to, from } = flatten(path[0]);
  const flat = path.map(to);
  const lengths = flat.slice(1).map((p, i) => far(flat[i], p));
  let left = lengths.reduce((a, b) => a + b, 0) * share;
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) return from(between(flat[i], flat[i + 1], left / (lengths[i] || 1)));
    left -= lengths[i];
  }
  return path[path.length - 1];
}

/** Paving stones along a path, like the spaces of a board game. `walked` of them, from 0 to 1, are coloured in. */
export function spaces(path: LngLat[], metres: number, walked: number) {
  const count = Math.round(Math.min(30, Math.max(6, metres / 14)));
  const { to, from } = flatten(path[0]);
  const long = (metres / count) * 0.32;
  const wide = Math.min(6.5, Math.max(3.5, long * 0.8));
  const features = Array.from({ length: count }, (_, i) => {
    const share = (i + 0.5) / count;
    const at = to(pointAt(path, share));
    const [bx, by] = to(pointAt(path, Math.max(0, share - 0.2 / count)));
    const [ax, ay] = to(pointAt(path, Math.min(1, share + 0.2 / count)));
    const size = Math.hypot(ax - bx, ay - by) || 1;
    const [ux, uy] = [(ax - bx) / size, (ay - by) / size];
    const corner = (l: number, w: number) => from([at[0] + ux * l - uy * w, at[1] + uy * l + ux * w]);
    const first = corner(-long, -wide);
    return {
      type: 'Feature' as const,
      properties: { walked: (i + 1) / count <= walked + 1e-6 },
      geometry: { type: 'Polygon' as const, coordinates: [[first, corner(long, -wide), corner(long, wide), corner(-long, wide), first]] },
    };
  });
  return { type: 'FeatureCollection' as const, features };
}
