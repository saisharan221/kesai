# Filter menu: clean-room spec (Twenty, view-bar field picker)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies list page, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

How each value was obtained:

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are given as the browser reported them. Most are Display-P3 greys, which you can use directly in CSS as `color(display-p3 r g b)` or as the sRGB hex beside them (0.2 → `#333333`, 0.4 → `#666666`, and so on).

---

## 1. What it is

The menu answers "which field do I filter this view by?". It is a searchable list of the object's fields, split into the fields the view shows and the ones it hides. Two actions sit at the foot: **Search any field** and **Advanced filter**. Choosing a field moves the menu to that field's value step. That step is out of scope; see §6.

- **Opens from** a small "Filter" text button in the view bar, top right of the table. [R]
- **Position.** It drops below the button, right-aligned with it: the panel's right edge is at the button's right edge and its top is 8px below the button. On a 1440×900 page with the button at x 1270–1319, y 55.5–79.5, the panel is at x 997.7, y 88.3, size 320×604. [R]
- **Non-modal.** There is no backdrop, and the page stays visible. A click outside closes it. [R]

## 2. Anatomy (top to bottom), 320px wide

```
┌ panel: 320 wide, radius 16, 1px border, translucent + blur ───┐
│ HEADER 33h   [×]  Filter                                       │ ← 1px bottom border
│ SEARCH 36h   Search fields                                     │
├ separator 1px ─────────────────────────────────────────────────┤
│ SECTION LABEL  Visible fields                                  │
│ LIST (padding 4)                                               │
│   ROW 32h [icon] Name            ← highlighted on open         │
│   ROW 32h [icon] Domain Name                                   │
│   … Created by, Account Owner, Creation date, Linkedin, Address│
├ separator ─────────────────────────────────────────────────────┤
│ SECTION LABEL  Hidden fields                                   │
│   ROW … Annual Revenue, Deleted at, ID, Last update, Updated by│
├ separator ─────────────────────────────────────────────────────┤
│ FOOTER (padding 4)                                             │
│   ROW 32h [search icon] Search any field                       │
│   ROW 32h [funnel icon] Advanced filter                        │
└────────────────────────────────────────────────────────────────┘
```

With the seed data the panel is 604px tall and nothing scrolls. If the list were taller, the middle part (search down to the footer) would scroll. [R]

### 2.1 Panel surface [R]

| Property        | Light                                                             | Dark                                                            |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------- |
| Size            | 320px content width; the outer box is 322×606 with its border     | same                                                            |
| Background      | `color(display-p3 1 1 1 / 0.5)`                                   | `color(display-p3 0 0 0 / 0.5)`                                 |
| Backdrop filter | `blur(12px) saturate(2) contrast(0.5) brightness(1.3)`            | `blur(12px) saturate(2) contrast(1) brightness(1.3)`            |
| Border          | 1px solid `color(display-p3 0.922 0.922 0.922)` (#ebebeb)         | 1px solid `color(display-p3 0.133 0.133 0.133)` (#222222)       |
| Radius          | 16px                                                              | 16px                                                            |
| Shadow          | `2px 4px 16px 0 rgba(0,0,0,0.161), 0 2px 4px 0 rgba(0,0,0,0.078)` | `2px 4px 16px 0 rgba(0,0,0,0.16), 0 2px 4px 0 rgba(0,0,0,0.08)` |
| Text            | Inter, sans-serif, 13px, weight 400, `#333333`                    | Inter, 13px, `#ebebeb`                                          |

The table behind the panel shows through blurred. That is visible in every screenshot, so the translucent background and the blur matter for the look.

### 2.2 Header [R]

- 33px tall: 4px padding on all sides around a 24px row, plus a 1px bottom border in `#f1f1f1` (dark `#1d1d1d`). The top corners take the panel's 16px radius.
- **Close button:** 24×24, radius 16px, transparent background with a 1px transparent border. Its X icon is 14px, colour `#999999` (dark `#818181`). Accessible name: "Go back" in the product; use **"Close"** in the rebuild. It closes the menu.
- **Title:** "Filter", 13px, weight 500, `#333333` (dark `#ebebeb`). 8px after the button (seen in the screenshots).

### 2.3 Search field [R]

- 36px tall, with padding 8px 0 around a 16px-high input. The input has 8px left and right padding, no border, no background and no focus ring (only the caret).
- 13px, weight 400, primary text colour.
- Placeholder "Search fields" in the light text colour. In the screenshots it reads as about `#b3b3b3` light and `#666666` dark. For contrast (§5) the rebuild may darken it; say so in the kit's theme note.
- Focus goes here when the menu opens (§4).

### 2.4 Separators and section labels [R]

- **Separator:** 1px tall, full width, `#f1f1f1` (dark `#1d1d1d`).
- **Section label:** "Visible fields" / "Hidden fields". 11.05px, weight 600, line-height 12.155px, `#999999` (dark `#818181`). Padding 8px top, left and right, 0 below. Total height 20.14px.

### 2.5 Rows [R]

- The list container has 4px padding. The rows follow one another with no gap.
- **Row:** 312×32, padding 0 4px, items centred, gap 8px, radius 12px. Text 13px, weight 400, `#666666` (dark `#b3b3b3`).
- **Icon:** 16×16 line icon, stroke width 1.6, in the row's text colour. The icon per field, all from the Tabler icon set (MIT):

  | Row              | Icon                       |
  | ---------------- | -------------------------- |
  | Name             | building-skyscraper        |
  | Domain Name      | link                       |
  | Created by       | creative-commons-sa        |
  | Account Owner    | user-circle                |
  | Creation date    | calendar                   |
  | Linkedin         | brand-linkedin             |
  | Address          | map                        |
  | Annual Revenue   | moneybag                   |
  | Deleted at       | calendar-minus             |
  | ID               | number-123 (a "123" glyph) |
  | Last update      | calendar-clock             |
  | Updated by       | user-circle                |
  | Search any field | search                     |
  | Advanced filter  | filter                     |

  (Match the screenshots; any icon set with these shapes will do.)
- **Label:** fills the remaining width (280px) and truncates with an ellipsis.
- **Highlighted row** (keyboard highlight, and also the hovered row): background `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`). Same radius, no border. The background transition is 75ms ease. [R]
- **Hover** uses the same background as the highlight. A row can be hovered while another is highlighted: in the hover screenshot the first row is highlighted and the third is hovered, so both are tinted. [S]
- **Footer:** the same rows inside a container with 4px padding, 72px tall.

