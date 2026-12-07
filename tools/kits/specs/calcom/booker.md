# Booker: clean-room spec (Cal.com public booking page, month view)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, public page of a
15-minute event type, viewport 1440x900 (phone: 390x844). This spec describes what the part does
and how it looks. It contains no source code. The builder implements it from scratch under MIT.

How each value was obtained:

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app with the keyboard and pointer.

Screenshots of every captured state are in `tools/sites/content/calcom/` (the files named
`booker.booker.<state>.<variant>.webp` and `booker.<variant>.webp`). Look at them; they are the
target for the visual score.

---

## 1. Purpose and placement

A public page where a visitor picks a time with someone. One bordered box with three columns:

1. **Event details** (left, 280px): the host, the event's title, a short description, its length,
   where it happens and the visitor's timezone.
2. **Month calendar** (middle): the days of one month; days that have free times are filled tiles,
   days without are plain numbers.
3. **Time slots** (right, 240px): the picked day's free start times as a column of buttons, under
   the day's name and a 12h/24h toggle.

On load the first open day (today, when today has times) is already picked and its slots listed.
Picking another day lists that day's times. Picking a time ends this part's job: the kit fires an
event and calls a callback (the product then shows a booking form; the kit does not include it).

The box is centred on its page. [S]

## 2. Anatomy

```
┌ box 1040 x 490, 1px border, radius 8 ───────────────────────────────────────────────────┐
│ DETAILS 280 (pad 24)  │ CALENDAR (pad 12 top, 20 sides)          │ SLOTS 240 (12 top, 20)  │
│ (avatar 24)           │ December 2026                  [<]  [>]  │ Mon 07        [12h|24h] │
│ Mara Quillon          │ MON TUE WED THU FRI SAT SUN              │ [ • 09:00            ]  │
│ Intro call            │      1   2   3   4   5   6               │ [ • 09:15            ]  │
│ A short first …       │ [7•][8][9][10][11] 12  13                │ [ • 09:30            ]  │
│ ◷ 15m                 │ [14][15][16][17][18] 19 20               │  …  (scrolls)           │
│ ⌖ In Person (Org…)    │ [21][22][23][24][25] 26 27               │                         │
│ 🌐 Europe/London ▾     │ [28][29][30][31]                         │                         │
└───────────────────────┴──────────────────────────────────────────┴─────────────────────────┘
```

Columns are separated by 1px vertical rules in the box's border colour. [S]

### 2.1 Event details column (280 wide, 24px padding) [M]

Top to bottom, left aligned:

- A round 24px avatar (a neutral placeholder silhouette is fine).
- 8px below: the host's name, 14px/20px, weight 600, muted colour.
- 8px below: the title, 20px/28px, weight 600, body colour.
- 8px below: the description, 14px/20px, weight 400, body colour; at most two lines show, then the
  region scrolls.
- 16px below: three detail rows, 16px apart, each a 16px line icon (clock, map pin, globe), 8px
  gap, then 14px/20px weight 500 text: the length ("15m"), the location ("In Person (Organizer
  Address)"), and the timezone as a small borderless select: the zone's name ("Europe/London")
  followed by a 16px chevron-down. Opening it is out of scope; it may be a plain button.

### 2.2 Calendar column [M]

- **Header row** (36px tall): month name in weight 600 ("December") and the year in weight 500,
  muted colour ("2026"), 16px/24px, on the left. On the right, two 36x36 icon buttons 0px apart
  (chevron left = previous month, chevron right = next month), radius 10px, transparent
  background, muted icon colour; the previous-month button is dimmed when the shown month is the
  current one.
- **Weekday row**: seven column labels MON … SUN, 12px/16px, weight 500, upper case, a slight
  letter spacing, the strong text colour, centred over each column. The week starts on Monday.
- **Days**: a 7-column grid. Each day is a square tile, 59x59 at desktop, 4px apart (column and
  row gap), radius 8px, 14px/20px numbers centred.
  - **Open day** (has slots): filled #e5e7eb, number #070a0d weight 500.
  - **Closed day** (no slots: weekends here, and days before today): no fill, number #3c3e44 weight
    300; it can't be picked.
  - **Picked day**: filled #292929, number white.
  - **Today**: a 5px dot centred 12px below the number's centre, in the number's colour (white on
    the dark picked tile).
  - **Hover on an open day**: a 2px border in #292929 appears (inset, the tile keeps its size).
  - Days of the previous and next month are not drawn: blank cells before the 1st.

