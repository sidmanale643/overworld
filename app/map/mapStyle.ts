import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from 'maplibre-gl';
import { INK, LINE, SOFT } from './colours';
import { TILES } from './tiles';

/** Water that is not coloured in: the shade of a white house. */
const WASH = '#F1F0FA';
/** The larger streets away from the coloured part. */
const FAINT = '#A3A1C8';

export const SOURCE = 'streets';

const name: ExpressionSpecification = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
const width = (at13: number, at18: number): ExpressionSpecification =>
  ['interpolate', ['exponential', 1.6], ['zoom'], 11, at13 / 3, 13, at13, 18, at18];

const MAIN: FilterSpecification = ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false];
const MINOR: FilterSpecification = ['match', ['get', 'class'], ['minor', 'service', 'busway'], true, false];

/**
 * The streets as ink outlines on white. `font` is the page's own font, which the browser draws the labels with.
 * Borders are left out on purpose: which ones to draw is disputed.
 */
export function mapStyle(font: string): StyleSpecification {
  const fade = { duration: 500, delay: 0 };
  const label = { 'text-font': [font], 'text-field': name, 'text-padding': 6 };
  const halo = { 'text-color': SOFT, 'text-halo-color': '#fff', 'text-halo-width': 2 };
  const empty = { type: 'FeatureCollection' as const, features: [] };
  const src = { source: SOURCE } as const;
  return {
    version: 8,
    sources: {
      [SOURCE]: { type: 'vector', url: TILES },
      'near-ground': { type: 'geojson', data: empty },
      'near-areas': { type: 'geojson', data: empty },
      'near-streets': { type: 'geojson', data: empty },
      spaces: { type: 'geojson', data: empty },
    },
    layers: [
      { id: 'paper', type: 'background', paint: { 'background-color': '#fff' } },
      {
        id: 'near-ground', type: 'line', source: 'near-ground', layout: { 'line-cap': 'round' },
        paint: {
          'line-color': '#C9F0CF', 'line-opacity': 0, 'line-opacity-transition': fade,
          'line-width': ['interpolate', ['exponential', 2], ['zoom'], 10, ['*', ['get', 'width'], 2 ** 10], 20, ['*', ['get', 'width'], 2 ** 20]],
        },
      },
      { id: 'wash', type: 'fill', ...src, 'source-layer': 'water', paint: { 'fill-color': WASH } },
      { id: 'near-areas', type: 'fill', source: 'near-areas', paint: { 'fill-color': ['get', 'colour'], 'fill-opacity': 0, 'fill-opacity-transition': fade } },
      { id: 'water', type: 'line', ...src, 'source-layer': 'water', paint: { 'line-color': SOFT, 'line-width': 1.4 } },
      // Lines that follow the shore, as on an old sea chart.
      { id: 'ripple-1', type: 'line', ...src, 'source-layer': 'water', maxzoom: 12, paint: { 'line-color': LINE, 'line-width': 1, 'line-offset': 3.5 } },
      { id: 'ripple-2', type: 'line', ...src, 'source-layer': 'water', maxzoom: 12, paint: { 'line-color': LINE, 'line-width': 0.8, 'line-offset': 6.5, 'line-opacity': 0.6 } },
      { id: 'waterway', type: 'line', ...src, 'source-layer': 'waterway', minzoom: 8, paint: { 'line-color': LINE, 'line-width': 1.2 } },
      { id: 'park', type: 'line', ...src, 'source-layer': 'landcover', minzoom: 13, filter: ['match', ['get', 'subclass'], ['park', 'garden'], true, false], paint: { 'line-color': LINE, 'line-width': 1.5 } },
      { id: 'building', type: 'line', ...src, 'source-layer': 'building', minzoom: 14, paint: { 'line-color': LINE, 'line-width': 1.3 } },
      { id: 'path', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 15, filter: ['==', ['get', 'class'], 'path'], paint: { 'line-color': LINE, 'line-width': 1.3, 'line-dasharray': [3, 3] } },
      { id: 'rail', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 11, filter: ['==', ['get', 'class'], 'rail'], paint: { 'line-color': LINE, 'line-width': 2.5, 'line-dasharray': [1, 1.5] } },
      { id: 'minor-edge', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 12.5, filter: MINOR, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': LINE, 'line-width': width(1.5, 24) } },
      { id: 'main-edge', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 6, filter: MAIN, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['interpolate', ['linear'], ['zoom'], 12, LINE, 14, FAINT], 'line-width': width(4.5, 44) } },
      { id: 'near-minor-edge', type: 'line', source: 'near-streets', filter: ['!', ['get', 'main']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': INK, 'line-width': width(1.5, 24), 'line-opacity': 0, 'line-opacity-transition': fade } },
      { id: 'near-main-edge', type: 'line', source: 'near-streets', filter: ['get', 'main'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': INK, 'line-width': width(4.5, 44), 'line-opacity': 0, 'line-opacity-transition': fade } },
      { id: 'minor', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 13.5, filter: MINOR, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': width(0.4, 20.5) } },
      { id: 'main', type: 'line', ...src, 'source-layer': 'transportation', minzoom: 11, filter: MAIN, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': width(2.2, 39.5) } },
      { id: 'spaces', type: 'fill', source: 'spaces', paint: { 'fill-color': ['case', ['get', 'walked'], '#FFB21E', '#fff'] } },
      { id: 'spaces-edge', type: 'line', source: 'spaces', layout: { 'line-join': 'round' }, paint: { 'line-color': INK, 'line-width': 1.8 } },
      // The houses go here, see `addHouses`.
      { id: 'street-names', type: 'symbol', ...src, 'source-layer': 'transportation_name', minzoom: 14.5, layout: { ...label, 'symbol-placement': 'line', 'text-size': 14 }, paint: halo },
      { id: 'area-names', type: 'symbol', ...src, 'source-layer': 'place', minzoom: 11, filter: ['match', ['get', 'class'], ['suburb', 'quarter', 'neighbourhood', 'village', 'town'], true, false], layout: { ...label, 'text-size': 16 }, paint: { ...halo, 'text-color': INK } },
      { id: 'city-names', type: 'symbol', ...src, 'source-layer': 'place', maxzoom: 13, filter: ['==', ['get', 'class'], 'city'], layout: { ...label, 'text-size': 16, 'symbol-sort-key': ['to-number', ['get', 'rank'], 20] }, paint: { ...halo, 'text-color': INK } },
    ],
  };
}
