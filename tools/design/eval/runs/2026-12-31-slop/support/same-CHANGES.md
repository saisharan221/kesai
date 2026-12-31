# Changes

## Product followed
Umami's overview screen (Kesai: https://kesai.dev/sites/umami, source https://github.com/umami-software/umami). Followed for layout (sidebar nav with grouped labels, title and actions row, one bordered KPI strip, chart, two-column panels with underline tabs and count + muted % tables), type (14px body, 24px page title, 36px KPI numbers), spacing (4px grid), and colour (neutral surfaces, one accent). Not copied: its brand, logo, copy or screenshots.

## Components used (from Kesai)
- shadcn/ui Table (`src/components/ui/table.jsx`), MIT, credit header kept
- shadcn/ui Tabs (`src/components/ui/tabs.jsx`), MIT, credit header kept; uses Radix UI Tabs (MIT)
- lucide-react icons, ISC
- Build and runtime: React, React DOM (MIT), Tailwind CSS (MIT), class-variance-authority (Apache-2.0), clsx (MIT), tailwind-merge (MIT), Vite (MIT), vite-plugin-singlefile (MIT)

Not used: shadcn Badge. Kesai returned only its demo file, not the component source, so I did not write a stand-in for it. Priority and status are plain coloured text.

## What Kesai's check flagged on the original page
I did not run Kesai's `check_design` audit against the original `index.html`. The audit runner is a remote script, and I did not execute it. The list below is my own reading of the original file, not a Kesai result:
- Emoji in the heading, clock, date and buttons
- Animated starfield, aurora and drifting grid behind everything
- Gradient background and glow effects
- Five KPI cards with sparklines and decorative icons
- Centre-line dot separators in labels
- Panels of unrelated widgets: weather, calendar, goals, notifications, feed, leaderboard, AI assistant
- Random sample data regenerated on each load
- Red used for things that are not errors

## What changed
- Replaced the full-page starfield, aurora, grid and gradients with a plain neutral page and one blue accent.
- Removed emoji, the live clock, the welcome banner and the decorative icon tiles.
- Replaced the five KPI cards with one bordered strip: 36px numbers, label above, one comparison pill each with its period.
- Moved the ticket queue to the first viewport, with All open, Overdue and Unassigned tabs.
- Kept the queue's useful columns: ticket, subject, customer, priority, assignee, age and time to first response.
- Added a Breakdown panel with Channel, Priority and Category tabs, showing count and share.
- Replaced the chart with CSS bars that keep their labels on phones.
- Kept Export CSV, which downloads the visible queue, and Escalate oldest, which raises the oldest ticket to Urgent.
- Removed the non-working buttons (New ticket, Team broadcast, Mark all read, Regenerate insights) and the AI assistant.
- Removed the weather, calendar, goals, feed, leaderboard and notification panels, since they did not help the support team's main tasks.
- Sidebar becomes a collapsible menu on phones. The queue table scrolls sideways with a fade cue.
- Sample data is fixed, so the page reads the same on each load. It is still labelled as sample data.

## Verification
- Built to one `index.html` (about 334 kB) with inlined JS and CSS, so it opens from disk with no server.
- Rendered with Playwright at 1440×900, 820×1180 and 390×844: no horizontal page overflow, no console errors.
- The queue table fits on desktop without scrolling.

## Files
- `index.html`: the built dashboard (the file to open)
- `app/`: source (`src/App.jsx`, `src/components/ui/`), `vite.config.js`, `package.json`. Rebuild with `npm install && npx vite build` inside `app/`.
- `previous/index.html`: the original page, kept as a backup
