-- Overworld's first tables: each person's profile, their chats with the coach, the food they log and the water
-- they drink. Every row belongs to one signed-in person, and row level security keeps it theirs.

-- Profiles. One per person, made when they sign up.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  goals text[] not null default '{}',
  experience text not null default 'Beginner' check (experience in ('Beginner', 'Intermediate', 'Advanced')),
  injuries text not null default '',
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  distance_unit text not null default 'km' check (distance_unit in ('km', 'miles')),
  language text not null default 'en' check (language in ('hi', 'en', 'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ta', 'te')),
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  houses integer not null default 0 check (houses >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Chats with the coach, and what was said in them.
create table public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- When something was last said.
  updated_at timestamptz not null default now()
);
create index chats_user_id_updated_at_idx on public.chats (user_id, updated_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sender text not null check (sender in ('me', 'coach')),
  lang text not null check (lang in ('hi', 'en', 'bn', 'gu', 'kn', 'ml', 'mr', 'or', 'pa', 'ta', 'te')),
  text text not null,
  -- The meal card the coach suggested, if any.
  meal jsonb,
  -- An error, not something the coach said.
  failed boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_chat_id_created_at_idx on public.messages (chat_id, created_at);
create index messages_user_id_idx on public.messages (user_id);

-- Food logged for a meal. The nutrition is copied in, so the log stays right if the food list changes.
create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null default current_date,
  meal text not null check (meal in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_id text not null,
  amount numeric(6, 2) not null check (amount > 0),
  kcal numeric(8, 2) not null check (kcal >= 0),
  protein numeric(8, 2) not null check (protein >= 0),
  carbs numeric(8, 2) not null check (carbs >= 0),
  fat numeric(8, 2) not null check (fat >= 0),
  created_at timestamptz not null default now()
);
create index food_logs_user_id_day_idx on public.food_logs (user_id, day);

-- Glasses of water, one row per person per day.
create table public.water_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null default current_date,
  glasses integer not null default 0 check (glasses between 0 and 40),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Keep updated_at current.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger chats_touch before update on public.chats for each row execute function public.touch_updated_at();
create trigger water_logs_touch before update on public.water_logs for each row execute function public.touch_updated_at();

-- A new message moves its chat to the top.
create function public.touch_chat() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.chats set updated_at = now() where id = new.chat_id;
  return new;
end;
$$;
create trigger messages_touch_chat after insert on public.messages for each row execute function public.touch_chat();

-- Make a profile for each new person.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.touch_chat() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Row level security: people see and change only their own rows.
alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.food_logs enable row level security;
alter table public.water_logs enable row level security;

create policy "Read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Own chats" on public.chats for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own messages" on public.messages for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.chats c where c.id = chat_id and c.user_id = (select auth.uid()))
  );

create policy "Own food logs" on public.food_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own water logs" on public.water_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- The Data API reaches tables only through these grants. Signed-out visitors get nothing.
revoke all on public.profiles, public.chats, public.messages, public.food_logs, public.water_logs from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.chats, public.messages, public.food_logs, public.water_logs to authenticated;
