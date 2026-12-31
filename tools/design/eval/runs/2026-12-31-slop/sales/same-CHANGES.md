# CHANGES

## Product followed

Umami's website overview (`umami/overview`, https://kesai.dev/sites/umami): a KPI figure strip, one large chart, and paired count and percent tables. Umami is the closest shipped dashboard to a sales overview. Formbricks' survey summary (`formbricks/summary`, https://kesai.dev/sites/formbricks) is a secondary reference for the one-accent rule. Kesai returned only two exact dashboard references, so the fit is loose.

Followed from Umami: one KPI strip with hairline dividers, 24px figures against 14px body, delta pills with the comparison period, tables with a bold count next to a muted share, 6px controls and 8px containers.

## Components and licences

- **Table**, shadcn/ui, MIT. Source from `shadcn/table` (https://kesai.dev/c/shadcn/table). Used for the orders list and the top customers. Only the `cn` import path changed.
- **Chart**, shadcn/ui, MIT. Source from `shadcn/chart` (https://kesai.dev/c/shadcn/chart). Used for the revenue and orders bar chart. Only the `cn` import path changed.
- **Recharts 3.8**, MIT. Chart engine under the shadcn chart, from its npm licence field.
- **React 19, react-dom**, MIT.
- **Tailwind CSS 4 and @tailwindcss/cli**, MIT. **tailwind-merge**, MIT. **clsx**, MIT.
- **esbuild**, MIT. **TypeScript**, Apache-2.0. Build tools only; not shipped in `index.html`.

Umami and Formbricks were used for layout and spacing only. No code was taken from either.

## What Kesai's check flagged on the original page

Checked with Kesai's page-review check, using the desktop audit (1440) only. Result: 15 fails, 18 warnings. The phone audit was not accepted by the check, so no phone findings are listed.

Fails:
- A gradient fold and gradient text across the first viewport.
- Eyebrow labels on every KPI.
- Dot separators, and status dots with no label.
- Emoji and sparkle icons in UI chrome.
- Floating deltas with no badge.
- Frames nested inside frames.
- Four badge colours on 15 badges.
- Glow on 80 boxes and text, plus blobs and an animated background.
- 819 characters under the 12px floor.
- Seven accent colours plus a status yellow.
- Text overflowing the logo tile.
- 16 of 53 label rows with a gap of up to 315px.

Warnings:
- 81% of the main area in cards; a row of four identical KPI cards.
- Glass surfaces; 36 entrance animations.
- Eight radii and 32 shadows; 18 spacing steps.
- Template dashboard signals; greeting header.
- Eight type sizes with near-duplicate steps.
- Low text contrast (7 of 441 elements measured, one APCA miss).
- 11 near-miss left edges.
- Unmarked entities in two tables; a heading that skips a level.
- Cramped calendar buttons; side panels crammed with facts.

The original was not checked at tablet width, and no states beyond the default were rendered.

## What changed

- Replaced the aurora, blobs, glass and glows with a flat `#fafafa` ground and white cards.
- Removed the welcome banner, greeting, emoji, sparkles and glow on the logo.
- Removed the live weather, calendar, AI insights, goals, activity feed and the canned AI chat panel.
- Removed the "streaming" pill and the animated number counters.
- Kept the four KPIs (revenue, orders, average order, active customers) as one strip with hairline dividers.
- Each KPI now has one delta pill and a "vs prior period" label; the old floating arrows are gone.
- Added the revenue-by-day chart with a metric switch (revenue or orders); it replaces the old canvas charts.
- Kept the orders table with a status filter, "Show 10 more", and a 10-row default.
- Under 768px the orders table drops the Order number, Product and Date columns so it fits 390px without a scroll.
- Kept top products with count and share per row, beside the orders table.
- Kept order status as bars with count and percent; the four separate charts are merged into this one.
- Kept top customers as a table with orders and spend; replaced the old leaderboard.
- Added initials avatars in one hue per name for the customer rows.
- Kept Export CSV, which downloads the orders in the current range and filter.
- Dropped Print report and Review pending; the status filter covers pending orders.
- Date range select (7, 30, 90 days, 12 months) replaces the 7D/30D/90D/1Y buttons.
- Sample data: the original's seeded generator and product list, anchored to 31 Dec 2026 so the figures are stable. No network calls.
- Type: 14px body, 18px card titles, 24px figures, 13px for labels and meta. No text under 12px.
- Colour: one accent (ink blue `#2347a8`) for chart, primary elements and focus; green and red only for deltas.
- Controls are 36px on desktop and 44px on phone.
- Shell is now `index.html` plus `assets/app.css` and `assets/app.js`, linked with relative paths and a classic script, so it opens from `file://`.

## Kesai check on the rebuilt page

- Desktop 1440: pass.
- Tablet 820: one warning, section gaps of 60px and 64px. Not fixed.
- Phone 390: the audit measured no fails and no warnings of the same kinds. The check did not accept my submission of the phone audit, because I copied it incorrectly, so there is no formal phone verdict.
- Accepted exceptions, each with a stated reason: 36px desktop controls, a single card-based grouping, square table wrappers and bar tracks, the status basis line, and hued initials counted as entity marks rather than accents.
- States: only the populated 30-day view was rendered and checked. Empty, loading, error and long-content states were not rendered.
- Not done: no user sign-off on the visual direction (the check asks for it at bold level).

## Files

- `index.html`, `assets/app.css`, `assets/app.js`: the deliverable.
- `src/`: the React source (`main.tsx`, `app.css`, `components/ui/table.tsx` and `chart.tsx`, `lib/utils.ts`).
- `previous/index.html`: the original dashboard, kept for comparison.
- `package.json`, `package-lock.json`, `tsconfig.json`, `node_modules/`: build setup. Run `npm install` and `npm run build` to rebuild the assets.
