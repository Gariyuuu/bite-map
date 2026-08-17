@AGENTS.md

# CLAUDE.md — Bite Map

> Operating manual for every Claude session in this repo. Read this first.
> Last synced: 2026-08-17 · Confidence tags: [Verified] [Inferred] [Unknown] [Needs confirmation] [Outdated]

The `@AGENTS.md` line above is Next.js's own auto-regenerated agent note (rewritten by
`next dev` — see `node_modules/next/dist/server/lib/generate-agent-files.js`), not
project content. It just flags that this Next.js version may differ from training data.
The rest of this file is Bite Map's actual operating manual.

## Project identity

- **Name:** Bite Map
- **One-sentence description:** A personal food-exploration operating system — an
  interactive restaurant map, a food/visit journal, and a drag-and-drop photo scrapbook,
  built to be explored solo or with a partner.
- **Product summary:** Three core systems (map, journal, photo journal) orbit a
  Discover → Visit → Check Off → Rate → Photograph → Journal → Remember → Discover Again
  loop, plus a shared "Our Food Map" couple mode, gamification, a Year-in-Food recap, and
  an AI food concierge (YUU).
- **Target audience:** [Inferred] the repo owner and a partner, personal-use scale, not
  built as a multi-tenant public product (see auth/authorization notes below).
- **Main user problem:** tracking real restaurant visits/ratings/photos over time, and
  discovering new places, without a generic restaurant-finder UX.
- **Development stage:** [Inferred] beta — Phases 1-8 of the product spec are built per
  README and verified live at `https://bite-map.vercel.app`, but zero automated tests
  exist and a few features are schema-only (see `FEATURES.md`).
- **Production status:** Live at `https://bite-map.vercel.app` (Vercel), confirmed 200
  with correct page title during this audit.
- **Repository type:** single app (Next.js App Router), no monorepo tooling.

## Current status

- **Current stable state:** clean `main` branch, tree clean, deployed and reachable.
- **Last completed milestone:** `safeQuery()` wrapper on read queries (commit `c6d81c4`)
  so a Neon outage degrades gracefully instead of 500ing pages.
- **Current active task:** `T-001` — fix shared-wishlist authorization gaps in
  `src/lib/actions/shared-space.ts` (not started; see `TASKS.md`).
- **Exact stopping point:** n/a — no in-progress work was inherited; `T-001` hasn't been
  started.
- **Blockers:** none.
- **Highest-priority next task:** `T-001`.
- **Under construction:** nothing actively — `T-002`/`T-003`/`T-004` in `TASKS.md` are
  queued, not started.

## Technology stack

| Layer | Technology | Version | Source |
| --- | --- | --- | --- |
| Language | TypeScript | ^5 | `package.json` devDependencies |
| Framework | Next.js (App Router) | 16.3.0 | `package.json` |
| Package manager | npm | — | `package-lock.json` present |
| Runtime | React | 19.2.8 | `package.json` |
| Frontend UI | shadcn/ui (`shadcn` ^4.16.2), `@base-ui/react` ^1.7.0, Tailwind CSS ^4 | | `package.json`, `components.json` |
| Backend | Next.js Route Handlers + Server Actions | — | `src/app/api/*`, `src/lib/actions/*` |
| Database | Neon Postgres (serverless) | `@neondatabase/serverless` ^1.1.0 | `package.json` |
| ORM | Drizzle ORM | ^0.45.2 (drizzle-kit ^0.31.10) | `package.json` |
| Auth | Clerk | `@clerk/nextjs` ^7.7.1 | `package.json` |
| Storage | UploadThing | `uploadthing` ^7.7.4 | `package.json` (not currently wired into UI) |
| Hosting | Vercel | — | `.vercel/project.json` |
| Maps | Leaflet + react-leaflet | ^1.9.4 / ^5.0.0 | `package.json` |
| AI | Self-hosted OpenAI-compatible gateway (YUU / `~/Projects/ai-platform`) | — | `src/services/yuu-ai.ts` |
| Testing | none configured | — | no test runner in `package.json` |
| Build / lint | ESLint 9, `eslint-config-next` 16.3.0 | — | `eslint.config.mjs` |
| Validation | zod | ^4.4.3 | `package.json` |
| Notifications | sonner | ^2.0.7 | `package.json` |
| Animation | framer-motion | ^13.0.0 | `package.json` |

## Essential commands

| Purpose | Command | Working directory |
| --- | --- | --- |
| Install | `npm install` | repo root |
| Dev | `npm run dev` | repo root |
| Build | `npm run build` | repo root |
| Start (prod) | `npm run start` | repo root |
| Lint | `npm run lint` | repo root |
| Type-check | via `npm run build` (no standalone script) | repo root |
| Unit / integration / E2E tests | none exist | — |
| DB push (schema) | `npm run db:push` (`node --env-file=.env.local ... drizzle-kit push`) | repo root |
| DB seed | `npm run db:seed` (`tsx --env-file=.env.local src/db/seed/seed.ts`) | repo root |
| DB studio | `npm run db:studio` | repo root |
| Import real restaurants (OSM) | `npx tsx --env-file=.env.local src/db/seed/import-osm.ts` | repo root — edit `QUERY_CENTERS` first |
| Deploy | `vercel --prod` (or push-triggered — deploy trigger not independently verified, see `DEPLOYMENT.md`) | repo root |

