# Record fields: clean-room spec (Twenty, a record page's field list)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies → Lumen Harbor Bank, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels on desktop, 2× on phone, shown here as CSS px).

Colours are the browser's Display-P3 values with the sRGB hex beside them. Greys convert one to one (p3 0.2 → `#333333`, 0.6 → `#999999`, 0.922 → `#ebebeb`).

---

## 1. What it is

The left panel of a record page: the record's fields in collapsible groups (**General**, **Business**, **Contact**, **System**), one label / value row per field. Every value is edited in place: pressing it opens a small floating editor over the row. Empty values show their field's name in light grey.

## 2. Box and placement [R]

- The list is **347×408** at x 221, y 88 on a 1440×900 page. It sits in the record page's left panel, background `#fcfcfc` light / `#1b1b1b` dark (the page behind is `#f1f1f1` / `#1d1d1d`).
- Content is inset **16px** on the left and right: groups and rows are **315** wide at x 237.
- Text: Inter 13px, `#333333` light / `#ebebeb` dark.
- Phone (390×844) [S]: the list is the full width (390×439, starting at y ≈ 95 below a tab underline). Insets drop to about 17px, the label column narrows to about 127px with values from x 144, and rows step about 34px. Match `company.record-fields.default.phone.webp` (it is 2×).

## 3. Vertical rhythm [R]

| Element                | y (desktop) | Notes                                            |
| ---------------------- | ----------- | ------------------------------------------------ |
| General header         | 100         | 12px below the list's top                        |
| Domain Name            | 132         | 8px below its header; rows are 24 tall, 8px apart |
| Account Owner          | 164         |                                                  |
| Business header        | 208         | 20px after the last row of the group above       |
| Annual Revenue         | 240         |                                                  |
| Contact header         | 284         |                                                  |
| Address                | 316         |                                                  |
| Linkedin               | 348         |                                                  |
| System header          | 392         |                                                  |
| Creation date          | 424         |                                                  |
| Created by             | 456         | ends at 480; 16px to the list's bottom (496)     |

## 4. Group header [R]

A button, 315×24, radius 8px, no background or border at rest. Inside: the group name at 13px **weight 500** in primary text, a 4px gap, then a 12px chevron-down (Tabler `chevron-down`) in `#999999` light / `#818181` dark. The chevron points right when the group is collapsed. Clicking or pressing Enter collapses / expands the group's rows (no animation needed).

## 5. Field row [R]

A row 315×24 with two columns and a 4px gap:

**Label**, 110px wide (x 237–347):

- A 16px Tabler icon in `#999999` light / `#818181` dark, a 4px gap, then the field name at **12px** (11.96 computed), weight 400, same grey.
- One line with an ellipsis ("Annual Reven…").
- Icons: Domain Name `link`, Account Owner `user-circle`, Annual Revenue `moneybag`, Address `map`, Linkedin `brand-linkedin`, Creation date `calendar-event`, Created by `creative-commons-sa` (a circle with an arrow).

**Value**, 201px wide from x 351:

- A pill sized to its content: 24 tall, padding 0 4px, radius 16px. Use 8px: the product's 16px is drawn as a squircle (see the navigation-drawer spec) and reads like 8px.
- No background at rest. Text 13px primary, vertically centred (inner padding 2px 0).
- **Empty value:** the field's name as a placeholder in `#b3b3b3` light / `#666666` dark ("Account Owner", "Linkedin").
- **Link value (Domain Name):** a rounded chip: 20 tall, padding 4px 8px, radius 999px, border 1px `#d6d6d6` light / `#484848` dark, background `color(display-p3 0 0 0 / 0.02)` light / `color(display-p3 1 1 1 / 0.031)` dark, 13px primary text "lumen-harbor.example". It is an `<a href>`.
- **Created by:** a 14px "API" glyph (Tabler `api`), a 4px gap, then "Kesai seed".

## 6. Demo data (from the capture)

| Group    | Field          | Value                                          |
| -------- | -------------- | ---------------------------------------------- |
| General  | Domain Name    | lumen-harbor.example (link chip)               |
| General  | Account Owner  | empty                                          |
| Business | Annual Revenue | €4.3m                                          |
| Contact  | Address        | Luxembourg (city only; the other parts empty)  |
| Contact  | Linkedin       | empty                                          |
| System   | Creation date  | about 12 hours ago                             |
| System   | Created by     | Kesai seed (with the API glyph)                |

The product shows Creation date as a relative time that drifts. The demo must show the fixed text **"about 12 hours ago"** to match the captures.

## 7. Interaction states (the captures to match)

Screenshots: `tools/sites/content/twenty/company.record-fields.<state>.<light|dark|phone>.webp`.

| State                        | How                                                                       | What changes                                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| default (light, dark, phone) | Loaded                                                                    | As above                                                                                                                                                                                                                                         |
| hover (light, dark)          | Pointer over the Address value                                            | Its pill (85×24) gets a background, `color(display-p3 0 0 0 / 0.039)` light / `color(display-p3 1 1 1 / 0.059)` dark. Nothing else changes.                                                                                                       |
| focus (light, dark)          | Keyboard focus on the **Contact** group header                            | A 2px solid ring, offset 2px, following the header's 8px radius: `#abbdf9` light (p3 0.685 0.74 0.957) / `#3a4f97` dark (p3 0.245 0.309 0.575).                                                                                                    |
| open (light, dark)           | Press the Address value                                                   | The address editor opens over the row (below). The Address value is hidden behind it.                                                                                                                                                            |
| filled (light, dark)         | Press the Linkedin value, then type `linkedin.com/company/lumen-harbor`   | The one-line editor (below) shows the typed text scrolled to its end ("…in.com/company/lumen-harbor"), with the caret at the end.                                                                                                                  |

