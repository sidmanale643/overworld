/* The colours of a coloured-in street, as in the drawings: a roof, the side in the light and the side in the shade. */
export type Rgb = [number, number, number];

export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
export const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;

const paint = (roof: string, light: string, shade: string) => ({ roof: rgb(roof), light: rgb(light), shade: rgb(shade) });
export type Paint = ReturnType<typeof paint>;

export const INK = '#1D1B54';
export const SOFT = '#5B5987';
export const LINE = '#BDBCDA';

export const PAINT = {
  white: paint('#FFFFFF', '#EFEEF9', '#D6D4EC'),
  pink: paint('#FFE1EC', '#FF9CC0', '#F277A6'),
  coral: paint('#FFE0D6', '#FF9B80', '#F07A5C'),
  blue: paint('#DDF1FF', '#8CCBFA', '#5FAFEA'),
  amber: paint('#FFEDBF', '#FFCB57', '#F2AE2A'),
  green: paint('#DDF5E4', '#7FD69A', '#4CC27C'),
};
