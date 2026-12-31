# Changes

## What Kesai's check flagged on the original

First run, at desktop, tablet and phone sizes: 18 failures, 16 warnings.

Failures
- Buttons: labels up to 6 words long ("Deploy queue an api rollout").
- Placeholder content: a tenant called "acme".
- Dots: 37 "·" separators and 24 status dots.
- Decoration: 9 emoji and a sparkle in interface labels.
- Frames: 9 boxes nested inside other boxes on phone.
- Badges: 34 badges in 4 colours.
- Gradients: purple and blue gradients across the page.
- Gradient text: 21 pieces.
- Glow: 123 glowing boxes and 26 glowing pieces of text.
- Motion: 4 decorative animation loops.
- Small text: 635 characters under 12px.
- Colour: 9 accent colours.
- Contrast: one icon at 1:1.
- Tap targets: 7 controls under 44px on phone.
- Numbers: none of the 12 numeric table cells used aligned digits.
- Overflow: the notification count spilled out of its button.
- Label gaps: up to 506px between a label and its value on tablet.
- Repetition: 9 pieces of text shown more than once.

Warnings
- Headings: 15 of 16 section headings barely larger than body text; 4 had explainer lines; one had stacked subtitles.
- Cards: 87.5% of the page in cards, with a row of 5 identical ones.
- Surfaces: 21 glass panels, 53 different shadows, 8 corner radii.
- Scale: 20 spacing steps, 7 small text sizes, 30% monospace text.
- Details: cut-off log messages, faint icons, a near-miss left edge, a cramped button, one hype word.

## What I changed

- Status: one band at the top says what is wrong; its colour is the state of the fleet.
- Hosts: moved from near the bottom to the top, worst first, with errors per host added.
- Host filter: choosing a host narrows the charts and errors to it.
- Charts: errors, traffic, CPU and memory share one time axis, with deploys marked across them.
- Reading values: hover, touch or arrow keys show every chart at the same moment.
- Errors: grouped by message with a count; open one for its latest times and hosts.
- Deploys: a plain list where only failed and running ones stand out.
- Uptime and response time: moved from Goals into the status band, next to their targets.
- Time range: now applies to charts, host errors and the error list; 10 min now starts with 10 minutes of data.
- Kept: pause, export and simulate spike (now in the footer).
- Phone: hosts become two-line rows, errors come before deploys, all buttons are 44px.
- Theme: follows the device's light or dark setting.
- Sample data: still made in the browser; "acme" is now a tenant number, deploys start a little less often, and host status no longer flickers at its limit.

## What I cut

- Weather, calendar, leaderboard and greeting: nothing to do with servers.
- AI insights and AI assistant: fixed rules repeating numbers already on the page.
- Deploy, restart, backup and runbook buttons: they only showed a message.
- Activity feed and notifications: mostly random events, or deploys already listed.
- Load rings and stat cards: repeated the hosts table and charts.
- Deploy and hosts-online goals, and the clock.

## Check on the new page

- Passes with 0 failures and 0 warnings in light and dark: normal, spike, one host, empty and long names.
- Two exceptions I declared: green, amber and red count as status colours, and 99.9% is the original uptime goal.
