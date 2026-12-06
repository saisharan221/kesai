# Command menu: clean-room spec (Twenty, docked side panel)

Reference: Twenty v2.68.1, commit 39f1800726f42361ac719098c9e96965cf490047, Companies list page, viewport 1440x900 (phone: under 768px wide).
This spec describes behaviour and visuals only. It contains no source code. The builder implements it from scratch under MIT.

How each value was obtained:

- **[T]** theme token or style rule in the source, resolved to a number.
- **[S]** measured from the captured screenshots (1.5x device pixels, converted to CSS px).
- **[R]** observed in the running app (capture notes from the keyboard and computed-style probes).
- **[I]** inferred from source logic and not checked in the app.

The root font size is 13px, so 1rem = 13px. [T]

---

## 1. Purpose and placement

The menu is a search field above a list of grouped commands. It answers "what can I do here?" for the current page.

- **Placement.** A panel docked to the right edge of the app, full viewport height. It is not a modal. It sits in the page's horizontal flex row, so opening it narrows the main content instead of covering it. There is no backdrop, no focus trap, and clicking the page does not close it on desktop. [T][R]
- **Width.** 400px by default. Users can resize it from 320px to 600px with a drag handle on its left edge (accessible name "Resize side panel"). The chosen width is remembered across sessions in local storage. Activating the handle without dragging closes the panel. [T] For the rebuild, resizing is optional. If you build it, keep the 320/600 bounds.
- **Height.** 100% of the app area: 900px at the reference viewport. [R]
- **Surface.** Panel background is the primary background. It has a 1px left border in the medium border colour, no shadow and no radius. [T][R]
- **Opening.**
  - ⌘K on macOS or Ctrl+K elsewhere toggles the menu from anywhere in the app. [T][R]
  - A trigger in the page header also opens it. It is a 24x24 outline icon button with a vertical three-dots icon, accessible name "Command Menu", and the tooltip "Command menu" with the shortcut. The trigger is hidden while the menu is open. [T]
  - When the menu opens, focus moves into the search field. [R]
- **Closing.**
  - The close button in the top bar.
  - Escape (two-stage, see section 5).
  - ⌘K / Ctrl+K again.
  - Running a command that navigates or acts usually closes it too. [T][R]
- **Open/close animation (desktop).**
  - Only the panel's outer wrapper moves: its width animates from 0 to the panel width (or back) over **300ms** with CSS `ease` timing. [T]
  - The inner panel keeps its full width and is clipped by the wrapper. The effect is the panel sliding in from the right while the page content narrows.
  - The contents stay mounted until the closing transition ends. While the panel is being resized, the transition is turned off.
- **Phone (viewport under 768px).**
  - The menu is a full-screen layer fixed above the app, attached at the document root.
  - It uses the primary background, a 1px left border in the medium colour, and the strong shadow (see section 7).
  - It slides in horizontally from 100% to 0% of its own width over **300ms**. [T] The easing curve on phone is unverified (see Open questions).
  - The top bar is 52px tall instead of 48px. [T]
  - The layer would close on a tap outside it, but because it covers the whole screen, in practice it closes with the close button or by running a command. [T]

## 2. Anatomy (top to bottom)

```
┌ panel (400 wide, border-left 1px) ───────────────────────────┐
│ TOP BAR 48h  [search field "Type anything..."]        [ × ]  │ ← border-bottom 1px
├──────────────────────────────────────────────────────────────┤
│ LIST (scrolls, padding 8 all sides)                          │
│  HEADING 32h  [icon]  View: All Companies                    │ ← border-bottom 1px
│   (8 gap)                                                    │
│  ROW 32h      [tile] Export View                (highlighted)│
│   (2 gap)                                                    │
│  ROW 32h      [tile] See deleted Companies                   │
│   (12 gap between sections)                                  │
│  HEADING      [icon]  Go to  Workflows, Agents, Settings… [⌄]│ ← collapsible
│  …                                                           │
│  ROW          [tile] Ask AI                          @    ›  │
└──────────────────────────────────────────────────────────────┘
```

