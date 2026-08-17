# FEATURES.md

> Status judged by tracing UI → server → DB, not by file existence. Enum: Verified
> complete · Mostly complete · Partially implemented · UI only · Backend only · Mocked ·
> Planned · Broken · Deprecated · Unable to verify.

## Summary

| Feature | Status | Notes |
| --- | --- | --- |
| Interactive food map (Leaflet) | Verified complete | Real OSM/CartoDB/Esri tiles, status-colored markers, map-specific theme switcher |
| Restaurant discovery / search / filter | Verified complete | Provider fan-out + mock fallback, works with zero keys |
| Restaurant profile page | Verified complete | Consensus badge, dish guide, source breakdown, "Demo listing" badge |
| Visited / wishlist / favorite / planned status | Verified complete | `restaurant_user_status` upserts via `toggleWishlist`/`toggleFavorite`/`togglePlanned` |
| Quick check-in (no-form visit log) | Mostly complete | Works end-to-end; not wrapped in a DB transaction (see `API_REFERENCE.md`) |
| Detailed visit logging + ratings + dish ratings | Mostly complete | Same transaction caveat |
| Consensus score (Bayesian blend) | Verified complete | `src/lib/consensus.ts`, cached on `restaurants.consensus_score` |
| Entity resolution (cross-provider dedup) | Verified complete | Real bug fixed in commit `c597fab` |
| Food journal | Verified complete | Chronological entries tied to visits |
| Photo journal (drag-and-drop board editor) | Verified complete | `src/components/photo-journal/board-editor.tsx` + PNG export via `html-to-image` |
| Collections | Verified complete | Custom + curated types, `collections/[id]` detail page |
| Wishlist (personal) | Verified complete | |
| Our Food Map (shared/couple mode) | Mostly complete | Real invite-code join, overlap stats, shared wishlist; two authorization gaps found, see `SECURITY_REVIEW.md` |
| Shared wishlist voting + randomizer | Verified complete (functionally) | `toggleWishlistVote`, `wishlist-randomizer.tsx`; missing membership check (security note, not a functional gap) |
| Gamification (achievements) | Verified complete | 9 achievements, recomputed after every visit-log action |
| Cuisine / dish progress tracking | Partially implemented | `cuisine_progress` is read/written and displayed; `dish_progress` has full schema + zero UI reads/writes found — README calls this out explicitly too |
| Year in Food annual recap | Verified complete | Slide presentation + real WebM video export (`src/lib/year-in-food-video.ts`) |
| YUU AI food concierge (chat) | Verified complete | Real HTTP call to self-hosted gateway, graceful "connect YUU" fallback when unconfigured |
| AI response cards ("Tonight's Pick") | Verified complete | **README currently says this is "not yet built" — that claim is [Outdated].** `src/lib/ai-recommendation.ts` extracts `RECOMMENDATION:` from the model output, looks the restaurant up in Bite Map's own DB (never trusts the model for scores/dishes), and `src/components/ai/yuu-chat.tsx` renders `RecommendationCard` when present. Added in commit `270b64e`. |
| Photo uploads (UploadThing) | Backend only | Routes defined (`restaurantPhoto`, `journalPhoto`) but not called from any UI component, and `UPLOADTHING_TOKEN` isn't set locally — confirmed by the router file's own comment |
| Location consent flow | Verified complete | Client-side-only consent + coordinates (`localStorage`), no server-side location storage, no geolocation request on load — matches README's privacy claims |
| Theming (light/dark + 8 palettes) | Verified complete | Palettes fixed to be fully self-contained looks, not just accent swaps (commit `dc0f561`) |
| Patch notes / updates page | Verified complete | `src/components/updates/patch-timeline.tsx`, `/updates` route |
| Auth (Clerk + demo fallback) | Verified complete | Middleware never gates routes by design; demo user always available |
| Onboarding flow | Planned (not built) | README states this explicitly, by design |
| Dish-level passport checklist UI | Planned (not built) | Schema (`dish_progress`) exists, no UI |
| Restaurant comparison tool | Planned (not built) | Per README |
| Proximity-based quick check-in prompts | Planned (not built) | Per README |

## Interactive Food Map

- **Status:** Verified complete
- **Purpose:** Real navigable map of restaurants with status-colored markers.
- **Frontend files:** `src/app/(app)/map/page.tsx`, `src/components/map/*`.
- **Backend files:** `src/app/api/restaurants/nearby/route.ts`, `src/lib/queries/restaurants.ts`.
- **Database dependencies:** `restaurants`, `restaurant_user_status` (for marker status).
- **External integrations:** Leaflet + free OSM/CartoDB/Esri tiles (no API key).
- **Environment variables:** none required for the map itself; provider keys upgrade the underlying data only.
- **Known issues:** none found.
- **Remaining work:** none identified.

