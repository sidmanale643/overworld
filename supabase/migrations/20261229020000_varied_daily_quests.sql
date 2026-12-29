-- Improve future plans without changing quests already assigned.
-- Rank suitable challenges by goals and recent assignments. Regeneration also
-- avoids the previous choice when another suitable option exists.
create function public.enrich_daily_quest_plan(p_user uuid, p_day date, p_plan jsonb, p_previous jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  result jsonb := p_plan;
  activity text;
  challenge text;
  chosen_meal text;
  protein numeric;
  focus text;
begin
  select * into strict p from public.profiles where id = p_user;

  if result #>> '{train,kind}' <> 'rest' then
    select a.key into activity from jsonb_each_text(p.activities) a
    order by
      case
        when p.goals && array['Get stronger','Build muscle'] and a.key = 'Strength training' then 0
        when p.goals && array['Feel less stressed','Sleep better','Move more easily'] and a.key in ('Yoga','Pilates','Walking') then 0
        when p.goals && array['Improve stamina','Train for an event'] and a.key in ('Running','Cycling','Swimming','Walking','Hiking','Skipping') then 0
        when 'Get better at a sport' = any(p.goals) and a.key in ('Cricket','Badminton','Football','Tennis','Table tennis','Basketball','Volleyball','Hockey','Kabaddi','Martial arts') then 0
        when 'Have fun' = any(p.goals) and a.key in ('Dance','Hiking','Cricket','Badminton','Football') then 0
        else 2 end
      + case when a.key = p_previous #>> '{train,activity}' then 10 else 0 end
      + least(3, (select count(*)::integer from public.daily_quests q where q.user_id = p_user
          and q.day between p_day - 3 and p_day - 1 and q.plan #>> '{train,activity}' = a.key)),
      md5(a.key || p_day::text)
    limit 1;
    if activity is not null then
      result := jsonb_set(result, '{train,activity}', to_jsonb(activity));
      result := jsonb_set(result, '{train,kind}', to_jsonb(case when activity = 'Strength training' then 'workout'::text else 'movement'::text end));
    end if;
    focus := case
      when result #>> '{train,kind}' = 'workout' then 'form'
      when activity in ('Cricket','Badminton','Football','Tennis','Table tennis','Basketball','Volleyball','Hockey','Kabaddi','Martial arts') then 'skill'
      when activity in ('Yoga','Pilates','Dance') or p.goals && array['Feel less stressed','Sleep better'] then 'easy'
      when p.goals && array['Improve stamina','Train for an event'] and p.experience <> 'Beginner' then 'intervals'
      else 'steady' end;
    result := jsonb_set(result, '{train,focus}', to_jsonb(focus));
  end if;

  select c.kind into challenge from (
    select 'breathe'::text as kind, case when p.goals && array['Feel less stressed','Sleep better'] then 0 else 2 end as priority
    union all select 'windDown', case when 'Sleep better' = any(p.goals) then 0 else 3 end
    union all select 'daylight', case when 'Stay healthy' = any(p.goals) then 0 else 2 end
    union all select 'mobility', case when 'Move more easily' = any(p.goals) then 0 else 3 end
      where length(trim(p.injuries)) = 0
    union all select 'park', 1 where length(trim(p.injuries)) = 0 and p.home_lat is not null and p.home_lng is not null
      and (p.places = '{}' or 'Outdoors' = any(p.places))
  ) c
  order by c.priority + case when c.kind = p_previous #>> '{park,kind}' then 10 else 0 end
    + (select count(*)::integer from public.daily_quests q where q.user_id = p_user
        and q.day between p_day - 3 and p_day - 1 and q.plan #>> '{park,kind}' = c.kind),
    md5(c.kind || p_day::text)
  limit 1;
  result := jsonb_set(result, '{park,kind}', to_jsonb(challenge));

  -- Select a meal with little logged today, rotating away from recent assignments.
  select m into chosen_meal from unnest(array['breakfast','lunch','dinner','snack']) m
  order by (select count(*) from public.food_logs f where f.user_id = p_user and f.day = p_day and f.meal = m),
    case when m = p_previous #>> '{food,meal}' then 1 else 0 end,
    (select count(*) from public.daily_quests q where q.user_id = p_user and q.day between p_day - 3 and p_day - 1
      and q.plan #>> '{food,meal}' = m),
    md5(m || p_day::text)
  limit 1;
  select coalesce(sum(f.protein), 0) into protein from public.food_logs f
    where f.user_id = p_user and f.day = p_day and f.meal = chosen_meal;
  if p.goals && array['Get stronger','Build muscle','Gain weight'] and protein < 15 then
    result := jsonb_set(result, '{food}', jsonb_build_object('kind','protein','meal',chosen_meal,'grams',15));
  else
    result := jsonb_set(result, '{food}', jsonb_build_object('kind','meal','meal',chosen_meal));
  end if;
  return result;
end;
$$;

create or replace function public.regenerate_daily_quests(p_time_zone text, p_completed text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  previous public.daily_quests;
  fresh public.daily_quests;
  revised jsonb;
  slot text;
begin
  if who is null then raise exception 'Sign in required'; end if;
  perform public.ensure_daily_quests(p_time_zone);
  select * into strict previous from public.daily_quests
    where user_id = who and day = (now() at time zone p_time_zone)::date for update;
  delete from public.daily_quests where user_id = who and day = previous.day;
  fresh := public.generate_daily_quests(who, now());
  revised := public.enrich_daily_quest_plan(who, fresh.day, fresh.plan, previous.plan);
  foreach slot in array array['train','water','park','food'] loop
    if slot = any(coalesce(p_completed, '{}')) then
      revised := jsonb_set(revised, array[slot], previous.plan -> slot);
    end if;
  end loop;
  update public.daily_quests set plan = revised where user_id = who and day = fresh.day returning * into fresh;
  return to_jsonb(fresh) - 'user_id';
end;
$$;
revoke all on function public.enrich_daily_quest_plan(uuid, date, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.generate_daily_quests(p_user uuid, p_now timestamptz)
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
  if found then
    update public.daily_quests set plan = public.enrich_daily_quest_plan(p_user, d, plan, null)
      where user_id = p_user and day = d;
  end if;
  select * into strict result from public.daily_quests where user_id = p_user and day = d;
  return result;
end;
$$;