### 2.1 Top bar

- **Height.** 48px desktop, 52px phone. [T][R: 48]
- **Layout.** Horizontal, items vertically centred. Padding is 0 top/bottom and 8px left/right. The gap between the field and the right controls is 16px. [T][R]
- **Look.** The background is the _secondary_ background, slightly off the panel colour. It has a 1px bottom border in the medium border colour. [T]
- **Search field.**
  - Plain text input with no border, no background and no focus ring (only the caret shows). It fills the remaining width. [T][R]
  - Text: 13px, regular (400), primary text colour, normal line height. [R]
  - Placeholder: "Type anything...", in the _light_ text colour. [T][S]
  - Accessible name: "Search". [R]
- **Close button.**
  - 24x24 square with a 16px X icon at stroke 1.6. [T]
  - Rest: background is the "transparent lighter" tint; border is 1px in the "transparent light" tint; icon is the secondary text colour. [T][R]
  - Radius: 8px (16px where squircle corners are supported, see section 7). [T][R: 16]
  - Hover background is the tertiary background. Pressed background is the quaternary background. The background transition is 100ms ease. [T]
  - Accessible name and tooltip: "Close side panel". Focus-visible ring as in section 2.5. [T][R]

### 2.2 List container

- **Scrolling.** The list scrolls vertically below the top bar. [T]
- **Padding.** 8px on all sides, so the effective row width at 400px is 383px (the panel border takes 1px). [T][R]
- **Keeping the highlight visible.** When the highlight moves, the highlighted row scrolls into view with "nearest" alignment and no smooth scrolling. [T]
- **Scroll margin.** The first row of each section has a 48px top scroll margin, so the section heading stays visible when scrolling up into it. [T]

### 2.3 Sections and headings

- **Section layout.** A section is a vertical stack: the heading, then an 8px gap, then the rows. Rows inside a section are 2px apart. Consecutive sections are 12px apart. [T][S: row pitch 34px = 32 + 2]
- **Heading.**
  - 32px tall. Padding-left is 4px. Gap between parts is 8px. [T]
  - 1px bottom border in the medium border colour. Text is not selectable. [T]
- **Heading icon slot.**
  - 24px wide, centred, so heading text lines up with row labels. [T]
  - The icon is 16px in the secondary text colour.
  - Some headings show a context avatar instead: the Workspace heading shows a small lettered workspace avatar ("N"), and the Object heading shows the object's own coloured icon. [S]
- **Heading text.**
  - 13px, medium (500), primary text colour. Long text truncates with an ellipsis and a tooltip. [T][S]
  - When a section has a context, the heading reads "<Heading>: <context>", for example "View: All Companies" or "Object: Companies". [T][S]
- **Collapsible heading** (only the "Go to" and "Create record" sections).
  - The heading is itself a highlightable row. Arrow keys can land on it, and Enter toggles it. When highlighted, it gets the highlight background and a 4px radius (8px squircle). [T]
  - **Preview text.** When collapsed, a preview follows the heading text. It lists the first **3** item labels separated by ", ", with "…" appended if there are more than 3. [T][S]
    - If a label begins with the heading word ("Go to Workflows"), that prefix is removed ("Workflows").
    - For "Create record", the preview uses the target type's singular name. For "Go to", it uses the destination's plural name.
    - Preview style: 13px, regular, _light_ text colour, one line, ellipsis, fills the space before the chevron.
  - **Chevron toggle.**
    - Right-aligned 24x24 ghost icon button (transparent at rest, "transparent light" on hover). [T]
    - The 16px chevron points down when collapsed and up when expanded, at stroke 1.6. The icon is the secondary text colour.
    - Accessible name: "Expand <Heading>" or "Collapse <Heading>". It carries `aria-expanded` and a tooltip with the same text.
    - It is **not** in the Tab order (tabindex -1), and pressing the mouse on it does not take focus from the search field. [T]
  - **Expanding** shows the section's rows below the heading with no animation. [I] On the reference page, expanding "Go to" grows the list from 21 to 62 rows. [R]