## Repository structure

```
src/
  app/            Next.js App Router — (app) authenticated shell, api/, sign-in, sign-up
  components/     map/, restaurants/, journal/, photo-journal/, shared/, ai/,
                  year-in-food/, layout/, ui/ (shadcn primitives), updates/
  providers/      Restaurant data source adapters (google, yelp, foursquare, osm, mock)
  services/       yuu-ai.ts — AI concierge abstraction (server-only)
  lib/            consensus.ts, entity-resolution.ts, actions/, queries/, achievements.ts,
                  auth.ts, env.ts, geo.ts, filters.ts, etc.
  db/             schema.ts (full Drizzle schema), index.ts, seed/
  types/          restaurant.ts, ui.ts, photo-journal.ts
```

Full per-file detail in `FILE_MAP.md`; full architecture in `ARCHITECTURE.md`.

## Architecture summary

Single Next.js 16 app, no separate backend service. Every integration (DB, auth,
restaurant data providers, uploads, AI) is optional and independently detected at
runtime, falling back to a safe default when unconfigured — the "works with zero keys"
design principle (`DECISIONS.md` D-001). Reads flow through `src/lib/queries/*` (wrapped
in `safeQuery()` for graceful DB-failure degradation); writes flow through
`"use server"` Server Actions in `src/lib/actions/*`. Full detail in `ARCHITECTURE.md`.

## Coding conventions

- Provider/adapter pattern for pluggable integrations (`isConfigured()` + fallback) —
  [Verified from repo, established convention, follow it for any new integration].
- Server Actions always: check `DATABASE_ENABLED` and throw a friendly error if not
  configured, resolve `getCurrentUserId()`, `revalidatePath()` affected routes —
  [Verified from repo, `src/lib/actions/status.ts`].
