// Writes seed.sql from app/food/foods.ts. Run it after changing the food list: node supabase/make-seed.mjs
import { writeFileSync } from 'node:fs';
import { FOODS, USDA } from '../app/food/foods.ts';

const text = (value) => `'${value.replaceAll("'", "''")}'`;
const json = (value) => `${text(JSON.stringify(value))}::jsonb`;
const list = (values) => `array[${values.map(text).join(', ')}]::text[]`;

function upsert(table, columns, rows) {
  const update = columns.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ');
  return `insert into public.${table} (${columns.join(', ')}) values\n${rows.map((r) => `  (${r.join(', ')})`).join(',\n')}\non conflict (id) do update set ${update};\n`;
}

const usda = Object.entries(USDA).map(([id, [name, ...numbers]]) => [id, text(name), ...numbers]);
const foods = FOODS.map((f, i) => [
  text(f.id), i + 1, text(f.name), text(f.portion), f.kcal, f.protein, f.carbs, f.fat, list(f.also), json(f.names), json(f.source),
]);

writeFileSync(new URL('seed.sql', import.meta.url), [
  '-- Made by make-seed.mjs from app/food/foods.ts. Do not edit by hand.\n',
  upsert('usda_foods', ['id', 'name', 'kcal', 'protein', 'carbs', 'fat'], usda),
  upsert('foods', ['id', 'position', 'name', 'portion', 'kcal', 'protein', 'carbs', 'fat', 'also', 'names', 'source'], foods),
].join('\n'));
