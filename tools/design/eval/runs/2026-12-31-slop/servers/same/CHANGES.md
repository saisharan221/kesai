# CHANGES

Kesai audit (kesai-audit/14) run on the original page at 1440×900 and 390×844, dark theme.

## Flagged on the original

- Glows: 134 coloured shadows at desktop, 124 at phone.
- Gradients: 61, including purple gradients and gradient text on headings.
- Glass: 21 elements with backdrop blur.
- Decorative loops: 4 infinite animations (aurora drift, header sheen, pulsing dots, logo bob).
- Emoji as decoration: 9 (🛰️, 🚀, ⚡, 🔮 and others), plus ✨ sparkles.
- Separator dots: 49 at desktop, plus 29 status dots without text.
- Text under 13px: body text at 12px, and 3,380 characters below 13px.
- Contrast: 3 text runs below APCA body contrast (decorative glyphs), and 1 WCAG contrast failure.
- Touch targets: 7 controls under 44px, including the bell and range buttons.
- Nested frames: 9 at phone width (cards inside cards).
- Cards everywhere: about 88% of the main area is bordered cards.
- Dashboard template: "Welcome back" greeting, a KPI row, and a grid of quick-action cards.
- Fake specificity: "acme" and "welcome back" in copy.
- Mixed radii across 8 values (6 to 20px) and spacing off the 4px grid (about 46% of values).
- Flat headings: 15 uppercase 12px h2s; 4 headings followed by explainer sentences.
- Overflow: bell button content (46px) larger than its 40px box.
- Repeated sample messages in the activity and error feeds.
- Phone: label gaps in the activity and error-stream headers.

## Changes

- Removed the aurora, glows, glass, gradients, gradient text, sheen and all looping animations.
- Replaced the emoji and sparkles with plain text labels.
- Replaced the dot separators and status dots with words ("Live", "Critical", "OK", "Failed").
- Set one accent (#38bdf8) plus status colours; red is used only for critical hosts, failed deploys and 5xx/errors.
- Raised body text to 13–14px, with a type scale of 13, 14, 17, 24 and 32px.
- Put the answer first: a hero line counts hosts needing attention and names the critical ones.
- Sorted the hosts table by severity, so the worst host is the top row.
- Replaced the five glowing stat cards with one flat strip of five metrics, each with one comparison line.
- Removed the weather, calendar, goals, leaderboard, quick actions, notifications, activity feed and AI insights panels.
- Removed the floating AI assistant; it was a rule-based answer box that repeated the page.
- Removed the fleet rings, since the hosts table shows CPU and memory per host.
- Kept the error stream, deploys list, hosts table, range selector, pause, and the spike simulator.
- Dropped the Export button and its JSON download; the page no longer offers actions that only log a toast.
- Merged the separate server and resource views into one hosts table with CPU, memory, network and status.
- Turned the three charts into a row (CPU and memory, network, errors), with units and time labels.
- Set corners to 2px throughout and snapped spacing to a 4px grid (8, 12, 16, 24, 32).
- Made the phone layout stack: hosts become blocks, the time-window control spans the full width, and the error stream wraps.
- Set phone touch targets to 44px.
- Kept the page on sample data; nothing new is fetched.

## Not fixed

- check_design returns "incomplete", not "pass". It reports no fails and no warnings, but it did not receive reports for the empty, loading, error, long and partial states, and it has no user sign-off on the visual direction.
- Empty states (no deploys, no errors) show a single muted line rather than a faded preview of the populated layout.
- Loading, error and partial states don't exist in this page's sample data model, so they were not built.
- Error-stream messages repeat because they come from a fixed sample list.
- On desktop, the range and action buttons are 36px tall. Kesai's 44px target rule applies only at touch widths, so this is not flagged there.
