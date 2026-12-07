# State select: clean-room spec (Plane, work item property dropdown)

Written from the running product (Plane v1.5.1, self-hosted with a fictional seed), its captured
screenshots and measured computed styles. Behaviour and look only: no product code, no product
class names or identifiers. Tags: **[M]** measured from computed style, **[S]** read from a
screenshot, **[O]** observed by driving the UI with keyboard and mouse.

Screenshots the builder may use (in the branch, `tools/sites/content/plane/`):

- `work-items.state-select.default.light.webp`, `.default.dark.webp`, `.default.phone.webp`: open, nothing highlighted
- `work-items.state-select.focus.light.webp`: open after ArrowDown twice ("Todo" highlighted)
- `work-items.state-select.filled.light.webp`: open after typing "in"

## 1. Purpose and placement

A compact pill inside a work-item row shows the item's workflow state (icon + name). Clicking it,
or pressing Enter while it has focus, opens a small popover under the pill: a search field
on top and a list of the project's states below it, the current one marked with a check. Picking
a state changes the pill and closes the popover. It is a single-choice searchable select.

Placement [S][M]: the popover opens below the pill, left edges aligned, about 4px gap. It does not
move the page and does not dim anything. Same size on a phone (390px wide viewport).

## 2. Anatomy

```
 ┌─────────────────┐
 │ ◌ Backlog       │   ← trigger pill (in the row)
 └─────────────────┘
 ┌──────────────────────────┐
 │ 🔍 Search states...      │   ← search row (divider below)
 ├──────────────────────────┤
 │ ◌  Backlog            ✓  │   ← option, current value (check at the right)
 │ ○  Todo                  │   ← option (highlighted = faint grey fill)
 │ ◎  In Progress           │
 │ ◎  In Review             │
 │ ●  Done                  │
 │ ⊗  Cancelled             │
 └──────────────────────────┘
```

### 2.1 Trigger pill [M]

- Height 24px, padding 0 8px, gap 4px between icon and label, radius 6px.
- Border 1px; light #e1e2e3, dark #2c2e30. Background light #ffffff, dark #1d1f20.
- Text 12px, weight 450, line-height 14.4px, font Inter (variable) with system sans fallback.
  Colour light #313435, dark #cacdce.
- Icon 14×14, the state's group icon in the state colour (see 3).
- Hover: background light #fcfcfc, dark #222425; border light #d5d7d9, dark #36393a.
- Accessible name: "State, <current state name>" (e.g. "State, Backlog").

### 2.2 Popover [M]

- Width 204px; height follows content (239px with six states). Radius 8px. Border 1px, light
  #eaebec, dark #222425. Background light #ffffff, dark #1d1f20. Text colour light #0f0f10, dark
  #e4e6e7.
- Shadow: `0 10px 10px -10px rgba(41,47,61,.04), 0 30px 60px -12px rgba(41,47,61,.10)` (both themes).
- Open motion: opacity and a small transform (scale/slide), 150ms, ease-out
  (`cubic-bezier(0,0,0.2,1)`). No close animation needed.

### 2.3 Search row [M]