### 2.4 Rows

- **Box.**
  - Full width, minimum height 32px, no vertical padding, 4px horizontal padding. [T][R]
  - Radius 4px, or **12px** where squircle corners are supported (measured 12px). [T][R]
  - Horizontal layout, vertically centred, 8px gap between parts. [T][R]
- **Type.** Inter, 13px, regular (400), normal line height. Label and icon are the _secondary_ text colour. [T][R]
- **Icon tile.**
  - The leading icon sits in a tile with 4px padding around a 16px icon at stroke 1.6, so the tile is 24x24. [T][S]
  - Tile background is the "transparent light" tint at every state. Tile radius is 4px (8px squircle). [T]
- **Label.** One line. Truncates with an ellipsis and shows the full label in a tooltip on overflow. [T]
- **Secondary text (optional).** Follows the label inline, 4px after it, introduced by a middle dot "·" with 4px after the dot. It uses the _light_ text colour and truncates. Example: "Go to Experience · Settings", or the Ask AI fallback's quoted query. [T][S]
- **Shortcut hint (optional, right side).**
  - Plain text, **not** a chip: no background, border or padding. [T][S]
  - About 12px (0.92rem = 11.96px), regular, _light_ text colour.
  - A sequence reads "G then C": the keys, then the word "then", all in the light colour. Each key is a separate keyboard-key element styled as inherited text.
  - Modifier combinations use platform glyphs, for example "⌘↵". [T][R]
  - It is exposed as one image-role element whose accessible label spells out the keys. [T]
- **Submenu indicator (optional).** Rows that open a sub-page (the "Ask AI" row in the default list) end with a 14px right chevron in the _light_ colour. When the sub-page is open, the chevron rotates 90°. [T][S]
- **States.**

  | State                                                 | Background               | Text      | Other                                                                                                                          |
  | ----------------------------------------------------- | ------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
  | Rest                                                  | transparent              | secondary |                                                                                                                                |
  | Highlighted (keyboard or default)                     | "transparent light" tint | secondary |                                                                                                                                |
  | Hover (only on devices that can hover)                | "transparent light" tint | secondary | Does not move the highlight. A hovered row and the highlighted row can both show the tint at the same time. [R][S]             |
  | Keyboard focus (Tab)                                  | as highlighted           | secondary | 2px solid accent outline with 1px offset, shown only for keyboard focus. Focusing a row also moves the highlight to it. [T][R] |
  | Disabled (status rows such as "Searching records...") | transparent              | tertiary  | Not clickable, no hover tint.                                                                                                  |

  The background transition is 75ms ease. [T]
- **Element.** Rows that do something are native `button` elements, and pointer click runs them. Rows with no action are plain elements that are not focusable. [T][R]

### 2.5 Focus ring

On `:focus-visible`: a 2px solid outline in the accent colour, offset 1px, following the row's radius. There is no box-shadow. [T][R] The search field shows no ring.

### 2.6 Footer

There is none. The list runs to the bottom edge. [S]

## 3. Content model (neutral naming)

**Group**

| Field         | Meaning                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `key`         | Stable id, unique within the menu.                                                                       |
| `title`       | Heading text ("View", "Object", "Workspace", "Go to", "Create record", "Developer", "Ask AI", "Search"). |
| `context?`    | Optional context label shown as "title: context" (current view name, current object name).               |
| `icon`        | Heading icon, or a context avatar.                                                                       |
| `collapsible` | When true, the group is collapsed by default and shows a preview.                                        |
| `order`       | Fixed group order (see below).                                                                           |

**Item**

