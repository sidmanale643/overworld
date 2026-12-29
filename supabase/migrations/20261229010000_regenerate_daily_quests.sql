-- Replace today's plan on request while keeping completed quest slots intact.
create function public.regenerate_daily_quests(p_time_zone text, p_completed text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  previous public.daily_quests;
  fresh public.daily_quests;
  p public.profiles;
  revised jsonb;
  activity text;
  meal text;
begin
  if who is null then raise exception 'Sign in required'; end if;
  perform public.ensure_daily_quests(p_time_zone);
  select * into strict p from public.profiles where id = who;
  select * into strict previous from public.daily_quests
    where user_id = who and day = (now() at time zone p.time_zone)::date for update;
  delete from public.daily_quests where user_id = who and day = previous.day;
  fresh := public.generate_daily_quests(who, now());
  revised := fresh.plan;

  -- Prefer another suitable activity, while retaining recovery recommendations.
  if not ('train' = any(coalesce(p_completed, '{}'))) and revised #>> '{train,kind}' <> 'rest' then
    select key into activity from jsonb_each_text(p.activities)
      order by case
        when (p.goals && array['Get stronger', 'Build muscle']) and key = 'Strength training' then 0
        when (p.goals && array['Feel less stressed', 'Sleep better', 'Move more easily']) and key in ('Yoga', 'Pilates', 'Walking') then 0
        when (p.goals && array['Improve stamina', 'Train for an event']) and key in ('Running', 'Cycling', 'Swimming', 'Walking') then 0
        else 1 end,
        case when key = previous.plan #>> '{train,activity}' then 1 else 0 end, random()
      limit 1;
    if activity is not null then
      revised := jsonb_set(revised, '{train,activity}', to_jsonb(activity));
      revised := jsonb_set(revised, '{train,kind}', to_jsonb(case when activity = 'Strength training' then 'workout'::text else 'movement'::text end));
    end if;
  end if;

  if not ('food' = any(coalesce(p_completed, '{}'))) and revised #>> '{food,kind}' = 'meal' then
    select m into meal from unnest(array['breakfast','lunch','dinner','snack']) m
      order by (select count(*) from public.food_logs f where f.user_id = who and f.day = fresh.day and f.meal = m),
        case when m = previous.plan #>> '{food,meal}' then 1 else 0 end,
        (select count(distinct f.day) from public.food_logs f where f.user_id = who and f.meal = m
          and f.day between fresh.day - 7 and fresh.day), random()
      limit 1;
    revised := jsonb_set(revised, '{food,meal}', to_jsonb(meal));
  end if;

  if 'train' = any(coalesce(p_completed, '{}')) then revised := jsonb_set(revised, '{train}', previous.plan -> 'train'); end if;
  if 'water' = any(coalesce(p_completed, '{}')) then revised := jsonb_set(revised, '{water}', previous.plan -> 'water'); end if;
  if 'park' = any(coalesce(p_completed, '{}')) then revised := jsonb_set(revised, '{park}', previous.plan -> 'park'); end if;
  if 'food' = any(coalesce(p_completed, '{}')) then revised := jsonb_set(revised, '{food}', previous.plan -> 'food'); end if;
  update public.daily_quests set plan = revised where user_id = who and day = fresh.day returning * into fresh;
  return to_jsonb(fresh) - 'user_id';
end;
$$;
revoke all on function public.regenerate_daily_quests(text, text[]) from public, anon;
grant execute on function public.regenerate_daily_quests(text, text[]) to authenticated;
