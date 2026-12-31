# Changes

## Product followed

- Helicone, an open-source request monitoring product: https://kesai.dev/sections/helicone-hero-dashboard
- Kesai's image only shows the top of its dashboard, so I studied the full-size dashboard and requests screens in Helicone's repo, at the commit Kesai pins.
- Taken from it: white 208px sidebar, pale slate ground, 8px cards with 1px borders and 10px gaps, 14px grey labels over 20px semibold values, joined range buttons, tinted bar lists, ruled log table.
- Different on purpose: our name, an indigo accent, numbered chart axes, and a bar chart where Helicone has an errors donut.

## Components and licences

- Helicone panel, bar list, status badge, live button, sidebar item, time filter and table styling: Apache-2.0, adapted from source.
- shadcn/ui button, table, chart, badge, select and sheet: MIT.
- Recharts, Radix UI, React, Tailwind CSS: MIT. Lucide icons: ISC. Inter font: OFL 1.1.
- Full notices are in `source/THIRD-PARTY.md`.

## What Kesai's check flagged on the old page

Result: 18 fails, 15 warnings. The main ones:

- Purple and blue gradients, and 21 pieces of gradient text.
- 128 glowing boxes, 26 glowing texts and 4 decorative loops.
- 9 accent colours, and 4 badge colours across 36 badges.
- Emoji and sparkles in labels, 40 dot separators, 27 status dots.
- 645 characters under 12px, and text with too little contrast.
- Frames inside frames on phone, and 7 tap targets under 44px.
- Numbers that don't line up, and an overflowing notification button.
- A six-word button label and placeholder company names.

## What changed

- Rebuilt the page as three views: Overview, Errors, Deploys.
- Put traffic, errors and host health in the first row; on phones host health comes first.
- Added a host filter: pick a host to see only its traffic, load, errors and deploys.
- Made the error log filterable by level and type, with pages of 25.
- Made the tables sortable, with worst hosts first by default.
- Kept the 1m, 3m and 10m ranges, pause, spike simulator, JSON export, uptime and response-time goals.
- Filled ten minutes of sample history; the old 10m range only had five.
- Stopped counting warnings as errors.
- Tied each sample error to a host it could come from.
- Limited colour to one accent, plus green, amber and red for status.
- Removed weather, calendar, leaderboard, AI insights, chat assistant, activity feed, notifications, welcome banner, clock, the deploy-count goal, and quick actions that did nothing.

## Kesai's check on the new page

- Overview: 2 fails, 9 warnings (was 18 and 15). One fail is the bar-list gap below. The other is tablet chart labels that are below the scroll fold, not cut off.
- Errors and Deploys: no fails, 3 and 2 warnings.
- Left as they are because they follow Helicone: 13px table text, regular-weight card titles, 8px corners, cards across the page, and the gap between a bar's name and its number.
