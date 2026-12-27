/* Places from OpenStreetMap through the Overpass API. Overpass answers with every place of a kind within a radius, where
   the map tiles only give what is on the screen and in less detail when zoomed out. The browser asks this app's route,
   which asks Overpass. The module stands alone, so it can be used before the rest of the map is there. */

/** Longitude, then latitude: the order the map uses. */
export type LngLat = [number, number];

/** The parts of an Overpass element this app reads. Nodes have `lat` and `lon`; ways and relations have `center` when the query ends with `out center`. */
export type Element = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export type Answer = { elements: Element[] };

/** The kinds of place the app asks for, each as one tag in OpenStreetMap. */
const KINDS = {
  gym: { tag: 'leisure', is: 'fitness_centre' },
  park: { tag: 'leisure', is: 'park' },
  playground: { tag: 'leisure', is: 'playground' },
  supermarket: { tag: 'shop', is: 'supermarket' },
  cafe: { tag: 'amenity', is: 'cafe' },
  pharmacy: { tag: 'amenity', is: 'pharmacy' },
} as const;
export type PoiKind = keyof typeof KINDS;

/** A named place on the map. */
export type Poi = { at: LngLat; name: string; kind: PoiKind; tags: Record<string, string> };

/** The widest circle asked about, in metres. Bigger ones take Overpass longer and return more than a map can show. */
export const MOST_RADIUS = 5_000;

const METRES_PER_DEGREE = 111_320;
const round = (n: number) => Number(n.toFixed(6));

/** Metres from `a` to `b`, near enough for sorting. */
function apart([lngA, latA]: LngLat, [lngB, latB]: LngLat) {
  const across = METRES_PER_DEGREE * Math.cos(((latA + latB) / 2 * Math.PI) / 180);
  return Math.hypot((lngB - lngA) * across, (latB - latA) * METRES_PER_DEGREE);
}

/** The name in the person's language where the map has it, else the local name. */
const nameOf = (tags: Record<string, string>) => tags['name:en'] ?? tags['name:latin'] ?? tags.name;

/** The query for every kind in `kinds` within `radius` metres of `at`. */
export function nearbyQuery(at: LngLat, radius: number, kinds: PoiKind[]): string {
  const [lng, lat] = at;
  const around = `(around:${Math.round(Math.min(Math.max(radius, 1), MOST_RADIUS))},${round(lat)},${round(lng)})`;
  const filters = kinds.map((kind) => `nwr["${KINDS[kind].tag}"="${KINDS[kind].is}"]${around};`).join('\n  ');
  return `[out:json][timeout:25];\n(\n  ${filters}\n);\nout center;`;
}

/** Sends a query in Overpass QL to this app's Overpass route and returns its JSON answer. The query must ask for JSON: `[out:json]`. */
export async function askOverpass(query: string, signal: AbortSignal): Promise<Answer> {
  const response = await fetch('/api/overpass', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
    signal,
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok) throw new Error(answer?.error ?? `Overpass: ${response.status}`);
  if (!answer || !Array.isArray(answer.elements)) throw new Error('Overpass answered with something unexpected');
  return answer as Answer;
}

function atOf(element: Element): LngLat | null {
  const lat = element.type === 'node' ? element.lat : element.center?.lat;
  const lng = element.type === 'node' ? element.lon : element.center?.lon;
  return typeof lat === 'number' && typeof lng === 'number' ? [lng, lat] : null;
}

function kindOf(tags: Record<string, string>): PoiKind | null {
  for (const kind of Object.keys(KINDS) as PoiKind[]) {
    const { tag, is } = KINDS[kind];
    if (tags[tag] === is) return kind;
  }
  return null;
}

/** The named places in an Overpass answer, nearest first, without copies that match more than one kind. */
export function placesIn(answer: Answer, at: LngLat): Poi[] {
  const seen = new Set<string>();
  const places: Poi[] = [];
  for (const element of answer.elements) {
    const key = `${element.type}/${element.id}`;
    const tags = element.tags;
    const place = atOf(element);
    const name = tags && nameOf(tags);
    const kind = tags && kindOf(tags);
    if (seen.has(key) || !tags || !place || !name || !kind) continue;
    seen.add(key);
    places.push({ at: place, name, kind, tags });
  }
  return places.sort((a, b) => apart(at, a.at) - apart(at, b.at));
}

/** Named places of `kinds` within `radius` metres of `at`, nearest first. */
export async function findPlaces(at: LngLat, radius: number, kinds: PoiKind[], signal: AbortSignal): Promise<Poi[]> {
  if (!kinds.length) return [];
  return placesIn(await askOverpass(nearbyQuery(at, radius, kinds), signal), at);
}
