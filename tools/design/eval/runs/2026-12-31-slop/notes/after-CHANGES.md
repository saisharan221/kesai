# Changes

## Product followed
- Outline (getoutline.com), a team notes and knowledge app. Kesai has no meeting recorder, so this was the closest.
- Kesai sections: `outline-app-window-hero` and `outline-feature-card-grid`; pricing and questions follow Outline's own pricing page.
- Matched: 1140px column, 64/48/24px type, 600-weight headings, pale grey washes, 1px borders, 6 to 8px corners, one accent.
- Different: Notemoth's name, words, logo and green accent. No Outline logo, copy, screenshots or blue.

## Components used
- Outline website source (BSD-3-Clause): header menu, button, button pair, screenshot frame, stats strip, card, plan table, footer, page styles.
- shadcn/ui (MIT): sidebar, checkbox, command, badge, avatar, switch, button, input, for the product window and close-ups.
- Under shadcn/ui: Radix UI (MIT), cmdk (MIT), Lucide icons (ISC).
- outline-icons (BSD-3-Clause), Pure.css grid (BSD-3-Clause), Tailwind CSS (MIT).
- Fonts: Hanken Grotesk, successor to Outline's HK Grotesk, and Inter (both SIL OFL 1.1).
- Full notices are in LICENSES.md.

## What Kesai's check flagged on the old page
Result: 16 fails, 14 warnings.
- Colour: purple gradients, gradient headline text, 48 glows, 5 accent colours.
- Decoration: 7 small labels above headings, 6 icon tiles, emoji and a sparkle, a background pattern, 38 looping animations.
- Trust: placeholder or invented proof.
- Type: 15 text sizes, some under 13px, low footer contrast.
- Layout: text covered by floating chips, sideways scroll on tablet and phone, 39 blocks hidden until scroll.
- Controls: no visible focus on the email field, a close button too small to tap.
- Main warnings: no solid main button on the first screen, 14 glass panels, 7 corner sizes, 35 spacing steps.

## What changed
- Dropped the customer numbers, reviews, star rating, company logos, and the time-saved, accuracy and speed figures.
- Dropped the banner, pop-up, scripted chat bubble, star field, floating icons and emoji.
- The hero now shows the app with a finished note, using the old page's sample meeting.
- The three steps sit in one strip under the hero.
- Four features have product close-ups; six smaller ones are cards.
- Pricing is one comparison table with the same plans and prices.
- Questions are all open, with shorter answers.
- "Watch 90s demo" is now "See how it works", because there was no video.
- The page is static, with a menu on phones and tablets and a visible focus ring.

## Check on the new page
- Pass on desktop, tablet and phone: 0 fails, 0 open warnings, 11 findings kept as exceptions.
- Exceptions I recorded: mostly spacing, shadows and type sizes kept from Outline, and small controls inside the app picture that can't be clicked.

## Before launch
- The email form still sends nothing, as before. Connect it in `src/site.js`.
- Log in, Company and Legal links still go nowhere, as before.
- "SOC 2 Type II" and "end-to-end encrypted" came from the old page. Confirm both are true.
- To edit: change `src/`, then run `npm install && npm run build`.
