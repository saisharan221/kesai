# Documents table: clean-room spec (Documenso team documents list)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the team documents
page, viewport 1440x900 (phone 390x844). This spec describes what the part does and how it
looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x, phone 2x).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/documenso/documents.documents-table.<state>.<variant>.webp` (states default,
hover, focus, selected; variants light, dark, phone for default) and `documents.<variant>.webp`
(the page around it).

---

## 1. Purpose

The list of a team's documents. One row per document: a select checkbox, when it was created,
its title (a link to it), who sent it, the people it goes to as a stack of coloured initials, its
status, and the one action that fits the status (Edit a draft, Download a finished one) plus a
⋯ menu with the rest. Under the table: a count, a rows-per-page select and page buttons.
Selecting rows shows a floating bar of bulk actions.

The part is the table and its pager.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ frame 1216 wide, 1px border, radius 8 ───────────────────────────────────────────────────────┐
│ ☐  Created              Title                         Sender      Recipient   Status    Actions │ header 48 tall
├───────────────────────────────────────────────────────────────────────────────────────────────┤
│ ☐  12/7/2026, 4:56 AM   Venue hire agreement – …      Mara Quell  (JB)(IO)(SW)(TV)  ▯ Draft  [✎ Edit] ⋯ │ rows 73 tall
│ ☐  12/6/2026, 4:56 AM   Photography licence – …       Mara Quell  (JB)(TV)    ◷ Pending  ⋯        │
│ …                                                                                              │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
  Showing 8 results.                               Rows per page [10 ⌄]  Page 1 of 1  [«][‹][›][»]
```

- **Frame**: 1216 × 634 for 8 rows, 1px border, radius 8px, no fill. The table inside fills it
  (1214 wide). [M]
- **Header row**: 48 tall, 1px bottom rule. Header cells: padding 0 16px, 14px/20px weight 500,
  muted colour. The first column holds the select-all checkbox. [M]
- **Body rows**: 73 tall (72 + 1px bottom rule; the last row has none). Cells padding 16px
  (the checkbox cell 16px 0 16px 16px), 14px/20px. Hover: the row fills with the accent colour
  at 50% alpha; selected: the accent at full strength; both transition over 150ms. [M]
- **Columns** at 1440 wide, about: select 41, Created 174, Title 335, Sender 155, Recipient 161,
  Status 145, Actions the rest. [M][S]
- **Created**: locale date and time ("12/7/2026, 4:56 AM"), 14px weight 400. [S]
- **Title**: a link, 14px weight 500, main colour, no underline (underline on hover), truncated
  with an ellipsis when long. [M][S]
