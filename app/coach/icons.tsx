const PATHS = {
  mic: 'M12 3.500a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3',
  send: 'M12 19.500V5M5.500 11.500L12 5l6.500 6.500',
  tick: 'M5 12.500l4.500 4.500L19 7.500',
  minus: 'M6 12h12',
  plus: 'M6 12h12M12 6v12',
  chats: 'M5 5h14v10.500H11.500L7.500 19.500v-4H5zM8.500 9h7M8.500 12h4.500',
  bin: 'M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.500 10.500v5.500M13.500 10.500v5.500',
  close: 'M6.500 6.500l11 11M17.500 6.500l-11 11',
  stop: 'M7.500 7.500h9v9h-9z',
  down: 'M6 9.500l6 6l6-6',
};

export function Icon({ name, size = 24 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
