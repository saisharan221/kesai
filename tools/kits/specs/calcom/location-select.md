# Location select: clean-room spec (Cal.com event location picker)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types → Intro
call → Basics → Location, viewport 1440x900 (phone: 390x844). This spec describes what the part
does and how it looks. It contains no source code. The builder implements it from scratch under
MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-setup.location-select.<state>.<variant>.webp`.

---

## 1. Purpose

Picks where a meeting happens. A full-width select field shows the current place with its icon;
opening it lists the places in four groups. The part (what the visual check crops) is the open
list; the field is its trigger and is part of the kit.

## 2. Anatomy and layout [M][S]

```
[ ⌖  In Person (Organizer Address)                                         ˄ ]   field 798x32 (+ a separate ✕ remove button outside the part)
┌ list 798 x 248, radius 10, 1px border, padding 4, shadow ──────────────────┐   4px below the field
│ Conferencing                                                               │   group label 12/16 w500
│ ▣  Cal Video (Default)                                                     │   option 36px
│ In person                                                                  │
│ ⌖  In Person (Attendee Address)                                            │
│█⌖  In Person (Organizer Address)███████████████████████████████████████████│   current/highlighted: grey row
│ Other                                                                      │
│ ▤  Custom attendee location                                                │
│ 🔗 Link meeting                                                            │
│ Phone                                                                      │
│ ☎  Attendee phone number                                                   │
│ ☎  Phone call                                                              │
└────────────────────────────────────────────────────────────────────────────┘   the list scrolls inside (238px visible)
```

- **Field**: 798x32 at desktop (fills the card's content width), 1px border #d1d5db (dark
  #4d4d4d), radius 10px, white (dark #0f0f0f), padding 0 12px; a 14px place icon, 12px gap, the
  label 14px/20px weight 500 #3c3e44 (dark #d4d4d4); a 16px chevron at the right (down when closed,
  up when open). Open: the border darkens (#292929; dark #e5e5e5). [M][S]
- **List box**: same width as the field, 4px below it. White (dark #0f0f0f), 1px border #e5e7eb
  (dark #262626), radius 10px, padding 4px, a soft drop shadow. It shows about 238px of options and
  scrolls the rest. [M]
- **Group label**: "Conferencing", "In person", "Other", "Phone": sentence case, 12px/16px weight
  500, #3c3e44 (dark #d4d4d4), padding 8px 12px 4px; not selectable. [M][S]
- **Option**: 36px tall, padding 8px 12px, radius 8px, a 14x14 icon then 12px gap and the label
  14px/20px weight 500 #3c3e44 (dark #d4d4d4). [M]
  - Highlighted (keyboard or pointer): fill #f3f4f6 (dark #262626).
  - The current place: fill #e5e7eb (dark #404040), the strongest row. [M]
- **Icons** (simple line icons, the body colour): a video camera in a filled square (conferencing),
  a map pin (in person, both), a map (custom attendee location), a link (link meeting), a phone
  (both phone options). [S]

## 3. Content model (neutral naming)

- `groups`: `{ label, options: { value, label, icon }[] }[]`; default the four groups and seven
  places above ("Cal Video (Default)"; "In Person (Attendee Address)", "In Person (Organizer
  Address)"; "Custom attendee location", "Link meeting"; "Attendee phone number", "Phone call").
- `value`, `onValueChange(value)`; uncontrolled default "inPerson" (In Person (Organizer
  Address)).
- `label`: the field's accessible name (default "Location").

## 4. States (what the captures show)

| State   | Variants           | What                                                                       |
| ------- | ------------------ | -------------------------------------------------------------------------- |
| default | light, dark, phone | Just opened: the current place (In Person (Organizer Address)) highlighted |
| hover   | light, dark        | Pointer over Link meeting: a grey row                                      |
| focus   | light, dark        | Arrow Down twice from the current place: highlight on Link meeting         |

## 5. Keyboard and accessibility

Cal.com's select opens with Arrow Down, moves with the arrows, picks with Enter, closes with
Escape and keeps focus in the field. But the highlighted option is never exposed: the field has no
`aria-activedescendant`, so a screen reader hears nothing as the highlight moves. The kit follows
the combobox pattern:

- The field is `role="combobox"` (read-only; no typing needed) with `aria-expanded`,
  `aria-controls` → the listbox, `aria-haspopup="listbox"`, named "Location".
- Arrow Down (or Enter / Space) opens the list; focus stays in the field; the current place is
  highlighted.
- Arrow Down / Up move the highlight (skipping group labels). `aria-activedescendant` on the
  field points at the highlighted option (`role="option"`, `aria-selected` on the current one).
- Enter picks the highlighted option, closes the list, and shows it in the field; the kit also
  dispatches `kesai:run` (detail `{ value }`) on `document`.
- Escape closes without change; focus stays in the field.
- Groups are `role="group"` with `aria-labelledby` their label.
- The field shows a visible focus ring (2px, 3:1).
- No axe violations, light or dark.

## 6. Measured values

| Token            | Light                      | Dark                   |
| ---------------- | -------------------------- | ---------------------- |
| list             | #ffffff, 1px #e5e7eb, r 10 | #0f0f0f, 1px #262626   |
| text / icons     | #3c3e44                    | #d4d4d4                |
| highlight        | #f3f4f6                    | #262626                |
| current place    | #e5e7eb                    | #404040                |
| field border     | #d1d5db (open #292929)     | #4d4d4d (open #e5e5e5) |
| page card behind | #ffffff, 1px #e5e7eb       | #0f0f0f, 1px #262626   |

Font: Inter (system sans fallback).

## 7. Test hooks (required)

| Hook                                | On                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| `data-kesai-trigger`                | the field (combobox)                                                                 |
| `data-kesai-input`                  | the same field (focus stays here)                                                    |
| `data-kesai-part="location-select"` | the open list box (rendered only while open)                                         |
| `data-kesai-item`                   | each option; the highlighted one `data-highlighted` and the field's activedescendant |
| `data-kesai-target`                 | state targets (below)                                                                |

Set `data-kesai-open-key="ArrowDown"` on the trigger so the suite opens it as the original was
opened. State targets (set by the demo through a prop): Link meeting gets `hover` and `focus`.

Checks (the suite's): open-focuses-input, arrow-down-moves, arrow-up-moves, highlight-announced,
enter-runs, escape-closes, escape-restores-focus, focus-visible.

## 8. Demo

The Location card of the event setup page: a white card (1px #e5e7eb, radius 12; dark #0f0f0f,
#262626) with "Location" (14px weight 500) above the field, the field 798px wide at desktop, the
card about 248px from the top so the open list fits below it; the ✕ remove button to the right of
the field (36x32 ghost button). On phone the field fills the card width less 16px each side.
