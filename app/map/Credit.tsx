/** OpenStreetMap's licence asks for this on every map, in view, with a link. */
export function Credit({ className }: { className: string }) {
  return (
    <small className={className}>
      <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>{' '}
      <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">© OpenMapTiles</a>{' '}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
    </small>
  );
}
