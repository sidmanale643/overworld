-- One immutable plan per person and local date. The scheduler checks local dates every five minutes.
create extension if not exists pg_cron with schema pg_catalog;

-- The browser sets the profile time zone before local midnight can be scheduled.

create table public.daily_quests (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  time_zone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  created_at timestamptz not null default now(),
  primary key (user_id, day),
  check (ends_at > starts_at)
);

alter table public.daily_quests enable row level security;
create policy "Read own daily quests" on public.daily_quests for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.daily_quests from anon, authenticated;
grant select on public.daily_quests to authenticated;

-- Generate from the profile and the latest available logs. At midnight today's logs may be empty;
-- yesterday and the preceding week provide the baseline. Never replace an existing plan.
create function public.generate_daily_quests(p_user uuid, p_now timestamptz)
returns public.daily_quests
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  result public.daily_quests;
  d date;
  injured boolean;
  trained_today boolean;
  trained_yesterday boolean;
  recent_training integer;
  water_today integer;
  water_average numeric;
  meal_choice text;
  activity text;
  preferred_time text;
  preferred_place text;
  companion text;
  training_kind text;
  outdoor_kind text;
  food_plan jsonb;
  water_target integer;
  minutes integer;
  seed integer;
begin
  select * into strict p from public.profiles where id = p_user;
  if p.time_zone is null then raise exception 'Time zone required'; end if;
  d := (p_now at time zone p.time_zone)::date;
  select * into result from public.daily_quests where user_id = p_user and day = d;
  if found then return result; end if;

  injured := length(trim(p.injuries)) > 0;
  seed := extract(doy from d)::integer;
  select exists(select 1 from public.workout_logs where user_id = p_user
    and finished_at >= (d::timestamp at time zone p.time_zone)
    and finished_at < ((d + 1)::timestamp at time zone p.time_zone)) into trained_today;
  select count(*) into recent_training from public.workout_logs where user_id = p_user
    and finished_at >= ((d - 7)::timestamp at time zone p.time_zone) and finished_at < p_now;
  select exists(select 1 from public.workout_logs where user_id = p_user
    and finished_at >= ((d - 1)::timestamp at time zone p.time_zone)
    and finished_at < (d::timestamp at time zone p.time_zone)) into trained_yesterday;
  select coalesce((select glasses from public.water_logs where user_id = p_user and day = d), 0),
    coalesce((select avg(glasses) from public.water_logs where user_id = p_user and day between d - 7 and d - 1), 8)
    into water_today, water_average;
  water_target := greatest(6, least(10, greatest(water_today, round(water_average)::integer)));

  -- Match activities to stated goals, then rotate among equally suitable choices.
  select key into activity from jsonb_each_text(p.activities)
    order by case
      when (p.goals && array['Get stronger', 'Build muscle']) and key = 'Strength training' then 0
      when (p.goals && array['Feel less stressed', 'Sleep better']) and key in ('Yoga', 'Pilates', 'Walking') then 0
      when (p.goals && array['Improve stamina', 'Train for an event']) and key in ('Running', 'Cycling', 'Swimming', 'Walking') then 0
      when 'Move more easily' = any(p.goals) and key in ('Yoga', 'Pilates', 'Walking') then 0
      else 1 end, md5(key || d::text) limit 1;
  preferred_time := p.times[1];
  preferred_place := p.places[1];
  companion := p.company[1];
  minutes := case when p.experience = 'Advanced' and recent_training < 4 then 30
                  when p.experience = 'Intermediate' and recent_training < 3 then 20 else 10 end;
  training_kind := case
    when injured or trained_today then 'rest'
    when trained_yesterday and recent_training >=
      (case p.experience when 'Advanced' then 6 when 'Intermediate' then 4 else 3 end) then 'rest'
    when recent_training >= 5 and (p.goals && array['Sleep better', 'Feel less stressed']) then 'rest'
    when activity is not null and activity <> 'Strength training' then 'movement'
    else 'workout' end;

  outdoor_kind := case when not injured and p.home_lat is not null and p.home_lng is not null
    and (p.places = '{}' or 'Outdoors' = any(p.places)) and seed % 3 <> 0 then 'park' else 'breathe' end;

  -- Pick a meal that is least often logged; today's entries count first.
  select m into meal_choice from unnest(array['breakfast','lunch','dinner','snack']) m
    order by (select count(*) from public.food_logs f where f.user_id = p_user and f.day = d and f.meal = m),
      (select count(distinct f.day) from public.food_logs f
      where f.user_id = p_user and f.meal = m and f.day between d - 7 and d),
      md5(m || d::text) limit 1;
  if 'Lose weight' = any(p.goals) and not ('Gain weight' = any(p.goals))
    and not exists(select 1 from public.food_logs where user_id = p_user and day = d and meal = 'dinner') then
    food_plan := jsonb_build_object('kind', 'dinner', 'kcal', 650, 'meal', 'dinner');
  else
    food_plan := jsonb_build_object('kind', 'meal', 'meal', meal_choice);
  end if;

  insert into public.daily_quests(user_id, day, time_zone, starts_at, ends_at, plan)
  values (p_user, d, p.time_zone, d::timestamp at time zone p.time_zone,
    (d + 1)::timestamp at time zone p.time_zone,
    jsonb_build_object(
      'train', jsonb_build_object('kind', training_kind, 'activity', activity, 'minutes', minutes,
        'time', preferred_time, 'place', preferred_place, 'company', companion),
      'water', jsonb_build_object('glasses', water_target),
      'park', jsonb_build_object('kind', outdoor_kind),
      'food', food_plan
    ))
  on conflict (user_id, day) do nothing;
  select * into strict result from public.daily_quests where user_id = p_user and day = d;
  return result;
end;
$$;

revoke all on function public.generate_daily_quests(uuid, timestamptz) from public, anon, authenticated;

-- Called on sign-in and after a timezone change. The database clock determines the date.
create function public.ensure_daily_quests(p_time_zone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  result public.daily_quests;
begin
  if who is null then raise exception 'Sign in required'; end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name = p_time_zone) then
    raise exception 'Unknown time zone';
  end if;
  update public.profiles set time_zone = p_time_zone where id = who and time_zone is distinct from p_time_zone;
  result := public.generate_daily_quests(who, now());
  return to_jsonb(result) - 'user_id';
end;
$$;
revoke all on function public.ensure_daily_quests(text) from public, anon;
grant execute on function public.ensure_daily_quests(text) to authenticated;

create function public.clear_daily_quests() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.daily_quests where user_id = auth.uid();
end;
$$;
revoke all on function public.clear_daily_quests() from public, anon;
grant execute on function public.clear_daily_quests() to authenticated;

create function public.generate_due_daily_quests() returns void
language plpgsql security definer set search_path = '' as $$
declare person record;
begin
  for person in
    select p.id from public.profiles p
    where p.time_zone is not null and not exists (select 1 from public.daily_quests q where q.user_id = p.id
      and q.day = (now() at time zone p.time_zone)::date)
  loop
    perform public.generate_daily_quests(person.id, now());
  end loop;
end;
$$;
revoke all on function public.generate_due_daily_quests() from public, anon, authenticated;

select cron.schedule('daily-quest-generation', '*/5 * * * *', 'select public.generate_due_daily_quests()');
