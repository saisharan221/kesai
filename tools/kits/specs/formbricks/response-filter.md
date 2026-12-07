# Response filter menu: clean-room spec

Read `README.md` beside this file first. Part slug `response-filter`, screen `responses`. The part box is
the menu plus 8px padding.

## Anatomy (px at 1x) [M]

- Trigger: 36x36 ghost icon button (funnel), accessible name "Filter". Menu opens below it, left edges
  aligned.
- Menu 208 x 175, white, 1px #e2e8f0, radius 8, padding 4, soft small shadow.
- Label "Filter" 12/16 600 #0f172a, ~30px tall, padding 8.
- Rows 198x32, padding 6 8, radius 8, 14/20 500 #314158: "Status", "Date", "Tags", each with a right
  chevron (submenu).
- Separator 1px #f1f5f9, then row with plus icon "Advanced filter".
- Highlight: #f1f5f9.

## Submenus

Status: Completed, Partial. Date: Last 7 days, Last 30 days, Last 90 days. Tags: bug, feature-request,
praise, churn-risk. Checkbox items.

## States

default (open by pointer), hover (pointer over Date), focus (opened with Enter then Arrow Down:
match the `focus` screenshot).

## Behaviour and a11y

shadcn/Radix dropdown-menu with submenus: Enter opens and focuses the first row, arrows move, Escape
closes and returns focus; the highlight needs a 3:1 indicator on keyboard focus (e.g. 2px left bar).
Choosing a leaf dispatches `kesai:run` `{value}`. No axe violations.

## Test hooks

`data-kesai-trigger` on the funnel; `data-kesai-part="response-filter"` on the root menu;
`data-kesai-item` on root rows; `data-kesai-target="hover"` on Date.
Checks: open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced, escape-closes,
escape-restores-focus, focus-visible.

## Demo

A white toolbar strip with the funnel button near the top-left; menu fully inside the viewport.
