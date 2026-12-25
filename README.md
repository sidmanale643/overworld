# Overworld

Overworld is a fitness game played on a map of your own streets. You train, eat and drink through the day, with a coach who speaks 11 languages. It is a Next.js web app, built for the Sarvam hackathon.

## Status

Pages are added one pull request at a time. These work now:

| Page | What it does |
| --- | --- |
| `/sign-in` | Make an account or sign in with an email and a password. |
| `/coach` | Chat with the coach by typing or talking. Tell it what you ate and it shows a meal card, which you can correct and log. |
| `/food` | Log food for each meal from a list of 70 foods, or add the calories only. Count glasses of water, and look back at past days. |
| `/profile` | Set your name, goals, experience, injuries, units and the coach's language. |

Today, Workout and Progress are in the menu, but their pages are not here yet. Chats, food, water and the profile are saved to your account. The level and XP are still made up, and the coach works from a made-up profile, training plan and day of food.

## Run it

You need Node.js 22 or later.

```bash
npm install
cp .env.example .env.local
```

Add two keys to `.env.local`:

- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, from the Supabase dashboard. No page opens without it, because it is needed to check who is signed in.
- `SARVAM_API_KEY`, from the [Sarvam dashboard](https://dashboard.sarvam.ai). Only the coach needs it.

Then start the app, open http://localhost:3000/sign-in and make an account:

```bash
npm run dev
```

`npm run typecheck` checks the types and `npm run build` makes a production build, which needs the Supabase key too.

## The coach

The coach is an agent built with [Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview), in `app/coach/agent/`. Its models all run at Sarvam:

- **Chat:** Sarvam 105B. If it fails or takes too long, GLM 5.3 Flash answers instead.
- **Listening:** Dictate turns up to 30 seconds of speech into text.
- **Speaking:** Bulbul v3 reads replies aloud.

It speaks Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu.

It has tools that look up the food list, the profile, the training plan and today's food, and it is told to take its numbers from them and never guess. With a [Daytona](https://www.daytona.io) key in `DAYTONA_API_KEY`, it can also run bash commands for sums and comparisons, on a throwaway machine that is deleted after each reply.

The numbers in the food list are worked out from USDA FoodData Central. For 28 of the 70 foods they are estimates, and the list marks which.

## Database

The data lives in Supabase (project `overworld`, Mumbai). Put the project URL and publishable key in `.env.local`, as `.env.example` shows. You can find both in the dashboard under Project Settings > API Keys.

- `supabase/migrations/` holds the schema: profiles, chats and messages, and logs of food, water, workouts and quests. Each row belongs to one signed-in person, and row level security keeps it private to them.
- `lib/supabase/client.ts` gives client components a Supabase client, and `lib/supabase/server.ts` gives one to server components and route handlers.
- To change the schema, add a migration with `npx supabase migration new <name>`. Apply it with `npm run db:push`, then run `npm run db:types` to regenerate `lib/supabase/database.types.ts`. Both commands need `SUPABASE_DB_PASSWORD` in `.env.local`.
- The food list is written in `app/food/foods.ts`, and the food page and the coach read the copy in the `foods` table (`app/food/loadFoods.ts`). After changing it, run `node supabase/make-seed.mjs` and `npm run db:seed`. The app shows the change within about ten minutes. If the database can't be reached, both use the list in the app.

Pages read and write the browser's storage. `app/account/` keeps that and the signed-in person's account the same, so the app also works offline.

## Sign-in

People sign in with an email and a password at `/sign-in`, which also has the form to make an account. `proxy.ts` keeps the session fresh. It sends signed-out visitors from any page except `/` and `/sign-in` to the sign-in page, and turns them away from the API with a 401.

Email confirmation is off in the Supabase project, because Supabase's built-in mailer only sends to the project team. To turn it on, set up custom SMTP in Supabase first (Authentication > Emails). The sign-up form already tells people to check their email when no session comes back.
