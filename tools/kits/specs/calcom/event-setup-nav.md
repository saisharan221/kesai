# Event setup nav: clean-room spec (Cal.com event type section links)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types → Intro
call, viewport 1440x900. This spec describes what the part does and how it looks. It contains no
source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-setup.event-setup-nav.<state>.<variant>.webp`. Where this spec
and a screenshot disagree on a colour or a gap, the screenshot wins.

---

## 1. Purpose

The section links of one event type's settings page: a column of links, each a title with a
one-line summary under it. Following a link shows that section on the right; the current link sits
on a grey fill with a chevron. The part (what the visual check crops) is the column, 256x428.

## 2. Anatomy and layout [M][S]

```
┌ 256 wide ──────────────────────────────┐
│█ 🔗 Basics                          ›  █│  current: grey fill, radius 8, chevron
│█    15 mins                             █│
│  🗓 Availability                          │  50px per link, 4px apart
│     Working hours                        │
│  ⏱ Limits                                │
│     How often you can be booked          │
│  ⚙ Advanced                              │
│     Calendar settings & more...          │
│  ⟲ Recurring                              │
│     Set up a repeating schedule          │
│  ▦ Apps                                   │
│     0 apps, 0 active                     │
│  ⚡ Workflows                              │
│     0 active                             │
│  ⚓ Webhooks                               │
│     0 active                             │
└──────────────────────────────────────────┘
```

- **Column**: 256px wide, 428px tall at rest (eight links of 50px with 4px between them), no
  background of its own: it sits on the page (#ffffff; dark #0f0f0f). [M]
- **Link**: a block link 256x50, padding 8px, radius 8px. Inside, a 16x16 line icon at the left,
  8px gap, then two lines: the title 14px/14px weight 500, and under it (about 4px down) the
  summary 12px/16px weight 400. Colours: title, summary and icon #070a0d on the current link,
  #3c3e44 on the others (dark #fafafa current, #d4d4d4 others). [M]
- **Current link**: fill #eeeff2 (dark #262626), and a 20x20 chevron pointing right at the far
  right, vertically centred, colour #3c3e44 (dark #d4d4d4). Only the current link shows a chevron. [M][S]
- **Hover** (not current): a lighter grey fill on the whole link, radius 8. Read the colour from
  `hover.light` / `hover.dark`. [S]
- **Focus** (keyboard): the screenshot `focus.light` shows the focused current link with a faint
  darker edge along its bottom and sides. Keep the fill and add a visible ring (2px, at least 3:1
  against the page): the original's edge is too faint to count as a focus indicator. [S]
- Colour changes animate over 150ms, cubic-bezier(0.4, 0, 0.2, 1). [M]
- **Icons** (simple line icons, 16px, stroke about 1.5): link (Basics), calendar (Availability),
  clock (Limits), sliders (Advanced), two looping arrows (Recurring), a 2x2 grid (Apps), a
  lightning bolt (Workflows), a webhook knot (Webhooks). [S]

## 3. Content model (neutral naming)

- `items`: `{ value, label, summary, icon }[]`; default the eight links above with their summaries.
- `value`, `onValueChange(value)`; uncontrolled default "setup" (Basics).
- `label`: the nav's accessible name (default "Event type settings").
- Each item renders as a real link (`href` "?tabName=<value>"); the kit calls `onValueChange` and
  prevents navigation when the demo handles it.

## 4. States (what the captures show)

| State    | Variants    | What                                                    |
| -------- | ----------- | ------------------------------------------------------- |
| default  | light, dark | Basics current: grey fill and chevron                   |
| hover    | light, dark | Pointer over Limits: a lighter grey fill                |
| focus    | light, dark | Tab from the page start onto Basics                     |
| selected | light, dark | Availability clicked: the fill and chevron move to it   |

## 5. Keyboard and accessibility

Cal.com's links are real links in a `<nav>`, in tab order, with `aria-current="page"` on the
current one, which is right. Its `<nav>` is named "Tabs", which says nothing about what it
navigates (and the page has a second nav with the same name). The kit:

- Wraps the links in `<nav aria-label="Event type settings">` (or the `label` prop).
- Puts `aria-current="page"` on the current link only.
- Gives every link an accessible name (its title and summary text is fine).
- Leaves every link in the tab order, top to bottom; Enter follows the link (selects it).
- Shows a visible focus ring on the focused link (2px, 3:1).
- No axe violations, light or dark.

## 6. Measured values

| Token            | Light     | Dark      |
| ---------------- | --------- | --------- |
| page behind      | #ffffff   | #0f0f0f   |
| current fill     | #eeeff2   | #262626   |
| current text     | #070a0d   | #fafafa   |
| other text       | #3c3e44   | #d4d4d4   |
| chevron          | #3c3e44   | #d4d4d4   |

Font: Inter (system sans fallback).

## 7. Test hooks (required)

| Hook                                | On                                      |
| ----------------------------------- | --------------------------------------- |
| `data-kesai-part="event-setup-nav"` | the `<nav>` (a standing part, no trigger) |
| `data-kesai-item`                   | each link                               |
| `data-kesai-target`                 | state targets (below)                   |

State targets (set by the demo through a prop): Limits gets `hover`; Basics gets `focus`;
Availability gets `selected` (the demo clicks it).

Checks (the suite's `nav` module): nav-named, current-page-exposed, links-named, links-tab-order,
link-focus-visible.

## 8. Demo

The left part of the event type page: the page white (dark #0f0f0f), the nav at 248px from the left
and 84px from the top at 1440x900, with a header row above it ("← Intro call", 20px weight 600) and,
to its right from about x=528, one card (1px #e5e7eb, radius 12) with a Title field, enough to frame
the crop. Keep it minimal: the visual check crops only the nav (pad 8).
