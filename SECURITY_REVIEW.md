# SECURITY_REVIEW.md

> Defensive review only — no destructive testing performed. This repo is **public**
> (`github.com/Gariyuuu/bite-map`, confirmed via `gh repo view` → `isPrivate: false`), so
> this file is named `SECURITY_REVIEW.md` rather than root `SECURITY.md` (which GitHub
> reads as a vulnerability-reporting policy), and findings below are kept at a level safe
> to publish — no exploitation walkthroughs, no real values.

## Authentication boundaries

Clerk (`@clerk/nextjs`). `src/proxy.ts` populates Clerk auth context on every request but
**does not gate any route** — this is a deliberate design choice (see its own header
comment: the app is browse-without-login by design, and `auth.protect()` would 404 every
page for a signed-out visitor). Signed-out (or Clerk-unconfigured) visitors are treated as
a single shared `demo_user_you` account (`src/lib/auth.ts`).

## Authorization boundaries

Almost entirely "scope every query/mutation to `getCurrentUserId()`'s own id" — there is
no role system, no admin flag in the schema, no per-resource ACL beyond that pattern. Two
concrete gaps found while reading `src/lib/actions/shared-space.ts` (also logged in
`API_REFERENCE.md`):
- `removeFromSharedWishlist(wishlistId)` deletes by id with **no ownership/membership
  check** at all.
- `addToSharedWishlist` / `toggleWishlistVote` don't verify the caller is a member of the
  target `sharedSpaceId` before writing.

Practical severity today is low — there's no adversarial multi-tenant user base yet, and
every signed-out visitor shares one demo account — but these should be fixed before any
real multi-user launch. See `API_REFERENCE.md` for the recommended fix shape.

## Protected routes

None of `src/app/api/*` require a real signed-in session; all resolve to the demo user
when signed out. This matches the product's explicit design, not an oversight.

## Secret handling

Server-only secrets (`CLERK_SECRET_KEY`, `DATABASE_URL`, `YUU_API_KEY`, provider API
keys, `UPLOADTHING_TOKEN`) are read via `process.env` only in server files (route
handlers, Server Actions, `src/db/index.ts`, `src/services/yuu-ai.ts`). `src/lib/env.ts`
explicitly documents and enforces the split: only `NEXT_PUBLIC_*`-prefixed presence
checks belong there, with an inline comment warning against adding secrets to that file.

**No secrets committed to git** — `.gitignore` excludes `.env*` except `.env.example`
(placeholders only), and `.env.local` (which does hold real values locally) is untracked
— [Verified] via `git status` (clean tree, `.env.local` not present in tracked files).

## Environment variables (names only)

See `.env.example` for the full list: `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`,
`CLERK_SECRET_KEY`, `GOOGLE_PLACES_API_KEY`, `YELP_API_KEY`, `FOURSQUARE_API_KEY`,
`ENABLE_OSM_PROVIDER`, `UPLOADTHING_TOKEN`, `NEXT_PUBLIC_UPLOADTHING_APP_ID`,
`YUU_API_URL`, `YUU_API_KEY`, `YUU_MODEL`.

## Client-exposed variables

| Variable | Exposed to client | Should it be? |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Yes — Clerk's publishable key is designed to be public |
| `NEXT_PUBLIC_UPLOADTHING_APP_ID` | Yes | Yes — UploadThing's app id is not a secret |
| `CLERK_SECRET_KEY` | No | Correct — server-only |
| `DATABASE_URL` | No | Correct — server-only |
| `YUU_API_KEY`, `YUU_API_URL` | No | Correct — server-only, enforced by `src/services/yuu-ai.ts` header comment |
| `GOOGLE_PLACES_API_KEY` / `YELP_API_KEY` / `FOURSQUARE_API_KEY` | No | Correct — README's "API cost protection" section states no provider key is ever sent to the client; all provider calls are server-only |
| `UPLOADTHING_TOKEN` | No | Correct — server-only |

No leaked or misused client-exposed variables found.

