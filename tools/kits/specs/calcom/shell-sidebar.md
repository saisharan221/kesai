# App sidebar: clean-room spec (Cal.com signed-in app sidebar)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types page,
viewport 1440x900. This spec describes what the part does and how it looks. It contains no source
code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x; the captures show the whole page and the part
  is the left column, 224x900).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-types.shell-sidebar.<state>.<variant>.webp`. Where this spec and
a screenshot disagree on a colour or a gap, the screenshot wins.

---

## 1. Purpose

The left column of every signed-in page: the user menu and a search button at the top, the main
links in the middle (one current), two expandable groups (Apps, Insights), and a few utility links
with a copyright line at the bottom. The part (what the visual check crops) is the whole column,
224x900 at 1440x900.

## 2. Anatomy and layout [M][S]

```
┌ 224 x 900, fill #f6f7f9, padding 0 12px ─┐
│ (◉) Mara Quillon  ˅            🔍         │  user menu 164x37 (avatar 20 + name 14/w500 + chevron), search 32x32
│                                           │
│█ 🔗 Event types                          █│  current: fill #e5e7eb, radius 8
│  🗓 Bookings                         [2]   │  count badge, amber
│  ⏱ Availability                           │  links 199x32, padding 6px 8px, ~2px apart
│  👥 Teams                                 │
│  ▦ Apps                             ˅     │  group toggle (button)
│      App store                            │   ↳ sub-links when open, indented to the label
│      Installed apps                       │
│  ⑂ Routing                                │
│  ⚡ Workflows                              │
│  📊 Insights                         ˅     │  group toggle (button)
│                                           │
│  ↗ View public page                       │  bottom block, pinned to the foot
│  ⧉ Copy public page link                  │
│  ⚙ Settings                               │
│  © 2026 Cal.com, Inc. v.6.2.0-sh          │  ~9px grey line
└───────────────────────────────────────────┘
```

- **Column**: 224px wide, full height, fill #f6f7f9 (dark #171717), padding 0 12px; at its right
  edge the page (#ffffff; dark #0f0f0f) begins. [M]
- **User menu** (top, about 16px down): a button 164x37, padding 6px 8px, radius 10px: a 20px
  round avatar with a small green presence dot, 8px gap, the name "Mara Quillon" 14px weight 500
  #000 (dark #fff), then a 16px down chevron in grey. To its right a 32x32 icon button (padding 8,
  radius 8) with a 16px search icon #3c3e44 (dark #d4d4d4). [M][S]
- **Links** (about 24px below the user menu): 199x32, padding 6px 8px, radius 8px; a 16px line icon,
  12px gap, label 14px/20px weight 500 #3c3e44 (dark #d4d4d4). Rows are about 34px apart. [M][S]
  - Current (Event types): fill #e5e7eb (dark #404040), text #070a0d (dark #fafafa). [M]
  - Hover: a grey fill (read it from `hover.*`). [S]
  - Focus (keyboard): a visible ring around the link (`focus.*` shows a light edge in dark). Use a
    2px ring, at least 3:1. [S]
- **Count badge** on Bookings: right-aligned in the row, about 20x21, radius 6px, label "2" 12px
  weight 500. Light: a pale amber fill (about #fdeedc) with dark orange text (about #a1460a); dark:
  a dark red-brown fill (about #7a2e14) with a light text. Read the exact colours from the
  screenshots. [S]
- **Group toggles** (Apps, Insights): same box as a link, with a 16px chevron at the right, down
  when closed, up when open. Open shows sub-links under it: label only (no icon), 14px weight 500,
  indented so the label starts about 32px further right than the parent's icon, rows about 34px
  apart. [M][S]
- **Bottom block**: pinned to the bottom, about 12px from it: three links in the same style (View
  public page, Copy public page link, Settings), then the copyright line "© 2026 Cal.com, Inc.
  v.6.2.0-sh" about 9px, grey. [S]
- **Icons** (simple line icons, 16px): link, calendar, clock, two people, 2x2 grid, a forking arrow
  (Routing), a lightning bolt, a bar chart (Insights), an external-link arrow, two stacked squares,
  a gear. [S]

## 3. Content model (neutral naming)

- `user`: `{ name, avatarUrl? }` (default "Mara Quillon", a plain initial avatar is fine).
- `items`: `{ value, label, icon, href, badge?, children?: { value, label, href }[] }[]`; default
  the eight items above, Bookings with badge 2, Apps with App store / Installed apps, Insights with
  Bookings / Routing / Workflows (closed by default).
- `footerLinks`: the three bottom links; `footnote`: the copyright line.
- `value` (the current item), `onValueChange(value)`; uncontrolled default "event-types".
- `label`: the nav's accessible name (default "Main").

## 4. States (what the captures show)

| State   | Variants    | What                                                         |
| ------- | ----------- | ------------------------------------------------------------ |
| default | light, dark | Event types current; Bookings shows 2                        |
| hover   | light, dark | Pointer over Availability: a grey fill                       |
| focus   | light, dark | Tab from the page start onto Event types: a ring             |
| open    | light, dark | Apps clicked: App store and Installed apps unfold under it   |

## 5. Keyboard and accessibility

What Cal.com gets wrong, and the kit fixes:

- Its `<nav>` has no name, so screen readers announce plain "navigation" beside the page's other
  navs. The kit names it: `<nav aria-label="Main">` (or the `label` prop).
- The Bookings count badge is a second link nested inside the Bookings link, so Tab stops on it
  separately and it is announced as a link named "2". The kit makes the badge plain text inside
  the one Bookings link, and the link's name says what it counts: "Bookings, 2 unconfirmed".
- An icon-only button has no name (axe `button-name`). The search button in the kit is named
  "Search".
- The copyright line and two footer links fail contrast (axe `color-contrast`). The kit keeps its
  grey text at 4.5:1 or more on the column fill.

And keeps what it gets right:

- `aria-current="page"` on the current link only.
- Every link and toggle in the tab order, top to bottom; the group toggles are buttons with
  `aria-expanded` and `aria-controls` → their sub-list; Enter/Space toggles them.
- A visible focus ring (2px, 3:1) on every link and button.
- No axe violations, light or dark.

## 6. Measured values

| Token           | Light    | Dark     |
| --------------- | -------- | -------- |
| column          | #f6f7f9  | #171717  |
| page beside it  | #ffffff  | #0f0f0f  |
| current fill    | #e5e7eb  | #404040  |
| current text    | #070a0d  | #fafafa  |
| link text/icons | #3c3e44  | #d4d4d4  |
| user name       | #000000  | #ffffff  |

Font: Inter (system sans fallback).

## 7. Test hooks (required)

| Hook                              | On                                                   |
| --------------------------------- | ---------------------------------------------------- |
| `data-kesai-part="shell-sidebar"` | the column (`<aside>`); a standing part, no trigger  |
| `data-kesai-item`                 | each top-level link and group toggle in the `<nav>`  |
| `data-kesai-target`               | state targets (below)                                |

State targets (set by the demo through a prop): Availability gets `hover`; Event types gets
`focus`; the Apps toggle gets `open` (the demo clicks it).

Checks (the suite's `nav` module): nav-named, current-page-exposed, links-named, links-tab-order,
link-focus-visible. links-tab-order Tabs from the first item through every `data-kesai-item` in
order; anything focusable between two items (the old nested badge link) fails it. The user menu
and search button come before the nav, so they are fine.

## 8. Demo

The Event types page at 1440x900: the sidebar on the left, and to its right (white, dark #0f0f0f)
a heading "Event types" (20px weight 600) with the line "Configure different events for people to
book on your calendar." under it, enough to frame the crop. The visual check crops only the
sidebar, so keep the rest minimal.
