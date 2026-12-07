# Navigation drawer: clean-room spec (Twenty, left sidebar)

Reference: Twenty v2.68.1 (commit 39f1800726f42361ac719098c9e96965cf490047), running locally, Companies list page, viewport 1440×900.

This spec describes what the running product does and how it looks. It contains no source code and no names from the product's source. Build it from scratch under MIT.

- **[R]** computed style or behaviour read from the running app in a browser.
- **[S]** measured from the captured screenshots (1.5× device pixels, shown here as CSS px).

Colours are the browser's Display-P3 values with the sRGB hex beside them. Greys convert one to one (p3 0.2 → `#333333`, 0.4 → `#666666`, 0.6 → `#999999`, 0.702 → `#b3b3b3`, 0.506 → `#818181`, 0.922 → `#ebebeb`).

---

## 1. What it is

The app's left column: who you are (the workspace switcher), where you can go (a list of the workspace's objects), and a few global buttons. It is always on the page; nothing opens it.

From top to bottom:

1. **Header** (48px): the workspace switcher (letter avatar, workspace name, chevron), then two icon buttons, **Search** and **Collapse sidebar**.
2. **Mode tabs** (40px): **Home** (icon and label, active), **AI** and **Settings** (icon only).
3. **Workspace section:** a small "Workspace" title, then one link per object. Two of the rows are **groups** that expand in place to show child links.
4. A vertical **resize handle** on the drawer's right edge.

The page around it (top bar, table) is not part of the kit, but the demo must draw the drawer in the same place (§9).

## 2. Box and placement [R]

- The drawer is **220×900** at x 0, y 0 on a 1440×900 page: the full height of the viewport.
- Background: the page surface, `#f9f9f9` light, `#191919` dark. There is no border on its right edge; the content panel beside it (x 221 on) draws its own.
- All text is Inter, 13px, `#333333` light / `#ebebeb` dark unless stated.

Phone: the product doesn't show this drawer at 390px wide (a bottom tab bar replaces it), so no phone state was captured. The kit may hide it under 768px or keep it; the verifier only checks light and dark at 1440×900.

## 3. Header [R]

The header is 220×48 with 8px left and right padding and a 1px bottom border, `#ebebeb` light / `#222222` dark.

| Element            | Box (x, y, w×h)  | Look                                                                                                                                                                                                                       |
| ------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace switcher | 8, 10, 154×28    | A button: 3px padding, 1px transparent border, 8px gap, rounded (16px squircle, see §6.4). Contents below.                                                                                                                 |
| Avatar             | 12, 16, 16×16    | Square, radius 4px, background `#ffdcd3` (p3 0.996 0.868 0.835) with the letter **N** at 12px weight 500 in `#5c271f`. Dark: background `#4e1511`, letter `#fbd3cb`.                                                      |
| Workspace name     | 36, 16, 98×16    | "Northstar Demo", 13px weight 500, primary text. It truncates with an ellipsis to the space left: the screenshots show "Northstar De…".                                                                                  |
| Chevron            | 142, 16, 16×16   | Chevron-down icon, `#999999` light / `#818181` dark.                                                                                                                                                                       |
| Search             | 162, 12, 24×24   | Icon button: transparent, 1px transparent border, 16px squircle radius; a 14×14 magnifier icon in `#666666` light / `#b3b3b3` dark. Hover: a light grey background (100ms ease).                                          |
| Collapse sidebar   | 188, 12, 24×24   | The same, with a "sidebar collapse" icon (a rectangle with a left panel).                                                                                                                                                  |

The switcher opens a small menu (a `role="menu"`, 200×143, top-left at x 13, y 7, over the header) listing the workspace (avatar + "Northstar Demo"), "Theme: System", "Open in: Side panel" and "Invite user". The kit needs only a menu that opens and closes (§7); its rows can be static.

## 4. Mode tabs [R]

- A row at x 6, y 48, 208×40 with a 1px bottom border, `#f1f1f1` light / `#1d1d1d` dark. The tabs are 28px tall, at y 54, 2px apart.
- **Home** (active): 69×28, padding 0 6px, gap 4px, radius 4px. A 16px home icon and "Home" at 13px weight 500 in primary text. Background `color(display-p3 0 0 0 / 0.039)` light / `color(display-p3 1 1 1 / 0.059)` dark.
- **AI** (x 77) and **Settings** (x 107): icon only, 28×28, a 16px chat-bubble and gear icon in `#999999` light / `#818181` dark, no background. Hover: the active background and primary text (150ms ease).
- The group has `aria-label="Navigation modes"`; the active tab carries `aria-current="true"`. Only Home matters for the demo; AI and Settings can fire `kesai:run`.

