export const HEIGHT_UNITS = ['cm', 'ft'] as const;
export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export type HeightUnit = (typeof HEIGHT_UNITS)[number];
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

export const GOALS = [
  'Stay healthy', 'Improve stamina', 'Lose weight', 'Get stronger', 'Build muscle', 'Gain weight',
  'Move more easily', 'Get better at a sport', 'Train for an event', 'Feel less stressed', 'Sleep better', 'Have fun',
];

export const ACTIVITIES = [
  'Walking', 'Running', 'Cycling', 'Swimming', 'Yoga', 'Strength training', 'Cricket', 'Badminton', 'Football',
  'Dance', 'Hiking', 'Tennis', 'Table tennis', 'Basketball', 'Volleyball', 'Hockey', 'Kabaddi', 'Martial arts',
  'Skipping', 'Pilates',
];

/** Days a week. */
export const HOW_OFTEN = ['Under 1', '1–2', '3–4', '5–7'];

export const PLACES = ['At home', 'Outdoors', 'At a gym', 'At a club or court'];
export const TIMES = ['Morning', 'Afternoon', 'Evening', 'It changes'];
export const COMPANY = ['On my own', 'With friends', 'In a class or team'];

export type Answers = {
  heightUnit: HeightUnit;
  cm: string;
  ft: string;
  inches: string;
  weightUnit: WeightUnit;
  kg: string;
  lb: string;
  goals: string[];
  activities: string[];
  /** Activity to days a week. Kept when an activity is taken off, in case it comes back. */
  howOften: Record<string, string>;
  places: string[];
  times: string[];
  company: string[];
};

export const EMPTY: Answers = {
  heightUnit: 'cm', cm: '', ft: '', inches: '',
  weightUnit: 'kg', kg: '', lb: '',
  goals: [], activities: [], howOften: {},
  places: [], times: [], company: [],
};
