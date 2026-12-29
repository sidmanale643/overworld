import { useWords } from '../words/Words';

/** The feet are at (45, 104). */
export function Person() {
  const { t } = useWords();
  return (
    <svg width="90" height="124" viewBox="0 0 90 124" fill="none" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={t('map.you')}>
      <ellipse cx="45" cy="104" rx="41" ry="17" fill="#fff" stroke="#1D1B54" strokeWidth="2.5" />
      <ellipse cx="45" cy="104" rx="22" ry="8" fill="#1D1B54" fillOpacity=".16" />
      <path d="M40 74L33 101M50 74L58 97" stroke="#1D1B54" strokeWidth="9" />
      <path d="M30 103h8M56 100h8" stroke="#1D1B54" strokeWidth="6" />
      <path d="M33 50L22 63L30 71M57 50L68 60L74 51" stroke="#1D1B54" strokeWidth="10" />
      <path d="M33 50L22 63L30 71M57 50L68 60L74 51" stroke="#B9764A" strokeWidth="5.5" />
      <path d="M33 45Q45 39 57 45L55 77H35Z" fill="#FFB21E" stroke="#1D1B54" strokeWidth="2.5" />
      <circle cx="45" cy="25" r="15" fill="#B9764A" stroke="#1D1B54" strokeWidth="2.5" />
      <path d="M30 24Q29 8 45 8.500Q61 8 60 24Q52 17 45 18Q36 17 30 24Z" fill="#1D1B54" stroke="#1D1B54" strokeWidth="2" />
      <circle cx="60" cy="12" r="6" fill="#1D1B54" />
      <path d="M30.500 21Q45 14 59.500 21" stroke="#FF6B4A" strokeWidth="4" />
    </svg>
  );
}
