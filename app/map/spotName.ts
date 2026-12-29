import type { Map as StreetMap } from 'maplibre-gl';
import { along, between, flatten, linesOf, nameOf, type LngLat } from './geo';
import { SOURCE } from './mapStyle';

const AREAS = ['neighbourhood', 'quarter', 'suburb', 'village', 'town'];
const STREET_WITHIN = 80;
const AREA_WITHIN = 2000;

type Named = { name: string; metres: number };

/** Names the spot from the map that is already loaded, so the exact place goes to no address service. */
export function spotName(map: StreetMap, at: LngLat): string | null {
  const { to } = flatten(at);

  /** Metres from the spot to the nearest part of a line. */
  function toLine(line: number[][]) {
    const flat = line.map(to);
    return Math.min(...flat.slice(1).map((b, i) => Math.hypot(...between(flat[i], b, along([0, 0], flat[i], b)))));
  }

  let street: Named | null = null;
  for (const shape of map.querySourceFeatures(SOURCE, { sourceLayer: 'transportation_name' })) {
    const name = nameOf(shape.properties);
    const metres = Math.min(...linesOf(shape).map(toLine));
    if (name && metres < (street?.metres ?? STREET_WITHIN)) street = { name, metres };
  }

  let area: Named | null = null;
  for (const { geometry: g, properties } of map.querySourceFeatures(SOURCE, { sourceLayer: 'place' })) {
    const name = nameOf(properties);
    if (!name || g.type !== 'Point' || !AREAS.includes(properties.class)) continue;
    const metres = Math.hypot(...to(g.coordinates));
    if (metres < (area?.metres ?? AREA_WITHIN)) area = { name, metres };
  }

  return [street?.name, area?.name].filter(Boolean).join(', ') || null;
}
