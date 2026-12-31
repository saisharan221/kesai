# CHANGES

Kesai check run on the original `index.html` (desktop 1440×900, dark): **12 fail, 12 warn**.

## Flagged on the original

### Fail
- Decorative first viewport: the welcome banner and gradient header took the whole first screen.
- Eyebrow labels: uppercase tags ("LIVE", "SLA 15M", "24H") on every card title.
- Dot separators and status dots: 32 `·` separators, pulsing status pill.
- Floating deltas: arrow deltas ("▲ 23", "▼ 1.5 min") with no badge or comparison period.
- Frames inside frames: 11 insight and roster cards nested in outer cards.
- Badge colours: 7 hues across 37 badges, for static metadata.
- Purple/blue gradient: gradient backgrounds on cards, header and page.
- Gradient text: headline and KPI numbers filled with `background-clip: text`.
- Glow: 116 glowing boxes and 55 glowing text runs.
- Decorative pattern and loops: animated grid, starfield, aurora and 16 looping animations.
- Text under the 12px floor: 1,615 characters at 9–11px, including clock date and card tags.
- Accent count: 7 accent colours plus red for non-errors.

### Warn
- Everything in cards: 20 bordered, shadowed cards, including the summary row.
- Identical card row: 3 equal KPI cards in a row.
- Glass surfaces: 18 `backdrop-filter` blur panels.
- Motion: 57 entrance animations on content.
- Spacing scale: 19 distinct spacing values, most off the 4px grid.
- Contrast: only 30 of 475 text elements checked (settle animations interfered).
- APCA contrast: 6 muted text nodes below Lc 45.
- Alignment: welcome heading and header subtitle left edges 4px apart.
- Entity marks: 2 entity lists (agents, notifications) with no visual marks.
- Shadow vocabulary: 43 different box shadows.
- All-caps text: 19% of text in capitals.
- Label gap: 2 of 12 label rows with up to 294px between label and value.

## Changes

### Removed
- Welcome banner: repeated the open, SLA and on-duty counts already in the KPIs.
- Weather panel: not part of the support job, and sample-only.
- Mini calendar: not part of the support job.
- AI insights panel: generated text that duplicated the KPIs and queue.
- Floating AI assistant: answered from the same data already on the page.
- Team goals: each goal duplicated a KPI or a leaderboard figure.
- Leaderboard: merged into the on-shift list (resolved count now shown per person).
- Starfield, aurora, grid overlay and header sheen: decoration with no function.
- Header "All systems nominal" pill: static text presented as live status.
- Idle glow and entrance animations on every card.

### Kept, reworked
- KPI row: one bordered strip, not six cards. "Nearing SLA" is the largest figure and the first thing read.
- Open tickets: "+N since page load" in place of a fake "vs last hour" delta.
- Avg first response: shows the 15-minute target instead of a random "vs yesterday" delta.
- Ticket queue: sorted by SLA time left, most urgent first; SLA shown as a bar and percentage.
- Ticket queue: added a Show filter (All open, Urgent and high, Pending only).
- Ticket queue: removed the per-row badge pills; priority is coloured text and pending is amber text.
- On shift: sorted busy, online, break, off; each person shows load ("4 of 6 open") and CSAT.
- Response time chart: redrawn at real pixel width (no stretched text); the series no longer re-randomise every 6 seconds.
- Volume: channels, priorities and top categories in one panel, single accent, status colours only for Urgent and High.
- Notifications: unread is bolder text, not a dot; click or Enter marks read.
- Activity feed: plain text with time, no dots or bold accent words.
- Satisfaction: breakdown and trend in one panel; removed the decorative ring.
- Quick actions: moved into the header as buttons (New ticket, Export CSV, Escalate top ticket, Team broadcast).

### Visual system
- One accent (`#6ea8fe`); green, amber and red only for status (OK, at risk or pending, breach or urgent).
- Dark neutral surfaces with 1px borders; no gradients, glows, blur or shadows.
- Sentence case throughout; no uppercase labels.
- Type: system UI font, 13px body, 28–44px for KPI figures, tabular numbers.
- Radius: 10px panels, 8px controls.
- Spacing: 4px-based steps (8, 12, 16, 24) for gaps and padding.
- Text contrast raised: muted text lifted to pass APCA.
- Titles and labels use real text; no emoji.

### Phone (390px)
- Single column; KPIs in two columns.
- Queue shows Subject and SLA only; ID, Priority, Status, Assignee and Age hide below 640px.
- Response chart redraws at the phone width; the Volume panel stacks.

### Accessibility and behaviour
- Buttons and inputs have visible focus rings.
- Notifications are keyboard-operable (Enter or Space to mark read).
- Reduced motion turns off transitions.
- Sample data and live 6-second updates are kept; nothing is sent anywhere.

## Still flagged after the rework (accepted)
- 12px labels: the app-floor size, not the 13px house rule.
- Desktop buttons at 36px: mouse-first tool; phone tap targets are still under 44px.
- Notification rows are clickable text with `role="button"`, which counts as button labels that are long.
- Initials avatars are the only people marks; a second hue would add colour with no meaning.
- Panels are the frame for each section; none nest inside each other, but they cover most of the phone view.
- The "label gap" warning is for activity and notification sentence rows, which are not label/value pairs.

## Not verified
- The hosted Kesai check was run on the original page and on an earlier version of the redesign. Edits after that (queue filter, dot and spacing fixes, placeholder customer name) were checked with the Kesai audit script and by hand, not by a final `check_design` run.
- No light theme; the original was dark-only.
- Screenshots were taken with headless Chromium at 1440×900 and 390×844. Tablet (820×1180) was checked for layout by the audit script only.
