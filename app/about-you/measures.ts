import type { Answers, HeightUnit, WeightUnit } from './data';

const CM_PER_INCH = 2.54;
export const LB_PER_KG = 2.20462;
const HEIGHT_CM = [90, 250];
const WEIGHT_KG = [25, 350];

/** Reads "70", "70.5" and "70,5". Anything else is not a number. */
function read(text: string) {
  const clean = text.trim().replace(',', '.');
  return /^\d+(\.\d*)?$/.test(clean) ? Number(clean) : NaN;
}

const within = (n: number, [min, max]: number[]) => n >= min && n <= max;
export const tidy = (n: number) => String(Math.round(n * 10) / 10);

/** The height in cm, null when it is blank, or NaN when it can't be right. */
export function heightOf(a: Answers) {
  let cm: number;
  if (a.heightUnit === 'cm') {
    if (!a.cm.trim()) return null;
    cm = read(a.cm);
  } else {
    if (!a.ft.trim() && !a.inches.trim()) return null;
    const inches = a.inches.trim() ? read(a.inches) : 0;
    cm = inches < 12 ? (read(a.ft) * 12 + inches) * CM_PER_INCH : NaN;
  }
  return within(cm, HEIGHT_CM) ? cm : NaN;
}

/** The weight in kg, null when it is blank, or NaN when it can't be right. */
export function weightOf(a: Answers) {
  const text = a.weightUnit === 'kg' ? a.kg : a.lb;
  if (!text.trim()) return null;
  const kg = a.weightUnit === 'kg' ? read(text) : read(text) / LB_PER_KG;
  return within(kg, WEIGHT_KG) ? kg : NaN;
}

/* Typing in one unit clears the other, so a filled one still matches. Going back and forth then never
   changes what the person typed. */

export function toHeightUnit(a: Answers, heightUnit: HeightUnit): Partial<Answers> {
  const cm = heightOf(a);
  if (heightUnit === a.heightUnit) return {};
  if (!cm) return { heightUnit, cm: '', ft: '', inches: '' };
  if (heightUnit === 'cm') return { heightUnit, cm: a.cm || String(Math.round(cm)) };
  if (a.ft) return { heightUnit };
  const inches = Math.round(cm / CM_PER_INCH);
  return { heightUnit, ft: String(Math.floor(inches / 12)), inches: String(inches % 12) };
}

export function toWeightUnit(a: Answers, weightUnit: WeightUnit): Partial<Answers> {
  const kg = weightOf(a);
  if (weightUnit === a.weightUnit) return {};
  if (!kg) return { weightUnit, kg: '', lb: '' };
  if (weightUnit === 'kg') return { weightUnit, kg: a.kg || tidy(kg) };
  return { weightUnit, lb: a.lb || tidy(kg * LB_PER_KG) };
}
