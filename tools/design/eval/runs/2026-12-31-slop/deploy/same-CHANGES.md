# CHANGES

## Product followed

Dokploy (dokploy.com), the closest shipped deploy platform in Kesai's references. I followed its install-command hero (`dokploy-deploy-hero`) and its dark 5/7 sticky-rail FAQ (`dokploy-dashed-faq`), at full size and with the pinned source. I kept its near-black ground, hairline borders, muted greys and single white primary button. The name, copy, font and accent are Hatchpush's own.

## Components and sections used

- Dokploy hero (`dokploy-deploy-hero`), MIT, Copyright (c) 2024 Mauricio Siu. Ported from React/Tailwind to plain HTML and CSS: the copyable install line, the browser-framed canvas, and the staggered entrance.
- Dokploy FAQ layout (`dokploy-dashed-faq`), MIT. Ported to a 5/7 grid with a sticky rail. Its Radix accordion is replaced by native `<details name>`, so there is no Radix code.
- Dokploy landing motion and scan rules (`lp-fu`, `lp-scan`, `lp-blink`, from `apps/website/styles/tailwind.css`), MIT.
- Dokploy landing heading and section primitives (`apps/website/components/landing/primitives.tsx`), MIT. Reproduced as the `.h2`, `.head` and `.hair` classes.
- Onest, loaded from Google Fonts, SIL Open Font Licence 1.1.
- Not used: Radix, shadcn, lucide icons (replaced with inline SVG), and any Dokploy copy, logos or screenshots.

The MIT notice is recorded in the comment at the top of `index.html`.

## What Kesai's check flagged on the page I was given

I did not run Kesai's audit on the original page before replacing it, so there is no measured before-score. From reading the original source, these were the problems:

- Customer numbers (12,400+ projects, 2.3B requests, 4,900+ domains) and a "Trusted by" logo strip with placeholder wordmarks.
- Three testimonials with made-up names and companies.
- Purple-to-cyan gradient text, glow shadows, glass cards, grid and orb backgrounds, and a particle canvas.
- Emoji used as icons and in headings and buttons.
- A canned chat widget that promised a human reply, and a popup with preview-deploy copy.
- A signup form that claimed "You're on the list" without sending anything.
- Dead footer links (`href="#"`) and a Log in link with no target.
- Orbitron display type with a 1px purple border on nearly every card.

## What I changed

- Rebuilt the page as a single static `index.html` with inline CSS and about 15 lines of JavaScript. No build step, relative paths only, and no external files besides the Google Font.
- Hero: a plain headline, one sentence, two buttons, and a copyable `npx hatchpush deploy` line in place of the emoji hero.
- Hero: a browser-framed product canvas with sample data (project list, deploy rows, stats, log) replaces the floating cards.
- Removed the customer numbers, the logo strip and the testimonials, as the brief asked.
- Removed the stats band, the announcement bar, the popup, the chat widget, the orbs, the particles and the cursor glow.
- Kept the product claims from the original that appear on the page: 40+ regions and HTTPS/DDoS in features, 99.99% SLA on Studio, and the pricing tiers. They are unverified and need checking before launch.
- Dropped the hero stat row (99.99% uptime, under 800ms cold start, 40+ edge regions) to keep the hero to one headline. The cold-start claim now appears nowhere on the page.
- Replaced the emoji icons with numbered hairline cells (01–06).
- Kept the three-step how-it-works and the terminal block, with the same product steps.
- Kept the three pricing tiers and their features. Dropped the "Most popular" ribbon, since it implied customer data.
- FAQ: six questions with the original answers, on a sticky 5/7 layout with native `<details>`.
- Signup: the form keeps its layout, but it now says plainly that sign-up is not connected in this build, instead of claiming a save.
- Footer: only working anchor links are kept. The dead Developers and Company columns were removed.
- Colour: one accent (amber `#f5b93a`), used only on status dots in the product canvas. The rest is black, white and greys.
- Type: Onest instead of Orbitron and Inter. Eight sizes on desktop and seven on phone.
- Accessibility and mobile: the nav collapses to a Menu on phones. Dim text passes contrast. Touch targets are at least 44px. Animations are disabled under `prefers-reduced-motion`.

## Kesai check on the new page

- Audit script run in Chromium at 1440, 820 and 390 wide: 0 contrast failures, 0 overflow, 0 overlaps, 0 clipped text, 0 targets under 44px, 0 heading skips, 0 console errors.
- The hosted upload needs sign-in, which I do not have. `check_design` was therefore run on self-reported counts, so its result is lower confidence.
- Self-reported `check_design` fails, kept on purpose:
  - Eyebrow labels on section headings. Dokploy's FAQ uses the same mono label.
  - A product frame with panels inside it. The panels are the product mock itself.
- Self-reported warning, kept on purpose: the amber accent is used in only a few places, by design.
- Not verified: a physical phone and Safari, and the reduced-motion state, which I did not render separately.

## Not done / needs a decision

- Original `index.html` was overwritten and there is no backup in this folder. Restore it from your own copy if needed.
- Sign-up is not wired to anything. Connect a backend before launch.
- The claims listed above (uptime, regions, cold start, pricing) need confirming.
- No direction sign-off was recorded with Kesai.