### 7.1 Floating editor (shared look) [R]

- A panel positioned 1px up and 5px left of the value (left edge x 346).
- Background `color(display-p3 1 1 1 / 0.5)` light / `color(display-p3 0 0 0 / 0.5)` dark, with a backdrop filter `blur(12px) saturate(2) brightness(1.3)` (light also `contrast(0.5)`).
- Border 1px `#ebebeb` light / `#222222` dark, radius 8px.
- Shadow `2px 4px 16px rgba(0,0,0,0.16), 0 2px 4px rgba(0,0,0,0.08)`.

**One-line editor** (text and link fields; the Linkedin one in "filled"):

- 202×34 at x 346, y 343.
- The input is borderless and transparent: 13px primary text, inset 8px on the left, 16px line, vertically centred in the 32px inner row.
- Empty placeholder: the field's name, in the empty-value grey.

**Address editor** ("open") is 346×221 at x 346, y 311. It runs past the list's right edge; the captures only score the part inside the list's box. Contents:

1. A 32px top row: a borderless input (padding 0 8px, 13px), placeholder "Address 1".
2. A 1px divider in the border colour.
3. A grid of labelled inputs:
   - Each label is 11–12px, weight 600, grey (`#999999` / `#818181`), sitting above its input.
   - Each input is 32 tall, padding 8px, border 1px `#ebebeb` / `#222222`, background `color(display-p3 0 0 0 / 0.02)` light / `color(display-p3 1 1 1 / 0.031)` dark, radius 8px.
   - Layout and values:
     - **Address 2**: full width (328), empty.
     - **City** (160, "Luxembourg") and **State** (160, empty), 8px apart.
     - **Post Code** (160, empty) and **Country** (160): Country is a select showing a no-entry icon and "No country".

## 8. Behaviour

- **Every value is a Tab stop** (the product skips them; see §9). Tab order: group header, then each value in its group, then the next header.
- **Enter (or a press) on a value** opens its editor with focus in the first input.
- **Escape** closes the editor, **discards** what was typed, and returns focus to the value.
- **Enter in a one-line editor** commits. In the demo, commit only in local state and fire `kesai:run` with `{ value: "<field>: <text>" }`. Nothing is saved anywhere.
- **Enter or Space on a group header** toggles it, with `aria-expanded` kept in step. Focus stays on the header.

## 9. Accessibility: what the rebuild must do

The verifier runs these checks on the rebuild and on the product. The product fails five (✗). The rebuild must pass all of them.

| Check                     | Product                                              | Rebuild must                                                                                                                                                                       |
| ------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| fields-labelled           | ✗ 7 of 7 values aren't tied to their label           | Mark the list up as a description list: `<dl>`, with `<dt>` for each label and `<dd>` for each value. Or give each value `aria-labelledby` pointing at its label.                     |
| fields-reachable          | ✗ Tab reaches 1 of 7 values (only the link)          | Each value is focusable (`tabindex="0"` on the pill, or a `<button>` inside the `<dd>`).                                                                                               |
| enter-edits               | ✗ values can't take focus                            | As §8.                                                                                                                                                                             |
| escape-cancels-edit       | ✓                                                    | As §8.                                                                                                                                                                             |
| edit-escape-returns-focus | ✗ focus falls to the page body                       | Return focus to the value that was edited.                                                                                                                                         |
| editor-labelled           | ✗ the Linkedin editor is named "URL"                 | Name each editor's input after its field (`aria-label="Linkedin"`). In the address editor, name the first input "Address 1"; it already is.                                          |
| group-collapses           | ✓                                                    | As §8.                                                                                                                                                                             |
| focus-visible             | ✓                                                    | Every Tab stop shows a ring (values included): use the §7 ring.                                                                                                                       |

**axe**, scoped to the list: the product has one violation, `color-contrast` (9 nodes). The cause is the grey labels (`#999999` at 12px) and the empty-value placeholders (`#b3b3b3`) on `#fcfcfc`. The rebuild must have **zero**:

- Draw labels at `#6e6e6e` light / `#8f8f8f` dark.
- Draw empty placeholders at `#737373` light / `#8a8a8a` dark.
- Note both in the kit's theme note. The visual score will dip slightly; that is accepted.

## 10. Kit conventions (how the verifier finds things)

- The list is a standing part: no `data-kesai-trigger` anywhere on the page.
- `data-kesai-part` on the list root: the 347×408 box at x 221, y 88.
- `data-kesai-item` on every field's value. Its **parent element contains the field's label text** (the `<dd>`'s parent row, or a row wrapping `<dt>` and `<dd>`).
- `data-kesai-empty` on each empty value (Account Owner, Linkedin). The verifier edits the first one: give Account Owner a one-line editor too.
- `data-kesai-expand` with `aria-expanded` on each group header.
- The demo page, `tools/kits/proof/app/demos/twenty-record-fields.tsx`, must:
  - draw a plain page around the list: the page background, a 48px top bar reading "Lumen Harbor Bank", and the left panel at x 221 with background `#fcfcfc` / `#1b1b1b` and a 1px right border `#ebebeb` / `#222222`;
  - support `?embed`, `&theme=dark`, `&bare` and `&host`, and post the proof app's "ready" message (see the other demos).
