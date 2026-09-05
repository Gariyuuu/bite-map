# PROJECT_STATE.md

> Exact state of development at a single moment. Rewritten each sync, not appended to.

- **Audit timestamp:** 2026-09-04 (`/overhaul` W10 visual polish pass; prior sweep
  2026-08-17 repo-memory init)
- **Branch:** `main`
- **Latest commit:** `c6d81c4` — "Wrap query-layer reads in safeQuery to prevent Neon
  errors from 500ing pages" (2026-08-11, Gary Wang)
- **Working tree clean:** yes
- **Uncommitted files:** none
- **Untracked files:** none (before this audit added the memory files below)

## Active objective

No in-progress objective was inherited — this was a cold documentation audit of a repo
with no prior memory system and a clean git tree. The active objective going forward is
whatever `TASKS.md`'s current task (`T-001`) or the next-up queue points to.

## Last completed task

Per git log (not this session): `c6d81c4` — wrap query-layer reads in `safeQuery()` so a
live Neon error degrades pages gracefully instead of 500ing.

## Current unfinished task

`T-001` — Fix shared-wishlist authorization gaps in
`src/lib/actions/shared-space.ts` (`removeFromSharedWishlist` has no ownership check;
`addToSharedWishlist`/`toggleWishlistVote` don't verify shared-space membership). Not
started — identified during this audit, not by a stopped prior session.

- **Files involved:** `src/lib/actions/shared-space.ts`
- **Already attempted:** nothing — audit-only pass, no code changes made (per repo-memory
  rules: memory docs only, no application code changes).
- **What currently works:** the shared-space feature functions correctly end-to-end for a
  well-behaved client (create, join, add/remove/vote on wishlist).
- **What currently fails:** nothing observably fails; the gap is a missing authorization
  check, not a broken feature. No error output to paste — this is a code-review finding,
  not a runtime failure.
- **Errors observed (verbatim):** none — no error, this is a static-analysis finding.

```
(no error output — see SECURITY_REVIEW.md and API_REFERENCE.md for the specific
unguarded functions and line-level context)
```

## Blockers

None. `T-001` can be started immediately by anyone with read access to
`src/lib/actions/shared-space.ts` and `src/db/schema.ts`.

## Assumptions in play

- Assumed the production Vercel deployment's env vars mirror `.env.local` where the
  README claims they do ("This deployment already has both [Neon and Clerk] wired up via
  the Vercel Marketplace") — not independently verified against the live Vercel project
  settings in this pass.
- Assumed `npm run lint` / `npm run build` currently pass, since the git history shows no
  revert/fix-build commits — not run in this audit pass (see `TESTING.md`).

## Temporary decisions

None made — this pass only wrote documentation, no code or config changes.

## Next three recommended actions

1. Start `T-001` (shared-wishlist authorization fix) — small, well-scoped, real finding.
2. Correct README.md's outdated claim that AI response cards aren't built (`T-002`) — a
   documentation accuracy fix, quick to do alongside `T-001`.
3. Run `npm run lint` and `npm run build` locally to get a real, current pass/fail signal
   before making any further changes — neither was run in this audit pass.

## Verification required before continuing

- `npm run lint` and `npm run build` have not been run in this session — run them before
  trusting that the tree is in a fully green state.
- Vercel Preview/Production env var configuration was not checked against `.env.example`
  — worth confirming directly in the Vercel dashboard if a deploy issue ever comes up.


---

## 2026-09-04 — visual polish pass (`/overhaul` W10)

Presentation-only pass. No change to the data layer, auth, providers, Server Actions or
`src/proxy.ts`; `T-001`–`T-004` are all still open exactly as recorded above. The shared
brand layer (`src/app/brand.css`) was installed, the app gained the OG/Twitter/icon
surfaces it never had, restaurant photos moved into reserved-ratio boxes, emoji were
removed from interface roles, and the bottom nav gained safe-area padding and 44px
targets. Full detail in `SESSION_LOG.md` and `UI_SYSTEM.md`. `tsc`, `eslint` and
`npm run build` all clean at the end of the pass.
