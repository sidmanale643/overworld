import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { flatten, type LngLat, type Shape } from './geo';

/* The OpenStreetMap data behind the map, read directly. The map only gives what is on the screen, and leaves out small
   streets and places when it is zoomed out. The browser shares the files with the map, so they load once. */

export const TILES = 'https://tiles.openfreemap.org/planet';
/** The most detailed tiles there are. */
const ZOOM = 14;
const LAYERS = ['building', 'landcover', 'poi', 'transportation', 'water'] as const;
export type Area = Record<(typeof LAYERS)[number], Shape[]>;

let address: Promise<string> | null = null;
function tileAddress() {
  address ??= fetch(TILES).then(async (r) => {
    if (!r.ok) throw new Error(`Map data: ${r.status}`);
    return (await r.json()).tiles[0] as string;
  });
  // A failure is not kept, so that trying again asks again.
  address.catch(() => { address = null; });
  return address;
}

function tileAt([lng, lat]: LngLat) {
  const n = 2 ** ZOOM;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: Math.floor(((lng + 180) / 360) * n), y: Math.floor((0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * n) };
}

/** Everything within `radius` metres, and some beyond it. */
export async function loadArea(at: LngLat, radius: number, signal: AbortSignal): Promise<Area> {
  const template = await tileAddress();
  const { from } = flatten(at);
  const low = tileAt(from([-radius, radius]));
  const high = tileAt(from([radius, -radius]));
  const area: Area = { building: [], landcover: [], poi: [], transportation: [], water: [] };
  const jobs: Promise<void>[] = [];
  for (let x = low.x; x <= high.x; x++) {
    for (let y = low.y; y <= high.y; y++) {
      const url = template.replace('{z}', `${ZOOM}`).replace('{x}', `${x}`).replace('{y}', `${y}`);
      jobs.push(fetch(url, { signal }).then(async (r) => {
        if (!r.ok) throw new Error(`Map data: ${r.status}`);
        const { layers } = new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer())));
        for (const name of LAYERS) {
          for (let i = 0; i < (layers[name]?.length ?? 0); i++) area[name].push(layers[name].feature(i).toGeoJSON(x, y, ZOOM) as Shape);
        }
      }));
    }
  }
  await Promise.all(jobs);
  return area;
}
