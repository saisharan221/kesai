# Survey options menu: clean-room spec

Read `README.md` beside this file first. Part slug `survey-actions`, screen `surveys`. Take sizes from
`tools/sites/content/formbricks/evidence/survey-actions.json` ("measured" only) and the screenshots.

## Anatomy

Trigger: small 36px outline icon button with a vertical ellipsis at the end of a survey row, name
"Open options". Menu opens below, right-aligned to it, white, 1px #e2e8f0, radius 8, padding 4. Rows
32px, 14/20 500 #314158 with a 16px icon, in the order shown in the `default` screenshot (Edit, Rename,
Preview, Duplicate, Change status ›, Copy to ›, Copy link, Export ›, Delete, Archive: follow the
screenshot exactly, including separators).

## States

default (open by pointer, no highlight), hover (Duplicate grey #f1f5f9), focus (opened with Enter on the
button, then Arrow Down: match the `focus` screenshot).

## Behaviour and a11y

shadcn/Radix dropdown-menu with submenus. Enter opens and focuses the first row; arrows move; Enter runs
(dispatch `kesai:run` `{value}`) and closes; Escape closes, focus back to the button; 3:1 indicator on
keyboard focus. No axe violations.

## Test hooks

`data-kesai-trigger`; `data-kesai-part="survey-actions"` on the menu; `data-kesai-item` on rows;
`data-kesai-target="hover"` on Duplicate.
Checks: open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs,
escape-closes, escape-restores-focus, focus-visible.
