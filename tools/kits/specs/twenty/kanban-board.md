# Kanban board: clean-room spec (Twenty, records by stage)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Opportunities → "By Stage" view, viewport 1440×900 (phone 390×844).

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels on desktop, 2× on phone, shown here as CSS px).

Colours are the browser's Display-P3 values with the sRGB hex beside them. Greys convert one to one (p3 0.2 → `#333333`, 0.6 → `#999999`, 0.922 → `#ebebeb`).

---

## 1. What it is

A board of records grouped by a select field (the opportunity's stage). One column per stage, left to right; each column has a header with the stage as a coloured tag and the column's total amount, a stack of cards, and a **New** button at the foot. Cards can be picked up and moved to another column, by pointer or by keyboard.

## 2. Box and placement [R]

- The board's root is **1211×804** at x 229, y 88 on a 1440×900 page (right of a 220px sidebar plus margins, below a 48px top bar and a 40px view bar).
- Root background is transparent; each column paints white.
- Five columns, each **200px** wide: x 229, 429, 629, 829, 1029. Space to the right of the last column (x 1229 on) is empty page.
- Text: Inter 13px, `#333333` light / `#ebebeb` dark.

Phone (390×844): the root is **381×741** starting at about x 9, y 95. The columns keep their 200px width (cards 184 wide) and scroll horizontally: the first column and part of the second are visible. Match `opportunities.kanban-board.default.phone.webp` (it is 2×).

## 3. Column header [R]

A row 40px tall (y 88–128). Each header cell is 200×40, padding 8px, background `#ffffff` light / `#171717` dark. Columns after the first have a 1px left border, `#f1f1f1` light / `#1d1d1d` dark; the same border runs down the column body, so the board reads as hairline-separated lanes.

Inside, left to right, vertically centred in a 24px row at y 96:

1. **Stage tag**, a button: 20px tall at y 98, padding 0 8px, radius 4px, 13px weight 400, coloured per stage:

   | Stage     | Tag x, width | Light bg / text       | Dark bg / text        |
   | --------- | ------------ | --------------------- | --------------------- |
   | New       | 237, 44      | `#feebec` / `#ce2c31` | `#3b1219` / `#ff8a88` |
   | Screening | 438, 78      | `#f7edfd` / `#8145b5` | `#2f1c3b` / `#d59cff` |
   | Meeting   | 638, 66      | `#e1f6fd` / `#00749e` | `#112840` / `#75c7f0` |
   | Proposal  | 838, 70      | `#e0f8f3` / `#00826d` | `#0d2d2a` / `#0ad8b6` |
   | Customer  | 1038, 76     | `#fffab8` / `#a06e00` | `#2c2305` / `#f5e147` |

2. **Total**, a button 4px after the tag: 24px tall, padding 0 8px, 13px, `#666666` light / `#b3b3b3` dark, transparent, rounded (16px squircle; see the navigation drawer spec for squircles, or use 8px). Values: 550k, 764k, 234.5k, 702k, 44k.
3. At the header's right edge, **More options** (⋮) and **Add new** (+): 24×24 icon buttons, icons `#999999` light / `#818181` dark. They are invisible at rest and appear while the header is hovered or the column menu is open (see the open state).

## 4. Column body and cards [R]

- The body runs from y 128 to the bottom, background `#ffffff` / `#171717`, padding 0 8px 8px.
- Cards are **184 wide**, stacked with an **8px** gap (each card 170 tall plus 8). First card at x +8, y 128.
- After the last card, a **New** button: 24px tall, 64 wide, padding 0 8px, a 14px plus icon and "New" in `#999999` light / `#818181` dark, transparent, rounded; 16px space below it.

### 4.1 Card

| Part      | Values                                                                                                                                                                                                                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Box       | 184×170, 1px border `#ebebeb` light / `#222222` dark, radius 8px, background `#fcfcfc` light / `#1b1b1b` dark, no shadow                                                                                                                                                                      |
| Title row | 32px, padding 8px 8px 4px, weight 500. A record chip: a 14px **round** avatar with the record's first letter (10px, weight 500, pastel colours as in the record-table spec), 4px gap, the title at 13px weight 500, one line, ellipsis ("Lumen Harbor partne…"). A link to the record |
| Checkbox  | 24×24 hit box at the title row's right (x +175 from the card's left, y +7), a 14px square inside. Hidden at rest; shown on card hover and when checked                                                                                                                                        |
| Fields    | Five rows from y +33, each 24px tall at 26px steps, x +11. A 16px icon in `#999999` light / `#818181` dark, a 4px gap, then the value (13px, primary text) in a 144px column                                                                                                                  |

Field rows, top to bottom (Tabler icons, MIT):

