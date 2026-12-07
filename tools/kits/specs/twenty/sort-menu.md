# Sort menu: clean-room spec (Twenty, view-bar sort picker)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies list page, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

How each value was obtained:

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are given as the browser reported them. Most are Display-P3 greys, which you can use directly in CSS as `color(display-p3 r g b)` or as the sRGB hex beside them (0.2 → `#333333`, 0.4 → `#666666`, 0.6 → `#999999`, 0.702 → `#b3b3b3`, 0.922 → `#ebebeb`, 0.945 → `#f1f1f1`).

---

## 1. What it is

The menu answers "which field do I sort this view by, and which way?". At the top sits a direction select (**Ascending** / **Descending**), then a field search, then the object's fields split into the fields the view shows and the ones it hides. Choosing a field adds a sort for it in the chosen direction and closes the menu.

- **Opens from** a small "Sort" text button in the view bar, top right of the table, between Filter and Options. [R]
- **Position.** It drops below the button, right-aligned with it: the panel's right edge is at the button's right edge, its top 8px below the button. On a 1440×900 page the button is at x 1320.9, y 55.5, size 43.5×24; the panel at x 1044.7, y 87.3, size 320×532.3 (border included). [R]
- **Non-modal.** No backdrop; the page stays visible. A click outside closes it. [R]

## 2. Anatomy (top to bottom), 320px wide

```
┌ panel: 320 wide, radius 16, 1px border, translucent + blur ─────┐
│ HEADER 33h   [×]  Sort                                           │ ← 1px bottom border
│ DIRECTION 28h  Ascending                                    [⌄]  │
├ separator 1px ───────────────────────────────────────────────────┤
│ SEARCH 36h   Search fields                                       │
├ separator 1px ───────────────────────────────────────────────────┤
│ GROUP (padding 4, gap 2)                                         │
│   SECTION LABEL  Visible fields                                  │
│   ROW 32h [icon] Name                                            │
│   ROW 32h [icon] Domain Name                                     │
│   … Created by, Account Owner, Creation date, Linkedin, Address  │
│ GROUP (padding 4, gap 2)                                         │
│   SECTION LABEL  Hidden fields                                   │
│   ROW … Annual Revenue, Deleted at, Last update, Updated by      │
└──────────────────────────────────────────────────────────────────┘
```

With the seed data the panel is 532px tall and nothing scrolls. If the fields were taller than the viewport allows, the groups would scroll under the fixed header, direction and search. [R]

### 2.1 Panel surface [R]

