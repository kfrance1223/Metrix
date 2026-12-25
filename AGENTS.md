# AGENTS.md — MetriX

## Project Overview

MetriX is a personal life-metrics dashboard. Users define weighted **metric categories** (e.g. Fitness, Finance), each containing **submetrics** (e.g. Steps, Sleep) with configurable targets, tracking periods, and aggregation types. Entries are logged against submetrics and rolled up into a hierarchical scoring system that produces an overall "life score."

## Tech Stack

| Layer      | Choice                             |
| ---------- | ---------------------------------- |
| Framework  | Next.js 16 (App Router, RSC)       |
| Language   | TypeScript (strict)                |
| Styling    | Tailwind CSS v4 + shadcn (radix-nova style) |
| Database   | Supabase (Postgres + Auth + RLS)   |
| Charts     | Recharts 3                         |
| Auth       | Supabase magic link or email + password |
| Theme      | next-themes (dark/light toggle)    |
| Icons      | lucide-react                       |

## Commands

```bash
bun run dev        # Start dev server (localhost:3000)
bun run build      # Production build
bun run lint       # ESLint
bun test           # Unit tests
bunx tsc --noEmit  # Type check
bun run gen:types  # Regenerate types/database.ts from the local database
```

## Architecture

### Data Model (3-tier hierarchy)

```
metrics (category)  →  submetrics (tracked item)  →  submetric_entries (data point)
```

- **metrics**: user-owned categories with weight + color. RLS by `user_id`.
- **submetrics**: belong to a metric. Have `unit_type` (number|boolean|time|currency|percentage), `target_value`, `tracking_period` (daily|weekly|monthly), `aggregation_type` (sum|latest), weight.
- **submetric_entries**: individual logged values with `recorded_at` timestamp and optional note. RLS by `user_id`.
- **user_profiles**: one row per user storing fitness context (DOB, sex, height, weight, activity level, goal), finance context (income, expenses, debt, employment), and preferences (unit system, currency). RLS by `user_id`.
- **target_recommendations**: persisted personalized recommendations with accept/dismiss workflow. FK to `submetrics`, status lifecycle: `pending` → `accepted`/`dismissed`/`expired`. RLS by `user_id`.

DB schema: `supabase/migrations/`, applied in numeric order

### Scoring Pipeline (`lib/scoring.ts`)

All pure functions, no I/O:
1. `aggregateEntries()` — sum or latest within current tracking period
2. `normalizeValue()` — raw value → 0.0–1.0 score (capped)
3. `computeSubmetricScore()` → `computeMetricScore()` (weighted avg) → `computeOverallScore()` (weighted avg)

### Insights & Streaks (`lib/insights.ts`)

Pure functions operating on 30-day entry window:
- `computeSubmetricStreak()` — consecutive periods target was met
- `computeTrend()` — score change vs the same point in the previous period
- `generateDashboardInsights()` — top 5 insights (strength, decline, streak, attention, perfect)
- `generateProgressionRecommendations()` — suggest raising/lowering targets based on recent performance

### Chart History (`lib/history.ts`)

Pure functions, run on the server for the metric detail page:
- `computeScoreHistory()` — daily 0–100 score; null (a gap) when under half the weight was logged
- `computeDailyValues()` — one submetric's daily values

### Units and Currency (`lib/units.ts`, `lib/currency.ts`)

- Height and weight are stored in cm and kg; `unit_system` only changes how they're entered and shown
- The dashboard layout reads the profile currency and shares it through `CurrencyProvider`; client components call `useCurrency()` and pass it to `formatValue()`. Never hardcode "$"
- Currency items with `unit_label` null or "$" use the profile currency; any other label is shown as is. Amounts are never converted
- `convertUnit()` turns a recommended target into the item's own unit (hours/minutes, volumes)

### Personalized Recommendations (`lib/recommendations/`)

Pure computation layer generating evidence-based target recommendations from user profile data. No external APIs — all formulas are peer-reviewed and computed locally.

- **`constants.ts`** — All magic numbers: activity multipliers, calorie adjustments, protein ranges, sleep brackets, budget ratios
- **`fitness.ts`** — `computeBMR()` (Mifflin-St Jeor), `computeTDEE()`, `computeCalorieTarget()`, `computeProteinTarget()`, `computeStepTarget()`, `computeExerciseHoursPerDay()`, `computeSleepTarget()` (NSF), `computeWaterTarget()`, `generateFitnessRecommendations(profile)`
- **`finance.ts`** — `computeSavingsRate()` (50/30/20 rule), `computeEmergencyFundTarget()`, `computeInvestmentTarget()`, `generateFinanceRecommendations(profile)`
- **`engine.ts`** — `generateAllRecommendations(profile, metrics)` orchestrates formula generation + keyword-based submetric matching
- **`types.ts`** — Internal types (`FormulaResult`, `FitnessProfileInput`, `FinanceProfileInput`)

Recommendations are scoped to Fitness and Finance categories. Each formula carries `match_keywords`, which `engine.ts` compares with user-created submetric names.

### Server vs Client Split

**Server Components** (data fetching + score computation):
- `app/(dashboard)/page.tsx` — Dashboard
- `app/(dashboard)/metrics/page.tsx` — Metrics management
- `app/(dashboard)/metrics/[id]/page.tsx` — Metric detail
- `app/(dashboard)/onboarding/page.tsx` — New user onboarding
- `app/(dashboard)/profile/page.tsx` — User profile for personalized recommendations

