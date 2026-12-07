# View picker: clean-room spec (Twenty, view switcher)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies list page, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

How each value was obtained:

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are given as the browser reported them. Most are Display-P3 greys, which you can use directly in CSS as `color(display-p3 r g b)` or as the sRGB hex beside them (0.4 → `#666666`, 0.702 → `#b3b3b3`, and so on).

---

## 1. What it is

The picker answers "which saved view of this list am I looking at, and how do I switch?". A small button at the top left of the view bar shows the current view's icon, its name and its record count ("All Companies · 12"). Clicking it opens a short menu: one row per saved view, then a separator and an **Add view** row. Choosing a view switches the list to it.

- **Opens from** the view button, top left of the view bar, just above the table. [R]
- **Position.** The menu drops below the button, left-aligned with it, 8px below its bottom edge. On a 1440×900 page the button is at x 233, y 55.5, size 164.3×24; the menu's outer box (with its border) is at x 233.3, y 87.3, size 202×115. [R]
- **Non-modal.** No backdrop; the page stays visible and a click outside closes it. [R]

## 2. Anatomy, 200px wide

```
 TRIGGER 24h  [table icon] All Companies · 12 ⌄      ← pill, radius 16
┌ panel: 200 content wide, radius 16, 1px border, translucent + blur ┐
│ LIST (padding 4)                                                    │
│   ROW 32h [table icon]   All Companies           ← current, tinted  │
│   ROW 32h [target icon]  Key accounts       [⋮]  ← ⋮ only on hover  │
├ separator 1px ──────────────────────────────────────────────────────┤
│ FOOTER (padding 4)                                                  │
│   ROW 32h [plus icon]    Add view                                   │
└─────────────────────────────────────────────────────────────────────┘
```

Heights: list 72 (4 + 32 + 32 + 4), separator 1, footer 40 (4 + 32 + 4): 113px of content, 115px with the border. With more views the list grows; past 176px of list it scrolls. [R]

### 2.1 Panel surface [R]

Same surface as the product's other dropdowns (see the filter menu spec).

