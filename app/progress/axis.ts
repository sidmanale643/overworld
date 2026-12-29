/* Small helpers that both charts use. */

/* Round numbers around the values, with no more than three gaps between lines. */
export function ticksAround(min: number, max: number) {
  for (const step of [5, 10, 20, 25, 50, 100]) {
    const low = Math.floor((min - step / 4) / step) * step;
    const high = Math.ceil((max + step / 4) / step) * step;
    const gaps = (high - low) / step;
    if (gaps <= 3) return Array.from({ length: gaps + 1 }, (_, i) => low + i * step);
  }
  return [min, max];
}

/* Two or three round numbers from zero up to the highest value. */
export function ticksUpTo(max: number) {
  const size = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5, 10].map((n) => (n * size) / 2).find((n) => max / n < 4) ?? max;
  return Array.from({ length: Math.floor(max / step) }, (_, i) => (i + 1) * step);
}

/* Which labels fit along the bottom. Counts back from the last one, which always shows. */
export function labelsThatFit(xs: number[], labelWidth: number) {
  const shown = new Set<number>();
  let edge = Infinity;
  for (let i = xs.length - 1; i >= 0; i--) {
    if (xs[i] + labelWidth / 2 > edge) continue;
    shown.add(i);
    edge = xs[i] - labelWidth / 2;
  }
  return shown;
}

export function nearest(xs: number[], x: number) {
  return xs.reduce((best, at, i) => (Math.abs(at - x) < Math.abs(xs[best] - x) ? i : best), 0);
}
