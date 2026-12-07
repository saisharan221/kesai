# Event type menu: clean-room spec (Cal.com event type "…" actions menu)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types page, the
"…" button of the first event type ("Intro call"), viewport 1440x900. This spec describes what the
part does and how it looks. It contains no source code. The builder implements it from scratch
under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-types.event-type-menu.<state>.<variant>.webp` and
`event-types.<variant>.webp` (the page around it).

---

## 1. Purpose

The actions menu of one event type in the list: Edit, Duplicate, Embed, then (after a rule)
Delete in red. It opens from the last button of the row's three-button group (open the public
page, copy link, "…"). The part is the menu; the trigger group is part of the demo.

## 2. Anatomy and layout [M][S]

```
                          [↗][🔗][⋯]      ← 36x36 buttons joined in a group, 1px border
                 ┌ menu 220 x 147, radius 14 ┐
                 │ ✎  Edit                   │   rows 32px, padding 8, icon 16, gap 8
                 │ ⧉  Duplicate              │
                 │ <> Embed                  │
                 ├───────────────────────────┤   1px rule
                 │ 🗑  Delete                │   red
                 └───────────────────────────┘
```

- **Trigger group**: three 36x36 buttons side by side, sharing borders (1px #d1d5db; dark
  #4d4d4d), the group's outer corners radius 8px (first button left corners, last button right
  corners), white fill (dark #0f0f0f), 16px line icons #3c3e44 (dark #d4d4d4): an "open in new
  tab" arrow, a link, and a horizontal ellipsis. [M]
- **Menu**: 220px wide, opens below the "…" button, its right edge aligned with the trigger's
  right edge, 4px below it. Background #ffffff (dark #0f0f0f), 1px border #e5e7eb (dark #262626),
  radius 14px, padding 4px, a soft drop shadow (about 0 4px 12px rgba(0,0,0,.08)). [M][S]
- **Rows**: 210x32 (full width inside the padding), padding 8px, a 16px line icon then 8px gap and
  the 14px/20px weight 400 label, colour #3c3e44 (dark #d4d4d4). Row radius 10px. Icons: pencil
  (Edit), two overlapping squares (Duplicate), angle brackets "<>" (Embed), trash can (Delete).
  [M]
- **Highlighted row** (pointer or keyboard): background #f3f4f6 (dark #262626), same text. [S]
- **Rule**: 1px #e5e7eb (dark #404040), full width of the menu (218px), 4px above and below. [M]
- **Delete**: text and icon #811d1d (dark #f9e3e1); highlight a pale red (#fef2f2-ish; dark a dark
  red tint). [M][S]

## 3. Content model (neutral naming)

- `items`: `{ id, label, icon, destructive?: boolean, separatorBefore?: boolean, onSelect() }[]`;
  default the four above.
- `open`, `onOpenChange` (optional; uncontrolled by default).
- `align`: "end" (default) | "start".
- `triggerLabel`: the "…" button's accessible name (default "Options for Intro call").

## 4. States (what the captures show)

| State   | Variants    | What                                                            |
| ------- | ----------- | --------------------------------------------------------------- |
| default | light, dark | Just opened by pointer: no row highlighted                      |
| hover   | light, dark | Pointer over Duplicate: a grey row                              |
| focus   | light, dark | Opened with the keyboard, Arrow Down twice: Embed highlighted   |

## 5. Keyboard and accessibility

Cal.com passes every keyboard check here (it uses a standard menu-button pattern). The kit must
match:

- The trigger is a button with `aria-haspopup="menu"` and `aria-expanded`, and an accessible name
  (the icon-only button needs one: "Options for Intro call").
- Enter, Space or Arrow Down on the trigger opens the menu and focuses the first row; Arrow Up
  opens it on the last.
- Arrow Down / Up move the highlight (wrapping is fine); Home / End jump; typing a letter jumps to
  the row starting with it.
- The menu is `role="menu"`; rows are `role="menuitem"`; the highlighted row has focus (roving
  focus) or is announced with `aria-activedescendant`.
- Enter runs the highlighted row and closes the menu (the kit dispatches `kesai:run` with
  `{ value: item.id }` on `document`, then calls `onSelect`).
- Escape closes and returns focus to the trigger. Tab closes the menu.
- Rows show a visible highlight with at least 3:1 contrast against the menu background, or a focus
  ring.
- No axe violations, light or dark.

## 6. Measured values

### Light [M]

| Token          | Value                                        |
| -------------- | -------------------------------------------- |
| menu           | #ffffff, 1px #e5e7eb, radius 14, padding 4   |
| row            | 32px, padding 8, 14px/20px #3c3e44, radius 10 |
| highlight      | #f3f4f6                                      |
| rule           | 1px #e5e7eb                                  |
| delete         | #811d1d                                      |
| trigger        | 36x36, #fff, 1px #d1d5db, icon #3c3e44       |

### Dark [M]

| Token          | Value                                        |
| -------------- | -------------------------------------------- |
| menu           | #0f0f0f, 1px #262626                         |
| row            | #d4d4d4                                      |
| highlight      | #262626                                      |
| rule           | 1px #404040                                  |
| delete         | #f9e3e1                                      |
| trigger        | #0f0f0f, 1px #4d4d4d, icon #d4d4d4           |

Font: Inter (system sans fallback). Page behind: light #ffffff, dark #101010.

## 7. Test hooks (required)

| Hook                              | On                                                    |
| --------------------------------- | ----------------------------------------------------- |
| `data-kesai-trigger`              | the "…" button                                        |
| `data-kesai-part="event-type-menu"` | the open menu (role=menu), only rendered while open |
| `data-kesai-item`                 | each menuitem; the highlighted one has `data-highlighted` (Radix does this) |
| `data-kesai-target`               | state targets (below)                                 |

State targets (set by the demo through a prop): Duplicate gets `hover`, Embed gets `focus`.

Checks (the suite's): open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced,
enter-runs, escape-closes, escape-restores-focus, focus-visible.

## 8. Demo

Reproduce the first row of the event-type list around the trigger so the menu sits in context:
a list card (1px #e5e7eb border, radius 8; dark #262626) whose first row reads "Intro call"
(14px weight 600) with "/mara/intro-call" (12px grey), the description "A short first
conversation about your project and timeline." (14px grey) and a "15m" chip with a clock icon; at
the right, an on switch then the three-button trigger group. The trigger group's right edge sits
about 1288px from the left at 1440 wide (row padding 24px). Keep the demo minimal: the visual
check crops to the menu.

## 9. Open questions

- The exact shadow is read from the screenshot.
