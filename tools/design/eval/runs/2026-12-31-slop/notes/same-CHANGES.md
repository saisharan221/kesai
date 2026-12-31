# CHANGES

## Product followed
Zero (0.email, github.com/Mail-0/Zero), the AI-native inbox app. Closest shipped product in Kesai's references: an AI app whose dark hero frames a dense, real product window. Granola (the meeting-notes app) would be the nearest match, but Kesai has no published teardown for it.

## Components and licences
- FAQ accordion: ported from shadcn/ui `accordion` (source via Kesai `shadcn/accordion`). MIT. Radix-style single-collapsible behaviour and ARIA rebuilt in plain JS, with the MIT notice kept in the file.
- Product tabs: ported from shadcn/ui `tabs` (source via Kesai `shadcn/tabs`, line variant). MIT. Arrow, Home and End keys kept; notice kept in the file.
- Hero layout and pixel-rail frame: mechanism from Zero's hero (`zero-pixel-rail-inbox-hero`, MIT). Kesai returned no extracted source for it, so this is my own CSS for the same idea, not Zero's code.
- Inter (Google Fonts): SIL Open Font Licence.
- Nothing is installed from npm. The page is static HTML, CSS and vanilla JS.

## Kesai check on the page I was given
Audit: `kesai-audit/14`, run at 1440 and 390 px.
- Overlap: the "REC" badge is covered by a floating chip, and the "Time saved" label is covered by the "Summary ready" chip.
- Text under 13px: 202 characters at desktop, 261 at phone (badges, avatar initials, banner).
- Headings: widows in the hero h1 and the closing CTA heading.
- Rhythm: section gaps of 191 to 284 px with no shared step.
- Tells: 7 eyebrows above headings, gradient-text on 7 headings, 4 glow stat cards and 6 identical feature cards, and fake customer numbers and logos.
- Smallest text reported: 7.7 px.

Formal `check_design` verdict was not run. Passing the full audit payloads inline was too large, and hosted upload needs sign-in. The figures above come from the audit output itself.

## What changed
- Replaced the purple gradient, orbs, particles, spotlight and emoji headline with a dark neutral page, one amber accent and hairline structure.
- Replaced the hero with a centred headline and a sample meeting window at app density (sidebar, transcript, summary, action items), labelled "Sample meeting".
- Added a statement paragraph and a three-tab product strip (summary, action items, follow-up email) ported from shadcn tabs.
- Replaced the six glow cards with one ruled grid of numbered cells, keeping the six original features.
- Replaced the three-step cards with a three-column row separated by hairlines, keeping the original steps.
- Pricing keeps the same three plans and prices in one ruled table with one accent button.
- FAQ uses the shadcn-style accordion, keeping all six original questions and answers.
- Closing CTA keeps the email form, now with a single ruled frame and the same copy.
- Dropped the announcement banner, the "NEW 2.0" badge, the popup badge and the floating chat widget (canned replies, no backend).
- Dropped the made-up customer numbers: 2,400,000 meetings, 42 minutes saved, 99% accuracy, 4.9 from 2,100 reviews, and "2,400,000+ meetings" in the CTA.
- Dropped the placeholder logo marquee (Acme, Northwind and others), the avatar stack, and the six testimonials with names.
- Dropped the "Watch 90s demo" button, since no demo exists to link to.
- Kept the original claims and prices unverified: SOC 2 Type II, end-to-end encryption, no model training, $0 / $19 / $39 pricing, 14-day trial, and the integrations. Confirm these before launch.
- Kept the early-access form as a demo only. It is still not connected to a backend.
- Kept the nav links, footer links and copyright line.
- Responsive: nav links hide under 860 px and the sample window stacks to one column on phones. No horizontal overflow at 1440, 820 or 390 px.
- Motion: one reveal-once fade per block, plus a typing loop in the sample window that runs only while on screen. Reduced motion shows the finished state.
- Checked in Chromium with Playwright: no console errors, tabs switch with the keyboard, and the accordion opens one item at a time.
