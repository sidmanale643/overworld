import type { GeoJSONSource, Map as StreetMap } from 'maplibre-gl';
import { flatten, polygonsOf, type Flat, type LngLat, type Shape } from './geo';
import { HouseLayer } from './houseLayer';
import { NEAR, isInside, nearStreets, off, standing, type Shapes, type Spot } from './houses';

export type { Shapes, Spot } from './houses';

/** Clear until `colourIn`. */
const COLOURED = [
  ['near-ground', 'line-opacity'], ['near-areas', 'fill-opacity'], ['near-minor-edge', 'line-opacity'], ['near-main-edge', 'line-opacity'],
] as const;

/** The houses of each map, and what is standing there already. */
const layers = new WeakMap<StreetMap, { layer: HouseLayer; known: Set<string> }>();

/** Makes room for the houses, which stand in front of the street names. Also after the browser has thrown the drawing away and starts it again. */
export function addHouses(map: StreetMap) {
  if (map.getLayer('near-houses')) return;
  const { layer } = layers.get(map) ?? { layer: new HouseLayer() };
  if (!layers.has(map)) layers.set(map, { layer, known: new Set() });
  map.addLayer(layer, 'area-names');
}

const collect = <T>(features: T[]) => ({ type: 'FeatureCollection' as const, features });
const lines = (some: LngLat[][], properties: Record<string, unknown>) =>
  some.map((coordinates) => ({ type: 'Feature' as const, properties, geometry: { type: 'LineString' as const, coordinates } }));

/** Ground coloured in with a felt tip: strokes next to each other, which do not all stop at the same place. */
function strokes({ at }: Spot) {
  const { from } = flatten(at);
  const [ux, uy] = [Math.cos(0.45), Math.sin(0.45)];
  const step = 5;
  const all: LngLat[][] = [];
  for (let side = -NEAR + step; side < NEAR; side += step) {
    const n = side / step;
    const half = Math.sqrt(NEAR ** 2 - side ** 2);
    const end = (way: number) => way * Math.max(6, half + 9 * Math.sin(n * 2.3 + way) + 7 * Math.sin(n * 5.1 + way * 2) - 6);
    all.push([-1, 1].map((way) => from([ux * end(way) - uy * side, uy * end(way) + ux * side])));
  }
  // How wide a stroke of 7.5 metres is at zoom 0. The map doubles it with every step closer.
  const width = (7.5 * 512) / (40_075_017 * Math.cos((at[1] * Math.PI) / 180));
  return lines(all, { width });
}

/** The parks and water that reach into the coloured part. */
function near(shapes: Shape[], spots: Spot[]) {
  const flats = spots.map((s) => flatten(s.at).to);
  return shapes.filter((shape) => polygonsOf(shape).some(([ring]) => flats.some((to) => {
    const flat = ring.map(to);
    return isInside([0, 0], flat) || off([0, 0] as Flat, flat) < NEAR * 0.8;
  })));
}

export const isPark = ({ properties: p }: Shape) => p.subclass === 'park' || p.subclass === 'garden';

/** Colours in the streets around each spot. */
export function colourIn(map: StreetMap, spots: Spot[], shapes: Shapes) {
  const set = (source: string, features: unknown[]) => map.getSource<GeoJSONSource>(source)?.setData(collect(features) as Parameters<GeoJSONSource['setData']>[0]);
  const parks = near(shapes.parks, spots);
  const areas = (some: Shape[], colour: string) => some.map(({ geometry }) => ({ type: 'Feature' as const, properties: { colour }, geometry }));
  const streets = nearStreets(shapes.streets, spots);
  set('near-ground', spots.flatMap(strokes));
  set('near-areas', [...areas(parks, '#7FD69A'), ...areas(near(shapes.water, spots), '#8CCBFA')]);
  set('near-streets', [...lines(streets.main, { main: true }), ...lines(streets.minor, { main: false })]);
  const houses = layers.get(map);
  houses?.layer.show(standing(shapes, parks, spots, houses.known));
  for (const [layer, property] of COLOURED) map.setPaintProperty(layer, property, 1);
}

export function uncolour(map: StreetMap) {
  const houses = layers.get(map);
  houses?.layer.hide();
  houses?.known.clear();
  for (const [layer, property] of COLOURED) map.setPaintProperty(layer, property, 0);
}
