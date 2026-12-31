# Changes

## Product followed

- **Actual Budget** (actualbudget.org), a shipped budgeting app and the closest match in Kesai's library.
- Kesai sections: [actual-budget-app-hero](https://kesai.dev/sections/actual-budget-app-hero) and [actual-reports-dashboard](https://kesai.dev/sections/actual-reports-dashboard).
- Taken from it: the 72rem left-aligned layout, Inter at 60/36/20/19/17px, section spacing, 4px corners, 1px borders, framed app windows, ruled plan box and dark closing band.
- Not taken: its name, logo, words, screenshots or purple. Pennyduet uses one blue.

## Components used

| Component | Used for | Licence |
| --- | --- | --- |
| Actual Budget homepage sections and stylesheet (commit 4a53775f) | Hero, features, feature list, steps, pricing, sign-up | MIT |
| [shadcn/ui Accordion](https://kesai.dev/c/shadcn/accordion) | FAQ | MIT |
| [shadcn/ui Table](https://kesai.dev/c/shadcn/table) | Budget, transactions and goals tables | MIT |
| [shadcn/ui Chart](https://kesai.dev/c/shadcn/chart), on Recharts | Savings chart | MIT |
| [shadcnuikit Progress](https://kesai.dev/c/shadcnuikit/progress1) | Goal progress bars | MIT |
| Radix UI Dialog (not from Kesai, which had no drawer source) | Phone menu | MIT |
| Lucide icons | Icons | ISC |
| Inter | Typeface | OFL 1.1 |

- The navbar, footer and three app screens had no source on Kesai, so they are new code matched to Actual's.
- Full licence texts are in `assets/LICENSES.txt`.

## What Kesai's check flagged on the old page

14 fails and 20 warnings on desktop, and the same count on phone. The fails:

- Labels above headings: 11.
- A five-word button label.
- Dot separators: 7.
- Cards inside cards: 7.
- Purple and pink gradients.
- Gradient text: 13 places.
- Glows: 43 boxes and 23 pieces of text.
- Endless decorative animations: 49.
- Text sizes: 16.
- Text under 13px.
- Accent colours: 5.
- Text with too little contrast.
- Content overflowing: the phone page scrolled sideways by 375px.
- Elements covering each other.

Warnings included 23 emoji in labels, invented proof ("loved by", "join thousands"), 25 different shadows and 7 corner sizes.

## What changed

- Removed the made-up customer numbers, app rating, reviews and company logos.
- Removed the emoji, gradients, glows, floating icons, scrolling strips, confetti and cursor effects.
- Removed the banner, pop-up offer, scroll bar and chat bubble, which only sent a canned reply.
- Removed the social icons, which linked nowhere.
- Replaced the phone mock-up with three app screens: budget, transactions and goals, using sample data that adds up.
- Rewrote the headline and copy in plain words, keeping every feature, plan, price and FAQ topic.
- Put the three plans in one ruled box instead of three cards.
- Kept the 30-day Date Night trial on its plan; dropped the "New Year" wording.
- Rebuilt the phone layout, with a menu and no sideways scrolling.

## Kesai's check on the new page

3 fails and 6 warnings across desktop, tablet and phone. The fails are kept on purpose:

- Long button label: it is reading an FAQ question as a button.
- Frames inside frames: panels inside the app windows, as in Actual.
- Wide gap after headings: Actual's heading-left, text-right layout.
