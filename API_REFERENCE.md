# API_REFERENCE.md

> Route Handlers (`src/app/api/*`) and Server Actions (`src/lib/actions/*`). All auth in
> this app resolves via `getCurrentUserId()` (`src/lib/auth.ts`) — real Clerk session id,
> or `demo_user_you` when signed out or Clerk isn't configured. "Authentication required"
> below means the app requires *a* resolved user id (always true); it does not mean a
> real signed-in account is required, since the demo fallback always succeeds.

## Summary

| Name | Method | Path | Auth | File |
| --- | --- | --- | --- | --- |
| Nearby restaurants | GET | `/api/restaurants/nearby` | resolved user id (demo ok) | `src/app/api/restaurants/nearby/route.ts` |
| Visited restaurant options | GET | `/api/journal/visited` | resolved user id (demo ok) | `src/app/api/journal/visited/route.ts` |
| AI Guide chat | POST | `/api/ai-guide/chat` | resolved user id (demo ok) | `src/app/api/ai-guide/chat/route.ts` |
| UploadThing router | ALL | `/api/uploadthing` | resolved user id (demo ok) | `src/app/api/uploadthing/route.ts`, `src/app/api/uploadthing/core.ts` |
| toggleWishlist | Server Action | — | resolved user id | `src/lib/actions/status.ts` |
| toggleFavorite | Server Action | — | resolved user id | `src/lib/actions/status.ts` |
| togglePlanned | Server Action | — | resolved user id | `src/lib/actions/status.ts` |
| quickCheckIn | Server Action | — | resolved user id | `src/lib/actions/status.ts` |
| logVisit | Server Action | — | resolved user id | `src/lib/actions/status.ts` |
| isDbConfigured | Server Action | — | none | `src/lib/actions/status.ts` |
| createJournalPage | Server Action | — | resolved user id | `src/lib/actions/journal-pages.ts` |
| updateJournalPage | Server Action | — | resolved user id, scoped by `userId` in `WHERE` | `src/lib/actions/journal-pages.ts` |
| deleteJournalPage | Server Action | — | resolved user id, scoped by `userId` in `WHERE` | `src/lib/actions/journal-pages.ts` |
| createSharedSpace | Server Action | — | resolved user id | `src/lib/actions/shared-space.ts` |
| joinSharedSpace | Server Action | — | resolved user id | `src/lib/actions/shared-space.ts` |
| addToSharedWishlist | Server Action | — | resolved user id | `src/lib/actions/shared-space.ts` |
| removeFromSharedWishlist | Server Action | — | **none — see Known issues** | `src/lib/actions/shared-space.ts` |
| toggleWishlistVote | Server Action | — | resolved user id, **no membership check** | `src/lib/actions/shared-space.ts` |

## `GET /api/restaurants/nearby`

- **Source file:** `src/app/api/restaurants/nearby/route.ts`
- **Purpose:** Returns restaurants near a lat/lng, merged from configured providers or DB, with the caller's status flags attached.
- **Authentication required:** resolves `getCurrentUserId()` internally; no explicit check, works for the demo user.
- **Authorization rule:** none beyond attaching the caller's own status flags.
- **Parameters (query string):** `lat` (number, required), `lng` (number, required), `radius` (miles, default 10), `q` (search string, optional), `cuisines` (comma-separated, optional).
- **Response:** `{ restaurants: RestaurantCard[] }`
- **Status codes:** 400 if `lat`/`lng` missing or non-numeric; 200 otherwise.
- **Validation:** `Number.isNaN` check only; no upper bound enforced on `radius` in this file itself (per README, the underlying query hard-limits to 120 results).
- **Rate limits:** none observed.

## `GET /api/journal/visited`

- **Source file:** `src/app/api/journal/visited/route.ts`
- **Purpose:** Returns the caller's previously-visited restaurants (for the "log a visit" picker).
- **Response:** `{ restaurants: <options from getVisitedRestaurantOptions> }`
- **Validation / auth:** none beyond user id resolution.

## `POST /api/ai-guide/chat`

- **Source file:** `src/app/api/ai-guide/chat/route.ts`
- **Purpose:** Forwards a chat message thread to the YUU AI concierge with the caller's food-history context, and extracts a `RECOMMENDATION:` line into a structured card.
- **Request body:** `{ messages: { role: "user"|"assistant", content: string }[] }`
- **Response:** `{ reply: string, card: <recommendation card|null>, configured: boolean }`. If `YUU_API_URL`/`YUU_API_KEY` aren't set, returns a canned "connect YUU" message with `configured: false` and 200, rather than erroring.
- **Status codes:** 200 normal / configured=false path; 502 if the YUU API call throws.
- **Database operations:** reads `preferences`, `journal_entries` (joined with `restaurants`/`visits`/`ratings`, latest 10), `shared_space_members` + `wishlists` (latest 20) to build context — only if `DATABASE_ENABLED`.
- **External calls:** `POST ${YUU_API_URL}/v1/chat/completions` with `Authorization: Bearer <YUU_API_KEY>` (OpenAI-compatible wire format).
- **Known issues:** the system prompt instructs the model to only recommend from a supplied restaurant list, but nothing server-side re-validates that the model's `RECOMMENDATION:` line actually matches a real restaurant name before turning it into a card — [Needs confirmation] whether `buildAssistantResponse` (`src/lib/ai-recommendation.ts`) validates this.

