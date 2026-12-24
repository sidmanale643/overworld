export type Details = {
  name: string;
  goals: string[];
  experience: string;
  injuries: string;
  weight: string;
  distance: string;
};

export const DETAILS: Details = {
  name: 'Asha',
  goals: ['Get stronger', 'Stay healthy'],
  experience: 'Intermediate',
  injuries: 'Sore left shoulder, no dips',
  weight: 'kg',
  distance: 'km',
};

export const GOALS = ['Get stronger', 'Build muscle', 'Improve stamina', 'Lose weight', 'Stay healthy'];
export const EXPERIENCE = ['Beginner', 'Intermediate', 'Advanced'];
export const WEIGHT = ['kg', 'lb'];
export const DISTANCE = ['km', 'miles'];

export const LEVEL = { level: 4, xp: 375, xpMax: 500, houses: 20 };

export const EMAIL = 'asha@example.com';

export const GYM = { name: 'Demo gym', note: 'Workouts here earn 100 XP' };

/** Where the tip of the pin sits, in pixels from the centre of the map. */
export type Point = { x: number; y: number };
export const PIN: Point = { x: 0, y: 26 };

/** The city blocks on the map, laid out in rows before the whole sheet is turned by 14 degrees. */
export type Block = { x: number; y: number; w: number; h: number; colour?: string };

const VISITED: Record<string, string> = {
  '1,3': 'var(--park)',
  '2,2': 'var(--food)', '2,3': 'var(--water)', '2,4': 'var(--pink)',
  '3,2': 'var(--park)', '3,3': 'var(--train)', '3,4': 'var(--food)',
  '4,3': 'var(--pink)',
};
const WIDTHS = [70, 64, 58];

/** The design draws rows 0 to 6 and columns 0 to 7. The extra ones fill wider maps. */
export const BLOCKS: Block[] = [];
for (let row = -3; row <= 9; row++) {
  const odd = row % 2 !== 0;
  for (let col = -3; col <= 10; col++) {
    BLOCKS.push({
      x: (odd ? -26 : -40) + col * 86,
      y: -30 + row * 66,
      w: WIDTHS[(((row + col) % 3) + 3) % 3],
      h: odd && col % 2 !== 0 ? 44 : 50,
      colour: VISITED[`${row},${col}`],
    });
  }
}
