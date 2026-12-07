# Priority select: clean-room spec (Plane, work item property dropdown)

Same method and tags as `state-select.md` in this folder ([M] measured, [S] screenshot, [O]
observed). Read `state-select.md` first: the pill, popover, option row, highlight and theme
values in its sections 2.1–2.4 apply here unchanged unless this file says otherwise.

Screenshots (`tools/sites/content/plane/`):

- `work-items.priority-select.default.light.webp`, `.default.dark.webp`, `.default.phone.webp`: open, Medium checked
- `work-items.priority-select.hover.light.webp`, `.hover.dark.webp`: pointer over "High"

## 1. Purpose

The priority pill on a work-item row shows a bar icon and the priority name ("Medium"). It opens a
short fixed list of five priorities. Single choice. **No search field.**

## 2. Anatomy

```
 ┌──────────────┐
 │ ▂▄▆ Medium   │  ← pill
 └──────────────┘
 ┌──────────────────────────┐
 │ [!] Urgent               │
 │ ▂▄▆ High                 │  ← highlighted (pointer)
 │ ▂▄▆ Medium            ✓  │
 │ ▂▄▆ Low                  │
 │ ─   None                 │
 └──────────────────────────┘
```

- Popover [M]: width 204px, height 170px (4px list padding + 5 × 32px rows + borders). No search
  row and no divider; the list starts right at the top padding.
- Pill [M]: as the state pill (24px high, 0 8px padding, gap 4px, radius 6px, 12px/450 text), icon 14px.

## 3. Icons and colours [M][S]

Each priority has a 16px icon (14px in the pill). Three ascending vertical bars ("signal" bars,
rounded ends, about 2.5px wide, heights roughly 1/3, 2/3 and full of the icon box) where the "lit"
bars take the priority colour and the unlit bars a neutral grey. Urgent is a filled rounded square
with a white "!" in the urgent colour. None is a short horizontal dash in grey.

| Priority | Lit bars                | Colour light | Colour dark |
| -------- | ----------------------- | ------------ | ----------- |
| Urgent   | rounded square with "!" | #c0221f      | #e7413c     |
| High     | 3 of 3                  | #c2410c      | #f97d2e     |
| Medium   | 2 of 3                  | #c2760c      | #c99b45     |
| Low      | 1 of 3                  | #2563eb      | #7cb0ff     |
| None     | dash                    | #7e858e      | #858c95     |

Unlit bar colour: light #aeb4bd, dark #525961. The pill's icon uses the same colours.

## 4. States

| State          | Look                                                          |
| -------------- | ------------------------------------------------------------- |
| open (default) | list open, nothing highlighted, check on the current priority |
| hover          | pointer over a row: highlight fill (same as state-select 2.4) |
| selected       | picking closes the list; the pill shows the new priority      |

## 5. Keyboard [O]

What the original does: Enter on the pill opens the list and moves focus to the popup itself.
**The arrow keys then do nothing** (no row highlights); Tab closes the list and moves to the next
pill; Escape closes and returns focus to the pill. So a keyboard user cannot pick a priority.

The kit must fix that:

- Enter (and Space/ArrowDown) on the pill opens the list with focus inside it.
- ArrowDown / ArrowUp move a highlight through the rows (first ArrowDown highlights the first row;
  starting on the current value is also fine), Home / End jump to the ends.
- Enter or Space picks the highlighted row: the list closes, the pill updates, focus returns to the
  pill. Escape closes without change and returns focus to the pill. Tab closes without change.
- Pointer: hover highlights, click picks, click outside closes.

## 6. Accessibility

Original: popup is a `dialog` named "Priority" containing a `listbox` of `option`s; the current
one has aria-selected=true; the pill is named "Priority, <value>". The kit keeps those names and
roles, and makes the highlight perceivable to assistive tech: either real focus on the
highlighted option (roving focus) or `aria-activedescendant` on the focused listbox pointing at
it. Visible focus indicator on the pill and on the highlighted row. axe: 0 violations, both themes.

## 7. Kesai hooks (required)

`data-kesai-part="priority-select"` on the part root; `data-kesai-trigger` on the pill;
`data-kesai-item` on each option, `data-highlighted` on the highlighted one. No `data-kesai-input`
(there is no search field). Picking dispatches a bubbling `CustomEvent("kesai:run", { detail: {
value } })` and calls an optional `onChange`.

## 8. Demo

As in `state-select.md` section 8: a row context with this pill and two inert neighbours (a
"Backlog" state pill to the left, a date pill "Dec 08 - 16, 2026" to the right), opened by default
for the shots, `theme` prop light/dark plus host opt-out. Current value Medium.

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
