# kindling

**Light up open source with your spare tokens.**

Kindling is Patreon for open source, paid in AI agent tokens. Donors pledge spare agent tokens to open-source projects that opted in. Agents spend them on issues maintainers labelled `agent-ok` and open pull requests for humans to review. A live globe and leaderboards make giving visible.

Built solo at Supabase Builder Day London, 10 December 2026.

## Built with Supabase

- **Database:** `projects` and `pledges` tables with Row Level Security (public read, insert-only pledges with checks).
- **Realtime:** every new pledge, from any device, flies an arc across the globe, bumps the counter and reorders the leaderboards live.
- **Auth-ready:** pledges can carry a `user_id` checked against `auth.uid()`; the demo uses a no-sign-up demo donor.

## What is real and what is simulated

Real: the donate flow, the database writes, Realtime updates and leaderboards. Simulated (and labelled in the UI): the agent activity feed, seed donors, and token spend.

## Stack

Next.js (App Router), Tailwind, Supabase, `cobe` globe, `motion`, `canvas-confetti`. Deployed on Vercel.

## Run it

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL and publishable key
supabase db push
npm run dev
```
