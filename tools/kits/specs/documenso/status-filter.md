# Status filter: clean-room spec (Documenso documents page → Status)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the team documents
page, viewport 1440x900 (phone 390x844). This spec describes what the part does and how it
looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x, phone 2x).
- **[R]** observed by driving the running app.

Screenshots: `tools/sites/content/documenso/documents.status-filter.<state>.<variant>.webp`
(default light, dark, phone; hover light, dark).

---

## 1. Purpose

A filter button over the documents table. Pressing it opens a short list of document statuses,
each with a coloured icon and a count. Choosing one ticks it and filters the table; choosing it
again clears it. More than one can be ticked.

The part is the button and the open list.

## 2. Anatomy and layout (desktop) [M][S]

```
┌┄ Status ┄┄┄┄┄┄┄┄┄┐  trigger: 125 x 40, 1px DASHED border, radius 6, padding 8px 16px
┆ ≡  Status   ⌄    ┆  filter-lines icon 16, label 14/20 weight 500, chevron 16 at 50% opacity
└┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┘  (8px gaps)
┌ list 208 wide, radius 6 ─────────┐  opens 4px below, left edges aligned
│ ✓ ✍ Inbox                    0   │  rows 32 tall, padding 6px 8px, radius 4
│ ✓ ◷ Pending                  3   │  tick column 16 (invisible until ticked), 8px gap
│ ✓ ✔ Completed                2   │  status icon 16 in its own colour, 8px gap, name 14/20
│ ✓ ⊗ Canceled                 0   │  count right-aligned, 12/16, muted
│ ✓ ▯ Draft                    2   │
│ ✓ ⊗ Rejected                 1   │
│ ✓ ⌀ Expired                  0   │
└──────────────────────────────────┘  234 tall: 4px padding + 7 rows x 32 + 1px border
```

- **List**: 208 × 234, 1px border, radius 6, the same small shadow as the app's menus
  (`0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1)`), inner padding 4px. [M]
- **Rows**: 198 wide. The first row is highlighted when the list opens. Highlight: light #f1f5f9
  fill; dark #474747 fill with the name and tick in #a2e771. [M]
- **Status icons** (16px line icons, coloured) [M]:

  | Status    | Icon (Lucide) | Light   | Dark    |
  | --------- | ------------- | ------- | ------- |
  | Inbox     | signature     | #64748b | #d9d9d9 |
  | Pending   | clock         | #2563eb | #93c5fd |
  | Completed | circle-check  | #22c55e | #86efac |
  | Canceled  | circle-x      | #ef4444 | #fca5a5 |
  | Draft     | file          | #eab308 | #fef08a |
  | Rejected  | circle-x      | #ef4444 | #fca5a5 |
  | Expired   | timer-off     | #f97316 | #fdba74 |

- **Counts**: 12/16 muted, left padding 16, pushed to the right edge of the row. [M]
- **Trigger with a pick**: the label gains the picked statuses (not captured; keep simple: show
  "Status · 1"). [R]
- **Phone**: the same 208-wide list under the button. [S]

## 3. Content model (neutral naming)

`StatusFilter({ options, value, onChange })`: `options` is `{ id, label, icon, tone, count }[]`,
`value` the ticked ids. Demo data is the seven statuses with counts 0, 3, 2, 0, 2, 1, 0.

## 4. States (what the captures show)

| State   | Variants           | What                                                          |
| ------- | ------------------ | ------------------------------------------------------------- |
| default | light, dark, phone | Status pressed: the list open, Inbox highlighted, none ticked |
| hover   | light, dark        | Pointer over Completed: it takes the highlight                |

## 5. Keyboard and accessibility

The verify suite runs these on the kit. Documenso fails three (its focus lands on the popover
itself, so the arrows do nothing and Enter runs nothing); the kit must pass all eight.

| id                      | Must hold                                                                                                  | Documenso              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------- |
| `open-moves-focus`      | Enter on the focused trigger opens the list and moves focus into it                                        | passes                 |
| `arrow-down-moves`      | Arrow Down moves the highlight to the next status                                                          | fails                  |
| `arrow-up-moves`        | Arrow Up moves it back                                                                                     | passes (nothing moved) |
| `highlight-announced`   | The highlighted row has focus, or is the `aria-activedescendant` of the focused list, with `role="option"` | fails                  |
| `enter-runs`            | Enter on the highlighted row ticks it, fires `kesai:run` with its id                                       | fails                  |
| `escape-closes`         | Escape closes the list                                                                                     | passes                 |
| `escape-restores-focus` | After Escape focus is back on the trigger                                                                  | passes                 |
| `focus-visible`         | Every Tab stop shows a ring                                                                                | passes                 |

Use `role="listbox"` with `aria-multiselectable="true"` and `role="option"` rows carrying
`aria-selected` for the tick; the highlight is separate (`data-highlighted`), moved with the
arrows, Home/End. Space toggles too. The list is named "Status" (`aria-label`); axe flags
Documenso's unnamed dialog (`aria-dialog-name`), so the kit's popup needs a name.

No axe violations in light or dark.

## 6. Measured values

### Light [M]

| Token          | Value                                                   |
| -------------- | ------------------------------------------------------- |
| trigger        | transparent, 1px dashed #e2e8f0, text and icons #64748b |
| list fill      | #ffffff, 1px #e2e8f0                                    |
| row text, tick | #0f172a                                                 |
| highlight      | #f1f5f9                                                 |
| count          | #64748b                                                 |

### Dark [M]

| Token          | Value                                                   |
| -------------- | ------------------------------------------------------- |
| trigger        | transparent, 1px dashed #474747, text and icons #d9d9d9 |
| list fill      | #262626, 1px #474747                                    |
| row text, tick | #f7f7f7                                                 |
| highlight      | #474747 fill, text and tick #a2e771                     |
| count          | #d9d9d9                                                 |

Font: Inter (system sans fallback). Motion: the list fades and scales in over 150ms.

## 7. Test hooks (required)

| Hook                              | On                                    |
| --------------------------------- | ------------------------------------- |
| `data-kesai-trigger`              | the Status button                     |
| `data-kesai-part="status-filter"` | the open list's outer element         |
| `data-kesai-item`                 | each status row                       |
| `data-highlighted`                | the highlighted row, only while it is |
| `data-kesai-target="hover"`       | the Completed row                     |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) with the status id
whenever a row is toggled.

## 8. Demo

The filter row of the documents page on the page background (light #ffffff, dark #262626): a
310-wide search field ("Search documents...") then the Status button 12px to its right, then
Sender and Period buttons are optional. The list opens for `default` and `hover`.

## 9. Open questions

- What the trigger shows once statuses are ticked is not captured.
