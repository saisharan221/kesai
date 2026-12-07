# Command menu: clean-room spec (Documenso, ⌘K)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the team documents
page, viewport 1440x900 (phone 390x844). This spec describes what the part does and how it
looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x, phone 2x).
- **[R]** observed by driving the running app.

Screenshots: `tools/sites/content/documenso/documents.command-menu.<state>.<variant>.webp`
(default light, dark, phone; filled light, dark) and the frames under `recordings/`.

---

## 1. Purpose

A search-and-jump dialog. ⌘K (Ctrl+K) anywhere except inside a text field, or the header's
Search button, opens it. A search field, scope chips, then grouped rows: pages to go to, and
matching documents and templates once you type. Enter (or a click) opens the highlighted row and
closes the dialog.

The part is the dialog.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ dialog 620 x 560, radius 8, 1px border, centred horizontally, top at 99 ───────────────────┐
│ 🔍 Type a command or search...                                              [esc]           │ 57 tall incl. 1px rule
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ [All 11] [Settings 5]                                                                       │ 49 tall incl. 1px rule
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ DOCUMENTS                                                                                   │ heading 28.5
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐   │
│ │ [▤] All documents                                                          ND  [↵]   │   │ rows 50 tall
│ └──────────────────────────────────────────────────────────────────────────────────────┘   │
│   [▤] Draft documents                                                                       │
│   [▤] Completed documents                                                                   │
│   [▤] Pending documents                                                                     │
│   [▤] Inbox documents                                                                       │
│ TEMPLATES                                                                                   │
│   [▦] All templates                                                            NT          │
│ SETTINGS   (scrolls)                                                                        │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│ [↑][↓] Navigate  [↵] Open  [esc] Close                                         11 items    │ footer 40
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Backdrop**: the page behind is dimmed and blurred with a 3px blur: light rgba(15,23,42,0.4)
  (a grey veil), dark rgba(247,247,247,0.4) (a light veil). Unlike the app's other dialogs. [M]
  (Corrected after the first build: the spec first said white at 0.8.)
- **Dialog**: 620 × 560, radius 8, 1px border, a soft shadow, no padding (sections pad
  themselves). [M]
- **Search row**: 57 tall (56 + 1px bottom rule), padding 0 12px. A 16px search icon, then the
  input: 15px/22.5px, placeholder "Type a command or search..." in the muted colour, no border.
  At the right an "esc" key cap: 11px/16.5, padding 2px 6px, radius 5, 1px border, muted text,
  fill the accent at 50%. Clicking it closes. [M]
- **Chips row**: padding 10px 14px, 1px bottom rule. Chips 28 tall, padding 0 10px, radius 6,
  1px border, 13px/19.5 weight 500, a count after the label in weight 400. The current chip
  (All) has the accent fill and main text; the other is on the dialog fill with muted text. "All"
  shows every group; "Settings" only the Settings group. [M][R]
- **List**: 412 tall, scrolls, padding 2px 8px 8px. Group headings: uppercase, 11px/16.5
  weight 600, letter-spaced, muted, padding 8px 10px 4px. [M][S]
- **Rows**: 50 tall, padding 8px 10px, radius 8, 14px/20. Each row: a 34 × 34 icon tile (radius
  8, 1px border, dialog fill, 16px icon in muted), 12px gap, the label weight 500, then on the
  right an optional two-letter shortcut hint ("ND", 12/16 muted) and, on the highlighted row
  only, a 22 × 22 "↵" key cap (radius 5, 1px border). The first row is highlighted on open. [M][S]
- **Footer**: 40 tall, 1px top rule, padding 0 14px, 11–12px muted text with small key caps:
  "↑ ↓ Navigate", "↵ Open", "esc Close", and at the right "11 items" (or "2 results" while
  searching). [S][R]

### Rows (the demo's content) [R]

| Group     | Rows                                                                                         |
| --------- | -------------------------------------------------------------------------------------------- |
| Documents | All documents (ND), Draft documents, Completed documents, Pending documents, Inbox documents |
| Templates | All templates (NT)                                                                           |
| Settings  | Settings (NS), Profile, Password, Change language, Change theme                              |

Typing filters as you type. With text in the field, the groups become the matches: typing
"lease" shows **Documents**: "Studio lease renewal 2027" and **Templates**: "Model release
form", and the footer says "2 results". Matching ignores case and looks for the text anywhere in
the label. Keep the demo's search data fictional: the documents are those of the documents
table (Venue hire agreement – Saltmarsh Hall, Photography licence – Spring catalogue, Freelance
services contract – R. Achterberg, Workshop booking terms, Studio lease renewal 2027, Mutual NDA
– Copperleaf Labs, …) and the templates are "Venue hire agreement (template)", "Model release
form" and "Freelance onboarding pack". [R]