## AI Guide (YUU concierge + response cards)

- **Status:** Verified complete (chat) / Verified complete (cards) — contradicting README's stale "not built" claim for cards.
- **Purpose:** Conversational recommendations grounded in the user's real visit/preference history and Bite Map's own restaurant data.
- **Frontend files:** `src/app/(app)/ai-guide/page.tsx`, `src/components/ai/yuu-chat.tsx`, `src/components/ai/recommendation-card.tsx`.
- **Backend files:** `src/app/api/ai-guide/chat/route.ts`, `src/services/yuu-ai.ts`, `src/lib/ai-recommendation.ts`, `src/lib/queries/restaurant-lookup.ts`.
- **Database dependencies:** `preferences`, `journal_entries`, `visits`, `ratings`, `restaurants`, `wishlists`, `sharedSpaceMembers` (all only if `DATABASE_ENABLED`).
- **External integrations:** `YUU_API_URL`/`YUU_API_KEY` — self-hosted OpenAI-compatible gateway at `~/Projects/ai-platform` (api.gariyuuu.com), model defaults to "Yuu no Sekai".
- **Environment variables:** `YUU_API_URL`, `YUU_API_KEY`, optional `YUU_MODEL` — set in `.env.local` for this repo.
- **Validation:** model is never trusted for structured facts — only asked which restaurant it means; the app looks up real data server-side before rendering a card, which prevents a hallucinated score/dish from reaching the UI.
- **Error states:** unconfigured → friendly inline message, `configured: false`; API failure → 502 with the error message surfaced as the assistant's reply text.
- **Known issues:** [Needs confirmation] whether a `RECOMMENDATION:` line naming a restaurant not in Bite Map's DB is handled gracefully (`findRestaurantCardByName` presumably returns null → no card, but not independently traced into that query file in this pass).

## Our Food Map (Shared / Couple mode)

- **Status:** Mostly complete
- **Purpose:** Two-person shared space — invite-code join, visit-overlap stats, shared wishlist with voting, "what should we eat" randomizer.
- **Frontend files:** `src/app/(app)/shared/page.tsx`, `src/components/shared/create-or-join-space.tsx`, `src/components/shared/invite-code-badge.tsx`, `src/components/shared/wishlist-add-dialog.tsx`, `src/components/shared/wishlist-item-card.tsx`, `src/components/shared/wishlist-randomizer.tsx`.
- **Backend files:** `src/lib/actions/shared-space.ts`, `src/lib/queries/shared-space.ts`.
- **Database dependencies:** `shared_spaces`, `shared_space_members`, `wishlists`, `food_dates` (schema exists; UI usage of `food_dates` not independently confirmed in this pass — [Needs confirmation]).
- **Permissions:** one shared space per user (app-enforced, not a DB constraint); invite code is the only access control.
- **Known issues:** `removeFromSharedWishlist` has no ownership/membership check; `addToSharedWishlist`/`toggleWishlistVote` don't verify caller membership. See `SECURITY_REVIEW.md`. Functionally these still work correctly for a well-behaved client — the gap is authorization, not breakage.
- **Remaining work:** add membership checks (see `SECURITY_REVIEW.md` recommended fixes).

## Photo uploads (UploadThing)

- **Status:** Backend only
- **Purpose:** Let users attach real photos to restaurants/journal entries instead of falling back to seeded stock imagery.
- **Backend files:** `src/app/api/uploadthing/core.ts`, `src/app/api/uploadthing/route.ts`.
- **Frontend files:** none found wiring these routes into any component.
- **Environment variables:** `UPLOADTHING_TOKEN`, `NEXT_PUBLIC_UPLOADTHING_APP_ID` — both unset in `.env.local`.
- **Remaining work:** build the upload UI (e.g. in the photo journal editor or restaurant profile) and connect it to these existing routes; the router file's own comment says the Photo Journal editor was intended to be "the first consumer" but isn't yet.

## Dish-level passport (`dish_progress`)

- **Status:** Backend only (schema exists, no UI)
- **Purpose:** Per-dish "tried it" tracking, per cuisine, per README's roadmap note.
- **Database dependencies:** `dish_progress` table exists in `schema.ts`; [Verified] no query or action file in `src/lib` reads or writes it (grep for `dishProgress` returns only the schema definition).
- **Remaining work:** entirely — this is explicitly called out in README as "not yet built, by design."
