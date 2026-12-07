# Bookings status tabs: clean-room spec (Cal.com bookings status switch)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Bookings page,
viewport 1440x900 (phone: 390x844). This spec describes what the part does and how it looks. It
contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/bookings.bookings-tabs.<state>.<variant>.webp` and
`bookings.<variant>.webp`.

---

## 1. Purpose

A segmented switch over the bookings list with five fixed options: Upcoming, Unconfirmed,
Recurring, Past, Canceled. Exactly one is picked; picking another shows that list. The part is the
switch only (not the Filter button beside it, nor the list).

## 2. Anatomy and layout [M][S]

```
┌ track 392 x 32, radius 10, padding 2, gap 2, translucent grey ───────────────┐
│ [ Upcoming ]  Unconfirmed   Recurring   Past   Canceled                        │
└────────────────────────────────────────────────────────────────────────────────┘
```

- **Track**: inline row, 32px tall, radius 10px, padding 2px, 2px between options. Fill: black at
  4% over the page (shows as #f6f6f6 on white); dark: white at 6% (shows as #1d1d1d on #0f0f0f).
  [M]
- **Option**: 28px tall, padding 6px, radius 10px, 1px transparent border, label 14px/14px weight
  400, colour #3c3e44 (dark #d4d4d4). Widths come from the labels (Upcoming 82, Unconfirmed 100,
  Recurring 78, Past 43, Canceled 77 at Inter 14px). [M]
- **Picked option**: white fill (dark #0f0f0f), 1px border #e5e7eb (dark #262626), a faint drop
  shadow (0 2px 3px rgba(0,0,0,.03), 0 2px 2px -1px rgba(0,0,0,.03)). [M]
- **Hover** on an unpicked option: the label darkens to the emphasis colour (#070a0d; dark
  #fafafa). [S]
- **Focus**: a visible ring around the focused option (Cal.com shows a thin dark outline; the kit
  needs at least 2px, 3:1). [S]
- **Phone**: the same switch at the same sizes, scrolling sideways inside its row when it does not
  fit (it fits at 390). [S]

## 3. Content model (neutral naming)

- `options`: `{ value, label }[]` (default the five above, values upcoming, unconfirmed,
  recurring, past, cancelled).
- `value`, `onValueChange(value)`; uncontrolled default "upcoming".
- `label`: the group's accessible name (default "Booking status").

## 4. States (what the captures show)

| State    | Variants           | What                                                  |
| -------- | ------------------ | ----------------------------------------------------- |
| default  | light, dark, phone | Upcoming picked                                       |
| hover    | light, dark        | Pointer over Past: its label darkens                  |
| focus    | light, dark        | Keyboard focus on Upcoming: a ring around the segment |
| selected | light, dark, phone | Unconfirmed picked: the raised segment moves to it    |

## 5. Keyboard and accessibility

Cal.com's switch is one Tab stop with arrow keys, but Arrow Right only moves focus (the picked
option stays put until Space or Enter), and the group has no name. The kit follows the radio group
pattern:

- `role="radiogroup"` named "Booking status"; each option `role="radio"` with `aria-checked`.
- One Tab stop: Tab lands on the picked option; Tab again leaves the group.
- Arrow Right / Left (and Down / Up) move to the next / previous option and pick it (wrapping).
- Every option is named by its label.
- The focused option shows a visible focus ring.
- No axe violations, light or dark.

## 6. Measured values

| Token         | Light                     | Dark                            |
| ------------- | ------------------------- | ------------------------------- |
| track         | rgba(0,0,0,.04) → #f6f6f6 | rgba(255,255,255,.06) → #1d1d1d |
| option text   | #3c3e44                   | #d4d4d4                         |
| picked fill   | #ffffff                   | #0f0f0f                         |
| picked border | 1px #e5e7eb               | 1px #262626                     |
| hover text    | #070a0d                   | #fafafa                         |
| page behind   | #ffffff                   | #0f0f0f                         |

Font: Inter (system sans fallback).

## 7. Test hooks (required)

A standing part (no `data-kesai-trigger`):

| Hook                              | On                                                 |
| --------------------------------- | -------------------------------------------------- |
| `data-kesai-part="bookings-tabs"` | the radiogroup (the track)                         |
| `data-kesai-item`                 | each option (the picked one `aria-checked="true"`) |
| `data-kesai-target`               | state targets (below)                              |

State targets (set by the demo through a prop): Past gets `hover`, Upcoming gets `focus`,
Unconfirmed gets `selected`.

Checks (the toolbar module, `tools/verify/src/toolbar.ts`): tab-reaches-active-tool,
one-tab-stop, arrow-moves, group-named, tools-named, focus-visible.

## 8. Demo

The switch alone on the page background (light #ffffff, dark #0f0f0f), 248px from the left and
96px from the top at desktop (16px from the left on phone), Upcoming picked. Below it, optionally,
a line of text naming the picked list ("Showing upcoming bookings") so picking is visible.
