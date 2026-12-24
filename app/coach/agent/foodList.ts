import { z } from 'zod';
import { BUNDLED, foodList, type Food, type FoodList } from '../../food/foods';

/* The coach's food list comes from the foods table in Supabase (see supabase/migrations). The publishable key can only read it. */

const FRESH_MS = 5 * 60_000;
const TIMEOUT_MS = 4_000;

const names = z.array(z.string());
const rows = z.array(z.object({
  id: z.string(), name: z.string(), portion: z.string(),
  kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number(),
  also: names,
  names: z.object({ hi: names, bn: names, gu: names, kn: names, ml: names, mr: names, or: names, pa: names, ta: names, te: names }),
  source: z.object({
    basis: z.enum(['usda', 'similar', 'recipe']), weight: z.enum(['usda', 'assumed']),
    grams: z.record(z.string(), z.number()), water: z.number().optional(), note: z.string().optional(),
  }),
})).min(1);

let kept: { list: FoodList; at: number } | undefined;

async function read(): Promise<Food[]> {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (!url || !key) throw new Error('SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is not set');
  const query = new URLSearchParams({ select: Object.keys(rows.element.shape).join(','), order: 'position' });
  const res = await fetch(`${url}/rest/v1/foods?${query}`, {
    headers: { apikey: key }, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
  return rows.parse(await res.json());
}

/** The foods in the database, read again every few minutes. If it can't be reached, the last list read, or else the one in the app. */
export async function loadFoods(): Promise<FoodList> {
  if (kept && Date.now() - kept.at < FRESH_MS) return kept.list;
  try {
    kept = { list: foodList(await read()), at: Date.now() };
    console.info(`Coach: read ${kept.list.foods.length} foods from Supabase`);
    return kept.list;
  } catch (error) {
    console.warn(`Coach: using the ${kept ? 'last food list read' : 'food list in the app'}.`, error instanceof Error ? error.message : error);
    return kept?.list ?? BUNDLED;
  }
}
