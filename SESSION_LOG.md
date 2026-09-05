# SESSION_LOG.md

> Append-only. Newest entry at the top. Never rewrite past entries.

## 2026-09-04 — `/overhaul` W10 premium polish pass

- **Account / agent:** Claude (`/overhaul`, W10 personal-brand group)
- **Goal:** UI/interaction polish only — no data layer, auth, provider, or Server Action
  logic touched. `safeQuery()` boundaries, `DATABASE_ENABLED` gates and `src/proxy.ts`
  are all untouched (see the DO-NOT-CHANGE table in `CLAUDE.md`).
- **What changed:**
  - Installed the portfolio-wide brand layer `src/app/brand.css` (imported *after*
    `design-system/master.css`, so it composes on top) plus `src/lib/motion/tokens.ts`.
    It reads MASTER's `--radius-*` ramp, namespaces its motion tokens `--brand-*`,
    enumerates every transition (MASTER's G10 rule) and emits no `--space-*` tokens.
  - **Shared-link surfaces the app never had:** `src/app/icon.svg`,
    `src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`, plus `metadataBase`,
    `openGraph`/`twitter` metadata, a title template and `viewportFit: "cover"`.
    Verified by fetching `/opengraph-image` from a production build (200, 49 KB PNG).
  - Restaurant cards moved onto the brand media system: a reserved 3:2 box instead of a
    fixed `h-40`, so a slow photo can no longer shift the row it sits in.
  - Dashboard rebuilt on the hero composition (`.meta` eyebrow → 3xl/4xl title → capped
    subhead), stat tiles use tabular figures and `.meta` labels, quick-action tiles share
    one card treatment with an arrow affordance.
  - Bottom nav: `env(safe-area-inset-bottom)` offset, 44px minimum targets, and an active
    rail so the current tab is not signalled by colour alone.
  - **Emoji removed from interface roles:** `🔥` section heading, `🍽️` on the profile and
    Year-in-Food pages, replaced with Lucide (`Flame`, `UtensilsCrossed`). `SectionRow`
    now takes an optional `icon` prop so headings never reach for emoji again.
  - Intro splash is now dismissible by keyboard (any key/pointer) and has a real focusable
    "Skip intro" button.
  - Card edges de-duplicated: shadcn `Card` draws its edge with `ring-1` and `.brand-card`
    draws a real border, so brand cards carry `ring-0` and show one edge, not two.
  - Star ratings got `role="img"` + an accessible label; decorative icons got `aria-hidden`.
- **Verification:** `npx tsc --noEmit` clean · `npx eslint .` clean · `npm run build`
  clean. Screenshot-checked at 1440×900 and 390×844 on `/`, `/discover`, `/map`,
  `/journal`, `/photo-journal`, `/profile`, `/collections` — 0 console errors and 0px
  horizontal overflow on every one.
- **Not done / still open:** `T-001` (shared-wishlist authorization) is untouched — it is
  a security task, out of scope for a visual pass.

## 2026-08-17 (no time recorded)

- **Account / agent:** Claude (repo-memory init sweep, batch job — account unspecified)
- **Goal:** Build the full repo-memory system from scratch (no prior memory files
  existed) — cold-read the repo and document what it actually is, its architecture, and
  its state.
- **Files inspected:** `package.json`, `README.md`, `AGENTS.md`, `CLAUDE.md` (prior
  1-line stub), `.env.example`, `.env.local` (names/presence only, no values read into
  any doc), `.gitignore`, `src/db/schema.ts`, `src/db/index.ts`, `src/lib/auth.ts`,
  `src/proxy.ts`, `src/lib/env.ts`, `src/providers/{index,types}.ts`,
  `src/lib/queries/restaurants.ts`, `src/lib/actions/{status,journal-pages,shared-space}.ts`,
  `src/app/api/{restaurants/nearby,journal/visited,ai-guide/chat,uploadthing/core}.ts`,
  `src/services/yuu-ai.ts`, `src/lib/ai-recommendation.ts`,
  `src/components/ai/recommendation-card.tsx`, `src/components/ai/yuu-chat.tsx`,
  `src/components/shared/palette-provider.tsx`, `src/components/layout/{app-shell,
  nav-items}.ts(x)`, `src/app/globals.css`, `src/lib/achievements.ts`, full `src/` file
  tree, git log (all 17 commits), `.vercel/project.json`.
- **Files changed:** created `ARCHITECTURE.md`, `FILE_MAP.md`, `DATABASE.md`,
  `API_REFERENCE.md`, `UI_SYSTEM.md`, `SECURITY_REVIEW.md`, `FEATURES.md`,
  `DECISIONS.md`, `TASKS.md`, `TESTING.md`, `DEPLOYMENT.md`, `PROJECT_STATE.md`,
  `SESSION_LOG.md` (this file), `HANDOFF.md`; rewrote `CLAUDE.md` (was a 1-line
  `@AGENTS.md` import stub, kept that import and added real content below it). ROADMAP.md
  and CHANGELOG.md are absent by deliberate choice, not oversight — see decisions below.
- **Commands run:** `bash audit_repo.sh --quick`, `bash audit_repo.sh --markers`,
  `git log --oneline -30`, `git remote -v`, `git branch -a`, `gh repo view` (visibility
  check), `curl` against `https://bite-map.vercel.app` and a guessed alternate URL,
  `grep -rho "process\.env\..."` across `src/`, `find` for test files (none found).
  `python3 verify_docs.py` run after writing (see Results).
- **Tests run:** none — no test suite exists in this repo. `npm run lint`/`npm run
  build` were deliberately not run (would write to the tree / require explicit
  confirmation per repo-memory rules); documented as unverified in `TESTING.md` and
  `PROJECT_STATE.md`.
- **Results:** `curl` confirmed `https://bite-map.vercel.app` is live (200,
  the page title reading "Bite Map"). `gh repo view` confirmed the GitHub repo is public, which
  is why `SECURITY_REVIEW.md` was used instead of root `SECURITY.md`. `verify_docs.py`
  was run and its findings addressed before finishing (see script output at commit time).
- **Decisions made:** (1) kept `@AGENTS.md` as CLAUDE.md's first line since it's Next.js's
  own auto-regenerated framework note, not stale project content. (2) A changelog file
  was skipped — no existing internal changelog to append to, and the repo already has
  a genuine user-facing patch-notes surface (`/updates`, `src/components/updates/patch-timeline.tsx`); adding a
  second, redundant changelog seemed more likely to drift out of sync than to help. (3)
  A standalone roadmap file was skipped too — README's own "Build order / what's
  implemented" section already serves this purpose accurately and is kept current by the
  project owner; duplicating it risked exactly the kind of contradiction found in
  `ISSUE-002`. Roadmap-shaped items instead live in `TASKS.md`'s "Next up"/"Deferred"
  sections. (4) Named the security file `SECURITY_REVIEW.md`, not `SECURITY.md`, because
  the GitHub repo is public.
- **Problems found:** two real findings, both documented in detail (not fixed — memory
  docs only, per repo-memory rules): (a) `src/lib/actions/shared-space.ts` has missing
  authorization checks on `removeFromSharedWishlist` (no check at all) and
  `addToSharedWishlist`/`toggleWishlistVote` (no shared-space-membership check) — see
  `SECURITY_REVIEW.md`, `API_REFERENCE.md`, `TASKS.md` `T-001`. (b) README's "Not yet
  built" list incorrectly includes AI response cards, which were actually shipped in
  commit `270b64e` and are fully wired — see `FEATURES.md`, `CLAUDE.md` `ISSUE-002`,
  `TASKS.md` `T-002`. No secrets were found leaked in tracked files (`.env.local` exists
  locally with real values but is correctly gitignored and was never read into any doc
  beyond variable-name/presence checks).
- **Work completed:** full memory system built from a cold read of a repo that had no
  prior memory files (only a 1-line `CLAUDE.md` stub and a real, accurate, hand-written
  `README.md` which was read fully and treated as a primary source, not overwritten).
- **Work remaining:** everything in `TASKS.md` — nothing was implemented this session,
  by design (documentation-only pass).
- **Recommended next action:** start `TASKS.md` `T-001` (shared-wishlist authorization
  fix), and run `npm run lint`/`npm run build` first to get a real current baseline.