## Input validation

Route handlers do minimal but present validation (e.g. `/api/restaurants/nearby` checks
`Number.isNaN` on `lat`/`lng` and 400s otherwise). `zod` is a dependency but per-input
schema validation was not traced exhaustively across every Server Action in this pass —
[Needs confirmation] whether all Server Action inputs are validated beyond TypeScript's
compile-time types (which give no runtime guarantee for a client that bypasses the
TS-typed call surface, e.g. a modified fetch).

## SQL injection risk

Low — all database access goes through Drizzle's query builder with parameterized
values; no raw SQL string interpolation observed in the files read during this pass
(`sql\`...\`` template usage in `status.ts` uses Drizzle's tagged-template safe
interpolation, e.g. `sql\`${restaurantUserStatus.visitCount} + 1\``).

## Cross-site scripting risk

Not specifically audited; Next.js/React's default JSX escaping applies. No `dangerouslySetInnerHTML` usage found via the marker sweep in this pass — [Verified: grep for the term returned no results in `src/`, confirmed separately during this audit].

## CSRF protections

Server Actions get Next.js's built-in CSRF protection (Origin header check). Route
Handlers under `/api/*` have no additional CSRF token scheme — acceptable since none of
them are cookie-session-authenticated mutations beyond what Clerk itself protects
[Inferred].

## File upload risks

UploadThing routes (`restaurantPhoto`, `journalPhoto`) cap file size (8MB) and count (1 /
10) and require a resolved user id in `middleware`. Not currently wired into any UI or
configured with a token, so unexercised in production today.

## Webhook verification

No webhook endpoints found in the repo (no `/api/webhooks/*` route, no Clerk webhook
handler) — user sync instead happens lazily via `ensureUser()` on first write. This means
Clerk-side user deletions/updates never propagate to the local `users` table.

## Rate limiting

None found at the application layer for any route or Server Action. The nearby-search
route takes explicit radius/limit params (README's cost-protection claim) but that
bounds query cost per request, not request frequency. OSM/Overpass provider is off by
default specifically to avoid hammering that shared public resource (`ENABLE_OSM_PROVIDER`
defaults false).

## Admin access

None exists — no admin role, no admin routes.

## Database policies

No Postgres RLS configured; all access control is application-layer query scoping (see
Authorization boundaries above).

## Sensitive data in logs

`console.error`/`console.log` used for error reporting (e.g. `safeQuery()` logs the raw
error object on a failed read) — could include query error details but not observed to
log secret values or full user PII in the files read during this pass.

## Dependency concerns

Versions were not cross-checked against a CVE database in this pass — [Unknown]. Notable:
`react`/`react-dom` at `19.2.8`, `next` at `16.3.0` — both recent major versions;
`shadcn` and `@base-ui/react` are relatively new/fast-moving packages.

## Production security gaps

- Shared-wishlist authorization gaps (see Authorization boundaries) — recommended fix
  before any real multi-user launch.
- No rate limiting anywhere.
- No webhook-based Clerk user sync (stale local `users` rows possible after a Clerk-side
  deletion).

## Recommended fixes

| Finding | Severity | Files | Recommended fix | Status |
| --- | --- | --- | --- | --- |
| `removeFromSharedWishlist` has no ownership check | Low (today) / Medium (multi-tenant) | `src/lib/actions/shared-space.ts` | Scope the delete's `WHERE` to also require caller membership in the wishlist's `shared_space_id` | Open |
| `addToSharedWishlist`/`toggleWishlistVote` don't verify shared-space membership | Low | `src/lib/actions/shared-space.ts` | Check `sharedSpaceMembers` for `(userId, sharedSpaceId)` before writing | Open |
| No rate limiting on any route/action | Low (personal-scale app) | app-wide | Add a lightweight limiter if the app ever gets public unauthenticated traffic at scale | Open |
| No Clerk webhook for user sync | Low | n/a — no webhook route exists | Add `/api/webhooks/clerk` if stale local user rows become a problem | Open |
