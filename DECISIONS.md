# DECISIONS.md

> Architectural decision log. Reasoning not directly witnessed is marked [Inferred].

## `D-001` — Full "works with zero keys" design principle

- **Date:** initial build, commit `c6eccc7` onward, reinforced through `cf64cda`.
- **Status:** accepted
- **Confidence:** [Verified] (stated explicitly in README, enforced in code — `DATABASE_ENABLED`, `CLERK_ENABLED`, `isConfigured()` on every provider)
- **Context:** the app needed to be fully clickable/demoable without requiring the owner to provision a database, auth provider, or paid API keys first.
- **Decision:** every integration (DB, auth, restaurant providers, uploads, AI) checks its own configuration and falls back to a safe default (mock data, demo user, "connect X" message) rather than crashing or requiring setup.
- **Reasoning:** [Inferred] lets the project be demoed/deployed instantly and upgraded incrementally, one env var at a time, without code changes — explicitly stated as the goal in README's "Design principle: works with zero keys" section.
- **Consequences:** every new integration must be built provider-style (a config-presence check + graceful fallback), which is more code than a "just require the env var" approach, but keeps the whole app runnable at any partial-setup state.
- **Affected files:** `src/db/index.ts`, `src/lib/auth.ts`, `src/lib/env.ts`, `src/providers/*`, `src/services/yuu-ai.ts`.

## `D-002` — No Postgres migrations directory; push-based schema

- **Date:** [Unknown — not dated in commit history beyond initial build].
- **Status:** accepted
- **Confidence:** [Inferred]
- **Context:** Drizzle supports both migration-file-based and direct-push schema workflows.
- **Decision:** use `drizzle-kit push` (`npm run db:push`) directly against `src/db/schema.ts`, with no migrations folder.
- **Reasoning:** [Inferred] simpler for a single-developer project with one production database and no need to replay history across environments; trades away migration history/rollback safety for speed.
- **Consequences:** no audit trail of schema changes over time; a `db:push` against a populated database could silently drop/alter columns if not reviewed at the prompt. See `DATABASE.md` "Migration risks."
- **Affected files:** `drizzle.config.ts`, `src/db/schema.ts`, `package.json` (`db:push` script).

## `D-003` — Clerk middleware populates auth context but never gates routes

- **Date:** fixed in commit `b0ca4ae` ("Fix proxy.ts blocking every route once Clerk keys are set"), current form in `src/proxy.ts`.
- **Status:** accepted
- **Confidence:** [Verified] — explicit, detailed comment in `src/proxy.ts` itself explaining the reasoning.
- **Context:** once Clerk keys were added, `auth.protect()`-style gating would 404 every route for signed-out visitors and even for tools without a browser session (curl, dev-browser JWT handshake).
- **Decision:** `clerkMiddleware()` runs (to populate context) only if both Clerk env vars are present, and never calls `.protect()`. Route-level protection, if any, is left to individual pages/actions checking `getCurrentUserId()`.
- **Reasoning:** [Verified from comment] Bite Map is intentionally browse-without-login; gating at the middleware layer breaks that for everyone, not just unauthenticated users.
- **Consequences:** no route is truly "protected" at the network layer — see `SECURITY_REVIEW.md` "Protected routes."
- **Affected files:** `src/proxy.ts`.

## `D-004` — `is_fabricated` flag + honest UI badge instead of silently mixing real/fake data

- **Date:** commit `fa85304` ("Label fabricated demo restaurants and add a Google Maps verify link").
- **Status:** accepted
- **Confidence:** [Verified] — schema comment and README section both explain this directly.
- **Context:** the app ships with ~296 procedurally-generated placeholder restaurants to fill density where real data hasn't been imported, alongside 52 real hand-authored restaurants and (later) real OSM imports.
- **Decision:** every restaurant row carries `is_fabricated: boolean`, surfaced as a "Demo listing" badge in cards, map popups, and the profile page — never left ambiguous.
- **Reasoning:** [Verified from schema comment] avoids the user discovering fake restaurants only by failing to find them on Google Maps.
- **Consequences:** UI must consistently check and render this flag everywhere a restaurant appears; a missed spot would silently reintroduce the original problem.
- **Affected files:** `src/db/schema.ts` (`restaurants.isFabricated`), restaurant card/profile/map-popup components.

## `D-005` — Never trust the AI model for structured facts; only ask which restaurant it means

- **Date:** commit `270b64e` ("Add AI response cards (spec section 16) + fix a real duplicate-dish bug").
- **Status:** accepted
- **Confidence:** [Verified] — explicit comment in `src/lib/ai-recommendation.ts`.
- **Context:** the AI Guide needed to render a rich "Tonight's Pick" card (score, dishes, photo) without risking a hallucinated consensus score or invented dish.
- **Decision:** the system prompt asks the model only to end its reply with `RECOMMENDATION: <restaurant name>` when centered on one place; the app then looks up all card data (score, dishes, photo) from its own database by name match, never from the model's own output.
- **Reasoning:** [Verified from comment] "We never trust the model for structured data... this is what makes the response cards possible without risking a hallucinated consensus score."
- **Consequences:** if the model's restaurant name doesn't match any DB row (typo, hallucinated name outside the provided list), no card renders — text-only fallback. Exact match-failure behavior not independently traced in this pass.
- **Affected files:** `src/lib/ai-recommendation.ts`, `src/lib/queries/restaurant-lookup.ts`, `src/services/yuu-ai.ts` (`buildSystemPrompt`).

## Rejected alternatives

| Alternative | Rejected because | Decision | Confidence |
| --- | --- | --- | --- |
| Require DATABASE_URL/Clerk keys before the app runs at all | Would block instant demoing/deployment | D-001 (graceful fallback everywhere) | [Inferred] |
| Gate all routes behind Clerk auth once configured | 404'd every route including for tools without a browser session; broke browse-without-login | D-003 | [Verified] |
| Let the AI model generate the full recommendation card content itself | Risk of hallucinated scores/dishes | D-005 | [Verified] |
| Silently mix fabricated and real restaurant data with no indicator | User discovers fakes only by failing to find them on Google Maps | D-004 | [Inferred, but strongly implied by the schema comment's phrasing] |