| Field           | Meaning                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `key`           | Stable id.                                                                                                                       |
| `group`         | Group key.                                                                                                                       |
| `title`         | Label. It may be built from the page context, e.g. "See deleted Companies".                                                      |
| `detail?`       | Secondary text shown after a middle dot. It is also searched.                                                                    |
| `icon`          | Leading icon.                                                                                                                    |
| `keys?`         | Shortcut as a sequence of steps, e.g. `["G","C"]` shown as "G then C". It is also searched, as the keys joined together ("gc").  |
| `pinned?`       | Pinned items come before other items in their group.                                                                             |
| `kind`          | `command` (normal), `fallback` (shown only when a query matches no command), or `prompt` (the generated "Ask AI · “query”" row). |
| `opensSubpage?` | Shows the right chevron. Running it navigates inside the panel instead of closing it.                                            |
| `disabled?`     | Status rows.                                                                                                                     |
| `run()`         | Action.                                                                                                                          |

**Group order (fixed).** Selection (only when records are selected) → View → Object → Workspace → Go to → Create record → Developer → Ask AI → Search. Empty groups are not rendered. [T]

**Which groups and items appear depends on the page.** For example, the phone capture has no Developer group and no "Collapse sidebar" item. [S]

**Example: default list on the Companies page (labels from the screenshot).** [S][R]

- **View: All Companies**: Export View · See deleted Companies
- **Object: Companies**: Create Company · Import Companies · Create View · Edit Layout
- **Workspace**: Compose Email · Compose Campaign · Quick Lead · Collapse sidebar · Copy link to page · Change theme to dark · Change theme to light
- **Go to** (collapsed, preview "Workflows, Agents, Settings…")
  - When expanded: Go to Workflows (G then W) · Go to Agents (G then A) · Go to Settings (G then S) · Go to Experience · Settings · Go to Apps preferences · Settings · Go to General · Settings · …
  - With the query "compan": Go to Companies (G then C).
- **Create record** (collapsed, preview "Dashboard, List, Note…")
- **Developer**: Show logs
- **Ask AI**: Ask AI (hint "@", submenu chevron) · New chat · Open chat
- **Search**: Search (hint "/")

## 4. States

| State                                  | What the user sees                                                                                                                                                                                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Default (just opened, empty query)** | The search field is focused with an empty placeholder. All non-collapsible groups are expanded, and "Go to" and "Create record" are collapsed with previews. The **first row in the list** (Export View) is highlighted. [R][S]                                                                   |
| **Highlighted via arrows**             | Arrow Down ×3 from the field moves the highlight to "Import Companies". The highlight passes through every selectable row in visual order, including collapsible headings. Focus stays in the field. [R]                                                                                          |
| **Hover**                              | The pointer over "Import Companies" tints that row, while the highlight stays on "Export View". [R][S]                                                                                                                                                                                            |
| **Keyboard focus**                     | Tab from the field goes to Close, then to the first row (Export View), which gets the 2px accent outline. The highlight follows the focused row. [R][S]                                                                                                                                           |
| **Section expanded**                   | The chevron or Enter on the heading expands the group. The preview text disappears and the chevron points up. [R][S]                                                                                                                                                                              |
| **Filtered (query "compan")**          | Only matching items remain, and groups with no matches disappear. Collapsible groups are **auto-expanded** while a query is present. An "Ask AI" group appears with the prompt row "Ask AI · “compan”" and the hint ⌘↵. The first matching command (See deleted Companies) is highlighted. [R][S] |
| **No match (query "qzxv")**            | Two rows remain: "Ask AI · “qzxv”" (hint ⌘↵) and the fallback "Search" (hint "/"). There is no "No results" text and no loading or error state, because filtering is local. [R] Per the source, no row is pre-highlighted here unless the query reads as a question; see section 5. [I]           |
| **Phone**                              | The same content fills the screen with a 52px top bar. There is no hover state, and the arrow-key highlight needs a hardware keyboard. [S][T]                                                                                                                                                     |

## 5. Keyboard model

