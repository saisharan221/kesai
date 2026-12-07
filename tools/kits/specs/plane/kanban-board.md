# Kanban board: clean-room spec (Plane, work items board layout)

Same method and tags as `state-select.md` in this folder ([M] measured, [S] screenshot, [O]
observed). The property pills on the cards look exactly like the pill in `state-select.md` 2.1
(24px, 0 8px padding, gap 4px, radius 6px, 1px border, 12px/450 text); the state icons, priority
bars, label dots and avatars are described in `state-select.md` 3, `priority-select.md` 3,
`label-select.md` 2 and `member-select.md` 2.1. The pills on the board are display-only in the
kit (they need not open menus).

Screenshots (`tools/sites/content/plane/`):

- `board.kanban-board.default.light.webp`, `.default.dark.webp`: the board
- `board.kanban-board.hover.light.webp`: pointer on the ORB-17 card
- `board.kanban-board.focus.light.webp`: ORB-17 card reached with Tab

Note: the screenshots include the app chrome around the board (sidebar, header); the kit is only
the board area (the region right of the sidebar and below the header, 1172×802 at a 1440×900
viewport).

## 1. Purpose

Work items laid out in columns, one per workflow state. Each column has a header (state icon,
name, count, collapse and add buttons), a vertical stack of cards and an "add" row at its foot.
Cards can be dragged to another column (or reordered) with the pointer, which changes their state.

## 2. Layout [M]

- Board: background light #ffffff, dark #141415. Inner padding 16px; columns side by side with a
  16px gap; the board scrolls horizontally when columns overflow (at 1440 wide, three columns and a
  cut-off fourth are visible).
- Column: 336px wide (320px content + 8px padding each side), radius 8px, background light
  #f9f9f9, dark #181a1b. Height fills the board; its card list scrolls vertically inside it.
