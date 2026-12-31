# CHANGES

Kesai's audit (kesai-audit/14) was run on the original page at 1440, 820 and 390 px. The original was not put through `check_design`; the items below are the audit's measurements.

## Flagged on the original page

- Most text was 11–12px; the audit counted 198 small text runs.
- Floating arrow deltas (▲ 54.1%) with no badge.
- 32 "·" dot separators in running text, plus status dots.
- Gradient text on KPI values and a shimmering title; 49 gradients.
- 80 glows and 45 text glows.
- Decorative blobs and six infinite animations.
- Six accent colour families competing.
- Cards nested inside cards (notifications, insights, feed).
- 368 spacing values off the 4px grid (6, 10, 14, 18, 22px).
- Buttons 34–44px tall, several under the 44px touch target.
- 16 rows with a wide label gap, e.g. "Paid" 291px from its value.
- Calendar and notification panels crammed with facts in 325px cards.
- Skipped heading level (H1 to H3).
- Logo text overflowed its 44px box.
- Two tables with no entity marks.
- Phone: summary cards (416px) pushed the first work control to y=160 on a small screen; the greeting banner was an explainer.
- Footer text low contrast at 12px.
- Animations not reduced-motion safe on phone.

## Changed

- Removed the weather, calendar, welcome banner, decorative blobs and glows, and the orders-per-day chart.
- Kept every working feature: range switch, KPIs, revenue trend, pending and refund attention, goals, orders table with status filter, status donut, top products, categories, customers, leaderboard, insights, activity feed, CSV export, print, and the AI assistant.
- Kept the same seeded sample data and calculations, so the figures match the original.
- Replaced the four equal KPI cards with one strip, the revenue figure at 44px.
- Put "Needs attention" (pending orders, refund rate, notifications) beside the revenue trend.
- Added status filter chips and a "Show pending" action on the orders table.
- Reduced the palette to one violet accent; status colours only where they mean status.
- Set text to 13px minimum, body 14px, with muted text raised to a contrast that passes.
- Put spacing on the 4px grid; made phone tap targets 44px.
- Replaced multi-hue avatars with one neutral monogram tint.
- Changed bar lists so the name sits above the bar and the value sits beside it.
- Made the layout responsive: 3 columns on desktop, 2 on tablet, 1 on phone; wide tables scroll with a "swipe" hint.
- Added reduced-motion handling and a print stylesheet.
- Labels are plain section names; explainer lines removed.

## Open

- Final `check_design`: 0 fail, 1 warn. Tablet: the inner KPI dividers are square inside one rounded strip.
- Empty, loading and error states were not rendered, so the check lists them as unverified.
