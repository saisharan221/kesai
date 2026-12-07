# Date override: clean-room spec (Cal.com "Add an override" dialog)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Availability →
"Working hours" → "Add an override", viewport 1440x900 (phone: 390x844). This spec describes what
the part does and how it looks. It contains no source code. The builder implements it from scratch
under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/availability.date-override.<state>.<variant>.webp`.

---

## 1. Purpose

A modal dialog for picking one or more days on a month calendar and giving them different hours
from the weekly schedule, or marking them unavailable. The left half is the calendar; the right
half appears once at least one day is picked and asks "Which hours are you free?". The part is the
dialog itself, opened from an "Add an override" button on the page.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ dialog 768 x 469, radius 16, white, large soft shadow ─────────────────────────────────┐
│ ┌ left pane 384, padding 32 ─────────┐│┌ right pane 384, padding 32 ──────────────────┐ │
│ │ Select the dates to override       │││ Which hours are you free?                     │ │
│ │ December 2026            ‹   ›     │││ [ 09:00 ] - [ 17:00 ]  +                      │ │
│ │ MON TUE WED THU FRI SAT SUN        │││ (○  ) Mark unavailable (All day)              │ │
│ │       1   2   3   4   5   6        │││                                               │ │
│ │ [7] [8] [9] [10][11][12][13]       │││                                               │ │
│ │ …                                  │││                         Close  [Save override]│ │
│ └────────────────────────────────────┘│└───────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Overlay**: the page behind is dimmed with #262626 at 70% opacity (dark theme: 80%). [M]
- **Dialog**: 768px wide at desktop, two equal panes split by a 1px vertical rule (#e5e7eb;
  dark #262626). Radius 16px, white (dark #0f0f0f), a large soft drop shadow, centred. [M]
- **Title**: "Select the dates to override", display face (a geometric grotesque, Cal Sans-like;
  fall back to a bold system sans), 20px/28px, colour #070a0d (dark #fafafa). [M]
- **Month header**: 24px under the title. "December" in 16px weight 600 body colour, then the year
  "2026" in a lighter grey weight 400 (#3c3e44 at regular weight; dark #d4d4d4). Previous / next
  month chevrons at the right, 16px icons in 32px square ghost buttons; previous is greyed out on
  the current month (disabled). [M][S]
- **Weekday row**: MON … SUN, upper-case 12px/16px weight 500, letter-spaced, centred over each
  column. Week starts Monday (a prop). [M][S]
- **Day tiles**: 7 columns, 42x42 tiles with a 2px gap ring (2px transparent border), radius 8px,
  14px/20px weight 500 numbers, centred. [M]
  - Open day (bookable/pickable, today onward): fill #e5e7eb, text #070a0d (dark: fill #404040,
    text #fafafa).
  - Closed day (past days of the month): no fill, weight 300 text, `disabled`.
  - Today: a 5x5 dot under the number (#292929; dark #fafafa).
  - Picked day: fill #292929, white text (dark: fill #fafafa, black text). Several days can be
    picked; clicking a picked day unpicks it.
  - Hover on an open day: a darker 2px border on the tile (#292929-ish; dark light grey). [S]
  - Days of the previous / next month are blank cells.
- **Right pane** (only once a day is picked; empty before) [S][R]:
  - "Which hours are you free?" 14px/20px, body colour.
  - 16px below: one time range like the weekly editor's: two 100x36 bordered fields (1px #d1d5db,
    radius 10px, "09:00" / "17:00" in 14px) joined by a dash, then a plus icon button (add a
    range). Default 09:00–17:00.
  - 24px below: a switch (44x24, off track #e5e7eb, dark #404040; on #292929, dark #e1e1e1)
    labelled "Mark unavailable (All day)" 14px weight 500. Turning it on hides the time range.
  - Footer at the bottom right of the pane: "Close" ghost button (14px weight 500, grey #6b7280,
    dark #a3a3a3, 60x32, radius 10px) and "Save override" primary button (114x32, fill #292929,
    white text, radius 10px; dark: fill #fafafa, black text). Save is disabled until a day is
    picked.
- Before any day is picked, the right pane is blank except the footer with only Close (the
  phone capture shows this). [S]

## 3. Content model (neutral naming)

- `open`, `onOpenChange(open)`: controlled dialog.
- `month`: the shown month (default: this month); `minDate`: days before it are closed (default
  today).
- `weekStart`: 0–6 (default Monday).
- `value`: `{ dates: "yyyy-mm-dd"[], ranges: {start,end}[], unavailable: boolean }`.
- `onSave(value)`: Save override.
- `timeFormat`: "12h" | "24h" (default 24h).
- `labels`: title, "Which hours are you free?", "Mark unavailable (All day)", "Close",
  "Save override", previous/next month.

## 4. States (what the captures show)

| State    | Variants           | What                                                                    |
| -------- | ------------------ | ----------------------------------------------------------------------- |
| default  | light, dark, phone | Just opened: December 2026, today (7th) dotted, right pane empty        |
| hover    | light, dark        | Pointer over the third open day: a dark border on its tile              |
| focus    | light, dark        | Keyboard focus on the first open day: a visible ring                    |
| selected | light, dark, phone | The fourth open day (10th) picked: dark tile, right pane shows hours    |

## 5. Keyboard and accessibility

Cal.com gets focus handling right (focus moves in, stays in, returns to "Add an override" on
Escape) but leaves the dialog unnamed (axe `aria-dialog-name`) and makes every day its own Tab stop
with no arrow keys. The kit fixes both:

- `role="dialog"`, `aria-modal="true"`, named by its title ("Select the dates to override") via
  `aria-labelledby`.
- Opening moves focus into the dialog (the picked or first open day, or the dialog's first
  control); Tab / Shift+Tab stay inside; Escape closes and returns focus to the trigger.
- The calendar is a grid with one Tab stop (roving tabindex): Arrow Right/Left move a day, Arrow
  Down/Up a week, Home/End the week's start/end, Page Up/Down a month (closed days are skipped or
  focusable-but-disabled; the focus must never land outside the days). Enter or Space picks.
- Each day is named with its full date ("Thursday, 10 December 2026"); a picked day carries
  `aria-pressed="true"` (or `aria-selected="true"` on its gridcell).
- Month buttons are named "Previous month" / "Next month".
- The time fields are named "Start time" / "End time"; the switch is a `role="switch"` labelled by
  its text.
- Every control shows a visible focus ring (2px, 3:1 against its background).
- No axe violations in any state, light or dark.

## 6. Measured values

### Light [M]

| Token               | Value                                       |
| ------------------- | ------------------------------------------- |
| dialog              | #ffffff, radius 16px, big soft shadow       |
| overlay             | #262626 at 70%                              |
| pane rule           | 1px #e5e7eb                                 |
| title               | #070a0d, 20px/28px display face             |
| month / year        | #3c3e44 16px (month bolder)                 |
| open day            | fill #e5e7eb, text #070a0d, 14px w500       |
| picked day          | fill #292929, text #ffffff                  |
| closed day          | no fill, text #000 w300                     |
| today dot           | 5px circle #292929                          |
| switch off / on     | #e5e7eb / #292929                           |
| Close               | #6b7280 text, transparent                   |
| Save override       | fill #292929, text #ffffff, radius 10px     |

### Dark [M]

| Token               | Value                                       |
| ------------------- | ------------------------------------------- |
| dialog              | #0f0f0f                                     |
| overlay             | #262626 at 80%                              |
| pane rule           | 1px #262626                                 |
| title               | #fafafa                                     |
| month / year        | #d4d4d4                                     |
| open day            | fill #404040, text #fafafa                  |
| picked day          | fill #fafafa, text #000000                  |
| closed day          | text #ffffff w300                           |
| today dot           | #fafafa                                     |
| switch off          | #404040                                     |
| Close               | #a3a3a3                                     |
| Save override       | fill #fafafa, text #000000                  |

Font: Inter (system sans fallback); the title uses a display face (system bold fallback is fine).

### Phone (390 wide) [S]

The dialog spans the width less 10px each side, radius 16, anchored mid-screen. Panes stack: the
calendar (tiles grow to about 42x42 at 1x with 4px gaps, filling the width), then the hours pane
under it when a day is picked; the footer at the bottom right. A 1px rule sits under the month
header and under the weekday row.

## 7. Test hooks (required)

| Hook                        | On                                                              |
| --------------------------- | --------------------------------------------------------------- |
| `data-kesai-trigger`        | the "Add an override" button in the demo page                   |
| `data-kesai-part="date-override"` | the dialog element (role=dialog)                          |
| `data-kesai-day="yyyy-mm-dd"` | every day button of the shown month (closed: `disabled` or `aria-disabled="true"`) |
| `data-kesai-month`          | the month label                                                 |
| `data-kesai-next-month`     | the next-month button                                           |
| `data-kesai-target`         | state targets for the visual check (below)                      |

State targets (set by the demo through a prop): the third open day gets `hover`, the first open
day `focus`, the fourth open day `selected`.

The checks: open-moves-focus, dialog-named, focus-trapped, escape-closes, escape-restores-focus,
focus-visible (the suite's dialog checks) and day-arrows (the booker module's: Tab into the
calendar, Arrow Right = next day, Arrow Down = a week later, read from `data-kesai-day`).

## 8. Demo

A plain page in the page background (light #ffffff, dark #101010) with the "Add an override"
button (ghost button with a plus icon, 1px border, radius 10px). Today is pinned to 2026-12-07
(a Monday); days before it are closed. The dialog starts closed; the verify run opens it from the
trigger. For the visual states the demo opens it.

## 9. Open questions

- Hover border colour is read from the screenshot only; match it by eye.
