/** Longitude, then latitude: the order the map uses. */
export type LngLat = [number, number];
/** Metres east and north of a place. */
export type Flat = [number, number];

const METRES_PER_DEGREE = 111_320;

/** Turns places near `origin` into metres from it, and back. */
export function flatten([lng, lat]: LngLat) {
  const across = METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  return {
    to: (p: number[]): Flat => [(p[0] - lng) * across, (p[1] - lat) * METRES_PER_DEGREE],
    from: ([x, y]: Flat): LngLat => [lng + x / across, lat + y / METRES_PER_DEGREE],
  };
}

export const apart = (a: LngLat, b: LngLat) => Math.hypot(...flatten(a).to(b));

/** How far along the segment from a to b the point nearest to p is, from 0 to 1. */
export function along(p: Flat, a: Flat, b: Flat) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
}
export const between = (a: Flat, b: Flat, t: number): Flat => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A thing from the map data. The map and the tiles both give these. */
export type Shape = { geometry: { type: string; coordinates?: any }; properties: Record<string, any> };

export const nameOf = (p: Record<string, any>) => (p['name:en'] ?? p['name:latin'] ?? p.name) as string | undefined;

export function linesOf({ geometry: g }: Shape): number[][][] {
  return g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
}
export function polygonsOf({ geometry: g }: Shape): number[][][][] {
  return g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
}