| Property        | Light                                                             | Dark                                                            |
| --------------- | ----------------------------------------------------------------- | --------------------------------------------------------------- |
| Size            | 200px content width; outer box 202×115 with its border            | same                                                            |
| Background      | `color(display-p3 1 1 1 / 0.5)`                                   | `color(display-p3 0 0 0 / 0.5)`                                 |
| Backdrop filter | `blur(12px) saturate(2) contrast(0.5) brightness(1.3)`            | `blur(12px) saturate(2) contrast(1) brightness(1.3)`            |
| Border          | 1px solid `color(display-p3 0.922 0.922 0.922)` (#ebebeb)         | 1px solid `color(display-p3 0.133 0.133 0.133)` (#222222)       |
| Radius          | 16px                                                              | 16px                                                            |
| Shadow          | `2px 4px 16px 0 rgba(0,0,0,0.161), 0 2px 4px 0 rgba(0,0,0,0.078)` | `2px 4px 16px 0 rgba(0,0,0,0.16), 0 2px 4px 0 rgba(0,0,0,0.08)` |
| Text            | Inter, sans-serif, 13px, weight 400, `#333333`                    | `#ebebeb`                                                       |

The table behind shows through blurred (the first table rows are visible under the panel in every screenshot), so keep the translucency and the blur.

### 2.2 Trigger (the view button) [R]

- Inline row, 24px tall, padding 4px 8px 4px 4px, radius 16px, no border. Inter 13px, **weight 500**, colour `#666666` (dark `#b3b3b3`).
- Background at rest: the page's own surface, `#ffffff` (dark `color(display-p3 0.09 0.09 0.09)`, #171717). Hover: `color(display-p3 0 0 0 / 0.039)`. While the menu is open: `color(display-p3 0 0 0 / 0.078)` (dark `color(display-p3 1 1 1 / 0.102)`).
- Contents, left to right:
  1. the current view's icon, 16×16 line icon in the text colour;
  2. the view name, 4px after the icon, truncating with an ellipsis;
  3. 4px later, an adornment in the light text colour `#b3b3b3` (dark `#666666`): a middle dot and the record count ("· 12"), then a 14×14 chevron-down icon 4px after the count.
- With the demo data the button is 164.3px wide.

### 2.3 Rows [R]

- The list container has 4px padding; rows follow one another with no gap.
- **Row:** 192×32, padding 0 4px, items centred, gap 8px, radius 12px.
  - **Icon:** 16×16 line icon (stroke 1.6), colour `#666666` (dark `#b3b3b3`).
  - **Label:** Inter 13px, weight 400, `#666666` (dark `#b3b3b3`), fills the remaining width and truncates.
  - **More options:** a 24×24 square at the row's right end (4px from the row edge), radius 16px, with a 14×14 vertical-dots icon in `#999999` (dark `#818181`). On desktop it shows only while the row is hovered. On the phone capture it shows on every view row.
- **Current view's row:** background `color(display-p3 0 0 0 / 0.039)` (dark `color(display-p3 1 1 1 / 0.059)`). This tint is the only thing that marks the current view: there is no check mark.
- **Hover:** the same tint on the hovered row, plus its More options button. The current row keeps its tint, so in the hover capture both rows are tinted. [S]
- Background transition: 75ms ease (the More options button: 100ms ease).
- **Separator:** 1px, full width, `#f1f1f1` (dark `color(display-p3 0.114 0.114 0.114)`, #1d1d1d).
- **Footer row "Add view":** same row metrics (192×32), a 16px plus icon, no More options.

Icons per row (Tabler set, MIT; any set with these shapes will do):

| Row           | Icon          |
| ------------- | ------------- |
| All Companies | table         |
| Key accounts  | target-arrow  |
| Add view      | plus          |
| Trigger caret | chevron-down  |
| More options  | dots-vertical |

### 2.4 Phone (390×844) [R][S]

On the phone the page renders slightly enlarged (everything ×1.077): the button sits at x 12.9, y 59.8 and the menu at x 12.7, y 93.3, about 217×124. The layout inside is the same, except that every view row shows its More options button without hovering. Match `companies.view-picker.default.phone.webp`.

## 3. States (the captures to match)

The screenshots are in `tools/sites/content/twenty/` as `companies.view-picker.<state>.<light|dark|phone>.webp`, whole-page at 1.5×. The part's box is in `content/twenty/site.json` under `parts[slug=view-picker].states[].box`.

| State                        | How it was reached                             | Looks like                                                                            |
| ---------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| default (light, dark, phone) | Clicked the view button                        | Menu open; **All Companies** (current) tinted; no More options visible (except phone) |
| hover (light, dark)          | Pointer over the **second** row (Key accounts) | All Companies tinted, Key accounts tinted with its More options button                |

Not captured, and why: there is no keyboard state (nothing moves with the keys), no search (no filled or empty state), and the current view is already shown in default.

## 4. Behaviour

### 4.1 Opening

- **Product:** pointer only. The button is not in the Tab order and Enter/Space do nothing. Opening leaves focus on the page body. [R]
- **Rebuild:** a real button. Click, Enter or Space opens the menu, and focus moves to the **current view's row**.

### 4.2 Keyboard while open (rebuild)

The product has no keyboard handling in the menu at all; these are the rules the rebuild must follow.

- **Arrow Down / Arrow Up** move focus to the next / previous row, including **Add view**; they stop at the ends (or wrap; say which in the wiring note).
- **Home / End** go to the first / last row.
- The focused row shows the row tint (§2.3) and carries `data-highlighted`; draw no extra outline, since the captures have none. Opening by keyboard therefore looks exactly like the default capture: the current row tinted.
- **Enter or Space** chooses the focused row (§4.3).
- **Escape** closes and returns focus to the view button.
- **Tab** closes the menu and moves on as usual.
- The More options control is pointer-only in this rebuild (its submenu is out of scope, §6); keep it out of the Tab order and out of the accessibility tree.

### 4.3 Choosing

- **Product:** clicking a view switches the list (the URL gains the view and the button shows the new name and count); the menu closes.
- **Rebuild:** choosing a view must
  1. dispatch `new CustomEvent("kesai:run", { detail: { value: viewId } })` on `document` and call an `onSelect(view)` prop;
  2. close the menu, show the chosen view in the button (icon, name, count) and return focus to the button.
- **Add view** fires `kesai:run` with `value: "add-view"` and closes; what it opens is out of scope.
- Clicking **More options** fires `kesai:run` with `value: "options:<viewId>"` and does not choose the row.

### 4.4 Closing

Escape, a click outside, choosing a row, or the button again. The rebuild returns focus to the button in every case except a click outside.

## 5. Accessibility: what the rebuild must do

The verifier runs these checks on the rebuild and on the product. The product passes only `escape-closes`; the rebuild must pass all of them.

| Check                 | Product             | Rebuild must                                                                                                   |
| --------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| trigger-tabbable      | ✗ not focusable     | The view button is a `<button>` in the Tab order                                                               |
| open-moves-focus      | ✗ stays on the body | Opening (Enter on the button) moves focus inside the menu, onto the current view's row                         |
| arrow-down-moves      | ✗ nothing moves     | Arrow Down moves the highlight (focus plus `data-highlighted`) to the next row                                 |
| arrow-up-moves        | ✗ nothing moves     | Arrow Up moves it back                                                                                         |
| current-marked        | ✗ tint only         | The current view's row is `role="option"` with `aria-selected="true"`; the others have `aria-selected="false"` |
| highlight-announced   | ✗ visual only       | The highlighted row is the focused element (roving focus: `tabindex="0"` on it, `-1` on the others)            |
| enter-runs            | ✗ nothing happens   | Enter on the highlighted row fires `kesai:run` (§4.3)                                                          |
| escape-closes         | ✓                   | Escape closes                                                                                                  |
| escape-restores-focus | ✗ goes to the body  | Escape returns focus to the view button                                                                        |

ARIA to use:

- Button: `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` (the listbox's id), and an accessible name that includes the view: e.g. `aria-label="View: All Companies, 12 records"` or visible text that reads that way.
- Menu: `role="listbox"` with `aria-label="Views"`. Put the view rows in one `role="group"` (labelled "Views") and Add view in a second group (labelled "Actions"), both inside the listbox, with the separator between them as plain decoration (`role="none"` or a CSS border).
- Rows: `role="option"` with an `id`, `aria-selected` as above. The icon is `aria-hidden="true"`.
- More options: not a nested button. Render it as a non-focusable, `aria-hidden="true"` element inside the row that reacts to the pointer only (and stops the click from choosing the row).

**axe**, scoped to the open menu: the product has three violations: `aria-required-children` (a listbox with no options), `aria-input-field-name` (an unnamed listbox) and `nested-interactive` (a button inside a draggable `role=button`). The rebuild must have **zero**. The light text colour in the trigger's count (`#b3b3b3` on white) fails 4.5:1; it sits outside the scored menu, but darken it anyway (for example `#6e6e6e` light, `#8f8f8f` dark) and note the deviation in the kit's theme note.

## 6. Out of scope

- The More options submenu (rename, duplicate, delete, set as default) and the Add view flow.
- Reordering views by dragging (the product's rows are draggable).
- Saving anything: the demo switches between two in-memory views.

## 7. Demo data

| View          | Icon         | Records | Current |
| ------------- | ------------ | ------- | ------- |
| All Companies | table        | 12      | yes     |
| Key accounts  | target-arrow | 12      | no      |

Behind the menu, show a table-like backdrop with the same twelve fictional companies as the other Twenty kits (Lumen Harbor Bank, Aurora Kiln Ceramics, Pinecrest Learning, Saffron Lane Retail, Ironbark Security, Tidewater Studio, Quartzline Energy, Marigold Health, Halcyon Freight, Copperleaf Foods, Bluefjord Analytics, Northwind Robotics), because the panel is translucent and the first rows show through it.

## 8. Kit conventions (how the verifier finds things)

- `data-kesai-trigger` on the view button.
- `data-kesai-part` on the menu root (the 200px panel), only while open.
- No `data-kesai-input` (there is no search field).
- `data-kesai-item` on every row, including Add view; `data-highlighted` on the highlighted (focused) one, removed or `"false"` on the others.
- The demo page, `tools/kits/proof/app/demos/twenty-view-picker.tsx`, must:
  - render the view bar's button at the product's place, so the menu opens at x 233.3, y 87.3 on a 1440×900 page; the default state is the menu open with All Companies current.
  - support the proof app's `?embed`, `&theme=dark`, `&bare` and `&host` parameters, and `?closed` (start closed).
  - for the hover state, nothing special: the verifier points at the second row.