- **Recipient**: a stack of 40 × 40 circles with a 2px ring in the card colour (white light,
  #474747 dark), each overlapping the previous by about 12px, initials 14px weight 400 [M].
  The circle colour shows that person's progress [M][R]:

  | Progress                           | Fill    | Text    |
  | ---------------------------------- | ------- | ------- |
  | not sent yet (draft)               | #e6e5e2 | #52514a |
  | waiting to act                     | #fef08a | #a16207 |
  | opened                             | #d7e4f3 | #4764ae |
  | done (signed, or a copy recipient) | #e7f9da | #4d9619 |
  | rejected                           | #fecaca | #991b1b |

  The same colours in dark. The stack is one button; pressing it opens a small popover listing
  each person with their email and progress (not captured; keep it simple).
- **Status**: a 16px line icon then the word, 14px. Icons and colours: Draft = a document icon
  #eab308 (dark #fef08a); Pending = a clock #2563eb (dark #93c5fd); Completed = a circle with a
  tick #22c55e (dark #86efac); Rejected = a circle with an x #ef4444 (dark #fca5a5). [M]
- **Actions**: a primary button 128 × 40 (radius 6px, padding 8px 16px, 14px weight 500, fill
  #a2e771, text #162c07, a 16px icon then 8px gap) when the status has a main action (Draft →
  "Edit" with a pen-in-square icon; Completed or Rejected → "Download" with a download icon);
  then 16px gap and the ⋯ button (a 20 × 20 horizontal-dots icon, no fill). Rows with no main
  action (Pending, when the viewer is only the sender) show only the ⋯, at the start of the
  cell. [M][S]
- **Row menu** (⋯): a dropdown menu. Keep it short in the kit: Edit, Download, Duplicate, a
  separator, Delete. (Its full look is a separate part.)
- **Pager**: 32 tall, padding 0 8px, 32px below the frame (16px between wrapped lines). Left: "Showing 8 results." in the
  muted colour, 14px. Right: "Rows per page" (14px weight 500) and a 70 × 32 select (1px border,
  radius 6px, padding 8px 12px) showing 10, then "Page 1 of 1" (14px weight 500), then four
  32 × 32 outline icon buttons (radius 6px): first, previous, next, last (« ‹ › »), disabled
  (50% opacity) when there is nowhere to go. [M][S]
- **Bulk bar** (selected state): fixed near the bottom of the viewport, centred, about 760 × 44,
  radius 8px, 1px border, a soft shadow, card fill. Contents: a green count badge ("2") then
  "selected", a divider, Move, Download, Cancel, Delete (Delete in red), a divider, and a ×
  close. Each action has a 16px icon, 14px text. It may overlap the pager (Documenso's does). [S]

### Phone (390 wide) [S]

The frame keeps its border and radius and the table scrolls sideways inside it; only the
select, Created and part of Title are visible. Row height grows to about 93 (the date wraps).
The pager wraps: "Showing 8 results." and "Rows per page [10]" on one line, then "Page 1 of 1"
with only the previous and next buttons.

## 3. Content model (neutral naming)

- `documents`: `{ id, createdAt, title, href, sender, recipients: { name, email, initials,
  progress }[], status }[]`, with `status` one of `draft`, `pending`, `completed`, `rejected`.
- `onAction(id, action)`, `onBulk(action, ids)`.
- `pageSize` (default 10), pagination over the given rows.
- Default data (fictional; dates fixed, oldest last):

  | Created             | Title                                       | Recipients (initials, progress) | Status    |
  | ------------------- | ------------------------------------------- | ------------------------------- | --------- |
  | 12/7/2026, 4:56 AM  | Venue hire agreement – Saltmarsh Hall       | JB, IO, SW not sent; TV done    | Draft     |
  | 12/6/2026, 4:56 AM  | Photography licence – Spring catalogue      | JB waiting; TV done             | Pending   |
  | 12/4/2026, 4:56 AM  | Freelance services contract – R. Achterberg | RA, SW opened                   | Pending   |
  | 12/3/2026, 4:56 AM  | Workshop booking terms                      | NF not sent                     | Draft     |
  | 12/1/2026, 4:56 AM  | Studio lease renewal 2027                   | IO rejected                     | Rejected  |
  | 11/28/2026, 4:56 AM | Mutual NDA – Copperleaf Labs                | OP, SW done                     | Completed |
  | 11/25/2026, 4:56 AM | Equipment loan form – lighting kit          | NF done                         | Completed |
  | 11/23/2026, 4:56 AM | Catering quote acceptance                   | OP waiting; JB opened           | Pending   |

  Sender is "Mara Quell" on every row. Names behind the initials: JB Jonah Bramwell, IO Ines
  Okafor-Lind, SW Sam Whitlock, TV Tess Varga, RA Rui Achterberg, NF Nadia Ferreira-Holm, OP Odile
  Penhallow.

## 4. States (what the captures show)

| State    | Variants           | What                                                                                                     |
| -------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| default  | light, dark, phone | The eight rows above, nothing selected                                                                   |
| hover    | light, dark        | Pointer over the second row: it takes the 50% accent fill                                                |
| focus    | light, dark        | Keyboard focus on the first title link: a 2px ring (#a2e771 offset or the main colour as in the capture) |
| selected | light, dark        | First two rows ticked: green checkboxes, accent fill, the bulk bar shows "2 selected"                    |

## 5. Keyboard and accessibility

Each check below is run by the verify suite on the kit. Documenso fails three of them; the kit
must pass all of them.

| id                      | Must hold                                                                                                                        | Documenso                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `tbl-headers`           | A real `<table>` with one `<th>` per column, each with text or a control with an accessible name (the select-all box)            | passes                         |
| `tbl-select-named`      | The select-all and each row checkbox (`role="checkbox"`) have accessible names ("Select all", "Select row")                      | passes                         |
| `tbl-select-space`      | Space on a row checkbox sets its `aria-checked="true"`, and the select-all box then has `aria-checked="mixed"`                   | fails (select-all stays false) |
| `tbl-title-link`        | Each title is an `<a href>` Tab reaches; Enter on it navigates (the demo may use `#doc-<id>` hrefs: the URL must change)         | passes                         |
| `tbl-recipients-named`  | The recipient stack button's accessible name includes the people's names, e.g. "Recipients: Jonah Bramwell, Ines Okafor-Lind, …" | fails (reads "JB IO SW TV")    |
| `tbl-row-menu-named`    | Every ⋯ button has an accessible name ("More actions for Venue hire agreement – Saltmarsh Hall")                                 | fails (icon only)              |
| `tbl-row-menu-keyboard` | Enter on a ⋯ opens a `role="menu"` with focus inside it; Escape closes it and focus returns to the ⋯                             | passes                         |
| `tbl-pager-named`       | Every pager button has an accessible name ("Go to first page", …) and the rows-per-page select is labelled                       | passes                         |
| `focus-visible`         | Every Tab stop inside the part shows an outline or box-shadow ring                                                               | passes                         |

Also no axe violations in light or dark. Documenso has two: `button-name` (the ⋯ buttons) and
`color-contrast` (the initials on some fills, for example the green #4d9619 on #e7f9da and the
yellow #a16207 on #fef08a). Darken the initials as little as needed to reach 4.5:1 and note it.

The checks find things by these selectors, so use them: the part's `table`, `tbody tr`, the
title as the row's link whose href contains `/documents/` or `#doc-` (the only link in the row
apart from the Edit/Download button), checkboxes as `[role="checkbox"]` (header one in
`thead`), the recipient stack as the button inside the 5th cell, and the ⋯ as the last button
in the row.

## 6. Measured values

### Light [M]

| Token           | Value                                                                              |
| --------------- | ---------------------------------------------------------------------------------- |
| text            | #0f172a                                                                            |
| muted text      | #64748b                                                                            |
| frame and rules | 1px #e2e8f0, frame radius 8                                                        |
| row hover       | rgba(241,245,249,0.5)                                                              |
| row selected    | #f1f5f9                                                                            |
| checkbox        | 16px, radius 4, 1px #e2e8f0 on #ffffff; checked #a2e771 fill and border, dark tick |
| primary action  | #a2e771 fill, #162c07 text, radius 6                                               |
| pager buttons   | outline 1px #e2e8f0, radius 6                                                      |
| avatar ring     | 2px #ffffff                                                                        |

### Dark [M]

| Token           | Value                                    |
| --------------- | ---------------------------------------- |
| page            | #262626                                  |
| text            | #f7f7f7                                  |
| muted text      | #d9d9d9                                  |
| frame and rules | 1px #474747                              |
| row hover       | rgba(60,60,60,0.5)                       |
| row selected    | #3c3c3c                                  |
| checkbox        | 1px #474747 on #262626; checked as light |
| primary action  | as light                                 |
| avatar ring     | 2px #474747                              |

Font: Inter (system sans fallback). Icons: 16px line icons (Lucide has all of them).

## 7. Test hooks (required)

| Hook                                | On                                                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `data-kesai-part="documents-table"` | the wrapper around the frame and the pager                                                                                 |
| `data-kesai-item`                   | each body row                                                                                                              |
| `data-kesai-target`                 | state targets: the second row gets `hover`, the first title link gets `focus`, the first two row checkboxes get `selected` |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) when a row action or
bulk action is chosen, with the action name as `value`.

## 8. Demo

The table on the page background (light #ffffff, dark #262626), 1216 wide at 1440, with about
112px to the left like the page around it, and a "Documents" heading above it is optional. The
`selected` state ticks the first two rows with the pointer.

## 9. Open questions

- The bulk bar's exact size and shadow are read from the screenshots.
- The progress meaning of each avatar colour is inferred from the seeded data.
