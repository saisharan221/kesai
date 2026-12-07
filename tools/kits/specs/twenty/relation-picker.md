# Relation picker: clean-room spec (Twenty, record table cell)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, People list page, viewport 1440×900. No phone capture (see §3).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

How each value was obtained:

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are given as the browser reported them. Most are Display-P3, which you can use directly in CSS as `color(display-p3 r g b)`. For the greys the sRGB hex is beside them (0.2 → `#333333`, 0.4 → `#666666`, 0.506 → `#818181`, 0.6 → `#999999`, 0.702 → `#b3b3b3`, 0.922 → `#ebebeb`, 0.945 → `#f1f1f1`).

---

## 1. What it is

The picker answers "which company does this person work for?". It is the editor of a relation cell in a record table: a search field, a "No Company" row, the companies (the current one checked), and an "Add New" action at the foot. Choosing a row links that company to the person and saves at once.

- **Opens from** the Company cell of a table row. A person puts keyboard focus on a cell (the table's soft focus, a blue frame round the cell) and presses Enter. A click on a cell's company chip opens that company's record instead, so the keyboard is the main way in. [R]
- **Position.** It opens over the cell, not below it: the panel's top-left corner is 3px left of and 1px above the cell's. On the 1440×900 page the cell is at x 771, y 121, 149×32; the panel at x 768, y 120, 202×256 including its border. The panel is wider than the cell and covers the cells to its right. [R]
- **Non-modal.** No backdrop; the table stays visible and shows through the panel. A click outside closes it. [R]

### 1.1 The cell (trigger) [R]

The demo needs the cell because the picker opens from it.

- Soft-focused cell: background white (dark: the dark table background), radius 8px, a 1px solid outline `color(display-p3 0.569 0.639 0.916)` (about `#91a3ea`) plus an inset bottom line of the same colour (`inset 0 1px 0 0`). It keeps this frame while the picker is open and after it closes.
- The cell shows the current company as a chip: a 14px square letter avatar and the name (13px, `#333333`).

## 2. Anatomy (top to bottom), 200px wide inside

```
┌ panel: 202×256 incl. 1px border, radius 8, translucent + blur ┐
│ SEARCH 36h   Search                                            │
├ separator 1px ─────────────────────────────────────────────────┤
│ LIST (scrolls, 176h; padding 4, rows 32h, gap 2)               │
│   ROW  [⊘] No Company                                          │
│   ROW  [L] Lumen Harbor Bank                               [✓] │
│   ROW  [T] Tidewater Studio                                    │
│   ROW  [H] Halcyon Freight                                     │
│   ROW  [A] Aurora Kiln Ceramics                                │
│   … (the rest scroll)                                          │
├ separator 1px ─────────────────────────────────────────────────┤
│ FOOTER 40h (padding 4)                                         │
│   ROW  [+] Add New                                             │
└────────────────────────────────────────────────────────────────┘
```

The list shows about five rows (176px). The search and the footer stay put while it scrolls. [R]

### 2.1 Panel surface [R]

| Property        | Light                                                                         | Dark                                                            |
| --------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Size            | 202×256 including the 1px border (200×254 inside)                             | same                                                            |
| Background      | `color(display-p3 1 1 1 / 0.5)`                                               | `color(display-p3 0 0 0 / 0.5)`                                 |
| Backdrop filter | `blur(12px) saturate(2) contrast(0.5) brightness(1.3)`                        | `blur(12px) saturate(2) contrast(1) brightness(1.3)`            |
| Border          | 1px solid `color(display-p3 0.922 0.922 0.922)` (#ebebeb)                     | 1px solid `color(display-p3 0.133 0.133 0.133)` (#222222)       |
| Radius          | **8px**                                                                       | 8px                                                             |
| Shadow          | `2px 4px 16px 0 rgba(0,0,0,0.161), 0 2px 4px 0 rgba(0,0,0,0.078)`             | `2px 4px 16px 0 rgba(0,0,0,0.16), 0 2px 4px 0 rgba(0,0,0,0.08)` |
| Text            | Inter, sans-serif, 13px, weight 400, `#333333`                                | `#ebebeb`                                                       |
| Open motion     | none: it appears at once                                                      | same                                                            |

The table shows through it, blurred: in the captures the company of a row further down ("Quartzline Energy") is faintly visible under "Add New". Keep the translucency and the blur.

### 2.2 Search field [R]

- Container 200×36, padding 8px 0. The input is 200×16 with padding 0 8px, 13px, weight 400, `#333333` (dark `#ebebeb`); no border, background or focus ring (only the caret).
- Placeholder "Search" in `#b3b3b3` (dark `#666666`).
- **Focus is here when the picker opens.**
- The product gives it no accessible name except the placeholder. The rebuild adds one (§5).
- Below it a 1px separator, `#f1f1f1` (dark `color(display-p3 0.114 0.114 0.114)`, #1d1d1d).

### 2.3 List and rows [R]

- Scroll area 200×176, overflow auto. Inside: padding 4px, rows 2px apart.
- **Row:** 192×32, padding 0 4px, items centred, gap 8px, radius 12px. Text 13px, weight 400, `#666666` (dark `#b3b3b3`); the label truncates with an ellipsis.
- **Leading icon (16×16):**
  - "No Company": a line icon of a circle with a diagonal slash (stroke 1.6, `currentColor`).
  - A company: a 16×16 square **letter avatar**, radius 4px, the company's first letter centred at 12px, weight 500, in a tinted square (colours in §2.5).
- **Check mark:** the current company has a 16×16 check icon (stroke 2, `currentColor`) at the row's right end, 4px in from its right edge (the row's padding): x 945 for a row at x 773. Only one row has it.
- **Highlighted row** (keyboard highlight, pointer hover, or the first match while typing): background `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`). No outline. The background changes over 75ms.
- The checked row looks like any other row apart from the check mark: no tint, no bold.

### 2.4 Footer [R]

- A 1px separator (as in §2.2), then a 40px area with padding 4px holding one row like the others: a 16px plus icon (stroke 2) and "Add New", `#666666` (dark `#b3b3b3`).
- In the product, "Add New" opens a way to create a company. The rebuild only needs the row; choosing it fires `kesai:run` with value `"add-new"` (§4.4).

### 2.5 Company rows and avatar colours [R]

Order as the product lists them (No Company first, then the current company, then the rest):

| #   | Row                  | Avatar background light          | Avatar letter light              | Avatar background dark           | Avatar letter dark               |
| --- | -------------------- | -------------------------------- | -------------------------------- | -------------------------------- | -------------------------------- |
| 1   | No Company           | (slash icon)                     |                                  |                                  |                                  |
| 2   | Lumen Harbor Bank ✓  | `p3(0.914 0.904 0.865)` sand     | `p3(0.227 0.209 0.173)`          | `p3(0.177 0.17 0.152)`           | `p3(0.906 0.887 0.855)`          |
| 3   | Tidewater Studio     | `p3(0.821 0.941 0.959)` cyan     | `p3(0.108 0.232 0.277)`          | `p3(0.063 0.216 0.277)`          | `p3(0.757 0.919 0.962)`          |
| 4   | Halcyon Freight      | `p3(0.992 0.953 0.627)` yellow   | `p3(0.271 0.233 0.137)`          | `p3(0.209 0.169 0)`              | `p3(0.959 0.934 0.731)`          |
| 5   | Aurora Kiln Ceramics | `p3(0.821 0.941 0.959)` cyan     | `p3(0.108 0.232 0.277)`          | `p3(0.063 0.216 0.277)`          | `p3(0.757 0.919 0.962)`          |
| 6   | Northwind Robotics   | `p3(0.963 0.867 0.932)` pink     | `p3(0.363 0.101 0.279)`          | `p3(0.271 0.095 0.231)`          | `p3(0.964 0.826 0.912)`          |
| 7   | Quartzline Energy    | `p3(0.842 0.937 0.977)` sky      | `p3(0.145 0.241 0.329)`          | `p3(0.106 0.207 0.323)`          | `p3(0.799 0.947 0.993)`          |
| 8   | Bluefjord Analytics  | `p3(0.945 0.945 0.945)` grey     | `p3(0.2 0.2 0.2)`                | `p3(0.114 0.114 0.114)`          | `p3(0.922 0.922 0.922)`          |
| 9   | Pinecrest Learning   | `p3(0.819 0.951 0.916)` mint     | `p3(0.136 0.259 0.236)`          | `p3(0.068 0.224 0.22)`           | `p3(0.807 0.955 0.887)`          |
| 10  | Ironbark Security    | `p3(0.945 0.945 0.945)` grey     | `p3(0.2 0.2 0.2)`                | `p3(0.114 0.114 0.114)`          | `p3(0.922 0.922 0.922)`          |
| 11  | Saffron Lane Retail  | `p3(0.963 0.867 0.932)` pink     | `p3(0.363 0.101 0.279)`          | `p3(0.271 0.095 0.231)`          | `p3(0.964 0.826 0.912)`          |
| 12  | Marigold Health      | `p3(0.914 0.904 0.865)` sand     | `p3(0.227 0.209 0.173)`          | `p3(0.177 0.17 0.152)`           | `p3(0.906 0.887 0.855)`          |
| 13  | Copperleaf Foods     | `p3(0.937 0.888 0.981)` violet   | `p3(0.234 0.132 0.363)`          | `p3(0.224 0.137 0.297)`          | `p3(0.913 0.854 0.971)`          |

`p3(…)` is shorthand for `color(display-p3 …)`. The colour is picked per company from a small fixed palette; a stable hash of the name into eight tints is fine, as long as these twelve companies get the colours above.

Icons: the Tabler set (MIT) has these shapes as "forbid", "check" and "plus"; any set with the same shapes will do.

## 3. States (the captures to match)

Screenshots: `tools/sites/content/twenty/people.relation-picker.<state>.<light|dark>.webp`, whole-page at 1.5×. The part's box is in `content/twenty/site.json` under the `people` screen, `parts[slug=relation-picker].states[].box`.

| State                | How it was reached                                  | Looks like                                                                                                   |
| -------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| default (light, dark) | Enter on the first row's (Nadia Brannstrom) Company cell | Search focused and empty; Lumen Harbor Bank checked; **no row highlighted**; panel 200×254 inside             |
| hover (light, dark)  | Pointer over the **fourth** row (Halcyon Freight)   | Halcyon Freight tinted                                                                                       |
| focus (light, dark)  | Opened, then Arrow Down twice                       | The tint on the **second** row, Lumen Harbor Bank (the checked one); focus still in the search                |
| filled (light, dark) | "cop" typed                                         | No Company, then Copperleaf Foods, **tinted** (the first match is highlighted); list 74px; panel 200×152      |
| empty (light, dark)  | "zzz" typed                                         | No Company, then a grey line "No records found" (no icon), then the footer; list 74px; panel 200×152          |

The phone is not captured: on a 390px screen the Company column is off to the right of the table, out of view.

Other states:

- **Loading.** The companies are fetched when the picker opens. For a moment the list shows grey skeleton rows. The captures wait past them. The rebuild may show the list at once (the data is local).
- **Selected.** Shown in default: the check on the current company.
- **Disabled.** A read-only field opens no picker.

## 4. Behaviour

### 4.1 Opening [R]

- Enter on the soft-focused Company cell opens the picker with focus in the search. No row is highlighted.
- Reopening starts with an empty search.

### 4.2 Keyboard while open [R]

The product keeps **DOM focus in the search** and moves a visual highlight over the rows.

- **Arrow Down**: from no highlight, highlights the first row (No Company); then the next. The list scrolls to keep the highlighted row in view. On the last company it stops: no wrap, and "Add New" is not reached by arrows.
- **Arrow Up**: the previous row. With no highlight yet it highlights the first row. On the first row it stays.
- **Home, End, Page Up, Page Down** do nothing.
- **Enter** chooses the highlighted row (§4.4). With no row highlighted, Enter does nothing.
- **Typing** filters (§4.3).
- **Escape** closes the picker without a change. The cell keeps its soft-focus frame, and Enter reopens it. In the product DOM focus drops to the page body; the rebuild returns it to the cell (§5).
- **Tab** moves DOM focus out of the search onto the "No Company" row (every row is a button in the Tab order). The rebuild should keep the rows out of the Tab order (§5).

### 4.3 Filtering [R]

- Case-insensitive, matches anywhere in the company name ("cop" → Copperleaf Foods). "No Company" always stays at the top.
- The product searches on the server, so the list updates a moment after typing stops. The rebuild may filter as you type.
- While a search is active, the first company that matches is highlighted, and Enter in the search chooses it.
- With no match: "No Company", then the line "No records found" (13px, weight 400, `#999999`, dark `#818181`; 32px tall, padding 0 4px, text from x+8), then the footer.

### 4.4 Choosing

- **Product:** links the chosen company to the person (or unlinks it for "No Company") and saves at once, closes the picker, and the cell shows the new company.
- **Rebuild:** choosing a row must
  1. dispatch `new CustomEvent("kesai:run", { detail: { value: companyId } })` on `document` (`value: null` for No Company, `"add-new"` for Add New) and call an `onSelect(company | null)` prop;
  2. close the picker, update the cell to show the choice, and return focus to the cell.
- Nothing is saved anywhere: the demo keeps the choice in memory.

## 5. Accessibility: what the rebuild must do

The verifier runs these checks on the rebuild and on the product. The product passes six of ten.

| Check                 | Product                                                 | Rebuild must                                                                                                                                     |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| open-focuses-input    | ✓                                                       | Enter on the focused cell opens the picker with focus in the search                                                                              |
| search-labelled       | ✗ placeholder only                                      | Give the search an accessible name, e.g. `aria-label="Search companies"`                                                                          |
| type-filters          | ✓                                                       | Typing narrows the rows                                                                                                                          |
| arrows-browse         | ✓                                                       | Arrow Down highlights the first row, Down again the next, Up comes back (§4.2)                                                                    |
| current-marked        | ✓ (`aria-selected` on the current company)              | The current company's option has `aria-selected="true"`; no other option does                                                                    |
| highlight-announced   | ✗ visual only                                           | The search is a combobox: `aria-activedescendant` on it points at the highlighted option's `id` (keep DOM focus in the search)                    |
| enter-runs            | ✓ (saves)                                               | Enter on the highlighted row fires `kesai:run` (§4.4)                                                                                            |
| empty-announced       | ✗ "No records found" is shown but not announced         | Put the "No records found" line in a `role="status"` region (empty when there are matches)                                                       |
| escape-closes         | ✓                                                       | Escape closes                                                                                                                                    |
| escape-restores-focus | ✗ focus goes to the body                                | Escape (and choosing) returns DOM focus to the cell                                                                                              |
| axe aria-required-children | ✗ the footer is a list with no options             | Don't give the footer a list role: "Add New" is a plain button below the listbox                                                                 |
| axe aria-input-field-name  | ✗ the lists have no names                          | Name the listbox, e.g. `aria-label="Companies"`                                                                                                  |
| axe color-contrast    | ✗ "No records found" `#999999` on the translucent panel | Darken the message to at least 4.5:1, e.g. `#6e6e6e` light and `#8f8f8f` dark; note it in the theme note                                         |

ARIA to use:

- Cell: focusable (`tabindex="0"` on the soft-focused cell, or roving tabindex in the demo table), `aria-haspopup="listbox"`, `aria-expanded`, and an accessible name such as "Company: Lumen Harbor Bank".
- Search: `role="combobox"`, `aria-expanded="true"`, `aria-controls` the listbox, `aria-autocomplete="list"`, `aria-activedescendant` as above, and its label.
- List: `role="listbox"` with its name; each row `role="option"` with an `id`, `aria-selected="true"` only on the current company. Rows `tabindex="-1"` so Tab does not walk them.
- Avatars and icons are decorative (`aria-hidden="true"`).
- "Add New": a `button` outside the listbox.

## 6. Out of scope

- Creating a company from "Add New" (only the row and its event).
- Pickers that link several records at once, and other relation fields.
- Server search, loading skeletons and saving.
- Opening by pointer: a click on the cell's company chip opens the company, and a click on an empty part of the cell enters edit mode; the demo only needs the keyboard path, though a click on the cell may open the picker too.

## 7. Kit conventions (how the verifier finds things)

- `data-kesai-trigger` on the Company cell that opens the picker (the first row's).
- `data-kesai-part` on the panel, only while open.
- `data-kesai-input` on the search field.
- `data-kesai-item` on every option row (not on "Add New"); `data-highlighted` on the highlighted one (keyboard highlight, and the first match while typing), removed or `"false"` otherwise.
- The demo page, `tools/kits/proof/app/demos/twenty-relation-picker.tsx`, must:
  - render a People table like the product's (Name, Emails, Created by, Company, Phones, Creation date, Job Title columns) with the first row's Company cell at x 771, y 121, 149×32 on a 1440×900 page, so the panel opens at x 768, y 120. The default state is the picker open from Nadia Brannstrom's Company cell, focus in the search, no row highlighted.
  - use the fictional people and the twelve fictional companies of the other Twenty kits; Nadia Brannstrom's company is Lumen Harbor Bank.
  - support the proof app's `?embed`, `&theme=dark`, `&bare` and `&host` parameters, and `?closed` (start closed, with the cell soft-focused).
