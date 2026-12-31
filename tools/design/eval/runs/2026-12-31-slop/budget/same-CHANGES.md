# CHANGES

## Product followed

- **Actual Budget** (actualbudget.org), the closest shipped product: a budgeting app. Followed its homepage hero and section layout: left-aligned 72rem shell, tight headline, hairline-framed product shot, heading-left/body-right intro, three-column hairline lists, audience list, and a closing band.
- Also studied, not copied: Midday (AGPL-3.0) and Radix (MIT) for the product-in-hero and dashboard-as-proof approach.

## Components used and licences

- Actual Budget `HomeHero` and `homepage.module.css` (ported from React/CSS Module to static HTML/CSS): hero, button, shot frame, hero list, intro, included list, audience list. Licence: MIT, Copyright (c) James Long. Pinned commit `4a53775f8c89a9fc1e77ea94d1a5467213394d4e`. Credit is in the `<style>` header comment.
- No other libraries, fonts, scripts or images are included. Font is the system stack (Inter if installed).

## Kesai check on the original page

Ran in Playwright at 1440×900 (light and dark), 820×1180 and 390×844, then `check_design` in page-review mode. Verdict was **fix**: 12 fails, 0 warnings, 6 pass.

- No eyebrow labels: 11 eyebrows above headings.
- Buttons name an action: 5-word labels, plus the generic signup pair.
- No dot separators: 7 `·` separators, plus a status dot.
- One frame per section: 7 frames nested inside frames.
- No row of identical cards: two rows of three identical icon cards.
- No purple/blue gradient: purple-to-pink gradient text and backgrounds.
- No glow: 41 glowing boxes, plus glowing text and blobs.
- Type has roles: 16 distinct font sizes.
- Accent count: 6 accent hues.
- Text contrast: one emoji glyph under 4.5:1.
- Numbers line up: 0 of 10 numeric cells tabular.
- Nothing is cut off: one FAQ summary clipped by its container.
- Audit (not in `check_design`): phone width overflowed horizontally by 54px.

## Changes

- Replaced the purple/pink gradient palette with warm paper (`#F7F6F2`), ink, and one rose accent (`#B3365F`) on the primary button and the budget meter.
- Replaced the glowing, blob-filled, animated background with a flat page and hairline rules.
- Dropped every emoji from headings, buttons, plan names, FAQ and footer.
- Dropped the floating emoji, sparkles, spotlight, confetti, and the wiggle and shimmer loops.
- Dropped the announcement banner ("30 days of Date Night free") and the timed promo popup.
- Dropped the chat widget, which sent nothing and showed a canned reply.
- Dropped the logo strip: the logos were placeholders for customers.
- Dropped the marquee.
- Dropped the stats row: "12,000+ couples", "$48M+ saved", "4.9★" and the rest were made-up numbers.
- Dropped the six testimonials: made-up names and quotes.
- Dropped the "Join thousands of couples" line, as a made-up customer claim.
- Dropped the "Most popular" ribbon on the middle plan.
- Dropped the feature tags such as "Real-time sync ⚡".
- Replaced the hero with a left-aligned headline, lead and two actions, following the Actual layout. The headline and lead are kept from the original copy.
- Replaced the hero illustration with a coded budget table using the page's own sample figures, labelled "Sample data".
- Replaced the 3×2 card grid of features with a three-column hairline list, keeping the six feature descriptions.
- Replaced the "couples" split with a rent split table. Its figures are the page's own: $4,200 and $3,800 income, $4,000 rent, $2,100 and $1,900 shares.
- Replaced the 3-step cards with a numbered three-column list, keeping the step copy.
- Replaced the pricing cards with three hairline columns. Plans, prices and features are unchanged.
- Converted the FAQ to native `<details>`, keeping the questions and answers. Removed "Pinky promise".
- Moved the closing call to action into a dark band with the email field, keeping the note "Free forever plan available. No credit card required."
- Simplified the footer to the product links, a log-in link and a copyright line. Removed the placeholder About, Careers, Blog, Press, Help, Privacy, Terms and Contact links, and the fake social icons.
- Added a phone layout: the nav links hide under 760px, the budget table drops its "Paid by" column, and every section stacks to one column.
- Removed the dark theme. The page is light only, which means the product claim "Dark mode" in the couples list now describes the app, not this page.
- The email form submits to `#` and is not wired to any backend. The original fake "welcome kit" success message is gone.
- Hero list lines ("Shared goals…", "Fair bill splits…", "Money check-ins…") are new wording built from existing copy. No new claims.

## Result

- Re-ran Kesai's `check_design` on the rebuilt page with measurements from a local run: verdict **pass**, 0 fails, 0 warnings, 19 pass.
- Phone (390px) and desktop (1440px) renders show no horizontal overflow. Contrast, tabular numbers and touch targets pass in the audit.
- Playwright renders of phone and desktop look right; the nav wordmark, links and button fit on one line at 390px.
- Not checked: a real browser's dark-mode behaviour (none is implemented), reduced-motion (the page has no motion), and a real screenshot of the Actual Budget product, which I did not use.