### 2.6 Trigger (the Filter button) [R]

- An inline-flex text button, 24px tall, padding 0 8px, radius 16px, 1px transparent border, 13px, weight 400, `#666666` (dark `#b3b3b3`).
- While the menu is open it has the background `color(display-p3 0 0 0 / 0.078)` (dark `color(display-p3 1 1 1 / 0.102)`). At rest it is transparent. Hover uses the same tint, with a 100ms ease background transition.
- It is not part of the crop that is scored, but the demo needs it so the menu has something to open from.

### 2.7 Phone (390×844) [S]

On the phone capture the same panel opens below the view bar. It is narrower (about 226px) and taller (about 650px) because the bar wraps. Match `companies.filter-menu.default.phone.webp`. The layout inside is the same.

## 3. States (the captures to match)

The screenshots are in `tools/sites/content/twenty/` as `companies.filter-menu.<state>.<light|dark|phone>.webp`. They are whole-page screenshots at 1.5×. The part's box is in `content/twenty/site.json` under `parts[slug=filter-menu].states[].box`, as fractions of the page.

| State                        | How it was reached                          | Looks like                                                                                                                                  |
| ---------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| default (light, dark, phone) | Clicked Filter                              | Search focused and empty; **Name** (the first row) highlighted                                                                              |
| hover (light, dark)          | Pointer over the **third** row (Created by) | Name highlighted and Created by tinted                                                                                                      |
| focus (light, dark)          | Opened, then Arrow Down twice               | Highlight on the third row (Created by)                                                                                                     |
| filled (light, dark)         | "dom" typed                                 | Only **Domain Name** under Visible fields. Hidden fields and its label are gone. Search any field shows the query (see §4.3). Panel 320×203 |
| empty (light)                | "zzz" typed                                 | No field rows and no section labels. Only the two footer rows; **Search any field** is highlighted                                          |

## 4. Behaviour

### 4.1 Opening [R]

- Click, Enter or Space on the Filter button opens the menu.
- Focus moves to the search field, and the first row is highlighted.
- Opening again always starts with an empty search and the first row highlighted.

### 4.2 Keyboard while open [R]

- **Arrow Down / Arrow Up** move the highlight to the next or previous row, across sections and into the footer rows. Focus stays in the search field the whole time.
- **Enter** chooses the highlighted row.
- **Escape** closes the menu.
- **Typing** filters (§4.3).
- In the product, Tab moves real focus onto row buttons. Keep the rows out of the Tab order (combobox pattern, §5).

### 4.3 Filtering [R][S]

