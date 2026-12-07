# Document actions menu: clean-room spec (Documenso documents table, a row's ⋯)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the team documents
page, viewport 1440x900 (phone 390x844). This spec describes what the part does and how it
looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x, phone 2x).
- **[R]** observed by driving the running app.

Screenshots: `tools/sites/content/documenso/documents.document-actions.<state>.<variant>.webp`
(default light, dark, phone; hover light, dark) and the frames under `recordings/`.

---

## 1. Purpose

The ⋯ button at the end of a document row opens a menu of everything else you can do with that
document. Two labelled groups: **Action** (Edit, Rename, Download, Duplicate, Save as Template,
Move to Folder, Delete) and **Share** (Signing Links, Share Signing Card; both turned off for a
draft). Choosing an item runs it and closes the menu.

The part is the trigger and the open menu.

## 2. Anatomy and layout (desktop) [M][S]

```
            ⋯   ← trigger, 32x32 ghost icon button at the end of the row
┌ menu 208 wide, padding 4, radius 6 ─┐  opens below the trigger, right edges aligned
│ Action                    (label)   │  32 tall, 14/20 weight 600, padding 6px 8px
│ ✎ Edit                              │  32 tall rows, 14/20 weight 400, padding 6px 8px
│ ✐ Rename                            │  icon 16x16, 8px gap to the text
│ ⤓ Download                          │
│ ⧉ Duplicate                         │
│ ⎘ Save as Template                  │
│ ⇥ Move to Folder                    │
│ 🗑 Delete                            │  same colour as the others (not red)
│ Share                     (label)   │
│ ⧉ Signing Links           (50%)     │  disabled: opacity 0.5, not focusable by arrows
│ ⇪ Share Signing Card      (50%)     │
└─────────────────────────────────────┘  362 tall in total
```

- **Menu**: 208 × 362, padding 4px, radius 6px, 1px border, a small shadow
  (`0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1)`). Rows are 198 wide. [M]
- **Rows**: radius 4px; hover or keyboard highlight fills the row (light #f1f5f9; dark #474747
  with the text and icon turning #a2e771). Colour changes ease over 150ms. [M]
- **Labels** ("Action", "Share"): not interactive, weight 600, no fill on hover. No separator
  line between the groups. [M][S]
- **Icons**: 16px line icons (Lucide: square-pen, pencil, download, copy, file-symlink or
  file-input, folder-input, trash-2, copy, share). [S]
- **Opening**: fades and scales in over 150ms. Opens below the trigger with a 4px gap, aligned
  to the trigger's right edge. [M][S]
- **Phone**: the same menu, 208 wide, still aligned under the trigger. [S]

## 3. Content model (neutral naming)

`DocumentActionsMenu({ document, onAction })` where `document` has `id`, `title`, `status`
(`draft | pending | completed | rejected`). Items come from a list of `{ id, label, icon, group,
disabled? }`. For a draft both Share items are disabled. `onAction(id)` is called on choose.

## 4. States (what the captures show)

| State   | Variants           | What                                                                 |
| ------- | ------------------ | -------------------------------------------------------------------- |
| default | light, dark, phone | The menu open from the first row (a draft); no row highlighted        |
| hover   | light, dark        | Pointer over Duplicate: the row filled, dark text/icon in green      |

## 5. Keyboard and accessibility

The verify suite runs these on the kit. Documenso passes all eight; the kit must too.

| id                      | Must hold                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `open-moves-focus`      | Enter on the focused trigger opens the menu with focus on the first enabled item (Edit)          |
| `arrow-down-moves`      | Arrow Down moves the highlight (and focus) to the next enabled item                              |
| `arrow-up-moves`        | Arrow Up moves it back                                                                           |
| `highlight-announced`   | The highlighted item has focus (`role="menuitem"`, roving focus)                                 |
| `enter-runs`            | Enter on the highlighted item fires `kesai:run` with its id, and the menu closes                 |
| `escape-closes`         | Escape closes the menu                                                                           |
| `escape-restores-focus` | After Escape focus is back on the trigger                                                        |
| `focus-visible`         | Every Tab stop in the part shows a ring                                                          |

Also: `role="menu"` on the menu, `role="menuitem"` on items, disabled items carry
`aria-disabled="true"` and are skipped by the arrows, Home/End jump to the ends, typing a letter
moves to the next item starting with it, the labels are `role="presentation"` or group labels
(`role="group"` with `aria-labelledby`). The trigger has `aria-haspopup="menu"` and
`aria-expanded`.

One fix over Documenso: its ⋯ trigger has no accessible name (axe `button-name` on the table).
Name the kit's trigger "More actions for <title>".

No axe violations in light or dark.

## 6. Measured values

### Light [M]

| Token          | Value                         |
| -------------- | ----------------------------- |
| menu fill      | #ffffff                       |
| border         | 1px #e2e8f0                   |
| text and icons | #0f172a                       |
| row highlight  | #f1f5f9 fill, text unchanged  |
| disabled       | opacity 0.5                   |
| trigger icon   | #0f172a, 16px, ghost button   |

### Dark [M]

| Token          | Value                                 |
| -------------- | ------------------------------------- |
| menu fill      | #262626                               |
| border         | 1px #474747                           |
| text and icons | #e6e6e6                               |
| row highlight  | #474747 fill, text and icon #a2e771   |

Font: Inter (system sans fallback), 14/20 in rows; the menu itself inherits 16/24.

## 7. Test hooks (required)

| Hook                                 | On                                                |
| ------------------------------------ | ------------------------------------------------- |
| `data-kesai-trigger`                 | the ⋯ button                                      |
| `data-kesai-part="document-actions"` | the open menu (`role="menu"`)                     |
| `data-kesai-item`                    | every item (enabled and disabled)                 |
| `data-highlighted`                   | the highlighted item (present only when it is)    |
| `data-kesai-target="hover"`          | the Duplicate item                                |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) with the item id.

## 8. Demo

A short strip of the documents table's first row (title "Venue hire agreement – Saltmarsh Hall",
status Draft) on the page background (light #ffffff, dark #262626) with the ⋯ near the right
edge, so the menu opens below it like in the captures (menu right edge about 0px from the
viewport's right edge at 1440). The demo opens the menu for the `default` and `hover` states.

## 9. Open questions

- Exact icon choices for Save as Template and Move to Folder are read from the screenshots.
