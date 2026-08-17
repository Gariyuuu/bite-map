# ARCHITECTURE.md

> Technical architecture reference for Bite Map. All claims [Verified] from reading the
> source at commit `c6d81c4` unless marked otherwise.

## System overview

```mermaid
graph TD
  U[Browser] --> MW[src/proxy.ts — Clerk middleware, non-gating]
  MW --> RSC[Next.js App Router — src/app]
  RSC --> Q[src/lib/queries/*]
  RSC --> A[src/lib/actions/* — server actions]
  Q --> DB[(Neon Postgres via src/db)]
  A --> DB
  Q --> PROV[src/providers/* — restaurant data adapters]
  PROV --> GAPI[Google Places API]
  PROV --> YAPI[Yelp API]
  PROV --> FAPI[Foursquare API]
  PROV --> OSM[OSM/Overpass API]
  PROV --> MOCK[src/db/seed data — mock fallback]
  RSC --> YUU[src/services/yuu-ai.ts]
  YUU --> YUUAPI[api.gariyuuu.com — self-hosted AI gateway]
  RSC --> UT[UploadThing — not yet wired into UI]
  MW --> CLERK[Clerk — auth]
```

## Frontend structure

Next.js 16 App Router, `src/app`. Route groups:
- `(app)` — the authenticated-shell app: `map`, `discover`, `journal`, `photo-journal`
  (+ `[id]` editor), `collections` (+ `[id]`), `ai-guide`, `profile`, `restaurant/[id]`,
  `shared`, `year-in-food`, `updates`, all wrapped by `src/components/layout/app-shell.tsx`
  via `src/app/(app)/layout.tsx`.
- `sign-in/[[...sign-in]]`, `sign-up/[[...sign-up]]` — Clerk-hosted auth pages.
- `src/app/layout.tsx` — root layout; `src/app/manifest.ts` — PWA manifest.

Client vs. server components are not annotated file-by-file here; most page components
issue server-side data fetches (via `src/lib/queries/*`) and pass data down, with
interactive pieces (map canvas, dialogs, forms) as client components (`"use client"`
grep not run exhaustively — treat per-file `"use client"` directives as source of truth).

## Backend structure

No standalone backend process. All server logic is Next.js server-side: Route Handlers
under `src/app/api/*`, and Server Actions under `src/lib/actions/*` (all files start with
`"use server"`). Both call into `src/lib/queries/*` (reads) or write directly via Drizzle
(`src/db`).

## Server / client boundaries

- `src/services/yuu-ai.ts` is documented in its own header comment as server-only (reads
  `YUU_API_KEY`).
- `src/lib/env.ts` explicitly separates client-safe presence checks (`CLERK_ENABLED`,
  `UPLOADTHING_ENABLED`, both driven by `NEXT_PUBLIC_*` vars) from server-only secrets,
  with a comment warning not to import secrets into that file.
- `src/db/index.ts` (`db`, `getDb()`) is imported only from server files (queries,
  actions, route handlers) — [Verified] by grep, no client-component imports of `@/db`.

## Request lifecycle

