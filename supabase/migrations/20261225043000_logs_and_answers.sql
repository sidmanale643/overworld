-- Lets the app save what its pages already keep in the browser. It only adds columns and tables, and makes some
-- food_logs columns optional. Things made in the browser have a number for an id (`client_id`, `log_id`, `id`), so that
-- saving the same thing twice does not make two of it.

-- Chats and messages.
alter table public.chats add column client_id bigint not null;
alter table public.chats add constraint chats_user_id_client_id_key unique (user_id, client_id);
alter table public.messages add column client_id bigint not null;
alter table public.messages add constraint messages_chat_id_client_id_key unique (chat_id, client_id);

-- Food. One press of "Log" can hold several foods: they share a log_id, and position keeps their order.
alter table public.food_logs
  add column log_id bigint not null,
  add column position smallint not null default 0,
  add column name text not null,
  -- One of it, such as "1 bowl".
  add column portion text,
  -- Calories can be logged on their own, and the coach only knows the calories.
  alter column food_id drop not null,
  alter column amount drop not null,
  alter column protein drop not null,
  alter column carbs drop not null,
  alter column fat drop not null;
alter table public.food_logs add constraint food_logs_user_id_log_id_position_key unique (user_id, log_id, position);

-- Finished workouts, with the sets that were done.
create table public.workout_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id bigint not null,
  title text not null,
  seconds integer not null check (seconds >= 0),
  -- [{ "name": "Deadlift", "sets": [{ "kg": 80, "reps": 5 }] }]
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array'),
  finished_at timestamptz not null,
  primary key (user_id, id)
);

-- Finished quests. The id comes from the day and the quest, so each is kept once a day.
create table public.quest_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id bigint not null,
  quest text not null check (quest in ('train', 'water', 'park', 'food')),
  name text not null,
  xp integer not null check (xp >= 0),
  -- The practice walk finished it, not the person.
  demo boolean not null default false,
  finished_at timestamptz not null,
  primary key (user_id, id)
);

-- What "About you" asks, and the spot picked on the map. All of it can be skipped.
alter table public.profiles
  add column height_cm numeric(5, 2) check (height_cm between 90 and 250),
  add column weight_kg numeric(5, 2) check (weight_kg between 25 and 350),
  -- { "Running": "3–4" }: each activity, and how many days a week. Null when they did not say how often.
  add column activities jsonb not null default '{}' check (jsonb_typeof(activities) = 'object'),
  add column places text[] not null default '{}',
  add column times text[] not null default '{}',
  add column company text[] not null default '{}',
  add column home_lat double precision check (home_lat between -90 and 90),
  add column home_lng double precision check (home_lng between -180 and 180);

-- The same rules as the first tables: people see and change only their own rows, and signed-out visitors get nothing.
alter table public.workout_logs enable row level security;
alter table public.quest_logs enable row level security;

create policy "Own workout logs" on public.workout_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own quest logs" on public.quest_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.workout_logs, public.quest_logs from anon;
grant select, insert, update, delete on public.workout_logs, public.quest_logs to authenticated;
