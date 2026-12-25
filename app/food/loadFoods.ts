import { z } from 'zod';
import { supabaseEnv } from '../../lib/supabase/env';
import { BUNDLED, foodList, type FoodList } from './foods';

/* The food page and the coach get their foods here, on the server: from the foods table in Supabase (see
   supabase/migrations). The publishable key can only read it. */

const FRESH_SECONDS = 300;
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

/** The last answer that was good, so that the same one is not checked and indexed again. */
let kept: { text: string; list: FoodList } | undefined;

async function read(): Promise<FoodList> {
  const { url, key } = supabaseEnv();
  const query = new URLSearchParams({ select: Object.keys(rows.element.shape).join(','), order: 'position' });
  // Next.js keeps the answer and asks again after FRESH_SECONDS. It does not keep errors.
  const res = await fetch(`${url}/rest/v1/foods?${query}`, {
    headers: { apikey: key }, next: { revalidate: FRESH_SECONDS }, signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
  const text = await res.text();
  if (text !== kept?.text) {
    kept = { text, list: foodList(rows.parse(JSON.parse(text))) };
    console.info(`Foods: read ${kept.list.foods.length} from Supabase`);
  }
  return kept.list;
}

/** The foods in the database. If it can't be reached, the last list read, or else the one in the app. */
export async function loadFoods(): Promise<FoodList> {
  try {
    return await read();
  } catch (error) {
    console.warn(`Foods: using the ${kept ? 'last list read' : 'list in the app'}.`, error instanceof Error ? error.message : error);
    return kept?.list ?? BUNDLED;
  }
}
