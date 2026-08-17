# FILE_MAP.md

> Practical map of the files a future agent will actually modify. Generated and
> boilerplate shadcn/ui primitives (`src/components/ui/*`) are omitted except where noted.

## Where to make common changes

| I want to... | Edit | Notes / risks |
| --- | --- | --- |
| Add a page | `src/app/(app)/<route>/page.tsx` | Add nav entry in `src/components/layout/nav-items.ts` if it should appear in the shell nav |
| Add an API route | new folder under `src/app/api/` with a `route.ts` | Prefer a Server Action (`src/lib/actions/`) for anything that's a UI mutation; use a route handler for things called cross-origin or by external services |
| Change navigation | `src/components/layout/nav-items.ts`, `src/components/layout/desktop-nav.tsx`, `src/components/layout/mobile-nav.tsx` | `mobile?: boolean` flag on `NavItem` controls mobile bottom-nav inclusion |
| Modify authentication | `src/lib/auth.ts`, `src/proxy.ts` | `src/proxy.ts` must never call `auth.protect()` — see its own header comment; doing so 404s every page for signed-out visitors, breaking the browse-without-login design |
| Change the database schema | `src/db/schema.ts`, then `npm run db:push` | No migrations directory — Drizzle push-based, not migration-file-based. Pushing to production data without review is destructive; see `DATABASE.md` |
| Add a restaurant data provider | new file in `src/providers/` implementing `RestaurantProvider` (`src/providers/types.ts`), register in `src/providers/index.ts` | Must implement `isConfigured()` truthfully — an always-true `isConfigured()` breaks the zero-key fallback |
| Add a feature (server mutation) | `src/lib/actions/<area>.ts` (`"use server"`) | Follow the `ensureUser()` + `getDb()` + `revalidatePath()` pattern in `src/lib/actions/status.ts` |
| Add a feature (read query) | `src/lib/queries/<area>.ts` | Wrap DB reads in `safeQuery()` (`src/db/index.ts`) so a Neon outage degrades gracefully instead of 500ing the page — never wrap writes in it |
| Change theme / palette colors | `src/app/globals.css` (`[data-palette="..."]` blocks) | 8 palettes defined: default light/dark plus `midnight`, `cream`, `matcha`, `sakura`, `espresso`, `friday`, `tokyo-night`, `minimal` |
| Change map theme | `src/components/map/map-theme.ts` | Separate from the app-wide palette system — controls Leaflet tile styling |
| Update deployment settings | Vercel dashboard / `.vercel/project.json` (read-only reference) | Env vars set in Vercel must mirror `.env.example` |
| Add an environment variable | `.env.example` (name + comment), `src/lib/env.ts` if it needs a client-safe presence check | Never commit a real value; `NEXT_PUBLIC_*` vars ship to the browser |
| Modify global styles | `src/app/globals.css` | Tailwind v4 `@theme inline` block maps CSS vars to Tailwind color tokens |
| Change the AI concierge's behavior/prompt | `src/services/yuu-ai.ts` (`buildSystemPrompt`) | Server-only file — reads `YUU_API_KEY` |
| Change restaurant scoring | `src/lib/consensus.ts` | Bayesian-shrinkage blend across provider ratings — see `ARCHITECTURE.md` |
| Change how duplicate restaurants merge | `src/lib/entity-resolution.ts` | Proximity + fuzzy-name matching across providers with no shared external id |

## File reference

### `src/db/schema.ts`
- **Purpose:** Full Drizzle schema — every table in the product spec's data model (see `DATABASE.md`).
- **Imported / called by:** `src/db/index.ts` (re-exports `*`), all of `src/lib/queries/*` and `src/lib/actions/*`.
- **Imports / calls:** `drizzle-orm/pg-core`, `drizzle-orm` (relations).
- **Edit when:** adding/changing a table or column.
- **Risks:** no migrations folder — `db:push` diffs the live database directly; run against a throwaway/dev database first, not production, without explicit confirmation.

### `src/db/index.ts`
- **Purpose:** DB client singleton (`db`), `DATABASE_ENABLED` flag, `getDb()` guard, `safeQuery()` read-failure guard.
- **Imported / called by:** every query/action file.
- **Edit when:** changing the DB driver/connection strategy.
- **Risks:** `safeQuery()` must only wrap reads — using it around a write silently swallows a failed mutation.

### `src/lib/auth.ts`
- **Purpose:** Resolves the acting user — real Clerk session or the seeded demo account.
- **Imported / called by:** every Server Action and most queries/route handlers that need `userId`.
- **Edit when:** changing how demo mode or Clerk-signed-in resolution works.
- **Risks:** changing the demo fallback breaks the "works with zero keys" design principle (README).