| Key                   | Context                    | Behaviour (Twenty)                                                                                                                                                                                                         |
| --------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ⌘K / Ctrl+K           | anywhere                   | Toggles open and closed. On open, focus goes to the field. [R]                                                                                                                                                             |
| Arrow Down / Arrow Up | field focused              | Moves the highlight to the next or previous selectable item (rows and collapsible headings) in visual order. **Clamps at the ends, with no wrap.** If nothing is highlighted, either key highlights the first item. [T][R] |
| Arrow Left / Right    | field focused              | Moves the text caret only. [T]                                                                                                                                                                                             |
| Home / End            | field focused              | Moves the caret only. The list has no Home/End binding. [T]                                                                                                                                                                |
| Enter                 | field focused              | Runs the highlighted item. On a collapsible heading, it toggles the group. [R][T]                                                                                                                                          |
| ⌘↵ / Ctrl+↵           | query present              | Sends the query to Ask AI (the prompt row), whatever is highlighted. [T]                                                                                                                                                   |
| Escape                | field focused              | If the query is non-empty, **clears it** and the menu stays open. If the query is empty, closes the menu. On a sub-page, Escape goes back one page instead of closing. [T]                                                 |
| Escape                | focus elsewhere in panel   | Same two-stage behaviour, handled before other listeners. [T]                                                                                                                                                              |
| Backspace             | empty field, on a sub-page | Goes back one page. It does nothing on the root list. [T]                                                                                                                                                                  |
| Tab                   | panel                      | The order is field → Close → each actionable row in order → out of the panel into the page. There is no trap. Collapsible headings and their chevrons are skipped. [R]                                                     |
| Shift+Tab             | panel                      | Reverse order. [I]                                                                                                                                                                                                         |
| Typing                | field                      | Filters immediately on each keystroke. No request is sent. [R]                                                                                                                                                             |

**Matching.**

- Comparison ignores case and diacritics (accents are stripped, e.g. "é" matches "e").
- An item matches if the query is a **contiguous substring** of "title + space + detail", or of the item's shortcut keys concatenated ("gc" matches an item with G then C). It is not fuzzy. [T]
- Results keep their original order: fixed group order, pinned items first, then source order. Nothing is ranked by match quality. [T]
- "Go to" also includes extra settings destinations that match the query (e.g. "Go to General · Settings"). [T]
- A query that is only whitespace counts as empty for showing groups and the prompt row. [T]

**Highlight on filter.**

- Each keystroke cancels any arrow-key choice and re-applies the default highlight [T]:
  - If any command matches, the first matching command in display order is highlighted.
  - Otherwise, if the query looks like a question (ends with "?" or has 4 or more words), the Ask AI prompt row is highlighted.
  - Otherwise nothing is highlighted, and Arrow Down then highlights the first row.
- When the query is cleared, the highlight returns to the first row.

**Collapsed groups while filtering.**

- Collapsible groups open automatically whenever the query is non-empty, so matches are never hidden. [T][S]
- If the user toggles a group during a query, that choice applies only to that exact query and resets when the query changes. [T]
- With an empty query, the groups return to collapsed. [T]

**Fallbacks.**

- The prompt row is added only when a query is present and the user has AI permission. It appears whether or not commands match. [T]
- Items of kind `fallback` (e.g. "Search") appear only when the query matches **no** command. They are shown in the Search group. [T]

## 6. Accessibility

**As shipped:**

- The panel is an `aside` element, so its role is complementary. It has no accessible name. [R][T]
- The field is a plain text `input` named "Search". It has no combobox role, no `aria-controls`, no `aria-expanded`, and no `aria-activedescendant`. [R]
- Rows are plain `button`s, or non-focusable elements when they have no action. They have no option role and no `aria-selected`. The highlight is only a data attribute plus background. [R]
- Section headings are plain text. They are not headings and do not label a group. [T]
- The chevron button has an accessible name and `aria-expanded`, but it cannot be reached with Tab. [T][R]
- Shortcut hints are image-role elements with spelled-out labels. [T]
- axe reports 0 violations in the default and filled states. [R]

