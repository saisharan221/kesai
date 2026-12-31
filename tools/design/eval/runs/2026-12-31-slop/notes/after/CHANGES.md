# Changes

Kesai check, measured at 1440, 820 and 390px wide.
Before: 17 fails, 14 warnings. After: 0 fails, 0 open warnings, with 5 exceptions listed at the end.

## What Kesai flagged on the original

Fails
- `eyebrow`: 7 small uppercase labels above headings
- `fake-specificity`: placeholder proof ("Acme")
- `icon-tiles`: 6 icon tiles, 4 emoji in headings and buttons, 1 sparkle
- `card-row`: a row of 3 identical icon cards
- `purple-gradient`: purple, pink and indigo gradients
- `gradient-text`: 11 pieces of gradient text
- `glow`: 50 glowing boxes, 4 glowing texts, 7 blurred blobs
- `pattern-bg`: a grid background and 39 looping animations
- `motion`: 12 text blocks invisible until you scroll
- `type-scale`: 15 text sizes and 5 weights
- `min-text-size`: 202 characters under 13px
- `accent-count`: 5 accent colours
- `contrast`: footer text at 3.6:1
- `targets`: a close button under 24px on phone
- `focus`: no visible focus on the email field
- `overflow`: page scrolls sideways on tablet and phone
- `overlap`: floating chips cover text in the product picture

Warnings
- `decorative-fold`: the first screen is 100% gradient
- `subtitle-stack`: two subtexts under each plan name
- `dots`: a dot separator and 6 status dots
- `carded`: cards with both a border and a wide shadow
- `glass`: 36 glass surfaces
- `uniform-shape`: 8 corner radii
- `spacing-scale`: 38 spacing values
- `landing-template`: 4 of 8 signs of a template page
- `type-details`: the headline fills 47% of the first screen
- `apca-contrast`: footer text too faint
- `vertical-rhythm`: section gaps that almost match
- `heading-breaks`: a heading with one word on its last line
- `headings`: 2 skipped heading levels
- `polish-shadows`: 13 different shadows

## What I changed

Removed
- Customer numbers, star rating, reviews and company logos
- "99% accuracy", "42 min saved", "ready in 8s" and "Most popular", which also had no source
- Announcement bar, "2.0" badge, popup, particles, cursor glow and card tilt
- The chat bubble: its replies were canned and said a team had been told
- "A real human replies within a day": the page gives no address to write to

Design
- One accent, luna-moth green, used as a highlighter for what Notemoth picks up
- The first screen shows a sample conversation beside the notes it becomes
- Choosing a note marks the line it came from
- One sample meeting carries through to the tasks and the follow-up email
- Six feature cards became a task list, an email draft and an answered question
- Steps are ruled rows, and privacy has its own dark band
- Pricing is one three-column table with the same plans, prices and limits
- One typeface (Schibsted Grotesk), embedded in the file, in fewer sizes
- New moth logo mark and favicon

Copy and behaviour
- Emoji and hype wording cut, FAQ answers kept
- "Watch 90s demo" is now "How it works", since there was no video
- Signup button says "Start free", like the other buttons
- Phones and tablets get a menu; the original hid the links
- Visible focus on every control, and reduced motion is respected

## Exceptions I gave Kesai

- `button-label`: the long labels are notes in the sample meeting, not action buttons
- `shape-system`: the square blocks are full-width colour bands
- `spacing-scale`: leftover values come from lining up buttons and card footers
- `vertical-rhythm`: gaps use one value, and colour bands add their own padding
- `label-gap`: these are section headings beside their content, not labels
