# TESTING.md

## Frameworks

None. No test runner (Jest/Vitest/Playwright/etc.) is present in `package.json`
`devDependencies`, and no test files exist — [Verified] `find . -iname "*.test.*" -o
-iname "*.spec.*"` (excluding `node_modules` and skill directories) returned zero
results.

## Test directory structure

None.

## Unit / Integration / End-to-end tests

None exist. `npm run lint` (ESLint via `eslint.config.mjs`) is the only automated check
configured. `tsc` type-checking runs implicitly as part of `next build`, but there's no
standalone `type-check` script in `package.json`.

## Test data and fixtures

`src/db/seed/seed.ts` seeds a full demo dataset (52 real + generated restaurants, a demo
"you + partner" visit/rating/journal history) — this is development seed data, not test
fixtures, but it's the closest thing to a reproducible fixture set in the repo.

## Test environment variables (names only)

None — no separate test env config exists.

## Commands and expected results

| Command | Runs | Expected result |
| --- | --- | --- |
| `npm run lint` | ESLint (`eslint.config.mjs`, extends `eslint-config-next`) | Not run in this audit pass — see Verification note below |
| `npm run build` | `next build` (includes TS type-check) | Not run in this audit pass — writes to `.next/` and could rewrite `tsconfig.tsbuildinfo`; requires explicit go-ahead per repo-memory rules |
| `npm run dev` | Local dev server | Not run in this audit pass |

This audit did not run `lint` or `build` — see `PROJECT_STATE.md` "Verification required
before continuing." A live `curl` check against the deployed instance
(`https://bite-map.vercel.app`) did succeed (200, correct page title), confirming the
production deployment itself is currently up and serving the real app, independent of
local build verification.

## Coverage gaps

100% — there is no automated test coverage of any kind.

## Critical untested flows

- Auth fallback correctness (demo user vs. real Clerk session) under edge cases (e.g.
  Clerk configured but session expired mid-request).
- Multi-table Server Actions (`quickCheckIn`, `logVisit`) under partial failure — no
  transaction wrapper, so a failure between writes leaves inconsistent state, and nothing
  currently tests or guards against that.
- Entity resolution's fuzzy-name/proximity matching — a real duplicate-pin bug was found
  and fixed once already (commit `c597fab`) with no regression test added.
- Shared-space authorization gaps documented in `SECURITY_REVIEW.md`.

## Known flaky tests

N/A — no tests exist.

## Manual smoke test

The only real coverage this project has. Recommended checklist for verifying a change
before considering it done:

- [ ] `npm run dev` starts without errors, app loads at `localhost:3000`
- [ ] Map page renders with mock/seeded markers, no `DATABASE_URL` needed
- [ ] Discover page search/filter returns results
- [ ] Restaurant profile page loads, shows consensus badge + dish guide + "Demo listing" badge where applicable
- [ ] Sign-up / sign-in works (only meaningful once Clerk keys are set)
- [ ] Signed-out visitor can still use every page as `demo_user_you` (core design invariant — regressing this breaks the product thesis)
- [ ] Quick check-in and full visit logging both persist and show up in Journal (requires `DATABASE_URL`)
- [ ] Toggling wishlist/favorite/planned persists across a refresh
- [ ] Photo Journal board editor: add elements, drag, export PNG
- [ ] Year in Food: slides render, WebM export works
- [ ] AI Guide: unconfigured shows the "connect YUU" message; configured returns a reply and, when centered on one restaurant, a `RecommendationCard`
- [ ] Our Food Map: create a space, join with the invite code from a second account/browser, confirm overlap stats and shared wishlist voting
- [ ] Theme/palette switcher changes the whole app's look, not just an accent color
- [ ] Mobile viewport: bottom nav renders, map/cards remain usable

## Pre-release checklist

- [ ] `npm run lint` passes
- [ ] `npm run build` completes without type errors
- [ ] Manual smoke test above passes against a real `DATABASE_URL` + Clerk instance
- [ ] `.env.example` is in sync with every `process.env.*` reference in `src/`
- [ ] No secret values in any tracked file (`git status` clean against `.gitignore`'s `.env*` exclusion)