- Column header: 34px tall, padding 6px 4px, same background as the column (sticky at the top
  while the list scrolls). Left: state icon 16px in a 20px box, gap 4px, state name 14px/500
  (light #0f0f10, dark #e4e6e7), then the count 13px/500 muted (light #494d50, dark #afb3b6) with
  8px left padding. Right: two 20px icon buttons (radius 4px, icon 14px, colour light #313435, dark
  #cacdce): "Collapse group" (two arrows pointing inward, diagonal) and "Add" (plus). 4px gap.
- Card list: 8px top padding, cards stacked with an 8px gap.
- Column footer: a 28px row "＋ New work item", padding 4px 8px, gap 8px, radius 8px, text
  13px/500, on the column background, pinned at the bottom of the column.

## 3. Card [M]

```
┌────────────────────────────────────────┐
│ ORB-17                            ···  │  ← id (12px/500 muted) + actions (on hover/focus)
│ Cache job attachments for offline vie… │  ← title 14px/500, one line here (wraps to 2 max)
│ [◌ Backlog] [▂▄ Medium] [📅 Dec 08 - 16, 2026] │
│ (P) [▦ Offline sync] [◐ Sprint 15]     │  ← pills wrap, 8px gap
│ [● 2 labels]                           │
└────────────────────────────────────────┘
```

- 320px wide, padding 12px, radius 8px, border 1px light #e1e2e3 / dark #2c2e30, background light
  #ffffff / dark #1d1f20. Inner stack gap 12px (id row → title → pills: title sits 12px under the
  id row, pills 8px under the title is acceptable).
- Id row: "ORB-17" 12px/500, light #494d50, dark #afb3b6. At the right a 22px "More actions"
  button (padding 4px, radius 4px, three-dots icon), visible only while the card is hovered or
  has focus inside it.
- Title: 14px/500, line-height 21.5px, wraps (at most two lines, then ellipsis).
- Pills: flex-wrap with 8px gap: state, priority, dates ("Dec 08 - 16, 2026", or "Start date" /
  "Due date" placeholders in muted text when empty), assignee avatar(s) (bare avatars, no pill
  border), module ("▦ Offline sync"), cycle ("◐ Sprint 15"), labels (one label → dot + name; more
  → "● 2 labels"). Empty fields still show an icon-only pill.
- Hover: border light #d5d7d9, dark #36393a (150ms); the actions button appears.
- Focus (Tab onto the card link): the original shows **no focus ring**; only the actions button
  appears. The kit must show a visible ring (see 6).

## 4. Demo data (seed)

Columns in this order: Backlog, Todo, In Progress, In Review, Done, Cancelled. Cards newest
first within a column:

| Column          | Cards (id · title · priority · dates · assignees · labels)                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backlog (5)     | ORB-17 Cache job attachments for offline viewing · medium · Dec 08–16, 2026 · priya · Offline, Performance; ORB-12 Badge count on the app icon · none · – · ilya · Feature; ORB-11 Empty state for a crew with no jobs · low · due Dec 31, 2026 · sela · Design; ORB-9 Remove the legacy image cache · low · – · – · Tech debt; ORB-6 Cold start takes 4 s on older phones · high · – · ilya · Performance                                           |
| Todo (5)        | ORB-16 Profile photo upload fails over 5 MB · high · Dec 07–11 · teo · Bug; ORB-13 Quiet hours for job reminders · medium · Dec 10–19 · ilya · Feature; ORB-10 Welcome checklist for new crews · medium · Dec 16–27 · sela, teo · Feature, Design; ORB-5 VoiceOver reads the task count twice · medium · due Dec 13 · sela · Accessibility, Bug; ORB-2 Show a banner when the device is offline · high · Dec 06–12 · sela · Feature, Offline, Design |
| In Progress (2) | ORB-4 Crash when rotating the map on tablets · urgent · Dec 04–07 · jun · Bug; ORB-1 Sync queue drops edits made while the app is backgrounded · urgent · Dec 03–09 · priya · Bug, Offline                                                                                                                                                                                                                                                           |
| In Review (2)   | ORB-14 Dark map tiles follow the system theme · low · Dec 05–10 · jun · Design; ORB-3 Conflict screen for edits made on two devices · high · Dec 01–08 · priya, jun · Feature, Offline                                                                                                                                                                                                                                                               |
| Done (3)        | ORB-18 Pin favourite job sites to the top · none; ORB-8 Magic-link sign-in on Android · high; ORB-7 Retry uploads with exponential backoff · medium                                                                                                                                                                                                                                                                                                  |
| Cancelled (1)   | ORB-15 Larger tap targets on the job card · low                                                                                                                                                                                                                                                                                                                                                                                                      |

Modules/cycles per card can be approximated (Offline sync / Push notifications / Onboarding v2 /
Map view; Sprint 15 / Sprint 16) to match the screenshot.

## 5. Behaviour [O]

- Pointer drag of a card to another column moves it there (state changes, counts update); drag
  within a column reorders. While dragging, the card follows the pointer at reduced opacity and the
  target column shows where it will land.
- "Collapse group" collapses the column to a narrow vertical strip with the name and count; the
  same button expands it.
- "Add" (header) and "New work item" (footer) start a new card; in the kit they call an optional
  `onAdd(columnId)` (no form needed).
- Clicking a card calls an optional `onOpen(cardId)`.
- **Keyboard (original)**: Tab walks header buttons, then each card link, its actions button and
  each pill, column by column. Cards cannot be moved with the keyboard (pointer only), and the
  card link shows no focus ring.

## 6. Keyboard and accessibility (kit)

- Same Tab order as above, every stop with a visible focus ring (2px ring or outline, offset
  inside the card radius); the card link itself must show it.
- Keyboard move (new, the original lacks it): with focus on a card, Enter opens it and **Space
  picks it up**; ArrowLeft/ArrowRight to move to the previous/next column,
  ArrowUp/ArrowDown to reorder, Space to drop, Escape to cancel. Announce pick up / move / drop
  through a polite live region ("Picked up ORB-17", "Moved to Todo, position 1 of 6", "Dropped").
- Columns are labelled regions (aria-label "<state> column, <n> items"); cards are links/buttons
  with an accessible name that includes the id and title.
- axe 0 violations in both themes. The original fails `link-name` on some cards' inner links;
  every link and button in the kit needs a name.

## 7. Kesai hooks (required)

`data-kesai-part="kanban-board"` on the board root. Each card: `data-kesai-item`. Moving a card
(pointer or keyboard) dispatches a bubbling `CustomEvent("kesai:run", { detail: { value: cardId,
column } })` and calls an optional `onMove(cardId, columnId, index)`. The board is a standing
part (no trigger).

## 8. Demo

The board alone at full size (1172×802 at 1440 wide; fills the width on narrower screens, columns
keep 336px and the board scrolls horizontally; at 390px one column is visible). `theme` prop
light/dark plus host opt-out.
