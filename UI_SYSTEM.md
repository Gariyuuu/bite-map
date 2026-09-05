# UI_SYSTEM.md

## Layout system

`src/components/layout/app-shell.tsx` wraps every `(app)` route: `LocationProvider` (
consent + coordinates context) → `DesktopNav` (`src/components/layout/desktop-nav.tsx`) + `MobileHeader`
(`src/components/layout/mobile-header.tsx`) → `<main>` → `MobileNav` (bottom tab bar, `src/components/layout/mobile-nav.tsx`) →
`LocationConsentDialog`. Root providers (`ThemeProvider`, `PaletteProvider`, Clerk
provider) live above this in `src/app/layout.tsx` [Inferred from provider files' shape,
not independently re-read line-by-line].

## Navigation

`src/components/layout/nav-items.ts` is the single source of truth for both desktop and
mobile nav: `map`, `discover`, `journal`, `photo-journal` (all `mobile: true`, appear in
the bottom tab bar), plus `collections`, `ai-guide`, `profile` (desktop-only unless also
flagged `mobile: true` — `profile` is).

## Page structure

Standard Next.js App Router pages under `src/app/(app)/*/page.tsx`, one per nav
destination plus `restaurant/[id]`, `collections/[id]`, `photo-journal/[id]`, `shared`,
`year-in-food`, `updates`. `src/app/(app)/loading.tsx` provides a shared route-transition
loading screen (added commit `2b68424`).

## Reusable components

- `src/components/restaurants/` — `src/components/restaurants/restaurant-card.tsx` (+ `src/components/restaurants/restaurant-card-skeleton.tsx`
  for loading state), `src/components/restaurants/consensus-badge.tsx`, `src/components/restaurants/dish-guide.tsx`, `src/components/restaurants/quick-actions.tsx`,
  `src/components/restaurants/section-row.tsx`, `src/components/restaurants/share-button.tsx`, `src/components/restaurants/source-breakdown.tsx`.
- `src/components/map/` — `src/components/map/map-canvas.tsx` (Leaflet), `src/components/map/filter-bar.tsx`,
  `src/components/map/theme-switcher.tsx`, `src/components/map/selected-restaurant-card.tsx`.
- `src/components/journal/` — `src/components/journal/journal-entry-card.tsx`.
- `src/components/photo-journal/` — `src/components/photo-journal/board-canvas.tsx`, `src/components/photo-journal/board-editor.tsx`,
  `src/components/photo-journal/board-element.tsx`, `src/components/photo-journal/add-element-toolbar.tsx`, `src/components/photo-journal/caption-dialog.tsx`,
  `src/components/photo-journal/export-board-button.tsx` (PNG export via `html-to-image`), `src/components/photo-journal/restaurant-picker-dialog.tsx`,
  `src/components/photo-journal/template-gallery.tsx`.
- `src/components/shared/` — cross-cutting: `src/components/shared/theme-provider.tsx`, `src/components/shared/palette-provider.tsx`,
  `src/components/shared/location-provider.tsx`, `src/components/shared/location-consent-dialog.tsx`, `src/components/shared/create-or-join-space.tsx`,
  `src/components/shared/invite-code-badge.tsx`, `src/components/shared/wishlist-add-dialog.tsx`, `src/components/shared/wishlist-item-card.tsx`,
  `src/components/shared/wishlist-randomizer.tsx`, `src/components/shared/intro-splash.tsx`.
- `src/components/ai/` — `src/components/ai/yuu-chat.tsx`, `src/components/ai/recommendation-card.tsx`.
- `src/components/year-in-food/` — `src/components/year-in-food/slide-presentation.tsx`, `src/components/year-in-food/export-video-button.tsx`
  (WebM export).
- `src/components/ui/` — shadcn/ui primitives (button, card, dialog, drawer, sheet,
  select, tabs, tooltip, etc.), generated via `components.json` config, not hand-rolled.

## Component hierarchy

Not exhaustively traced; see individual page files for composition. `AppShell` is the
only universal wrapper (see Layout system above).

## Themes (light / dark)

`next-themes` via `src/components/shared/theme-provider.tsx` (base light/dark, CSS vars
in `src/app/globals.css` `:root` and `.dark` blocks, OKLCH color space).

## Background system / Colors

On top of light/dark, a separate **palette system** (`src/components/shared/
palette-provider.tsx`) applies one of 8 complete palettes via `[data-palette]` on
`<html>`, persisted to `localStorage` key `bitemap-palette` (client-only, read after
mount to avoid hydration mismatch — `eslint-disable-next-line react-hooks/set-state-in-
effect` on that line, deliberate not accidental). Palettes: `midnight` (default),
`cream`, `matcha`, `sakura`, `espresso`, `friday`, `tokyo-night`, `minimal`. Defined in
`src/app/globals.css` starting ~line 130; each is a **complete self-contained look**
(background/card/border/text/primary tokens), not just an accent-color swap — per the
file's own comment, this was a deliberate fix (commit `dc0f561`, "Make palettes actually
theme the app, not just the accent color"). CSS source-order matters: palette blocks must
appear after `.dark` for equal-specificity override to work correctly (documented inline).

