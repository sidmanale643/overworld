import { z } from 'zod';

const meal = z.enum(['breakfast', 'lunch', 'snack', 'dinner']);
export const planSchema = z.object({
  train: z.object({
    kind: z.enum(['workout', 'movement', 'rest']), activity: z.string().nullable(),
    focus: z.enum(['form', 'steady', 'intervals', 'skill', 'easy']).optional(),
    minutes: z.number().int().min(10).max(30), time: z.string().nullable(),
    place: z.string().nullable(), company: z.string().nullable(),
  }),
  water: z.object({ glasses: z.number().int().min(6).max(10) }),
  park: z.object({ kind: z.enum(['park', 'breathe', 'windDown', 'daylight', 'mobility']) }),
  food: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('dinner'), meal: z.literal('dinner'), kcal: z.literal(650) }),
    z.object({ kind: z.literal('meal'), meal }),
    z.object({ kind: z.literal('protein'), meal, grams: z.literal(15) }),
  ]),
});
export const dailySchema = z.object({
  day: z.string(), time_zone: z.string(), starts_at: z.string(), ends_at: z.string(), plan: planSchema,
});
export type DailyPlan = z.infer<typeof planSchema>;
export type DailyQuests = z.infer<typeof dailySchema>;