### Phone [S]

The dialog fills the width less 16px each side and keeps its sections; the shortcut hints and
the footer's "items" count stay.

## 3. Content model (neutral naming)

`CommandMenu({ open, onOpenChange, groups, onRun })`: `groups` is `{ id, label, scope, items:
{ id, label, icon, hint?, keywords? }[] }[]`; `onRun(id)` is called when a row runs. Unwired it
uses the demo content and opens on ⌘K.

## 4. States (what the captures show)

| State   | Variants           | What                                                         |
| ------- | ------------------ | ------------------------------------------------------------ |
| default | light, dark, phone | Just opened: empty field, All chip on, first row highlighted |
| filled  | light, dark        | "lease" typed: two results, the first highlighted            |

## 5. Keyboard and accessibility

The verify suite runs these on the kit. Documenso fails two; the kit must pass all eight.

| id                      | Must hold                                                                                                                                | Documenso            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `open-moves-focus`      | ⌘K (or Enter on the trigger) opens it and focus lands in the search field                                                                | passes               |
| `dialog-named`          | The dialog has an accessible name (for example "Search", via `aria-label` or a hidden title)                                             | fails                |
| `arrow-down-moves`      | Arrow Down moves the highlight to the next row (across group boundaries)                                                                 | passes               |
| `arrow-up-moves`        | Arrow Up moves it back                                                                                                                   | passes               |
| `highlight-announced`   | The field (`role="combobox"`) has `aria-activedescendant` set to the highlighted row's id; rows are `role="option"` with `aria-selected` | passes               |
| `enter-runs`            | Enter runs the highlighted row: fires `kesai:run` with its id, and closes the dialog                                                     | passes               |
| `escape-closes`         | Escape closes it                                                                                                                         | passes               |
| `escape-restores-focus` | After Escape, focus returns to the element that had it before opening                                                                    | fails (goes to body) |

Also: Tab from the field goes to the chips (they are buttons with `aria-pressed`) and focus
stays inside the dialog while open; Home/End are left to the field's caret. The esc key cap is
a button named "Close". Axe also flags Documenso for `nested-interactive` (a link inside each
option) and `color-contrast` on the muted key caps: the kit must have no axe violations in
light or dark, so make each row a single option (no link inside) and keep muted text at 4.5:1.

## 6. Measured values

### Light [M]

| Token            | Value                                   |
| ---------------- | --------------------------------------- |
| dialog fill      | #ffffff, 1px #e2e8f0                    |
| text             | #0f172a                                 |
| muted            | #64748b                                 |
| rules            | 1px #e2e8f0                             |
| accent (row hl.) | #f1f5f9                                 |
| icon tile        | #ffffff fill, 1px #e2e8f0               |
| key caps         | rgba(241,245,249,0.5) fill, 1px #e2e8f0 |

### Dark [M]

| Token         | Value                                |
| ------------- | ------------------------------------ |
| dialog fill   | #262626, 1px #474747                 |
| text          | #f7f7f7 (dialog body #e6e6e6)        |
| muted         | #d9d9d9                              |
| rules         | 1px #474747                          |
| row highlight | #474747 fill, label row text #a2e771 |
| current chip  | #3c3c3c fill, #f7f7f7 text           |
| icon tile     | #262626 fill, 1px #474747            |
| key caps      | rgba(60,60,60,0.5) fill, 1px #474747 |

Font: Inter (system sans fallback). Icons: 16px line icons (Lucide: search, file-text,
layout-template, settings, user, lock, languages, sun-moon, corner-down-left). Motion: fades
and scales in over 150ms.

## 7. Test hooks (required)

| Hook                             | On                                               |
| -------------------------------- | ------------------------------------------------ |
| `data-kesai-trigger`             | the demo's Search button that opens it           |
| `data-kesai-part="command-menu"` | the dialog                                       |
| `data-kesai-input`               | the search field                                 |
| `data-kesai-item`                | every row                                        |
| `data-highlighted`               | the highlighted row, only while it is            |
| `data-kesai-target="filled"`     | the search field, with `data-kesai-fill="lease"` |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) with the row id.

## 8. Demo

A plain page header strip (light #ffffff, dark #262626) with a 534 × 40 Search button at the
top centre showing a search icon, "Search" and a "⌘+K" cap, as in the captures, and the dialog
open over a dimmed page for every state. `?state=filled` types "lease".

## 9. Open questions

- Exact footer key-cap sizes are read from the screenshots.
