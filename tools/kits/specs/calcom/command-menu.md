# Command menu: clean-room spec (Cal.com ⌘K menu)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types page,
⌘K, viewport 1440x900. This spec describes what the part does and how it looks. It contains no
source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-types.command-menu.<state>.<variant>.webp`.

---

## 1. Purpose

A keyboard-first command palette opened with ⌘K (Ctrl+K elsewhere) from anywhere in the app: a
search field over grouped rows (the next bookings, then pages and actions with their two-letter
shortcuts). Typing filters the rows; arrows move a highlight; Enter runs the highlighted row;
Escape or ⌘K closes. No phone capture: the menu is a desktop feature.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ panel 640 wide, top at 126px (14% of the height), radius 6, white, large shadow ─────────┐
│ 🔍  Type a command or search...                                                         │  45px, 1px rule under
│ UPCOMING                                                                                │  heading 48px
│▌Intro call between Mara Quillon and Odile Brannock - Dec 8 9:00 AM                      │  row 40px, highlighted
│ Design review between …                                                                 │
│ …                                                                                       │
│ WORKFLOWS                                                                               │
│ Workflows                                                                     [w] [f]   │
│ EVENT TYPES …                                                                           │  list scrolls
│ ↑ ↓ Navigate   ↵ Open   ⌘ + K Close                                                     │  footer 29px, rule above
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Backdrop**: the page behind is dimmed (#262626 at about 70%, as Cal.com's dialogs; dark
  about 80%). [S]
- **Panel**: 640px wide, horizontally centred, its top 126px from the viewport top (fixed, does
  not move as the list shrinks). Background #ffffff (dark #0f0f0f), radius 6px, a large soft
  shadow. Total height about 474px with the full list; the list area scrolls and is at most
  about 400px tall. [M][S]
- **Search row**: 45px tall with a 1px bottom rule (#e5e7eb; dark #262626). A 16px magnifier icon
  12px from the left (body colour #3c3e44; dark #d4d4d4), 12px gap, then the field: borderless,
  16px/24px text #3c3e44 (dark #d4d4d4), padding 10px 0, placeholder "Type a command or search..."
  in a lighter grey. [M]
- **Group heading**: 48px tall, padding 16px, 12px/16px weight 700, upper-case, colour #070a0d
  (dark #fafafa). Headings are not selectable. [M]
- **Row**: 40px tall, padding 10px 16px, 14px/20px weight 400, colour #3c3e44 (dark #d4d4d4).
  Highlighted row: background #eeeff2 (dark #262626) with a 2px dark left bar (#292929; dark
  #fafafa) [S]. Shortcut keys sit at the right end of the row: each a 26x26 key chip, 1px subtle
  border (#000 at 12%; dark #fff at 12%), radius 6px, monospace 14px, white fill (dark #0f0f0f),
  5px apart. [M]
- **Footer**: 29px, 1px top rule (#e5e7eb; dark #262626), padding 6px 8px, 12px/16px text #6b7280
  (dark #a3a3a3): ↑ ↓ icons (16px) "Navigate", ↵ icon "Open", ⌘ icon (12px) "+ K" "Close", items
  4px apart, groups 4–8px apart. [M]
- Pointer hover moves the highlight to the hovered row. [R]
- Filtering is a fuzzy, case-insensitive match on the row text; groups without matches disappear;
  the first match is highlighted. With nothing matching: "No results" (a 40px row in the grey
  body colour). [R]

## 3. Content model (neutral naming)

- `open`, `onOpenChange(open)`; the menu registers ⌘K / Ctrl+K globally (toggle).
- `groups`: `{ id, heading, items: { id, label, shortcut?: string[], keywords?: string[],
  onRun() }[] }[]`.
- `placeholder`, `emptyText`, footer labels (all overridable).
- `onRun(item)` fires for the run row; the kit also dispatches the `kesai:run` event (detail
  `{ value: item.id }`) on `document` for the verify suite, then closes.

## 4. States (what the captures show)

| State    | Variants    | What                                                                |
| -------- | ----------- | ------------------------------------------------------------------- |
| default  | light, dark | Just opened: empty field, Upcoming first, first row highlighted     |
| hover    | light, dark | Pointer over the fourth row: the highlight follows the pointer      |
| selected | light, dark | Arrow Down three times: the highlight on the fourth row             |
| filled   | light, dark | Typed "avail": only the availability rows remain, first highlighted |

## 5. Keyboard and accessibility

Cal.com gets most of this right (focus into the field, arrows, Enter, Escape, focus returns, an
`aria-activedescendant` highlight) but the panel has no dialog role or name, and its scrolling list
is not keyboard-focusable (axe `scrollable-region-focusable`). The kit keeps what works and fixes
those:

- The panel is `role="dialog"` with `aria-modal="true"` and an accessible name ("Command menu").
- ⌘K / Ctrl+K opens it and puts focus in the search field; pressing it again, or Escape, closes
  it and focus returns to where it was before.
- The field is a `combobox` with `aria-expanded`, `aria-controls` → the `listbox`, and
  `aria-activedescendant` → the highlighted `option` (`aria-selected="true"`).
- Group headings are `role="presentation"` labels of `role="group"` containers (not options).
- Arrow Down / Up move the highlight, skipping headings, wrapping is optional; the list scrolls to
  keep it visible. Enter runs it. Home/End optional.
- The scrolling list must satisfy axe's `scrollable-region-focusable` rule while focus stays in
  the field. Pick whatever passes axe (for example `tabindex="0"` on the listbox with its own
  focus ring, or a list short enough not to scroll plus `overflow: auto` only when needed) and
  confirm with the axe run.
- The search field shows a visible focus indication (the caret plus a ring or an underline of at
  least 2px, 3:1).
- No axe violations, light or dark.

## 6. Measured values

### Light [M]

| Token             | Value                                                    |
| ----------------- | -------------------------------------------------------- |
| panel             | #ffffff, radius 6px, large shadow                        |
| rules             | 1px #e5e7eb                                              |
| field text / icon | #3c3e44, 16px/24px                                       |
| heading           | #070a0d, 12px/16px w700 upper-case                       |
| row               | #3c3e44, 14px/20px; highlight #eeeff2                    |
| key chip          | 26x26, #fff, 1px rgba(0,0,0,.12), r 6, mono 14px #070a0d |
| footer            | #6b7280 12px/16px                                        |

### Dark [M]

| Token             | Value                                            |
| ----------------- | ------------------------------------------------ |
| panel             | #0f0f0f                                          |
| rules             | 1px #262626                                      |
| field text / icon | #d4d4d4                                          |
| heading           | #fafafa                                          |
| row               | #d4d4d4; highlight #262626                       |
| key chip          | #0f0f0f, 1px rgba(255,255,255,.12), text #fafafa |
| footer            | #a3a3a3                                          |

Font: Inter (system sans fallback); key chips use the system monospace.

## 7. Test hooks (required)

| Hook                                                           | On                                                                                       |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `data-kesai-trigger` + `data-kesai-open-key="ControlOrMeta+k"` | a small "Search ⌘K" button in the demo page (it also opens the menu on click)            |
| `data-kesai-part="command-menu"`                               | the panel (role=dialog), only rendered while open                                        |
| `data-kesai-input`                                             | the search field                                                                         |
| `data-kesai-item`                                              | every selectable row; the highlighted one `aria-selected="true"` (or `data-highlighted`) |
| `data-kesai-target`                                            | state targets (below)                                                                    |

State targets (set by the demo through a prop): the fourth row gets `hover`, `selected` (the
demo moves the highlight there), and the field gets `filled` (the demo types "avail").

Checks (the suite's): open-focuses-input, arrow-down-moves, arrow-up-moves, highlight-announced,
enter-runs, escape-closes, escape-restores-focus, dialog-named, focus-visible.

## 8. Demo

A page in the app's background (light #f9fafb-ish behind the dim, dark #101010) with the
trigger button near the top right. Fictional content:

- **Upcoming**: "Intro call between Mara Quillon and Odile Brannock - Dec 8 9:00 AM", "Design
  review between Mara Quillon and Teodor Vask - Dec 9 1:00 PM", "Design review between Mara
  Quillon and Wren Hallowell - Dec 10 8:00 AM", "Studio walkthrough between Mara Quillon and Ines
  Calloway - Dec 11 10:00 AM", "Office hours between Mara Quillon and Rafe Ondrich - Dec 13 2:00
  PM", "Intro call between Mara Quillon and Juniper Achebe-Lund - Dec 15 12:00 PM".
- **Event types** (e t), **Availability** (a v), **Bookings** (u b), **Settings** groups with
  rows such as "Event types", "Availability", "Date overrides", "Upcoming bookings", "Profile",
  "Appearance", "Time zone", each with a two-letter shortcut chip pair.
- Typing "avail" must leave the availability rows (e.g. "Availability", "Date overrides" if its
  keywords include availability) and nothing else.

## 9. Open questions

- The left highlight bar is read from the screenshot; if unsure, a 2px bar in the text colour.