**Required fixes in the rebuild:**

1. **Announce the highlight.**
   - Give the field the combobox role (`aria-expanded="true"` while the list is visible, `aria-controls` pointing to the list, `aria-autocomplete="list"`).
   - The list is a listbox, each group is a `group` labelled by its heading, and each row is an `option` with a stable id.
   - Keep DOM focus in the field and point `aria-activedescendant` at the highlighted option. Set `aria-selected="true"` on that option only.
   - Collapsible headings should be reachable options too, or a button with `aria-expanded`. Announce their expanded state.
   - Optionally use a polite live region for the result count ("3 results").
2. **Restore focus on close.**
   - When the menu opens, record the element that had focus (the trigger, or e.g. the Filter button if ⌘K was pressed there).
   - On every close path (Escape, close button, ⌘K, running a command that does not navigate away), return focus to that element if it is still connected. Otherwise focus the trigger.
   - Twenty currently drops focus to the document body. [R]

Also recommended (not in Twenty):

- Give the panel an accessible name ("Command menu").
- Add Home/End to jump to the first and last option.
- Make Tab move focus out of the field without changing the highlight. Twenty's row buttons still being Tab stops is acceptable, but with the combobox pattern they are better removed from the Tab order (tabindex -1).

## 7. Measured values (apply directly)

**Sizes**

| Item                                     | Value                                                             | Source |
| ---------------------------------------- | ----------------------------------------------------------------- | ------ |
| Panel width / min / max                  | 400 / 320 / 600 px                                                | T, R   |
| Panel left border                        | 1px, border-medium                                                | T      |
| Open/close                               | width 0↔400, 300ms, `ease`                                        | T      |
| Phone breakpoint                         | < 768px viewport, full screen, slide x 100%→0, 300ms              | T      |
| Top bar height                           | 48px (phone 52px)                                                 | T, R   |
| Top bar padding / gap                    | 0 8px / 16px                                                      | T, R   |
| Top bar bottom border                    | 1px, border-medium                                                | T      |
| Field font                               | 13px / 400                                                        | R      |
| Close button                             | 24×24, 1px border, radius 8 (16 squircle)                         | T, R   |
| List padding                             | 8px                                                               | T      |
| Section gap / heading→rows gap / row gap | 12 / 8 / 2 px                                                     | T, S   |
| Heading height, padding-left, gap        | 32px, 4px, 8px; 1px bottom border                                 | T      |
| Heading text                             | 13px / 500, primary                                               | T      |
| Preview                                  | 13px / 400, light, first 3 labels + "…"                           | T, S   |
| Row min-height, padding-x, gap           | 32px, 4px, 8px                                                    | T, R   |
| Row radius                               | 4px (12px squircle, measured 12)                                  | T, R   |
| Row text                                 | 13px / 400, secondary                                             | T, R   |
| Icon tile                                | 24×24 (4px padding, 16px icon, stroke 1.6), radius 4 (8 squircle) | T, S   |
| Inline detail                            | 4px gap, "·" + 4px, light colour                                  | T      |
| Shortcut hint                            | 11.96px, light, no chip; "then" between steps                     | T, S   |
| Submenu chevron                          | 14px, light                                                       | T      |
| Focus ring                               | 2px solid accent, offset 1px                                      | T, R   |
| Row background transition                | 75ms ease                                                         | T      |
| Button background transition             | 100ms ease                                                        | T      |
| Font family                              | Inter, sans-serif; line-height normal                             | T, R   |

**Colours** (the P3 neutral greys convert to the sRGB hex shown)

