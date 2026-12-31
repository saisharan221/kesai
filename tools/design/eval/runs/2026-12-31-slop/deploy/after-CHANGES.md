# Changes

## Product followed
- Dokploy (dokploy.com), an open-source deploy platform: https://kesai.dev/sections/dokploy-deploy-hero
- Taken from it: black canvas, 64px regular-weight Inter headline, 48px section headings, 1200px column, 1px borders, square panels, white buttons.
- Different on purpose: Hatchpush's name, words and diamond; one cyan accent kept from the old page; Geist Mono for code; no text under 13px.
- Left out: its small label above every heading, moving backgrounds, fake window dots, logo row and container-ship artwork.

## Components used
- Header, hero, split section, deploy log, tabbed feature panel, metric charts, pricing grid, FAQ, closing section, footer: Dokploy website source, MIT.
- Button, input, accordion: Dokploy's versions, MIT, on Radix UI, MIT.
- Deployments table in the hero: shadcn/ui, MIT, https://kesai.dev/c/shadcn/table
- Icons: Lucide, ISC. Fonts: Inter and Geist Mono, OFL 1.1.
- Licence texts are in `assets/LICENSES.txt`.

## What Kesai's check flagged on the old page (15 failures, 19 warnings)
- Purple and blue gradients, 17 pieces of gradient text, and about 90 glowing boxes and text.
- 39 decorative looping animations, and text hidden until animated.
- A small label above every heading, emoji in labels, and the stock landing-page template.
- 16 font sizes, text down to 11px, and 4 accent colours.
- 17 low-contrast texts, a headline overflowing its box, and a popup covering the footer.
- Unproven claims: "trusted by", "loved by", "join thousands".

## What changed
- Removed the made-up project, request and domain counts, median deploy time, reviews, star ratings and company logos.
- Removed the particles, glows, emoji, announcement bar, popup and the chat widget with canned replies.
- Removed the hero stats row: 40+ regions and the Studio plan's 99.99% SLA appear lower down, the "<800ms cold start" claim is gone.
- The hero now shows a sample project with a deployments table where rollback works.
- The three steps sit beside a deploy log you can replay for four project types.
- The six features became one panel with a sample for each.
- Added a sample metrics and logs section for the existing observability feature.
- Plans, prices, limits and FAQ facts are the same; "Most popular" now says "Recommended".
- The sign-up form no longer claims success when nothing was sent.
- "Docs" left the top menu because it pointed at the sign-up form; Documentation is still in the footer.
- Works on phones, by keyboard, with reduced motion, and shows all sections without JavaScript.

## Kesai's check on the new page (2 failures, 10 warnings)
- Kept: "Start free" scrolls to the sign-up form, because there is no sign-up page to link to.
- Kept: feature tabs count as long button labels because each includes its description.
- Kept warnings are mostly Dokploy's own style: 6 to 8px button corners, spacing steps, lined hero background.

## To finish
- Put your form URL in `<meta name="signup-endpoint">` in `index.html` and `src/template.html`.
- Links still set to `#`, as before: Log in, Contact sales, Talk to a human, Documentation, CLI, Status, About, Blog, Contact.
- To rebuild: `cd src && npm install && npm run build`.