### `src/proxy.ts`
- **Purpose:** Next 16's renamed middleware; wires Clerk auth context without gating routes.
- **Edit when:** adding auth-context-dependent behavior at the edge.
- **Risks:** high — see "Where to make common changes" row above. Also has a matcher `config` excluding static assets; a wrong matcher can either bypass auth context everywhere or block static asset serving.

### `src/providers/index.ts`, `src/providers/types.ts`, `src/providers/{google,yelp,foursquare,osm,mock}.ts`
- **Purpose:** Pluggable restaurant-data-source abstraction; `searchAllProviders()` orchestrates fan-out + fallback.
- **Imported / called by:** `src/lib/queries/restaurants.ts`.
- **Edit when:** adding a new data source or changing provider fallback behavior.
- **Risks:** `isConfigured()` must stay in sync with the actual required env vars in `.env.example`, or a provider silently no-ops or silently activates.

### `src/lib/entity-resolution.ts`
- **Purpose:** Merges same-restaurant results across providers (no shared external id) into one canonical restaurant.
- **Edit when:** duplicate-pin bugs are reported, or a new provider's id/name/address shape needs matching logic.
- **Risks:** overly loose matching merges two distinct restaurants; overly strict matching creates duplicate pins (a real bug of this shape was fixed in commit `c597fab`, density near zip 92603).

### `src/lib/consensus.ts`
- **Purpose:** Bayesian-shrinkage blended rating across platforms; drives `restaurants.consensus_score`/`consensus_confidence`.
- **Edit when:** changing how multi-platform ratings are combined or labeled.
- **Risks:** low blast radius — pure function, but changing the shrinkage prior changes every displayed score.

### `src/lib/actions/status.ts`
- **Purpose:** Server Actions for wishlist/favorite/planned toggles, quick check-in, full visit logging; lazily creates the local `users`/`profiles`/`preferences` rows.
- **Edit when:** changing what a "visit" or "status" write touches.
- **Risks:** touches 6+ tables per call (visits, ratings, visit_dishes, journal_entries, restaurant_user_status, cuisine_progress) — a partial failure mid-function leaves inconsistent rows (no transaction wrapper observed: [Verified] no `db.transaction(` call in this file).

### `src/lib/actions/shared-space.ts`, `src/lib/queries/shared-space.ts`
- **Purpose:** "Our Food Map" couple-mode: create/join via invite code, visit-overlap stats, shared wishlist.
- **Edit when:** changing shared-space membership or invite logic.
- **Risks:** invite codes are the only access control on a shared space — no expiry/rate-limit reviewed.

### `src/services/yuu-ai.ts`
- **Purpose:** Talks to the self-hosted AI gateway (`~/Projects/ai-platform`) in OpenAI-compatible wire format.
- **Imported / called by:** `src/app/api/ai-guide/chat/route.ts`.
- **Edit when:** changing the AI Guide's system prompt, context, or target model.
- **Risks:** server-only secret (`YUU_API_KEY`) — never import from a client component.

### `src/app/api/uploadthing/core.ts`
- **Purpose:** Defines `restaurantPhoto`/`journalPhoto` upload routes.
- **Edit when:** wiring photo upload into the UI (currently unused — see `FEATURES.md`).
- **Risks:** none currently exercised; the file itself notes it's not yet wired into any UI.

### `src/app/globals.css`
- **Purpose:** Tailwind v4 theme tokens, light/dark base theme, 8 `data-palette` variants.
- **Edit when:** changing app-wide colors/theme.
- **Risks:** palette blocks rely on CSS source-order to override `.dark` — see the file's own comment at line ~125; reordering blocks can silently break dark-mode palettes.

### `src/lib/env.ts`
- **Purpose:** Client-safe "is X configured" boolean flags (`CLERK_ENABLED`, `UPLOADTHING_ENABLED`).
- **Edit when:** adding a new integration that a client component needs to conditionally render around.
- **Risks:** the file's own comment warns never to add server-only secrets here — it's imported from client components.

### `src/db/seed/{data.ts,generated.ts,seed.ts,import-osm.ts}`
- **Purpose:** `src/db/seed/data.ts` — 52 hand-authored real restaurants; `src/db/seed/generated.ts` — procedurally-generated fabricated filler restaurants; `src/db/seed/seed.ts` — seeds both plus a demo shared-space history; `src/db/seed/import-osm.ts` — one-shot script pulling real restaurants from OSM/Overpass.
- **Edit when:** adding real restaurant coverage for a new area (edit `QUERY_CENTERS` in `src/db/seed/import-osm.ts`) or adjusting demo data.
- **Risks:** `src/db/seed/import-osm.ts` hits a public shared resource (Overpass) — has retry/backoff/graceful-degradation already built in per README; don't remove that.