1. `currency-dollar`: the amount, "€145k".
2. `creative-commons-sa` (a circle with an arrow): an "API" glyph (Tabler `api`, 14px) then "Kesai seed".
3. `calendar-event`: the close date, "17 Mar, 2027 00:00".
4. `building-skyscraper`: the company as a chip: 20px tall, padding 4px, gap 4px, radius 4px, background `color(display-p3 0 0 0 / 0.039)` light / `color(display-p3 1 1 1 / 0.059)` dark, a 14px **square** letter avatar (radius 2px) and the name. It is clipped by the card's padding without an ellipsis ("Lumen Harbor Ban").
5. `user`: the point of contact, the same chip with a round avatar.

## 5. Demo data (from the capture)

Five stages; each card is title, amount, close date, company, contact. Created by is "Kesai seed" on every card; every time is 00:00.

| Stage     | Title                              | Amount | Close date  | Company             | Contact            |
| --------- | ---------------------------------- | ------ | ----------- | ------------------- | ------------------ |
| New       | Lumen Harbor partner portal        | €145k  | 17 Mar 2027 | Lumen Harbor Bank   | Nadia Brannstrom   |
| New       | Saffron Lane loyalty integration   | €330k  | 6 Apr 2027  | Saffron Lane Retail | Giulia Ferraresi   |
| New       | Halcyon Bremen depot expansion     | €75k   | 7 Mar 2027  | Halcyon Freight     | Mara Okonkwo       |
| Screening | Lumen Harbor client onboarding     | €520k  | 20 Feb 2027 | Lumen Harbor Bank   | Hugo Weyland-Diaz  |
| Screening | Quartzline forecasting module      | €64k   | 26 Jan 2027 | Quartzline Energy   | Duarte Pinheiro    |
| Screening | Copperleaf cold-chain tracking     | €180k  | 5 Feb 2027  | Copperleaf Foods    | Céline Marchetti   |
| Meeting   | Pinecrest campus licences          | €18.5k | 16 Jan 2027 | Pinecrest Learning  | Pieter Claeysen    |
| Meeting   | Marigold records migration         | €120k  | 11 Jan 2027 | Marigold Health     | Priya Ramaswamy    |
| Meeting   | Bluefjord platform licence         | €96k   | 21 Jan 2027 | Bluefjord Analytics | Sigrid Aaland      |
| Proposal  | Ironbark audit workspace           | €52k   | 4 Jan 2027  | Ironbark Security   | Kaspar Tamm        |
| Proposal  | Halcyon annual renewal             | €410k  | 21 Dec 2026 | Halcyon Freight     | Jonas Ebner        |
| Proposal  | Northwind warehouse fleet rollout  | €240k  | 28 Dec 2026 | Northwind Robotics  | Ines Vandermolen   |
| Customer  | Tidewater starter plan             | €6k    | 25 Nov 2026 | Tidewater Studio    | Aoife Brennagh     |
| Customer  | Northwind picking pilot            | €38k   | 7 Nov 2026  | Northwind Robotics  | Tobias Krell       |

Dates display as "17 Mar, 2027 00:00". These are fictional seed records.

## 6. Interaction states (the captures to match)

Screenshots: `tools/sites/content/twenty/opportunities.kanban-board.<state>.<light|dark|phone>.webp`.