- Queries wrap DB reads in `safeQuery()`; writes never use `safeQuery()` — [Verified,
  explicitly documented in `src/db/index.ts`'s own comment].
- Types: `NormalizedRestaurant` (provider contract) vs. `RestaurantCard` (UI contract) are
  deliberately separate shapes — [Verified, README's Architecture section].

## UI and design system

Tailwind v4 + shadcn/ui. Two independent theme systems: light/dark (`next-themes`) and 8
full `data-palette` themes (`src/app/globals.css`, persisted to `localStorage`). Full
detail, including the CSS source-order gotcha for palettes, in `UI_SYSTEM.md`.

## Environment setup

| Variable | Purpose | Required | Used in | Client/Server | Sensitive |
| --- | --- | --- | --- | --- | --- |
| `DATABASE_URL` | Neon Postgres connection | No (mock mode without it) | `src/db/index.ts` | Server | Yes |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk auth | No (demo user without it) | Clerk provider | Client-safe | No |
| `CLERK_SECRET_KEY` | Clerk auth | No | Clerk server SDK | Server | Yes |
| `GOOGLE_PLACES_API_KEY` / `YELP_API_KEY` / `FOURSQUARE_API_KEY` | Live restaurant data | No (mock fallback) | `src/providers/*` | Server | Yes |
| `ENABLE_OSM_PROVIDER` | Opt into live OSM/Overpass provider | No (default false) | `src/providers/osm.ts` | Server | No |
| `UPLOADTHING_TOKEN` / `NEXT_PUBLIC_UPLOADTHING_APP_ID` | Photo uploads | No (unwired currently) | `src/app/api/uploadthing/*` | Mixed | Token is sensitive |
| `YUU_API_URL` / `YUU_API_KEY` | AI concierge | No ("connect YUU" fallback) | `src/services/yuu-ai.ts` | Server | Key is sensitive |
| `YUU_MODEL` | AI model override | No (defaults "Yuu no Sekai") | `src/services/yuu-ai.ts` | Server | No |

`.env.example` has the full list with descriptive comments — keep it in sync with any new
`process.env.*` reference. Never record real values anywhere, including here.

## Database summary

Neon Postgres + Drizzle, push-based schema (no migrations directory), 20+ tables covering
users, restaurants (canonical + per-provider sources), visits/ratings, journal, photo
journal boards, collections/wishlist, shared spaces, gamification, and AI conversations.
Full detail, including the ER diagram, in `DATABASE.md`.

## Authentication and authorization

Clerk populates auth context but middleware (`src/proxy.ts`) never gates routes —
deliberate, see `DECISIONS.md` D-003. Signed-out visitors (or when Clerk isn't
configured) are treated as one shared `demo_user_you` account. No role system, no admin
flag. Authorization is "scope every query to the caller's own id," with two known gaps in
the shared-wishlist actions — see `SECURITY_REVIEW.md` and `T-001` in `TASKS.md`.

## API and integrations

4 Route Handlers, ~15 Server Actions. Full detail (params, auth, known issues per
endpoint) in `API_REFERENCE.md`.

## Testing and verification

No automated tests exist. `TESTING.md` has the manual smoke-test checklist — treat it as
the actual regression suite for this project.

## Deployment

Vercel, project `bite-map`, live at `https://bite-map.vercel.app`. Full detail in
`DEPLOYMENT.md`.

## DO NOT CHANGE WITHOUT REVIEW

| File / system | Why it's dangerous | What breaks | Do this instead |
| --- | --- | --- | --- |
| `src/proxy.ts` | Adding `auth.protect()` or route gating here 404s every route for signed-out visitors and non-browser callers — this exact regression happened once already (fixed in commit `b0ca4ae`) | Browse-without-login design, the app's core product thesis | Add auth checks inside individual pages/actions via `getCurrentUserId()`, never at the middleware layer |
| `src/db/schema.ts` + `npm run db:push` | No migrations history; `push` diffs directly against the live database | Could silently drop/alter columns against a populated database | Review the `drizzle-kit push` confirmation prompt carefully before accepting; consider a Neon branch snapshot first for anything destructive |
| `src/lib/auth.ts` (`DEMO_USER_ID` fallback) | Removing or changing the demo fallback breaks "works with zero keys" everywhere at once | Every unauthenticated page/action | Keep the fallback; add real auth checks alongside it, not instead of it |
| `src/db/index.ts` (`safeQuery`) | Wrapping a write in `safeQuery()` silently swallows a failed mutation instead of surfacing it | Data loss appears successful to the user | Only ever wrap reads; writes must propagate errors |
| `.env.example` / `src/lib/env.ts` | Adding a server secret to `src/lib/env.ts` (imported by client components) would leak it to the browser | Secret exposure | Server secrets stay `process.env.X` reads inside server-only files only |

## Known issues

### `ISSUE-001` — Shared-wishlist actions missing authorization checks

- **Severity:** low today (no adversarial multi-tenant users), would be higher at real
  multi-user scale
- **Description:** `removeFromSharedWishlist` has no ownership/membership check at all;
  `addToSharedWishlist`/`toggleWishlistVote` don't verify the caller belongs to the
  target shared space.
- **Affected files:** `src/lib/actions/shared-space.ts`
- **Reproduction:** call any of the three functions with a `wishlistId`/`sharedSpaceId`
  belonging to a space the caller isn't a member of — the write/delete succeeds anyway.
- **Suspected cause:** the pattern used everywhere else (scope by `getCurrentUserId()`)
  wasn't applied to these three functions, likely an oversight rather than a deliberate
  choice — no comment justifies the omission.
- **Fixes already attempted:** none.
- **Recommended next investigation:** none needed — the fix is straightforward, see
  `TASKS.md` `T-001`.
- **Workaround:** none needed at current scale.
- **Status:** open, tracked as `T-001`.

### `ISSUE-002` — README.md claims AI response cards aren't built; they are

- **Severity:** low (documentation accuracy only)
- **Description:** README's "Build order / what's implemented" section lists "AI
  response cards (the AI Guide replies with plain text, not the spec's visual 'Tonight's
  Pick' cards)" under "Not yet built" — but commit `270b64e` added this feature and it's
  fully wired (`src/lib/ai-recommendation.ts`, `src/components/ai/recommendation-card.tsx`,
  rendered in `src/components/ai/yuu-chat.tsx`).
- **Affected files:** `README.md`
- **Suspected cause:** README wasn't updated when the feature shipped in a later commit.
- **Recommended next investigation:** none needed — just edit README's "Not yet built"
  list.
- **Status:** open, tracked as `T-002`.

## AI working instructions

**Before any meaningful coding task:** read this file, `PROJECT_STATE.md`, `TASKS.md`,
and whichever technical doc covers the area you're touching · run `git status` and
`git log -10` · confirm the work described isn't already done (this repo has shipped
fast — check before assuming a gap is real) · identify risk before touching anything in
the "DO NOT CHANGE WITHOUT REVIEW" table above.

**After any meaningful coding task:** update `PROJECT_STATE.md` and `TASKS.md` · append a
new entry to `SESSION_LOG.md` (top of file, never rewrite past entries) · update whichever
of `ARCHITECTURE.md` / `FEATURES.md` / `API_REFERENCE.md` / `DATABASE.md` / `TESTING.md` /
`DEPLOYMENT.md` / `SECURITY_REVIEW.md` your change actually affects · add a `DECISIONS.md`
entry for anything non-obvious · run `npm run lint` and `npm run build` and record the
actual result, not an assumption.

**Always:** never claim a feature works without tracing UI → server → DB, this codebase
has genuinely finished features sitting next to genuinely schema-only stubs and the two
look identical from the file tree alone · never add a secret value to any memory doc ·
never modify `.env.local` values, only `.env.example` names/comments · never run
`db:push` against a populated database without explicit confirmation from whoever's
running the session · never remove the demo-user auth fallback · record uncertainty with
`[Unknown]`/`[Needs confirmation]` rather than guessing.
