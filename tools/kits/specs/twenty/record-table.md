# Record table: clean-room spec (Twenty, spreadsheet-style list view)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies → All Companies, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are given as the browser reported them (Display-P3). Use them as `color(display-p3 r g b)` or as the sRGB hex beside them.

---

## 1. What it is

A dense, spreadsheet-like table of records with these parts:

- a checkbox column with select-all
- one column per field, each header with a field-type icon
- the record's name as a small link chip with a letter avatar
- typed cells (link pills, "created by" with a source icon, relative dates, plain text)
- an **Add New** row
- a footer that aggregates each column ("Count all 12", "Empty of Linkedin 100%")

Clicking a cell gives it a soft-focus outline, and arrow keys move that outline from cell to cell.

## 2. Box and placement [R]

The table's root fills the content area to the right of a 220px sidebar and below the view bar:

- x 221 to 1439, y 88 to 900: **1218×812** on a 1440×900 page.
- It runs to the bottom of the viewport. Below the footer the area is empty page background.
- The scored crop is exactly this box, so the demo must place the table there: sidebar column 0–220, page top bar 0–48, view bar 48–88.

Phone (390×844): the table root is 390 wide and about 749 tall, starting at about y 95. Columns overflow to the right and scroll horizontally. Match `companies.record-table.default.phone.webp`.

## 3. Columns, left to right [R]

| x    | width | Header                                | Header icon (Tabler set, MIT) | Body content                                   |
| ---- | ----- | ------------------------------------- | ----------------------------- | ---------------------------------------------- |
| 221  | 12    | (gutter, empty)                       |                               |                                                |
| 233  | 28    | checkbox                              |                               | row checkbox                                   |
| 261  | 180   | Name                                  | building-skyscraper           | record chip (avatar + name), a link            |
| 441  | 104   | Domain Name (truncates to "Domain …") | link                          | pill with the domain, truncated ("lumen-har…") |
| 545  | 150   | Created by                            | creative-commons-sa           | "API" glyph + "Kesai seed"                     |
| 695  | 150   | Account Owner                         | user-circle                   | empty                                          |
| 845  | 150   | Creation date                         | calendar                      | "about 9 hours ago" (relative)                 |
| 995  | 170   | Linkedin                              | brand-linkedin                | empty                                          |
| 1165 | 170   | Address                               | map                           | city                                           |
| 1335 | 32    | "+" (add column)                      | plus                          | empty                                          |
| 1367 | rest  | (filler)                              |                               |                                                |

The widths include each cell's 1px right border. Header and body cells line up exactly.

Data rows, top to bottom. Each is name, then domain, then city; letter = avatar letter.

| #   | Letter | Name                 | Domain                     | City       |
| --- | ------ | -------------------- | -------------------------- | ---------- |
| 1   | L      | Lumen Harbor Bank    | lumen-harbor.example       | Luxembourg |
| 2   | A      | Aurora Kiln Ceramics | aurora-kiln.example        | Aarhus     |
| 3   | P      | Pinecrest Learning   | pinecrest-learning.example | Ghent      |
| 4   | S      | Saffron Lane Retail  | saffron-lane.example       | Milan      |
| 5   | I      | Ironbark Security    | ironbark-sec.example       | Tallinn    |
| 6   | T      | Tidewater Studio     | tidewater-studio.example   | Galway     |
| 7   | Q      | Quartzline Energy    | quartzline.example         | Porto      |
| 8   | M      | Marigold Health      | marigold-health.example    | Leeds      |
| 9   | H      | Halcyon Freight      | halcyon-freight.example    | Hamburg    |
| 10  | C      | Copperleaf Foods     | copperleaf-foods.example   | Lyon       |
| 11  | B      | Bluefjord Analytics  | bluefjord.example          | Bergen     |
| 12  | N      | Northwind Robotics   | northwind-robotics.example | Rotterdam  |

These are fictional seed companies (reserved `.example` domains). Every row has Created by "Kesai seed" and Creation date "about 9 hours ago". The domain pill links to `https://<domain>`.

## 4. Rows and cells [R]

- **Header row:** 33px tall (32 plus a 1px bottom border), background `#ffffff` (dark `#171717`).
  - Header cell: padding 0 8px, gap 4px, a 16×16 icon, then the label. 13px, weight 500, `#999999` (dark `#818181`).
  - Vertical 1px right borders in `#f1f1f1` (dark `#1d1d1d`) between field columns, plus a 1px bottom border of the same colour.
  - The label truncates with an ellipsis.
- **Body row:** 33px tall (32 plus a 1px bottom border `#f1f1f1` / dark `#1d1d1d`).
  - Field cells have the same 1px right border. The gutter and checkbox cells have no right border.
  - Cell background `#ffffff` (dark `#171717`).
  - Content is centred vertically with 8px left padding. Text is 13px, weight 400, `#333333` (dark `#ebebeb`).