| Property        | Light                                                             | Dark                                                            |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------- |
| Size            | 320px wide including the 1px border (318px inside)                | same                                                            |
| Background      | `color(display-p3 1 1 1 / 0.5)`                                   | `color(display-p3 0 0 0 / 0.5)`                                 |
| Backdrop filter | `blur(12px) saturate(2) contrast(0.5) brightness(1.3)`            | `blur(12px) saturate(2) contrast(1) brightness(1.3)`            |
| Border          | 1px solid `color(display-p3 0.922 0.922 0.922)` (#ebebeb)         | 1px solid `color(display-p3 0.133 0.133 0.133)` (#222222)       |
| Radius          | 16px                                                              | 16px                                                            |
| Shadow          | `2px 4px 16px 0 rgba(0,0,0,0.161), 0 2px 4px 0 rgba(0,0,0,0.078)` | `2px 4px 16px 0 rgba(0,0,0,0.16), 0 2px 4px 0 rgba(0,0,0,0.08)` |
| Text            | Inter, sans-serif, 13px, weight 400, `#333333`                    | `#ebebeb`                                                       |
| Open motion     | fades in: opacity over 150ms ease-out                             | same                                                            |

The table shows through blurred; keep the translucency and the blur.

### 2.2 Header [R]

- 33px tall: padding 0 8px 0 4px, items centred, gap 8px; 1px bottom border `#f1f1f1` (dark `color(display-p3 0.114 0.114 0.114)`, #1d1d1d).
- **Close button:** 24×24 at x+4, radius 16px, transparent with a 1px transparent border; 14px X icon in `#666666` (dark `#b3b3b3`). Accessible name "Close". Hover: background `color(display-p3 0 0 0 / 0.039)`.
- **Title:** "Sort", 13px, weight 500, `#333333` (dark `#ebebeb`).

### 2.3 Direction select [R]

- A full-width row, 318×28, padding 0 8px, radius 8px. Text "Ascending" at 11.96px, weight 500, `#666666` (dark `#b3b3b3`). A 14×14 chevron-down sits at the right end (8px in).
- Click, Enter or Space opens a second, smaller panel over the menu, aligned to the select's left edge and its bottom edge (top at y 149.3 on the 1440×900 page, x 1051.3): 320×76, the same surface as §2.1, with padding 4px and two 32px rows, **Ascending** and **Descending**. The current one has a 16px check mark at the right end. Choosing a row sets the direction, closes the small panel and shows the choice in the select. Escape closes only the small panel. This is the `open` state.
- Below it, a 1px separator (`#f1f1f1`, dark #1d1d1d).

### 2.4 Search field [R]

- 36px tall, padding 8px around the input; the input is 302×15, **11.96px**, weight 400, `#333333` (dark `#ebebeb`); no border, background or focus ring (only the caret).
- Placeholder "Search fields" in `#b3b3b3` (dark `#666666`).
- Its accessible name is "Search fields" (an `aria-label`, not just the placeholder). Keep that.
- Focus goes here when the menu opens.
- A 1px separator below it.

### 2.5 Groups, section labels and rows [R]

- **Group:** padding 4px, rows 2px apart (gap 2). The two groups follow each other with no separator between them.
- **Section label:** "Visible fields" / "Hidden fields". 11.05px, weight 600, line-height 12.155px, `#999999` (dark `#818181`), padding 4px. 20.14px tall. (It fails contrast; see §5.)
- **Row:** 310×32, padding 0 4px, items centred, gap 8px, radius 12px. Text 13px, weight 400, `#666666` (dark `#b3b3b3`). A 16×16 line icon (stroke 1.6) in the same colour, then the label, which truncates.
- **Highlighted row** (keyboard focus, pointer hover, or the first match while typing): background `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`). No outline. Background transition 75ms ease.

Fields in order, with their icons (Tabler set, MIT; any set with these shapes will do):

| Group   | Row            | Icon                |
| ------- | -------------- | ------------------- |
| Visible | Name           | building-skyscraper |
| Visible | Domain Name    | link                |
| Visible | Created by     | creative-commons-sa |
| Visible | Account Owner  | user-circle         |
| Visible | Creation date  | calendar            |
| Visible | Linkedin       | brand-linkedin      |
| Visible | Address        | map                 |
| Hidden  | Annual Revenue | moneybag            |
| Hidden  | Deleted at     | calendar-minus      |
| Hidden  | Last update    | calendar-clock      |
| Hidden  | Updated by     | user-circle         |

(The filter menu's list also has ID; the sort menu does not.)

### 2.6 Trigger (the Sort button) [R]

- Text button, 24px tall, padding 0 8px, radius 16px, 1px transparent border, 13px, weight 400, `#666666` (dark `#b3b3b3`).
- Background: transparent at rest; hover `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`); open `color(display-p3 0 0 0 / 0.078)` (dark `color(display-p3 1 1 1 / 0.102)`). Transition 100ms.

### 2.7 Phone (390×844) [R][S]

The phone page renders everything ×1.077. The panel opens below the view bar at x 5.3, y 93.3, about 345×573, and fits inside the screen. The layout inside is the same. Match `companies.sort-menu.default.phone.webp`.

## 3. States (the captures to match)

Screenshots: `tools/sites/content/twenty/companies.sort-menu.<state>.<light|dark|phone>.webp`, whole-page at 1.5×. The part's box is in `content/twenty/site.json` under `parts[slug=sort-menu].states[].box`.

| State                        | How it was reached                          | Looks like                                                                                |
| ---------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| default (light, dark, phone) | Clicked Sort                                | Search focused and empty; **no row highlighted**                                          |
| hover (light, dark)          | Pointer over the **third** row (Created by) | Created by tinted                                                                         |
| focus (light, dark)          | Opened, then Arrow Down twice               | Focus (and the tint) on the **second** row, Domain Name                                   |
| open (light, dark)           | The direction select clicked                | The small Ascending / Descending panel over the top of the menu; check on Ascending       |
| filled (light, dark)         | "dom" typed                                 | Only **Domain Name** under Visible fields, tinted; Hidden fields gone; panel 320×163      |
| empty (light, dark)          | "zzz" typed                                 | Header, direction, search and nothing else: no rows, no labels, no message; panel 320×100 |

## 4. Behaviour

### 4.1 Opening [R]

- Click, Enter or Space on Sort opens the menu; focus moves to the search field. No row is highlighted.
- Reopening starts with an empty search; the direction keeps its last value.

### 4.2 Keyboard while open [R]

The product uses **roving focus**: the arrow keys move real focus between the search and the rows. Keep this model; it is what makes each row announced.

- **Arrow Down** from the search focuses the first row; again, the next row, across both groups. From the last row it wraps to the search.
- **Arrow Up** from the first row returns to the search; from the search it wraps to the last row.
- **Home / End** focus the first / last row.
- **Enter or Space** on a focused row chooses it (§4.4).
- **Typing** in the search filters (§4.3). While typing, the first match is highlighted (tinted, `data-highlighted`) and **Enter in the search chooses it**.
- **Escape** closes the menu (or only the direction panel, if that is open) and returns focus to Sort.
- **Tab** leaves the menu for the next control on the page (Options) and closes it.
- Rows are not in the Tab order (`tabindex="-1"` except the row that has focus).

### 4.3 Filtering [R][S]

- Case-insensitive, matches anywhere in the label ("dom" → Domain Name).
- A group with no matches disappears with its label.
- With no match at all, nothing is left below the search (empty state). **The rebuild adds a message**: see §5.

### 4.4 Choosing a field

- **Product:** adds a sort chip for that field and direction to the view bar (an unsaved change, with Reset / Update view) and closes the menu; focus returns to Sort.
- **Rebuild:** choosing a field must
  1. dispatch `new CustomEvent("kesai:run", { detail: { value: fieldId, direction } })` on `document` and call an `onSelect({ field, direction })` prop;
  2. close the menu and return focus to the Sort button.
- The demo page shows the result outside the menu, e.g. a small "↑ Domain Name" chip under the view bar, so a person can see the choice took.

## 5. Accessibility: what the rebuild must do

The verifier runs these checks on the rebuild and on the product. The product passes eight of ten.

| Check                 | Product                 | Rebuild must                                                                                                     |
| --------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| open-focuses-input    | ✓                       | Enter on the focused Sort button opens the menu with focus in the search                                         |
| search-labelled       | ✓                       | `aria-label="Search fields"` on the search                                                                       |
| type-filters          | ✓                       | Typing narrows the rows                                                                                          |
| arrows-browse         | ✓                       | Arrow Down from the search reaches the first row, Down again the next, Up comes back (§4.2)                      |
| highlight-announced   | ✓ (real focus)          | The highlighted row is the focused element                                                                       |
| enter-runs            | ✓                       | Enter on the focused row fires `kesai:run` (§4.4)                                                                |
| empty-announced       | ✗ silent                | When nothing matches, show "No fields match" (13px, `#666666`, padding 8px 12px) inside a `role="status"` region |
| escape-closes         | ✓                       | Escape closes                                                                                                    |
| escape-restores-focus | ✓                       | Escape returns focus to Sort                                                                                     |
| axe color-contrast    | ✗ section labels 2.85:1 | Darken the section labels to at least 4.5:1, e.g. `#6e6e6e` light and `#8f8f8f` dark; note it in the theme note  |

The empty message changes the empty state's look (the product shows nothing): keep it one line so the panel grows by about 36px, and record the deviation in the kit's theme note.

ARIA to use:

- Sort button: `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`.
- Panel: `role="dialog"`, `aria-labelledby` the "Sort" title; not modal.
- Direction select: a button with `aria-haspopup="listbox"`, `aria-expanded` and an accessible name such as "Direction: Ascending"; its panel `role="listbox"` `aria-label="Direction"` with two `role="option"` rows and `aria-selected` on the current one.
- Field rows: plain buttons (or `role="option"` inside a `role="listbox"` per group, if you prefer; then the groups need names). Each group is `role="group"` with `aria-labelledby` its section label.
- The placeholder colour is not checked by axe but is light; darkening it to match the section labels is fine.

## 6. Out of scope

- Several sorts at once, the sort chips' own menus, and persisting the sort.
- The filter menu (its own kit).

## 7. Kit conventions (how the verifier finds things)

- `data-kesai-trigger` on the Sort button.
- `data-kesai-part` on the 320px panel, only while open.
- `data-kesai-input` on the search field.
- `data-kesai-item` on every field row; `data-highlighted` on the highlighted one (the focused row, the hovered row is not required, and the first match while typing), removed or `"false"` otherwise.
- `data-kesai-expand` with `aria-expanded="false"` on the direction select while it is closed: the verifier clicks it for the `open` state.
- The demo page, `tools/kits/proof/app/demos/twenty-sort-menu.tsx`, must:
  - render the view bar with Filter, Sort and Options at the product's places, so the panel opens at x 1044.7, y 87.3 on a 1440×900 page; the default state is the menu open with focus in the search and no row highlighted.
  - put the twelve fictional companies of the other Twenty kits in a table behind it (the panel is translucent).
  - support the proof app's `?embed`, `&theme=dark`, `&bare` and `&host` parameters, and `?closed` (start closed).