## 5. Workspace section [R]

### 5.1 Title row

- 208×28 at x 6, y 96; padding 4px 2px 4px 4px.
- "Workspace" at x 10, 11px (11.05px) weight 600, `#999999` light / `#818181` dark (but see §8: the kit darkens it).
- A 12px chevron after the title and an **Edit navigation** pencil button (24×24 at x 188, y 98, icon `#999999`) are invisible at rest and appear when the title row is hovered or the button has focus.

### 5.2 Rows

Eight rows, each 208×28, at x 6, starting at y 126 and every 30px (28 plus a 2px gap):

| y   | Label         | Icon (Tabler set, MIT, 16px, stroke 2) | Icon colour light / dark | Kind                     |
| --- | ------------- | -------------------------------------- | ------------------------ | ------------------------ |
| 126 | Companies     | building-skyscraper                    | `#3358d4` / `#5472e4`    | link, the current page   |
| 156 | People        | user                                   | `#3358d4` / `#5472e4`    | link                     |
| 186 | Opportunities | target-arrow                           | `#dd3e42` / `#ec5e5e`    | link                     |
| 216 | Tasks         | checkbox                               | `#0d9b8a` / `#0db39e`    | link                     |
| 246 | Notes         | notes                                  | `#0d9b8a` / `#0db39e`    | link                     |
| 276 | Dashboards    | layout-dashboard                       | `#838383` / `#7b7b7b`    | link                     |
| 306 | Automations   | settings-automation                    | `#ef5f00` / `#ff791b`    | group (collapsed), chevron-right |
| 336 | Campaigns     | send                                   | `#8347b9` / `#9a5cd0`    | group (collapsed), chevron-right |

Row anatomy:

- Padding 4px, 1px transparent border, radius 16px squircle (§6.4).
- Inside, at x 11: the 16×16 icon, then the label at x 35 (an 8px gap), 13px **weight 500**.
- Label colour: `#666666` light / `#b3b3b3` dark; the current page's label is primary text (`#333333` / `#ebebeb`).
- A group shows a 14×14 chevron-right in the label colour 4px after its label (Automations at x 118, Campaigns at x 109).
- **Current page:** background `color(display-p3 0 0 0 / 0.039)` light / `color(display-p3 1 1 1 / 0.059)` dark, and primary text.
- **Hover:** the same background and primary text on the row under the pointer.

### 5.3 An open group [R]

Clicking **Automations** opens it and goes to its first child, so in the captured `open` state:

- Automations stays at y 306 with its chevron now pointing down, label colour unchanged.
- Three child rows follow, each 28px tall at 30px steps: **Workflows** (y 336, gear icon), **Workflow Runs** (y 366, dashed-clock icon), **Agents** (y 396, robot-face icon). Child icons are drawn in the row's text colour, not a hue.
- Each child's icon sits at x 36 and its label at x 60.
- A tree line in the 25px gutter: a 1px vertical line at x 19, `#d6d6d6` light / `#484848` dark, running down the children. Each child has a 8×14 elbow (left and bottom 1px borders in `#999999` light / `#818181` dark, bottom-left radius 4px) joining the line to the row at its middle.
- **Workflows** is now the current page (grey background, primary text), and Companies is not.
- Campaigns moves down to y 426.

Pressing **Enter** on a focused group only toggles it (no navigation).

## 6. Interaction states (the captures to match)

Screenshots: `tools/sites/content/twenty/companies.navigation-drawer.<state>.<light|dark>.webp` (whole page at 1.5×; the drawer is the left 220px).

| State                 | How                                                          | What changes                                                                                                                        |
| --------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| default (light, dark) | Loaded on Companies                                          | As above                                                                                                                            |
| hover (light, dark)   | Pointer over the **People** link                             | People gets the current-page background and primary text; Companies keeps its own.                                                  |
| focus (light, dark)   | Tab from the page start until focus reaches the first link   | Companies shows a focus ring (§6.3). The tab stops before it are listed in §7.                                                      |
| open (light, dark)    | Click Automations                                            | §5.3                                                                                                                                |

### 6.1 Motion [R]

Background and colour changes ease over 100–150ms. The captures freeze motion, so it isn't scored.

### 6.2 Selected

The current page row is the selected row; it shows in default.