**Client Components** (`"use client"`):
- `components/metrics/DashboardClient.tsx` — Dashboard interactivity
- `components/dashboard/LogToday.tsx` — Items still below target, with one-tap logging for yes/no items
- `components/metrics/MetricsPageClient.tsx` — Manage metrics and items: log, add, edit, delete
- `components/metrics/MetricDetailClient.tsx` — Metric detail layout; one 7/30/90-day range drives every chart
- `components/metrics/DetailedMetricCard.tsx` — Metric score over time
- `components/metrics/MetricChart.tsx` — One submetric's daily values in its own unit
- `components/metrics/LogEntryButton.tsx` — Opens `EntryForm` in a HeroUI modal
- `components/metrics/MetricForm.tsx` — Create or edit a metric (shown in `Modal`)
- `components/metrics/PersonalizedRecommendationsPanel.tsx` — Profile-based recommendation cards with accept/dismiss
- `components/onboarding/OnboardingClient.tsx` — Onboarding step 1: template selection. Step 2 is `/onboarding/profile`
- `components/profile/ProfileFormClient.tsx` — Multi-section profile form with progressive disclosure
- `components/providers/CurrencyProvider.tsx` — Profile currency for every page
- `components/providers/ThemeProvider.tsx` — next-themes wrapper
- `app/(dashboard)/settings/page.tsx` — Theme toggle + logout

### Server Actions (`lib/actions.ts`)

All mutations go through `'use server'` actions:
- `createMetric`, `updateMetric`, `deleteMetric`
- `createSubmetric`, `updateSubmetric`, `deleteSubmetric`
- `createSubmetricEntry`, `deleteSubmetricEntry`
- `createMetricsFromTemplates` (onboarding bulk create)
- `getUserProfile`, `upsertUserProfile` (profile CRUD; upsert expires pending recs, then `ProfileFormClient` calls `generateAndStoreRecommendations`)
- `generateAndStoreRecommendations` (runs engine, persists results, skips previously dismissed)
- `getPersonalizedRecommendations` (fetches pending recs with submetric/metric context)
- `acceptRecommendation`, `dismissRecommendation`, `acceptAllRecommendations` (recommendation workflow)

Each action authenticates via cookie, mutates via Supabase, then calls `revalidatePath()`.

### Routing

| URL              | Component              | Auth   |
| ---------------- | ---------------------- | ------ |
| `/`              | Dashboard              | Required |
| `/metrics`       | Metrics management     | Required |
| `/metrics/:id`   | Metric detail          | Required |
| `/profile`       | User profile + recs    | Required |
| `/onboarding`    | New user setup         | Required |
| `/onboarding/profile` | Optional profile step | Required |
| `/settings`      | Theme + account        | Required |
| `/login`         | Magic link or password | Public |
| `/auth/callback` | Supabase code exchange | Public |

Route group `(dashboard)` shares a layout with the `<Sidebar>`. Auth guard is in `middleware.ts`.

### Supabase Clients

- **Server**: `lib/supabase/server.ts` — uses `cookies()`, for RSC/actions/route handlers
- **Browser**: `lib/supabase/client.ts` — `createBrowserClient`, for client components
- **Middleware**: `lib/supabase/middleware.ts` — session refresh helper

### Path Aliases

`@/*` maps to project root (tsconfig paths).

### Loading and Errors

Don't add `loading.tsx` on Next 16.2: pages with one sometimes don't update after a server action (see TODO.md). `error.tsx` boundaries use `components/feedback/`. Pages throw when a fetch fails, so the error screen shows instead of empty data or 0% scores. Next.js hides server action error messages in production, so forms show their own text, never `err.message`.

### Theme

Amber/gold palette. CSS custom properties in `app/globals.css` with light and dark variants. Custom colors: `accent`, `pine`. Cards are flat: `rounded-2xl border border-card-border bg-card`.

### UI Components

Primitives in `components/ui/` (Button, Input, Select, and HeroUI-based Modal, ConfirmDeleteDialog, ActionsMenu) — not full shadcn component library. shadcn configured with `radix-nova` style in `components.json`.

## Conventions

- Day, week and month boundaries come from `getPeriodForDate()` in `lib/periods.ts` with the user's time zone (`getTimeZone()` on the server, from the `tz` cookie set by `TimeZoneSync`); never `setHours()` on the server
- Mutations always use Server Actions, never direct Supabase calls from client components
- Score computation happens server-side in page components, passed as props to client components
- All scoring/insights/recommendation functions are pure (no I/O) for testability
- Entries are fetched in 30-day windows for charts, filtered to current period for scores
- `revalidatePath()` after every mutation to bust Next.js cache. It re-renders the current page too, so don't also call `router.refresh()`
- Types mirror DB schema — interfaces in `types/index.ts`, enums from the generated `types/database.ts`
- Personalized recommendations coexist with progression-based recommendations on the dashboard, visually distinguished
- Profile save expires all pending recommendations and triggers fresh generation
- Dismissed recommendations are tracked by `formula_id + submetric_id` and won't re-suggest until profile changes

## Placeholders / Incomplete

- Tests (`bun test`) cover only period, streak, history, scoring, recommendation and unit logic in `lib/`