**Example request**

```http
POST /api/ai-guide/chat
Content-Type: application/json

{ "messages": [{ "role": "user", "content": "Where should I get ramen tonight?" }] }
```

## UploadThing router (`/api/uploadthing`)

- **Source files:** `src/app/api/uploadthing/route.ts`, `src/app/api/uploadthing/core.ts`
- **Purpose:** Defines `restaurantPhoto` (1 file, 8MB) and `journalPhoto` (10 files, 8MB each) upload routes.
- **Authentication required:** `middleware` resolves `getCurrentUserId()`, attached as upload metadata.
- **Known issues:** not called from any UI component in this pass — see `FEATURES.md`. Requires `UPLOADTHING_TOKEN` (not set locally) to function at all.

## Server Actions — `src/lib/actions/status.ts`

All four throw `Error("Connect a database (DATABASE_URL) to ...")` if `!DATABASE_ENABLED`
(surfaces as a rejected promise to the calling client component).

- **`toggleWishlist(restaurantId, next)` / `toggleFavorite` / `togglePlanned`** — upsert
  `restaurant_user_status` for the caller. Revalidates `/map`, `/discover`,
  `/restaurant/[id]`.
- **`quickCheckIn({ restaurantId, restaurantName, cuisines })`** — no-form visit log:
  inserts a `visits` row, a `journal_entries` row, upserts `restaurant_user_status`
  (increments `visit_count`), upserts `cuisine_progress` per cuisine, runs
  `syncAchievements(userId)`. **Not wrapped in a DB transaction** — a failure partway
  leaves partial writes (e.g. a visit logged with no journal entry).
- **`logVisit(input: LogVisitInput)`** — full detailed visit: `visits`, optional
  `ratings`, per-dish `visit_dishes`, `journal_entries`, `restaurant_user_status` upsert,
  `cuisine_progress` per restaurant cuisine, `syncAchievements`. Same no-transaction risk
  as above, across more tables.

## Server Actions — `src/lib/actions/journal-pages.ts`

- **`createJournalPage(template)`** → new `journal_pages` row, returns its id.
- **`updateJournalPage(pageId, title, elements)`** — scoped `WHERE id = pageId AND
  user_id = <caller>` — correctly ownership-checked.
- **`deleteJournalPage(pageId)`** — same ownership-scoped `WHERE`.

## Server Actions — `src/lib/actions/shared-space.ts`

- **`createSharedSpace(name)`** — rejects if the caller is already in a space (one space
  per user, enforced in application code, not a DB constraint). Generates a 6-char
  invite code from an ambiguity-free alphabet.
- **`joinSharedSpace(inviteCode)`** — looks up by code, rejects if caller already has a
  space.
- **`addToSharedWishlist(sharedSpaceId, restaurantId, comment?)`** — inserts a wishlist
  row scoped to the given `sharedSpaceId` **with no check that the caller is actually a
  member of that space** — see Known issues.
- **`removeFromSharedWishlist(wishlistId)`** — deletes by id **with no ownership or
  membership check at all** (no `userId` in the `WHERE` clause) — see Known issues.
- **`toggleWishlistVote(wishlistId)`** — toggles the caller's id in/out of the `votes`
  array **with no membership check** that the caller belongs to that wishlist's shared
  space — see Known issues.

### Known issues (this file)

- **`removeFromSharedWishlist` has no authorization check** — any resolved user id
  (including the shared demo account) can delete any wishlist row by guessing/enumerating
  its id. Severity: low in practice today (ids are `cuid`-style random, and the app has
  no real multi-tenant adversarial users yet — everyone signed out shares one demo
  account), but this is a real missing check, not a style nit. Recommended fix: add
  `AND EXISTS (SELECT 1 FROM shared_space_members WHERE shared_space_id = wishlists
  .shared_space_id AND user_id = <caller>)` to the delete, or simplest: join through
  `sharedSpaceId` and verify caller membership before deleting.
- **`addToSharedWishlist` / `toggleWishlistVote` don't verify shared-space membership**
  before writing — same class of gap, lower impact (adds/votes are additive, not
  destructive). See `SECURITY_REVIEW.md`.
