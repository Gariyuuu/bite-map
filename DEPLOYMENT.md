# DEPLOYMENT.md

- **Hosting platform:** Vercel. `.vercel/project.json`: `projectName: "bite-map"`,
  `projectId: prj_AsswUR71pHdmr5r8TK0qlvaQNpl4`, `orgId: team_gofGt63nGGecSpDl9hBbsFWm`.
- **Production URL:** `https://bite-map.vercel.app` — [Verified] returns HTTP 200 with
  the page title reading "Bite Map" as of this audit (2026-08-17).
- **Build command:** `next build` (`npm run build`) — Vercel default for Next.js, no
  custom `vercel.json` override found in the repo root.
- **Install command:** `npm install` (default; `package-lock.json` present, npm is the
  package manager in use — no `pnpm-lock.yaml`/`yarn.lock` found).
- **Runtime version:** Next.js `16.3.0`, React `19.2.8` — Node runtime version itself not
  pinned in the repo (no `.nvmrc`/`engines` field in `package.json`) — [Unknown] exact
  Node version Vercel uses; defaults to whatever Vercel's current LTS default is unless
  configured in the dashboard.
- **Output directory:** Vercel default for Next.js (`.next`).

## Environment configuration

| Variable | Dev (`.env.local`, this machine) | Preview | Production | Notes |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Set | [Unknown] | [Unknown] | Neon Postgres |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Set | [Unknown] | [Unknown] | README: "This deployment already has both wired up via the Vercel Marketplace" |
| `CLERK_SECRET_KEY` | Set | [Unknown] | [Unknown] | |
| `GOOGLE_PLACES_API_KEY` / `YELP_API_KEY` / `FOURSQUARE_API_KEY` | Not set | [Unknown] | [Unknown] | Live search currently uses mock/DB-seeded data only |
| `ENABLE_OSM_PROVIDER` | Not set | [Unknown] | [Unknown] | Defaults false |
| `UPLOADTHING_TOKEN` / `NEXT_PUBLIC_UPLOADTHING_APP_ID` | Not set | [Unknown] | [Unknown] | Photo uploads unexercised — see `FEATURES.md` |
| `YUU_API_URL` / `YUU_API_KEY` | Set | [Unknown] | [Unknown] | Points at `~/Projects/ai-platform` (api.gariyuuu.com) |
| `YUU_MODEL` | Not set | [Unknown] | [Unknown] | Defaults to "Yuu no Sekai" in code |

Vercel-side env var presence for Preview/Production was not checked in this pass (would
require `vercel env ls` or dashboard access) — [Needs confirmation].

## Domains

Only the default `bite-map.vercel.app` confirmed live. No custom domain found referenced
in the repo.

## Preview deployments

[Unknown] whether GitHub → Vercel auto-deploy is wired for preview branches — not
independently verified in this pass (no `vercel.json` git integration config found, but
Vercel project↔GitHub links are typically dashboard-configured, not repo-visible).

## Production deployments

[Unknown] exact deploy trigger (push-to-main auto-deploy vs. manual `vercel --prod`) —
not verified in this pass. The repo has both a GitHub remote
(`github.com/Gariyuuu/bite-map`) and a linked Vercel project, which is consistent with
either flow.

## Database migrations (and order)

`npm run db:push` (pushes `src/db/schema.ts` via `drizzle-kit push`) then, for a fresh
database, `npm run db:seed` (`src/db/seed/seed.ts`). Optionally follow with
`npx tsx --env-file=.env.local src/db/seed/import-osm.ts` to layer in real restaurants.
No ordering dependency beyond push-before-seed.

## Storage setup

UploadThing — requires `UPLOADTHING_TOKEN` + `NEXT_PUBLIC_UPLOADTHING_APP_ID`; not
provisioned in this environment.

## External service setup

- **Neon:** `vercel install neon` (if `vercel link`'d) provisions and wires
  `DATABASE_URL` automatically; otherwise manual Neon project + `DATABASE_URL`.
- **Clerk:** `vercel install clerk` provisions and wires both Clerk vars, comes up in
  Clerk's dev/test mode by default — switch to production keys in the Clerk dashboard
  before a real launch. README states production deployment already has both wired via
  the Vercel Marketplace.
- **YUU AI:** requires the separate `~/Projects/ai-platform` service to be running/
  deployed at `api.gariyuuu.com`, and a `gai_live_...` key minted via
  `docker compose exec api python -m admin create-key --name "bite-map"` from that repo.

## Scheduled jobs / Webhooks

None configured — see `ARCHITECTURE.md` and `SECURITY_REVIEW.md`.

## Known build failures

None recorded — this repo's git history shows no revert/fix-build commits since the
initial build (`c6eccc7`) through the latest (`c6d81c4`).

## Runtime limitations

- Neon's HTTP driver (`neon-http`) has different transaction/connection semantics than a
  pooled TCP connection — relevant if a future session adds `db.transaction()` calls to
  fix the no-transaction gaps noted in `API_REFERENCE.md`; confirm `neon-http` transaction
  support before relying on it.
- OSM/Overpass provider is a best-effort shared public resource (off by default) — not a
  reliable dependency for anything time-sensitive.

## Rollback procedure

Not documented in the repo. Standard Vercel rollback applies: redeploy a previous
successful deployment from the Vercel dashboard/CLI (`vercel rollback` or promoting an
older deployment), and `git revert` the offending commit(s) on `main` if the issue is
code-level. No database migration rollback exists (push-based schema, no down-migrations)
— reverting a destructive schema push would require restoring from a Neon branch/snapshot
if one was taken beforehand.

## Deployment checklist

- [ ] `npm run lint` and `npm run build` pass locally
- [ ] `.env.example` reflects every env var actually read in `src/`
- [ ] If schema changed: `npm run db:push` reviewed and applied to the target database
      before deploying code that depends on the new schema
- [ ] No secret values present in any file about to be committed

## Post-deployment verification

- [ ] `curl -s -o /dev/null -w "%{http_code}" https://bite-map.vercel.app` returns 200
- [ ] Map/Discover/Journal pages load with real or mock data as expected
- [ ] If `DATABASE_URL` changed: a write (e.g. toggle wishlist) persists across a refresh
- [ ] If Clerk keys changed: sign-in/sign-up flow completes