### 2.3 Slots column (240 wide) [M]

- **Header** (32px): the picked day as weekday 16px weight 500 ("Mon") then the day of month,
  zero-padded, 14px weight 500 ("07"), 4px apart; on the right the 12h/24h toggle.
- **12h/24h toggle**: a 83x32 group, radius 10px, 2px padding, 2px gap, track = the text colour at
  4% opacity (light) / white at 6% (dark); two options "12h" (37x28) and "24h" (40x28), 14px
  weight 500, radius 10px; the chosen one is a chip with background #ffffff and 1px #e5e7eb border
  (dark: #0f0f0f, border #262626).
- **Slots**: 12px below the header, a vertical list, 8px apart. Each slot is a full-width button,
  36px tall, radius 10px, 1px border #d1d5db, white background, a faint 2-layer shadow
  (0 2px 3px rgba(0,0,0,.03), 0 2px 2px -1px rgba(0,0,0,.03)), text 14px weight 500 centred: an 8px
  round green dot (#00c950-ish, "available") 8px left of the time. The list scrolls inside the
  column; the box's height is set by the calendar.
- **Hover on a slot**: border #292929, background #f6f7f9.
- Times in 24h read "09:00"; in 12h "9:00am" (lower-case, no space). Slots are every 15 minutes
  from 09:00 to 16:45 for a 15-minute event on a 09:00–17:00 day.

### 2.4 Focus

Every control shows a visible focus indicator: Cal.com uses the browser's default outline (an
auto 1px ring) on days, and a light grey background on slots. The kit should show a clear 2px
ring (any neutral colour with 3:1 contrast against the tile) on days, slots, the month buttons and
the toggle.

## 3. Content model (neutral naming)

The kit takes plain data; nothing is fetched.

- `event`: `{ title, description, durationMinutes, location, host: { name, avatarUrl? } }`
- `timezone`: string shown in the details column.
- `month`: the month shown first (defaults to the month of `today`).
- `today`: a date (so a demo can pin it).
- `availability(date) => string[]`: the start times (24h "HH:mm") free on that date; an empty list
  means the day is closed.
- `selectedDate` / `onSelectDate` (controlled or uncontrolled; default: the first open day on or
  after `today`).
- `timeFormat`: "12h" | "24h" (controlled or uncontrolled), with `onTimeFormatChange`.
- `onSelectSlot(date, time)`.

## 4. States (what the captures show)

| State    | Variants           | What                                                                 |
| -------- | ------------------ | -------------------------------------------------------------------- |
| default  | light, dark, phone | On load: today (Mon 7 Dec 2026) picked, its slots 09:00… listed      |
| hover    | light, dark        | Pointer over the third open day (Wed 9 Dec): 2px dark border         |
| focus    | light, dark        | Keyboard focus on the first open day (the picked one): focus ring    |
| selected | light, dark, phone | The fourth open day (Thu 10 Dec) clicked: dark tile, header "Thu 10" |

## 5. Keyboard model

Cal.com makes every day its own Tab stop and ignores arrow keys; its day buttons are named only
by their number, and the picked day is shown by colour alone. The kit fixes all three:

- The days form one Tab stop (a grid with a roving tab index). Tab enters on the picked day (else
  today, else the first open day).
- Arrow Left/Right move one day, Arrow Up/Down one week, Home/End to the start/end of the week,
  Page Up/Page Down to the previous/next month (keeping the day where possible). Focus may land on
  a closed day (so arrows walk the whole month), but a closed day can't be picked.
- Enter or Space on an open day picks it: the slots column shows that day's times.
- Each day is announced with its full date, for example "Thursday, 10 December 2026", plus
  "available" or "unavailable".
- The picked day carries `aria-selected="true"` (on a gridcell) or `aria-pressed="true"` (on a
  button).
- Closed days are `aria-disabled="true"` (or `disabled`) and are never a Tab stop of their own.
- The month buttons are named "Previous month" and "Next month"; Enter on them changes the month
  and the month label.
- Tab order after the days: the 12h/24h toggle, then the slots (each slot is a Tab stop, in time
  order). Enter on a slot picks it.
- The 12h/24h toggle is a radio group named "Time format": arrows move between its two options and
  Space or Enter picks one; every slot's label switches format.

## 6. Accessibility

- The whole part is a region named after the event ("Book Intro call").
- The calendar is a `grid` labelled by the month label; weekday headers are column headers with
  full names available to assistive tech (show "MON", name "Monday").
- The slot list is a list labelled "Available times for Monday 7 December".
- No axe violations in any state, light or dark: watch contrast of muted text (the year, the
  host's name, closed day numbers) against both backgrounds; it must reach 4.5:1.

## 7. Measured values

### Light [M]

| Token                | Value                                               |
| -------------------- | --------------------------------------------------- |
| box background       | #ffffff                                             |
| box border           | 1px #e5e7eb, radius 8px                             |
| body text            | #3c3e44                                             |
| strong text          | #070a0d                                             |
| muted text           | #6b7280                                             |
| open day fill / text | #e5e7eb / #070a0d                                   |
| picked day fill/text | #292929 / #ffffff                                   |
| hover border         | #292929 (2px)                                       |
| slot border          | #d1d5db; hover border #292929, bg #f6f7f9           |
| slot dot             | green, about #34c759 / lab(75 -61 19)               |
| toggle track         | rgba(7,10,13,.04); chosen chip #ffffff, 1px #e5e7eb |

### Dark [M]

| Token                | Value                                                                      |
| -------------------- | -------------------------------------------------------------------------- |
| box background       | #171717                                                                    |
| box border           | 1px #262626                                                                |
| body text            | #d4d4d4                                                                    |
| strong text          | #fafafa                                                                    |
| muted text           | #a3a3a3                                                                    |
| open day fill / text | #404040 / #fafafa                                                          |
| picked day fill/text | #fafafa / #000000 (today dot black)                                        |
| hover border         | #fafafa (2px)                                                              |
| slot                 | bg #0f0f0f, border #4d4d4d, text #d4d4d4; hover border #fafafa, bg #171717 |

Font: Inter (fall back to system sans). Sizes above. The page behind the box is #f3f4f6-ish in
light and #101010 in dark; the kit only owns the box.

### Phone (390 wide) [S]

The columns stack in one column; the box loses its border and radius and fills the width
(390 wide; with every slot of the day listed it is about 2200px tall, the page scrolls) [M]:

1. Details (24px padding), same rows (390x310).
2. Calendar: 20px side padding (350 wide); header row; a 1px rule above and below the weekday row;
   day tiles 47x47 with 4px gaps.
3. Slots: header row, then every slot as a full-width (350x36) button; no inner scroll.

## 8. Test hooks (required, they are how the checks find things)

Inside the root, which carries `data-kesai-part="booker"`:

| Hook                          | On                                                   |
| ----------------------------- | ---------------------------------------------------- |
| `data-kesai-day="2026-12-07"` | every day of the shown month (the focusable element) |
| `data-kesai-slot`             | every slot button                                    |
| `data-kesai-month`            | the element whose text is the month label            |
| `data-kesai-next-month`       | the next-month button                                |
| `data-kesai-format`           | the 12h/24h group                                    |
| `data-kesai-target`           | state targets for the visual check, see below        |

There is no `data-kesai-trigger`: the booker is always on the page.

Picking a slot dispatches a bubbling `CustomEvent("kesai:run", { detail: { value } })` where value
is the ISO start, and calls `onSelectSlot`.

State targets: put `data-kesai-target` on the element the capture acted on, so the checker can
drive the same state. Days: Wed 9 Dec gets `hover`, the day that takes Tab (the picked one) gets
`focus`, Thu 10 Dec gets `selected`. Let the demo set these (a prop such as `targets`), so the
kit itself stays clean.

## 9. Demo

The demo page shows the booker for "Intro call" by "Mara Quillon" (fictional): description "A
short first conversation about your project and timeline.", 15 minutes, location "In Person
(Organizer Address)", timezone "Europe/London", today pinned to Monday 7 December 2026, 24h times,
open Monday to Friday 09:00–17:00 with 15-minute slots. Centre the box on a #f3f4f6 (light) /
#101010 (dark) page with 165px above it at desktop.

## 10. Open questions

- The capture's slots column scrolls inside a 432px tall area; the kit may let the page scroll
  instead on phone.
- Cal.com animates the box's width when the layout changes; not needed.
