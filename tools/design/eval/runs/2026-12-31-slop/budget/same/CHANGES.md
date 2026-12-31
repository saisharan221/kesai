# CHANGES

## Flagged by Kesai's check on the original index.html

Measured by the Kesai audit at 1440px, plus check_design (self-reported).

- No eyebrow labels: 11 small uppercase labels above headings.
- Buttons name an action: "See how it works ▶" is 5 words, with a glyph.
- No dot separators: 7 "·" separators in the page.
- One frame per section: 4 cards nested inside the phone mockup's frame.
- No row of identical cards: 3 rows of 3 identical icon cards (features, testimonials, steps).
- No purple/blue gradient: purple gradients on buttons, headings, tiles and the hero.
- No glow: 38 glowing boxes and 23 glowing text runs.
- Type has roles: 16 distinct font sizes.
- Accent count: 6 accent colours (pink, violet, indigo, orange, teal, yellow).
- Text contrast: the chat icon (💬) is at 1.1:1 against its background.
- Numbers line up: 0 of 10 numeric cells use tabular figures.
- Nothing covers content: the "Bill split in 2 taps" badge covers "-$142" in the phone mockup.

Also measured by the audit, outside the check's fail list:

- 12px text in the phone mockup (below the 13px floor).
- 9 tap targets under 44px (FAQ summaries, close buttons).
- Footer heading skips from h2 to h4.
- Fake customer numbers, reviews and company logos (drop requested).

## What changed

- Replaced the dark violet/pink theme with a warm light page and one berry accent (`#a3325a`).
- Removed all gradients, glows, blurred blobs, aurora, sparkles, confetti and floating emoji.
- Removed every emoji from the copy, headings, buttons and plan names.
- Removed the eyebrow label above each section heading.
- Replaced the hero's shimmer and emoji with one plain headline and a short lead.
- Kept the hero's product screen, built in code, with its figures labelled "Sample data for illustration."
- Replaced the phone mockup's overlapping floating badges with a single, unobstructed sample budget panel.
- Removed the customer stats strip ($48M+, 12k+, 4.9★, 0 arguments).
- Removed the logo strip, the "Loved by couples" row and the fictional company names.
- Removed the testimonials section and the avatar stack ("12,000+ couples").
- Removed the hero chips and the decorative marquee.
- Replaced the feature icon-card grid with six numbered rows separated by hairlines.
- Dropped the feature tags ("Stress-free", "Zero guilt", "AI-powered", etc.) and kept the feature descriptions.
- Replaced the "Built for two hearts" split with a plain sample bill split (rent $4,000, split by income).
- Kept the three-step "How it works" copy, now as numbered columns with no icons.
- Kept all three plans, their prices and bullets, and the 30-day trial wording.
- Removed the "Most popular" ribbon, since it is an unsupported popularity claim.
- Kept all seven FAQ questions and answers, minus the "Pinky promise" line.
- Final CTA: removed "Join thousands of couples" and the "welcome kit" promise; now "Start with the free plan. Invite your partner when you're ready."
- Removed the New Year banner ("30 days of Date Night free for every couple who starts in January") because it is a dated offer I can't verify.
- Removed the popup offer, which repeated that same offer.
- Removed the chat widget, whose reply ("someone from the team will follow up") was a placeholder.
- Removed the scroll progress bar and the cursor spotlight.
- Footer: removed the emoji social tiles and the "Made with 💜" line; kept the link columns.
- Footer heading changed from h4 to h3 so the outline has no skipped level.
- Raised tap targets to at least 44px on buttons, FAQ summaries and the header action.
- Set all text to 13px or larger; rendered font sizes went from 16 to 8.
- Added focus-visible outlines, an accessible label on the email field, and reduced-motion support.
- Email signup now validates and shows a neutral status message. Nothing is sent: there is no backend wired up yet.
- Responsive layout checked at 1440, 820 and 390px. No horizontal scroll at any width.

## Kesai check on the redesign

- check_design (self-reported, not uploaded): 0 fails, 0 warnings, 18 passes.
- One exception: the three pricing plans are a true side-by-side comparison, so they stay as identical cards.
- The verdict reads "incomplete" because no find_references results were passed.
- No user sign-off on the visual direction was recorded, which Kesai asks for on bold redesigns.