### 6.3 Focus rings [R]

- Links and the workspace switcher: the browser's default focus ring (a 2px rounded ring in the system blue, `#005fcc` light / `#99c8ff` dark, 1px outside the box). The focus screenshot shows it around Companies.
- Icon buttons and tabs: a 2px solid outline in the accent `#3e63dd` (p3 0.276 0.384 0.837).
- Either is fine for the kit as long as every Tab stop gets a visible ring.

### 6.4 Corners [R]

Rows, the switcher and the icon buttons have `border-radius: 16px` drawn as a **squircle** (`corner-shape: squircle` in Chromium). On a 28px row it looks like an 8px round corner. Use `border-radius: 16px; corner-shape: squircle` and fall back to `border-radius: 8px` where `corner-shape` isn't supported (`@supports`). The tabs use a plain 4px radius.

## 7. Keyboard and Tab order [R]

Tab from the page start visits, in order: the switcher, Search, Collapse sidebar, Home, AI, Settings, Edit navigation, the eight rows (Companies … Campaigns), then the resize handle (a focusable `role="separator"` named "Resize navigation drawer"). That is 16 stops.

- **Enter / Space** on the switcher opens its menu with focus inside; **Escape** closes it and returns focus to the switcher. The switcher has `aria-expanded` and `aria-haspopup="menu"`.
- **Enter** on a group toggles it; `aria-expanded` follows (false → true → false) and its child links appear and disappear.
- **Enter** on a link should go to its page. The product doesn't (see §8).

## 8. Accessibility: what the rebuild must do

The verifier runs these on the rebuild and on the product. The product fails four (✗); the rebuild must pass all.

| Check               | Product                                              | Rebuild must                                                                                                                                                        |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| nav-landmark        | ✗ plain divs                                          | Make the drawer (or the element around the links) a `<nav aria-label="Main">` landmark.                                                                             |
| current-page-marked | ✓                                                    | Exactly one row, the current page, has `aria-current="page"`.                                                                                                       |
| nav-links-reachable | ✓                                                    | Every row (links and group toggles) is in the Tab order.                                                                                                            |
| enter-follows-link  | ✗ Enter on a focused link does nothing               | Rows are real `<a href>` links; Enter follows them. In the demo, prevent the navigation and fire `kesai:run` with `{ value: "<label>" }` instead, and move `aria-current` to it. |
| group-expands       | ✓                                                    | Group rows are `<button aria-expanded>`; Enter toggles them and shows / hides their children.                                                                       |
| switcher-opens      | ✓                                                    | As §7.                                                                                                                                                              |
| controls-named      | ✓                                                    | Icon-only buttons and tabs have `aria-label`s ("Search", "Collapse sidebar", "AI", "Settings", "Edit navigation"); the separator has one too.                       |
| focus-visible       | ✗ Edit navigation stays invisible when focused        | Every Tab stop shows a ring. Make the Edit navigation button visible (opacity 1) while it or its title row has focus.                                               |

**axe**, scoped to the drawer: the product has one violation, `color-contrast` (the "Workspace" title, `#999999` on `#f9f9f9` is 2.7:1). The rebuild must have **zero**: draw small grey text (the section title) at `#6e6e6e` light / `#8f8f8f` dark and record it in the kit's theme note. Icons are exempt.

## 9. Kit conventions (how the verifier finds things)

- The drawer is a standing part: no `data-kesai-trigger` anywhere on the page.
- `data-kesai-part` on the drawer root, the 220×900 box at x 0, y 0.
- `data-kesai-item` on every row: the eight links and group toggles, and the child links of an open group.
- `data-kesai-expand` on each group toggle (with `aria-expanded`).
- `data-kesai-switcher` on the workspace switcher.
- The demo page, `tools/kits/proof/app/demos/twenty-navigation-drawer.tsx`, must:
  - draw the drawer at x 0, y 0, 220×900, and a plain page beside it (from x 221, as in the screenshots; only the drawer's 220px is scored, so it may be an empty panel);
  - start with Companies as the current page and both groups closed;
  - make a click on a group open it **and** make its first child current (as §5.3), so the open state matches; Enter only toggles;
  - support `?embed`, `&theme=dark`, `&bare` and `&host`, and post the proof app's "ready" message (see the other demos).

## 10. Demo data

Workspace "Northstar Demo" (avatar letter N). Rows and groups exactly as §5.2 and §5.3. The links can point at `#companies`, `#people`, and so on.
