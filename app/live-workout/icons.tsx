const PATHS = { minus: 'M5 12h14', plus: 'M12 5v14M5 12h14', tick: 'M5 12.5l4.5 4.5L19 7.5', back: 'M19 12H5M11 6l-6 6l6 6' };

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
