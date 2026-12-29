import { tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import type { Food } from '../../food/foods';
import { loadFoods } from '../../food/loadFoods';
import { aboutSchema, type About } from '../aboutSchema';
import { LANG_IDS, type LangId } from '../../words/languages';
import type { Meal, MealItem } from '../data';
import { Sandbox } from './sandbox';

/* What the coach can look up and do. The food list comes from Supabase. What the person did comes with each message, from
   the browser: see `../about.ts`. */

/** What the agent is told about each message besides the chat, and the machine its commands run on. */
export const contextSchema = z.object({ lang: z.enum(LANG_IDS), about: aboutSchema, sandbox: z.instanceof(Sandbox) });

type Run = ToolRuntime<unknown, typeof contextSchema>;

const facts = (f: Food, lang: LangId) => ({
  id: f.id, name: f.name, ...(lang !== 'en' && { also_written: f.names[lang] }), portion: f.portion, kcal: f.kcal, protein_g: f.protein, carbs_g: f.carbs, fat_g: f.fat,
  ...(f.source.basis !== 'usda' && { estimate: true }),
});

const findFoods = tool(
  async ({ names }, runtime: Run) => {
    const list = await loadFoods();
    return JSON.stringify(names.map((name) => {
      const hits = list.search(name);
      const found = (hits.length ? hits : list.inSentence(name)).slice(0, 5);
      return { name, found: found.length ? found.map((f) => facts(f, runtime.context.lang)) : 'Not in the food list' };
    }));
  },
  {
    name: 'find_foods',
    description: 'Look up foods in the app\'s food list. Gives the id, and the kcal, protein, carbs and fat of one portion. The best match comes first: take it unless they named another kind. Use this before you state any number about a food. When you write a food\'s name in an Indian script, copy a spelling from also_written.',
    schema: z.object({
      names: z.array(z.string().trim().min(1)).min(1).max(12).describe('Food names only, without amounts, in the person\'s own words. Do not add a kind they did not say: ["roti", "दाल"]'),
    }),
  },
);

const MOST_PORTIONS = 12;
const MOST_GRAMS = 2000;

/** Portions counted in these show as "2 bowls" on the card. Others show as "× 2". */
const UNITS: Record<string, NonNullable<MealItem['unit']>> = {
  bowl: { one: 'bowl', many: 'bowls' },
  cup: { one: 'cup', many: 'cups' },
  glass: { one: 'glass', many: 'glasses' },
  plate: { one: 'plate', many: 'plates' },
  slice: { one: 'slice', many: 'slices' },
};

/** What one portion weighs, with the water in it. */
const gramsOf = ({ source }: Food) => Object.values(source.grams).reduce((sum, g) => sum + g, source.water ?? 0);

type Eaten = { portions: number } | { grams: number };
const inGrams = (f: Food, eaten: Eaten) => ('grams' in eaten ? eaten.grams : eaten.portions * gramsOf(f));

/** The same food said twice. */
const both = (f: Food, a: Eaten, b: Eaten): Eaten =>
  ('portions' in a && 'portions' in b ? { portions: a.portions + b.portions } : { grams: inGrams(f, a) + inGrams(f, b) });

/** What is in one portion, or in one of `parts` of it. */
const each = (f: Food, parts = 1) => ({ kcal: f.kcal / parts, protein: f.protein / parts, carbs: f.carbs / parts, fat: f.fat / parts });

function mealItem(f: Food, eaten: Eaten, lang: LangId): MealItem {
  const names = { name: f.name, ...(lang !== 'en' && { localName: f.names[lang][0] }) };
  if ('grams' in eaten) {
    const amount = Math.max(1, Math.min(MOST_GRAMS, Math.round(eaten.grams)));
    return { id: f.id, ...names, ...each(f, gramsOf(f)), amount, step: 10, most: MOST_GRAMS, unit: { one: 'g', many: 'g' } };
  }
  const unit = UNITS[/^1 (\w+)/.exec(f.portion)?.[1] ?? ''];
  // The card shows whole and half portions only.
  const amount = Math.max(0.5, Math.min(MOST_PORTIONS, Math.round(eaten.portions * 2) / 2));
  return { id: f.id, ...names, ...each(f), amount, step: unit ? 0.5 : 1, ...(unit && { unit }) };
}

const proposeMeal = tool(
  async ({ meal, items }, runtime: Run) => {
    const list = await loadFoods();
    const unknown = [...new Set(items.map((i) => i.id))].filter((id) => !list.get(id));
    if (unknown.length) return [`No food has the id ${unknown.join(', ')}. Get ids from find_foods. No card was shown.`, undefined];

    const eaten = new Map<Food, Eaten>();
    for (const { id, grams, portions } of items) {
      const f = list.get(id)!;
      const now: Eaten = grams ? { grams } : { portions: portions ?? 1 };
      const before = eaten.get(f);
      eaten.set(f, before ? both(f, before, now) : now);
    }
    const card: Meal = { name: meal, items: [...eaten].map(([f, e]) => mealItem(f, e, runtime.context.lang)) };
    const lines = card.items.map((i) => ({ name: i.name, [i.unit?.one === 'g' ? 'grams' : 'portions']: i.amount, kcal: Math.round(i.kcal * i.amount) }));
    const total = lines.reduce((sum, line) => sum + line.kcal, 0);
    return [JSON.stringify({ shown: 'The card is under your reply. It is not logged until they press the button.', items: lines, total_kcal: total }), card];
  },
  {
    name: 'propose_meal',
    description: 'Show a card with a meal the person ate, which they can correct and log. Use it when they say what they ate. Call find_foods first for the ids.',
    schema: z.object({
      meal: z.enum(['Breakfast', 'Lunch', 'Snack', 'Dinner']),
      items: z.array(z.object({
        id: z.string().describe('The food\'s id from find_foods'),
        grams: z.number().positive().max(MOST_GRAMS).optional().describe('Only if they gave a weight, or ml for a drink: the number they said. "100 g of rice" is 100. Leave portions out then.'),
        portions: z.number().positive().max(MOST_PORTIONS).optional().describe('Otherwise, how many of the portion find_foods gives, in halves. If a portion is "4 pieces", 2 pieces are 0.5. 1 if they did not say.'),
      })).min(1).max(12),
    }),
    responseFormat: 'content_and_artifact',
  },
);

const getProfile = tool(
  (_, runtime: Run) => JSON.stringify(runtime.context.about.profile),
  {
    name: 'get_profile',
    description: 'The person\'s name, goals, experience and injuries, and what they like to do. Use it before you suggest exercises or a plan.',
    schema: z.object({}),
  },
);

const getTraining = tool(
  (_, runtime: Run) => JSON.stringify(runtime.context.about.training),
  {
    name: 'get_training',
    description: 'Which workout comes next, the exercises in each workout with last time\'s weights and reps, the workouts of the last four weeks, and how their lifts have moved. Compare lifts by gain_percent.',
    schema: z.object({}),
  },
);

const getFoodToday = tool(
  (_, runtime: Run) => JSON.stringify(runtime.context.about.today),
  {
    name: 'get_food_today',
    description: 'The meals logged today and the foods in each, with kcal and grams of protein, carbs and fat, the water drunk so far, and the quests done today.',
    schema: z.object({}),
  },
);

/** What bash can read. The profile stays out: no sum needs it, and these files go to Daytona. */
const files = async ({ training, today }: About) => ({
  'foods.json': JSON.stringify((await loadFoods()).foods.map((f) => facts(f, 'en'))),
  'training.json': JSON.stringify(training),
  'today.json': JSON.stringify(today),
});

const bash = tool(
  async ({ command }, runtime: Run) => {
    try {
      return await runtime.context.sandbox.run(command, () => files(runtime.context.about));
    } catch (error) {
      if (runtime.signal?.aborted) throw error;
      console.warn('Coach: bash failed.', error instanceof Error ? error.message : error);
      return 'The command could not run. Do not try again. Answer from the other tools, or say you cannot work it out right now.';
    }
  },
  {
    name: 'bash',
    description: `Run a bash command on a small Linux machine with python3 and no internet. Use it for sums, comparisons and rankings the other tools do not already answer, such as the foods with the most protein per kcal. Do not use it for what another tool gives directly. The person does not see commands or files, so do not mention them.
The current folder has:
- foods.json: every food in the list, as [{id, name, portion, kcal, protein_g, carbs_g, fat_g, estimate?}]. Numbers are for one portion.
- training.json: what get_training gives, as {next_workout, trained_today, workouts: [{name, minutes, sets, exercises}], done_in_the_last_4_weeks, lifts_fastest_gain_first}
- today.json: what get_food_today gives, as {kcal, meals, water_litres, water_goal_litres, quests_done}`,
    schema: z.object({ command: z.string().trim().min(1).max(8000).describe('For example: python3 -c "import json; print(len(json.load(open(\'foods.json\'))))"') }),
  },
);

export const PROPOSE_MEAL = proposeMeal.name;
/** Without a Daytona key the coach has no bash, and the rest works as before. */
export const TOOLS = [findFoods, proposeMeal, getProfile, getTraining, getFoodToday, ...(process.env.DAYTONA_API_KEY ? [bash] : [])];
