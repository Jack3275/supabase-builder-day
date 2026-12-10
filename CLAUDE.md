# CLAUDE.md

Solo entry for Supabase Builder Day London (10 Dec 2026). 90 minutes to build and ship.

- Stack: Next.js App Router + Supabase (auth, Postgres, Realtime, Storage), Tailwind, shadcn/ui.
- Never commit `.env.local` or any secret key. Only `NEXT_PUBLIC_` values reach the browser. This repo is public.
- Every table gets RLS and policies. Schema changes go through `supabase migration new` + `supabase db push`.
- Run `npm run build` before every push. Commit small and often; keep the demo path working.
- Deploy: `vercel deploy --prod` (project `supabase-hackathon`, already linked).
