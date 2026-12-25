# Overworld

Overworld is a fitness game, built as a Next.js web app for the Sarvam hackathon.

## Status

The repository has the app's setup and the coach. The other pages are being added one pull request at a time.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The coach is at `/coach`. It needs a Sarvam API key: copy `.env.example` to `.env.local` and add yours. With a [Daytona](https://www.daytona.io) key as well, the coach can run bash commands for sums and comparisons, on a throwaway machine that is deleted after each reply. `npm run typecheck` checks the types and `npm run build` makes a production build.

## Database

The data lives in Supabase (project `overworld`, Mumbai). Put the project URL and publishable key in `.env.local`, as `.env.example` shows. You can find both in the dashboard under Project Settings > API Keys.

- `supabase/migrations/` holds the schema: profiles, chats and messages, food logs and water logs. Each row belongs to one signed-in person, and row level security keeps it private to them.
- `lib/supabase/client.ts` gives client components a Supabase client, and `lib/supabase/server.ts` gives one to server components and route handlers.
- To change the schema, add a migration with `npx supabase migration new <name>`. Apply it with `npm run db:push`, then run `npm run db:types` to regenerate `lib/supabase/database.types.ts`. Both commands need `SUPABASE_DB_PASSWORD` in `.env.local`.

The pages still keep their data in the browser until sign-in is added.
