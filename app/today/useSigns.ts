import type { Map as StreetMap } from 'maplibre-gl';
import { useEffect, type RefObject } from 'react';
import type { LngLat } from '../map/geo';

type Box = { left: number; top: number; right: number; bottom: number };
type Placed = { sign: RefObject<HTMLDivElement | null>; at?: LngLat };

const meet = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Keeps the signs readable as the map moves. A label points away from the figure unless the other side, or above the sign, has more room.
 * The first sign always shows. A later one loses its label, or all of it, where it would cover an earlier one.
 */
export function useSigns(map: StreetMap | null | undefined, clear: RefObject<HTMLElement | null>, zoom: RefObject<HTMLElement | null>, size: number, you: LngLat, signs: Placed[]) {
  const key = JSON.stringify([you, signs.map((sign) => sign.at)]);
  useEffect(() => {
    if (!map) return;
    const m = size;
    const shown = signs.flatMap(({ sign, at }) => (sign.current && at ? [{ el: sign.current, label: sign.current.querySelector('p')!, at }] : []));

    function arrange() {
      const area = clear.current;
      const buttons = zoom.current;
      if (!area || !buttons) return;
      const figure = map!.project(you);
      const body: Box = { left: figure.x - 30 * m, right: figure.x + 30 * m, top: figure.y - 104 * m, bottom: figure.y + 21 * m };
      // Beside the quests, the map fades in over its first stretch.
      const start = area.offsetLeft + (area.offsetLeft > 0 ? 100 : 0);
      const taken: Box[] = [];
      for (const { el, label, at } of shown) {
        const { x, y } = map!.project(at);
        const disc: Box = { left: x - 31 * m, right: x + 31 * m, top: y - 100 * m, bottom: y };
        const middle = y - 69 * m;
        const half = label.offsetHeight / 2;
        // Lower down, the zoom buttons are in the way.
        const edge = middle + half > buttons.offsetTop ? buttons.offsetLeft : area.offsetLeft + area.offsetWidth;
        const [best] = (x < figure.x ? (['left', 'right', 'top'] as const) : (['right', 'left', 'top'] as const)).map((side) => {
          const near = 40 * m;
          const far = near + label.offsetWidth;
          const box: Box = side === 'top' ? { left: x - label.offsetWidth / 2, right: x + label.offsetWidth / 2, top: y - 104 * m - 2 * half, bottom: y - 104 * m } : { left: side === 'left' ? x - far : x + near, right: side === 'left' ? x - near : x + far, top: middle - half, bottom: middle + half };
          const covers = taken.some((other) => meet(box, other));
          const cut = box.left < start || box.right > edge || box.top < area.offsetTop;
          return { side, box, covers, cost: (covers ? 4 : 0) + (cut ? 2 : 0) + (meet(box, body) ? 1 : 0) };
        }).sort((a, b) => a.cost - b.cost);
        const hidden = taken.some((other) => meet(disc, other));
        el.style.visibility = hidden ? 'hidden' : '';
        label.style.visibility = hidden || best.covers ? 'hidden' : '';
        label.dataset.side = best.side;
        if (hidden) continue;
        taken.push(disc);
        if (!best.covers) taken.push(best.box);
      }
    }

    arrange();
    map.on('move', arrange);
    // A label has no width until it is on the map.
    const watch = new ResizeObserver(arrange);
    shown.forEach(({ label }) => watch.observe(label));
    return () => {
      map.off('move', arrange);
      watch.disconnect();
    };
  }, [map, clear, zoom, size, key, signs[0]?.sign]);
}
