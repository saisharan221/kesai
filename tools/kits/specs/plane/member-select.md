# Member select: clean-room spec (Plane, assignee dropdown)

Same method and tags as `state-select.md` in this folder. Read it first: the popover, search row,
option row, highlight, empty text and theme values in its sections 2.2–2.4 apply here unchanged
unless this file says otherwise.

Screenshots (`tools/sites/content/plane/`):

- `work-items.member-select.default.light.webp`, `.default.dark.webp`, `.default.phone.webp`: open, priya checked
- `work-items.member-select.focus.light.webp`, `.focus.dark.webp`: ArrowDown twice, second row highlighted
- `work-items.member-select.filled.light.webp`: typed "ma"
- `work-items.member-select.selected.light.webp`: a second member (ilya) clicked: two checked, still open

## 1. Purpose

Pick the people assigned to a work item. **Multi-choice**: each row has a checkbox; picking a row
toggles it and the list **stays open**. The pill shows the assignees' avatars.

## 2. Anatomy

```
 ┌────┐
 │(P)(I)│  ← pill: overlapping avatars (24px tall, no border, transparent bg)
 └────┘
 ┌──────────────────────────┐
 │ 🔍 Search members...     │
 ├──────────────────────────┤
 │ ☑ (P) priya              │
 │ ☐ (M) mara (You)         │
 │ ☐ (I) ilya               │
 │ ☐ (J) jun                │
 │ ☐ (S) sela               │
 │ ☐ (T) teo                │
 └──────────────────────────┘
```

### 2.1 Pill [M]

- 24px tall, no padding, no visible border or background at rest (hover takes the state pill's
  hover border and fill), radius 6px.
- Avatars: 20px circle with a 1px ring (light #eaebec, dark #222425) around an 18px coloured disc
  holding the member's initial, 9px weight 450, text white (#ffffff light, #fafafa dark). Several
  avatars overlap by about 6px, at most 3 shown then "+N".
- No assignee: a person-outline icon (14px) instead.
- Accessible name: "Assignees, <comma separated names>".

### 2.2 Rows [M]

Option row (32px, 0 8px padding, gap 6px, radius 6px), left to right:

1. Checkbox 16×16, radius 4px. Unchecked: transparent, 1px inset ring light #494d50, dark
   #afb3b6. Checked: filled light #006399, dark #2893cc, with a 12px white check.
2. Avatar 20px as in 2.1.
3. Name 13px/450, flex 1, truncates. The signed-in user's row reads "<name> (You)".

No trailing check icon (the checkbox carries the state).

Avatar disc colours in the demo [S]: priya #a5261d, mara #a5261d, ilya #5d4cb3, jun #a5261d,
sela a blue around #1e4fc2, teo a pink around #b3488f. Any fixed colour per person is fine.

### 2.3 Order [O]

On open: checked members first, then the signed-in user, then the rest alphabetically. The order
is fixed while the list stays open (toggling does not move rows).

## 3. States

| State          | Look                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| open (default) | focus in the search field, nothing highlighted                                                                          |
| focus          | ArrowDown ×2: second row highlighted (fill from state-select 2.4)                                                       |
| filled         | typed text filters by name, case-insensitive substring ("ma" → mara (You); matching on other fields like email is fine) |
| selected       | a second row toggled on: two checked boxes, list still open, pill shows two avatars                                     |
| empty          | no match: "No results found"                                                                                            |

## 4. Keyboard [O]

As `state-select.md` section 5, except: Enter on the highlighted row **toggles** it and the list
stays open (focus stays in the search field, highlight stays). Escape closes and returns focus to
the pill. The original does all this; its only gaps are the ones in section 5.

## 5. Accessibility

Original: `dialog` named "Search members...", search `combobox` with the same name, `listbox`,
`option`s with aria-selected=true when checked; the highlight is exposed (passes), but the search
field has no visible focus indicator. The kit keeps the roles, announces the highlight
(aria-activedescendant), marks the listbox `aria-multiselectable="true"`, and adds a visible focus
indicator in the search row and on the pill. axe 0, both themes.

## 6. Kesai hooks (required)

`data-kesai-part="member-select"`, `data-kesai-trigger` (pill), `data-kesai-input` (search),
`data-kesai-item` (rows) + `data-highlighted`. Toggling dispatches a bubbling
`CustomEvent("kesai:run", { detail: { value, checked } })` and calls an optional `onChange(ids)`.

## 7. Demo

Row context as in `state-select.md` section 8 (neighbours: a date pill to the left, a "Offline
sync" module pill and a "Sprint 15" cycle pill to the right, inert), list open by default.
Members: priya (checked), mara (You), ilya, jun, sela, teo.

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