- **Record chip** (Name column):
  - An inline link, 20px tall, padding 4px, gap 4px, radius 4px, background `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`), text `#333333`, no underline. It sits 8px from the cell's left edge.
  - Inside it a 14×14 square avatar, radius 4px, with the record's first letter at 10px, weight 500, centred.
  - Avatar colours are picked per record from a pastel set (light background / dark foreground):

    | Letters | Light bg              | Light fg              | Dark bg               | Dark fg               |
    | ------- | --------------------- | --------------------- | --------------------- | --------------------- |
    | L, M    | p3(0.914 0.904 0.865) | p3(0.227 0.209 0.173) | p3(0.177 0.17 0.152)  | p3(0.906 0.887 0.855) |
    | A, T    | p3(0.821 0.941 0.959) | p3(0.108 0.232 0.277) | p3(0.063 0.216 0.277) | p3(0.757 0.919 0.962) |
    | P       | p3(0.819 0.951 0.916) | p3(0.136 0.259 0.236) | p3(0.068 0.224 0.22)  | p3(0.807 0.955 0.887) |
    | S, N    | p3(0.963 0.867 0.932) | p3(0.363 0.101 0.279) | p3(0.271 0.095 0.231) | p3(0.964 0.826 0.912) |
    | I, B    | p3(0.945 0.945 0.945) | p3(0.2 0.2 0.2)       | p3(0.114 0.114 0.114) | p3(0.922 0.922 0.922) |
    | Q       | p3(0.842 0.937 0.977) | p3(0.145 0.241 0.329) | p3(0.106 0.207 0.323) | p3(0.799 0.947 0.993) |
    | H       | p3(0.992 0.953 0.627) | p3(0.271 0.233 0.137) | p3(0.209 0.169 0)     | p3(0.959 0.934 0.731) |
    | C       | p3(0.937 0.888 0.981) | p3(0.234 0.132 0.363) | p3(0.224 0.137 0.297) | p3(0.913 0.854 0.971) |

- **Domain pill:** inline, 20px tall, padding 4px 8px, gap 4px, radius 999px, 1px border `#d6d6d6`, background `color(display-p3 0 0 0 / 0.02)`. Text 13px `#333333`, truncated with an ellipsis to the cell width.
- **Created by:** an "API" glyph (Tabler `api`, 14px, primary text colour), 4px gap, then "Kesai seed".
- **Add New row:** 32px. A "+" icon (16px, light grey, seen in the screenshots) in the checkbox column, and "Add New" in the Name column at 8px padding, 13px, `#999999` (dark `#818181`). No borders. It is a button that would add a record; in the demo it fires `kesai:run` with `{ value: "add" }`.
- **Footer row:** 32px, no top border.
  - Each field cell shows, left-aligned at 8px padding: a label in `#999999` at 13px weight 500, then a 4px gap, then the value in `#333333` weight 500.
  - Values: Name "Calculate" with a chevron-down at the cell's right; Domain "Count all 12"; Created by, Account Owner and Creation date empty; Linkedin "Empty of Linkedin 100%"; Address "Not empty of Addre…" (truncated) "12".
  - Footer cells are buttons in the product; in the demo they can be static.

## 5. Interaction states (the captures to match)

Screenshots: `tools/sites/content/twenty/companies.record-table.<state>.<light|dark|phone>.webp` (whole page at 1.5×). Boxes are in `content/twenty/site.json`.

| State                        | How                                                 | What changes                                                                                                                                                                                                          |
| ---------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| default (light, dark, phone) | Loaded                                              | As above                                                                                                                                                                                                              |
| hover (light, dark)          | Pointer over the **third** row's name chip          | That row's cells get background `color(display-p3 0 0 0 / 0.039)` light / `color(display-p3 1 1 1 / 0.059)` dark. The row's avatar keeps its colour. The hovered cell also shows the hover frame (below).             |
| selected (light, dark)       | The first two rows' checkboxes clicked              | Those rows' cells get background p3(0.971 0.977 0.998) light / p3(0.081 0.089 0.144) dark, a faint accent tint. Their checkboxes are checked. The header checkbox shows **indeterminate** (accent fill, white minus). |
| focus (light, dark)          | Click "Aarhus" (row 2, Address), Escape, Arrow Left | Soft focus on row 2's **Linkedin** cell. The Address cell, clicked last, still shows the hover frame with its pencil button.                                                                                          |

**Checkbox:**

- The hit box is 24×24 with 5px padding, so the visible square is 12×12. It has a 1px border in the primary text colour and radius 4px; unchecked, the background is transparent.
- **Checked:** accent fill `#3e63dd` with a white check (Tabler `check`, stroke 2). **Indeterminate:** the same fill with a white horizontal bar.
- Look at the selected screenshot for the exact size.

**Hover frame** (a cell under the pointer, or the last clicked editable cell):

- A 1px outline `color(display-p3 0.8 0.8 0.8)` (dark p3(0.298 0.298 0.298)) with radius 8px, over a background of `#ffffff` (dark `#171717`) covering the cell's full 169×32 area.
- Editable cells show a 20×20 pencil button at the right edge: radius 5px, transparent, 1px transparent border, icon `#666666` (dark `#b3b3b3`).

