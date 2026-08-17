# HANDOFF.md

> Start here if you are new to this repository.

## What is this project?

Bite Map — a personal food-exploration app: an interactive restaurant map (Leaflet + free
OSM tiles, no API key required), a restaurant/food journal, a drag-and-drop photo
scrapbook, an AI food concierge (YUU), gamification, and a shared "Our Food Map" couple
mode. Built to run fully with zero environment variables set (mock data + a demo user),
and to upgrade live as real keys (Neon, Clerk, restaurant-data providers, UploadThing,
YUU AI) are added, one at a time, with no code changes required. Live at
`https://bite-map.vercel.app` (confirmed reachable during this audit).

## What should I read first?

1. `HANDOFF.md` (this file)
2. `CLAUDE.md` — the operating manual; has the stack, commands, conventions, and the
   "DO NOT CHANGE WITHOUT REVIEW" table — read that table before touching auth, the
   schema, or `src/proxy.ts`
3. `PROJECT_STATE.md` — exact current state
4. `TASKS.md` — the execution queue
5. `README.md` — the project owner's own hand-written doc; accurate and detailed, read
   it too, especially "Real vs. demo restaurant data" and "Build order / what's
   implemented" (note: that section has one known stale claim, see below)
6. Then whichever of `ARCHITECTURE.md` / `FEATURES.md` / `API_REFERENCE.md` /
   `DATABASE.md` / `UI_SYSTEM.md` / `SECURITY_REVIEW.md` / `TESTING.md` / `DEPLOYMENT.md`
   / `DECISIONS.md` / `FILE_MAP.md` is relevant to what you're about to do

## What is the current task?

`T-001` — fix the missing authorization checks in
`src/lib/actions/shared-space.ts`'s wishlist functions (`removeFromSharedWishlist` has
none at all; `addToSharedWishlist`/`toggleWishlistVote` don't verify the caller belongs
to the target shared space). Not started. Full detail in `TASKS.md`.

## What was the previous agent doing?

Nothing was in progress — this repo had no memory system before this audit (only a
1-line `CLAUDE.md` stub) and a clean git tree with no evidence of stopped-mid-task work.
This handoff is the product of a cold documentation audit (`init` mode), not a live
work-in-progress handoff. `T-001` is a recommendation from that audit, not a resumption
point.

## What works right now?

Per `FEATURES.md`: the interactive map, discovery/search, restaurant profiles,
visited/wishlist/favorite/planned status, consensus scoring, entity resolution, food
journal, photo journal board editor + PNG export, collections, Our Food Map shared mode
(functionally works, has the authorization gap above), gamification achievements, Year
in Food recap + WebM export, YUU AI chat **and its response cards** (README currently
says the cards aren't built — that's wrong, see `FEATURES.md`/`ISSUE-002`), theming (8
palettes + light/dark), and Clerk auth with a demo-user fallback.

## What is broken?

Nothing is functionally broken. The two real gaps found are an authorization omission
(not a crash — see above) and a documentation inaccuracy in README (AI cards claim).
Neither blocks normal use of the app.

## What should I do next?

1. Work `T-001` (see `TASKS.md` for the exact functions and fix shape).
2. While there, fix README's stale "AI response cards not built" claim (`T-002`) —
   trivial and prevents the next reader from being misled the way this audit almost was.
3. Run `npm run lint` and `npm run build` — neither was run during this audit, so treat
   the tree as unverified against those checks until you do.

## Which files are most important?

`src/db/schema.ts` (the whole data model), `src/lib/auth.ts` + `src/proxy.ts` (auth/demo
fallback — see the DO NOT CHANGE table in `CLAUDE.md`), `src/providers/*` (the
zero-key-friendly data source abstraction), `src/lib/actions/*` (all mutations),
`src/lib/queries/restaurants.ts` (the busiest read path). Full map in `FILE_MAP.md`.

## Which areas are dangerous to modify?

`src/proxy.ts` — a past regression (fixed in commit `b0ca4ae`) shows exactly how gating
routes here breaks the whole app for signed-out visitors. `src/db/schema.ts` +
`db:push` — no migrations history, a push against a populated database is unreviewed by
default. `src/lib/auth.ts`'s demo-user fallback — removing it breaks "works with zero
keys" everywhere at once. Full table in `CLAUDE.md`.

## Which commands should I run first?

```bash
npm install
cp .env.example .env.local   # already exists in this checkout with real local values —
                              # don't overwrite it; this is for a fresh clone
npm run dev
npm run lint
npm run build
```

## How do I verify the app still works?

No automated tests exist. Use `TESTING.md`'s manual smoke-test checklist — it's the real
regression suite for this project. At minimum: confirm the app still fully works signed
out (demo user), confirm a write (toggle wishlist) persists after refresh if
`DATABASE_URL` is set, and confirm `https://bite-map.vercel.app` still returns 200 after
any deploy.

---

## Prompt for the next Claude Code account

```
You are taking over this repository from a previous Claude Code account. You have the same
local files and Git history, and none of the previous conversation. The repository
documentation is the source of project context.

Do not make code changes yet.

1. Read HANDOFF.md, CLAUDE.md, PROJECT_STATE.md, TASKS.md, and the technical docs they
   reference (ARCHITECTURE.md, FEATURES.md, API_REFERENCE.md, DATABASE.md, UI_SYSTEM.md,
   SECURITY_REVIEW.md, TESTING.md, DEPLOYMENT.md, DECISIONS.md, FILE_MAP.md). Also read
   README.md — it's the project owner's own accurate write-up, treat it as a primary
   source, but note it has one known-stale claim (see CLAUDE.md ISSUE-002 / FEATURES.md).
   Synthesize, don't just acknowledge.
2. Inspect git status, current branch, and recent commits. Do not switch branches, reset,
   stash, discard, commit, or push.
3. Independently verify the documented state against the actual code — stack, commands,
   entry points, current task, feature completeness, schema, auth, routes, env vars,
   deployment, tests. This codebase has genuinely finished features sitting next to
   genuinely schema-only stubs (e.g. dish_progress) that look identical from the file
   tree alone — trace the real path, don't infer from file existence.
4. Summarize your understanding: the application, architecture, current task, completed
   work, remaining work, blockers, files involved, and risks.
5. Identify contradictions or stale documentation. Report them; do not silently fix them.
6. Recommend the single best next implementation step.

Stop there and wait for my approval. Once approved: continue the current task without
redoing completed work, follow the repository's existing architecture and conventions,
make focused reviewable changes, run relevant verification (npm run lint, npm run build —
neither has an established recent pass/fail baseline, so run them yourself), then update
PROJECT_STATE.md, TASKS.md, SESSION_LOG.md, and every other affected memory file. Clearly
distinguish tested behavior from unverified behavior and end with the exact next
recommended action.
```
