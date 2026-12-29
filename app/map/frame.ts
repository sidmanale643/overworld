import type { Map as StreetMap } from 'maplibre-gl';
import type { LngLat } from './geo';
import { TILT, TURN } from './look';

/** Something that has to be in view: a place, and the pixels its marker takes up around it. */
export type Thing = { at: LngLat; left: number; top: number; right: number; bottom: number };

const MOST = 16.8;
const LEAST = 11;

export type Pad = { left: number; top: number; right: number; bottom: number };

/** The closest view that shows every thing inside `clear`, at least `pad` from its edges. The map itself ends up where it was. */
export function viewOf(map: StreetMap, clear: HTMLElement, things: Thing[], pad: Pad) {
  const was = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
  const area = {
    left: clear.offsetLeft + pad.left, top: clear.offsetTop + pad.top,
    right: clear.offsetLeft + clear.offsetWidth - pad.right, bottom: clear.offsetTop + clear.offsetHeight - pad.bottom,
  };
  const look = { pitch: TILT, bearing: TURN };
  let center = { lng: things[0].at[0], lat: things[0].at[1] };
  let zoom = MOST;
  for (; zoom > LEAST; zoom -= 0.1) {
    let fits = false;
    // The streets lean away, so moving the map changes how far apart things are. A few rounds settle it.
    for (let i = 0; i < 4; i++) {
      map.jumpTo({ center, zoom, ...look });
      const spots = things.map((t) => ({ ...t, ...map.project(t.at) }));
      const box = {
        left: Math.min(...spots.map((t) => t.x - t.left)), right: Math.max(...spots.map((t) => t.x + t.right)),
        top: Math.min(...spots.map((t) => t.y - t.top)), bottom: Math.max(...spots.map((t) => t.y + t.bottom)),
      };
      fits = box.left >= area.left && box.right <= area.right && box.top >= area.top && box.bottom <= area.bottom;
      const middle = map.project(center);
      const off = { x: (box.left + box.right - area.left - area.right) / 2, y: (box.top + box.bottom - area.top - area.bottom) / 2 };
      if (fits && Math.hypot(off.x, off.y) < 12) break;
      center = map.unproject([middle.x + off.x, middle.y + off.y]);
    }
    if (fits) break;
  }
  map.jumpTo(was);
  return { center, zoom, ...look };
}
