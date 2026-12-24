# Overworld

Overworld is a fitness game, built as a Next.js web app for the Sarvam hackathon.

## Status

The repository has the app's setup and the coach. The other pages are being added one pull request at a time.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. The coach is at `/coach`. It needs a Sarvam API key: copy `.env.example` to `.env.local` and add yours. `npm run typecheck` checks the types and `npm run build` makes a production build.