**Soft-focus frame** (keyboard focus on a cell):

- A 1px outline in the light accent, p3(0.569 0.639 0.916) light / p3(0.285 0.362 0.674) dark, radius 8px.
- Background `#ffffff` (dark `#171717`) over the cell's full area.
- No pencil unless the cell is also hovered.

## 6. Behaviour

### 6.1 Selection [R]

- Clicking a row checkbox, or pressing Space on it, toggles that row.
- The header checkbox selects every row, or clears them when all are selected. It shows indeterminate when some rows are selected.
- Row and header checkboxes are in the Tab order.

### 6.2 Cell focus and arrows [R]

- Clicking an editable cell (Address, Domain, …) puts that cell in edit mode in the product: an inline input opens over it.
  - For the rebuild, editing is optional. A click must at least soft-focus the cell.
  - Escape leaves edit mode and keeps the cell soft-focused.
  - Escape on a soft-focused cell that isn't editing also keeps it focused; it doesn't clear focus.
- With a cell soft-focused, **Arrow Left/Right/Up/Down** move the soft focus to the neighbouring cell. Movement stops at the edges and skips the checkbox and gutter columns.
- Enter on a soft-focused cell would start editing; optional.
- The record chip link navigates to the record. In the demo it is an `<a href="#company-…">` that fires `kesai:run` on click and doesn't navigate.

### 6.3 Tab order [R]

Tab goes through:

1. the header checkbox
2. each header (they are buttons that open a column menu; in the rebuild they can be plain headers or buttons)
3. then, in each row, the row checkbox and the record chip link

Every record chip link must be reachable by Tab.

## 7. Accessibility: what the rebuild must do

The verifier runs these on the rebuild and on the product. The product fails two (✗), and the rebuild must pass all.

| Check               | Product                     | Rebuild must                                                                                                                                                                                   |
| ------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| rows-are-a-table    | ✗ divs only                 | Expose table semantics: `role="grid"` (or a real `<table>`) with `role="row"` rows, `role="columnheader"` headers and `role="gridcell"` cells. A `<table>` with `<th scope="col">` also passes |
| select-all          | ✓                           | A checkbox named "Select all rows" (`aria-label`) that checks every row                                                                                                                        |
| row-checkbox-named  | ✗ every row is "Select row" | Name each row's checkbox after its record: `aria-label="Select Lumen Harbor Bank"`                                                                                                             |
| checkbox-space      | ✓                           | Row checkboxes are focusable; Space toggles them. Native `<input type="checkbox">` or `role="checkbox"` with `aria-checked`                                                                    |
| cell-arrows         | ✓                           | With a cell focused (see §8 for the start), Arrow Left and Arrow Down move the focused cell                                                                                                    |
| row-links-reachable | ✓                           | Tab reaches every record link. If you use a grid with a roving tabindex, keep the record links and checkboxes in the Tab order anyway (tabindex 0), as the product does                        |

**axe**, scoped to the table: the product has three violations (aria-command-name, color-contrast, nested-interactive). The rebuild must have **zero**:

- Every control is named.
- No button inside a link or a focusable cell around a focusable link. If cells are focusable, give the link `tabindex` 0 and keep the cell non-interactive (`tabindex="-1"` and no role="button").
- Every text meets 4.5:1. The product's light grey text (header labels at `#999999` on white is 2.85:1, "Add New", footer labels) fails. Darken those to about `#6e6e6e` (dark `#8f8f8f`) and record it in the kit's theme note. Single-character text (the avatars) is ignored.

## 8. Kit conventions (how the verifier finds things)

- The table has no trigger: it is a standing part. Don't put `data-kesai-trigger` anywhere on the page.
- `data-kesai-part` on the table's root (the 1218×812 box).
- `data-kesai-item` on every body cell (field cells; the checkbox and gutter cells may carry it too, but the soft-focus frame only lands on field cells).
- Soft focus: `data-highlighted` on the focused cell (and/or real DOM focus on it).
- `data-kesai-focus-cell` on the root, set to `{"click":"text=Aarhus","keys":["Escape","ArrowLeft"]}`. That is how the verifier reproduces the captured focus state on the kit: click the Aarhus cell, Escape, Arrow Left. So this sequence must leave the Linkedin cell of row 2 soft-focused.
- Checkboxes: the select-all one named "Select all rows"; each row's named after its record.
- The demo page, `tools/kits/proof/app/demos/twenty-record-table.tsx`, must:
  - draw a plain page around the table (a 220px left column of the page background `#f1f1f1` / dark `#1d1d1d`, a 48px top bar, and a 40px view bar reading "All Companies · 12"), so the table lands at x 221, y 88.
  - support `?embed`, `&theme=dark`, `&bare` and `&host`.
  - post the proof app's "ready" message (see the other demos).