1. Request hits `src/proxy.ts` (Next 16's renamed `middleware.ts`). If Clerk env vars are
   both set, `clerkMiddleware()` runs to populate auth context; otherwise it's a no-op
   passthrough. It deliberately never calls `auth.protect()` — see the file's own comment:
   gating routes would 404 every page for a signed-out visitor, breaking the
   browse-without-login design.
2. App Router resolves the route; Server Components call `src/lib/queries/*` for reads.
3. `getCurrentUserId()` (`src/lib/auth.ts`) resolves the acting user: real Clerk `userId`
   if signed in and Clerk is configured, else `DEMO_USER_ID` ("demo_user_you") always.
4. Mutations go through Server Actions (`src/lib/actions/*`), which call `getDb()` (throws
   a clear error if `DATABASE_URL` isn't set) and `revalidatePath()` the affected routes.

## Data flow

Reads: `queries/*` → `providers/searchAllProviders()` (if no DB-backed restaurant data
requested) or Drizzle select (if `DATABASE_ENABLED`) → `src/lib/entity-resolution.ts` merges
multi-provider results into canonical restaurants → `src/lib/consensus.ts` computes a blended
score → response shaped as `RestaurantCard` (`src/types/ui.ts`).

Writes: Server Action → Drizzle insert/upsert → `revalidatePath()` on the relevant pages
(no client-side cache invalidation library in use).

## Routing and rendering strategy

Standard App Router file-based routing; no `generateStaticParams` observed for the
dynamic segments checked (`restaurant/[id]`, `collections/[id]`, `photo-journal/[id]`) —
[Inferred] these render dynamically per request. `src/app/(app)/loading.tsx` provides a
route-level loading UI (added in commit `2b68424`).

## State management

No global client state library (no Redux/Zustand/Jotai in `package.json`). State is
React local state plus a few React Context providers: `src/components/shared/
theme-provider.tsx` (light/dark, via `next-themes`), `palette-provider.tsx` (the 8
`data-palette` themes), `src/components/shared/location-provider.tsx` (consent + coordinates, persisted to
`localStorage` only per README's privacy section).

## Authentication flow

Clerk (`@clerk/nextjs@^7.7.1`). `src/lib/auth.ts`:
- `getCurrentUserId()` — real Clerk session if `CLERK_ENABLED`, else `DEMO_USER_ID`.
- `getCurrentUserProfile()` — real Clerk user record, or a hardcoded demo profile.
- No local user row is required to exist before first write — `ensureUser()` in
  `src/lib/actions/status.ts` lazily creates `users`/`profiles`/`preferences` rows on
  first mutation, with a comment noting no Clerk webhook is wired for user sync.

## Authorization flow

No role/permission system beyond "signed in vs. demo user." Server Actions and queries
scope by `userId` obtained from `getCurrentUserId()`, but do not independently verify
resource ownership beyond `WHERE user_id = <the requesting user's own id>` — [Verified]
pattern in `src/lib/actions/status.ts`. No admin role exists in the schema. See
`SECURITY_REVIEW.md` for the authorization gaps this implies.

## Database access pattern

Drizzle ORM (`drizzle-orm@^0.45.2`) over `@neondatabase/serverless` (HTTP driver,
`neon-http`), no connection pooling config beyond what Neon's HTTP driver provides. All
DB access funnels through `src/db/index.ts`'s `db` / `getDb()` / `safeQuery()`. Reads use
`safeQuery()` (added in the most recent commit, `c6d81c4`) so a Neon error degrades to an
empty result instead of a 500; writes intentionally do not use `safeQuery()` so a failed
write still surfaces.

## Storage flow

Photo uploads: UploadThing (`src/app/api/uploadthing/core.ts` defines `restaurantPhoto`
and `journalPhoto` file routes, middleware resolves `userId` via `getCurrentUserId()`).
[Verified] the router file's own comment: "Not yet wired into any UI." No env var is set
locally (`UPLOADTHING_TOKEN` absent from `.env.local`), so this path is unexercised.

## External API flow

`src/providers/*` — one adapter per restaurant data source (`src/providers/google.ts`, `src/providers/yelp.ts`,
`src/providers/foursquare.ts`, `src/providers/osm.ts`, `src/providers/mock.ts`), each implementing `RestaurantProvider`
(`src/providers/types.ts`: `isConfigured()`, `searchNearby()`, `getById()`).
`src/providers/index.ts`'s `searchAllProviders()` fans out to every provider whose
`isConfigured()` is true (checked via presence of the relevant API key env var, or
`ENABLE_OSM_PROVIDER=true` for OSM), in parallel via `Promise.allSettled`, and falls back
to `mockProvider` if none are configured. Currently (per `.env.local`) none of
`GOOGLE_PLACES_API_KEY` / `YELP_API_KEY` / `FOURSQUARE_API_KEY` / `ENABLE_OSM_PROVIDER`
are set, so live search always uses mock/DB-seeded data, not a live provider call.

Real restaurants are imported into the DB offline via `src/db/seed/import-osm.ts` (a
one-shot script, not a live request-path provider) against the public Overpass API, with
retries across two mirrors and per-neighborhood graceful failure (per README).

## Real-time / multiplayer

None. "Our Food Map" (`/shared`) shared-space feature (`src/lib/actions/shared-space.ts`,
`src/lib/queries/shared-space.ts`) is invite-code based and polls/reloads on navigation —
no websockets or live sync observed.

## Background jobs / Scheduled jobs

None found in the repo (no cron config, no queue, no `/api/cron` route).

## Caching

Next's `fetch` cache (`next: { revalidate }`) at 1-6 hour windows on provider fetches, per
README's "API cost protection" section — [Verified by README claim, not independently
traced through every provider file in this pass].

## Error handling

Route handlers return `NextResponse.json({ error })` with appropriate status codes (e.g.
400 for missing lat/lng in `/api/restaurants/nearby`, 502 for a failed YUU call in
`/api/ai-guide/chat`). Read-query failures are caught by `safeQuery()` and degrade to a
safe default (see Database access pattern). Write failures are not caught at the
query-layer and propagate to the Server Action caller.

## Logging

`console.error` / `console.log` only (56 `console.log` occurrences repo-wide per the
audit sweep) — no structured logging or external log aggregation configured.

## Analytics

None found (no analytics SDK in `package.json`).

## Payments

None — no billing/payments code or dependency in this repo.

## Email

None — no email-sending code or dependency in this repo.

## Deployment architecture

Vercel (`.vercel/project.json`: project `bite-map`, org `team_gofGt63nGGecSpDl9hBbsFWm`).
Confirmed live and responding 200 at `https://bite-map.vercel.app` (page title reads
"Bite Map") as of this audit. See `DEPLOYMENT.md`.

## Scaling considerations

Neon Postgres scale-to-zero (serverless) via `@neondatabase/serverless`. Bounding-box
pre-filter before haversine sort in `src/lib/queries/restaurants.ts` (`boxDegrees()`)
avoids full table scans on nearby search, per README's cost-protection section.

## Security boundaries

See `SECURITY_REVIEW.md` (this repo is public on GitHub, so a full internal security
write-up is kept in a separate, publish-safe file rather than root `SECURITY.md`).

## Major architectural risks

- No test suite (`TESTING.md`) — every behavioral claim above is read-not-run except
  where a live `curl`/browser check is noted.
- Server Actions authorize purely by scoping queries to `getCurrentUserId()`'s own id;
  there is no separate authorization/ownership-check layer to audit as a single seam.
- Demo-mode writes: with no Clerk keys, every visitor writes as the same
  `demo_user_you` account — acceptable for a personal/demo app, would need addressing
  before any real multi-user public launch.
