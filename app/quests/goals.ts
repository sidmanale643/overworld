import type { QuestId } from '../history/store';

/* What each quest asks for and what it earns. Only numbers, so that the server can read them too. */

export const QUESTS: QuestId[] = ['train', 'water', 'park', 'food'];
export const XP: Record<QuestId, number> = { train: 100, water: 25, park: 25, food: 25 };
export const XP_A_DAY = QUESTS.reduce((sum, q) => sum + XP[q], 0);
export const XP_PER_LEVEL = 500;

/** The water quest: ten glasses of 250 ml. */
export const GLASSES = 10;
export const GLASS_LITRES = 0.25;
export const DINNER_KCAL = 650;

/** As they are saved in the history. The training quest is called after the workout that was done. */
export const QUEST_NAMES = {
  water: `Drink ${GLASSES * GLASS_LITRES}\u00a0L of water`,
  park: 'Visit a park',
  food: `Dinner within ${DINNER_KCAL}\u00a0kcal`,
};

export const CHALLENGE_NAMES = {
  park: QUEST_NAMES.park,
  breathe: 'Take a breathing break',
  windDown: 'Wind down without a screen',
  daylight: 'Get 10 minutes of daylight',
  mobility: 'Try gentle, pain-free mobility',
};
