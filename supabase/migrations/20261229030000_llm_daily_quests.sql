-- Existing plans remain available until an LLM has generated a replacement.
alter table public.daily_quests add column ai_generated boolean not null default false;

create function public.save_daily_quest(
  p_user uuid, p_day date, p_expected jsonb, p_plan jsonb, p_completed text[], p_regenerate boolean
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare q public.daily_quests; slot text; revised jsonb := p_plan;
begin
  if auth.uid() is distinct from p_user and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Account required';
  end if;
  select * into strict q from public.daily_quests where user_id = p_user and day = p_day for update;
  if q.plan <> p_expected or (q.ai_generated and not p_regenerate) then
    return to_jsonb(q) - 'user_id';
  end if;
  if p_regenerate then
    foreach slot in array array['train','water','park','food'] loop
      if slot = any(coalesce(p_completed, '{}')) then
        revised := jsonb_set(revised, array[slot], q.plan -> slot);
      end if;
    end loop;
  end if;
  update public.daily_quests set plan = revised, ai_generated = true
    where user_id = p_user and day = p_day returning * into q;
  return to_jsonb(q) - 'user_id';
end;
$$;
revoke all on function public.save_daily_quest(uuid,date,jsonb,jsonb,text[],boolean) from public, anon;
grant execute on function public.save_daily_quest(uuid,date,jsonb,jsonb,text[],boolean) to authenticated, service_role;
grant execute on function public.generate_daily_quests(uuid,timestamptz) to service_role;

create function public.prepare_llm_daily_quest(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q public.daily_quests;
begin
  q := public.generate_daily_quests(p_user, now());
  return to_jsonb(q) - 'user_id';
end;
$$;
revoke all on function public.prepare_llm_daily_quest(uuid) from public, anon, authenticated;
grant execute on function public.prepare_llm_daily_quest(uuid) to service_role;

-- The scheduled worker processes a bounded batch. Accounts without a timezone
-- are skipped until the browser registers one.
create function public.due_llm_quest_users(p_limit integer)
returns table(user_id uuid) language sql security definer set search_path = '' as $$
  select p.id from public.profiles p
  where p.time_zone is not null and not exists (
    select 1 from public.daily_quests q where q.user_id = p.id
      and q.day = (now() at time zone p.time_zone)::date and q.ai_generated
  )
  -- Rotate the order each tick so a failing account cannot block the batch.
  order by md5(p.id::text || floor(extract(epoch from now()) / 300)::text)
  limit least(greatest(p_limit, 1), 50);
$$;
revoke all on function public.due_llm_quest_users(integer) from public, anon, authenticated;
grant execute on function public.due_llm_quest_users(integer) to service_role;

create extension if not exists pg_net with schema extensions;

-- Configure these two values in Supabase Vault to enable midnight generation.
-- Without them, generation happens when the account opens the app.
create function public.dispatch_llm_daily_quests() returns void
language plpgsql security definer set search_path = '' as $$
declare endpoint text; token text;
begin
  select decrypted_secret into endpoint from vault.decrypted_secrets where name = 'quest_worker_url' limit 1;
  select decrypted_secret into token from vault.decrypted_secrets where name = 'quest_worker_token' limit 1;
  if endpoint is null or token is null then return; end if;
  perform net.http_post(url := endpoint, headers := jsonb_build_object(
    'Content-Type', 'application/json', 'Authorization', 'Bearer ' || token
  ), body := '{}'::jsonb, timeout_milliseconds := 55000);
end;
$$;
revoke all on function public.dispatch_llm_daily_quests() from public, anon, authenticated;
select cron.unschedule('daily-quest-generation');
select cron.schedule('daily-quest-generation', '*/5 * * * *', 'select public.dispatch_llm_daily_quests()');
