import type { Map as StreetMap, Marker } from 'maplibre-gl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { LngLat } from './geo';

/** Keeps its children on a place on the map. Their top left corner is the place itself. `front` puts them over the others. */
export function OnMap({ map, at, front, children }: { map: StreetMap; at: LngLat; front?: boolean; children: ReactNode }) {
  const [holder] = useState(() => {
    const div = document.createElement('div');
    div.style.cssText = `width: 0; height: 0; z-index: ${front ? 1 : 0}`;
    return div;
  });
  const marker = useRef<Marker | null>(null);
  const place = useRef(at);

  useEffect(() => {
    let gone = false;
    // The map has already loaded this.
    import('maplibre-gl').then(({ Marker }) => {
      if (gone) return;
      marker.current = new Marker({ element: holder, anchor: 'top-left' }).setLngLat(place.current).addTo(map);
      // It is given a name and a role for a pin that can be pressed, which this is not.
      holder.removeAttribute('aria-label');
      holder.removeAttribute('role');
      holder.removeAttribute('tabindex');
    });
    return () => {
      gone = true;
      marker.current?.remove();
      marker.current = null;
    };
  }, [map, holder]);

  const [lng, lat] = at;
  useEffect(() => {
    place.current = [lng, lat];
    marker.current?.setLngLat([lng, lat]);
  }, [lng, lat]);

  return createPortal(children, holder);
}
