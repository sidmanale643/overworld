import { tool, type ToolRuntime } from 'langchain';
import { z } from 'zod';
import type { Food } from '../../food/foods';
import { loadFoods } from '../../food/loadFoods';
import { LANG_IDS, type LangId, type Meal, type MealItem } from '../data';
import { Person } from './person';
import { Sandbox } from './sandbox';

/* What the coach can look up and do. The food list and everything about the person come from Supabase. */

/** What the agent is told about each message besides the chat: who is asking, and the machine its commands run on. */
export const contextSchema = z.object({ lang: z.enum(LANG_IDS), person: z.instanceof(Person), sandbox: z.instanceof(Sandbox) });
type Runtime = ToolRuntime<unknown, typeof contextSchema>;

const facts = (f: Food, lang: LangId) => ({
  id: f.id, name: f.name, ...(lang !== 'en' && { also_written: f.names[lang] }), portion: f.portion, kcal: f.kcal, protein_g: f.protein, carbs_g: f.carbs, fat_g: f.fat,
  ...(f.source.basis !== 'usda' && { estimate: true }),
});

const findFoods = tool(
  async ({ names }, runtime: Runtime) => {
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

/** Portions counted in these show as "2 bowls" on the card. Others show as "× 2". */
const UNITS: Record<string, NonNullable<MealItem['unit']>> = {
  bowl: { one: 'bowl', many: 'bowls' },
  cup: { one: 'cup', many: 'cups' },
  glass: { one: 'glass', many: 'glasses' },
  plate: { one: 'plate', many: 'plates' },
  slice: { one: 'slice', many: 'slices' },
};

function mealItem(f: Food, portions: number): MealItem {
  const unit = UNITS[/^1 (\w+)/.exec(f.portion)?.[1] ?? ''];
  // The card shows whole and half portions only.
  const amount = Math.max(0.5, Math.round(portions * 2) / 2);
  return { id: f.id, name: f.name, kcal: f.kcal, amount, step: unit ? 0.5 : 1, ...(unit && { unit }) };
}

const proposeMeal = tool(
  async ({ meal, items }) => {
    const list = await loadFoods();
    const portions = new Map<string, number>();
    for (const { id, portions: n } of items) portions.set(id, Math.min(12, (portions.get(id) ?? 0) + n));
    const unknown = [...portions.keys()].filter((id) => !list.get(id));
    if (unknown.length) return [`No food has the id ${unknown.join(', ')}. Get ids from find_foods. No card was shown.`, undefined];

    const card: Meal = { name: meal, items: [...portions].map(([id, n]) => mealItem(list.get(id)!, n)) };
    const lines = card.items.map((i) => ({ name: i.name, portions: i.amount, kcal: Math.round(i.kcal * i.amount) }));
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
        portions: z.number().positive().max(12).describe('How many of the portion find_foods gives, in halves. If a portion is "4 pieces", 2 pieces are 0.5. 1 if they did not say.'),
      })).min(1).max(12),
    }),
    responseFormat: 'content_and_artifact',
  },
);

/** Reads something about the person. If the database can't be reached the coach says so, and never fills in for it. */
async function look(what: string, runtime: Runtime, read: () => Promise<unknown>) {
  try {
    return JSON.stringify(await read());
  } catch (error) {
    if (runtime.signal?.aborted) throw error;
    console.warn(`Coach: could not read the ${what}.`, error instanceof Error ? error.message : error);
    return `The ${what} could not be read right now. Tell them so, and do not guess any of it.`;
  }
}

const getProfile = tool(
  (_, runtime: Runtime) => look('profile', runtime, () => runtime.context.person.profile()),
  {
    name: 'get_profile',
    description: 'The person\'s name, goals, experience, injuries and the weight unit they use. Use it before you suggest exercises or a plan.',
    schema: z.object({}),
  },
);

/** Enough for a chat. Bash gets all of them. */
const RECENT_WORKOUTS = 6;

const getTraining = tool(
  (_, runtime: Runtime) => look('training', runtime, async () => {
    const { workouts, progress, ...rest } = await runtime.context.person.training();
    return {
      ...rest,
      workouts_in_that_time: workouts.length,
      latest_workouts: workouts.length ? workouts.slice(0, RECENT_WORKOUTS) : 'None logged',
      lifts_fastest_gain_first: progress.length ? progress : 'No lift was logged in two workouts yet, so there is no progress to compare',
      weekly_plan: 'The app does not save one yet',
    };
  }),
  {
    name: 'get_training',
    description: 'Today\'s date, the workouts the person logged lately with every set, newest first, and how the best set of each lift has moved. Weights are in kg. Compare lifts by gain_percent, which counts both weight and reps. There is no saved weekly plan: if they ask what to train, suggest something from what they did last and their profile, and say it is a suggestion.',
    schema: z.object({}),
  },
);

const getFoodToday = tool(
  (_, runtime: Runtime) => look('food log', runtime, () => runtime.context.person.foodToday()),
  {
    name: 'get_food_today',
    description: 'The meals logged today and the foods in each, with kcal and grams of protein, carbs and fat, the day\'s total, and the water drunk so far.',
    schema: z.object({}),
  },
);

/** What bash can read. The profile stays out: no sum needs it, and these files go to Daytona. */
async function files(person: Person) {
  const [foods, training, today] = await Promise.all([loadFoods(), person.training(), person.foodToday()]);
  return {
    'foods.json': JSON.stringify(foods.foods.map((f) => facts(f, 'en'))),
    'training.json': JSON.stringify(training),
    'today.json': JSON.stringify(today),
  };
}

const bash = tool(
  async ({ command }, runtime: Runtime) => {
    try {
      return await runtime.context.sandbox.run(command, () => files(runtime.context.person));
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
- training.json: every workout of the last 12 weeks, newest first, as {today, looked_back_days, workouts: [{date, title, minutes, lifted_kg, exercises: [{name, sets: [{kg?, reps?, seconds?, meters?, type?}]}]}], progress}
- today.json: what get_food_today gives, as {date, meals, day_so_far?, water_litres, water_goal_litres}`,
    schema: z.object({ command: z.string().trim().min(1).max(8000).describe('For example: python3 -c "import json; print(len(json.load(open(\'foods.json\'))))"') }),
  },
);

export const PROPOSE_MEAL = proposeMeal.name;
/** Without a Daytona key the coach has no bash, and the rest works as before. */
export const TOOLS = [findFoods, proposeMeal, getProfile, getTraining, getFoodToday, ...(process.env.DAYTONA_API_KEY ? [bash] : [])];
