# TASKS.md

> Execution queue. No session was actively in-progress when this memory system was built
> (git tree was clean, no stopped-mid-task evidence) — this is a documentation audit
> (`init` mode), not a handoff of in-flight work. "Current task" below is the
> highest-value next action identified during the audit, not started yet.

## Current task

### `T-001` — Fix shared-wishlist authorization gaps

- **Status:** not started
- **Priority:** medium (low real-world impact today — no adversarial multi-tenant users
  yet — but a genuine missing check, and cheap to fix)
- **Exact objective:** add caller-membership/ownership checks to
  `src/lib/actions/shared-space.ts`'s wishlist mutations.
- **Exact stopping point:** n/a — not yet started. Start at
  `src/lib/actions/shared-space.ts`.
- **Completed:** audit identified and documented the gaps (see `SECURITY_REVIEW.md`,
  `API_REFERENCE.md` "Known issues").
- **Remaining:**
  1. `removeFromSharedWishlist(wishlistId)` — add a `WHERE` clause (or a pre-check query)
     requiring the caller to be a member of the wishlist row's `shared_space_id`, via
     `sharedSpaceMembers`.
  2. `addToSharedWishlist` / `toggleWishlistVote` — same membership check before writing.
  3. Manually verify: a user not in a given shared space cannot delete/vote/add to that
     space's wishlist; a member still can.
- **Relevant files:** `src/lib/actions/shared-space.ts`, `src/db/schema.ts`
  (`sharedSpaceMembers`, `wishlists`).
- **Dependencies:** none.
- **Known errors:** none yet — not started.
- **Blockers:** none.
- **Acceptance criteria:** all three functions verify caller membership before writing;
  existing legitimate flows (create, join, own-space add/vote/remove) still work.
- **Verification done:** none (audit-only, no code changed per repo-memory rules).
- **Verification still required:** manual test of the three functions from both a member
  and non-member account (or two demo-mode browser sessions with different shared
  spaces).
- **Recommended next action:** open `src/lib/actions/shared-space.ts` and add the
  membership check described above.

## Next up

- `T-002` — Correct README.md's stale claim that "AI response cards" are not yet built —
  they were added in commit `270b64e` and are fully wired (see `FEATURES.md`, "AI Guide"
  section). Low effort, high accuracy value.
- `T-003` — Wire UploadThing photo upload into a real UI surface (Photo Journal editor is
  the natural first consumer per the router file's own comment) and set
  `UPLOADTHING_TOKEN` / `NEXT_PUBLIC_UPLOADTHING_APP_ID`.
- `T-004` — Build the dish-level passport checklist UI against the existing
  `dish_progress` schema (currently schema-only, no reads/writes anywhere in `src/`).

## Blocked

None.

## High priority

- `T-001` (see Current task)

## Medium priority

- `T-002`, `T-003`

## Low priority

- `T-004`
- Add a transaction wrapper around `quickCheckIn` / `logVisit` (`src/lib/actions/
  status.ts`) so a partial failure across their several inserts can't leave inconsistent
  rows (visit logged with no journal entry, etc.). Confirm Neon's `neon-http` driver
  supports `db.transaction()` before implementing — see `DEPLOYMENT.md` "Runtime
  limitations."
- Consider a Clerk webhook (`/api/webhooks/clerk`) for real user sync instead of the
  current lazy `ensureUser()`-on-first-write pattern, if stale local user rows ever
  become a problem.

## Bugs

None open. One real bug was found and fixed historically: duplicate map pins near zip
92603 from imperfect entity resolution (commit `c597fab`) — no regression test exists for
it, so it could recur silently if `src/lib/entity-resolution.ts` changes.

## Technical debt

- No automated test suite at all (see `TESTING.md`).
- No DB migrations history — schema changes are unaudited pushes (see `DATABASE.md`).
- Multi-table Server Actions without transactions (`src/lib/actions/status.ts`) — see Low priority above.

## Testing needed

Everything — see `TESTING.md` "Coverage gaps." No unit/integration/e2e tests exist for
any feature.

## Documentation needed

- `T-002` above (README correction).
- Vercel Preview/Production env var parity was not verified in this pass — see
  `DEPLOYMENT.md`'s `[Unknown]`/`[Needs confirmation]` rows.

## Recently completed

Per the last 5 commits (all before this audit, not part of this session):
- Wrap query-layer reads in `safeQuery` to prevent Neon errors from 500ing pages (`c6d81c4`)
- Remove stale `icon.svg` overriding the favicon (`6b52a28`)
- Replace stock favicon with a bite-mark map pin (`52bb23b`)
- Add a route-loading screen for page navigation (`2b68424`)
- Import real restaurants from OpenStreetMap, trim fabricated ones where covered (`c5520ec`)

## Deferred

None recorded as explicitly deferred in commit history or code comments beyond the
README's own "Not yet built, by design" list (onboarding flow, dish passport UI,
comparison tool, proximity check-in prompts) — those map to `T-004` and unlisted future
work, not urgent.

## Rejected ideas

| Idea | Rejected because | Date |
| --- | --- | --- |
| Gate all routes behind Clerk `auth.protect()` once keys are configured | 404'd every route, including for signed-out visitors and non-browser callers — broke the browse-without-login design | Fixed in commit `b0ca4ae` |
| Require every env var to be set before the app runs | Blocks instant demoing/deployment; contradicts the "works with zero keys" principle | [Inferred — implicit in D-001, `DECISIONS.md`] |