- Padding 8px 12px, gap 6px, 1px divider below (light #eaebec, dark #222425 — same as the border).
- Magnifier icon 16×16, colour light #494d50, dark #afb3b6.
- Input: no border, no background, no visible focus ring of its own (this is the original's
  behaviour; the kit should add a visible focus indicator, see 6). Text 13px, weight 450,
  line-height 20px. Placeholder "Search states..." in the muted colour (#494d50 light /
  #afb3b6 dark is acceptable; must meet 4.5:1).

### 2.4 List and options [M]

- List area padding 4px; options stacked with no gap. Scrolls if taller than ~ 8 rows.
- Option: height 32px, padding 0 8px, gap 6px, radius 6px. Text 13px, weight 450, line-height
  20px, colour = popover text colour. Layout: state icon 16×16, label (flex 1, truncates), check
  icon 16×16 at the right only on the current value (check colour light #313435, dark #cacdce).
- Highlighted option (keyboard or pointer): background light rgba(9,11,11,0.04), dark
  rgba(255,255,255,0.05). No other change.
- The current option has no fill of its own; only the check marks it.
- Empty result: the list is replaced by a single line "No results found", 13px, muted colour,
  same padding as an option.

## 3. Content model (neutral naming)

A state has: id, name, colour, group. Groups and their icons [S][O]:

| Group     | Icon (16px, drawn in the state colour)                                                  | Seed example | Colour  |
| --------- | --------------------------------------------------------------------------------------- | ------------ | ------- |
| backlog   | dashed circle outline                                                                   | Backlog      | #60646C |
| unstarted | plain circle outline                                                                    | Todo         | #60646C |
| started   | circle outline with a smaller filled-ish inner ring, rays/dashes around (progress look) | In Progress  | #F59E0B |
| started   | double ring (outer ring + inner ring)                                                   | In Review    | #6E56CF |
| completed | filled circle with a white check                                                        | Done         | #46A758 |
| cancelled | filled circle with a white ×                                                            | Cancelled    | #9AA4BC |

Draw these icons yourself (or use lucide equivalents tinted with the state colour): they only need
to read as the same family at 14–16px. Order in the list [O]: by group (backlog, unstarted,
started, completed, cancelled), then by the project's order inside a group. Demo data: the six
rows above, current value "Backlog".

## 4. States

| State               | What it looks like                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| closed              | only the pill                                                                                               |
| open (default)      | popover open, focus in the search field, **nothing highlighted**, check on current                          |
| focus / highlighted | after ArrowDown ×2: second option ("Todo") has the highlight fill                                           |
| filled              | after typing "in": only "In Progress" and "In Review" remain (case-insensitive substring match on the name) |
| empty               | typing text that matches nothing shows "No results found"                                                   |
| hover (pill)        | pill hover colours from 2.1                                                                                 |

## 5. Keyboard model [O]

- Pill focused: Enter opens (Space and ArrowDown were not checked; supporting them is fine). Click opens too. On open, focus moves into the
  search field; no option is highlighted yet.
- ArrowDown: first press highlights the first visible option, then moves down. ArrowUp moves up.
  Home / End jump to first / last option. Past the last option the original clears the highlight
  (no wrap); the kit may wrap or stop, either is fine.
- Typing filters the list (substring, case-insensitive). The highlight is cleared when the filter
  changes.
- Enter on a highlighted option: selects it, closes the popover, the pill shows the new state,
  focus returns to the pill.
- Escape: closes without changing the value, focus returns to the pill.
- Tab: closes the popover without changing the value; focus moves on to the next focusable element
  after the pill.
- Pointer: hovering an option highlights it; clicking selects (as Enter). Clicking outside closes.

## 6. Accessibility

What the original does [O]: the popover is a `dialog` named "Search states..."; the search field
is a `combobox` with the same name; options are `option`s in a `listbox`; the current one has
aria-selected=true. Screen readers are **not** told which option is highlighted (nothing announced
on ArrowDown), and the search field shows **no visible focus indicator**.

The kit must:

- keep the dialog/combobox/listbox/option roles and names above;
- point the combobox's `aria-activedescendant` at the highlighted option (so the highlight is
  announced) and give the highlighted option a visible marker (the fill) plus a data attribute;
- show a visible focus indicator on the focused element inside the popover (e.g. a 1–2px ring or
  underline in the search row) and on the pill when focused by keyboard;
- name the pill "State, <name>" and keep focus restoration from section 5;
- pass axe with 0 violations in both themes (mind contrast of placeholder/muted text).

## 7. Kesai verification hooks (required)

- Root of the part (the element wrapping pill + popover, or the popover itself when portalled with
  the attribute carried over): `data-kesai-part="state-select"`.
- Pill: `data-kesai-trigger`. Search field: `data-kesai-input`. Each option: `data-kesai-item`,
  and the highlighted one `data-highlighted` (plus `aria-selected` semantics per 6).
- Selecting an option dispatches a bubbling `CustomEvent("kesai:run", { detail: { value } })`
  and calls an optional `onChange(state)` prop. Works unwired with the demo data.

## 8. Demo

A demo component that renders a single work-item row context: on a light-grey page
(#f9f9f9 light / #191b1b dark, matching the screenshots), a row with the pill followed by two
inert sibling pills "Medium" (priority) and a date, as in the screenshots, the state pill
opened by default for the shots (prop/flag `defaultOpen`). Theme follows a `theme` prop
("light" | "dark"), both drawn from scoped CSS variables, plus an opt-out to the host's shadcn
tokens.

## 9. Open questions / unverified

- Exact icon artwork is not specified; match the family shape and colour only.
- Popover collision handling (flipping above near the bottom of the viewport) was not tested; a
  standard flip is acceptable.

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
