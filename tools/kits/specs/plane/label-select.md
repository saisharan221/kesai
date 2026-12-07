# Label select: clean-room spec (Plane, labels dropdown)

Same method and tags as `state-select.md` in this folder. Read it first: popover, search row,
option row, highlight and theme values in its sections 2.2–2.4 apply unless this file says
otherwise. Checkbox look is the one in `member-select.md` section 2.2.

Screenshots (`tools/sites/content/plane/`):

- `work-items.label-select.default.light.webp`, `.default.dark.webp`, `.default.phone.webp`: open, Performance and Offline checked
- `work-items.label-select.focus.light.webp`: ArrowDown twice
- `work-items.label-select.filled.light.webp`, `.filled.dark.webp`: typed "f"
- `work-items.label-select.empty.light.webp`: typed "Tablet", nothing matches: a create row

## 1. Purpose

Tag a work item with project labels. **Multi-choice** with checkboxes; picking toggles and the list
stays open. When the query matches no label, the list offers to create one with that name.

## 2. Anatomy

```
 ┌─────────────────────┐
 │ ● 2 labels          │  ← pill (narrow layouts); wide layouts show one pill per label
 └─────────────────────┘
 ┌──────────────────────────┐
 │ 🔍 Search labels...      │
 ├──────────────────────────┤
 │ ☑ ● Performance          │
 │ ☑ ● Offline              │
 │ ☐ ● Bug                  │
 │ ☐ ● Feature              │
 │ ☐ ● Design               │
 │ ☐ ● Accessibility        │
 │ ☐ ● Tech debt            │
 └──────────────────────────┘
```

- Popover [M]: width 204px, 271px tall with seven labels.
- Row: checkbox 16px, then a 16px slot holding an 8px round colour dot, then the name 13px/450.
- Pill [M]: 24px, padding 0 8px, border and fill as the state pill. With several labels it reads
  "<n> labels" with a leading dot icon; with one label it shows that label's dot and name. In the
  screenshots (wide row) each label is its own pill: dot + name, same pill styling.
- Order on open: checked labels first, then the project order. Fixed while open.

Label colours (demo data): Performance #F76B15, Offline #0090FF, Bug #E5484D, Feature #3E63DD,
Design #D6409F, Accessibility #12A594, Tech debt #8E8C99.

## 3. Create row

When the trimmed query matches no label: the list shows one row `+  Add "<query>" to labels`
(plus icon 16px, same row metrics). It is a normal option: highlightable, Enter/click runs it.
In the kit, running it adds a new label with that name (a neutral colour), checks it, clears the
query, and calls an optional `onCreate(name)`.

## 4. States

| State          | Look                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| open (default) | focus in search, nothing highlighted, two checked                                                                     |
| focus          | ArrowDown ×2: second row highlighted                                                                                  |
| filled         | typed "f": Performance, Offline and Feature remain (case-insensitive substring on the name), checked ones still first |
| empty          | "Tablet": only the create row                                                                                         |

## 5. Keyboard and accessibility

As `member-select.md` sections 4–5 (toggle on Enter, list stays open, Escape restores focus to the
pill, activedescendant, multiselectable listbox, visible focus in the search row). The original's
popup is a `dialog` named "Search labels..." with a `combobox` of the same name; its empty state
text when creation is not allowed is "No matching labels".

## 6. Kesai hooks (required)

`data-kesai-part="label-select"`, `data-kesai-trigger`, `data-kesai-input`, `data-kesai-item` +
`data-highlighted` (the create row is an item too). Toggling dispatches a bubbling
`CustomEvent("kesai:run", { detail: { value, checked } })` and calls optional `onChange(ids)`.

## 7. Demo

Row context as in `state-select.md` section 8 (neighbour to the left: a "Sprint 15" cycle pill;
the labels shown as two pills "Performance" and "Offline" followed by a "…" more button, inert),
list open by default, theme prop and host opt-out.

## Verification-suite alignment (added after the first build; applies to every Plane select kit)

The shared Kesai suite reads the highlight from `aria-selected="true"`, `data-highlighted` or
`data-selected="true"` on a `data-kesai-item`, and checks focus rings by pressing Tab inside the
part. So the kit follows the ARIA combobox/listbox pattern strictly:

- `aria-selected="true"` goes on the **highlighted** option only (the one `aria-activedescendant`
  points at), never on the current value. Mark the current value(s) with `aria-checked="true"`
  (plus the visible check / checkbox) instead. With nothing highlighted, no option has
  aria-selected=true. For multi-pick lists keep `aria-multiselectable="true"` on the listbox and
  use `aria-checked` for the toggled state.
- Tab while the popover is open keeps focus inside the popover (it cycles over the popover's own
  focusable controls: the search field, or the popup/listbox itself when there is no search field)
  instead of closing it; each of those stops shows a visible focus indicator. Escape, picking a
  single value, or clicking outside still close it and return focus to the pill. (This departs from
  the original, where Tab closes the list.)

- Highlight on open (settled after round 2 of state-select): opening **from the keyboard** (Enter,
  Space or ArrowDown on the pill) puts the highlight on the current value (the first checked row
  in a multi-pick list, else the first row), as the ARIA combobox pattern does; the suite's
  arrow checks need that starting row. Opening **with the pointer** (or a `defaultOpen` demo)
  highlights nothing, as in the screenshots.
- The list itself may be a second Tab stop next to the search field (an inset ring when it has
  focus); Enter or Space there acts on the highlighted row, and typing there goes to the search.
