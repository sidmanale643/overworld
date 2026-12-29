import type { Me } from '../account/profile';

export type Details = Pick<Me, 'name' | 'goals' | 'experience' | 'injuries'>;

export const GOALS = ['Get stronger', 'Build muscle', 'Improve stamina', 'Lose weight', 'Stay healthy'];
export const EXPERIENCE = ['Beginner', 'Intermediate', 'Advanced'];
