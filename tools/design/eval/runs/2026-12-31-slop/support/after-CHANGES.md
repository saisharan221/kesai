# Changes

## Product followed
- Plane, the work items screen (`plane/work-items` in Kesai's references), viewed at its full 1440x900 size.
- Taken from it: grey frame around one white panel, 250px sidebar, grouped list, 49px rows, 24px bordered pills, 12/13/14px Inter, 6 and 8px corners.
- Different from it: our name (Deskline), our green accent, grey initials, and a response time strip in 20px figures that Plane does not have.

## Components used
- Sidebar, sheet, tooltip, separator, skeleton, dropdown menu, select, tabs, chart, toast: shadcn/ui source from Kesai, MIT.
- Avatar and dialog: niko-table's backlog table source from Kesai, MIT.
- Button, badge, input, label, textarea: shadcn/ui, MIT, from its own registry because Kesai returned only the demos.
- Ticket rows, group headers and page layout: written for this page from the components above.
- Libraries: React, Radix UI, Recharts, Sonner, next-themes, Tailwind CSS, tw-animate-css, clsx, tailwind-merge (MIT); class-variance-authority (Apache-2.0); Lucide icons (ISC); Inter (OFL-1.1).

## What Kesai's check flagged on the old page
Result: 18 fails, 16 warnings.
- Decoration: gradient over the whole first screen, purple gradient, gradient text, glows, a moving background, emoji.
- Colour: 7 accent colours, and 7 badge colours across 37 badges.
- Text: labels under 12px, small all-caps labels, dot separators, unaligned numbers, a placeholder company name.
- Layout: boxes inside boxes, loose up and down arrows, text cut off on phones, buttons too small to tap.
- One console error, from a missing favicon.

## What changed
- Open tickets now lead the page, grouped by priority, with the least SLA time left first.
- All 47 open tickets are listed; before, the page said 47 and showed 14.
- Status, priority and assignee can be changed on the row, and solving a ticket can be undone.
- Who is on shift is in the sidebar with each person's load; click a name to see their tickets.
- First response and resolution times share one chart, with the 15 minute target marked.
- Search, channel filter and views for nearing SLA, urgent and pending are new.
- Kept: new ticket, CSV export, escalate, message the team, notifications, resolved today, satisfaction score.
- Message the team now says that nothing was sent, because the data is sample data.
- Cut: weather, calendar, clock, welcome banner, AI insights, AI assistant, leaderboard, goals, activity feed, category and satisfaction breakdowns.
- Sample data is now fixed instead of random; only ticket ages move, once a minute.
- Resolved today is 178, the sum of the team's own counts; it was 186.
- On phones, rows stack, all row actions sit in one menu, and the shift opens from a button at the top.

## Kesai's check on the new page
- Pass: 0 fails, 1 warning.
- Warning kept: 24px high status pills, the same height as Plane's.
- Exceptions I claimed: Plane's small text and headings, long roster labels, right-aligned counts, repeated customer names, grey initials.

## Editing it
- The old page is kept as `source/original-index.html`.
- Source is in `source/`; run `npm install` and `npm run build` there to rebuild `index.html` and `assets/`.
