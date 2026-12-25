# Overworld

Overworld is a fitness web app with an AI coach you can type or talk to in 11 languages. Tell the coach what you ate, check the meal card it shows you, and log it with one tap.

It is being built into a game played on a map of your own streets, where finishing workouts, meals, water and walks colours the map in. **The game part is not in this repository yet.** What you can use today is the coach, food and water logging, and your profile.

Built with Next.js, Supabase and Sarvam's language and speech models, for the Sarvam hackathon.

- [What works today](#what-works-today)
- [Run it on your computer](#run-it-on-your-computer)
- [If something goes wrong](#if-something-goes-wrong)
- [How it works](#how-it-works)
- [Change the code](#change-the-code)

## What works today

| Page | What you can do |
| --- | --- |
| `/sign-in` | Make an account or sign in, with an email and a password. |
| `/coach` | Ask about food, training and rest, by typing or talking. Say what you ate to get a meal card you can correct and log. |
| `/food` | Log meals from a list of 70 foods, or add calories only. Count glasses of water. See what you ate on past days. |
| `/profile` | Set your name, goals, experience, injuries, units and the coach's language. |

These are saved to your account: chats, food, water, your profile details and the coach's language.

**Not working yet:**

- **Today, Workout and Progress** are in the menu, but open a "page not found" error.
- **Workouts can't be logged.** The coach can read them from the database, but no page adds any, so it says you have none.
- **The level and XP** at the top of each page are made up.
- **The gym map** on the profile is a drawing. A moved pin goes back when you reload.
- **"Delete my data"** on the profile deletes nothing.
- **The home page, `/`,** only shows the app's name. Start at `/sign-in`.

## Run it on your computer

### 1. Get what you need

- [Node.js](https://nodejs.org) 22.18 or later.
- A Supabase project, which holds the accounts and data. If you are on the team, use the shared `overworld` project. If not, [set up your own](#use-your-own-supabase-project) first.
- A Sarvam API key, from the [Sarvam dashboard](https://dashboard.sarvam.ai). Only the coach needs it.

### 2. Download and install

```bash
git clone https://github.com/sidmanale643/overworld.git
cd overworld
npm install
cp .env.example .env.local
```

### 3. Add your keys

Open `.env.local` and fill these in. Git ignores this file, so your keys stay on your computer.

| Setting | Needed? | What it is for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | The address of the Supabase project. The team's is already filled in. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Lets the app reach that project. No page opens without it. Find it in the Supabase dashboard, under Project Settings > API Keys. |
| `SARVAM_API_KEY` | For the coach | The coach's replies, listening and voice. |
| `DAYTONA_API_KEY` | No | Lets the coach run code for longer sums. Get one from [Daytona](https://app.daytona.io). |
| `SUPABASE_DB_PASSWORD` | No | Only for changing the team's database. The app never uses it. |

### 4. Start the app

```bash
npm run dev
```

Open <http://localhost:3000/sign-in> and make an account. The password needs at least 8 characters. You then land on the coach.

To check that it works, send the coach "I had two rotis and dal". It should reply with a meal card.

## If something goes wrong

| What you see | What to do |
| --- | --- |
| "Supabase is not set up", or the build fails on `/profile` | Fill in both `NEXT_PUBLIC_SUPABASE_` settings in `.env.local`, then restart the app. |
| The coach says "I could not answer that" | Check `SARVAM_API_KEY` and restart the app. The terminal shows the exact error. |
| You are always sent to `/sign-in` | You are signed out. Every page except `/` and `/sign-in` needs an account. |
| "Check your email" after signing up, but no email comes | Your Supabase project asks for email confirmation. Turn it off, as in step 3 of [using your own project](#use-your-own-supabase-project). |
| The microphone does not work | Allow it in the browser. Browsers only offer it on `localhost` or an `https` address. |

## How it works

### The coach

The coach is an AI agent, built with [Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview). The code is in `app/coach/agent/`. For each message:

1. If you talked, Sarvam's **Dictate** turns up to 30 seconds of speech into text.
2. **Sarvam 105B** writes the reply. If it fails or takes too long, **GLM 5.3 Flash** answers instead, also through Sarvam.
3. Before replying, the model can look up the food list, your profile, your workouts from the last 12 weeks, and what you ate and drank today. It is told never to guess these.
4. If you said what you ate, it shows a meal card. Nothing is logged until you press the card's button.
5. Sarvam's **Bulbul v3** can read the reply aloud.

It speaks Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. The rest of the app is in English.

With a Daytona key, the coach can also run commands on a temporary machine that has no internet access and is deleted after the reply. The food list, your workouts and today's food are copied to it. Your profile is not.

### The food list

The 70 foods are in `app/food/foods.ts`, with numbers worked out from [USDA FoodData Central](https://fdc.nal.usda.gov). 28 of them are estimates, marked in the file. The app reads a copy from the database, and uses the file if the database can't be reached.

### Accounts and saved data

- **Sign-in:** `proxy.ts` checks every request. Signed-out visitors are sent to `/sign-in`, and the coach's API answers them with a 401 error.
- **Saving:** chats, food and water are written to the browser first, then copied to your account by `app/account/`. If the connection drops, they are sent when it comes back.
- **Privacy:** database rules (row level security) let each person read and change only their own rows.

## Change the code

### Where things are

| Folder | What is in it |
| --- | --- |
| `app/coach/`, `app/food/`, `app/profile/`, `app/sign-in/` | One folder for each page |
| `app/api/coach/` | The server side of the coach: replies, listening and speaking |
| `app/account/` | Copies data between the browser and the account |
| `app/history/` | The log of past days |
| `lib/supabase/` | The database connection and its types |
| `lib/training/` | Sums for workouts, units and weeks |
| `supabase/` | The database's tables, rules and food data |

`app/workout/` and `app/progress/` only hold sample data for pages that are not here yet.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app at <http://localhost:3000> and reloads it as you edit |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Makes a production build. Needs both `NEXT_PUBLIC_SUPABASE_` settings |
| `npm start` | Runs the production build |

Changes go to `main` through pull requests. Run `npm test`, `npm run typecheck` and `npm run build` before you open one.

### Change the team's database

> [!WARNING]
> `npm run db:push` and `npm run db:seed` change the live database that everyone shares. There is no test copy.

They need `SUPABASE_DB_PASSWORD` in `.env.local`.

**To change the tables:**

1. Run `npx supabase migration new <name>`, and write the SQL in the file it makes in `supabase/migrations/`.
2. Run `npm run db:push` to apply it.
3. Run `npm run db:types` to update `lib/supabase/database.types.ts`.

**To change the food list:**

1. Edit `app/food/foods.ts`.
2. Run `node supabase/make-seed.mjs` to update `supabase/seed.sql`.
3. Run `npm run db:seed` to load it. This needs `psql`, which comes with PostgreSQL. The app shows the change within about ten minutes.

### Use your own Supabase project

1. Make a project in the [Supabase dashboard](https://supabase.com/dashboard).
2. After `npm install`, create the tables and load the foods. Your project's ID is in its dashboard address.

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-id>
   npx supabase db push --remote --include-seed
   ```

3. In the dashboard's Authentication settings for email sign-in, turn off "Confirm email". Supabase's built-in mailer only sends to the project's own team, so other people would never get the link. To keep confirmation on, set up your own SMTP server first.
4. Put your project's URL and publishable key in `.env.local`.

The `npm run db:` commands always go to the team's project. To use them with yours, change the address in `supabase/db.sh`.