- The search is case-insensitive and matches anywhere in the field label ("dom" → Domain Name).
- A section with no matching rows disappears together with its label and its separator.
- The footer rows always stay. While the query is non-empty, **Search any field** shows it after a middle dot, in the light text colour: "Search any field · zzz". With an empty query it is just "Search any field".
- After each keystroke the first visible row is highlighted. With no field matches that is **Search any field**.

### 4.4 Choosing a field [R]

- In the product, Enter on a field (or a click) replaces the menu's contents with that field's value step. The menu stays open: its header shows the field's name, and there is an operator dropdown ("Contains") and an input.
- **For the rebuild:** choosing a field must do something visible to a person and to the verifier, in this order of preference:
  1. Dispatch `new CustomEvent("kesai:run", { detail: { value: fieldId } })` on `document`, and call an `onSelect(field)` prop.
  2. Then either close the menu and return focus to the Filter button, or show a minimal value step in place of the list (header with the field name and a text input). Either is fine; say which in the kit's wiring note.

### 4.5 Closing [R]

- Escape, the header's close button, a click outside, or choosing a field (if you close on choose).
- The product drops focus to the page body. **The rebuild returns focus to the Filter button** (§5).

## 5. Accessibility: what the rebuild must do

The verifier runs these checks on the rebuild and on the product. The product fails three of them (marked ✗), and the rebuild must pass all of them.

| Check                             | Product            | Rebuild must                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| open-with-keyboard                | ✓                  | Enter on the focused Filter button opens the menu                                                                                                                                                                                                                                                                                                       |
| open-moves-focus                  | ✓                  | Opening puts focus in the search field                                                                                                                                                                                                                                                                                                                  |
| search-labelled                   | ✗ placeholder only | Give the search field an accessible name of its own: `aria-label="Search fields"` (or a visually hidden `<label>`)                                                                                                                                                                                                                                      |
| type-filters                      | ✓                  | Typing narrows the rows                                                                                                                                                                                                                                                                                                                                 |
| arrow-down-moves / arrow-up-moves | ✓                  | Arrow keys move the highlight (`data-highlighted` on the row)                                                                                                                                                                                                                                                                                           |
| highlight-announced               | ✗ visual only      | Combobox pattern: the input has `role="combobox"`, `aria-expanded`, `aria-controls` (the listbox) and `aria-activedescendant` (the highlighted row's id). Rows are `role="option"` with an `id` and `aria-selected="true"` on the highlighted one, inside `role="listbox"`. Group the sections with `role="group"` and `aria-labelledby` on their label |
| enter-runs                        | ✓                  | Enter on the highlighted row does §4.4 (fires `kesai:run`)                                                                                                                                                                                                                                                                                              |
| escape-closes                     | ✓                  | Escape closes                                                                                                                                                                                                                                                                                                                                           |
| escape-restores-focus             | ✗ goes to body     | Escape (and the close button, and choosing if it closes) returns focus to the Filter button                                                                                                                                                                                                                                                             |

**axe**, scoped to the open menu: the product has four violations (aria-required-children, aria-input-field-name, color-contrast, listitem). The rebuild must have **zero**. That means:

- No `role="listbox"` without option children.
- No `<li>` outside a list.
- The search field is named.
- Every text meets 4.5:1. The light grey placeholder, section labels and the query after "·" are the likely failures. Darken them just enough (for example `#6e6e6e` light and `#8f8f8f` dark) and record the deviation in the kit's theme note. Single-character text is ignored by the contrast rule.

## 6. Out of scope

- The value step's operators and inputs, Advanced filter's builder, and Search any field's behaviour. These rows only need to be choosable (fire `kesai:run`).
- Persisting filters and the filter chips in the view bar.
- Field data: the demo uses the fixed list in §2.5, in that order, with seven visible and five hidden fields.

## 7. Kit conventions (how the verifier finds things)

- `data-kesai-trigger` on the Filter button.
- `data-kesai-part` on the menu's root (the 320px panel), only while open.
- `data-kesai-input` on the search field.
- `data-kesai-item` on every row, including the two footer rows, and `data-highlighted` on the highlighted one (remove the attribute or set it to "false" otherwise).
- The demo page, `tools/kits/proof/app/demos/twenty-filter-menu.tsx`, must:
  - render the view bar's Filter button at the same place as the product, so the menu opens at x 997.7, y 88.3 on a 1440×900 page. The default state must be the menu open with Name highlighted, as in the capture.
  - put a table-like backdrop behind it (twelve rows of fictional companies, like the screenshots), because the translucent panel shows it.
  - support the proof app's `?embed`, `&theme=dark`, `&bare` and `&host` parameters, and `?closed` (start closed).
- See the other kits in `tools/kits/items/` and the proof app for how a demo posts its "ready" message.
