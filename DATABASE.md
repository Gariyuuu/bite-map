# DATABASE.md

- **Provider:** Neon Postgres (serverless), via `@neondatabase/serverless@^1.1.0`.
- **Schema source:** `src/db/schema.ts` (single file, Drizzle ORM `drizzle-orm@^0.45.2`).
- **Migrations location:** none — `npm run db:push` (`drizzle-kit push`) diffs the live
  database directly from `src/db/schema.ts`. There is no migrations directory or history.
- **Seed files:** `src/db/seed/data.ts` (52 hand-authored real restaurants),
  `src/db/seed/generated.ts` (procedurally-generated fabricated restaurants),
  `src/db/seed/seed.ts` (seeds both + a demo "you + partner" shared-space history),
  `src/db/seed/import-osm.ts` (one-shot script importing real restaurants from OSM).
- **Generated types:** Drizzle infers types from `src/db/schema.ts` directly (`$inferInsert` /
  `$inferSelect` patterns used in `src/lib/actions/*`); no separate codegen step.

## Entity relationships

```mermaid
erDiagram
  users ||--o| profiles : has
  users ||--o| preferences : has
  users ||--o{ visits : logs
  users ||--o{ journal_entries : writes
  users ||--o{ collections : owns
  users ||--o{ achievements : unlocks
  restaurants ||--o{ restaurant_sources : "raw data from"
  restaurants ||--o{ restaurant_dishes : has
  restaurants ||--o{ restaurant_photos : has
  restaurants ||--o{ visits : "visited via"
  restaurants ||--o{ restaurant_user_status : "status per user"
  visits ||--o| ratings : has
  visits ||--o{ visit_dishes : has
  visits ||--o| journal_entries : "may produce"
  collections ||--o{ collection_restaurants : contains
  restaurants ||--o{ collection_restaurants : "in collections"
  restaurants ||--o{ wishlists : "wishlisted"
  shared_spaces ||--o{ shared_space_members : has
  shared_spaces ||--o{ food_dates : plans
  shared_spaces ||--o{ wishlists : "shared wishlist"
```

## Tables

Full field list is in `src/db/schema.ts`; summarized here rather than duplicated in full
(28 tables). Grouped as the schema file groups them:

- **Users / profiles / preferences:** `users` (mirrors Clerk user, `id` = Clerk user id),
  `profiles` (home location, theme/mapTheme choice), `preferences` (favorite/disliked
  cuisines, budget, travel radius, dietary restrictions, location consent).
- **Restaurants (canonical):** `restaurants` (has `is_fabricated: boolean` distinguishing
  real vs. demo-placeholder data — see README's "Real vs. demo restaurant data"),
  `restaurant_sources` (one row per restaurant×provider, unique on
  `(provider, external_id)`), `restaurant_dishes`, `restaurant_photos`.
- **Per-user relationship:** `restaurant_user_status` (composite PK
  `(user_id, restaurant_id)` — wishlist/favorite/planned/visit-count rollup, drives map
  markers), `visits`, `visit_dishes`, `ratings` (one-to-one with a visit).
- **Journal:** `journal_entries`, `journal_pages` (free-form canvas layout stored as
  `jsonb` — the Photo Journal board editor's data).
- **Collections / wishlist:** `collections`, `collection_restaurants` (composite PK),
  `wishlists` (per-user or per-shared-space, `votes: jsonb` array of user ids).
- **Shared (couple) mode:** `shared_spaces` (invite code), `shared_space_members`
  (composite PK, `role` enum owner/member), `food_dates` (planned outings with an
  `itinerary: jsonb` array).
- **Gamification:** `achievements` (composite PK `(user_id, key)`), `cuisine_progress`,
  `dish_progress` (schema exists, [Verified] no UI reads/writes it yet — see
  `FEATURES.md`).
- **AI:** `ai_conversations` (messages as `jsonb`, includes optional `cards`).

**Enums:** `price_level` (`$`…`$$$$`), `source_provider` (google/yelp/foursquare/osm/
mock/manual), `dish_priority` (9 values, e.g. `must_try`, `underrated`), `meal_type` (7
values), `collection_type` (custom/curated), `shared_role` (owner/member),
`food_date_status` (proposed/planned/completed/cancelled).

- **Row-level security:** none — Postgres RLS is not configured; all access control is
  application-layer (`WHERE user_id = getCurrentUserId()`).
- **Ownership rule:** every per-user row is scoped by `user_id` (Clerk id, or
  `demo_user_you` when signed out). No row-level check beyond the query's own `WHERE`
  clause — see `SECURITY_REVIEW.md`.
- **Deletion / cascade behavior:** most foreign keys use `onDelete: "cascade"` from the
  owning `users`/`restaurants` row (e.g. deleting a restaurant cascades its sources,
  dishes, photos, visits). A few use `"set null"` (e.g. `restaurant_photos
  .uploaded_by_user_id`, `journal_entries.restaurant_id`).
- **Retention:** no TTL/archival logic found.
- **Sensitive data:** `users.email` is the only PII field observed in the schema; no
  payment or health data.

## Access patterns

All reads funnel through `src/lib/queries/*`, most wrapped in `safeQuery()`
(`src/db/index.ts`) so a Neon error degrades to an empty/default result rather than
throwing (added commit `c6d81c4`, "Wrap query-layer reads in safeQuery to prevent Neon
errors from 500ing pages"). Writes go through `src/lib/actions/*` and are **not** wrapped
in `safeQuery()` by design — a failed write must surface. `src/lib/queries/restaurants.ts`
pre-filters nearby search with a lat/lng bounding box (`boxDegrees()`) before a more
expensive haversine sort (`src/lib/geo.ts`), avoiding a full table scan.

## Storage buckets

None — Neon Postgres only. Photo storage is UploadThing (external service), not a DB
bucket; see `src/app/api/uploadthing/core.ts`.

## Migration risks

Since there's no migrations directory, `npm run db:push` applies `src/db/schema.ts`'s current
state directly to whatever `DATABASE_URL` points at. Running it against a populated
database without reviewing the diff `drizzle-kit push` proposes could drop or alter
columns destructively. Always review the push's own confirmation prompt before accepting.

## Known inconsistencies

None found in this pass beyond the intentionally-ahead-of-UI tables (`dish_progress`,
parts of `journal_pages`/gamification) noted in README's "Build order" section and
`FEATURES.md`.
