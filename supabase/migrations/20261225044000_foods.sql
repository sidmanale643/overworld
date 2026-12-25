-- The food list the coach looks foods up in. Public reference data: anyone can read it, nobody can change it through the API.

create table public.usda_foods (
  id integer primary key, -- FoodData Central id
  name text not null,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0)
);
comment on table public.usda_foods is 'The USDA FoodData Central foods (CC0) our numbers come from. Values are per 100 g.';

create table public.foods (
  id text primary key,
  position integer not null unique deferrable, -- everyday foods first. Deferrable, so that a new order can be loaded in one go
  name text not null,
  portion text not null,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0),
  also text[] not null default '{}',
  names jsonb not null check (jsonb_typeof(names) = 'object'),
  source jsonb not null check (source ->> 'basis' in ('usda', 'similar', 'recipe'))
);
comment on table public.foods is 'Nutrition for one portion of each food. A source.basis of similar or recipe means an estimate.';
comment on column public.foods.also is 'Other names in Latin letters';
comment on column public.foods.names is 'Names in Indian scripts, by language code';
comment on column public.foods.source is 'Where the numbers come from. grams holds the grams of each usda_foods id in one portion.';

alter table public.usda_foods enable row level security;
alter table public.foods enable row level security;

revoke all on public.usda_foods, public.foods from anon, authenticated;
grant select on public.usda_foods, public.foods to anon, authenticated;

create policy "Anyone can read USDA foods" on public.usda_foods for select to anon, authenticated using (true);
create policy "Anyone can read foods" on public.foods for select to anon, authenticated using (true);
