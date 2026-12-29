import type { QuestId } from '../history/store';

export const COLOUR: Record<QuestId, string> = { train: '#FFB21E', water: '#3FA9F5', park: '#2FAE66', food: '#FF6B4A' };

/** 24px line icons. */
export const ICON = {
  train: 'M7 7v10M3.5 9.5v5M17 7v10M20.5 9.5v5M7 12h10',
  water: 'M12 3.5s5.5 6.2 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 9.7 12 3.5 12 3.5z',
  park: 'M12 21v-5M12 3l5 7h-2.5l3.5 6H6l3.5-6H7z',
  food: 'M7 3.5v5a2.5 2.5 0 0 0 5 0v-5M9.5 11v9.5M17.5 20.5V3.5c-2.5 1-3.5 4-3.5 8.5h3.5',
  done: 'M5 12.5l4.5 4.5L19 7.5',
} as const;

/** One floor of a house is 25 XP, listed from the ground up. A full house has seven, and then the roof is coloured too. */
export const FLOORS = 7;
export const XP_PER_FLOOR = 25;
