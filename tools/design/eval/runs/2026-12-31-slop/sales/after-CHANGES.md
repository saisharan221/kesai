# Changes

## Product followed
- Umami, "Website overview" (`umami/overview`, https://kesai.dev/sites/umami). Kesai has no shop dashboard; this is the closest: a stat strip, one main chart, then ranked lists.
- Taken from it: 240px bordered sidebar, joined five-figure strip, 12px gaps, 24px panel padding, 36px controls, 6px and 4px corners, one grey hairline, no shadows on panels.
- Type: Inter at 14px for nearly everything, 24px panel titles, 36px figures; 12px only for chart axes, chart tooltips and status labels.
- Ours, not theirs: the Nexus name and mark, all wording, and one teal accent (#0e7490) used for bars, the active tab and focus.

## Components used
All from shadcn/ui, found through Kesai, installed from source, credit kept in each file. Licence: MIT.
- Sidebar (with its Sheet, Separator, Skeleton, Tooltip): https://kesai.dev/c/shadcn/sidebar
- Chart: https://kesai.dev/c/shadcn/chart
- Tabs: https://kesai.dev/c/shadcn/tabs
- Select: https://kesai.dev/c/shadcn/select
- Table: https://kesai.dev/c/shadcn/table
- Card, Badge, Button and Input, from the same library.
- Kesai had no joined stat strip, so that one is put together from Card and Badge.
- Underneath: React, Radix UI, Recharts, Tailwind CSS (MIT), class-variance-authority (Apache-2.0), Lucide icons (ISC), Inter font (OFL-1.1).

## What Kesai's check flagged on the old page
16 fails, 18 warnings. The fails:
- First screen was 100% gradient.
- Purple and blue gradients.
- 6 pieces of gradient text.
- 80 glowing boxes and 45 glowing texts.
- A pattern background and 9 looping animations.
- 7 accent colours.
- 4 badge colours across 15 badges.
- Emoji and sparkle icons as decoration.
- 4 small capital labels above figures.
- 32 dot separators and 10 status dots.
- 4 loose arrow deltas.
- 6 frames inside frames.
- Text under 12px.
- 11 controls too small to tap on a phone.
- The logo overflowed its box.
- Labels up to 315px from their values.

## What changed
- Kept: the same sample data and figures, date ranges, revenue and orders over time, order status, products, categories, customers, recent orders, CSV export, print.
- Four stat cards became one strip, with refund rate added.
- The revenue line and the orders bars became one bar chart with two tabs, with pending split out.
- The two donuts became a Category tab and order status tabs with counts.
- Leaderboard and recent customers became one Customers panel with two tabs.
- "Review pending" became the Pending tab, with the count in the sidebar.
- Added: category filter, earlier and later period buttons, and full Orders, Products and Customers pages with search on Orders and Customers.
- Cut: weather, calendar, greeting banner, notifications, fake live feed.
- Cut: AI insights and the AI chat, which only repeated figures already on the page.
- Cut: goals, which were just the prior period plus 10%; each figure now shows its change instead.
- Phone: menu in a drawer, 44px controls, tables fold to three columns, no sideways scrolling. Print is desktop and tablet only.

## Check on the new page
- All four pages pass on desktop, tablet and phone: 0 fails, 2 to 3 warnings each.
- Left on purpose: a few spacing steps copied from Umami, near-equal section gaps, amber on pending orders, little teal on the list pages.
- Declared exceptions, all from following Umami: panel layout, wide list columns, plain names without avatars, 6px corners, status labels in rows.

## Files
- `index.html` and `assets/` are the page. `source/` is the code: `npm install`, then `npm run build`.
- `source/original.html` is the page as it was given.
