# Changes

Kesai's check on the original page, at desktop and phone size: 15 failures, 21 warnings.
On the new page: 0 failures, 0 warnings, with one exception (last section).

## What Kesai flagged as failures

- Main action: "Start budgeting free" was not picked up as a button in the first screen.
- Eyebrows: 11 small labels above headings.
- Button labels: "See how it works ▶" was too long.
- Dots: 7 "·" separators and a status dot.
- Nested frames: 7 boxes inside boxes.
- Purple gradient: indigo, violet, pink and orange.
- Gradient text: 13 uses.
- Glow: 41 glowing boxes and 23 glowing text elements.
- Decorative loops: 49 animations.
- Motion: text hidden until you scroll to it.
- Type scale: 16 font sizes and 5 weights.
- Small text: 183 characters under 13px.
- Accents: 5 accent colours.
- Contrast: 1 element too faint to read.
- Overflow: the phone page scrolled sideways by 381px.

## What Kesai flagged as warnings

- First screen: 100% gradient.
- Subtitles: 10 headings with two or more lines of subtext.
- Paragraph width: one ran past about 90 characters a line.
- Line length: one block over 75 characters.
- Invented proof: "loved by" and "join thousands".
- Emoji: 23 in labels, plus 3 sparkles.
- Cards: a third of the main area was in cards.
- Card row: 4 identical stat cards.
- Glass: 6 blurred surfaces.
- Corners: 7 different radii.
- Spacing: 30 different steps.
- Visuals: none in 9 sections.
- Edges: 3 text blocks touched the side of the phone screen.
- Tap targets: 5 under 44px on phone.
- Perceived contrast: 1 element too low.
- Borders: 4 were invisible.
- Section gaps: nearly equal, but not quite.
- Headline: one word left alone on its last line.
- Heading levels: one skipped.
- Close buttons: 2 were cramped.
- Shadows: 22 different ones.

## What I changed

### Removed
- Customer numbers, app rating, reviews, company logos and "Join thousands".
- "Most popular" and "Most couples start with…", which were also unsupported.
- "Under two minutes" and "bank-level"; the 256-bit encryption line stays.
- The pop-up offer; the January offer is now one line under the main button.
- The chat widget, which promised a team reply but sent messages nowhere.
- Social icons that had no links.
- All emoji, gradients, glows, confetti and looping animation.

### Added or rebuilt
- Headline: now says what the product is, "One budget for the two of you".
- Hero: a working bill splitter, by income, percentage or exact amount.
- Colour: raspberry is always Alex, teal is always Jordan, on white and gold.
- Features: the six cards became a sample month, a privacy view, a savings goal and a check-in.
- Sample data: new example amounts that add up, labelled as samples on the month and the goal.
- Pricing: same three plans, prices and features, in one panel.
- FAQ: same seven questions, with shorter answers.
- Type: two fonts, built into the file, in six sizes on desktop.
- Phone: single column, no sideways scroll down to 320px, tap targets of 44px or more.

## Exception to Kesai's check

- It counts 12 white texts on raspberry and teal as "grey on tint"; I kept them because none fail contrast.
