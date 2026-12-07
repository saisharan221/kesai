# Weekly hours: clean-room spec (Cal.com availability schedule editor)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Availability →
"Working hours", viewport 1440x900 (phone: 390x844). This spec describes what the part does and
how it looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state: `tools/sites/content/calcom/availability.weekly-schedule.<state>.<variant>.webp`
and `availability.<variant>.webp`.

---

## 1. Purpose

Edits the hours someone can be booked, per weekday. Seven rows, Monday to Sunday (the week start
is a prop). Each row: an on/off switch with the day's name; when on, one or more time ranges
(start – end) and two icon buttons: add a range, and copy this day's ranges to other days. The
part is the bordered card holding the rows; the page's title, Save button and timezone select are
not part of it.

## 2. Anatomy and layout (desktop) [M]

```
┌ card 712 x 382, 1px border, radius 8, padding 16, rows 16 apart ─────────────────────┐
│ (●  ) Monday       [ 09:00 ] - [ 17:00 ]  +  ⧉                                       │
│ (●  ) Tuesday      [ 09:00 ] - [ 17:00 ]  +  ⧉                                       │
│ …                                                                                    │
│ (  ○) Saturday                                                                       │
│ (  ○) Sunday                                                                         │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

- **Row**: 36px tall (an off day is 24px tall: only the switch line), 24px gap between the day
  column and the ranges.
- **Day column**: 128px wide (the label may overflow to 140). Switch 44x24, then 8px, then the day
  name 14px/20px weight 400, body colour, capitalised.
- **Switch**: track 44x24, fully rounded, 2px transparent border; thumb 20x20 white circle. On:
  track #292929, thumb at right. Off: track #e5e7eb, thumb at left. [M]
- **Range**: two time fields joined by a dash: field 100x32 (a bordered box, 1px #d1d5db, radius
  10px, 14px text "09:00" left-aligned with 12px padding), then 12px, a dash "-" (16px text,
  8px wide), 12px, the end field. [S][M]
- **Icon buttons**: 36x36, radius 10px, transparent, 16px line icons in the body colour: a plus
  (add a range) 8px after the end field, then a copy icon (two overlapping rounded squares).
  Hover: background #eeeff2 and a 1px #e5e7eb border. [M]
- A row with more than one range stacks the ranges 8px apart; the add and copy buttons sit on the
  first range's line, and every range of that day gets a trash-can icon button (remove) at the end
  of its line (36x36, same style). [S] ("filled" state.)
- A new range starts where the day's last range ends and lasts an hour (17:00–18:00 after
  09:00–17:00). [R]
- Turning a day on gives it 09:00–17:00. [R]

### 2.1 The time list ("open" state) [S][R]

Clicking or pressing Arrow Down on a time field opens a list of times under it: 148px wide,
radius 8px, white, a soft shadow, 1px subtle border, about 8 rows visible (each 36px tall, 14px
text, 12px side padding) and the rest scrolling. Times every 15 minutes over the whole day
(00:00 … 23:45, 97 entries with the end-of-day option for end fields). The current time is
highlighted (light grey row #f3f4f6 with a small check at the right) and scrolled to the bottom of
the visible list. Arrow keys move the highlight, Enter picks, Escape closes; typing filters
("13" → 13:00, 13:15, …).

### 2.2 Copy times [R]

The copy button opens a small menu titled "Copy times to" (upper-case 12px label) with a "Select
all" checkbox and one checkbox per weekday (the current day checked and disabled), and an Apply
button. Apply sets those days to this day's ranges. Escape closes it.

## 3. Content model (neutral naming)

- `value`: seven entries (index 0 = Sunday … 6 = Saturday, or keyed by weekday), each a list of
  `{ start: "HH:mm", end: "HH:mm" }`; an empty list = the day is off.
- `onChange(value)`; uncontrolled default = Monday–Friday 09:00–17:00.
- `weekStart`: 0–6 (default Monday).
- `timeFormat`: "12h" | "24h" (default 24h; 12h shows "9:00am").
- `step`: minutes between times (default 15).
- `labels`: overridable strings (day names, "Copy times to", "Select all", "Apply", "Add time
  range", "Copy times", "Remove time range").

## 4. States (what the captures show)

| State    | Variants           | What                                                                |
| -------- | ------------------ | ------------------------------------------------------------------- |
| default  | light, dark, phone | Mon–Fri on, 09:00–17:00; Sat, Sun off                               |
| hover    | light, dark        | Pointer over Monday's plus button: tinted square behind it          |
| focus    | light, dark        | Keyboard focus on Monday's switch: a ring around the track          |
| selected | light, dark, phone | Saturday switched on: its row shows 09:00–17:00 with plus and copy  |
| open     | light, dark        | Monday's start time list open, 09:00 checked                        |
| filled   | light, dark        | Monday's plus pressed: a second range 17:00–18:00 with remove icons |

## 5. Keyboard and accessibility

Cal.com gets the switches and the list right but leaves the time fields unnamed ("combobox") and
the icon buttons nameless (their tooltip is not their name), which axe reports as `button-name`
and `label`. The kit fixes these:

- Each switch is `role="switch"` with `aria-checked`, named by its day ("Monday"). Space toggles
  it; turning a day on shows its range, off hides it.
- Each time field is a combobox (or a button that opens a listbox) named with its day and end:
  "Monday start time", "Monday end time" (for extra ranges: "Monday start time, range 2").
  Arrow Down or Alt+Arrow Down opens the list; Arrow Up/Down move; Enter picks and closes; Escape
  closes without change; focus stays on the field.
- The plus is named "Add time range for Monday", the copy button "Copy Monday's times", each trash
  "Remove time range". Enter or Space on plus adds a range (focus moves to the new range's start).
- The copy menu is a dialog or menu named "Copy times to"; its checkboxes are named by day.
- Every control shows a visible focus ring (2px, 3:1 against its background).
- The card is a `group` named "Weekly hours".
- No axe violations in any state, light or dark.

## 6. Measured values

### Light [M]

| Token                 | Value                                                           |
| --------------------- | --------------------------------------------------------------- |
| card border           | 1px #e5e7eb, radius 8px, no fill                                |
| day name              | #3c3e44, 14px/20px                                              |
| switch on / off track | #292929 / #e5e7eb; thumb #ffffff                                |
| field border / text   | #d1d5db / #3c3e44 (14px)                                        |
| icon buttons          | icon #3c3e44; hover bg #eeeff2, border #e5e7eb                  |
| focus (Cal.com)       | a 2px white gap then a ring (switch); browser default elsewhere |

### Dark [M]

| Token               | Value                                          |
| ------------------- | ---------------------------------------------- |
| card border         | 1px #262626                                    |
| day name            | #d4d4d4                                        |
| switch on           | track #e1e1e1, thumb #000000                   |
| switch off          | track #404040, thumb #0f0f0f                   |
| field border / text | #4d4d4d / #ffffff                              |
| icon buttons        | icon #d4d4d4; hover bg #262626, border #262626 |
| page behind         | #101010                                        |

Font: Inter (system sans fallback).

### Phone (390 wide) [S]

The card fills the width less 8px each side (16px padding inside). Each day's switch and name
sit on their own line; the ranges go on the next line (fields about 96x34), with plus and copy on
that line too. Off days are a single line. Row groups are 16px apart.

## 7. Test hooks (required)

Inside the card, which carries `data-kesai-part="weekly-schedule"` (no `data-kesai-trigger`: the
editor is always on the page):

| Hook                          | On                                                             |
| ----------------------------- | -------------------------------------------------------------- |
| `data-kesai-weekday="monday"` | each day's row (lower-case English weekday)                    |
| `role="switch"`               | the day's switch, inside its row                               |
| `data-kesai-time`             | each start and end field (its value or text is the time shown) |
| `data-kesai-add`              | each row's plus                                                |
| `data-kesai-copy`             | each row's copy button                                         |
| `data-kesai-target`           | state targets for the visual check (below)                     |

State targets (set by the demo, through a prop, so the kit stays clean): Monday's plus gets
`hover` and `filled`, Monday's switch `focus`, Saturday's switch `selected`, Monday's start field
`open`.

## 8. Demo

"Working hours" for a fictional host: Monday–Friday 09:00–17:00, Saturday and Sunday off, 24h
times, week starting Monday. The card sits 248px from the left and 96px from the top of a page
with the page's own background (light #ffffff, dark #101010), 712px wide at desktop.

## 9. Open questions

- The time list's exact scroll position when opened (the capture shows the current time as the
  last visible row) is a detail; any position that shows the current time is fine.
