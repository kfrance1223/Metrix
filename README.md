# MetriX

A personal life-metrics dashboard. Log entries against weighted categories and get one overall score.

Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4 and Supabase.

## Setup

1. `bun install`
2. Create `.env.local` with your Supabase project's values:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   ```

3. Apply the SQL files in `supabase/migrations/` in order.
4. `bun run dev`, then open http://localhost:3000

## Commands

| Command | Does |
| --- | --- |
| `bun run dev` | Dev server |
| `bun run build` | Production build |
| `bun run lint` | ESLint |
| `bunx tsc --noEmit` | Type check |
| `bun run gen:types` | Regenerate `types/database.ts` from the local Supabase database |

Architecture and conventions are in [AGENTS.md](AGENTS.md).
