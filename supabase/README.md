# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Daily quests

Apply all migrations, including `20261229030000_llm_daily_quests.sql`. Set
`SARVAM_API_KEY` on the Next.js server. The server asks Sarvam 105B for a JSON schema
response, validates the result and tries `glm5.3-flash` if the first model fails.
The prompt includes goals, experience, injuries, height and weight, activity frequency,
preferences, recent workout sets, water and food logs, today's calories and macros,
completed quests, and recent plans. Profile names and coordinates are not sent.
The app uses a local rules plan if generation is unavailable. Regeneration keeps completed slots.

Signed-in plans are stored per account and local date. The app generates a plan on first
access if the scheduled worker has not already generated it. Guests send their browser
context to the same server endpoint and keep the resulting plan in the browser.

For generation around local midnight, set `SUPABASE_SERVICE_ROLE_KEY` and
`QUEST_WORKER_TOKEN` in the Next.js server environment. Set Supabase Vault secrets
`quest_worker_url` to the deployed `/api/quests/scheduled` URL and
`quest_worker_token` to the same worker token. The cron job
`daily-quest-generation` calls the worker every five minutes. The worker processes
up to six due accounts per invocation; accounts without a registered timezone are skipped.
Without these settings, generation happens on demand. Check `cron.job` and
`net._http_response` in Supabase for scheduled calls. See the
[Supabase Cron guide](https://supabase.com/docs/guides/cron).