Separately, `src/components/map/map-theme.ts` + `src/components/map/theme-switcher.tsx` control **Leaflet
tile styling** — a different, map-specific theme system, not the same as the app palette.

## Typography / Spacing / Border radius / shadows

Defined via Tailwind v4 `@theme inline` block in `src/app/globals.css` (maps CSS custom
properties to Tailwind tokens) — no separate design-token file. Not itemized further in
this pass; read `src/app/globals.css` directly for exact values.

## Breakpoints and responsive rules

Tailwind's default breakpoints (`md:` used for the desktop/mobile nav split in
`src/components/layout/app-shell.tsx` — `pb-24 md:pb-6` on `<main>` to clear the mobile bottom nav).

## Animation system

`framer-motion@^13.0.0` — used for page/element transitions [Inferred from dependency
presence; specific usages not individually enumerated in this pass].

## Icon system

`lucide-react` throughout (see `src/components/layout/nav-items.ts` for the nav icon set).

## Image and asset conventions

Restaurant photos: seeded stock imagery by default, or UploadThing URLs once configured
(not yet wired into UI — see `FEATURES.md`). `src/app/favicon.ico` replaced the stock
Next.js icon with a bite-mark map pin (commits `52bb23b`, `6b52a28`).

## Modals / Notifications / Forms

Modals/dialogs/sheets via shadcn/ui (`src/components/ui/dialog.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/drawer.tsx`).
Notifications via `sonner` (`src/components/ui/sonner.tsx`). Forms are plain controlled
React state (no react-hook-form or similar dependency present) with `zod@^4.4.3`
available for validation [Inferred from dependency; per-form validation not individually
traced].

## Loading states

`restaurant-card-skeleton.tsx` for card grids; `src/app/(app)/loading.tsx` for
route-level transitions (commit `2b68424`, "Add a route-loading screen for page
navigation").

## Empty states

Not individually enumerated in this pass — [Unknown] whether every list view (journal,
collections, wishlist) has a dedicated empty state or falls through to an empty grid.

## Error states

Route handlers and Server Actions surface errors as thrown `Error`s with user-facing
messages (e.g. "Connect a database (DATABASE_URL) to save visits.") rather than generic
failures — a deliberate pattern across `src/lib/actions/*`. `safeQuery()` degrades DB
read failures to an empty result rather than an error UI (see `DATABASE.md`).

## Accessibility conventions

Not audited in this pass — [Unknown].

## Browser support

Not documented in the repo — [Unknown].

## Known visual inconsistencies

None found in this pass beyond what's already self-documented in `src/app/globals.css`'s inline
comments about palette override ordering.


---

## Shared brand layer (added 2026-09-04, `/overhaul` W10)

`src/app/brand.css` is the **portfolio-wide** craft layer shared by every personal-brand
project (portfolio/garywng.com, atlasyuu, helm, fitdrop, together-wellness, …), so the
surfaces read as one person's work. It is imported from `globals.css` **after**
`design-system/master.css` and composes with it rather than competing:

- radius is **read** from MASTER's `--radius-*` ramp, never redeclared;
- motion tokens are namespaced `--brand-dur-*` / `--brand-ease-*`, so MASTER's
  `--duration` / `--ease` stay authoritative for ordinary UI state changes;
- every transition enumerates its properties (MASTER's G10 rule) — no `transition-all`;
- it emits no `--space-*` tokens and never declares `:focus-visible` (MASTER owns both);
- it carries **no hue** — Bite Map's 8 `data-palette` themes are unaffected.

| Concern | API |
|---|---|
| Elevation | `--elev-1/2/3` |
| Metadata voice | `.meta`, `.meta-md`, `.tnum` — mono, uppercase, tabular, at MASTER's 12px floor |
| Cards | `.brand-card` + `.brand-card-interactive` (2px lift, firmer border, `--elev-2`) |
| Photography | `.media` + `.media-16x9/3x2/1x1/…` + `.media-zoom` (1.04 push-in; the frame never moves) |
| Links | `.u-link` — accent underline drawn left→right |
| Controls | `.pressable` — 0.97 press acknowledgement inside 120ms |
| Entrance | `.brand-rise`, staggered with `--i` |
| Misc | `.rule`, `.status-dot`, `.brand-scroll`, `.safe-bottom` |

### House rules this pass established

- **Page header composition:** `.meta` eyebrow → `text-3xl md:text-4xl tracking-[-0.02em]`
  title → subhead → at most one primary CTA.
- **Section labels use `.meta`**, never a hand-rolled `text-sm font-semibold text-muted-foreground`.
- **No emoji in interface roles.** `SectionRow` takes a Lucide `icon` prop instead.
- **shadcn `Card` + `.brand-card` ⇒ add `ring-0`.** Card's `ring-1` and the brand border
  are two coincident 1px edges otherwise.
- **Active nav state is a rail,** not colour alone.