| Role                                                                 | Light                                                       | Dark                                                      | Source |
| -------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------- | ------ |
| Panel background (primary)                                           | #ffffff                                                     | #171717                                                   | T, R   |
| Top bar background (secondary)                                       | #fcfcfc                                                     | #1b1b1b                                                   | T, R   |
| Border medium (panel edge, top bar, headings)                        | #ebebeb                                                     | #222222                                                   | T      |
| Text primary (field text, heading text)                              | #333333                                                     | #ebebeb                                                   | T      |
| Text secondary (row label, row icon, heading icon, chevron)          | #666666                                                     | #b3b3b3                                                   | T, R   |
| Text tertiary (disabled rows)                                        | #999999                                                     | #818181                                                   | T      |
| Text light (placeholder, preview, detail, shortcut, submenu chevron) | #b3b3b3                                                     | #666666                                                   | T      |
| Highlight / hover / icon tile ("transparent light")                  | rgba(0,0,0,0.039)                                           | rgba(255,255,255,0.059)                                   | T, R   |
| Close button background ("transparent lighter")                      | rgba(0,0,0,0.02)                                            | rgba(255,255,255,0.031)                                   | T, R   |
| Close button border                                                  | rgba(0,0,0,0.039)                                           | rgba(255,255,255,0.059)                                   | T, R   |
| Close button hover (tertiary)                                        | #f1f1f1                                                     | #1d1d1d                                                   | T      |
| Close button pressed (quaternary)                                    | #ebebeb                                                     | #222222                                                   | T      |
| Ghost chevron button hover                                           | rgba(0,0,0,0.039)                                           | rgba(255,255,255,0.059)                                   | T      |
| Focus ring (accent), same in both themes                             | #3e63dd (P3 0.276 0.384 0.837)                              | #3e63dd                                                   | T, R   |
| Phone shadow                                                         | 2px 4px 16px rgba(0,0,0,0.161), 0 2px 4px rgba(0,0,0,0.078) | 2px 4px 16px rgba(0,0,0,0.16), 0 2px 4px rgba(0,0,0,0.08) | T      |

**Squircle note.** In browsers that support `corner-shape` (Chromium 139+), Twenty doubles its radius tokens and draws superellipse corners. The captures were taken in such a browser, which is why rows measure 12px and the close button 16px. Without squircles, the same elements use 4px and 8px round corners. [T]

## 8. Open questions / unverified

- **Phone easing.** The slide uses an animation library's default curve with a 300ms duration. The exact curve (spring vs ease-in-out) was not measured. Suggest 300ms ease-out.
- **Reduced motion.** The desktop width transition is **not** disabled under `prefers-reduced-motion`. Only one rare variant (shrinking from full width) honours it. The rebuild should drop the animation under reduced motion. [T]
- **Highlight on a non-matching query.** For a query that matches nothing and is not question-like, the source suggests nothing is highlighted. This was not confirmed in a screenshot.
- **Arrow keys with a row focused.** When a row button has DOM focus (after Tab), the source moves DOM focus along with the highlight. Whether Arrow keys work in that state was not tested. The rebuild should keep focus in the field (combobox pattern), which makes this moot.
- **"/" and "@" in the field.** These are global shortcuts (open record search / Ask AI) shown as hints on the Search and Ask AI rows. Whether typing them inside the field triggers the shortcut or inserts the character was not tested. Twenty appears to suppress such global keys while a text field has focus. The rebuild should insert the character.
- **Expand/collapse animation.** None was observed in the source. The rows appear and disappear instantly.
- **Hover and highlight on the same row.** Both set the same single background, so the tint does not get darker when they coincide. [I] Whether a distinct hover tint would read better is a design choice for the rebuild.
- **Inline record results.** Twenty can also show matching records under Search ("Searching records...", "No records found", "See in search results"). That is behind a feature flag and was off in the capture. It is out of scope for the rebuild.
- **Empty-state text.** A generic centred "No results found" line (64px tall, 13px, light colour) exists in the list shell, but this menu never shows it, because fallback rows take its place.
- **Close by outside click on desktop.** It does not happen. Confirmed from the source layout (non-modal), not tested by clicking.