| State                        | How                                                   | What changes                                                                                                                                                                                                                         |
| ---------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| default (light, dark, phone) | Loaded                                                | As above                                                                                                                                                                                                                             |
| hover (light, dark)          | Pointer over the **Quartzline** card (Screening, 2nd) | Its border darkens to `#d6d6d6` light / `#484848` dark, and its empty checkbox appears at the title row's right; the title truncates earlier ("Quartzline foreca…").                                                                  |
| focus (light, dark)          | Keyboard focus on the first card                      | The product shows **no** visible change (see §8). The kit must show a ring; keep it subtle (a 1px `#3e63dd` outline at the card's edge, radius 8px) so the rest still matches.                                                      |
| selected (light, dark)       | The first card's checkbox clicked                     | The card's background becomes `#f7f9ff` light / `#141726` dark; the checkbox shows checked (accent `#3e63dd` fill, white check, radius 4px) and stays visible. The title truncates earlier ("Lumen Harbor pa…").                       |
| open (light, dark)           | Click the **New** stage tag                           | The column menu opens over the first card (below). The New header shows its ⋮ and + buttons.                                                                                                                                         |

**Column menu** (open state): a `role="menu"` 200×110 with its top-left at the tag (x 237, y 128). Background `color(display-p3 1 1 1 / 0.5)` light / `color(display-p3 0 0 0 / 0.5)` dark with a backdrop blur (the card shows through, blurred), radius 16px, shadow `2px 4px 16px rgba(0,0,0,0.16), 0 2px 4px rgba(0,0,0,0.08)`. Three 32px items with 16px icons: **Edit** (gear), **Move right** (arrow-right), **Hide** (eye-off). The first item is highlighted when the menu opens from the keyboard.

## 7. Behaviour [R]

- **Tab order:** each column header's tag, total, ⋮ and + (hidden ones still take focus), then the column's cards. Each card is a stop; inside a card the title link and checkbox are stops too. The verifier starts from the first stage tag and expects Tab to reach every card.
- **Enter on a stage tag** opens the column menu with focus on its first item; Escape closes it and returns focus to the tag.
- **Moving a card by keyboard:** with a card focused, **Space** picks it up (`aria-pressed="true"`), **Arrow Right / Left** move it over the next / previous column, **Space** drops it there, **Escape** cancels and puts it back. Each step is announced in a polite live region.
  - In the demo nothing is saved: a drop moves the card in local state only, and Escape restores it.
- **Enter on a card's title link** opens the record. In the demo it fires `kesai:run` with `{ value: "<title>" }` and doesn't navigate.
- Clicking a card's checkbox selects it (the selected state); selection is local.
- Pointer drag between columns works in the product; the kit may support it, but it isn't checked.

## 8. Accessibility: what the rebuild must do

The verifier runs these on the rebuild and on the product. The product fails four (✗); the rebuild must pass all.

| Check                  | Product                                                       | Rebuild must                                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| columns-named          | ✗ unnamed divs                                                | Each column's card stack is a `role="group"` (or a list) named after its stage: `aria-label="New"` or `aria-labelledby` the tag.                                                                   |
| cards-reachable        | ✓                                                             | Every card takes focus (tabindex 0).                                                                                                                                                               |
| card-named             | ✗ every field run together (96 characters)                   | Give each card `aria-labelledby` its title (or `aria-label` = the title), so it reads as the record; the fields can be its description (`aria-describedby`).                                        |
| card-checkbox-named    | ✗ unnamed                                                     | `aria-label="Select <title>"`.                                                                                                                                                                     |
| card-moves-by-keyboard | ✓                                                             | As §7: Space picks up (`aria-pressed="true"` or `aria-grabbed="true"` on the card), Arrow Right moves (announced), Escape puts it back in its column.                                              |
| move-announced-by-name | ✗ "Draggable item 8ab606d8-… was moved over droppable target …" | Announce with names: "Picked up Lumen Harbor partner portal.", "Lumen Harbor partner portal moved to Screening.", "Cancelled. Lumen Harbor partner portal returned to New." Never internal ids. |
| column-menu-opens      | ✓                                                             | As §7.                                                                                                                                                                                             |
| card-title-opens       | ✓                                                             | As §7.                                                                                                                                                                                             |
| focus-visible          | ✓                                                             | Every Tab stop shows a ring (cards included, §6).                                                                                                                                                 |

**axe**, scoped to the board: the product has four violations. The rebuild must have **zero**:

- `aria-toggle-field-name` (14 nodes): the card checkboxes are unnamed. Name them (above).
- `nested-interactive` (19 nodes): the card is a focusable button containing a link and a checkbox. Make the card a plain focusable group (`role="group"` with `tabindex="0"`, or an `<article tabindex="0">`) that is not itself a button, and keep the link and checkbox as its own stops.
- `aria-hidden-focus` (4 nodes, open state only): while the column menu is open, the board behind it is marked `aria-hidden` but its cards stay focusable. Don't hide the board; the menu's own focus handling is enough (or use `inert`, which also removes focus).
- `color-contrast` (7 nodes): the grey "New" buttons and totals at `#999999` on white. Draw them at `#6e6e6e` light / `#8f8f8f` dark and record it in the kit's theme note. Stage tags and icons pass or are exempt.

## 9. Kit conventions (how the verifier finds things)

- The board is a standing part: no `data-kesai-trigger` anywhere on the page.
- `data-kesai-part` on the board root (the 1211×804 box at x 229, y 88).
- `data-kesai-column` on each column's card stack (the element that contains its cards).
- `data-kesai-item` on every card (the focusable card element, the one with `aria-pressed` while picked up).
- `data-kesai-expand` with `aria-expanded` on each stage tag (it opens the column menu).
- Each card contains its title as an `<a href>` (the first link in the card) and its checkbox as `role="checkbox"` or `<input type="checkbox">`.
- An `aria-live="polite"` region (it can be visually hidden) for the move announcements.
- The demo page, `tools/kits/proof/app/demos/twenty-kanban-board.tsx`, must:
  - draw a plain page around the board (a 220px left column of the page background `#f1f1f1` / dark `#1d1d1d`, a 48px top bar reading "Opportunities", and a 40px view bar reading "By Stage · 14"), so the board lands at x 229, y 88;
  - support `?embed`, `&theme=dark`, `&bare` and `&host`, and post the proof app's "ready" message (see the other demos).
